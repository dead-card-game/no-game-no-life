import { useCallback, useEffect, useRef, useState } from 'react';
import { CardShowcaseModal } from './components/CardShowcaseModal';
import { CodexModal } from './components/CodexModal';
import { DialogSceneBody } from './components/DialogSceneBody';
import { UIGlyph } from './components/Glyphs';
import { SettingsModal, StartMenu } from './components/StartMenuModal';
import { parse, Story } from './pet/map';
import type { Level, Project } from './pet/map';
import { dirs, Walker } from './pet/movement';
import type { Direction } from './pet/movement';
import { View } from './pet/renderer';
import { resolveSentenceId, SENTENCE_DEFS } from './pet/sentences';
import { sfx } from './pet/sfx';
import type { BgmTrack, TransitionKind } from './pet/sfx';
import {
  createFreshSaveData,
  hydrateStory,
  loadAutoSave,
  loadGlyphNotes,
  loadSettings,
  saveGlyphNotes,
  saveSettings,
  serializeSession,
  writeAutoSave,
} from './pet/storage';
import type { PetSaveData, PetSettings } from './pet/storage';
import { icon, runes } from './pet/symbols';

const NAMES = ['Add', 'Subtract', 'Multiply', 'Divide'] as const;
const FLOOR_TRACKS: readonly BgmTrack[] = [
  'kennel',
  'drains',
  'vault',
  'sanctum',
];

const DESTINATIONS: Record<string, [number, string]> = {
  Fissure: [1, 'Return'],
  Return: [0, 'Fissure'],
  Secret: [2, 'Out'],
  Out: [0, 'Secret'],
  GreenOut: [0, 'GreenDoor'],
  GrateA: [1, 'UpA'],
  GrateB: [1, 'UpB'],
  GrateC: [1, 'UpC'],
  UpA: [0, 'GrateA'],
  UpB: [0, 'GrateB'],
  UpC: [0, 'GrateC'],
  Stair: [0, 'Down'],
  Down: [1, 'Stair'],
};

const KEYS: Record<string, Direction> = {
  arrowdown: 0,
  s: 0,
  arrowleft: 1,
  a: 1,
  arrowright: 2,
  d: 2,
  arrowup: 3,
  w: 3,
};

async function loadImage(url: string): Promise<HTMLImageElement> {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}

type OverlayKind = 'cards' | 'glossary' | 'settings' | 'codex' | null;

interface SessionApi {
  snapshot: () => PetSaveData | null;
  loadSave: (data: PetSaveData) => void;
  startFresh: () => void;
  redraw: () => void;
  getFloor: () => number;
}

export default function App() {
  const [settings, setSettings] = useState<PetSettings>(() => loadSettings());
  const [autoSaveData, setAutoSaveData] = useState<PetSaveData | null>(() =>
    loadAutoSave(),
  );
  const [glyphNotes, setGlyphNotes] = useState<Record<string, string>>(() =>
    loadGlyphNotes(),
  );
  const [seenSentences, setSeenSentences] = useState<string[]>(
    () => loadAutoSave()?.seenSentences ?? [],
  );
  const [screen, setScreen] = useState<'menu' | 'play'>('menu');
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [dialogScene, setDialogScene] = useState<string | null>(null);

  const screenRef = useRef<'menu' | 'play'>(screen);
  const overlayRef = useRef<OverlayKind>(overlay);
  const clearWalkerRef = useRef<() => void>(() => {});
  const sessionApiRef = useRef<SessionApi | null>(null);
  const pendingLoadRef = useRef<PetSaveData | 'fresh' | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const levelRef = useRef<HTMLElement>(null);
  const bagItemsRef = useRef<HTMLSpanElement>(null);
  const viewBtnRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resetBtnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  const useBtnRef = useRef<HTMLButtonElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const optsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    saveSettings(settings);
    sfx.sync(
      settings.volumeLevel,
      settings.muted,
      settings.bgmEnabled,
      settings.voiceEnabled,
    );
  }, [settings]);

  useEffect(() => {
    sfx.bindAutoUnlock();
    return () => {
      sfx.setBgmTrack('none');
    };
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    if (screen === 'menu') {
      clearWalkerRef.current();
      sfx.setBgmTrack('menu');
    } else {
      const floor = sessionApiRef.current?.getFloor() ?? 0;
      sfx.setBgmTrack(FLOOR_TRACKS[floor] ?? 'kennel');
      requestAnimationFrame(() => {
        sessionApiRef.current?.redraw();
      });
    }
  }, [screen]);

  useEffect(() => {
    overlayRef.current = overlay;
    if (overlay !== null) {
      clearWalkerRef.current();
    }
  }, [overlay]);

  const handleChangeSettings = useCallback((next: PetSettings) => {
    setSettings(next);
  }, []);

  const handleUpdateGlyphNote = useCallback((glyphId: string, note: string) => {
    setGlyphNotes((prev) => {
      const next = { ...prev };
      if (note.trim()) next[glyphId] = note.trim();
      else delete next[glyphId];
      saveGlyphNotes(next);
      return next;
    });
  }, []);

  const persistCheckpoint = useCallback((data: PetSaveData) => {
    writeAutoSave(data);
    setAutoSaveData(data);
    setSeenSentences(data.seenSentences);
  }, []);

  const handleNewGame = useCallback(() => {
    const fresh = createFreshSaveData();
    persistCheckpoint(fresh);
    if (sessionApiRef.current) {
      sessionApiRef.current.startFresh();
    } else {
      pendingLoadRef.current = 'fresh';
    }
    setOverlay(null);
    setScreen('play');
    sfx.playSceneVoice('greeting');
  }, [persistCheckpoint]);

  const handleContinueGame = useCallback(() => {
    const saved = autoSaveData ?? loadAutoSave();
    if (!saved) return;
    if (sessionApiRef.current) {
      sessionApiRef.current.loadSave(saved);
    } else {
      pendingLoadRef.current = saved;
    }
    setOverlay(null);
    setScreen('play');
    sfx.playSceneVoice('greeting');
  }, [autoSaveData]);

  const handleReturnHome = useCallback(() => {
    if (screenRef.current === 'play') {
      const snap = sessionApiRef.current?.snapshot();
      if (snap) persistCheckpoint(snap);
    }
    setOverlay(null);
    setScreen('menu');
  }, [persistCheckpoint]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const base = import.meta.env.BASE_URL;
    const defaultAtlasUrl = `${base}pet/Deck.png?v=12`;
    const walkUrl = `${base}pet/Ranger.png`;
    const ldtkUrl = `${base}pet/Pet.ldtk?v=18`;

    const dlg = dlgRef.current!;
    const optsSlot = optsRef.current!;
    const levelEl = levelRef.current!;
    const bagItemsEl = bagItemsRef.current!;
    const msgEl = msgRef.current!;
    const viewBtn = viewBtnRef.current!;
    const resetBtn = resetBtnRef.current!;
    const useBtn = useBtnRef.current!;
    const fileInput = fileRef.current!;
    const canvas = canvasRef.current!;
    const fadeEl = fadeRef.current!;
    const mainEl = mainRef.current!;

    const view = new View();
    let levels: Level[] | null = null;
    let z = 0;
    let state = new Story();
    let guardStamp = 0;
    let lastStepX = -1;
    let lastStepY = -1;
    let stepParity = false;
    let transitioning = false;
    let fadeTimerA = 0;
    let fadeTimerB = 0;

    const isModalBlocked = () =>
      transitioning ||
      screenRef.current !== 'play' ||
      dlg.open ||
      overlayRef.current !== null;

    function syncFloorBgm() {
      if (screenRef.current === 'play') {
        sfx.setBgmTrack(FLOOR_TRACKS[z] ?? 'kennel');
      }
    }

    /** RPG 风格切图：画面淡出 + 音乐淡出 + 仅播放切图音效 -> 切图重绘 -> 画面淡入 + 新音乐淡入 */
    function transitionMap(sound: TransitionKind, apply: () => void) {
      if (transitioning || cancelled) return;
      transitioning = true;
      player.clear();
      if (fadeTimerA) window.clearTimeout(fadeTimerA);
      if (fadeTimerB) window.clearTimeout(fadeTimerB);

      const fadeOutMs = sound === 'secret' ? 280 : 210;
      const fadeInMs = 260;

      sfx.fadeOutBgm(fadeOutMs);
      sfx.playTransition(sound);
      fadeEl.classList.add('active');

      fadeTimerA = window.setTimeout(() => {
        fadeTimerA = 0;
        if (cancelled) return;
        apply();
        draw();
        if (screenRef.current === 'play') {
          sfx.fadeInBgm(FLOOR_TRACKS[z] ?? 'kennel', 440);
        }
        requestAnimationFrame(() => {
          if (cancelled) return;
          fadeEl.classList.remove('active');
        });
        fadeTimerB = window.setTimeout(() => {
          fadeTimerB = 0;
          transitioning = false;
        }, fadeInMs);
      }, fadeOutMs);
    }

    /** 关键节点前/后自动保存单档进度 */
    function checkpointSave() {
      if (!levels || screenRef.current !== 'play') return;
      const data = serializeSession(
        levels,
        z,
        player.x,
        player.y,
        player.face,
        state,
      );
      writeAutoSave(data);
      setAutoSaveData(data);
      setSeenSentences(data.seenSentences);
    }

    function near() {
      if (!levels) return undefined;
      const { x, y, face } = player;
      const [dx, dy] = dirs[face];
      const find = (a: number, b: number) =>
        levels![z].events.find((e) => state.active(e) && e.x === a && e.y === b);
      return find(x + dx, y + dy) ?? find(x, y);
    }

    function draw() {
      if (cancelled || !levels) return;
      const m = near();
      view.draw(levels[z], state, player, false);
      if (player.moving) return;
      levelEl.dataset.pos = `${player.x} , ${player.y}`;
      levelEl.dataset.floor = String(z);
      msgEl.innerHTML = icon(
        m && !['Fissure', 'Secret'].includes(m.n)
          ? 'eye'
          : z === 1
            ? 'wave'
            : 'sun',
      );
      bagItemsEl.innerHTML =
        runes.map((k, i) => icon(k, !state.seen.has(NAMES[i]))).join('') +
        (state.key ? icon('key') : '') +
        (state.greenKey ? icon('key', false, 'jade') : '') +
        (state.cache ? icon('card') : '') +
        (state.beacon ? icon('sun', false, 'gold') : '');
      bagItemsEl.dataset.count = String(state.seen.size);
    }

    function update() {
      if (cancelled || rafId) return;
      rafId = requestAnimationFrame((now) => {
        rafId = 0;
        if (cancelled) return;
        const prevX = player.x;
        const prevY = player.y;
        player.tick(now);
        if (
          screenRef.current === 'play' &&
          (player.x !== prevX || player.y !== prevY) &&
          (player.x !== lastStepX || player.y !== lastStepY)
        ) {
          lastStepX = player.x;
          lastStepY = player.y;
          stepParity = !stepParity;
          sfx.playStep(z, stepParity);
        }
        if (!player.moving && !transitioning && screenRef.current === 'play') {
          if (z === 0 && player.x === 52 && player.y === 9) {
            transitionMap('sanctum', () => {
              checkpointSave();
              z = 3;
              player.face = 2;
              player.reset(1, 5);
              lastStepX = player.x;
              lastStepY = player.y;
              checkpointSave();
            });
          } else if (z === 3 && player.x === 0 && player.y === 5) {
            transitionMap('sanctum', () => {
              checkpointSave();
              z = 0;
              player.face = 1;
              player.reset(51, 9);
              lastStepX = player.x;
              lastStepY = player.y;
              checkpointSave();
            });
          }
        }
        if (state.wardenX !== null) {
          const dt = Math.min(55, Math.max(0, now - guardStamp)) / 1000;
          guardStamp = Math.max(guardStamp, now);
          state.wardenX -= dt * 7.2;
          if (state.wardenX <= 2) state.wardenX = null;
        }
        draw();
        if (player.moving || state.wardenX !== null) update();
      });
    }

    function panel(id: string, confirm?: () => void) {
      player.clear();
      const canonical = resolveSentenceId(id);
      if (canonical && !state.seenSentences.includes(canonical)) {
        checkpointSave();
        state.recordSentence(canonical);
        checkpointSave();
      }
      dlg.dataset.scene = id;
      setDialogScene(id);
      optsSlot.replaceChildren();

      if (
        (NAMES as readonly string[]).includes(id) ||
        id === 'GreenKey' ||
        id === 'Cache' ||
        id === 'Beacon' ||
        id === 'SanctumDrop' ||
        id === 'open' ||
        id === 'greenOpen'
      ) {
        sfx.playEvent();
      } else if (id === 'locked' || id === 'greenLocked' || id === 'failure') {
        sfx.playErase();
      }
      sfx.playSceneVoice(id);

      function addButton(symbol: string, fn?: () => void) {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = icon(symbol);
        b.setAttribute('aria-label', symbol === 'check' ? '确认' : '返回');
        b.onclick = () => {
          if (symbol === 'check') {
            sfx.playPlace();
          } else {
            sfx.playClick();
          }
          dlg.close();
          fn?.();
          draw();
        };
        optsSlot.append(b);
      }
      addButton('check', confirm);
      if (confirm) addButton('back');
      dlg.showModal();
      (optsSlot.querySelector('button') as HTMLButtonElement | null)?.focus();
      draw();
    }

    function jump(
      i: number,
      n: string,
      silent = false,
      sound?: TransitionKind,
    ) {
      if (!levels) return;
      const e = levels[i].events.find((ev) => ev.n === n);
      if (!e) {
        panel('failure');
        return;
      }
      const prevFloor = z;
      const floorChanged = i !== z;
      const applyJump = () => {
        if (!silent) checkpointSave();
        z = i;
        state.underGrate = false;
        if (n === 'Out') player.face = 3;
        else if (n === 'Secret') player.face = 0;
        else if (n === 'GreenOut') player.face = 2;
        else if (n === 'GreenDoor') player.face = 1;
        player.reset(
          e.x +
            (n === 'GreenOut'
              ? 1
              : n === 'Fissure' || n === 'GreenDoor'
                ? -1
                : 0),
          e.y + (n === 'Secret' ? 1 : n === 'Out' ? -1 : 0),
        );
        lastStepX = player.x;
        lastStepY = player.y;
        if (!silent) checkpointSave();
      };

      if (!silent && floorChanged) {
        const kind: TransitionKind =
          sound ??
          (i === 2 || prevFloor === 2
            ? 'secret'
            : i === 3 || prevFloor === 3
              ? 'sanctum'
              : i === 1
                ? 'ladderDown'
                : 'ladderUp');
        transitionMap(kind, applyJump);
        return;
      }

      applyJump();
      syncFloorBgm();
      draw();
    }

    function start() {
      if (!levels) return;
      state = new Story();
      player.face = 0;
      jump(0, 'Spawn', true);
      syncFloorBgm();
      checkpointSave();
    }

    function useAction() {
      if (isModalBlocked()) return;
      if (state.underGrate) {
        const vent =
          z === 3
            ? levels?.[1].events.find((ev) => ev.n === 'SanctumVent')
            : undefined;
        const gx = vent ? vent.x : player.x;
        const gy = vent ? vent.y : player.y;
        transitionMap('ladderDown', () => {
          checkpointSave();
          state.underGrate = false;
          z = 1;
          player.reset(gx, gy);
          lastStepX = player.x;
          lastStepY = player.y;
          checkpointSave();
        });
        return;
      }
      const e = near();
      if (!e) return;
      const n = e.n;
      const i = (NAMES as readonly string[]).indexOf(n);
      if (i >= 0) {
        // 关键节点前保存 -> 更新算符 -> 关键节点后保存
        checkpointSave();
        state.seen.add(n);
        checkpointSave();
        panel(n);
        return;
      }
      if (n === 'EastExit') {
        transitionMap('sanctum', () => {
          checkpointSave();
          z = 3;
          player.face = 2;
          player.reset(1, 5);
          lastStepX = player.x;
          lastStepY = player.y;
          checkpointSave();
        });
        return;
      }
      if (n === 'GreenDoor') {
        if (!state.greenKey) {
          panel('greenLocked');
          return;
        }
        checkpointSave();
        state.opened.add(e);
        checkpointSave();
        panel('greenOpen');
        return;
      }
      if (n === 'SanctumVent') {
        const target = levels?.[3].events.find((ev) => ev.n === 'Fixed');
        if (!target) return;
        transitionMap('peekUp', () => {
          checkpointSave();
          z = 3;
          state.underGrate = true;
          player.face = 3;
          player.reset(target.x, target.y);
          lastStepX = player.x;
          lastStepY = player.y;
          checkpointSave();
        });
        return;
      }
      if (n === 'Skylight') {
        const gx = e.x;
        const gy = e.y;
        transitionMap('peekUp', () => {
          checkpointSave();
          z = 0;
          state.underGrate = true;
          player.face = 0;
          player.reset(gx, gy);
          lastStepX = player.x;
          lastStepY = player.y;
          checkpointSave();
        });
        return;
      }
      const dest = DESTINATIONS[n];
      if (dest) {
        jump(...dest);
        return;
      }
      if (n === 'Warden') {
        checkpointSave();
        const back = player.x < e.x;
        panel(back ? 'WardenBack' : 'WardenFront', () => {
          state.pass = state.key = true;
          state.wardenX = e.x;
          guardStamp = performance.now();
          checkpointSave();
          update();
        });
        return;
      }
      if (['Opposite', 'Locked', 'Seal'].includes(n)) {
        if (n !== 'Opposite' && !state.key) {
          panel('locked');
          return;
        }
        checkpointSave();
        state.opened.add(e);
        checkpointSave();
        panel('open');
        return;
      }
      if (n === 'GreenKey') {
        checkpointSave();
        state.greenKey = true;
        checkpointSave();
      }
      if (n === 'Cache') {
        checkpointSave();
        state.cache = true;
        checkpointSave();
      }
      if (n === 'Beacon') {
        checkpointSave();
        state.beacon = true;
        checkpointSave();
      }
      panel(n);
    }

    const player = new Walker(
      (x, y) => Boolean(levels && state.canEnter(levels[z], x, y)),
      useAction,
    );
    clearWalkerRef.current = () => player.clear();

    function input(code: string, d: Direction) {
      if (!levels || isModalBlocked()) return;
      player.press(code, d);
      update();
    }

    function interact() {
      if (levels && !isModalBlocked()) player.interact();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.key === 'Escape' &&
        screenRef.current === 'play' &&
        !dlg.open &&
        overlayRef.current === null
      ) {
        e.preventDefault();
        sfx.playClick();
        setOverlay('settings');
        return;
      }
      if (isModalBlocked()) return;
      const k = e.key.toLowerCase();
      if (!Object.hasOwn(KEYS, k) && !['e', ' ', 'enter', 'j'].includes(k)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (Object.hasOwn(KEYS, k)) input(e.code, KEYS[k]);
      else if (k === 'j') {
        sfx.playClick();
        setOverlay('codex');
      } else interact();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (Object.hasOwn(KEYS, k)) {
        player.release(e.code);
        update();
      }
    };

    const onBlur = () => player.clear();
    const onResize = () => update();

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);

    const dpadButtons = Array.from(
      mainEl.querySelectorAll<HTMLButtonElement>('[data-i]'),
    );
    for (const b of dpadButtons) {
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        input('p' + e.pointerId, Number(b.dataset.i) as Direction);
      };
      b.onlostpointercapture = (e) => player.release('p' + e.pointerId);
    }

    useBtn.onclick = () => {
      interact();
    };
    resetBtn.onclick = () => {
      sfx.playErase();
      start();
    };
    viewBtn.onclick = () => {
      draw();
    };

    sessionApiRef.current = {
      snapshot() {
        if (!levels) return null;
        return serializeSession(
          levels,
          z,
          player.x,
          player.y,
          player.face,
          state,
        );
      },
      loadSave(data: PetSaveData) {
        if (!levels) return;
        state = hydrateStory(levels, data);
        z = Math.max(0, Math.min(levels.length - 1, data.z));
        const lvl = levels[z];
        player.face = data.face;
        if (
          data.x >= 0 &&
          data.x < lvl.w &&
          data.y >= 0 &&
          data.y < lvl.h &&
          !lvl.solid[data.y * lvl.w + data.x]
        ) {
          player.reset(data.x, data.y);
        } else {
          const sp = levels[0].events.find((ev) => ev.n === 'Spawn');
          z = 0;
          player.reset(sp ? sp.x : 33, sp ? sp.y : 14);
        }
        lastStepX = player.x;
        lastStepY = player.y;
        setSeenSentences([...state.seenSentences]);
        syncFloorBgm();
        draw();
      },
      startFresh() {
        start();
      },
      redraw() {
        draw();
      },
      getFloor() {
        return z;
      },
    };

    async function loadProject(p: Project, url: string) {
      const maps = parse(p);
      const im = await loadImage(url);
      if (cancelled) return;
      if (im.width !== 576 || im.height !== 240) throw Error('atlas');
      view.setAtlas(im);
      levels = maps;

      const pending = pendingLoadRef.current;
      pendingLoadRef.current = null;
      if (pending && pending !== 'fresh') {
        sessionApiRef.current?.loadSave(pending);
      } else {
        start();
      }
    }

    fileInput.onchange = async () => {
      const files = Array.from(fileInput.files ?? []);
      const png = files.find((f) => /\.png$/i.test(f.name));
      const url = png ? URL.createObjectURL(png) : defaultAtlasUrl;
      try {
        const ldtkFile = files.find((f) => /\.ldtk$/i.test(f.name));
        if (!ldtkFile) throw Error('ldtk');
        await loadProject(JSON.parse(await ldtkFile.text()) as Project, url);
        panel('loaded');
      } catch {
        panel('failure');
      } finally {
        if (png) URL.revokeObjectURL(url);
        fileInput.value = '';
      }
    };

    dlg.onkeydown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        e.stopPropagation();
        const active = document.activeElement as HTMLElement | null;
        if (active && optsSlot.contains(active)) {
          active.click();
        } else {
          (optsSlot.querySelector('button') as HTMLButtonElement | null)?.click();
        }
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const buttons = Array.from(optsSlot.querySelectorAll('button'));
        if (!buttons.length) return;
        const nextIdx =
          (buttons.indexOf(document.activeElement as HTMLButtonElement) +
            (e.key === 'ArrowLeft' ? buttons.length - 1 : 1)) %
          buttons.length;
        buttons[nextIdx].focus();
      }
    };

    (async () => {
      try {
        const [walkImg, projectJson] = await Promise.all([
          loadImage(walkUrl),
          fetch(ldtkUrl).then((r) => {
            if (!r.ok) throw Error('ldtk');
            return r.json() as Promise<Project>;
          }),
        ]);
        if (cancelled) return;
        await view.init(canvas, walkImg);
        if (cancelled) {
          view.destroy();
          return;
        }
        await loadProject(projectJson, defaultAtlasUrl);
      } catch (err) {
        console.error(err);
        if (!cancelled) msgEl.innerHTML = icon('cross');
      }
    })();

    return () => {
      cancelled = true;
      sessionApiRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (fadeTimerA) window.clearTimeout(fadeTimerA);
      if (fadeTimerB) window.clearTimeout(fadeTimerB);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      view.destroy();
    };
  }, []);

  useEffect(() => {
    if (overlay !== 'glossary') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOverlay(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [overlay]);

  const glossaryHref = `${import.meta.env.BASE_URL}glossary.html`;
  const validSeenCount = seenSentences.filter((id) => id in SENTENCE_DEFS).length;

  return (
    <>
      {screen === 'menu' && (
        <StartMenu
          hasSave={autoSaveData !== null}
          onNewGame={handleNewGame}
          onContinueGame={handleContinueGame}
          onOpenSettings={() => setOverlay('settings')}
          onOpenCards={() => setOverlay('cards')}
          onOpenGlossary={() => setOverlay('glossary')}
        />
      )}

      <main
        id="pet-root"
        ref={mainRef}
        style={screen === 'play' ? undefined : { display: 'none' }}
      >
        <i hidden id="level" ref={levelRef} />
        <header className="pet-minimal-bar">
          <div hidden id="bag">
            <span ref={bagItemsRef} />
          </div>
          <nav>
            <button
              type="button"
              id="codex-btn"
              className="codex-nav-btn"
              aria-label="句子与字符图鉴"
              onClick={() => {
                sfx.playClick();
                setOverlay('codex');
              }}
            >
              <span
                className="codex-nav-icon"
                dangerouslySetInnerHTML={{ __html: icon('codex') }}
              />
              {validSeenCount > 0 && (
                <span className="codex-nav-badge" aria-hidden="true">
                  {validSeenCount}
                </span>
              )}
            </button>
            <button
              type="button"
              id="home-btn"
              aria-label="回到主页面"
              onClick={() => {
                sfx.playClick();
                handleReturnHome();
              }}
            >
              <UIGlyph id="home" size={20} color="currentColor" />
            </button>
          </nav>
          <div hidden>
            <button type="button" ref={viewBtnRef} />
            <input ref={fileRef} type="file" multiple accept=".ldtk,.png" />
            <button type="button" ref={resetBtnRef} />
          </div>
        </header>

        <div id="frame">
          <canvas id="map" ref={canvasRef} />
          <div className="map-fade-veil" ref={fadeRef} aria-hidden="true" />
        </div>

        <footer hidden>
          <div id="msg" ref={msgRef} />
          <button type="button" id="use" ref={useBtnRef} />
        </footer>
      </main>

      <dialog id="dlg" ref={dlgRef}>
        <div id="body">
          <DialogSceneBody scene={dialogScene} glyphNotes={glyphNotes} />
        </div>
        <nav id="opts" ref={optsRef} />
      </dialog>

      {overlay === 'codex' && (
        <CodexModal
          seenSentences={seenSentences}
          glyphNotes={glyphNotes}
          onUpdateGlyphNote={handleUpdateGlyphNote}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'settings' && (
        <SettingsModal
          inGame={screen === 'play'}
          settings={settings}
          onChangeSettings={handleChangeSettings}
          onReturnHome={screen === 'play' ? handleReturnHome : undefined}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'cards' && (
        <CardShowcaseModal
          onClose={() => {
            sfx.playClick();
            setOverlay(null);
          }}
        />
      )}

      {overlay === 'glossary' && (
        <div
          id="glossary-modal"
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="词表"
          onClick={() => {
            sfx.playClick();
            setOverlay(null);
          }}
        >
          <div
            className="parchment-panel glossary-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glossary-bar">
              <a
                href={glossaryHref}
                target="_blank"
                rel="noreferrer"
                className="pet-icon-btn"
                aria-label="新窗口打开词表"
                dangerouslySetInnerHTML={{ __html: icon('ext') }}
              />
              <button
                type="button"
                id="close-glossary"
                className="pet-icon-btn"
                aria-label="关闭词表"
                onClick={() => {
                  sfx.playClick();
                  setOverlay(null);
                }}
                dangerouslySetInnerHTML={{ __html: icon('cross') }}
              />
            </div>
            <iframe
              className="glossary-frame"
              src={glossaryHref}
              title="象形与三进制开发词表"
            />
          </div>
        </div>
      )}
    </>
  );
}

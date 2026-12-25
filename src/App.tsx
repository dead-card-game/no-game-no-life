import { useCallback, useEffect, useRef, useState } from 'react';
import { CardShowcaseModal } from './components/CardShowcaseModal';
import { CodexModal } from './components/CodexModal';
import { DialogSceneBody } from './components/DialogSceneBody';
import { OntoGlyph, UIGlyph } from './components/Glyphs';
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
  'vault',
];

const DESTINATIONS: Record<string, [number, string]> = {
  Fissure: [1, 'Return'],
  Return: [0, 'Fissure'],
  Secret: [2, 'Out'],
  Out: [0, 'Secret'],
  ExecSecret: [4, 'ExecOut'],
  ExecOut: [3, 'ExecSecret'],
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
  const [hasSeenTouch, setHasSeenTouch] = useState<boolean>(false);
  const [viewportInfo, setViewportInfo] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        isPortraitMobile: false,
        isLandscapeMobile: false,
        isTouchLayout: false,
      };
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const isPortraitMobile = w <= 768 && h > w;
    const isLandscapeMobile = (coarse || w <= 960) && h <= 540 && w > h;
    const isTouchLayout = coarse || w <= 900 || isLandscapeMobile;
    return { isPortraitMobile, isLandscapeMobile, isTouchLayout };
  });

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
  const dpadRef = useRef<HTMLDivElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const optsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const computeViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const isPortraitMobile = w <= 768 && h > w;
      const isLandscapeMobile = (coarse || w <= 960) && h <= 540 && w > h;
      const isTouchLayout = coarse || w <= 900 || isLandscapeMobile;
      setViewportInfo((prev) =>
        prev.isPortraitMobile === isPortraitMobile &&
        prev.isLandscapeMobile === isLandscapeMobile &&
        prev.isTouchLayout === isTouchLayout
          ? prev
          : { isPortraitMobile, isLandscapeMobile, isTouchLayout },
      );
    };
    const onFirstTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setHasSeenTouch(true);
      }
    };
    window.addEventListener('resize', computeViewport);
    window.addEventListener('orientationchange', computeViewport);
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    return () => {
      window.removeEventListener('resize', computeViewport);
      window.removeEventListener('orientationchange', computeViewport);
      window.removeEventListener('pointerdown', onFirstTouch);
    };
  }, []);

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
    const defaultAtlasUrl = `${base}pet/Deck.png?v=25`;
    const walkUrl = `${base}pet/Ranger.png`;
    const ldtkUrl = `${base}pet/Pet.ldtk?v=33`;
    const npcUrls = {
      Elf: `${base}pet/npcs/elf.png?v=1`,
      Orc: `${base}pet/npcs/orc.png?v=1`,
      Skeleton: `${base}pet/npcs/skeleton.png?v=1`,
      Naga: `${base}pet/npcs/naga.png?v=1`,
      Demon: `${base}pet/npcs/demon.png?v=1`,
    } as const;

    const dlg = dlgRef.current!;
    const optsSlot = optsRef.current!;
    const levelEl = levelRef.current!;
    const bagItemsEl = bagItemsRef.current!;
    const msgEl = msgRef.current!;
    const viewBtn = viewBtnRef.current!;
    const resetBtn = resetBtnRef.current!;
    const useBtn = useBtnRef.current!;
    const dpadEl = dpadRef.current;
    const fileInput = fileRef.current!;
    const canvas = canvasRef.current!;
    const fadeEl = fadeRef.current!;
    const mainEl = mainRef.current!;

    const view = new View();
    let levels: Level[] | null = null;
    let z = 0;
    let state = new Story();
    let guardStamp = 0;
    let guardLeg = 0;
    const GUARD_PATH: readonly [number, number][] = [
      [4, 8],
      [4, 14],
      [2, 14],
    ];
    let lastStepX = -1;
    let lastStepY = -1;
    let stepParity = false;
    let transitioning = false;
    let fadeTimerA = 0;
    let fadeTimerB = 0;
    let secretAnimRaf = 0;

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
    function transitionMap(
      sound: TransitionKind,
      apply: () => void,
      opts?: { skipSound?: boolean; skipBgmFadeOut?: boolean },
    ) {
      if (cancelled) return;
      if (transitioning && !opts?.skipSound) return;
      transitioning = true;
      player.clear();
      if (fadeTimerA) window.clearTimeout(fadeTimerA);
      if (fadeTimerB) window.clearTimeout(fadeTimerB);

      const fadeOutMs = 420;
      const holdDarkMs = 90;
      const fadeInMs = 460;

      if (!opts?.skipBgmFadeOut) {
        sfx.fadeOutBgm(fadeOutMs);
      }
      if (!opts?.skipSound) {
        sfx.playTransition(sound);
      }
      fadeEl.classList.add('active');

      fadeTimerA = window.setTimeout(() => {
        fadeTimerA = 0;
        if (cancelled) return;
        apply();
        draw();
        if (screenRef.current === 'play') {
          sfx.fadeInBgm(FLOOR_TRACKS[z] ?? 'kennel', 680);
        }
        fadeTimerB = window.setTimeout(() => {
          fadeTimerB = 0;
          if (cancelled) return;
          fadeEl.classList.remove('active');
          fadeTimerB = window.setTimeout(() => {
            fadeTimerB = 0;
            transitioning = false;
          }, fadeInMs);
        }, holdDarkMs);
      }, fadeOutMs);
    }

    /** 暗门专属过场：先播放 1 秒石门缓缓升起露出黑色洞口，再进入淡入淡出切图 */
    function enterSecretWithDoorAnim(
      destLevel = 2,
      destEvent = 'Out',
      destFace: Direction = 3,
      dyOffset = -1,
    ) {
      if (transitioning || cancelled || !levels) return;
      const target = levels[destLevel]?.events.find((ev) => ev.n === destEvent);
      if (!target) return;

      transitioning = true;
      player.clear();
      if (secretAnimRaf) cancelAnimationFrame(secretAnimRaf);

      const doorRiseMs = 1000;
      const startTime = performance.now();
      sfx.fadeOutBgm(950);
      sfx.playTransition('secret');

      const stepDoor = (now: number) => {
        if (cancelled) return;
        const progress = Math.min(1, (now - startTime) / doorRiseMs);
        state.secretOpen = progress;
        draw();
        if (progress < 1) {
          secretAnimRaf = requestAnimationFrame(stepDoor);
        } else {
          secretAnimRaf = 0;
          transitionMap(
            'secret',
            () => {
              checkpointSave();
              z = destLevel;
              state.underGrate = false;
              state.secretOpen = 0;
              player.face = destFace;
              player.reset(target.x, target.y + dyOffset);
              lastStepX = player.x;
              lastStepY = player.y;
              checkpointSave();
            },
            { skipSound: true, skipBgmFadeOut: true },
          );
        }
      };
      secretAnimRaf = requestAnimationFrame(stepDoor);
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
      const across = levels![z].events.find(
        (e) =>
          state.active(e) &&
          e.n === 'GrateGleam' &&
          e.x === x + dx * 2 &&
          e.y === y + dy * 2,
      );
      return find(x + dx, y + dy) ?? find(x, y) ?? across;
    }

    function getViewportTiles(): [number, number] {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w <= 768 && h > w) {
        return [11, 11];
      }
      return [21, 11];
    }

    function draw(nowMs = performance.now()) {
      if (cancelled || !levels) return;
      const m = near();
      const [viewCols, viewRows] = getViewportTiles();
      const effCols = Math.min(levels[z].w, viewCols);
      const effRows = Math.min(levels[z].h, viewRows);
      canvas.style.aspectRatio = `${effCols} / ${effRows}`;
      view.draw(levels[z], state, player, viewCols, viewRows, nowMs);
      if (z === 1 && screenRef.current === 'play' && !rafId) {
        update();
      }
      if (player.moving) return;
      levelEl.dataset.pos = `${player.x} , ${player.y}`;
      levelEl.dataset.floor = String(z);
      const canInspect = Boolean(state.underGrate || m);
      const isPromptIcon = Boolean(
        state.underGrate ||
          (m && !['Fissure', 'Secret', 'ExecSecret'].includes(m.n)),
      );
      msgEl.innerHTML = icon(
        isPromptIcon ? 'eye' : z === 1 ? 'wave' : 'sun',
      );
      useBtn.innerHTML = icon(canInspect ? 'eye' : 'hand');
      useBtn.classList.toggle('use-ready', canInspect);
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
          const eastExit = levels?.[0].events.find((ev) => ev.n === 'EastExit');
          if (
            z === 0 &&
            eastExit &&
            player.x === eastExit.x &&
            player.y === eastExit.y
          ) {
            transitionMap('sanctum', () => {
              checkpointSave();
              z = 3;
              player.face = 2;
              player.reset(2, 8);
              lastStepX = player.x;
              lastStepY = player.y;
              checkpointSave();
            });
          } else if (z === 3 && player.x === 0 && player.y === 8) {
            transitionMap('sanctum', () => {
              checkpointSave();
              z = 0;
              player.face = 1;
              player.reset(
                eastExit ? eastExit.x - 1 : 40,
                eastExit ? eastExit.y : 8,
              );
              lastStepX = player.x;
              lastStepY = player.y;
              checkpointSave();
            });
          }
        }
        if (state.wardenPos !== null) {
          const dt = Math.min(55, Math.max(0, now - guardStamp)) / 1000;
          guardStamp = Math.max(guardStamp, now);
          let remain = dt * 5.6;
          let [wx, wy] = state.wardenPos;
          while (remain > 0 && guardLeg < GUARD_PATH.length) {
            const [tx, ty] = GUARD_PATH[guardLeg];
            const dx = tx - wx;
            const dy = ty - wy;
            const dist = Math.hypot(dx, dy);
            if (dist <= remain) {
              wx = tx;
              wy = ty;
              remain -= dist;
              guardLeg++;
            } else {
              wx += (dx / dist) * remain;
              wy += (dy / dist) * remain;
              remain = 0;
            }
          }
          if (guardLeg >= GUARD_PATH.length) {
            state.wardenPos = null;
          } else {
            state.wardenPos = [wx, wy];
          }
        }
        draw(now);
        if (
          player.moving ||
          state.wardenPos !== null ||
          (z === 1 && screenRef.current === 'play')
        ) {
          update();
        }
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
        id === 'GrateGleam' ||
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
        else if (n === 'ExecOut') player.face = 0;
        else if (n === 'ExecSecret') player.face = 3;
        else if (n === 'GreenOut') player.face = 2;
        else if (n === 'GreenDoor') player.face = 1;
        player.reset(
          e.x +
            (n === 'GreenOut'
              ? 1
              : n === 'Fissure' || n === 'GreenDoor'
                ? -1
                : 0),
          e.y +
            (n === 'Secret' || n === 'ExecOut'
              ? 1
              : n === 'Out' || n === 'ExecSecret'
                ? -1
                : 0),
        );
        lastStepX = player.x;
        lastStepY = player.y;
        if (!silent) checkpointSave();
      };

      if (!silent && floorChanged) {
        const kind: TransitionKind =
          sound ??
          (i === 2 || prevFloor === 2 || i === 4 || prevFloor === 4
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
            : z === 2
              ? levels?.[1].events.find((ev) => ev.n === 'VaultVent')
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
          player.reset(2, 8);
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
      if (n === 'VaultVent') {
        const target = levels?.[2].events.find((ev) => ev.n === 'Fixed');
        if (!target) return;
        transitionMap('peekUp', () => {
          checkpointSave();
          z = 2;
          state.underGrate = true;
          player.face = 0;
          player.reset(target.x, target.y);
          lastStepX = player.x;
          lastStepY = player.y;
          checkpointSave();
        });
        return;
      }
      if (n === 'SanctumVent') {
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
      if (n === 'Secret') {
        enterSecretWithDoorAnim(2, 'Out', 3, -1);
        return;
      }
      if (n === 'ExecSecret') {
        enterSecretWithDoorAnim(4, 'ExecOut', 0, 1);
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
          state.wardenPos = [e.x, e.y];
          guardLeg = 0;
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
      (x, y) => {
        if (!levels) return false;
        if (z === 2 && !transitioning) {
          const outEv = levels[2].events.find((ev) => ev.n === 'Out');
          if (outEv && x === outEv.x && y === outEv.y + 1) {
            jump(0, 'Secret');
            return false;
          }
        }
        if (z === 4 && !transitioning) {
          const execOut = levels[4].events.find((ev) => ev.n === 'ExecOut');
          if (execOut && x === execOut.x && y === execOut.y - 1) {
            jump(3, 'ExecSecret');
            return false;
          }
        }
        return state.canEnter(levels[z], x, y);
      },
      useAction,
    );
    clearWalkerRef.current = () => {
      player.clear();
      clearActiveDpadHighlight();
    };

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

    const onBlur = () => {
      player.clear();
      clearActiveDpadHighlight();
    };
    const onResize = () => {
      draw();
      update();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    // 统一虚拟十字键：支持按下单点 + 拇指滑动连续转向
    let activeDpadPointer: number | null = null;
    let activeDpadDir: Direction | null = null;

    const dpadButtons = Array.from(
      mainEl.querySelectorAll<HTMLButtonElement>('[data-i]'),
    );

    function setActiveDpadHighlight(dir: Direction | null) {
      for (const btn of dpadButtons) {
        const match = dir !== null && Number(btn.dataset.i) === dir;
        btn.classList.toggle('dpad-active', match);
      }
    }

    function clearActiveDpadHighlight() {
      activeDpadPointer = null;
      activeDpadDir = null;
      setActiveDpadHighlight(null);
    }

    function resolveDpadDirection(
      clientX: number,
      clientY: number,
      target: EventTarget | null,
      allowDeadzone: boolean,
    ): Direction | null {
      if (!allowDeadzone && target instanceof Element) {
        const btn = target.closest<HTMLButtonElement>('[data-i]');
        if (btn && btn.dataset.i !== undefined) {
          return Number(btn.dataset.i) as Direction;
        }
      }
      if (!dpadEl) return null;
      const rect = dpadEl.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      if (allowDeadzone && Math.hypot(dx, dy) < 10) {
        return activeDpadDir;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        return dx < 0 ? 1 : 2;
      }
      return dy < 0 ? 3 : 0;
    }

    function applyDpadDir(pointerId: number, dir: Direction | null) {
      const key = 'dpad-' + pointerId;
      if (dir === null) {
        player.release(key);
        setActiveDpadHighlight(null);
        activeDpadDir = null;
        return;
      }
      if (activeDpadDir === dir) return;
      if (activeDpadDir !== null) {
        player.release(key);
      }
      activeDpadDir = dir;
      setActiveDpadHighlight(dir);
      input(key, dir);
    }

    const onDpadPointerDown = (e: PointerEvent) => {
      if (!dpadEl || isModalBlocked()) return;
      e.preventDefault();
      if (activeDpadPointer !== null) {
        player.release('dpad-' + activeDpadPointer);
      }
      activeDpadPointer = e.pointerId;
      try {
        dpadEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events without active pointer
      }
      const dir = resolveDpadDirection(e.clientX, e.clientY, e.target, false);
      applyDpadDir(e.pointerId, dir);
    };

    const onDpadPointerMove = (e: PointerEvent) => {
      if (activeDpadPointer !== e.pointerId) return;
      if (isModalBlocked()) {
        player.release('dpad-' + e.pointerId);
        clearActiveDpadHighlight();
        return;
      }
      e.preventDefault();
      const dir = resolveDpadDirection(e.clientX, e.clientY, null, true);
      applyDpadDir(e.pointerId, dir);
    };

    const onDpadPointerEnd = (e: PointerEvent) => {
      if (activeDpadPointer !== e.pointerId) return;
      player.release('dpad-' + e.pointerId);
      clearActiveDpadHighlight();
      update();
    };

    if (dpadEl) {
      dpadEl.addEventListener('pointerdown', onDpadPointerDown);
      dpadEl.addEventListener('pointermove', onDpadPointerMove);
      dpadEl.addEventListener('pointerup', onDpadPointerEnd);
      dpadEl.addEventListener('pointercancel', onDpadPointerEnd);
      dpadEl.addEventListener('lostpointercapture', onDpadPointerEnd);
    }

    // 画布轻触交互：当面前存在可交互对象或处于井盖窥视态时，直接轻触地图即可交互
    let canvasTap: { id: number; x: number; y: number; time: number } | null = null;
    const onCanvasPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isModalBlocked()) return;
      canvasTap = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now() };
    };
    const onCanvasPointerUp = (e: PointerEvent) => {
      if (!canvasTap || canvasTap.id !== e.pointerId) return;
      const dist = Math.hypot(e.clientX - canvasTap.x, e.clientY - canvasTap.y);
      const elapsed = performance.now() - canvasTap.time;
      canvasTap = null;
      if (dist <= 14 && elapsed <= 320 && !isModalBlocked()) {
        if (state.underGrate || near()) {
          interact();
        }
      }
    };
    const onCanvasPointerCancel = () => {
      canvasTap = null;
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    canvas.addEventListener('pointerup', onCanvasPointerUp);
    canvas.addEventListener('pointercancel', onCanvasPointerCancel);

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
          player.reset(sp ? sp.x : 28, sp ? sp.y : 13);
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
        const [walkImg, projectJson, elfImg, orcImg, skeletonImg, nagaImg, demonImg] =
          await Promise.all([
            loadImage(walkUrl),
            fetch(ldtkUrl).then((r) => {
              if (!r.ok) throw Error('ldtk');
              return r.json() as Promise<Project>;
            }),
            loadImage(npcUrls.Elf),
            loadImage(npcUrls.Orc),
            loadImage(npcUrls.Skeleton),
            loadImage(npcUrls.Naga),
            loadImage(npcUrls.Demon),
          ]);
        if (cancelled) return;
        await view.init(canvas, walkImg, {
          Elf: elfImg,
          Orc: orcImg,
          Skeleton: skeletonImg,
          Naga: nagaImg,
          Demon: demonImg,
        });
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
      if (secretAnimRaf) cancelAnimationFrame(secretAnimRaf);
      if (fadeTimerA) window.clearTimeout(fadeTimerA);
      if (fadeTimerB) window.clearTimeout(fadeTimerB);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (dpadEl) {
        dpadEl.removeEventListener('pointerdown', onDpadPointerDown);
        dpadEl.removeEventListener('pointermove', onDpadPointerMove);
        dpadEl.removeEventListener('pointerup', onDpadPointerEnd);
        dpadEl.removeEventListener('pointercancel', onDpadPointerEnd);
        dpadEl.removeEventListener('lostpointercapture', onDpadPointerEnd);
      }
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      canvas.removeEventListener('pointerup', onCanvasPointerUp);
      canvas.removeEventListener('pointercancel', onCanvasPointerCancel);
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
  const showTouchControls =
    settings.showControls && (viewportInfo.isTouchLayout || hasSeenTouch);
  const layoutMode = viewportInfo.isPortraitMobile
    ? 'portrait'
    : viewportInfo.isLandscapeMobile
      ? 'landscape-mobile'
      : 'desktop';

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
        data-layout={layoutMode}
        data-touch-controls={showTouchControls ? 'on' : 'off'}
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
              id="settings-btn"
              aria-label="游戏设置"
              onClick={() => {
                sfx.playClick();
                setOverlay('settings');
              }}
            >
              <OntoGlyph id="tune" size={20} color="currentColor" />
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

        <footer
          id="touch-controls"
          className={showTouchControls ? 'touch-controls-bar' : 'touch-controls-bar controls-hidden'}
          aria-label="触控操作区"
        >
          <div
            ref={dpadRef}
            className="touch-dpad"
            role="group"
            aria-label="方向控制"
          >
            <button
              type="button"
              className="dpad-btn dpad-up"
              data-i="3"
              aria-label="向上移动"
              dangerouslySetInnerHTML={{ __html: icon('up') }}
            />
            <button
              type="button"
              className="dpad-btn dpad-left"
              data-i="1"
              aria-label="向左移动"
              dangerouslySetInnerHTML={{ __html: icon('back') }}
            />
            <span className="dpad-hub" aria-hidden="true" />
            <button
              type="button"
              className="dpad-btn dpad-right"
              data-i="2"
              aria-label="向右移动"
              dangerouslySetInnerHTML={{ __html: icon('next') }}
            />
            <button
              type="button"
              className="dpad-btn dpad-down"
              data-i="0"
              aria-label="向下移动"
              dangerouslySetInnerHTML={{ __html: icon('down') }}
            />
          </div>

          <div id="msg" ref={msgRef} className="touch-status-emblem" aria-hidden="true" />

          <div className="touch-action-zone">
            <button
              type="button"
              id="use"
              ref={useBtnRef}
              aria-label="交互与调查"
              dangerouslySetInnerHTML={{ __html: icon('hand') }}
            />
          </div>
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
          canToggleTouchControls={viewportInfo.isTouchLayout || hasSeenTouch}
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

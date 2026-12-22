import { useEffect, useRef, useState } from 'react';
import { CardShowcaseModal } from './components/CardShowcaseModal';
import { parse, Story } from './pet/map';
import type { Level, Project } from './pet/map';
import { dirs, Walker } from './pet/movement';
import type { Direction } from './pet/movement';
import { View } from './pet/renderer';
import { icon, runes } from './pet/symbols';

const NAMES = ['Add', 'Subtract', 'Multiply', 'Divide'] as const;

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

export default function App() {
  const [overlay, setOverlay] = useState<'cards' | 'glossary' | null>(null);
  const overlayRef = useRef<'cards' | 'glossary' | null>(null);
  const clearWalkerRef = useRef<() => void>(() => {});

  const mainRef = useRef<HTMLElement>(null);
  const levelRef = useRef<HTMLElement>(null);
  const bagRef = useRef<HTMLDivElement>(null);
  const viewBtnRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resetBtnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  const useBtnRef = useRef<HTMLButtonElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const optsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    overlayRef.current = overlay;
    if (overlay !== null) {
      clearWalkerRef.current();
    }
  }, [overlay]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const base = import.meta.env.BASE_URL;
    const defaultAtlasUrl = `${base}pet/Deck.png?v=9`;
    const walkUrl = `${base}pet/Ranger.png`;
    const ldtkUrl = `${base}pet/Pet.ldtk?v=9`;

    const dlg = dlgRef.current!;
    const bodySlot = bodyRef.current!;
    const optsSlot = optsRef.current!;
    const levelEl = levelRef.current!;
    const bagEl = bagRef.current!;
    const msgEl = msgRef.current!;
    const viewBtn = viewBtnRef.current!;
    const resetBtn = resetBtnRef.current!;
    const useBtn = useBtnRef.current!;
    const fileInput = fileRef.current!;
    const canvas = canvasRef.current!;
    const mainEl = mainRef.current!;

    const view = new View();
    let levels: Level[] | null = null;
    let z = 0;
    let wide = false;
    let state = new Story();
    let guardStamp = 0;

    const isModalBlocked = () => dlg.open || overlayRef.current !== null;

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
      view.draw(levels[z], state, player, wide, m);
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
      bagEl.innerHTML =
        runes.map((k, i) => icon(k, !state.seen.has(NAMES[i]))).join('') +
        (state.key ? icon('key') : '') +
        (state.greenKey ? icon('key', false, 'jade') : '') +
        (state.cache ? icon('card') : '');
      bagEl.dataset.count = String(state.seen.size);
      viewBtn.innerHTML = icon(wide ? 'back' : 'map');
    }

    function update() {
      if (cancelled || rafId) return;
      rafId = requestAnimationFrame((now) => {
        rafId = 0;
        if (cancelled) return;
        player.tick(now);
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
      dlg.dataset.scene = id;
      bodySlot.replaceChildren();
      dlg.dispatchEvent(new CustomEvent('prepare', { detail: { id, slot: bodySlot } }));
      optsSlot.replaceChildren();
      function addButton(symbol: string, fn?: () => void) {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = icon(symbol);
        b.setAttribute('aria-label', symbol === 'check' ? '确认' : '返回');
        b.onclick = () => {
          dlg.close();
          fn?.();
          draw();
        };
        optsSlot.append(b);
      }
      addButton('check', confirm);
      if (confirm) addButton('back');
      dlg.showModal();
      draw();
    }

    function jump(i: number, n: string) {
      if (!levels) return;
      const e = levels[i].events.find((ev) => ev.n === n);
      if (!e) {
        panel('failure');
        return;
      }
      z = i;
      if (n === 'Out') player.face = 3;
      else if (n === 'Secret') player.face = 0;
      else if (n === 'GreenOut') player.face = 2;
      else if (n === 'GreenDoor') player.face = 1;
      player.reset(
        e.x + (n === 'GreenOut' ? 1 : n === 'Fissure' || n === 'GreenDoor' ? -1 : 0),
        e.y + (n === 'Secret' ? 1 : n === 'Out' ? -1 : 0),
      );
      draw();
    }

    function start() {
      if (!levels) return;
      state = new Story();
      wide = false;
      player.face = 0;
      jump(0, 'Spawn');
    }

    function useAction() {
      if (isModalBlocked()) return;
      const e = near();
      if (!e) return;
      const n = e.n;
      const i = (NAMES as readonly string[]).indexOf(n);
      if (i >= 0) {
        state.seen.add(n);
        panel(n);
        return;
      }
      if (n === 'GreenDoor') {
        if (!state.greenKey) {
          panel('locked');
          return;
        }
        panel('GreenDoor', () => jump(3, 'GreenOut'));
        return;
      }
      const dest = DESTINATIONS[n];
      if (dest) {
        panel(n, () => jump(...dest));
        return;
      }
      if (n === 'Warden') {
        const back = player.x < e.x;
        panel(back ? 'WardenBack' : 'WardenFront', () => {
          state.pass = state.key = true;
          state.wardenX = e.x;
          guardStamp = performance.now();
          update();
        });
        return;
      }
      if (['Opposite', 'Locked', 'Seal'].includes(n)) {
        if (n !== 'Opposite' && !state.key) {
          panel('locked');
          return;
        }
        state.opened.add(e);
        panel('open');
        return;
      }
      if (n === 'GreenKey') state.greenKey = true;
      if (n === 'Cache') state.cache = true;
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
      if (isModalBlocked() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!Object.hasOwn(KEYS, k) && !['e', ' ', 'enter', 'm'].includes(k)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (Object.hasOwn(KEYS, k)) input(e.code, KEYS[k]);
      else if (k === 'm') viewBtn.click();
      else interact();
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

    useBtn.onclick = interact;
    resetBtn.onclick = start;
    viewBtn.onclick = () => {
      wide = !wide;
      draw();
    };

    async function loadProject(p: Project, url: string) {
      const maps = parse(p);
      const im = await loadImage(url);
      if (cancelled) return;
      if (im.width !== 576 || im.height !== 240) throw Error('atlas');
      view.setAtlas(im);
      levels = maps;
      start();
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
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        (document.activeElement as HTMLButtonElement | null)?.click();
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const buttons = Array.from(dlg.querySelectorAll('button'));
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
      if (rafId) cancelAnimationFrame(rafId);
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

  return (
    <>
      <main id="pet-root" ref={mainRef}>
        <i hidden id="level" ref={levelRef} />
        <header>
          <div id="bag" ref={bagRef} />
          <nav>
            <button
              type="button"
              id="cards"
              aria-label="卡面展示"
              onClick={() => setOverlay('cards')}
              dangerouslySetInnerHTML={{ __html: icon('card') }}
            />
            <button
              type="button"
              id="glossary"
              aria-label="词表"
              onClick={() => setOverlay('glossary')}
              dangerouslySetInnerHTML={{ __html: icon('book') }}
            />
            <button
              type="button"
              id="view"
              ref={viewBtnRef}
              aria-label="地图"
              dangerouslySetInnerHTML={{ __html: icon('map') }}
            />
            <label aria-label="导入">
              <span
                id="folder"
                dangerouslySetInnerHTML={{ __html: icon('folder') }}
              />
              <input
                ref={fileRef}
                type="file"
                id="file"
                multiple
                accept=".ldtk,.png"
                hidden
              />
            </label>
            <button
              type="button"
              id="reset"
              ref={resetBtnRef}
              aria-label="重来"
              dangerouslySetInnerHTML={{ __html: icon('reset') }}
            />
          </nav>
        </header>

        <div id="frame">
          <canvas id="map" ref={canvasRef} />
        </div>

        <footer>
          <nav id="controls">
            <button
              type="button"
              data-i="1"
              aria-label="左"
              dangerouslySetInnerHTML={{ __html: icon('back') }}
            />
            <button
              type="button"
              data-i="3"
              aria-label="上"
              dangerouslySetInnerHTML={{ __html: icon('up') }}
            />
            <button
              type="button"
              data-i="0"
              aria-label="下"
              dangerouslySetInnerHTML={{ __html: icon('down') }}
            />
            <button
              type="button"
              data-i="2"
              aria-label="右"
              dangerouslySetInnerHTML={{ __html: icon('next') }}
            />
          </nav>
          <div id="msg" ref={msgRef} />
          <button
            type="button"
            id="use"
            ref={useBtnRef}
            aria-label="调查"
            dangerouslySetInnerHTML={{ __html: icon('hand') }}
          />
        </footer>
      </main>

      <dialog id="dlg" ref={dlgRef}>
        <div id="body" ref={bodyRef} />
        <nav id="opts" ref={optsRef} />
      </dialog>

      {overlay === 'cards' && (
        <CardShowcaseModal onClose={() => setOverlay(null)} />
      )}

      {overlay === 'glossary' && (
        <div
          id="glossary-modal"
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="词表"
          onClick={() => setOverlay(null)}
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
                onClick={() => setOverlay(null)}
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

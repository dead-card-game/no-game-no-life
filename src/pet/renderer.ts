import {
  Application,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Texture,
} from 'pixi.js';
import { S } from './map';
import type { Level, Story, Tile } from './map';
import type { Walker } from './movement';

const uprightEvents = new Set([
  'Warden',
  'Locked',
  'Opposite',
  'Seal',
  'GreenDoor',
  'GreenKey',
  'Add',
  'Subtract',
  'Multiply',
  'Divide',
  'Secret',
  'Fissure',
]);

const SIGN_RE = /^(Study|Cell)Sign([1-4])$/;

function parseSignEvent(name: string): { kind: 'Study' | 'Cell'; num: number } | null {
  const m = SIGN_RE.exec(name);
  if (!m) return null;
  return { kind: m[1] as 'Study' | 'Cell', num: Number(m[2]) };
}

function drawTernaryOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxR: number,
  num: number,
  litFill: string,
) {
  // 1..3 => 1 ring [num]; 4 => 2 rings [1, 1]
  const digits = num <= 3 ? [num] : [1, 1];
  const ringCount = digits.length;
  const centerGap = ringCount === 1 ? 0 : 4.5;
  const ringWidth = (maxR - centerGap) / ringCount;
  const sectors: [number, number][] = [
    [4, 116],
    [124, 236],
    [244, 356],
  ];

  // Parchment medallion backing
  ctx.beginPath();
  ctx.arc(cx, cy, maxR + 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fbf2d8';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#2a211d';
  ctx.stroke();

  for (let ringIdx = 0; ringIdx < ringCount; ringIdx++) {
    const digit = digits[ringIdx];
    const rIn =
      ringIdx === 0 && ringCount === 1 ? 0 : centerGap + ringIdx * ringWidth + 1;
    const rOut = centerGap + (ringIdx + 1) * ringWidth - 1;

    for (let secIdx = 0; secIdx < 3; secIdx++) {
      const [a0Deg, a1Deg] = sectors[secIdx];
      const a0 = ((a0Deg - 90) * Math.PI) / 180;
      const a1 = ((a1Deg - 90) * Math.PI) / 180;
      const lit = secIdx < digit;

      ctx.beginPath();
      if (rIn <= 0.5) {
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, rOut, a0, a1, false);
        ctx.closePath();
      } else {
        ctx.arc(cx, cy, rOut, a0, a1, false);
        ctx.arc(cx, cy, rIn, a1, a0, true);
        ctx.closePath();
      }
      ctx.fillStyle = lit ? litFill : 'rgba(42, 33, 29, 0.14)';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#2a211d';
      ctx.stroke();
    }
  }

  if (ringCount > 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, centerGap - 1), 0, Math.PI * 2);
    ctx.fillStyle = '#2a211d';
    ctx.fill();
  }
}

function createPlaqueTexture(kind: 'Study' | 'Cell', num: number): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // Drop shadow on wall/bars
  ctx.fillStyle = 'rgba(18, 13, 9, 0.42)';
  ctx.beginPath();
  ctx.roundRect(12, 18, 72, 68, 10);
  ctx.fill();

  // Hanging cord / nails
  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, 15);
  ctx.lineTo(48, 6);
  ctx.lineTo(68, 15);
  ctx.stroke();

  ctx.fillStyle = '#d9b566';
  ctx.beginPath();
  ctx.arc(48, 7, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#2a211d';
  ctx.stroke();

  // Wooden board body
  const grad = ctx.createLinearGradient(0, 14, 0, 82);
  if (kind === 'Study') {
    grad.addColorStop(0, '#c89252');
    grad.addColorStop(1, '#966530');
  } else {
    grad.addColorStop(0, '#9c7856');
    grad.addColorStop(1, '#6f5139');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(10, 14, 76, 68, 9);
  ctx.fill();

  // Subtle woodgrain lines
  ctx.strokeStyle = 'rgba(42, 28, 16, 0.22)';
  ctx.lineWidth = 1.6;
  for (const gy of [26, 40, 68, 76]) {
    ctx.beginPath();
    ctx.moveTo(15, gy);
    ctx.lineTo(81, gy);
    ctx.stroke();
  }

  // Board dark ink outline
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#2a211d';
  ctx.beginPath();
  ctx.roundRect(10, 14, 76, 68, 9);
  ctx.stroke();

  // Inner accent trim distinguishing Study (gold/jade) vs Cell (slate/terracotta)
  ctx.lineWidth = 2;
  ctx.strokeStyle = kind === 'Study' ? '#f5d47a' : '#d8b798';
  ctx.beginPath();
  ctx.roundRect(15, 19, 66, 58, 6);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = kind === 'Study' ? '#f2cf66' : '#b7c2c9';
  for (const [rx, ry] of [
    [20, 24],
    [76, 24],
    [20, 72],
    [76, 72],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clearly visible ternary number dial in the center of the plaque
  drawTernaryOnCanvas(
    ctx,
    48,
    48,
    22,
    num,
    kind === 'Study' ? '#d99b26' : '#c4573b',
  );

  return Texture.from(c);
}

/**
 * 井底深井阴影贴图（位于角色下方）：外圈石沿 + 中心暗井底。
 */
function createGratePitTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // 嵌在地板瓷砖里的石槽外沿
  ctx.beginPath();
  ctx.ellipse(48, 52, 40, 32, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#5c5448';
  ctx.fill();

  // 深不见底的纯黑井口底色
  ctx.beginPath();
  ctx.ellipse(48, 49, 34, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#070909';
  ctx.fill();

  return Texture.from(c);
}

/**
 * 缝隙透明的封死铁栅格井盖贴图（位于角色上方）：
 * - 金属外环与铁栅条不透明
 * - 铁栅之间的缝隙完全透明，可清楚透出底下的角色
 */
function createGrateCoverTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // 1. 铁栅条（裁剪在井口内孔椭圆内，缝隙保持透明）
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(48, 48, 30, 22, 0, 0, Math.PI * 2);
  ctx.clip();

  // 极淡内孔阴影，增强纵深但不遮挡角色
  ctx.fillStyle = 'rgba(15, 27, 25, 0.14)';
  ctx.fillRect(16, 24, 64, 48);

  // 5 根竖直铁栏杆（深色描边 + 钢灰高光）
  for (const bx of [26, 36, 46, 56, 66]) {
    ctx.fillStyle = '#2d3534';
    ctx.fillRect(bx - 1, 22, 5, 52);
    ctx.fillStyle = '#7c8f8a';
    ctx.fillRect(bx, 22, 2.2, 52);
  }
  // 水平加固细横档
  ctx.fillStyle = '#2d3534';
  ctx.fillRect(16, 46, 64, 4.5);
  ctx.fillStyle = '#748782';
  ctx.fillRect(16, 46.8, 64, 1.8);
  ctx.restore();

  // 2. 不透明金属外环（使用 evenodd 挖空中心圆孔，确保缝隙透明）
  ctx.beginPath();
  ctx.ellipse(48, 50, 39, 31, 0, 0, Math.PI * 2);
  ctx.ellipse(48, 48, 30, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#383938';
  ctx.fill('evenodd');

  ctx.beginPath();
  ctx.ellipse(48, 48, 37, 29, 0, 0, Math.PI * 2);
  ctx.ellipse(48, 48, 30, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#9b987f';
  ctx.fill('evenodd');

  // 内孔金属边暗线描边
  ctx.beginPath();
  ctx.ellipse(48, 48, 30, 22, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#2a211d';
  ctx.stroke();

  return Texture.from(c);
}

function frame(tex: Texture, x: number, y: number, w = S, h = S) {
  return new Texture({ source: tex.source, frame: new Rectangle(x, y, w, h) });
}
function halo() {
  const c = document.createElement('canvas');
  c.width = c.height = 216;
  const ctx = c.getContext('2d')!,
    f = ctx.createRadialGradient(108, 108, 0, 108, 108, 108);
  f.addColorStop(0, '#ffffff99');
  f.addColorStop(0.4, '#ffffff44');
  f.addColorStop(1, '#ffffff00');
  ctx.fillStyle = f;
  ctx.fillRect(0, 0, 216, 216);
  return Texture.from(c);
}
export class View {
  app = new Application();
  private ready = false;
  private ground = new Container();
  private actors = new Container();
  private lights = new Container();
  private hero = new Sprite();
  private guard = new Sprite();
  private grateMask = new Graphics();
  private sheet: Texture[] = [];
  private atlas?: Texture;
  private glow = halo();
  private gratePitTex = createGratePitTexture();
  private grateCoverTex = createGrateCoverTexture();
  private loaded?: Level;
  private version = '';
  private frames = new Map<string, Texture>();
  private plaques = new Map<string, Texture>();
  async init(canvas: HTMLCanvasElement, hero: HTMLImageElement) {
    await this.app.init({
      canvas,
      autoStart: false,
      preference: ['webgl', 'canvas'],
      background: 0x31423a,
      roundPixels: true,
      width: 1008,
      height: 528,
    });
    this.ready = true;
    this.app.stop();
    this.actors.sortableChildren = true;
    this.app.stage.addChild(this.ground, this.actors, this.lights);
    const tex = Texture.from(hero);
    this.sheet = Array.from({ length: 12 }, (_, i) =>
      frame(tex, (i % 3) * 72, Math.floor(i / 3) * 72, 72, 72),
    );
    this.hero.anchor.set(0.5, 1);
    this.hero.scale.set(60 / 72);
  }
  destroy() {
    for (const t of this.frames.values()) t.destroy(false);
    this.frames.clear();
    for (const t of this.plaques.values()) t.destroy(true);
    this.plaques.clear();
    this.gratePitTex.destroy(true);
    this.grateCoverTex.destroy(true);
    this.grateMask.destroy();
    this.atlas?.destroy(true);
    if (this.ready) {
      this.app.destroy(false, { children: true });
      this.ready = false;
    }
  }
  setAtlas(img: HTMLImageElement) {
    this.loaded = undefined;
    for (const t of this.frames.values()) t.destroy(false);
    this.frames.clear();
    this.atlas?.destroy(true);
    this.atlas = Texture.from(img);
  }
  private crop(x: number, y: number, w = S, h = S) {
    const id = [x, y, w, h].join(',');
    if (!this.frames.has(id))
      this.frames.set(id, frame(this.atlas!, x, y, w, h));
    return this.frames.get(id)!;
  }
  private rebuild(l: Level, state: Story) {
    this.hero.removeFromParent();
    this.guard.removeFromParent();
    this.grateMask.removeFromParent();
    for (const layer of [this.ground, this.actors, this.lights]) {
      for (const obj of layer.removeChildren()) obj.destroy();
    }
    const light = (x: number, y: number, color: number) => {
      const sp = this.lights.addChild(new Sprite(this.glow));
      sp.anchor.set(0.5);
      sp.tint = color;
      sp.position.set(x + 24, y + 24);
      sp.blendMode = 'add';
      sp.alpha = 0.38;
    };
    const paint = (t: Tile, layer: Container) => {
      const [x, y] = t.px,
        sp = layer.addChild(new Sprite(this.crop(t.src[0], t.src[1])));
      sp.anchor.set(0.5);
      sp.position.set(x + 24, y + 24);
      sp.alpha = t.a ?? 1;
      if (t.f & 1) sp.scale.x = -1;
      if (t.f & 2) sp.scale.y = -1;
      sp.zIndex = y + S;
      if (t.t === 24 || t.t === 26) light(x, y, 0xff9132);
    };
    l.ground.forEach((t) => paint(t, this.ground));
    l.props.forEach((t) => {
      const gx = Math.round(t.px[0] / S),
        gy = Math.round(t.px[1] / S);
      paint(t, l.solid[gy * l.w + gx] ? this.actors : this.ground);
    });
    const paintOpenJadeDoor = (dx: number, dy: number) => {
      const tx = 5 * S,
        ty = 2 * S;
      const leftPost = this.ground.addChild(new Sprite(this.crop(tx, ty, 7, S)));
      leftPost.position.set(dx, dy);
      const rightPost = this.ground.addChild(
        new Sprite(this.crop(tx + 41, ty, 7, S)),
      );
      rightPost.position.set(dx + 41, dy);
      const lintel = this.ground.addChild(
        new Sprite(this.crop(tx + 6, ty, 36, 4)),
      );
      lintel.position.set(dx + 6, dy);
    };
    for (const e of l.events) {
      const x = e.x * S,
        y = e.y * S;
      const sign = parseSignEvent(e.n);
      if (sign) {
        let plaqueTex = this.plaques.get(e.n);
        if (!plaqueTex) {
          plaqueTex = createPlaqueTexture(sign.kind, sign.num);
          this.plaques.set(e.n, plaqueTex);
        }
        const sp = this.actors.addChild(new Sprite(plaqueTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 4;
        continue;
      }
      if (e.n === 'EastExit') {
        light(x, y, 0xffe4a0);
        continue;
      }
      if (e.n === 'GreenOut') {
        paintOpenJadeDoor(x, y);
        continue;
      }
      if (e.n === 'GreenDoor' && state.opened.has(e)) {
        paintOpenJadeDoor(x, y);
        continue;
      }
      if (e.n === 'Secret') {
        // 暗道：改为普通墙面，微微向上抬起 3px，与地面接壤处发黑透出底缝与微弱阴影
        const seam = this.ground.addChild(
          new Graphics()
            .rect(x, y + S - 5, S, 6)
            .fill({ color: 0x0b0f0e, alpha: 0.92 })
            .rect(x + 1, y + S + 1, S - 2, 3)
            .fill({ color: 0x0b0f0e, alpha: 0.34 }),
        );
        seam.zIndex = y + S + 1;

        const wall = this.ground.addChild(new Sprite(this.crop(0, S, S, S)));
        wall.position.set(x, y - 3);
        wall.zIndex = y + S + 2;

        const rim = this.ground.addChild(
          new Graphics()
            .rect(x, y + S - 5, S, 2)
            .fill({ color: 0x1a1d1b, alpha: 0.65 })
            .rect(x, y - 3, 1, S - 2)
            .fill({ color: 0x0f1413, alpha: 0.25 })
            .rect(x + S - 1, y - 3, 1, S - 2)
            .fill({ color: 0x0f1413, alpha: 0.25 }),
        );
        rim.zIndex = y + S + 3;
        continue;
      }
      const tex = e.t && this.crop(e.t.x, e.t.y, e.t.w, e.t.h),
        top = y;
      if (
        (e.n === 'Cache' && state.cache) ||
        (e.n === 'GreenKey' && state.greenKey) ||
        (e.n === 'Beacon' && state.beacon)
      )
        continue;
      if (!state.active(e)) continue;
      if (!tex) continue;
      if (e.n === 'Beacon') {
        const aura = this.ground.addChild(
          new Sprite(this.crop(3 * S, 4 * S, S, S)),
        );
        aura.position.set(x, top);
        aura.alpha = 0.72;
      }
      if (e.n === 'Fixed') {
        const pit = this.ground.addChild(new Sprite(this.gratePitTex));
        pit.position.set(x, top);
        pit.width = S;
        pit.height = S;
        pit.zIndex = top + S + 1;

        const coverLayer = state.underGrate ? this.actors : this.ground;
        const cover = coverLayer.addChild(new Sprite(this.grateCoverTex));
        cover.position.set(x, top);
        cover.width = S;
        cover.height = S;
        cover.zIndex = top + S + (state.underGrate ? 10 : 2);
        continue;
      }
      const upright = uprightEvents.has(e.n);
      const sp = (upright ? this.actors : this.ground).addChild(
        new Sprite(tex),
      );
      sp.position.set(x, top);
      sp.zIndex = top + S + (e.n === 'GreenKey' ? 1 : 0);
      if (e.n === 'Skylight' || e.n === 'SanctumVent')
        this.lights.addChild(
          new Graphics()
            .poly([
              x + 4,
              y + 22,
              x + 28,
              y + 22,
              x + 55,
              y - 70,
              x + 40,
              y - 70,
            ])
            .fill({
              color: e.n === 'SanctumVent' ? 0xbfffe2 : 0xffedc1,
              alpha: e.n === 'SanctumVent' ? 0.24 : 0.2,
            }),
        );
      if (
        ['Beacon', 'Skylight', 'SanctumVent', 'UpA', 'UpB', 'UpC', 'GreenKey'].includes(
          e.n,
        )
      )
        light(x, y, 0x77efe2);
      if (e.n === 'SanctumDrop') light(x, y, 0xffe4a0);
    }
    this.actors.addChild(this.grateMask, this.guard, this.hero);
  }
  draw(l: Level, state: Story, player: Walker, _wide = false) {
    if (!this.ready) return;
    const openedSig = Array.from(state.opened)
      .map((p) => `${p.n}@${p.x},${p.y}`)
      .sort()
      .join(';');
    const key = [
      openedSig,
      state.pass,
      state.cache,
      state.greenKey,
      state.beacon,
      state.underGrate,
    ].join('/');
    if (this.loaded !== l || key !== this.version) {
      this.rebuild(l, state);
      this.loaded = l;
      this.version = key;
    }
    const w = Math.min(l.w, 21),
      h = Math.min(l.h, 11);
    if (this.app.screen.width !== w * S || this.app.screen.height !== h * S)
      this.app.renderer.resize(w * S, h * S);
    const x = Math.round(player.rx * S),
      y = Math.round(player.ry * S);
    const left = Math.min((l.w - w) * S, Math.max(0, x - (w >> 1) * S));
    const top = Math.min((l.h - h) * S, Math.max(0, y - (h >> 1) * S));
    this.app.stage.position.set(-left, -top);
    if (
      state.wardenX !== null &&
      l.events.some((e) => e.n === 'Warden')
    ) {
      const bob = Math.round(Math.abs(Math.sin(state.wardenX * Math.PI * 2)) * 2);
      this.guard.visible = true;
      this.guard.texture = this.crop(9 * S, 4 * S);
      this.guard.position.set(Math.round(state.wardenX * S), 9 * S - bob);
      this.guard.zIndex = 9 * S + S;
      this.guard.alpha = Math.min(1, Math.max(0, (state.wardenX - 2) / 0.75));
    } else {
      this.guard.visible = false;
    }
    this.hero.texture = this.sheet[player.face * 3 + player.pose];
    if (state.underGrate) {
      // 井盖外圈瓷砖不透明：用内孔椭圆遮罩把角色严格裁剪在井口内部，
      // 角色脸部居中对准井口，上方由透明缝隙铁栅格盖住
      this.grateMask
        .clear()
        .ellipse(x + 24, y + 24, 15, 11)
        .fill(0xffffff);
      this.grateMask.visible = true;
      this.hero.mask = this.grateMask;
      this.hero.position.set(x + 24, y + 54);
      this.hero.alpha = 1;
    } else {
      this.hero.mask = null;
      this.grateMask.visible = false;
      this.hero.position.set(x + 24, y + 48);
      this.hero.alpha = 1;
    }
    this.hero.zIndex = y + 49;
    this.app.render();
  }
}

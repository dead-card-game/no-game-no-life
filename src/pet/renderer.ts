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
  'GreenOut',
  'GreenKey',
  'Add',
  'Subtract',
  'Multiply',
  'Divide',
  'Secret',
  'Fissure',
]);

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
  private sheet: Texture[] = [];
  private atlas?: Texture;
  private glow = halo();
  private loaded?: Level;
  private version = '';
  private frames = new Map<string, Texture>();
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
    for (const e of l.events) {
      const x = e.x * S,
        y = e.y * S;
      let tex = e.t && this.crop(e.t.x, e.t.y, e.t.w, e.t.h),
        top = y;
      if (
        (e.n === 'Cache' && state.cache) ||
        (e.n === 'GreenKey' && state.greenKey)
      )
        continue;
      if (!state.active(e)) continue;
      if (!tex) continue;
      const upright = uprightEvents.has(e.n);
      const sp = (upright ? this.actors : this.ground).addChild(
        new Sprite(tex),
      );
      sp.position.set(x, top);
      sp.zIndex = top + S + (e.n === 'GreenKey' ? 1 : 0);
      if (e.n === 'Skylight')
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
            .fill({ color: 0xffedc1, alpha: 0.2 }),
        );
      if (['Beacon', 'Skylight', 'UpA', 'UpB', 'UpC', 'GreenKey'].includes(e.n))
        light(x, y, 0x77efe2);
    }
    this.actors.addChild(this.guard, this.hero);
  }
  draw(l: Level, state: Story, player: Walker, wide: boolean) {
    if (!this.ready) return;
    const key = [
      state.opened.size,
      state.pass,
      state.cache,
      state.greenKey,
    ].join('/');
    if (this.loaded !== l || key !== this.version) {
      this.rebuild(l, state);
      this.loaded = l;
      this.version = key;
    }
    const w = wide ? l.w : Math.min(l.w, innerWidth < 650 ? 11 : 21),
      h = wide ? l.h : Math.min(l.h, 11);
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
    this.hero.position.set(x + 24, y + 48);
    this.hero.zIndex = y + 49;
    this.app.render();
  }
}

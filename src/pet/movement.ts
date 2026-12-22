// Directions match the four rows of the single-character walking sheet.
export const dirs = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
] as const;
export type Direction = 0 | 1 | 2 | 3;
export const stepMs = 166.667;
export class Walker {
  x = 0;
  y = 0;
  face: Direction = 0;
  private progress = 0;
  private travel: Direction | null = null;
  private held = new Map<string, Direction>();
  private queued: Direction | null = null;
  private stride = 0;
  private stamp = 0;
  private last = 0;
  private action = false;
  private pass: (x: number, y: number) => boolean;
  private inspect: () => void;
  constructor(pass: (x: number, y: number) => boolean, inspect: () => void) {
    this.pass = pass;
    this.inspect = inspect;
  }
  get moving() {
    return this.travel !== null;
  }
  get rx() {
    return (
      this.x + (this.travel === null ? 0 : dirs[this.travel][0] * this.progress)
    );
  }
  get ry() {
    return (
      this.y + (this.travel === null ? 0 : dirs[this.travel][1] * this.progress)
    );
  }
  get pose() {
    return this.moving ? [1, 2, 1, 0][Math.floor(this.stride * 2) % 4] : 1;
  }
  reset(x: number, y: number) {
    this.clear();
    this.x = x;
    this.y = y;
    this.progress = this.stride = 0;
    this.travel = null;
  }
  clear() {
    this.held.clear();
    this.queued = null;
    this.action = false;
  }
  interact() {
    this.clear();
    if (this.moving) this.action = true;
    else this.inspect();
  }
  press(key: string, d: Direction) {
    if (this.action || this.held.has(key)) return;
    this.held.set(key, d);
    this.steer(d, true);
  }
  release(key: string) {
    if (!this.held.delete(key)) return;
    const d = [...this.held.values()].at(-1);
    if (d !== undefined) this.steer(d, false);
  }
  private steer(d: Direction, tap: boolean) {
    this.queued = null;
    if (this.travel === null) {
      this.last = performance.now();
      this.begin(d);
      return;
    }
    if (this.travel === d) return;
    if (this.travel + d === 3) {
      if (this.progress === 0) {
        this.travel = null;
        this.begin(d);
        return;
      }
      this.x += dirs[this.travel][0];
      this.y += dirs[this.travel][1];
      this.progress = 1 - this.progress;
      this.travel = this.face = d;
    } else if (tap && this.progress > 0.56) {
      this.queued = d;
      this.stamp = performance.now();
    }
  }
  private begin(d: Direction) {
    this.face = d;
    if (this.pass(this.x + dirs[d][0], this.y + dirs[d][1])) this.travel = d;
  }
  tick(now: number) {
    if (this.travel === null) return;
    const dt = Math.min(55, Math.max(0, now - this.last)) / stepMs;
    this.last = Math.max(this.last, now);
    this.progress += dt;
    this.stride += dt;
    if (this.progress < 1) return;
    this.x += dirs[this.travel][0];
    this.y += dirs[this.travel][1];
    const remainder = this.progress - 1;
    this.travel = null;
    this.progress = 0;
    if (this.action) {
      this.action = false;
      this.inspect();
      return;
    }
    const next =
      [...this.held.values()].at(-1) ??
      (now - this.stamp < 100 ? this.queued : null);
    this.queued = null;
    if (next !== null) this.begin(next);
    if (this.moving) this.progress = remainder;
    else this.stride = Math.round(this.stride);
  }
}

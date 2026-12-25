export const S = 48;
export type Rect = { x: number; y: number; w: number; h: number };
export type Point = { n: string; x: number; y: number; t: Rect | null };
export type Tile = {
  t: number;
  px: number[];
  src: number[];
  f: number;
  a: number;
};
interface Layer {
  __identifier: string;
  __gridSize: number;
  gridTiles: Tile[];
  intGridCsv: number[];
  entityInstances: {
    __identifier: string;
    __grid: number[];
    __tile: Rect | null;
  }[];
}
export type Project = {
  levels: {
    identifier: string;
    pxWid: number;
    pxHei: number;
    layerInstances: Layer[];
  }[];
};
export function parse(p: Project) {
  const maps = ['Kennel', 'Drains', 'Vault', 'Sanctum', 'Execution'].map((id) => {
    const l = p.levels.find((v) => v.identifier === id)!,
      w = l.pxWid / S,
      h = l.pxHei / S;
    const layer = (name: string) =>
      l.layerInstances.find((v) => v.__identifier === name)!;
    const solid = layer('Solid').intGridCsv;
    if (
      !Number.isInteger(w) ||
      !Number.isInteger(h) ||
      solid.length !== w * h ||
      l.layerInstances.some((v) => v.__gridSize !== S)
    )
      throw Error('grid');
    const events = layer('Events').entityInstances.map((e) => ({
      n: e.__identifier,
      x: e.__grid[0],
      y: e.__grid[1],
      t: e.__tile,
    }));
    return {
      id,
      w,
      h,
      solid,
      events,
      ground: layer('Ground').gridTiles,
      props: layer('Props').gridTiles,
    };
  });
  if (
    maps[0].w !== maps[1].w ||
    maps[0].h !== maps[1].h ||
    !maps[0].events.some((e) => e.n === 'Spawn')
  )
    throw Error('level');
  return maps;
}
export type Level = ReturnType<typeof parse>[number];
const barriers = new Set([
  'Locked',
  'Opposite',
  'Secret',
  'ExecSecret',
  'GreenDoor',
  'Seal',
  'Warden',
  'Fissure',
  'Add',
  'Subtract',
  'Multiply',
  'Divide',
  'Elf',
  'Orc',
  'Skeleton',
  'Naga',
  'Demon',
]);
export class Story {
  seen = new Set<string>();
  seenSentences: string[] = [];
  opened = new Set<Point>();
  pass = false;
  key = false;
  greenKey = false;
  cache = false;
  beacon = false;
  underGrate = false;
  secretOpen = 0;
  wardenPos: [number, number] | null = null;
  recordSentence(id: string) {
    if (!this.seenSentences.includes(id)) {
      this.seenSentences.push(id);
    }
  }
  active(e: Point) {
    return !(
      this.opened.has(e) ||
      e.n === 'Spawn' ||
      e.n === 'MessyBedL' ||
      e.n === 'MessyBedR' ||
      e.n === 'FallenGrate' ||
      e.n === 'GorePile' ||
      e.n === 'ExecRack' ||
      e.n === 'BloodMopBucket' ||
      e.n === 'WallFaucet' ||
      (e.n === 'Warden' && this.pass) ||
      (e.n === 'Cache' && this.cache) ||
      (e.n === 'GreenKey' && this.greenKey) ||
      (e.n === 'Beacon' && this.beacon)
    );
  }
  canEnter(l: Level, x: number, y: number) {
    if (this.underGrate) return false;
    return (
      x >= 0 &&
      x < l.w &&
      y >= 0 &&
      y < l.h &&
      !l.solid[y * l.w + x] &&
      !l.events.some(
        (e) => e.x === x && e.y === y && barriers.has(e.n) && this.active(e),
      )
    );
  }
}

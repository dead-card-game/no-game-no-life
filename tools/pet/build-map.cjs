#!/usr/bin/env node
/**
 * Portable LDtk map generator for Pet (Kennel, Drains, Vault, Sanctum).
 * Zero external dependencies — reads existing public/pet/Pet.ldtk as its LDtk JSON schema base,
 * so LDtk Desktop does not need to be installed to rebuild maps on a new machine.
 *
 * Pass `--preview` (after `npm --prefix tools/pet install`) to also render PNG map previews.
 */
const fs = require('node:fs');
const path = require('node:path');
const uuid = require('node:crypto').randomUUID;

function random(seed = 99) {
  let k = seed;
  return () => {
    k = (Math.imul(1664525, k) + 1013904223) >>> 0;
    return k / 4294967296;
  };
}

const r = random(982);
const petDir = path.resolve(__dirname, '../../public/pet');
const ldtkPath = path.join(petDir, 'Pet.ldtk');
const p = JSON.parse(fs.readFileSync(ldtkPath, 'utf8'));

const W = 53,
  H = 19,
  S = 48,
  A = W * S,
  B = H * S,
  src = (t) => [(t % 12) * S, Math.floor(t / 12) * S];

const D = p.defs,
  L = p.levels[0],
  base = L.layerInstances[0],
  proto = D.entities[0];

const kinds = {
  Spawn: 56,
  Warden: 57,
  Origin: 42,
  Witness: 42,
  Archive: 42,
  Escape: 42,
  Add: 41,
  Subtract: 41,
  Multiply: 41,
  Divide: 41,
  Locked: 45,
  Opposite: 44,
  Fissure: 50,
  Return: 49,
  GrateA: 47,
  GrateB: 47,
  GrateC: 47,
  UpA: 48,
  UpB: 48,
  UpC: 48,
  Stair: 48,
  Down: 47,
  Cache: 43,
  Secret: 50,
  Out: 58,
  Seal: 45,
  GreenDoor: 29,
  EastExit: 54,
  GreenOut: 54,
  GreenKey: 31,
  Beacon: 42,
  Exit: 58,
  Skylight: 48,
  SanctumVent: 48,
  SanctumDrop: 43,
  Fixed: 30,
  StudySign1: 30,
  StudySign2: 30,
  StudySign3: 30,
  StudySign4: 30,
  CellSign1: 30,
  CellSign2: 30,
  CellSign3: 30,
  CellSign4: 30,
};

D.entities = Object.entries(kinds).map(([identifier, t], i) => ({
  ...proto,
  uid: i + 100,
  identifier,
  tags: [],
  doc: null,
  exportToToc: false,
  width: S,
  height: S,
  pivotX: 0,
  pivotY: 0,
  showName: false,
  maxCount: 0,
  tilesetId: 1,
  tileRect: { tilesetUid: 1, x: src(t)[0], y: src(t)[1], w: S, h: S },
  fieldDefs: [],
}));

D.tilesets = [
  {
    ...D.tilesets[0],
    identifier: 'Deck',
    relPath: 'Deck.png',
    __cWid: 12,
    __cHei: 5,
    pxWid: 576,
    pxHei: 240,
    tileGridSize: S,
    savedSelections: [],
    cachedPixelData: null,
  },
];
D.enums = [];
D.externalEnums = [];
D.levelFields = [];

const protoByType = {
  Entities: D.layers.find((l) => l.type === 'Entities') || D.layers[0],
  IntGrid: D.layers.find((l) => l.type === 'IntGrid') || D.layers[1],
  Tiles: D.layers.find((l) => l.type === 'Tiles') || D.layers[2],
};

D.layers = [
  ['Events', 'Entities'],
  ['Solid', 'IntGrid'],
  ['Props', 'Tiles'],
  ['Ground', 'Tiles'],
].map(([identifier, type], i) => ({
  ...protoByType[type],
  type,
  __type: type,
  uid: i + 2,
  identifier,
  doc: null,
  gridSize: S,
  tilesetDefUid: i > 1 ? 1 : null,
  displayOpacity: i === 1 ? 0.15 : 1,
  autoRuleGroups: [],
  intGridValues:
    i === 1
      ? [{ value: 1, identifier: 'Wall', color: '#302740', tile: null, groupUid: 0 }]
      : [],
}));

Object.assign(p, {
  appBuildId: 473702,
  iid: uuid(),
  dummyWorldIid: uuid(),
  levels: [],
  nextUid: 500,
  worldLayout: 'Free',
  worldGridWidth: A,
  worldGridHeight: B,
  defaultGridSize: S,
  defaultLevelWidth: A,
  defaultLevelHeight: B,
  defaultEntityWidth: S,
  defaultEntityHeight: S,
  defaultPivotX: 0,
  defaultPivotY: 0,
  defaultLevelBgColor: '#111220',
  tutorialDesc: null,
  toc: [],
  flags: [],
  customCommands: [],
  imageExportMode: 'None',
  simplifiedExport: false,
});

function level(u) {
  const uid = 20 + u,
    Y = u * (B + 96),
    lw = u >= 2 ? 21 : W,
    lh = u >= 2 ? 11 : H,
    pw = lw * S,
    ph = lh * S;
  const layers = D.layers.map((d) => ({
    ...base,
    iid: uuid(),
    __identifier: d.identifier,
    __type: d.type,
    __cWid: lw,
    __cHei: lh,
    __gridSize: S,
    __opacity: d.displayOpacity,
    __tilesetDefUid: d.tilesetDefUid,
    __tilesetRelPath: d.tilesetDefUid ? 'Deck.png' : null,
    layerDefUid: d.uid,
    levelId: uid,
    entityInstances: [],
    gridTiles: [],
    intGridCsv: d.uid === 3 ? Array(lw * lh).fill(1) : [],
  }));
  p.levels.push({
    ...L,
    uid,
    iid: uuid(),
    identifier: ['Kennel', 'Drains', 'Vault', 'Sanctum'][u],
    worldX: 0,
    worldY: Y,
    pxWid: pw,
    pxHei: ph,
    __bgColor: '#111220',
    useAutoIdentifier: false,
    __neighbours: [],
    layerInstances: layers,
  });
  const [E, C, P, G] = layers,
    c = C.intGridCsv;
  const id = (x, y) => x + lw * y;
  function put(l, x, y, t) {
    const k = id(x, y);
    l.gridTiles = l.gridTiles.filter((v) => v.d[0] !== k);
    l.gridTiles.push({ px: [x * S, y * S], src: src(t), f: 0, t, d: [k], a: 1 });
  }
  function fl(x, y, t = u === 1 ? 8 : 0) {
    put(G, x, y, t + (t < 12 ? Math.floor(r() * 4) : 0));
    c[id(x, y)] = 0;
  }
  function prop(x, y, t, b = true) {
    put(P, x, y, t);
    if (b) c[id(x, y)] = 1;
  }
  function ev(x, y, n) {
    const d = D.entities.find((d) => d.identifier === n);
    E.entityInstances.push({
      __identifier: n,
      __grid: [x, y],
      __pivot: [0, 0],
      __tags: [],
      __tile: d.tileRect,
      __smartColor: d.color,
      iid: uuid(),
      width: S,
      height: S,
      defUid: d.uid,
      px: [x * S, y * S],
      fieldInstances: [],
      __worldX: x * S,
      __worldY: Y + y * S,
    });
  }
  function area(x, y, w, h, t) {
    for (let a = x; a < x + w; a++) for (let b = y; b < y + h; b++) fl(a, b, t);
  }
  if (u === 0) {
    area(3, 9, 50, 1, 54);
    area(2, 9, 4, 2);
    ev(5, 8, 'Secret');
    ev(2, 9, 'Exit');
    ev(4, 10, 'Down');
    ev(7, 9, 'Warden');
    prop(7, 8, 25);
    for (const [i, x] of [10, 20, 30, 40].entries())
      for (let j = 0; j < 2; j++) {
        const y = j ? 11 : 2,
          h = j ? 10 : 8,
          d = j ? 15 : 3,
          b = i < 2;
        area(x, y, 7, 6, b ? 4 : 0);
        fl(x + 3, h, b ? 4 : 0);
        if (b) {
          for (let a = 0; a < 5; a++) if (!j || a !== 3) prop(x + a, y, 36);
          prop(x, y + 3, 19);
          prop(x + 6, y + 4, 36);
          prop(x + 1, y + 5, 20);
          for (let a = -1; a <= 1; a++) for (let z = 2; z <= 4; z++) fl(x + 3 + a, y + z, 54);
          prop(x + 3, y + 3, 37 + i + j * 2, false);
          ev(x + 3, y + 2, ['Add', 'Subtract', 'Multiply', 'Divide'][i + j * 2]);
          c[id(x + 3, y + 2)] = 1;
          ev(x + 5, d, 'Fixed');
          prop(x + 5, h, 25);
          ev(x + 2, h, ['StudySign1', 'StudySign2', 'StudySign3', 'StudySign4'][i + j * 2]);
        } else {
          for (let a = 0; a < 7; a++) if (a !== 3) prop(x + a, h, 46);
          if (i === 3) ev(x + 3, h, 'Locked');
          else if (!j) ev(x + 3, h, 'Opposite');
          ev(x + 2, h, ['CellSign1', 'CellSign2', 'CellSign3', 'CellSign4'][(i - 2) + j * 2]);
          prop(x, y, 16);
          prop(x + 1, y, 17);
          prop(x + 3, y + (j ? 6 : -1), 32);
          prop(x + 6, y, 28);
          prop(x, y + 4, 18);
          prop(x + 1, y + 4, 34, false);
          prop(x + 5, y + 3, j ? 33 : 23, false);
          ev(x + 2, y + 2, [['Witness', 'Origin'], ['Archive', 'Escape']][i - 2][j]);
          ev(x + 5, d, j ? (i === 2 ? 'GrateC' : 'GrateB') : 'Fixed');
        }
      }
    ev(33, 14, 'Spawn');
    ev(48, 9, 'GreenDoor');
    ev(52, 9, 'EastExit');
    for (const a of [9, 17, 19, 27, 29, 37, 39, 47, 50])
      for (const y of [8, 10]) prop(a, y, 26);
  } else if (u === 1) {
    area(3, 9, 43, 1);
    for (const x of [15, 25, 35, 45]) {
      area(x, 3, 1, 13);
      for (const y of [3, 15])
        ev(x, y, y === 15 && x === 45 ? 'UpB' : y === 15 && x === 35 ? 'UpC' : 'Skylight');
    }
    for (const y of [3, 15]) area(15, y, 31, 1);
    // 通往东侧翡翠圣殿底下的排水管道通路与排水口
    area(46, 9, 5, 1);
    area(50, 8, 1, 3);
    ev(50, 8, 'SanctumVent');
    ev(50, 10, 'SanctumDrop');
    prop(48, 8, 26);
    prop(48, 10, 26);
    fl(4, 10);
    ev(4, 10, 'Stair');
    for (const [x, y] of [
      [40, 15],
      [40, 3],
      [30, 9],
      [25, 12],
      [20, 9],
      [15, 6],
      [15, 7],
    ])
      prop(x, y, 27);
    ev(15, 6, 'GreenKey');
    for (const x of [15, 25, 35, 45]) for (const y of [6, 12]) prop(x - 1, y, 26);
  } else if (u === 2) {
    area(8, 3, 5, 5, 4);
    for (let y = 4; y <= 6; y++) fl(10, y, 54);
    prop(10, 2, 25);
    prop(12, 3, 19);
    prop(8, 6, 21);
    prop(12, 6, 22);
    ev(10, 4, 'Cache');
    ev(10, 8, 'Out');
  } else {
    area(7, 3, 8, 5, 4);
    for (let x = 0; x <= 12; x++) fl(x, 5, 54);
    prop(3, 4, 26);
    prop(3, 6, 26);
    prop(11, 2, 25);
    prop(14, 3, 36);
    prop(14, 7, 19);
    prop(8, 7, 19);
    ev(12, 5, 'Beacon');
    ev(6, 5, 'GreenOut');
    ev(11, 7, 'Fixed');
  }
  const open = c.slice();
  for (const t of G.gridTiles) open[t.d[0]] = 0;
  for (let x = 0; x < lw; x++)
    for (let y = 0; y < lh; y++)
      if (c[id(x, y)] && !G.gridTiles.some((t) => t.d[0] === id(x, y))) {
        if (
          [-1, 0, 1].some((a) =>
            [-1, 0, 1].some(
              (b) =>
                x + a >= 0 &&
                x + a < lw &&
                y + b >= 0 &&
                y + b < lh &&
                open[id(x + a, y + b)] === 0,
            ),
          )
        )
          put(G, x, y, 12 + Math.floor(r() * 4));
      }
  if (u === 0) {
    put(G, 5, 8, 12);
  }
}

level(0);
level(1);
level(2);
level(3);

fs.writeFileSync(ldtkPath, JSON.stringify(p, null, 2));
console.log('Generated', ldtkPath, `(${p.levels.map((l) => l.identifier).join(', ')})`);

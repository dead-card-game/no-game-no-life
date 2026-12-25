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

const W = 45,
  H = 17,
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
  ExecSecret: 50,
  ExecOut: 58,
  Seal: 45,
  GreenDoor: 29,
  EastExit: 54,
  GreenOut: 54,
  GreenKey: 31,
  Beacon: 42,
  Exit: 58,
  Skylight: 48,
  VaultVent: 48,
  SanctumVent: 48,
  SanctumDrop: 43,
  GrateGleam: 42,
  FallenGrate: 46,
  GorePile: 27,
  ExecRack: 21,
  BloodMopBucket: 22,
  WallFaucet: 23,
  Fixed: 30,
  StudySign1: 30,
  StudySign2: 30,
  StudySign3: 30,
  StudySign4: 30,
  CellSign1: 30,
  CellSign2: 30,
  CellSign3: 30,
  CellSign4: 30,
  FridgeNote: 30,
  MicrowaveNote: 30,
  MessyBedL: 16,
  MessyBedR: 16,
  Elf: 56,
  Orc: 56,
  Skeleton: 56,
  Naga: 56,
  Demon: 56,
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
    identifier: ['Kennel', 'Drains', 'Vault', 'Sanctum', 'Execution'][u],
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
  function put(l, x, y, t, f = 0) {
    const k = id(x, y);
    l.gridTiles = l.gridTiles.filter((v) => v.d[0] !== k);
    l.gridTiles.push({ px: [x * S, y * S], src: src(t), f, t, d: [k], a: 1 });
  }
  function fl(x, y, t = u === 1 ? 8 : 0) {
    put(G, x, y, t + (t < 12 ? Math.floor(r() * 4) : 0));
    c[id(x, y)] = 0;
  }
  function prop(x, y, t, b = true, f = 0) {
    put(P, x, y, t, f);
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
    area(2, 8, 43, 1, 54);
    ev(2, 8, 'Exit');
    ev(4, 7, 'Secret');
    ev(7, 8, 'Warden');
    prop(7, 7, 25);

    // 左侧下方（x = 2..6, y = 10..14）：看守值班室（与上方隐藏密室 Vault 5x5 对称）
    area(2, 10, 5, 5, 4);
    fl(4, 9, 4);
    prop(5, 9, 25);
    prop(2, 10, 24); // 贴着便签的复古小冰箱
    ev(2, 10, 'FridgeNote');
    prop(3, 10, 51); // 贴着便签的复古微波炉
    ev(3, 10, 'MicrowaveNote');
    prop(2, 12, 17); // 放着羊皮纸文件的值班记录堆
    prop(2, 13, 20); // 办公桌与摊开的文件
    prop(2, 14, 23); // 木质值班靠背椅（朝向办公桌，看守离开后坐回此处）
    prop(6, 10, 34, true, 1); // 值班单人床（靠右墙）
    prop(6, 11, 36); // 床旁书架/文件柜
    ev(6, 14, 'Down'); // 值班室最里侧坏井盖，通往下水道 Stair@(6, 14)
    for (const [i, x] of [10, 18, 26, 34].entries())
      for (let j = 0; j < 2; j++) {
        const y = j ? 10 : 2,
          h = j ? 9 : 7,
          d = j ? 14 : 2,
          b = i < 2;
        area(x, y, 5, 5, b ? 4 : 0);
        fl(x + 2, h, b ? 4 : 0);
        if (b) {
          // 错落混摆三种书架（36满书 / 33缺两本 / 28夹羊皮纸）与两种书堆（19普通 / 17带羊皮纸），原木箱也改为书堆
          const shelves = [
            [36, 33, 28],
            [28, 36, 33],
            [33, 28, 36],
            [36, 28, 33],
          ][i + j * 2];
          const books = [
            [19, 17],
            [17, 19],
            [19, 19],
            [17, 19],
          ][i + j * 2];
          if (!j) {
            prop(x, y, shelves[0]);
            prop(x + 1, y, shelves[1]);
            prop(x + 2, y, shelves[2]);
            prop(x, y + 3, books[0]);
            prop(x + 4, y + 4, books[1]);
          } else {
            prop(x, y, shelves[0]);
            prop(x + 1, y, shelves[1]);
            prop(x + 4, y, shelves[2]);
            prop(x, y + 4, books[0]);
            prop(x + 1, y + 4, books[1]);
          }
          for (let a = 1; a <= 3; a++) for (let z = 1; z <= 3; z++) fl(x + a, y + z, 54);
          prop(x + 2, y + (j ? 1 : 3), 37 + i + j * 2, false);
          ev(x + 2, y + 2, ['Add', 'Subtract', 'Multiply', 'Divide'][i + j * 2]);
          c[id(x + 2, y + 2)] = 1;
          ev(x + 4, d, 'Fixed');
          prop(x + 3, h, 25);
          ev(x + 1, h, ['StudySign1', 'StudySign2', 'StudySign3', 'StudySign4'][i + j * 2]);
        } else {
          for (let a = 0; a < 5; a++) if (a !== 2) prop(x + a, h, 46);
          if (i === 3) ev(x + 2, h, 'Locked');
          else if (!j) ev(x + 2, h, 'Opposite');
          ev(x + 1, h, ['CellSign1', 'CellSign2', 'CellSign3', 'CellSign4'][(i - 2) + j * 2]);
          prop(x + 2, y + (j ? 5 : -1), 32);
          // 左边 5 张床（靠左墙）
          for (let dy = 0; dy < 5; dy++) prop(x, y + dy, 16);
          // 右边 3 张床（靠右墙水平翻转，上下牢房镜像）
          for (const dy of j ? [0, 1, 2] : [2, 3, 4]) prop(x + 4, y + dy, 16, true, 1);
          // 第三张床与最里面排水口之间放两个半高墙壁：
          // 上方牢房（j=0）半墙在格子下半部分、水桶在墙后（55/59）；
          // 下方牢房（j=1）半墙在格子上半部分、水桶在墙前（52/53）。
          const halfWallY = y + (j ? 3 : 1);
          prop(x + 3, halfWallY, j ? 52 : 55);
          prop(x + 4, halfWallY, j ? 53 : 59);
          // 靠近门口的地板绘制「牢房」石刻图案（上下牢房镜像对称，可踩踏）
          prop(x + 2, y + (j ? 1 : 3), 35, false);
          ev(x + 4, d, j ? (i === 2 ? 'GrateC' : 'GrateB') : 'Fixed');
        }
      }
    ev(28, 13, 'Spawn');
    // 各牢房囚犯与使用过的凌乱铺位（每间牢房凌乱铺位数量与角色个数严格一致）：
    // - 玩家牢房（左下 x=26..30, y=10..14）：玩家 + 精灵 = 2 人 -> 2 个凌乱铺位
    ev(27, 11, 'Elf');
    ev(26, 11, 'MessyBedL');
    ev(30, 12, 'MessyBedR');
    // - 上方牢房（左上 x=26..30, y=2..6）：娜迦 = 1 人 -> 1 个凌乱铺位
    ev(27, 4, 'Naga');
    ev(26, 4, 'MessyBedL');
    // - 右上牢房（右上 x=34..38, y=2..6）：兽人 = 1 人 -> 1 个凌乱铺位
    ev(35, 4, 'Orc');
    ev(34, 4, 'MessyBedL');
    // - 右下牢房（右下 x=34..38, y=10..14）：恶魔 + 骷髅 = 2 人 -> 2 个凌乱铺位
    ev(35, 11, 'Demon');
    ev(37, 12, 'Skeleton');
    ev(34, 11, 'MessyBedL');
    ev(38, 12, 'MessyBedR');
    ev(40, 8, 'GreenDoor');
    ev(44, 8, 'EastExit');
    for (const a of [9, 15, 17, 23, 25, 31, 33, 39, 42])
      for (const y of [7, 9]) prop(a, y, 26);
  } else if (u === 1) {
    // 下水道与上方 5 列房间（x=6, 14, 22, 30, 38）完全对齐：3 条横向主干道 + 5 条纵向支道
    for (const y of [2, 8, 14]) {
      // 左侧下游排水暗渠延伸至地图左边缘 (x=0)，铁栅栏统一在 x=4
      area(0, y, 6, 1);
      prop(4, y, 46);
      if (y !== 8) prop(5, y, 27);
      // 主干道 (x=6..44，右侧延伸至地图右边缘 x=44)
      area(6, y, 39, 1);
      // 右侧三个铁栅栏竖直严格对齐在 x=40（翡翠圣殿与处刑场下方均不可通过）
      prop(40, y, 46);
    }
    for (const x of [6, 14, 22, 30, 38]) {
      area(x, 2, 1, 13);
      for (const y of [2, 14]) {
        const name =
          x === 6 && y === 14
            ? 'Stair'
            : x === 6 && y === 2
              ? 'VaultVent'
              : y === 14 && x === 38
                ? 'UpB'
                : y === 14 && x === 30
                  ? 'UpC'
                  : 'Skylight';
        ev(x, y, name);
      }
    }
    // 右侧三条道（x=40 栏杆线外侧布景）：
    // 1) 上方道 (y=2)：栏杆外侧冲积垃圾 (41, 2)
    prop(41, 2, 27);
    // 2) 中间道 (y=8)：洁净无垃圾，铁栅栏 (40, 8) 对面放置交互光点 (41, 8)
    ev(41, 8, 'GrateGleam');
    // 3) 下方道 (y=14)：来自处刑场方向，栏杆右侧堆积 3 堆残缺尸体/白骨、生锈武器与锁链垃圾
    ev(41, 14, 'GorePile');
    c[id(41, 14)] = 1;
    ev(42, 14, 'GorePile');
    c[id(42, 14)] = 1;
    ev(43, 14, 'GorePile');
    c[id(43, 14)] = 1;
    for (const [x, y] of [
      [34, 14],
      [34, 2],
      [22, 11],
      [14, 5],
      [14, 6],
      [10, 2],
    ])
      prop(x, y, 27);
    ev(14, 5, 'GreenKey');
    for (const x of [6, 14, 22, 30, 38]) for (const y of [5, 11]) prop(x - 1, y, 26);
  } else if (u === 2) {
    area(8, 3, 5, 5, 4);
    fl(10, 8, 4);
    for (let y = 4; y <= 6; y++) fl(10, y, 54);
    prop(10, 2, 25);
    prop(8, 3, 17);
    prop(8, 6, 21);
    prop(12, 6, 22);
    ev(10, 4, 'Cache');
    ev(12, 3, 'Fixed');
    ev(10, 8, 'Out');
  } else if (u === 3) {
    // 东侧独立地图（以绿色房门为界）：上方 7x5 翡翠圣殿 + 走廊 + 正对面南墙隐藏墙 (10, 9) 通往独立处刑场地图
    area(0, 8, 15, 1, 54);
    ev(1, 8, 'GreenOut');
    // 上方 7x5 翡翠圣殿 (x=7..13, y=2..6)，门口居中 (10, 7)
    area(7, 2, 7, 5, 4);
    fl(10, 7, 54);
    area(8, 3, 5, 3, 54);
    fl(10, 6, 54);
    prop(7, 2, 36);
    prop(8, 2, 28);
    prop(12, 2, 33);
    prop(13, 2, 36);
    prop(7, 6, 17);
    prop(13, 6, 19);
    ev(10, 4, 'Beacon');
    c[id(10, 4)] = 1;
    ev(11, 2, 'Fixed');
    // 正对面南墙隐藏门 (10, 9)，往上一格 (10, 8) 地板渲染自下向上渗透的血迹
    ev(10, 9, 'ExecSecret');
    for (const a of [4, 8, 12]) for (const y of [7, 9]) prop(a, y, 26);
  } else if (u === 4) {
    // 独立处刑场地图 (21x11)：7x5 房间 (x=7..13, y=3..7)，北侧出口 (10, 2) 返回圣殿走廊
    area(7, 3, 7, 5, 0);
    fl(10, 2, 0);
    ev(10, 2, 'ExecOut');
    // 下侧中央 (9..11, 7) 为 3x1 废物投弃口（不可踩入，周围 (8,7),(12,7),(8..12,6) 为深红镂空排水栅栏地板）
    for (const x of [9, 10, 11]) c[id(x, 7)] = 1;
    // 装饰全部靠四角摆放：上方两角晾刀具架，左下角泛红拖把与水桶，右下角水龙头
    ev(7, 3, 'ExecRack');
    c[id(7, 3)] = 1;
    ev(13, 3, 'ExecRack');
    c[id(13, 3)] = 1;
    ev(7, 7, 'BloodMopBucket');
    c[id(7, 7)] = 1;
    ev(13, 7, 'WallFaucet');
    c[id(13, 7)] = 1;
    prop(9, 2, 26);
    prop(11, 2, 26);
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
    put(G, 4, 7, 12);
  }
  if (u === 2) {
    // 去掉密室入口 (10, 8) 正下方自动生成的三格多余石墙 (9..11, 9)
    G.gridTiles = G.gridTiles.filter(
      (t) => !(t.px[1] === 9 * S && t.px[0] >= 9 * S && t.px[0] <= 11 * S),
    );
  }
  if (u === 3) {
    put(G, 10, 9, 12);
  }
  if (u === 4) {
    // 去掉处刑场出口 (10, 2) 正上方自动生成的三格多余石墙 (9..11, 1)
    G.gridTiles = G.gridTiles.filter(
      (t) => !(t.px[1] === 1 * S && t.px[0] >= 9 * S && t.px[0] <= 11 * S),
    );
  }
}

level(0);
level(1);
level(2);
level(3);
level(4);

fs.writeFileSync(ldtkPath, JSON.stringify(p, null, 2));
console.log('Generated', ldtkPath, `(${p.levels.map((l) => l.identifier).join(', ')})`);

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
  const centerGap = ringCount === 1 ? 0 : 3.2;
  const ringWidth = (maxR - centerGap) / ringCount;
  const sectors: [number, number][] = [
    [4, 116],
    [124, 236],
    [244, 356],
  ];

  ctx.save();
  // 极轻微俯视压扁，与倒梯形木牌透视一致
  ctx.translate(cx, cy);
  ctx.scale(1, 0.97);
  ctx.translate(-cx, -cy);

  // 柔和羊皮纸圆底
  ctx.beginPath();
  ctx.arc(cx, cy, maxR + 1.4, 0, Math.PI * 2);
  ctx.fillStyle = '#f5e8c8';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#5c4636';
  ctx.stroke();

  for (let ringIdx = 0; ringIdx < ringCount; ringIdx++) {
    const digit = digits[ringIdx];
    const rIn =
      ringIdx === 0 && ringCount === 1 ? 0 : centerGap + ringIdx * ringWidth + 0.8;
    const rOut = centerGap + (ringIdx + 1) * ringWidth - 0.8;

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
      ctx.fillStyle = lit ? litFill : 'rgba(79, 61, 48, 0.13)';
      ctx.fill();
      ctx.lineWidth = 1.15;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#5c4636';
      ctx.stroke();
    }
  }

  if (ringCount > 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.5, centerGap - 0.8), 0, Math.PI * 2);
    ctx.fillStyle = '#5c4636';
    ctx.fill();
  }
  ctx.restore();
}

function createPlaqueTexture(kind: 'Study' | 'Cell', num: number): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // 倒梯形路径辅助：正俯视下上面比下面微微宽一点
  const traceTrapezoid = (
    topY: number,
    botY: number,
    topHalfW: number,
    botHalfW: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(48 - topHalfW, topY);
    ctx.lineTo(48 + topHalfW, topY);
    ctx.lineTo(48 + botHalfW, botY);
    ctx.lineTo(48 - botHalfW, botY);
    ctx.closePath();
  };

  // 1. 柔和墙面投影（略向下偏，贴合墙面立面）
  traceTrapezoid(29, 81, 25.5, 24.5);
  ctx.fillStyle = 'rgba(34, 24, 17, 0.24)';
  ctx.fill();

  // 2. 顶部小巧挂钉与细挂绳（与右侧红旗高度、色调协调）
  ctx.strokeStyle = '#634d3b';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(36, 25);
  ctx.lineTo(48, 18);
  ctx.lineTo(60, 25);
  ctx.stroke();

  ctx.fillStyle = '#e2be76';
  ctx.beginPath();
  ctx.arc(48, 18, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#5a4536';
  ctx.stroke();

  // 3. 俯视微倒梯形木牌主体（上宽 51px，下宽 49px，上下差 ~3.9%）
  const grad = ctx.createLinearGradient(0, 25, 0, 77);
  if (kind === 'Study') {
    grad.addColorStop(0, '#c69358');
    grad.addColorStop(1, '#9b6c3a');
  } else {
    grad.addColorStop(0, '#a3805e');
    grad.addColorStop(1, '#795a41');
  }
  traceTrapezoid(25, 77, 25.5, 24.5);
  ctx.fillStyle = grad;
  ctx.fill();

  // 4. 顶部微微露出的受光木顶边（强化俯视厚度，与右侧红旗浅木横杆呼应）
  traceTrapezoid(24, 28, 25.8, 25.5);
  ctx.fillStyle = kind === 'Study' ? '#e6c382' : '#cfa982';
  ctx.fill();

  // 轻柔木纹
  ctx.strokeStyle = 'rgba(72, 50, 32, 0.16)';
  ctx.lineWidth = 1.1;
  for (const [gy, hw] of [
    [37, 21.5],
    [52, 21],
    [67, 20.5],
  ]) {
    ctx.beginPath();
    ctx.moveTo(48 - hw, gy);
    ctx.lineTo(48 + hw, gy);
    ctx.stroke();
  }

  // 柔和深棕外框（不再用过重的纯黑粗线）
  traceTrapezoid(25, 77, 25.5, 24.5);
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#523e30';
  ctx.stroke();

  // 内部淡金/暖砂装饰细框（同步 3.8% 微微收窄）
  traceTrapezoid(30, 73, 21, 20.2);
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = kind === 'Study' ? '#efd086b8' : '#d8ba9ab0';
  ctx.stroke();

  // 四角小铜铆钉
  ctx.fillStyle = kind === 'Study' ? '#ebd07c' : '#c6c9c2';
  for (const [rx, ry] of [
    [30, 33],
    [66, 33],
    [30.8, 70],
    [65.2, 70],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央三进制数字刻度盘（更精致、线条柔和）
  drawTernaryOnCanvas(
    ctx,
    48,
    52,
    14.5,
    num,
    kind === 'Study' ? '#d99e32' : '#c25e42',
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

/**
 * 原版半开井盖的高清化版本（96×96）：
 * 保持克制的半开偏移构图（无梯子），底层纯黑深井口 + 向左下微斜移开的同款高清铁栅格井盖。
 */
function createOpenGrateTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // 1. 居中石槽外沿与深不见底纯黑井口（与封死井盖完全同位同规格）
  ctx.beginPath();
  ctx.ellipse(48, 52, 40, 32, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#5c5448';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(48, 49, 34, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#070909';
  ctx.fill();

  // 2. 按原版构图向左侧微斜移开的同款高清铁栅格井盖
  ctx.save();
  ctx.translate(48 - 10, 48 + 3);
  ctx.rotate(-0.3);

  // 轻微投影
  ctx.beginPath();
  ctx.ellipse(1.5, 4, 38, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 16, 15, 0.34)';
  ctx.fill();

  // 井盖内孔（深暗底 + 5 根清晰钢灰铁栅条 + 水平横档）
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 29, 21, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#182827';
  ctx.fillRect(-32, -24, 64, 48);
  for (const bx of [-20, -10, 0, 10, 20]) {
    ctx.fillStyle = '#2d3534';
    ctx.fillRect(bx - 2.2, -24, 4.8, 48);
    ctx.fillStyle = '#7c8f8a';
    ctx.fillRect(bx - 1.1, -24, 2.2, 48);
  }
  ctx.fillStyle = '#2d3534';
  ctx.fillRect(-32, -2.2, 64, 4.4);
  ctx.fillStyle = '#748782';
  ctx.fillRect(-32, -1.4, 64, 1.8);
  ctx.restore();

  // 同款高清金属外环
  ctx.beginPath();
  ctx.ellipse(0, 2, 37.5, 29.5, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, 29, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#383938';
  ctx.fill('evenodd');

  ctx.beginPath();
  ctx.ellipse(0, 0, 35.5, 27.5, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, 29, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#9b987f';
  ctx.fill('evenodd');

  ctx.beginPath();
  ctx.ellipse(0, 0, 29, 21, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#2a211d';
  ctx.stroke();

  ctx.restore();
  return Texture.from(c);
}

const INMATE_NAMES = new Set(['Elf', 'Orc', 'Skeleton', 'Naga', 'Demon']);

/**
 * 使用过的凌乱铺位贴图（96×96，对齐 Deck.png tile 16 的木床框与灰蓝被褥色板）：
 * - 保留同款木框与暗棕手绘描边，确保与相邻整齐床铺无缝衔接
 * - 露出起皱米白床单、歪斜压陷的枕头、以及掀开揉皱斜堆的灰蓝棉被
 */
type InmateRace = 'Elf' | 'Orc' | 'Skeleton' | 'Naga' | 'Demon';

function createMessyBedTexture(
  variant: 0 | 1,
  race?: InmateRace,
): Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  const ink = '#43372f';

  // 1. 木床外框（与 Deck.png tile 16 同色系：#9a633b / #85522f）
  ctx.fillStyle = '#99623b';
  ctx.fillRect(0, 0, 96, 96);

  // 轻微木纹与上下边框阴影，融入整排床架
  ctx.fillStyle = '#824f2d';
  ctx.fillRect(0, 0, 96, 6);
  ctx.fillRect(0, 90, 96, 6);
  ctx.fillRect(0, 0, 7, 96);
  ctx.fillRect(88, 0, 8, 96);

  ctx.strokeStyle = 'rgba(67, 55, 47, 0.25)';
  ctx.lineWidth = 1.5;
  for (const gy of [16, 48, 80]) {
    ctx.beginPath();
    ctx.moveTo(2, gy);
    ctx.lineTo(94, gy);
    ctx.stroke();
  }

  // 外框边线
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(1.2, 1.2, 93.6, 93.6);

  // 2. 床内起皱发旧的泛黄床单底（因棉被被掀开而大片露出）
  ctx.fillStyle = '#cfc3a3';
  ctx.beginPath();
  ctx.roundRect(10, 10, 76, 76, 5);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ink;
  ctx.stroke();

  // 床单上的柔和压痕与褶皱阴影
  ctx.strokeStyle = '#aa9d7e';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const sheetFolds =
    variant === 0
      ? [
          [20, 22, 56, 30],
          [16, 42, 50, 36],
          [24, 60, 64, 70],
          [32, 76, 74, 73],
        ]
      : [
          [22, 20, 66, 28],
          [18, 46, 54, 56],
          [28, 68, 70, 62],
        ];
  for (const [x1, y1, x2, y2] of sheetFolds) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 4, x2, y2);
    ctx.stroke();
  }

  // 3. 歪斜发黄且中间压出凹痕的旧枕头（靠左侧）
  ctx.save();
  ctx.translate(23, variant === 0 ? 44 : 52);
  ctx.rotate(variant === 0 ? -0.22 : 0.24);
  // 枕头阴影
  ctx.fillStyle = 'rgba(67, 55, 47, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-8, -23, 21, 50, 7);
  ctx.fill();
  // 枕头本体（发旧泛黄、挤压变形）
  ctx.fillStyle = '#dec992';
  ctx.beginPath();
  ctx.moveTo(-9, -24);
  ctx.quadraticCurveTo(2, -26, 11, -21);
  ctx.quadraticCurveTo(13, -6, 9.5, 2);
  ctx.quadraticCurveTo(13, 12, 10, 23);
  ctx.quadraticCurveTo(0, 26, -10, 22);
  ctx.quadraticCurveTo(-12, 0, -9, -24);
  ctx.closePath();
  ctx.fill();
  // 枕头中央久睡发黄的暖褐旧渍晕染
  const stain = ctx.createRadialGradient(1, 0, 2, 1, 0, 16);
  stain.addColorStop(0, 'rgba(181, 146, 74, 0.52)');
  stain.addColorStop(0.65, 'rgba(196, 163, 92, 0.22)');
  stain.addColorStop(1, 'rgba(196, 163, 92, 0)');
  ctx.fillStyle = stain;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ink;
  ctx.stroke();
  // 枕头中间睡过的深凹折痕
  ctx.strokeStyle = '#9e844d';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.quadraticCurveTo(2.5, -1, -4, 10);
  ctx.moveTo(5.5, -8);
  ctx.quadraticCurveTo(-0.5, 1, 4.5, 9);
  ctx.moveTo(-2, -16);
  ctx.quadraticCurveTo(2, -13, 6, -15);
  ctx.stroke();

  // 骷髅：枕头微微泛绿
  if (race === 'Skeleton') {
    ctx.fillStyle = 'rgba(102, 166, 108, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-9, -24);
    ctx.quadraticCurveTo(2, -26, 11, -21);
    ctx.quadraticCurveTo(13, -6, 9.5, 2);
    ctx.quadraticCurveTo(13, 12, 10, 23);
    ctx.quadraticCurveTo(0, 26, -10, 22);
    ctx.quadraticCurveTo(-12, 0, -9, -24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. 掀开揉得皱巴巴斜堆的灰蓝旧棉被
  ctx.save();
  const traceCrumpledBlanket = (ox: number, oy: number) => {
    ctx.beginPath();
    if (variant === 0) {
      ctx.moveTo(41 + ox, 15 + oy);
      ctx.quadraticCurveTo(54 + ox, 9 + oy, 64 + ox, 15 + oy);
      ctx.quadraticCurveTo(75 + ox, 11 + oy, 85 + ox, 19 + oy);
      ctx.quadraticCurveTo(89 + ox, 31 + oy, 83 + ox, 44 + oy);
      ctx.quadraticCurveTo(89 + ox, 58 + oy, 84 + ox, 71 + oy);
      ctx.quadraticCurveTo(79 + ox, 83 + oy, 65 + ox, 81 + oy);
      ctx.quadraticCurveTo(52 + ox, 86 + oy, 36 + ox, 74 + oy);
      ctx.quadraticCurveTo(44 + ox, 62 + oy, 38 + ox, 51 + oy);
      ctx.quadraticCurveTo(47 + ox, 36 + oy, 41 + ox, 15 + oy);
    } else {
      ctx.moveTo(35 + ox, 15 + oy);
      ctx.quadraticCurveTo(51 + ox, 10 + oy, 64 + ox, 16 + oy);
      ctx.quadraticCurveTo(76 + ox, 11 + oy, 85 + ox, 18 + oy);
      ctx.quadraticCurveTo(89 + ox, 32 + oy, 82 + ox, 47 + oy);
      ctx.quadraticCurveTo(87 + ox, 62 + oy, 79 + ox, 78 + oy);
      ctx.quadraticCurveTo(66 + ox, 84 + oy, 55 + ox, 77 + oy);
      ctx.quadraticCurveTo(44 + ox, 74 + oy, 42 + ox, 62 + oy);
      ctx.quadraticCurveTo(32 + ox, 50 + oy, 39 + ox, 37 + oy);
      ctx.quadraticCurveTo(31 + ox, 26 + oy, 35 + ox, 15 + oy);
    }
    ctx.closePath();
  };

  // 棉被在床单上的投影
  traceCrumpledBlanket(2.5, 3.5);
  ctx.fillStyle = 'rgba(54, 46, 39, 0.26)';
  ctx.fill();

  // 棉被皱团主体
  traceCrumpledBlanket(0, 0);
  ctx.fillStyle = '#899c97';
  ctx.fill();

  // 裁切在棉被内部绘制立体揉皱的暗沟与亮脊
  ctx.save();
  traceCrumpledBlanket(0, 0);
  ctx.clip();

  // 深色揉皱阴影褶谷
  ctx.fillStyle = 'rgba(80, 99, 94, 0.52)';
  const shadowPockets =
    variant === 0
      ? [
          [42, 42, 62, 34, 84, 42, 60, 48],
          [38, 60, 58, 52, 84, 62, 62, 68],
          [50, 74, 68, 69, 82, 76, 62, 82],
        ]
      : [
          [36, 26, 56, 20, 82, 27, 58, 33],
          [36, 44, 58, 36, 82, 44, 60, 50],
          [46, 56, 66, 50, 82, 58, 62, 64],
        ];
  for (const [x1, y1, cx1, cy1, x2, y2, cx2, cy2] of shadowPockets) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx1, cy1, x2, y2);
    ctx.quadraticCurveTo(cx2, cy2, x1, y1);
    ctx.closePath();
    ctx.fill();
  }

  // 浅色鼓包布脊高光
  ctx.fillStyle = 'rgba(182, 198, 193, 0.45)';
  const ridges =
    variant === 0
      ? [
          [48, 49, 66, 43, 81, 49, 64, 54],
          [44, 66, 63, 61, 80, 67, 60, 71],
        ]
      : [
          [40, 19, 60, 14, 80, 20, 58, 24],
          [40, 35, 62, 29, 80, 36, 58, 40],
        ];
  for (const [x1, y1, cx1, cy1, x2, y2, cx2, cy2] of ridges) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx1, cy1, x2, y2);
    ctx.quadraticCurveTo(cx2, cy2, x1, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 棉被揉团外描边
  traceCrumpledBlanket(0, 0);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = ink;
  ctx.stroke();

  // 翻折过来的皱巴巴浅色被角（带内折痕）
  ctx.fillStyle = '#bcc9c4';
  ctx.beginPath();
  if (variant === 0) {
    ctx.moveTo(41, 15);
    ctx.quadraticCurveTo(55, 22, 67, 37);
    ctx.quadraticCurveTo(56, 44, 48, 39);
    ctx.quadraticCurveTo(42, 43, 39, 34);
    ctx.closePath();
  } else {
    ctx.moveTo(42, 62);
    ctx.quadraticCurveTo(56, 50, 74, 59);
    ctx.quadraticCurveTo(68, 70, 59, 71);
    ctx.quadraticCurveTo(52, 78, 45, 73);
    ctx.closePath();
  }
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ink;
  ctx.stroke();

  // 密集交错的深浅揉皱折痕线
  ctx.lineCap = 'round';
  const creases: [number, number, number, number, number, number, string, number][] =
    variant === 0
      ? [
          [45, 26, 54, 30, 61, 36, '#798b86', 1.8],
          [46, 47, 63, 41, 80, 46, '#566863', 2.2],
          [41, 56, 59, 61, 79, 53, '#566863', 2.1],
          [45, 66, 62, 60, 81, 66, '#566863', 2.2],
          [50, 74, 65, 78, 78, 72, '#566863', 1.9],
          [66, 20, 74, 29, 71, 41, '#60736e', 1.8],
          [54, 51, 66, 55, 73, 49, '#b2c2bd', 1.5],
        ]
      : [
          [38, 24, 56, 29, 77, 22, '#566863', 2.2],
          [39, 35, 58, 30, 79, 36, '#566863', 2.2],
          [37, 45, 55, 50, 76, 43, '#566863', 2.1],
          [47, 54, 62, 48, 76, 53, '#566863', 1.9],
          [50, 64, 60, 61, 69, 64, '#798b86', 1.8],
          [68, 22, 64, 34, 71, 46, '#60736e', 1.8],
          [45, 31, 59, 27, 72, 31, '#b2c2bd', 1.5],
        ];
  for (const [x1, y1, cx, cy, x2, y2, col, lw] of creases) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }

  // 5. 种族专属细微痕迹（克制叠加，不改变被子原本形态）
  if (race === 'Elf') {
    // 精灵：被子与枕边沾着几根纤细的金色发丝
    ctx.lineCap = 'round';
    const strands: [number, number, number, number, number, number][] = [
      [48, 30, 56, 35, 62, 28],
      [60, 48, 69, 44, 76, 52],
      [46, 62, 54, 68, 63, 64],
      [27, 36, 34, 41, 39, 34],
      [67, 66, 73, 72, 79, 68],
    ];
    for (const [x1, y1, cx, cy, x2, y2] of strands) {
      ctx.strokeStyle = 'rgba(184, 134, 34, 0.45)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 0.6);
      ctx.quadraticCurveTo(cx, cy + 0.6, x2, y2 + 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#f2cc5c';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    }
  } else if (race === 'Naga') {
    // 娜迦：被子与床单边缘微微濡湿，带淡淡水晕与零星细小水珠
    ctx.save();
    traceCrumpledBlanket(0, 0);
    ctx.clip();
    for (const [wx, wy, rx, ry] of [
      [56, 44, 14, 10],
      [72, 66, 12, 9],
      [46, 68, 10, 7],
    ]) {
      const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, rx);
      wg.addColorStop(0, 'rgba(42, 82, 90, 0.30)');
      wg.addColorStop(0.75, 'rgba(54, 98, 106, 0.16)');
      wg.addColorStop(1, 'rgba(54, 98, 106, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // 几颗微小水珠反光
    for (const [dx, dy, r] of [
      [54, 42, 1.4],
      [61, 47, 1.1],
      [73, 64, 1.3],
      [35, 73, 1.2],
    ]) {
      ctx.fillStyle = 'rgba(210, 240, 244, 0.62)';
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (race === 'Orc') {
    // 兽人：被子局部微微脏污，边角有一两处小破口与毛边线头
    ctx.save();
    traceCrumpledBlanket(0, 0);
    ctx.clip();
    for (const [dx, dy, rx, ry] of [
      [60, 38, 13, 9],
      [70, 62, 14, 10],
      [48, 70, 11, 7],
    ]) {
      const dg = ctx.createRadialGradient(dx, dy, 1, dx, dy, rx);
      dg.addColorStop(0, 'rgba(84, 62, 39, 0.36)');
      dg.addColorStop(0.7, 'rgba(98, 74, 48, 0.18)');
      dg.addColorStop(1, 'rgba(98, 74, 48, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // 两处小小的破口露絮与毛边
    for (const [tx, ty] of [
      [64, 52],
      [52, 68],
    ]) {
      ctx.fillStyle = '#4a3d33';
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty);
      ctx.lineTo(tx + 1, ty - 2.5);
      ctx.lineTo(tx + 4.5, ty + 1);
      ctx.lineTo(tx - 1, ty + 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d8cfb8';
      ctx.beginPath();
      ctx.arc(tx + 0.5, ty + 0.3, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c6e69';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty);
      ctx.lineTo(tx - 6.5, ty + 1.5);
      ctx.moveTo(tx + 4.5, ty + 1);
      ctx.lineTo(tx + 7, ty - 0.5);
      ctx.stroke();
    }
  } else if (race === 'Demon') {
    // 恶魔：被角与被面边缘有轻微焦黑灼烧痕迹
    ctx.save();
    traceCrumpledBlanket(0, 0);
    ctx.clip();
    for (const [sx, sy, r] of [
      [74, 30, 11],
      [58, 66, 10],
      [78, 70, 9],
    ]) {
      const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
      sg.addColorStop(0, 'rgba(28, 20, 17, 0.62)');
      sg.addColorStop(0.55, 'rgba(115, 58, 28, 0.28)');
      sg.addColorStop(1, 'rgba(115, 58, 28, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // 极细微焦黑炭边点
    ctx.fillStyle = 'rgba(34, 24, 20, 0.72)';
    ctx.beginPath();
    ctx.arc(74, 30, 2.2, 0, Math.PI * 2);
    ctx.arc(58, 66, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (race === 'Skeleton') {
    // 骷髅：被子也微微泛着阴冷幽绿
    ctx.save();
    traceCrumpledBlanket(0, 0);
    ctx.fillStyle = 'rgba(98, 168, 106, 0.20)';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  return Texture.from(c);
}

function frame(tex: Texture, x: number, y: number, w = S, h = S) {
  return new Texture({ source: tex.source, frame: new Rectangle(x, y, w, h) });
}
function lerpColor(c1: number, c2: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const r1 = (c1 >> 16) & 0xff,
    g1 = (c1 >> 8) & 0xff,
    b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff,
    g2 = (c2 >> 8) & 0xff,
    b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

/** 计算下水道某格的血水浓度（0..1）：自右下处刑场来水 (x>=41, y=14) 穿过铁栅栏向左逐渐由深红稀释变浅，中间道 y=8 保持洁净 */
function sewerBloodFactor(gx: number, gy: number): number {
  if (gy <= 9) return 0;
  const xRatio = Math.max(0, Math.min(1, gx / 41));
  // 下方主干道 (y=14)：从右端 ~0.88 平滑稀释至最左侧 ~0.08
  const bottomBlood = 0.08 + 0.8 * Math.pow(xRatio, 1.35);
  if (gy >= 14) return bottomBlood;
  // 纵道底部 1-2 格随下方主干道浓度轻微回流扩散
  const dy = 14 - gy;
  if (dy === 1) return bottomBlood * 0.42;
  if (dy === 2) return bottomBlood * 0.16;
  return 0;
}

/** 倒伏在浅水中的破损铁栅栏（可踩踏通过，96x96 高清绘本风） */
function createFallenGrateTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 水中暗影
  ctx.fillStyle = 'rgba(18, 30, 29, 0.34)';
  ctx.beginPath();
  ctx.ellipse(50, 56, 38, 22, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // 斜倒平躺的铁栅栏框与栅条
  ctx.save();
  ctx.translate(48, 50);
  ctx.rotate(0.16);
  // 外框（上/下/左/右铁框，略扁平呈平躺俯视感）
  ctx.strokeStyle = '#252826';
  ctx.lineWidth = 7;
  ctx.strokeRect(-34, -22, 68, 44);
  ctx.strokeStyle = '#5a6360';
  ctx.lineWidth = 3.6;
  ctx.strokeRect(-34, -22, 68, 44);

  // 倒伏的铁栅条（带锈迹）
  for (const bx of [-22, -11, 0, 11, 22]) {
    ctx.strokeStyle = '#242725';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(bx, -22);
    ctx.lineTo(bx + (bx === 0 ? 2 : 0), 22);
    ctx.stroke();

    ctx.strokeStyle = bx === 11 ? '#7d4b33' : '#68716d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx, -22);
    ctx.lineTo(bx + (bx === 0 ? 2 : 0), 22);
    ctx.stroke();
  }

  // 中央横梁
  ctx.strokeStyle = '#242725';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.strokeStyle = '#6f7773';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.restore();

  // 浅水半浸没的青色反光水纹
  ctx.strokeStyle = 'rgba(169, 224, 206, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, 64);
  ctx.quadraticCurveTo(36, 60, 52, 65);
  ctx.moveTo(44, 34);
  ctx.quadraticCurveTo(60, 31, 76, 36);
  ctx.stroke();

  return Texture.from(c);
}

/** 处刑场下水道口残缺白骨、肢体剪影、生锈武器与铁链垃圾堆（96x96 高清绘本风） */
function createGorePileTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 底部暗红污血扩散水洼
  const pool = ctx.createRadialGradient(48, 56, 8, 48, 56, 44);
  pool.addColorStop(0, 'rgba(116, 18, 24, 0.78)');
  pool.addColorStop(0.6, 'rgba(92, 16, 22, 0.44)');
  pool.addColorStop(1, 'rgba(68, 14, 20, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(48, 56, 44, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // 底层破布与浸血残骸剪影
  ctx.fillStyle = '#3d2825';
  ctx.strokeStyle = '#241614';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(14, 62);
  ctx.quadraticCurveTo(22, 34, 46, 30);
  ctx.quadraticCurveTo(72, 28, 84, 54);
  ctx.quadraticCurveTo(86, 76, 52, 82);
  ctx.quadraticCurveTo(18, 82, 14, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 浸血暗红破布褶皱
  ctx.fillStyle = '#6e2328';
  ctx.beginPath();
  ctx.ellipse(40, 56, 20, 13, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#533d33';
  ctx.beginPath();
  ctx.ellipse(61, 50, 16, 11, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // 生锈断剑 / 长矛刃（斜插在垃圾堆中）
  ctx.save();
  ctx.translate(54, 42);
  ctx.rotate(-0.55);
  // 锈蚀宽刃
  ctx.fillStyle = '#6f5a4f';
  ctx.strokeStyle = '#281d18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-26, -4);
  ctx.lineTo(18, -5);
  ctx.lineTo(28, 0);
  ctx.lineTo(18, 5);
  ctx.lineTo(-26, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 铁锈斑块与血迹
  ctx.fillStyle = '#9c4a2d';
  ctx.fillRect(-10, -3.5, 16, 4);
  ctx.fillStyle = '#7d1b20';
  ctx.fillRect(6, -3, 14, 5);
  // 剑格与断柄
  ctx.fillStyle = '#47362b';
  ctx.fillRect(-30, -10, 5, 20);
  ctx.fillRect(-40, -3, 11, 6);
  ctx.restore();

  // 残缺苍白骨骸（肋骨、长骨与半露骷髅）
  ctx.strokeStyle = '#2b201b';
  ctx.lineWidth = 2.2;
  // 长骨
  ctx.save();
  ctx.translate(30, 62);
  ctx.rotate(0.45);
  ctx.fillStyle = '#dfd5be';
  ctx.beginPath();
  ctx.roundRect(-16, -3.5, 32, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-16, -3, 4.2, 0, Math.PI * 2);
  ctx.arc(-16, 3, 4.2, 0, Math.PI * 2);
  ctx.arc(16, -3, 4.2, 0, Math.PI * 2);
  ctx.arc(16, 3, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 残破苍白头骨
  ctx.fillStyle = '#e4dac4';
  ctx.beginPath();
  ctx.ellipse(62, 62, 11, 9.5, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2d1c19';
  ctx.beginPath();
  ctx.ellipse(58.5, 62, 2.5, 2.8, 0.1, 0, Math.PI * 2);
  ctx.ellipse(66.5, 63, 2.3, 2.6, 0.1, 0, Math.PI * 2);
  ctx.fill();
  // 沾血骨裂纹
  ctx.strokeStyle = '#7c1c22';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(60, 54);
  ctx.lineTo(63, 59);
  ctx.stroke();

  // 弯曲肋骨残片
  ctx.strokeStyle = '#d9ceb5';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(38 + i * 5, 44 + i * 2, 9, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }

  // 缠绕生锈粗铁链与镣铐环
  const chainPts: [number, number][] = [
    [16, 48],
    [25, 44],
    [35, 48],
    [45, 56],
    [52, 67],
    [64, 73],
    [76, 68],
  ];
  for (let i = 0; i < chainPts.length; i++) {
    const [cx, cy] = chainPts[i];
    ctx.strokeStyle = '#261e1a';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 5.2, 3.2, (i % 2 ? 0.6 : -0.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? '#74665c' : '#8e5135';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 5.2, 3.2, (i % 2 ? 0.6 : -0.5), 0, Math.PI * 2);
    ctx.stroke();
  }

  return Texture.from(c);
}

/** 处刑场中央处刑台：染血原木斩台、生锈重斧与铁镣铐（96x96 高清绘本风） */
function createExecBlockTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 地面暗红血渍
  const stain = ctx.createRadialGradient(50, 62, 6, 50, 62, 42);
  stain.addColorStop(0, 'rgba(122, 20, 26, 0.72)');
  stain.addColorStop(0.65, 'rgba(95, 18, 24, 0.36)');
  stain.addColorStop(1, 'rgba(72, 14, 20, 0)');
  ctx.fillStyle = stain;
  ctx.beginPath();
  ctx.ellipse(50, 62, 42, 30, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // 投影
  ctx.fillStyle = 'rgba(28, 19, 16, 0.42)';
  ctx.beginPath();
  ctx.ellipse(48, 76, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 厚重石座与铁环
  ctx.fillStyle = '#5c5850';
  ctx.strokeStyle = '#29221d';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(18, 46, 60, 28, 6);
  ctx.fill();
  ctx.stroke();

  // 粗壮暗木斩台（微俯视立体）
  ctx.fillStyle = '#5c3c27';
  ctx.beginPath();
  ctx.roundRect(24, 26, 48, 38, 7);
  ctx.fill();
  ctx.stroke();

  // 斩台顶面（带刀痕与暗红血迹）
  ctx.fillStyle = '#7b5438';
  ctx.beginPath();
  ctx.ellipse(48, 32, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 顶面血渍与砍痕
  ctx.fillStyle = 'rgba(116, 20, 24, 0.72)';
  ctx.beginPath();
  ctx.ellipse(46, 33, 14, 6.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d1c14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(35, 31);
  ctx.lineTo(58, 34);
  ctx.moveTo(39, 35);
  ctx.lineTo(54, 30);
  ctx.stroke();

  // 劈嵌在木台一侧的生锈处刑重斧
  ctx.save();
  ctx.translate(60, 28);
  ctx.rotate(0.45);
  // 斧柄
  ctx.fillStyle = '#6c472c';
  ctx.strokeStyle = '#261912';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-3, -24, 6, 34, 2);
  ctx.fill();
  ctx.stroke();
  // 宽斧刃
  ctx.fillStyle = '#6b6560';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(-18, -8);
  ctx.quadraticCurveTo(-22, 4, -15, 14);
  ctx.lineTo(-2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 刃口锈血
  ctx.fillStyle = '#8b2326';
  ctx.beginPath();
  ctx.arc(-16, 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 两侧铁链镣铐
  for (const sx of [24, 72]) {
    ctx.strokeStyle = '#261e1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, 62, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7e7369';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(sx, 62, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  return Texture.from(c);
}

/** 处刑场靠墙刑具架：悬挂铁链、生锈刀斧与刑枷（96x96 高清绘本风） */
function createExecRackTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(28, 19, 16, 0.36)';
  ctx.beginPath();
  ctx.ellipse(48, 82, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 深色木架立柱与横梁
  ctx.fillStyle = '#4e3526';
  ctx.strokeStyle = '#241712';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(14, 14, 10, 68, 2);
  ctx.roundRect(72, 14, 10, 68, 2);
  ctx.roundRect(10, 18, 76, 11, 3);
  ctx.roundRect(16, 56, 64, 8, 2);
  ctx.fill();
  ctx.stroke();

  // 悬挂的生锈铁链与手铐
  for (const cx of [32, 48, 64]) {
    for (let cy = 32; cy <= 50; cy += 7) {
      ctx.strokeStyle = '#271e1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 3.6, 4.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = cy % 2 === 0 ? '#746960' : '#8b4e33';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 3.6, 4.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 斜靠在架下的生锈长矛与砍刀
  ctx.strokeStyle = '#271c16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, 78);
  ctx.lineTo(42, 26);
  ctx.stroke();
  ctx.fillStyle = '#7d695d';
  ctx.beginPath();
  ctx.moveTo(42, 18);
  ctx.lineTo(47, 30);
  ctx.lineTo(37, 29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return Texture.from(c);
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
  private waterTint = new Graphics();
  private waterRipples = new Graphics();
  private actors = new Container();
  private lights = new Container();
  private gleamOrb = new Graphics();
  private waterTiles: [number, number][] = [];
  private gleamPos: [number, number] | null = null;
  private isDrains = false;
  private hero = new Sprite();
  private guard = new Sprite();
  private grateMask = new Graphics();
  private secretDoor = new Sprite();
  private secretMask = new Graphics();
  private sheet: Texture[] = [];
  private atlas?: Texture;
  private glow = halo();
  private gratePitTex = createGratePitTexture();
  private grateCoverTex = createGrateCoverTexture();
  private openGrateTex = createOpenGrateTexture();
  private fallenGrateTex = createFallenGrateTexture();
  private gorePileTex = createGorePileTexture();
  private execBlockTex = createExecBlockTexture();
  private execRackTex = createExecRackTexture();
  private messyBeds = new Map<string, Texture>();
  private npcTextures = new Map<string, Texture>();
  private loaded?: Level;
  private version = '';
  private frames = new Map<string, Texture>();
  private plaques = new Map<string, Texture>();
  async init(
    canvas: HTMLCanvasElement,
    hero: HTMLImageElement,
    npcs?: Record<string, HTMLImageElement>,
  ) {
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
    this.app.stage.addChild(
      this.ground,
      this.waterTint,
      this.waterRipples,
      this.actors,
      this.lights,
      this.gleamOrb,
    );
    const tex = Texture.from(hero);
    this.sheet = Array.from({ length: 12 }, (_, i) =>
      frame(tex, (i % 3) * 72, Math.floor(i / 3) * 72, 72, 72),
    );
    if (npcs) {
      for (const [key, img] of Object.entries(npcs)) {
        this.npcTextures.set(key, Texture.from(img));
      }
    }
    this.hero.anchor.set(0.5, 1);
    this.hero.scale.set(60 / 72);
  }
  destroy() {
    for (const t of this.frames.values()) t.destroy(false);
    this.frames.clear();
    for (const t of this.plaques.values()) t.destroy(true);
    this.plaques.clear();
    for (const t of this.npcTextures.values()) t.destroy(true);
    this.npcTextures.clear();
    for (const t of this.messyBeds.values()) t.destroy(true);
    this.messyBeds.clear();
    this.gratePitTex.destroy(true);
    this.grateCoverTex.destroy(true);
    this.openGrateTex.destroy(true);
    this.fallenGrateTex.destroy(true);
    this.gorePileTex.destroy(true);
    this.execBlockTex.destroy(true);
    this.execRackTex.destroy(true);
    this.grateMask.destroy();
    this.secretMask.destroy();
    this.waterTint.destroy();
    this.waterRipples.destroy();
    this.gleamOrb.destroy();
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
    this.secretDoor.removeFromParent();
    this.secretMask.removeFromParent();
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
      if (t.t === 26) light(x, y, 0xff9132);
    };
    this.waterTiles = [];
    this.waterTint.clear();
    this.gleamPos = null;
    this.isDrains = l.id === 'Drains';
    l.ground.forEach((t) => {
      paint(t, this.ground);
      if (t.t >= 8 && t.t < 12) {
        this.waterTiles.push([t.px[0], t.px[1]]);
        if (this.isDrains) {
          const gx = Math.round(t.px[0] / S);
          const gy = Math.round(t.px[1] / S);
          const blood = sewerBloodFactor(gx, gy);
          if (blood > 0.01) {
            this.waterTint
              .rect(t.px[0], t.px[1], S, S)
              .fill({ color: 0x9b1a23, alpha: blood * 0.62 });
          }
        }
      }
    });
    // 东侧圣殿走廊隐藏墙 (10, 9) 往上一格地板 (10, 8)：自下向上渗透出的暗红血迹
    if (l.id === 'Sanctum') {
      const seep = this.ground.addChild(new Graphics());
      const sx = 10 * S,
        sy = 8 * S;
      seep
        // 紧贴隐藏墙底缝的深红血渍
        .rect(sx + 6, sy + S - 8, S - 12, 8)
        .fill({ color: 0x7c121a, alpha: 0.62 })
        // 向上漫延的主血滩（由下往上渐浅）
        .ellipse(sx + 24, sy + S - 12, 16, 11)
        .fill({ color: 0x8f1720, alpha: 0.44 })
        .ellipse(sx + 22, sy + S - 24, 13, 12)
        .fill({ color: 0xa4222b, alpha: 0.28 })
        .ellipse(sx + 27, sy + S - 33, 9, 8)
        .fill({ color: 0xb6333c, alpha: 0.18 })
        // 两条自下向上延伸的细血痕
        .moveTo(sx + 17, sy + S)
        .quadraticCurveTo(sx + 15, sy + S - 18, sx + 19, sy + 11)
        .stroke({ color: 0x8e1922, alpha: 0.36, width: 3.2, cap: 'round' })
        .moveTo(sx + 31, sy + S)
        .quadraticCurveTo(sx + 33, sy + S - 14, sx + 28, sy + 18)
        .stroke({ color: 0x8e1922, alpha: 0.32, width: 2.6, cap: 'round' });
      seep.zIndex = sy + S + 1;
    }
    // 独立处刑场地图 (Execution)：最右侧 3x1 废物投弃口 (13, 4..6)、周围一圈深红镂空排水栅栏地板、以及从投弃口漫延至室外的浅红血地板
    if (l.id === 'Execution') {
      const execFloor = this.ground.addChild(new Graphics());
      // 1) 全场血色渐变：从投弃口 (13, 5) 向左及向北出口 (10, 2) 逐渐由深红变为浅红
      const floorCoords: [number, number][] = [];
      for (let gx = 7; gx <= 13; gx++) {
        for (let gy = 3; gy <= 7; gy++) floorCoords.push([gx, gy]);
      }
      floorCoords.push([10, 2]);
      for (const [gx, gy] of floorCoords) {
        const dx = 13 - gx;
        const dy = Math.max(0, Math.abs(gy - 5) - 1);
        const dist = Math.hypot(dx, dy * 1.05);
        const isChute = gx === 13 && gy >= 4 && gy <= 6;
        const isGrateRing =
          !isChute && ((gx === 12 && gy >= 3 && gy <= 7) || (gx === 13 && (gy === 3 || gy === 7)));
        if (isChute) continue;
        const alpha = isGrateRing
          ? 0.66
          : Math.max(0.18, 0.56 - dist * 0.068);
        const color = isGrateRing
          ? 0x7e0e16
          : lerpColor(0x8e131b, 0xb8353d, Math.min(1, dist / 6.2));
        execFloor.rect(gx * S, gy * S, S, S).fill({ color, alpha });
      }
      // 2) 投弃口周围一圈镂空排水栅栏地板：(12, 3..7), (13, 3), (13, 7)
      const grateRingTiles: [number, number][] = [
        [12, 3],
        [12, 4],
        [12, 5],
        [12, 6],
        [12, 7],
        [13, 3],
        [13, 7],
      ];
      for (const [gx, gy] of grateRingTiles) {
        const px = gx * S,
          py = gy * S;
        // 外框暗铁边
        execFloor
          .rect(px + 1, py + 1, S - 2, S - 2)
          .stroke({ color: 0x2b1214, width: 2 });
        // 镂空排水暗槽（底下透出深红暗渠）
        for (let sx = 6; sx <= S - 10; sx += 8) {
          execFloor
            .rect(px + sx, py + 5, 4, S - 10)
            .fill({ color: 0x2a070b, alpha: 0.82 })
            .rect(px + sx + 4, py + 5, 2, S - 10)
            .fill({ color: 0x5c2b2c, alpha: 0.65 });
        }
        // 中央横向铁筋
        execFloor
          .rect(px + 3, py + S * 0.5 - 1.5, S - 6, 3)
          .fill({ color: 0x3b1b1d, alpha: 0.85 });
      }
      // 3) 最右侧 3x1 废物投弃口 (13, 4..6)：深黑无底竖井 + 染血锈铁框
      const cx = 13 * S,
        cy = 4 * S,
        cw = S,
        ch = 3 * S;
      execFloor
        // 外圈深红浸血边沿
        .rect(cx - 2, cy - 2, cw + 4, ch + 4)
        .fill({ color: 0x5c090f, alpha: 0.96 })
        // 厚重锈铁井框
        .rect(cx + 2, cy + 2, cw - 4, ch - 4)
        .fill({ color: 0x3d2222, alpha: 1 })
        // 内部深黑无底投弃竖井
        .rect(cx + 6, cy + 6, cw - 12, ch - 12)
        .fill({ color: 0x090406, alpha: 0.99 })
        // 井壁内侧暗红血痕与铁梯/防滑筋
        .rect(cx + 6, cy + 6, 3, ch - 12)
        .fill({ color: 0x520b11, alpha: 0.75 })
        .rect(cx + cw - 9, cy + 6, 3, ch - 12)
        .fill({ color: 0x3b080c, alpha: 0.65 })
        .rect(cx + 6, cy + 6, cw - 12, 5)
        .fill({ color: 0x45090e, alpha: 0.72 });
      // 投弃口内壁横向暗红滴血与两根横梁
      for (const barY of [cy + S, cy + 2 * S]) {
        execFloor
          .rect(cx + 5, barY - 2, cw - 10, 4)
          .fill({ color: 0x3a2020, alpha: 0.92 })
          .rect(cx + 5, barY - 2, cw - 10, 1.5)
          .fill({ color: 0x7c151d, alpha: 0.75 });
      }
      execFloor.zIndex = 7 * S + 1;
    }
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
      if (e.n === 'MessyBedL' || e.n === 'MessyBedR') {
        const variant = ((e.x + e.y) & 1) as 0 | 1;
        // 查找紧邻该铺位的囚犯，叠加对应种族的细微痕迹
        const neighbor = l.events.find(
          (ev) =>
            INMATE_NAMES.has(ev.n) &&
            ev.y === e.y &&
            Math.abs(ev.x - e.x) === 1,
        );
        const race = neighbor?.n as InmateRace | undefined;
        const bedKey = `${variant}:${race ?? 'plain'}`;
        let bedTex = this.messyBeds.get(bedKey);
        if (!bedTex) {
          bedTex = createMessyBedTexture(variant, race);
          this.messyBeds.set(bedKey, bedTex);
        }
        const sp = this.actors.addChild(new Sprite(bedTex));
        sp.anchor.set(0.5);
        sp.position.set(x + 24, y + 24);
        sp.width = S;
        sp.height = S;
        if (e.n === 'MessyBedR') sp.scale.x = -Math.abs(sp.scale.x);
        sp.zIndex = y + S + 1;
        continue;
      }
      if (INMATE_NAMES.has(e.n)) {
        const npcTex = this.npcTextures.get(e.n);
        if (npcTex) {
          if (e.n === 'Naga') {
            // 娜迦站立地面带有柔和半透明水迹与小水滴
            const puddle = this.ground.addChild(
              new Graphics()
                .ellipse(x + 23, y + 43, 19, 8)
                .fill({ color: 0x4b8f96, alpha: 0.24 })
                .ellipse(x + 34, y + 47, 7, 3.2)
                .fill({ color: 0x4b8f96, alpha: 0.22 })
                .ellipse(x + 11, y + 46, 4.5, 2.2)
                .fill({ color: 0x4b8f96, alpha: 0.2 })
                .ellipse(x + 19, y + 41, 6, 1.6)
                .fill({ color: 0xdff6f8, alpha: 0.32 }),
            );
            puddle.zIndex = y + S + 1;
          }
          const shadow = this.ground.addChild(
            new Graphics()
              .ellipse(x + 24, y + 44, 15, 5.5)
              .fill({ color: 0x2a211d, alpha: 0.24 }),
          );
          shadow.zIndex = y + S + 2;
          const sp = this.actors.addChild(new Sprite(npcTex));
          sp.anchor.set(0.5, 1);
          const displaySize = e.n === 'Orc' ? 64 : e.n === 'Naga' ? 62 : 60;
          sp.scale.set(displaySize / 144);
          sp.position.set(x + 24, y + 48);
          sp.zIndex = y + 49;
        }
        continue;
      }
      if (e.n === 'FallenGrate') {
        const sp = this.ground.addChild(new Sprite(this.fallenGrateTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 1;
        continue;
      }
      if (e.n === 'GorePile') {
        const sp = this.actors.addChild(new Sprite(this.gorePileTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 1;
        continue;
      }
      if (e.n === 'ExecBlock') {
        const sp = this.actors.addChild(new Sprite(this.execBlockTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 1;
        continue;
      }
      if (e.n === 'ExecRack') {
        const sp = this.actors.addChild(new Sprite(this.execRackTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S;
        continue;
      }
      if (e.n === 'GrateGleam') {
        this.gleamPos = [x, y];
        light(x, y, 0xffe8a3);
        continue;
      }
      if (e.n === 'EastExit') {
        light(x, y, 0xffe4a0);
        continue;
      }
      if (
        e.n === 'Out' ||
        e.n === 'ExecOut' ||
        e.n === 'FridgeNote' ||
        e.n === 'MicrowaveNote'
      ) {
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
      if (e.n === 'Secret' || e.n === 'ExecSecret') {
        // 暗道深黑洞口（石门升起后完整显露）+ 底部向地面延伸的微弱暗影
        const hole = this.ground.addChild(
          new Graphics()
            .rect(x + 1, y + 1, S - 2, S - 1)
            .fill({ color: 0x070a0a, alpha: 0.98 })
            .rect(x, y, 2, S)
            .fill({ color: 0x262924, alpha: 0.75 })
            .rect(x + S - 2, y, 2, S)
            .fill({ color: 0x262924, alpha: 0.75 })
            .rect(x + 1, y + S, S - 2, 3)
            .fill({ color: 0x0b0f0e, alpha: 0.34 }),
        );
        hole.zIndex = y + S + 1;

        // 可缓缓向上升起的普通石墙门体（用 mask 裁剪在顶部石槽夹层内）
        this.secretMask
          .clear()
          .rect(x, y - 5, S, S + 5)
          .fill(0xffffff);
        this.secretDoor.texture = this.crop(0, S, S, S);
        this.secretDoor.mask = this.secretMask;
        this.secretDoor.zIndex = y + S + 2;
        this.ground.addChild(this.secretMask, this.secretDoor);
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
      if (['GrateA', 'GrateB', 'GrateC', 'Down'].includes(e.n)) {
        const sp = this.ground.addChild(new Sprite(this.openGrateTex));
        sp.position.set(x, top);
        sp.width = S;
        sp.height = S;
        sp.zIndex = top + S + 2;
        continue;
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
      if (e.n === 'Skylight' || e.n === 'VaultVent' || e.n === 'SanctumVent')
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
        ['Beacon', 'Skylight', 'VaultVent', 'SanctumVent', 'UpA', 'UpB', 'UpC', 'GreenKey'].includes(
          e.n,
        )
      )
        light(x, y, 0x77efe2);
      if (e.n === 'SanctumDrop') light(x, y, 0xffe4a0);
    }
    this.actors.addChild(this.grateMask, this.guard, this.hero);
  }
  draw(
    l: Level,
    state: Story,
    player: Walker,
    viewCols = 21,
    viewRows = 11,
    nowMs = performance.now(),
  ) {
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
    const w = Math.min(l.w, Math.max(7, viewCols)),
      h = Math.min(l.h, Math.max(7, viewRows));
    if (this.app.screen.width !== w * S || this.app.screen.height !== h * S)
      this.app.renderer.resize(w * S, h * S);
    const x = Math.round(player.rx * S),
      y = Math.round(player.ry * S);
    const left = Math.min((l.w - w) * S, Math.max(0, x - (w >> 1) * S));
    const top = Math.min((l.h - h) * S, Math.max(0, y - (h >> 1) * S));
    this.app.stage.position.set(-left, -top);

    // 下水道水面从右往左的轻柔流动波纹效果（右下血水由深红向左侧渐变为浅色）
    this.waterRipples.clear();
    if (this.waterTiles.length > 0) {
      const tSec = nowMs / 1000;
      const viewR = left + w * S;
      const viewB = top + h * S;
      for (const [wx, wy] of this.waterTiles) {
        if (wx + S < left || wx > viewR || wy + S < top || wy > viewB) continue;
        const hash = ((wx * 73 + wy * 151) >>> 0) % 97;
        const blood = this.isDrains
          ? sewerBloodFactor(Math.round(wx / S), Math.round(wy / S))
          : 0;
        const hiColor =
          blood > 0.01 ? lerpColor(0xa9e0ce, 0xe8898c, blood) : 0xa9e0ce;
        const loColor =
          blood > 0.01 ? lerpColor(0x2a5f63, 0x5c1118, blood) : 0x2a5f63;
        // 每格绘制 2 条浅色流动水光 + 1 条深色暗流细纹，自右向左循环漂移
        for (let i = 0; i < 3; i++) {
          const speed = i === 2 ? 16 : 22 + i * 4;
          const phase = ((tSec * speed + hash * 1.9 + i * 17) % S) / S; // 0..1 自右向左
          const fade = Math.sin(phase * Math.PI);
          if (fade < 0.05) continue;
          const len = i === 2 ? 11 : 13;
          const rx = wx + S - len - 3 - phase * (S - len - 6);
          const ry =
            wy +
            9 +
            i * 14 +
            ((hash + i * 13) % 7) +
            Math.sin(tSec * 2.4 + hash + i * 2.1) * 1.1;
          const isHighlight = i < 2;
          this.waterRipples
            .moveTo(rx, ry + 0.4)
            .quadraticCurveTo(rx + len * 0.5, ry - 1.2, rx + len, ry)
            .stroke({
              color: isHighlight ? hiColor : loColor,
              alpha: (isHighlight ? 0.36 : 0.28) * fade,
              width: isHighlight ? 1.5 : 1.3,
              cap: 'round',
            });
        }
      }
    }
    // 中间道栏杆对面的交互微光光点（脉动呼吸效果）
    this.gleamOrb.clear();
    if (this.gleamPos) {
      const [gx, gy] = this.gleamPos;
      const pulse = 0.5 + 0.5 * Math.sin(nowMs / 380);
      const cx = gx + S * 0.5;
      const cy = gy + S * 0.5;
      const arm = 7 + pulse * 4;
      this.gleamOrb
        .circle(cx, cy, 11 + pulse * 4)
        .fill({ color: 0xffe394, alpha: 0.16 + pulse * 0.12 })
        .circle(cx, cy, 4.5 + pulse * 1.6)
        .fill({ color: 0xfff6d2, alpha: 0.72 + pulse * 0.24 })
        .moveTo(cx - arm, cy)
        .lineTo(cx + arm, cy)
        .moveTo(cx, cy - arm)
        .lineTo(cx, cy + arm)
        .stroke({ color: 0xfff9e2, alpha: 0.78, width: 1.8, cap: 'round' });
    }
    const secretEv = l.events.find(
      (e) => e.n === 'Secret' || e.n === 'ExecSecret',
    );
    if (secretEv) {
      const t = Math.max(0, Math.min(1, state.secretOpen));
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const lift = 3 + ease * 45;
      const shake =
        t > 0 && t < 1 ? Math.sin(t * Math.PI * 26) * 0.75 : 0;
      this.secretDoor.visible = true;
      this.secretDoor.position.set(
        Math.round(secretEv.x * S + shake),
        Math.round(secretEv.y * S - lift),
      );
    } else {
      this.secretDoor.visible = false;
    }
    const wardenEv = l.events.find((e) => e.n === 'Warden');
    if (wardenEv && (state.wardenPos !== null || state.pass)) {
      this.guard.visible = true;
      this.guard.texture = this.crop(9 * S, 4 * S);
      this.guard.alpha = 1;
      if (state.wardenPos !== null) {
        const [wx, wy] = state.wardenPos;
        const bob = Math.round(
          Math.abs(Math.sin((wx + wy) * Math.PI * 2)) * 2,
        );
        this.guard.position.set(Math.round(wx * S), Math.round(wy * S) - bob);
        this.guard.zIndex = Math.round(wy * S) + S + 1;
      } else {
        // 离开走廊后常驻坐在值班室椅子 (2, 14) 上
        this.guard.position.set(2 * S, 14 * S - 5);
        this.guard.zIndex = 14 * S + S + 2;
      }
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

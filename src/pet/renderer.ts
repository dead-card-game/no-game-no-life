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

/** 处刑场靠墙晾刀具架：木铁架悬挂沾血砍刀、剔骨刀与屠刀（96x96 高清绘本风） */
function createExecRackTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 底部血滴与阴影
  ctx.fillStyle = 'rgba(28, 19, 16, 0.34)';
  ctx.beginPath();
  ctx.ellipse(48, 82, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(128, 22, 28, 0.52)';
  ctx.beginPath();
  ctx.ellipse(34, 80, 7, 3, 0.1, 0, Math.PI * 2);
  ctx.ellipse(58, 81, 9, 3.4, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // 深色木架立柱、顶面微俯视厚度与挂刀横杆
  ctx.fillStyle = '#4e3526';
  ctx.strokeStyle = '#241712';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(12, 14, 9, 68, 2);
  ctx.roundRect(75, 14, 9, 68, 2);
  ctx.roundRect(10, 16, 76, 10, 3);
  ctx.fill();
  ctx.stroke();

  // 横向铁挂杆与挂钩
  ctx.fillStyle = '#5c605e';
  ctx.fillRect(20, 26, 56, 4);
  ctx.strokeRect(20, 26, 56, 4);

  // 悬挂 4 把不同尺寸的刀具（宽斩刀、剔骨尖刀、长屠刀、弯刃刀）
  const knives = [
    { x: 28, w: 12, len: 34, cleaver: true, blood: 0.7 },
    { x: 42, w: 7, len: 38, cleaver: false, blood: 0.55 },
    { x: 54, w: 11, len: 36, cleaver: true, blood: 0.8 },
    { x: 67, w: 7, len: 31, cleaver: false, blood: 0.45 },
  ];
  for (const k of knives) {
    // 铁钩
    ctx.strokeStyle = '#27201c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(k.x, 26);
    ctx.lineTo(k.x, 33);
    ctx.stroke();

    // 木柄
    ctx.fillStyle = '#68452c';
    ctx.strokeStyle = '#251913';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(k.x - 2.6, 31, 5.2, 11, 2);
    ctx.fill();
    ctx.stroke();

    // 刀刃
    ctx.fillStyle = '#8b8b87';
    ctx.beginPath();
    if (k.cleaver) {
      ctx.roundRect(k.x - k.w / 2, 42, k.w, k.len - 12, 2);
    } else {
      ctx.moveTo(k.x - k.w / 2, 42);
      ctx.lineTo(k.x + k.w / 2, 42);
      ctx.lineTo(k.x + k.w * 0.25, 42 + k.len - 10);
      ctx.lineTo(k.x - k.w * 0.35, 42 + k.len - 14);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // 刀尖/刃口暗红干涸血渍
    ctx.fillStyle = `rgba(126, 20, 26, ${k.blood})`;
    ctx.beginPath();
    ctx.ellipse(k.x, 42 + k.len - 16, k.w * 0.42, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return Texture.from(c);
}

/** 处刑场角落：泛红的木柄棉绳拖把与盛满暗红血水的铁水桶（96x96 高清绘本风） */
function createBloodMopBucketTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 地面暗红湿水渍
  const puddle = ctx.createRadialGradient(50, 74, 6, 50, 74, 38);
  puddle.addColorStop(0, 'rgba(130, 22, 28, 0.56)');
  puddle.addColorStop(0.65, 'rgba(116, 24, 30, 0.26)');
  puddle.addColorStop(1, 'rgba(110, 20, 26, 0)');
  ctx.fillStyle = puddle;
  ctx.beginPath();
  ctx.ellipse(50, 74, 38, 17, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // 铁水桶（靠左）
  ctx.fillStyle = '#6f6c67';
  ctx.strokeStyle = '#261e1a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(22, 44);
  ctx.lineTo(54, 44);
  ctx.lineTo(49, 77);
  ctx.lineTo(27, 77);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 桶身铁箍与暗红水痕
  ctx.strokeStyle = '#47433e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(24, 56);
  ctx.lineTo(52, 56);
  ctx.moveTo(26, 68);
  ctx.lineTo(50, 68);
  ctx.stroke();
  ctx.fillStyle = 'rgba(128, 22, 28, 0.58)';
  ctx.fillRect(36, 46, 5, 19);
  ctx.fillRect(43, 47, 3, 12);

  // 桶口椭圆与暗红血水液面
  ctx.fillStyle = '#8b8780';
  ctx.strokeStyle = '#261e1a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(38, 44, 16, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7e1820';
  ctx.beginPath();
  ctx.ellipse(38, 45, 13.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // 水面泛红反光
  ctx.strokeStyle = 'rgba(225, 145, 148, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(38, 45, 8.5, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();

  // 桶提手
  ctx.strokeStyle = '#3a3430';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(38, 42, 16, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // 斜靠在桶旁的泛红拖把（长木柄 + 浸红棉絮拖把头）
  ctx.save();
  ctx.strokeStyle = '#261a13';
  ctx.lineWidth = 7.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 14);
  ctx.lineTo(57, 68);
  ctx.stroke();
  ctx.strokeStyle = '#8c623d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(74, 14);
  ctx.lineTo(57, 68);
  ctx.stroke();
  ctx.restore();

  // 泛红湿透的棉绳拖把头
  ctx.fillStyle = '#c49d95';
  ctx.strokeStyle = '#2d1c19';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(57, 72, 15, 9, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 浸染暗红的棉绳丝缕
  ctx.fillStyle = 'rgba(138, 28, 34, 0.72)';
  ctx.beginPath();
  ctx.ellipse(55, 74, 13, 6.2, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a2228';
  ctx.lineWidth = 2;
  for (const dx of [-8, -3, 2, 7]) {
    ctx.beginPath();
    ctx.moveTo(57 + dx * 0.4, 67);
    ctx.lineTo(57 + dx, 78);
    ctx.stroke();
  }

  return Texture.from(c);
}

/** 处刑场角落：老旧墙面铁水管、黄铜水龙头与接水血渍石槽（96x96 高清绘本风） */
function createWallFaucetTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;

  // 底部淡红水渍
  const wet = ctx.createRadialGradient(48, 74, 5, 48, 74, 34);
  wet.addColorStop(0, 'rgba(120, 26, 32, 0.48)');
  wet.addColorStop(0.65, 'rgba(108, 34, 38, 0.2)');
  wet.addColorStop(1, 'rgba(100, 30, 34, 0)');
  ctx.fillStyle = wet;
  ctx.beginPath();
  ctx.ellipse(48, 74, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 下方接水石槽 / 铁盆
  ctx.fillStyle = '#625e57';
  ctx.strokeStyle = '#251e1a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(22, 54, 48, 26, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#752028';
  ctx.beginPath();
  ctx.roundRect(27, 58, 38, 16, 4);
  ctx.fill();
  // 盆中水波涟漪
  ctx.strokeStyle = 'rgba(218, 162, 162, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(46, 66, 9, 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 靠右竖直铁水管与固定箍
  ctx.fillStyle = '#5a5f5d';
  ctx.strokeStyle = '#242220';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(66, 12, 10, 64, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#404442';
  ctx.fillRect(63, 24, 16, 5);
  ctx.fillRect(63, 52, 16, 5);

  // 向左伸出的水龙头弯管
  ctx.strokeStyle = '#241e18';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(67, 36);
  ctx.lineTo(50, 36);
  ctx.quadraticCurveTo(45, 36, 45, 45);
  ctx.stroke();
  ctx.strokeStyle = '#9c834c';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(67, 36);
  ctx.lineTo(50, 36);
  ctx.quadraticCurveTo(45, 36, 45, 45);
  ctx.stroke();

  // 十字旋转阀门把手
  ctx.strokeStyle = '#261e16';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(57, 25);
  ctx.lineTo(57, 34);
  ctx.moveTo(50, 26);
  ctx.lineTo(64, 26);
  ctx.stroke();
  ctx.strokeStyle = '#b99652';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(57, 25);
  ctx.lineTo(57, 34);
  ctx.moveTo(50, 26);
  ctx.lineTo(64, 26);
  ctx.stroke();

  // 从龙头滴落进水盆的细水流与水珠
  ctx.strokeStyle = 'rgba(202, 224, 222, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(45, 48);
  ctx.lineTo(45, 64);
  ctx.stroke();

  return Texture.from(c);
}

/** 处刑场自然有机血迹整图（覆盖 x=7..13, y=2..7 共 7x6 格，含水彩感渐变、血滩、拖痕与向南流入排水口的细血道） */
function createExecutionBloodFloorTexture(): Texture {
  const cols = 7,
    rows = 6,
    scale = 2;
  const Wpx = cols * S * scale,
    Hpx = rows * S * scale;
  const c = document.createElement('canvas');
  c.width = Wpx;
  c.height = Hpx;
  const ctx = c.getContext('2d')!;

  // 裁剪到房间内部 (x=0..7, y=1..6) 与北侧门口 (x=3..4, y=0..1)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 1 * S * scale, 7 * S * scale, 5 * S * scale);
  ctx.rect(3 * S * scale, 0, 1 * S * scale, 1 * S * scale);
  ctx.clip();

  // 1) 柔和底色染红：从下侧排水口 (3.5, 5.5) 向上扩散到室内和北侧门口，由深红自然过渡为浅红
  const baseGrad = ctx.createRadialGradient(
    3.5 * S * scale,
    5.45 * S * scale,
    S * 0.4 * scale,
    3.5 * S * scale,
    3.2 * S * scale,
    S * 4.7 * scale,
  );
  baseGrad.addColorStop(0, 'rgba(130, 15, 23, 0.68)');
  baseGrad.addColorStop(0.38, 'rgba(146, 22, 30, 0.48)');
  baseGrad.addColorStop(0.72, 'rgba(168, 38, 46, 0.28)');
  baseGrad.addColorStop(1, 'rgba(182, 58, 66, 0.15)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, Wpx, Hpx);

  // 2) 下侧排水栅栏一圈额外加深暗红浸润
  const drainGlow = ctx.createRadialGradient(
    3.5 * S * scale,
    5.2 * S * scale,
    S * 0.5 * scale,
    3.5 * S * scale,
    5.2 * S * scale,
    S * 2.55 * scale,
  );
  drainGlow.addColorStop(0, 'rgba(104, 10, 16, 0.66)');
  drainGlow.addColorStop(0.65, 'rgba(118, 14, 20, 0.44)');
  drainGlow.addColorStop(1, 'rgba(118, 14, 20, 0)');
  ctx.fillStyle = drainGlow;
  ctx.fillRect(0, 3.2 * S * scale, Wpx, 2.8 * S * scale);

  // 3) 房间中部的自然不规则血滩与拖把擦拭水痕
  const blobs: [number, number, number, number, number, number][] = [
    [3.3, 3.1, 1.25, 0.78, -0.22, 0.34],
    [2.1, 3.7, 0.95, 0.65, 0.31, 0.28],
    [4.8, 3.5, 1.05, 0.72, -0.18, 0.3],
    [3.8, 4.3, 1.45, 0.82, 0.12, 0.38],
    [1.6, 2.4, 0.78, 0.55, 0.25, 0.22],
    [5.4, 2.5, 0.85, 0.58, -0.35, 0.24],
    [3.5, 1.9, 0.95, 0.62, 0.08, 0.24],
    [3.5, 0.65, 0.52, 0.58, 0.04, 0.24], // 向室外门口漫延的浅红血渍
  ];
  for (const [bx, by, rx, ry, rot, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * S * scale, by * S * scale);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(rx, ry) * S * scale);
    g.addColorStop(0, `rgba(118, 15, 22, ${alpha})`);
    g.addColorStop(0.6, `rgba(136, 22, 30, ${alpha * 0.58})`);
    g.addColorStop(1, 'rgba(148, 28, 36, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * S * scale, ry * S * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4) 若干条向南侧排水口蜿蜒汇流的细血痕与拖拽湿痕
  const streams: [number, number, number, number, number, number, number, number][] = [
    [2.4, 2.2, 2.7, 3.4, 2.9, 4.9, 9, 0.34],
    [3.4, 1.4, 3.6, 3.0, 3.4, 5.1, 12, 0.36],
    [4.6, 2.3, 4.3, 3.6, 4.1, 5.0, 8, 0.32],
    [1.4, 4.1, 2.0, 4.7, 2.6, 5.1, 7, 0.28],
    [5.6, 4.2, 5.0, 4.7, 4.4, 5.1, 7, 0.28],
    [3.35, 0.1, 3.55, 0.9, 3.45, 2.0, 10, 0.22],
  ];
  ctx.lineCap = 'round';
  for (const [x1, y1, cx, cy, x2, y2, w, a] of streams) {
    ctx.strokeStyle = `rgba(112, 14, 21, ${a})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1 * S * scale, y1 * S * scale);
    ctx.quadraticCurveTo(cx * S * scale, cy * S * scale, x2 * S * scale, y2 * S * scale);
    ctx.stroke();
  }

  // 5) 零星飞溅的细小暗红血滴
  const drops: [number, number, number][] = [
    [1.9, 2.9, 4.5],
    [2.6, 2.6, 3.2],
    [4.2, 2.1, 4.0],
    [5.1, 3.1, 5.0],
    [2.9, 4.1, 5.5],
    [4.4, 4.2, 4.8],
    [3.2, 1.5, 3.5],
    [3.7, 0.9, 3.0],
    [1.2, 3.3, 3.6],
    [5.8, 3.6, 4.2],
  ];
  for (const [dx, dy, r] of drops) {
    ctx.fillStyle = 'rgba(116, 16, 23, 0.48)';
    ctx.beginPath();
    ctx.ellipse(dx * S * scale, dy * S * scale, r, r * 0.78, dx, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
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
  private execRackTex = createExecRackTexture();
  private bloodMopBucketTex = createBloodMopBucketTexture();
  private wallFaucetTex = createWallFaucetTexture();
  private execBloodFloorTex = createExecutionBloodFloorTexture();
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
    this.execRackTex.destroy(true);
    this.bloodMopBucketTex.destroy(true);
    this.wallFaucetTex.destroy(true);
    this.execBloodFloorTex.destroy(true);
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
    // 东侧圣殿走廊隐藏墙 (10, 9) 往上一格地板 (10, 8)：稀疏自然的微量暗红血迹自墙缝向上渗透
    if (l.id === 'Sanctum') {
      const seep = this.ground.addChild(new Graphics());
      const sx = 10 * S,
        sy = 8 * S;
      seep
        // 墙缝边缘极浅的自然渗血
        .ellipse(sx + 21, sy + S - 2, 10, 3.2)
        .fill({ color: 0x7e141c, alpha: 0.42 })
        .ellipse(sx + 30, sy + S - 1.5, 6.5, 2.5)
        .fill({ color: 0x7e141c, alpha: 0.32 })
        // 两缕细淡不规则向上渗痕
        .moveTo(sx + 18, sy + S - 1)
        .quadraticCurveTo(sx + 16, sy + S - 9, sx + 19, sy + S - 16)
        .stroke({ color: 0x8a1b24, alpha: 0.28, width: 2.2, cap: 'round' })
        .moveTo(sx + 28, sy + S - 1)
        .quadraticCurveTo(sx + 30, sy + S - 7, sx + 27, sy + S - 12)
        .stroke({ color: 0x8a1b24, alpha: 0.24, width: 1.7, cap: 'round' })
        // 两滴极小的干涸血点
        .circle(sx + 22, sy + S - 19, 1.5)
        .fill({ color: 0x8d1d26, alpha: 0.25 })
        .circle(sx + 15, sy + S - 13, 1.2)
        .fill({ color: 0x8d1d26, alpha: 0.22 });
      seep.zIndex = sy + S + 1;
    }
    // 独立处刑场地图 (Execution)：自然多层有机血迹 + 下侧 3x1 废物投弃口 (9..11, 7) 与周围一圈深红镂空排水栅栏地板
    if (l.id === 'Execution') {
      // 1) 自然渐变与血滩贴图（覆盖 x=7..13, y=2..7）
      const bloodSp = this.ground.addChild(new Sprite(this.execBloodFloorTex));
      bloodSp.position.set(7 * S, 2 * S);
      bloodSp.width = 7 * S;
      bloodSp.height = 6 * S;
      bloodSp.zIndex = 7 * S;

      const execFloor = this.ground.addChild(new Graphics());
      // 2) 投弃口 (9..11, 7) 周围一圈镂空排水栅栏地板：(8, 7), (12, 7), (8..12, 6)
      const grateRingTiles: [number, number][] = [
        [8, 6],
        [9, 6],
        [10, 6],
        [11, 6],
        [12, 6],
        [8, 7],
        [12, 7],
      ];
      for (const [gx, gy] of grateRingTiles) {
        const px = gx * S,
          py = gy * S;
        execFloor
          .rect(px + 1, py + 1, S - 2, S - 2)
          .stroke({ color: 0x2b1214, width: 2 });
        // 镂空排水暗槽（底下透出深红暗渠）
        for (let sx = 6; sx <= S - 10; sx += 8) {
          execFloor
            .rect(px + sx, py + 5, 4, S - 10)
            .fill({ color: 0x2a070b, alpha: 0.84 })
            .rect(px + sx + 4, py + 5, 2, S - 10)
            .fill({ color: 0x5c2b2c, alpha: 0.65 });
        }
        execFloor
          .rect(px + 3, py + S * 0.5 - 1.5, S - 6, 3)
          .fill({ color: 0x3b1b1d, alpha: 0.86 });
      }
      // 3) 下侧中央 3x1 横向废物投弃口 (9..11, 7)：深黑无底竖井 + 染血锈铁框
      const cx = 9 * S,
        cy = 7 * S,
        cw = 3 * S,
        ch = S;
      execFloor
        .rect(cx - 2, cy - 2, cw + 4, ch + 4)
        .fill({ color: 0x5c090f, alpha: 0.96 })
        .rect(cx + 2, cy + 2, cw - 4, ch - 4)
        .fill({ color: 0x3d2222, alpha: 1 })
        .rect(cx + 6, cy + 6, cw - 12, ch - 12)
        .fill({ color: 0x090406, alpha: 0.99 })
        // 井壁内侧暗红血痕
        .rect(cx + 6, cy + 6, cw - 12, 4)
        .fill({ color: 0x520b11, alpha: 0.78 })
        .rect(cx + 6, cy + 6, 3, ch - 12)
        .fill({ color: 0x3b080c, alpha: 0.65 })
        .rect(cx + cw - 9, cy + 6, 3, ch - 12)
        .fill({ color: 0x3b080c, alpha: 0.65 });
      // 两根纵向承重铁梁
      for (const barX of [cx + S, cx + 2 * S]) {
        execFloor
          .rect(barX - 2, cy + 5, 4, ch - 10)
          .fill({ color: 0x3a2020, alpha: 0.92 })
          .rect(barX - 2, cy + 5, 1.5, ch - 10)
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
      if (e.n === 'ExecRack') {
        const sp = this.actors.addChild(new Sprite(this.execRackTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S;
        continue;
      }
      if (e.n === 'BloodMopBucket') {
        const sp = this.actors.addChild(new Sprite(this.bloodMopBucketTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 1;
        continue;
      }
      if (e.n === 'WallFaucet') {
        const sp = this.actors.addChild(new Sprite(this.wallFaucetTex));
        sp.position.set(x, y);
        sp.width = S;
        sp.height = S;
        sp.zIndex = y + S + 1;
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

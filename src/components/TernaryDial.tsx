import React from 'react';

interface TernaryDialProps {
  value: number;
  size?: number;
  /** 主填充色（已点亮扇形） */
  fill?: string;
  /** 次填充色（外环略加深或提亮，增强进制层次感） */
  outerFill?: string;
  /** 线条/描边色 */
  stroke?: string;
  /** 未填充槽位背景 */
  emptyFill?: string;
  /** 强制最小环数（例如卡面默认2环表示0..8，或3环表示0..26） */
  minRings?: number;
  /** 背景底盘色 */
  bgFill?: string;
  /** 是否显示负号标记（如 -1 伤害） */
  signed?: 'minus' | 'plus' | 'times' | null;
}

/**
 * 将非负整数转为三进制各位数字（从低位到高位：digits[0] = 3^0, digits[1] = 3^1, ...）
 */
export function toTernaryDigits(n: number, minRings = 2): number[] {
  const safe = Math.max(0, Math.floor(Math.abs(n)));
  const digits: number[] = [];
  let v = safe;
  do {
    digits.push(v % 3);
    v = Math.floor(v / 3);
  } while (v > 0);
  while (digits.length < minRings) {
    digits.push(0);
  }
  return digits;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

/**
 * 生成环形扇区路径（外半径 rOut，内半径 rIn，从 startDeg 到 endDeg）
 */
function describeRingSector(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOut, startDeg);
  const p2 = polarToCartesian(cx, cy, rOut, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  if (rIn <= 0.5) {
    return [
      `M ${cx} ${cy}`,
      `L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      'Z',
    ].join(' ');
  }

  const p3 = polarToCartesian(cx, cy, rIn, endDeg);
  const p4 = polarToCartesian(cx, cy, rIn, startDeg);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn.toFixed(2)} ${rIn.toFixed(2)} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * 三进制同心圆环 + 120° 扇形数字系统
 * - 最内环 = 3^0 (1位)：每个扇形 = 1，最多亮 2 瓣
 * - 第二环 = 3^1 (3位)：每个扇形 = 3，最多亮 2 瓣
 * - 第三环 = 3^2 (9位)：每个扇形 = 9，最多亮 2 瓣
 * - 第四环 = 3^3 (27位)：每个扇形 = 27，最多亮 2 瓣
 * - 数值 0：全空同心环 + 中心空心小圆点
 */
export const TernaryDial: React.FC<TernaryDialProps> = ({
  value,
  size = 24,
  fill = '#f7e7b4',
  outerFill,
  stroke = '#2a211d',
  emptyFill = 'rgba(42, 33, 29, 0.14)',
  minRings = 2,
  bgFill = 'transparent',
  signed = null,
}) => {
  const digits = toTernaryDigits(value, minRings);
  const ringCount = digits.length;
  const cx = 50;
  const cy = 50;
  const maxR = 45;
  const centerGap = ringCount >= 4 ? 7 : 9;
  const ringWidth = (maxR - centerGap) / ringCount;

  // 每环 3 个 120° 扇区，留一点极细缝隙让绘本星盘感更强
  const sectorAngles: [number, number][] = [
    [4, 116],
    [124, 236],
    [244, 356],
  ];

  const getRingColor = (ringIdx: number) => {
    if (ringIdx === 0) return fill;
    if (outerFill) return outerFill;
    return fill;
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        verticalAlign: 'middle',
        flexShrink: 0,
      }}
    >
      {signed && (
        <svg width={Math.max(8, size * 0.4)} height={Math.max(8, size * 0.4)} viewBox="0 0 20 20">
          {signed === 'minus' && (
            <line x1="3" y1="10" x2="17" y2="10" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          )}
          {signed === 'plus' && (
            <>
              <line x1="3" y1="10" x2="17" y2="10" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
              <line x1="10" y1="3" x2="10" y2="17" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
            </>
          )}
          {signed === 'times' && (
            <>
              <line x1="4" y1="4" x2="16" y2="16" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
              <line x1="16" y1="4" x2="4" y2="16" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ display: 'block', flexShrink: 0 }}
      >
        {bgFill !== 'transparent' && (
          <circle cx={cx} cy={cy} r={47} fill={bgFill} stroke={stroke} strokeWidth="4" />
        )}

        {/* 同心环与 3 等分扇区 */}
        {digits.map((digit, ringIdx) => {
          const rIn = centerGap + ringIdx * ringWidth + 1.4;
          const rOut = centerGap + (ringIdx + 1) * ringWidth - 1.4;
          const activeColor = getRingColor(ringIdx);

          return (
            <g key={ringIdx}>
              {sectorAngles.map(([a0, a1], secIdx) => {
                // 仅点亮前 digit 个扇形（0、1 或 2 个）
                const lit = secIdx < digit;
                return (
                  <path
                    key={secIdx}
                    d={describeRingSector(cx, cy, rIn, rOut, a0, a1)}
                    fill={lit ? activeColor : emptyFill}
                    stroke={stroke}
                    strokeWidth={ringCount >= 4 ? '2.2' : '2.8'}
                    strokeLinejoin="round"
                  />
                );
              })}
            </g>
          );
        })}

        {/* 中心星盘圆点：0 时空心，非 0 时实心锚点 */}
        <circle
          cx={cx}
          cy={cy}
          r={centerGap - 2.2}
          fill={value === 0 ? 'transparent' : stroke}
          stroke={stroke}
          strokeWidth="2.8"
        />
      </svg>
    </span>
  );
};

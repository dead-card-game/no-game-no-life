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
  /** 可选最小层数（默认 1，严格按 1-3=1层扇形、4-9=2层、10-27=3层自动决定） */
  minRings?: number;
  /** 背景底盘色 */
  bgFill?: string;
  /** 是否显示运算符号 */
  signed?: 'minus' | 'plus' | 'times' | null;
}

/**
 * 阶梯三进制编码：
 * - 0      -> [0]       （空圆）
 * - 1..3   -> [1], [2], [3]           （仅 1 层扇形，无外环！）
 * - 4..9   -> [1,1]..[2,2], [0,3]     （2 层：内扇形 + 1 层外环）
 * - 10..27 -> [1,0,1]..[2,2,2], [0,0,3]（3 层：内扇形 + 2 层外环）
 * - 28..81 -> 4 层，满 3^k 时不进位而是点满当前外环全部 3 瓣
 * 总数值始终严格等于 Σ digits[k] * 3^k
 */
export function toTernaryDigits(n: number, minRings = 1): number[] {
  const safe = Math.max(0, Math.floor(Math.abs(n)));
  if (safe === 0) {
    return Array.from({ length: Math.max(1, minRings) }, () => 0);
  }

  // 检查是否恰好为 3^k（3, 9, 27, 81...）：点满第 k-1 环的全部 3 瓣，不再多加一层外环
  let p = 3;
  let k = 1;
  while (p < safe) {
    p *= 3;
    k += 1;
  }
  if (p === safe) {
    const digits = Array.from({ length: Math.max(k, minRings) }, () => 0);
    digits[k - 1] = 3;
    return digits;
  }

  const digits: number[] = [];
  let v = safe;
  while (v > 0) {
    digits.push(v % 3);
    v = Math.floor(v / 3);
  }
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
 * 三进制扇形与同心圆环数字系统：
 * - 1~3：仅中心纯扇形，无任何外层圆环
 * - 4~9：中心扇形 + 1 层外圆环（共 2 层）
 * - 10~27：中心扇形 + 2 层外圆环（共 3 层）
 * - 28~81：中心扇形 + 3 层外圆环（共 4 层）
 */
export const TernaryDial: React.FC<TernaryDialProps> = ({
  value,
  size = 24,
  fill = '#f7e7b4',
  outerFill,
  stroke = '#2a211d',
  emptyFill = 'rgba(42, 33, 29, 0.14)',
  bgFill = 'transparent',
  signed = null,
}) => {
  // 严格按数值自动决定层数：1-3 仅扇形(1层)，4-9 两层，10-27 三层，28-81 四层
  const digits = toTernaryDigits(value, 1);
  const ringCount = digits.length;
  const cx = 50;
  const cy = 50;
  const maxR = 45;
  // 1层(1~3)时从圆心直接画出饱满纯扇形，无多余外环
  const centerGap = ringCount === 1 ? 0 : ringCount >= 4 ? 6 : 8;
  const ringWidth = (maxR - centerGap) / ringCount;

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
          <circle cx={cx} cy={cy} r={47} fill={bgFill} stroke={stroke} strokeWidth="3.5" />
        )}

        {value === 0 ? (
          /* 0：极简空心圆 */
          <circle
            cx={cx}
            cy={cy}
            r={24}
            fill="transparent"
            stroke={stroke}
            strokeWidth="4"
            strokeDasharray="10 7"
          />
        ) : (
          digits.map((digit, ringIdx) => {
            const rIn = ringIdx === 0 && ringCount === 1 ? 0 : centerGap + ringIdx * ringWidth + 1.4;
            const rOut = centerGap + (ringIdx + 1) * ringWidth - 1.4;
            const activeColor = getRingColor(ringIdx);

            return (
              <g key={ringIdx}>
                {sectorAngles.map(([a0, a1], secIdx) => {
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
          })
        )}

        {/* 2层以上时绘中心圆心锚点；1层(1~3)纯扇形不画多余圆环 */}
        {value > 0 && ringCount > 1 && (
          <circle cx={cx} cy={cy} r={centerGap - 2} fill={stroke} />
        )}
      </svg>
    </span>
  );
};

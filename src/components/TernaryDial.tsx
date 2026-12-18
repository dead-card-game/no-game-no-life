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

/* ==================== 扩展三进制数学语法：大数 / 小数 / 负数 / 分数 ==================== */

/** 将任意非负整数拆分为 27 进制星簇（每簇 0..27，超过 27 时横向实线星轨串联） */
export function toStarClusters(n: number): number[] {
  const safe = Math.max(0, Math.floor(Math.abs(n)));
  if (safe <= 27) return [safe];
  const clusters: number[] = [];
  let v = safe;
  while (v > 0) {
    clusters.unshift(v % 27);
    v = Math.floor(v / 27);
  }
  return clusters;
}

export interface TernaryMathProps {
  /** 整数或小数（支持负数与大数） */
  value?: number;
  /** 分数模式：若同时传入 numerator 与 denominator，则纵向分数线叠放 */
  numerator?: number;
  denominator?: number;
  /** 显式三进制小数位（长度 1..3，分别代表 1/3, 1/9, 1/27 位） */
  fractionTernaryDigits?: number[];
  size?: number;
  fill?: string;
  outerFill?: string;
  stroke?: string;
}

/**
 * 完整视觉数学语法组件：
 * 1. 基础数 (0..27)：单个 1~3 层圆环扇形
 * 2. 大数 (>27)：横向实线星轨串联 [高位簇] ─── [低位簇]（每簇进位 27）
 * 3. 小数：菱形节点 ◇ + 虚线星轨 [整数盘] ──◇╌╌ [小数盘]
 * 4. 负数：前置文明 [否定] 符号 + 反相空心星盘
 * 5. 分数/充能：纵向叠放 + 横向分数线
 */
export const TernaryMath: React.FC<TernaryMathProps> = ({
  value = 0,
  numerator,
  denominator,
  fractionTernaryDigits,
  size = 34,
  fill = '#D45B3E',
  outerFill = '#D9A441',
  stroke = '#2a211d',
}) => {
  // 5. 分数模式：纵向叠放 + 横向分数线
  if (numerator !== undefined && denominator !== undefined) {
    const subSize = Math.round(size * 0.85);
    return (
      <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        <TernaryMath value={numerator} size={subSize} fill={fill} outerFill={outerFill} stroke={stroke} />
        <svg width={Math.max(size * 1.2, 34)} height="6" viewBox="0 0 40 6">
          <line x1="2" y1="3" x2="38" y2="3" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <TernaryMath value={denominator} size={subSize} fill="#4B80A6" outerFill="#2E5B7D" stroke={stroke} />
      </span>
    );
  }

  const isNeg = value < 0;
  const absVal = Math.abs(value);
  const intPart = Math.floor(absVal);
  const clusters = toStarClusters(intPart);

  // 自动提取小数部分（若未显式传入 fractionTernaryDigits）
  let fracVal = 0;
  let hasFrac = false;
  if (fractionTernaryDigits && fractionTernaryDigits.length > 0) {
    hasFrac = true;
    fracVal =
      (fractionTernaryDigits[0] ?? 0) +
      (fractionTernaryDigits[1] ?? 0) * 3 +
      (fractionTernaryDigits[2] ?? 0) * 9;
  } else {
    const rem = absVal - intPart;
    if (rem > 1e-6) {
      hasFrac = true;
      const d1 = Math.floor(rem * 3 + 1e-6);
      const r1 = rem * 3 - d1;
      const d2 = Math.floor(r1 * 3 + 1e-6);
      const r2 = r1 * 3 - d2;
      const d3 = Math.round(r2 * 3);
      fracVal = Math.min(26, d1 + d2 * 3 + d3 * 9);
    }
  }

  const activeFill = isNeg ? '#635c6b' : fill;
  const activeOuter = isNeg ? '#433c4a' : outerFill;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {/* 4. 负数前缀：[否定] 符号 + 短星轨 */}
      {isNeg && (
        <>
          <svg width={size * 0.78} height={size * 0.78} viewBox="0 0 36 36" fill="none" stroke="#c4573b" strokeWidth="2.6" strokeLinecap="round">
            <path d="M10 12 A11 11 0 0 1 25 10" />
            <path d="M26 24 A11 11 0 0 1 11 26" />
            <line x1="7" y1="29" x2="29" y2="7" strokeWidth="3" />
          </svg>
          <svg width="10" height="10" viewBox="0 0 12 10">
            <line x1="0" y1="5" x2="12" y2="5" stroke="#c4573b" strokeWidth="2.4" />
          </svg>
        </>
      )}

      {/* 1 & 2. 整数部分（大数用横向实线星轨串联） */}
      {clusters.map((cVal, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && (
            <svg width="18" height="12" viewBox="0 0 20 12">
              <line x1="0" y1="6" x2="20" y2="6" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="10" cy="6" r="2.2" fill={stroke} />
            </svg>
          )}
          <TernaryDial
            value={cVal}
            size={size}
            fill={activeFill}
            outerFill={activeOuter}
            stroke={stroke}
            bgFill={isNeg ? '#EAE4EE' : 'transparent'}
          />
        </React.Fragment>
      ))}

      {/* 3. 小数部分：菱形节点 ◇ + 虚线星轨 + 小数星盘 */}
      {hasFrac && (
        <>
          <svg width="28" height="16" viewBox="0 0 30 16">
            <line x1="0" y1="8" x2="8" y2="8" stroke={stroke} strokeWidth="2.2" />
            <polygon points="14,2 20,8 14,14 8,8" fill="#f9f3e3" stroke={stroke} strokeWidth="2.1" />
            <line x1="20" y1="8" x2="30" y2="8" stroke={stroke} strokeWidth="2.2" strokeDasharray="3 2.5" />
          </svg>
          <TernaryDial
            value={fracVal}
            size={Math.round(size * 0.88)}
            fill="#5e96ba"
            outerFill="#3b6d8c"
            stroke={stroke}
          />
        </>
      )}
    </span>
  );
};

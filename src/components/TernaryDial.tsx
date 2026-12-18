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

/* ==================== 高阶数学优雅视觉语法：等于 / 虚数 / 指数 / 开根 / 对数 ==================== */

/** 等于号（=）：双平行星轨 + 居中空心平衡菱形（象征棋盘两端的公平等价） */
export const TernaryEquals: React.FC<{ size?: number; stroke?: string }> = ({
  size = 28,
  stroke = '#2a211d',
}) => (
  <svg width={size * 1.25} height={size * 0.72} viewBox="0 0 36 20" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <line x1="2" y1="6" x2="12" y2="6" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
    <line x1="24" y1="6" x2="34" y2="6" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
    <line x1="2" y1="14" x2="12" y2="14" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
    <line x1="24" y1="14" x2="34" y2="14" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
    <polygon points="18,3 24,10 18,17 12,10" fill="#f9f3e3" stroke={stroke} strokeWidth="2.2" />
  </svg>
);

/**
 * 虚数 / 复数 (a + bi)：
 * 实数沿水平轴展开，虚数则旋转 90° 沿垂直正交轴悬浮，由上下靛蓝弧括号与纵轴针包裹
 */
export const TernaryComplex: React.FC<{
  real?: number;
  imag: number;
  size?: number;
  stroke?: string;
}> = ({ real = 0, imag, size = 34, stroke = '#2a211d' }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
    {real !== 0 && (
      <>
        <TernaryMath value={real} size={size} stroke={stroke} />
        {/* 正交十字节点（实轴与虚轴垂直交汇） */}
        <svg width="18" height="18" viewBox="0 0 20 20">
          <line x1="2" y1="10" x2="18" y2="10" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="10" y1="2" x2="10" y2="18" stroke="#4a5899" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="10" cy="10" r="2.6" fill="#f9f3e3" stroke="#4a5899" strokeWidth="1.8" />
        </svg>
      </>
    )}
    <span style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width={size * 0.9} height="8" viewBox="0 0 32 10">
        <path d="M4 9 Q16 1 28 9" fill="none" stroke="#4a5899" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="16" y1="0" x2="16" y2="6" stroke="#4a5899" strokeWidth="2" />
      </svg>
      <TernaryMath value={imag} size={Math.round(size * 0.92)} fill="#5869b0" outerFill="#3b4985" stroke={stroke} />
      <svg width={size * 0.9} height="8" viewBox="0 0 32 10">
        <path d="M4 1 Q16 9 28 1" fill="none" stroke="#4a5899" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="16" y1="4" x2="16" y2="10" stroke="#4a5899" strokeWidth="2" />
      </svg>
    </span>
  </span>
);

/**
 * 指数 (base ^ exp)：底数星盘经由向右上跃升的金色轨道弧，托起高阶卫星指数盘
 */
export const TernaryPower: React.FC<{
  base: number;
  exp: number;
  size?: number;
  stroke?: string;
}> = ({ base, exp, size = 34, stroke = '#2a211d' }) => (
  <span style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 1 }}>
    <TernaryMath value={base} size={size} stroke={stroke} />
    <svg width="16" height={size * 0.85} viewBox="0 0 18 32" style={{ marginBottom: 4 }}>
      <path d="M1 26 Q8 12 16 6" fill="none" stroke="#d9a441" strokeWidth="2.4" strokeLinecap="round" />
      <polygon points="17,5 11,5 15,10" fill="#d9a441" />
    </svg>
    <span style={{ transform: `translateY(${-Math.round(size * 0.34)}px)` }}>
      <TernaryMath value={exp} size={Math.round(size * 0.66)} fill="#d9a441" outerFill="#b57a12" stroke={stroke} />
    </span>
  </span>
);

/**
 * 开根号 (degree √ radicand)：与指数「金色升维弧 ↗」形成完美镜像！
 * 左上小绿星盘沿「翠绿降维向心弧 ↙」探入被开方星盘核心，彻底脱离传统 √ 符号
 */
export const TernaryRoot: React.FC<{
  radicand: number;
  degree?: number;
  size?: number;
  stroke?: string;
}> = ({ radicand, degree = 2, size = 34, stroke = '#2a211d' }) => (
  <span style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 1 }}>
    <span style={{ transform: `translateY(${-Math.round(size * 0.34)}px)` }}>
      <TernaryMath value={degree} size={Math.round(size * 0.62)} fill="#588f52" outerFill="#3b6e36" stroke={stroke} />
    </span>
    <svg width="20" height={size * 0.9} viewBox="0 0 22 34" style={{ marginBottom: 4 }}>
      <path d="M3 6 Q12 10 19 25" fill="none" stroke="#588f52" strokeWidth="2.4" strokeLinecap="round" />
      <polygon points="20,27 14,23 19,20" fill="#588f52" />
      <circle cx="19" cy="27" r="2.2" fill="#f9f3e3" stroke="#588f52" strokeWidth="1.6" />
    </svg>
    <TernaryMath value={radicand} size={size} stroke={stroke} />
  </span>
);

/**
 * 数列求和（三轨归环）：彻底脱离希腊字母 Σ
 * 从下方起点星盘到上方终点星盘，三条星轨弧汇聚入右侧金色圆环节点
 */
export const TernarySum: React.FC<{
  from?: number;
  to: number;
  size?: number;
  stroke?: string;
}> = ({ from = 1, to, size = 32, stroke = '#2a211d' }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <TernaryMath value={to} size={Math.round(size * 0.56)} fill="#d9a441" outerFill="#b57a12" stroke={stroke} />
      <svg width="32" height="28" viewBox="0 0 34 30">
        <path d="M3 4 Q16 4 24 15" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M3 15 H24" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M3 26 Q16 26 24 15" fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="26" cy="15" r="5" fill="#f2cf66" stroke={stroke} strokeWidth="2.1" />
        <circle cx="26" cy="15" r="1.8" fill={stroke} />
      </svg>
      <TernaryMath value={from} size={Math.round(size * 0.52)} fill="#588f52" outerFill="#3b6e36" stroke={stroke} />
    </span>
  </span>
);

/**
 * 对数 (log_base(target))：左下底数盘经由「问阶测距弧（空心观察眼）」指向右侧目标盘
 * 几何语义：测量从底数跃升至目标需要跨越几层维度
 */
export const TernaryLog: React.FC<{
  base: number;
  target: number;
  size?: number;
  stroke?: string;
}> = ({ base, target, size = 34, stroke = '#2a211d' }) => (
  <span style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2 }}>
    <span style={{ transform: 'translateY(4px)' }}>
      <TernaryMath value={base} size={Math.round(size * 0.62)} fill="#4b80a6" outerFill="#2e5b7d" stroke={stroke} />
    </span>
    <svg width="26" height={size * 0.9} viewBox="0 0 28 32">
      <path d="M2 26 Q10 6 26 12" fill="none" stroke="#4b80a6" strokeWidth="2.2" strokeDasharray="3.5 2.5" />
      <circle cx="13" cy="12" r="4.2" fill="#f9f3e3" stroke="#4b80a6" strokeWidth="2" />
      <circle cx="13" cy="12" r="1.4" fill="#4b80a6" />
    </svg>
    <TernaryMath value={target} size={size} stroke={stroke} />
  </span>
);

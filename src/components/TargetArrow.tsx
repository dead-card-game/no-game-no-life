import React from 'react';
import type { CombatPreview } from '../game/types';

interface TargetArrowProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  mode: 'attack' | 'move' | 'event';
  preview?: CombatPreview | null;
}

/**
 * 炉石传说风格动态贝塞尔瞄准箭头 + 实时伤害/克制预览浮标
 */
export const TargetArrow: React.FC<TargetArrowProps> = ({ from, to, mode, preview }) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 14) return null;

  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 - Math.min(85, dist * 0.28);

  const color =
    mode === 'move'
      ? '#74b86a'
      : preview?.elementRelation === 'strong'
        ? '#f2b838'
        : preview?.elementRelation === 'weak'
          ? '#8e8477'
          : '#d95338';

  // 计算箭头末端角度
  const angle = Math.atan2(to.y - midY, to.x - midX);
  const headLen = 18;
  const x1 = to.x - headLen * Math.cos(angle - Math.PI / 6);
  const y1 = to.y - headLen * Math.sin(angle - Math.PI / 6);
  const x2 = to.x - headLen * Math.cos(angle + Math.PI / 6);
  const y2 = to.y - headLen * Math.sin(angle + Math.PI / 6);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 90,
      }}
    >
      <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
        {/* 暗色描边底座 */}
        <path
          d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
          fill="none"
          stroke="#2a211d"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray="12 10"
          opacity="0.7"
        />
        {/* 主彩色箭身 */}
        <path
          d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
          fill="none"
          stroke={color}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray="12 10"
        />
        {/* 起点圆环 */}
        <circle cx={from.x} cy={from.y} r="9" fill={color} stroke="#2a211d" strokeWidth="2.5" />
        {/* 箭头 */}
        <polygon
          points={`${to.x},${to.y} ${x1},${y1} ${x2},${y2}`}
          fill={color}
          stroke="#2a211d"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* 瞄准准星 */}
        <circle
          cx={to.x}
          cy={to.y}
          r="20"
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeDasharray="6 4"
          opacity="0.88"
        />
      </svg>

      {/* 实时伤害/克制预览浮标 */}
      {preview && (
        <div
          style={{
            position: 'fixed',
            left: to.x,
            top: to.y - 46,
            transform: 'translateX(-50%)',
            background:
              preview.elementRelation === 'strong'
                ? 'linear-gradient(180deg, #f5cd64, #d48928)'
                : preview.elementRelation === 'weak'
                  ? '#6b625a'
                  : 'linear-gradient(180deg, #de6647, #b33b22)',
            color: preview.elementRelation === 'strong' ? '#2a211d' : '#fffaf0',
            border: '2.5px solid #2a211d',
            borderRadius: 10,
            padding: '4px 10px',
            fontFamily: 'var(--font-serif)',
            fontWeight: 800,
            fontSize: 13,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
          }}
        >
          {preview.willMillDeck
            ? `⚡ 直接攻击 · 对手弃置 ${preview.finalDamage} 张牌！`
            : preview.elementRelation === 'strong'
              ? `✦ 元素克制 ×2！造成 ${preview.finalDamage} 伤害${preview.isLethal ? ' 💀致命' : ''}`
              : preview.elementRelation === 'weak'
                ? `🛡 被元素克制 · 伤害归 0`
                : `⚔ 预计造成 ${preview.finalDamage} 伤害${preview.isLethal ? ' 💀致命' : ''}`}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import type { CombatPreview } from '../game/types';
import { TernaryDial } from './TernaryDial';
import { KeywordGlyph, UIGlyph } from './Glyphs';

interface TargetArrowProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  mode: 'attack' | 'move' | 'event';
  preview?: CombatPreview | null;
}

/**
 * 炉石传说风格动态贝塞尔瞄准箭头 + 零文字三进制实时伤害浮标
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

  const angle = Math.atan2(to.y - midY, to.x - midX);
  const headLen = 18;
  const x1 = to.x - headLen * Math.cos(angle - Math.PI / 6);
  const y1 = to.y - headLen * Math.sin(angle - Math.PI / 6);
  const x2 = to.x - headLen * Math.cos(angle + Math.PI / 6);
  const y2 = to.y - headLen * Math.sin(angle + Math.PI / 6);

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 90 }}>
      <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
        <path
          d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
          fill="none"
          stroke="#2a211d"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray="12 10"
          opacity="0.7"
        />
        <path
          d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
          fill="none"
          stroke={color}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray="12 10"
        />
        <circle cx={from.x} cy={from.y} r="9" fill={color} stroke="#2a211d" strokeWidth="2.5" />
        <polygon
          points={`${to.x},${to.y} ${x1},${y1} ${x2},${y2}`}
          fill={color}
          stroke="#2a211d"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx={to.x} cy={to.y} r="20" fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="6 4" opacity="0.88" />
      </svg>

      {preview && (
        <div
          style={{
            position: 'fixed',
            left: Math.min(Math.max(70, to.x), window.innerWidth - 70),
            top: Math.max(12, to.y - 68),
            transform: 'translateX(-50%)',
            background:
              preview.elementRelation === 'strong'
                ? 'linear-gradient(180deg, #f5cd64, #d48928)'
                : preview.elementRelation === 'weak'
                  ? '#6b625a'
                  : 'linear-gradient(180deg, #de6647, #b33b22)',
            color: preview.elementRelation === 'strong' ? '#2a211d' : '#fffaf0',
            border: '2.5px solid #2a211d',
            borderRadius: 12,
            padding: '5px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
          }}
        >
          {preview.willMillDeck ? (
            <>
              <UIGlyph id="direct" size={18} />
              <UIGlyph id="deck" size={18} />
              <TernaryDial value={preview.finalDamage} size={24} fill="#fff3cf" stroke="#2a211d" signed="minus" />
            </>
          ) : preview.elementRelation === 'strong' ? (
            <>
              <TernaryDial value={2} size={22} fill="#fff3cf" stroke="#2a211d" signed="times" minRings={1} />
              <UIGlyph id="arrow_r" size={16} />
              <TernaryDial value={preview.finalDamage} size={26} fill="#b83b24" stroke="#2a211d" signed="minus" />
              {preview.isLethal && <UIGlyph id="discard" size={18} />}
            </>
          ) : preview.elementRelation === 'weak' ? (
            <>
              <KeywordGlyph id="护盾" size={18} color="#fffaf0" />
              <TernaryDial value={0} size={22} fill="#fffaf0" stroke="#fffaf0" minRings={1} />
            </>
          ) : (
            <>
              <UIGlyph id="sword" size={18} />
              <TernaryDial value={preview.finalDamage} size={24} fill="#fff3cf" stroke="#2a211d" signed="minus" />
              {preview.isLethal && <UIGlyph id="discard" size={18} />}
            </>
          )}
        </div>
      )}
    </div>
  );
};

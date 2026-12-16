import React, { useRef } from 'react';
import type { CardInstance } from '../game/types';
import { ELEMENT_THEMES } from '../game/elements';
import { getEffectiveBaseAttack } from '../game/engine';
import { EventIllustration } from './EventIllustration';

interface CardViewProps {
  card: CardInstance;
  size?: 'hand' | 'board' | 'mini' | 'preview';
  selected?: boolean;
  canAct?: boolean;
  isTargetable?: boolean;
  dimmed?: boolean;
  animClass?: string;
  onClick?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}

const SIZE_STYLES = {
  hand: { width: 118, height: 162 },
  board: { width: '100%' as const, height: '100%' as const },
  mini: { width: 110, height: 154 },
  preview: { width: 224, height: 320 },
};

/**
 * 严格遵循规则文档 2.2 卡面结构：
 * +--+--+--+--+--+
 * |AT|NA-TP   |LF|
 * +--+--+--+--+--+
 * |IM            |
 * +--------------+
 * |EF            |
 * +--------------+
 * |MG|CS         |
 * +--------------+
 * 并搭载《小丑牌》3D透视倾斜高光 + 松浦圣暖色水粉纸质边框
 */
export const CardView: React.FC<CardViewProps> = ({
  card,
  size = 'hand',
  selected = false,
  canAct = false,
  isTargetable = false,
  dimmed = false,
  animClass = '',
  onClick,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  onContextMenu,
}) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const theme = ELEMENT_THEMES[card.element];
  const dims = SIZE_STYLES[size];
  const isBoard = size === 'board';
  const isPreview = size === 'preview';
  const isMini = size === 'mini';

  const effectiveAtk = card.type === '生物' ? getEffectiveBaseAttack(card) : 0;
  const atkBuffed = effectiveAtk > card.baseAttack;
  const atkDebuffed = effectiveAtk < card.baseAttack;
  const hpDamaged = card.type === '生物' && card.hp < card.maxHp;

  const handleMouseMove = (e: React.MouseEvent) => {
    if (size === 'mini') return;
    const el = bodyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const maxTilt = isPreview ? 10 : 14;
    const ry = (px - 0.5) * maxTilt * 2;
    const rx = (0.5 - py) * maxTilt * 2;
    el.style.setProperty('--rx', `${rx.toFixed(1)}deg`);
    el.style.setProperty('--ry', `${ry.toFixed(1)}deg`);
    el.style.setProperty('--mx', `${(px * 100).toFixed(0)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(0)}%`);
    el.style.setProperty('--sheen-op', '1');
  };

  const handleLeave = () => {
    const el = bodyRef.current;
    if (el) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--sheen-op', '0');
    }
    onMouseLeave?.();
  };

  const statusChips: { label: string; bg: string; fg: string }[] = [];
  if (card.statuses.poison) statusChips.push({ label: `毒${card.statuses.poison}`, bg: '#6d4c7d', fg: '#fff' });
  if (card.statuses.burn) statusChips.push({ label: `燃${card.statuses.burn}`, bg: '#c94c2e', fg: '#fff' });
  if (card.statuses.freeze) statusChips.push({ label: `冻${card.statuses.freeze}`, bg: '#4682a3', fg: '#fff' });
  if (card.statuses.strong) statusChips.push({ label: `壮+${card.statuses.strong}`, bg: '#c98a22', fg: '#fff' });
  if (card.statuses.weak) statusChips.push({ label: `弱-${card.statuses.weak}`, bg: '#6e6560', fg: '#fff' });
  if (card.statuses.stun) statusChips.push({ label: `晕${card.statuses.stun}`, bg: '#8a7335', fg: '#fff' });
  if (card.keywords.includes('嘲讽')) statusChips.push({ label: '嘲讽', bg: '#4e5d6c', fg: '#fff7e6' });
  if (card.keywords.includes('偷袭')) statusChips.push({ label: '偷袭', bg: '#9e7d21', fg: '#fff' });
  if (card.keywords.includes('怒火')) statusChips.push({ label: '怒火', bg: '#a63329', fg: '#fff' });

  const auraClass = isTargetable
    ? 'aura-target'
    : selected
      ? 'aura-gold'
      : canAct
        ? 'aura-ready'
        : '';

  return (
    <div
      className={`card-3d-shell relative inline-block ${animClass}`}
      style={{
        width: dims.width,
        height: dims.height,
        opacity: dimmed ? 0.56 : 1,
        cursor: onClick || onPointerDown ? 'pointer' : 'default',
      }}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onMouseMove={handleMouseMove}
      onMouseEnter={onMouseEnter}
      onMouseLeave={handleLeave}
      onContextMenu={onContextMenu}
    >
      <div
        ref={bodyRef}
        className={`card-3d-body ${auraClass}`}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: isPreview ? 16 : 11,
          background: '#f7f0de',
          border: `${isPreview ? 3.5 : 2.5}px solid ${theme.border}`,
          boxShadow: selected
            ? `0 10px 24px rgba(0,0,0,0.45), 0 0 0 2px #f2cf66`
            : `0 4px 10px rgba(24, 16, 12, 0.42), inset 0 0 0 1.5px rgba(255,250,238,0.8)`,
        }}
      >
        {/* 顶栏：AT | NA-TP | LF */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 3px' : '2px 4px',
            background: theme.bgTint,
            borderBottom: `1.5px solid ${theme.border}`,
            minHeight: isPreview ? 34 : isBoard ? 18 : 22,
            gap: 2,
            flexShrink: 0,
          }}
        >
          {/* AT 攻击力 */}
          {card.type === '生物' ? (
            <div
              title="攻击力 (AT)"
              style={{
                minWidth: isPreview ? 28 : isBoard ? 16 : 18,
                height: isPreview ? 28 : isBoard ? 16 : 18,
                borderRadius: 5,
                background: atkBuffed ? '#c97e24' : atkDebuffed ? '#6e6560' : '#b84a32',
                color: '#fff9ed',
                fontFamily: 'var(--font-serif)',
                fontWeight: 900,
                fontSize: isPreview ? 15 : isBoard ? 10 : 10.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #2a211d',
                flexShrink: 0,
              }}
            >
              {effectiveAtk}
            </div>
          ) : (
            <div
              style={{
                minWidth: isPreview ? 26 : 16,
                height: isPreview ? 24 : 16,
                borderRadius: 5,
                background: theme.badgeBg,
                color: theme.badgeText,
                fontSize: isPreview ? 12 : 8.5,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #2a211d',
                flexShrink: 0,
              }}
            >
              事
            </div>
          )}

          {/* NA-TP 名称与类型 */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              textAlign: 'center',
              lineHeight: 1.05,
              padding: '0 2px',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--font-serif)',
                fontWeight: 700,
                fontSize: isPreview ? 14 : isBoard ? 9.5 : isMini ? 9.5 : 10,
                color: '#2a211d',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {card.name}
            </div>
            {!isBoard && (
              <div
                style={{
                  fontSize: isPreview ? 10 : 7.5,
                  color: '#6b5b4f',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {card.sheetCode}·{card.type}
              </div>
            )}
          </div>

          {/* LF 生命值 */}
          {card.type === '生物' ? (
            <div
              title="生命值 (LF)"
              style={{
                minWidth: isPreview ? 28 : isBoard ? 16 : 18,
                height: isPreview ? 28 : isBoard ? 16 : 18,
                borderRadius: 5,
                background: hpDamaged ? '#9c362c' : '#507a4d',
                color: '#fff9ed',
                fontFamily: 'var(--font-serif)',
                fontWeight: 900,
                fontSize: isPreview ? 15 : isBoard ? 10 : 10.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #2a211d',
                flexShrink: 0,
              }}
            >
              {card.hp}
            </div>
          ) : (
            <div
              style={{
                fontSize: isPreview ? 14 : 10,
                width: isPreview ? 24 : 15,
                textAlign: 'center',
                flexShrink: 0,
              }}
            >
              {theme.symbol}
            </div>
          )}
        </div>

        {/* 中部卡图 IM */}
        <div
          style={{
            position: 'relative',
            flex: isBoard ? '1 1 auto' : isPreview ? '0 0 146px' : isMini ? '0 0 60px' : '0 0 66px',
            minHeight: 0,
            overflow: 'hidden',
            background: '#efe4cc',
            borderBottom: `1.5px solid ${theme.border}`,
          }}
        >
          {card.art ? (
            <img
              src={card.art}
              alt={card.name}
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                filter: card.statuses.freeze ? 'hue-rotate(155deg) saturate(0.75) brightness(1.08)' : undefined,
              }}
            />
          ) : (
            <EventIllustration templateId={card.templateId} element={card.element} />
          )}

          {/* 代表“自己”的皇冠徽章 */}
          {card.isSelf && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                left: 3,
                background: 'linear-gradient(135deg, #f5d36c, #c98e27)',
                color: '#2a211d',
                border: '1.5px solid #2a211d',
                borderRadius: 6,
                padding: isPreview ? '2px 6px' : '1px 4px',
                fontSize: isPreview ? 11 : 8,
                fontWeight: 800,
                boxShadow: '0 2px 4px rgba(0,0,0,0.35)',
              }}
            >
              👑 代表
            </div>
          )}

          {/* 稀有度微标（传说/稀有） */}
          {(card.rarity === '传说' || card.rarity === '稀有') && !card.isSelf && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                background: card.rarity === '传说' ? '#d9a441' : '#58789e',
                color: '#fffaf0',
                border: '1px solid #2a211d',
                borderRadius: 5,
                padding: '0 4px',
                fontSize: isPreview ? 10 : 7.5,
                fontWeight: 700,
              }}
            >
              {card.rarity}
            </div>
          )}

          {/* 场上状态标签贴片 */}
          {statusChips.length > 0 && (
            <div
              style={{
                position: 'absolute',
                bottom: 2,
                left: 2,
                right: 2,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 2,
              }}
            >
              {statusChips.slice(0, isPreview ? 6 : 3).map((st, idx) => (
                <span
                  key={idx}
                  style={{
                    background: st.bg,
                    color: st.fg,
                    fontSize: isPreview ? 10 : 8,
                    fontWeight: 700,
                    padding: isPreview ? '1px 5px' : '0 3px',
                    borderRadius: 4,
                    border: '1px solid rgba(42,33,29,0.75)',
                    lineHeight: 1.3,
                  }}
                >
                  {st.label}
                </span>
              ))}
            </div>
          )}

          {/* 场上已行动覆盖提示 */}
          {isBoard && (card.hasAttacked || card.hasMoved) && card.owner === 'player' && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                background: 'rgba(42, 33, 29, 0.78)',
                color: '#e8dcc4',
                fontSize: 8,
                padding: '1px 4px',
                borderRadius: 4,
              }}
            >
              {card.hasAttacked ? '已攻' : '已移'}
            </div>
          )}
        </div>

        {/* 效果栏 EF（战场小卡仅显示精简提示，手牌和预览完整展示） */}
        {!isBoard && (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              padding: isPreview ? '7px 9px' : '3px 5px',
              background: '#fbf6e9',
              fontSize: isPreview ? 12 : 8.5,
              lineHeight: isPreview ? 1.45 : 1.25,
              color: '#342923',
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: isPreview ? 5 : 3,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {card.effectText || (card.costEffectText ? `【费用】${card.costEffectText}` : '无特殊效果')}
          </div>
        )}

        {/* 底栏：MG | CS + 元素色底纹 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 3px' : '2px 4px',
            background: theme.badgeBg,
            color: theme.badgeText,
            borderTop: `1.5px solid ${theme.border}`,
            gap: 3,
            minHeight: isPreview ? 32 : isBoard ? 17 : 19,
            flexShrink: 0,
          }}
        >
          {/* MG 魔力值 */}
          <div
            title="魔力值 (MG)"
            style={{
              minWidth: isPreview ? 26 : isBoard ? 15 : 17,
              height: isPreview ? 24 : isBoard ? 14 : 15,
              borderRadius: 999,
              background: '#2c3d55',
              color: '#f7e7b4',
              border: '1.5px solid #2a211d',
              fontFamily: 'var(--font-serif)',
              fontWeight: 800,
              fontSize: isPreview ? 13 : isBoard ? 8.5 : 9,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {card.mana}
          </div>

          {/* CS 费用特性 / 元素标记 */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: isPreview ? 11 : 8,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              textAlign: 'right',
            }}
          >
            {card.costEffectText && !isBoard
              ? `${card.costEffectText.split('（')[0]} · ${theme.symbol}${card.element}`
              : `${theme.symbol} ${card.element}`}
          </div>
        </div>
      </div>
    </div>
  );
};

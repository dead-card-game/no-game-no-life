import React, { useRef } from 'react';
import type { CardInstance } from '../game/types';
import { ELEMENT_THEMES } from '../game/elements';
import { getEffectiveBaseAttack } from '../game/engine';
import { EventIllustration } from './EventIllustration';
import { TernaryDial } from './TernaryDial';
import {
  CardCostGlyphs,
  CardEffectSentence,
  CardSigil,
  ElementGlyph,
  KeywordGlyph,
  UIGlyph,
} from './Glyphs';
import type { KeywordGlyphId } from './Glyphs';

interface CardViewProps {
  card: CardInstance;
  size?: 'hand' | 'hand-mobile' | 'board' | 'mini' | 'preview';
  compactBoard?: boolean;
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
  'hand-mobile': { width: 88, height: 122 },
  board: { width: '100%' as const, height: '100%' as const },
  mini: { width: 102, height: 142 },
  preview: { width: 224, height: 320 },
};

/**
 * 零文字象形卡牌（严格保留 AT | NA-TP | LF / IM / EF / MG | CS 结构）
 * 所有数值采用三进制同心圆环+扇形（TernaryDial），所有卡名与关键词采用手绘象形 SVG
 */
export const CardView: React.FC<CardViewProps> = ({
  card,
  size = 'hand',
  compactBoard = false,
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
  const isMobileHand = size === 'hand-mobile';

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

  const statusChips: { id: KeywordGlyphId; val?: number; bg: string }[] = [];
  if (card.statuses.poison) statusChips.push({ id: '中毒', val: card.statuses.poison, bg: '#6d4c7d' });
  if (card.statuses.burn) statusChips.push({ id: '燃烧', val: card.statuses.burn, bg: '#c94c2e' });
  if (card.statuses.freeze) statusChips.push({ id: '冻结', val: card.statuses.freeze, bg: '#4682a3' });
  if (card.statuses.strong) statusChips.push({ id: '强壮', val: card.statuses.strong, bg: '#c98a22' });
  if (card.statuses.weak) statusChips.push({ id: '虚弱', val: card.statuses.weak, bg: '#6e6560' });
  if (card.statuses.stun) statusChips.push({ id: '眩晕', val: card.statuses.stun, bg: '#8a7335' });
  if (card.keywords.includes('嘲讽')) statusChips.push({ id: '嘲讽', bg: '#4e5d6c' });
  if (card.keywords.includes('偷袭')) statusChips.push({ id: '偷袭', bg: '#9e7d21' });
  if (card.keywords.includes('怒火')) statusChips.push({ id: '怒火', bg: '#a63329' });
  if (card.keywords.includes('固定')) statusChips.push({ id: '固定', bg: '#5e554e' });

  const auraClass = isTargetable
    ? 'aura-target'
    : selected
      ? 'aura-gold'
      : canAct
        ? 'aura-ready'
        : '';

  const dialStatSize = isPreview ? 30 : isBoard ? (compactBoard ? 15 : 20) : isMobileHand ? 18 : 22;
  const dialManaSize = isPreview ? 28 : isBoard ? (compactBoard ? 14 : 18) : isMobileHand ? 17 : 20;

  return (
    <div
      className={`card-3d-shell relative inline-block ${onPointerDown ? 'touch-draggable' : ''} ${animClass}`}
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
        {/* 顶栏：AT(三进制攻击盘) | NA-TP(象形名印) | LF(三进制生命盘) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 3px' : '2px 4px',
            background: theme.bgTint,
            borderBottom: `1.5px solid ${theme.border}`,
            minHeight: isPreview ? 36 : isBoard ? (compactBoard ? 17 : 22) : isMobileHand ? 20 : 25,
            gap: 2,
            flexShrink: 0,
          }}
        >
          {/* AT：生物显示三进制红盘，事件显示卷轴象形 */}
          {card.type === '生物' ? (
            <TernaryDial
              value={effectiveAtk}
              size={dialStatSize}
              bgFill={atkBuffed ? '#d98f29' : atkDebuffed ? '#6e6560' : '#b84a32'}
              fill="#fff3cf"
              outerFill="#f5cc6c"
              emptyFill="rgba(42,33,29,0.28)"
              stroke="#2a211d"
              minRings={2}
            />
          ) : (
            <div
              style={{
                width: dialStatSize,
                height: dialStatSize,
                borderRadius: 6,
                background: theme.badgeBg,
                border: '1.5px solid #2a211d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <UIGlyph id="event" size={isPreview ? 18 : 13} color={theme.badgeText} />
            </div>
          )}

          {/* NA-TP：象形卡名印记 */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <CardSigil templateId={card.templateId} size={isPreview ? 24 : isBoard ? (compactBoard ? 11 : 14) : isMobileHand ? 13 : 16} color="#2a211d" />
          </div>

          {/* LF：生物显示三进制绿盘，事件显示元素象形 */}
          {card.type === '生物' ? (
            <TernaryDial
              value={card.hp}
              size={dialStatSize}
              bgFill={hpDamaged ? '#9c362c' : '#4e7a4b'}
              fill="#eef7e1"
              outerFill="#b9e39d"
              emptyFill="rgba(42,33,29,0.28)"
              stroke="#2a211d"
              minRings={2}
            />
          ) : (
            <div
              style={{
                width: dialStatSize,
                height: dialStatSize,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ElementGlyph element={card.element} size={isPreview ? 22 : 16} color="#2a211d" />
            </div>
          )}
        </div>

        {/* 中部卡图 IM */}
        <div
          style={{
            position: 'relative',
            flex: isBoard ? '1 1 auto' : isPreview ? '0 0 156px' : isMobileHand ? '0 0 54px' : isMini ? '0 0 62px' : '0 0 74px',
            minHeight: 0,
            overflow: 'hidden',
            background: '#efe4cc',
            borderBottom: `1.5px solid ${theme.border}`,
          }}
        >
          {card.art ? (
            <img
              src={card.art}
              alt=""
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

          {/* 代表“自己”的太阳王冠印记 */}
          {card.isSelf && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                left: 3,
                background: 'linear-gradient(135deg, #f5d36c, #c98e27)',
                border: '1.5px solid #2a211d',
                borderRadius: 6,
                padding: isPreview ? 3 : 2,
                boxShadow: '0 2px 4px rgba(0,0,0,0.35)',
              }}
            >
              <KeywordGlyph id="代表" size={isPreview ? 18 : 12} color="#2a211d" />
            </div>
          )}

          {/* 稀有度星标（纯几何点，无文字） */}
          {(card.rarity === '传说' || card.rarity === '稀有') && !card.isSelf && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                background: card.rarity === '传说' ? '#d9a441' : '#58789e',
                border: '1.2px solid #2a211d',
                borderRadius: 999,
                padding: '2px 4px',
                display: 'flex',
                gap: 2,
              }}
            >
              {Array.from({ length: card.rarity === '传说' ? 3 : 2 }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: isPreview ? 5 : 3.5,
                    height: isPreview ? 5 : 3.5,
                    borderRadius: '50%',
                    background: '#fffaf0',
                    display: 'block',
                  }}
                />
              ))}
            </div>
          )}

          {/* 状态单符号贴片（符号 + 三进制层数） */}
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
                    padding: isPreview ? '2px 4px' : '1px 2px',
                    borderRadius: 5,
                    border: '1px solid #2a211d',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <KeywordGlyph id={st.id} size={isPreview ? 14 : 10} color="#fffaf0" />
                  {st.val !== undefined && (
                    <TernaryDial
                      value={st.val}
                      size={isPreview ? 15 : 11}
                      fill="#ffe89e"
                      stroke="#fffaf0"
                      emptyFill="rgba(255,255,255,0.18)"
                      minRings={1}
                    />
                  )}
                </span>
              ))}
            </div>
          )}

          {/* 已行动印章（纯沙漏符号） */}
          {isBoard && (card.hasAttacked || card.hasMoved) && card.owner === 'player' && (
            <div
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                background: 'rgba(42, 33, 29, 0.82)',
                borderRadius: 5,
                padding: 2,
              }}
            >
              <UIGlyph id="end_turn" size={11} color="#e8dcc4" />
            </div>
          )}
        </div>

        {/* 效果栏 EF：纯象形符号句 */}
        {!isBoard && (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              padding: isPreview ? '8px 10px' : '3px 4px',
              background: '#fbf6e9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <CardEffectSentence templateId={card.templateId} size={isPreview ? 22 : isMobileHand ? 11 : isMini ? 13 : 14} />
          </div>
        )}

        {/* 底栏：MG(三进制魔力盘) | CS(费用象形 + 元素象形) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 2px' : '2px 4px',
            background: theme.badgeBg,
            color: theme.badgeText,
            borderTop: `1.5px solid ${theme.border}`,
            gap: 2,
            minHeight: isPreview ? 34 : isBoard ? (compactBoard ? 16 : 20) : isMobileHand ? 19 : 23,
            flexShrink: 0,
          }}
        >
          <TernaryDial
            value={card.mana}
            size={dialManaSize}
            bgFill="#2c3d55"
            fill="#f7d674"
            outerFill="#ffeaa3"
            emptyFill="rgba(255,255,255,0.16)"
            stroke="#1f1916"
            minRings={card.mana >= 9 ? 3 : 2}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {!isBoard && <CardCostGlyphs keywords={card.keywords} size={isPreview ? 18 : 13} />}
            <ElementGlyph element={card.element} size={isPreview ? 20 : isBoard ? 13 : 15} color={theme.badgeText} />
          </div>
        </div>
      </div>
    </div>
  );
};

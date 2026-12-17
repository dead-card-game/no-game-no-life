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
          borderRadius: isPreview ? 16 : 10,
          background: '#f6efdd',
          border: `${isPreview ? 3 : 2}px solid ${theme.border}`,
          boxShadow: selected
            ? `0 8px 20px rgba(0,0,0,0.42), 0 0 0 2px #f2cf66`
            : `0 4px 10px rgba(24, 16, 12, 0.36)`,
        }}
      >
        {/* 顶栏：AT(浅珊瑚攻盘) | NA(象形名印) | LF(浅苔绿防/血盘) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 3px' : '2px 4px',
            background: theme.bgTint,
            minHeight: isPreview ? 36 : isBoard ? (compactBoard ? 18 : 22) : isMobileHand ? 20 : 25,
            gap: 2,
            flexShrink: 0,
          }}
        >
          {/* 左上 AT：浅珊瑚底盘 + 饱满朱红扇形 */}
          {card.type === '生物' ? (
            <TernaryDial
              value={effectiveAtk}
              size={dialStatSize}
              bgFill={atkBuffed ? '#FCE9C2' : atkDebuffed ? '#E6E0D8' : '#FADCD2'}
              fill={atkBuffed ? '#D48A1E' : atkDebuffed ? '#7D746D' : '#D45B3E'}
              outerFill={atkBuffed ? '#B56B0B' : atkDebuffed ? '#59514B' : '#B33C20'}
              emptyFill="rgba(42,33,29,0.08)"
              stroke="#3a2d27"
            />
          ) : (
            <div style={{ width: dialStatSize, flexShrink: 0 }} />
          )}

          {/* 顶部居中 NA：象形卡名印记 */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <CardSigil templateId={card.templateId} size={isPreview ? 24 : isBoard ? (compactBoard ? 11 : 14) : isMobileHand ? 13 : 16} color="#2a211d" />
          </div>

          {/* 右上 LF：浅苔绿底盘 + 饱满叶绿扇形 */}
          {card.type === '生物' ? (
            <TernaryDial
              value={card.hp}
              size={dialStatSize}
              bgFill={hpDamaged ? '#F8D5CC' : '#DCECD6'}
              fill={hpDamaged ? '#C94C35' : '#588F52'}
              outerFill={hpDamaged ? '#A3331F' : '#3B6E36'}
              emptyFill="rgba(42,33,29,0.08)"
              stroke="#3a2d27"
            />
          ) : (
            <div style={{ width: dialStatSize, flexShrink: 0 }} />
          )}
        </div>

        {/* 中部卡图 IM */}
        <div
          style={{
            position: 'relative',
            flex: isBoard ? '1 1 auto' : isPreview ? '0 0 156px' : isMobileHand ? '0 0 54px' : isMini ? '0 0 62px' : '0 0 74px',
            minHeight: 0,
            overflow: 'hidden',
            background: theme.bgTint,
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

        {/* 底栏：左下费用(浅天蓝盘) | 居中卡牌类型(生物/事件+费用词条) | 右下产费(浅暖金盘) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isPreview ? '5px 8px' : isBoard ? '1px 3px' : '2px 4px',
            background: theme.badgeBg,
            color: theme.badgeText,
            gap: 2,
            minHeight: isPreview ? 34 : isBoard ? (compactBoard ? 17 : 20) : isMobileHand ? 19 : 23,
            flexShrink: 0,
          }}
        >
          {/* 左下：使用费用（浅天蓝底盘） */}
          <TernaryDial
            value={card.mana}
            size={dialManaSize}
            bgFill="#DAE8F2"
            fill="#4B80A6"
            outerFill="#2E5B7D"
            emptyFill="rgba(42,33,29,0.08)"
            stroke="#3a2d27"
          />

          {/* 底部居中：卡牌类型象形（生物/事件）+ 费用特性单符号（属性已由卡牌色块颜色表达） */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, flex: 1, minWidth: 0 }}>
            <UIGlyph
              id={card.type === '生物' ? 'creature' : 'event'}
              size={isPreview ? 18 : isBoard ? (compactBoard ? 11 : 13) : isMobileHand ? 12 : 14}
              color={theme.badgeText}
            />
            {!isBoard && <CardCostGlyphs keywords={card.keywords} size={isPreview ? 17 : isMobileHand ? 11 : 13} />}
          </div>

          {/* 右下：作为费用时的产费值（浅暖金底盘；主役不可作费用则显示主役禁印） */}
          {card.keywords.includes('主役') ? (
            <div
              style={{
                width: dialManaSize,
                height: dialManaSize,
                borderRadius: '50%',
                background: '#E8E1D5',
                border: '1.5px solid #3a2d27',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <KeywordGlyph id="主役" size={Math.round(dialManaSize * 0.72)} color="#594b42" />
            </div>
          ) : (
            <TernaryDial
              value={card.mana}
              size={dialManaSize}
              bgFill="#FBF0CD"
              fill="#D99B26"
              outerFill="#B57A12"
              emptyFill="rgba(42,33,29,0.08)"
              stroke="#3a2d27"
            />
          )}
        </div>
      </div>
    </div>
  );
};

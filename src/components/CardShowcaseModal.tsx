import React, { useEffect, useMemo, useState } from 'react';
import { ALL_TEMPLATES, ENEMY_CARDS, createShowcaseCard } from '../game/cards';
import type { CardInstance, ElementType } from '../game/types';
import { CardView } from './CardView';
import { ElementGlyph, UIGlyph } from './Glyphs';

interface CardShowcaseModalProps {
  onClose: () => void;
}

const ELEMENTS: ElementType[] = ['光', '火', '水', '草', '土', '电', '暗', '冰', '风', '无'];

export const CardShowcaseModal: React.FC<CardShowcaseModalProps> = ({ onClose }) => {
  const allCards = useMemo<CardInstance[]>(
    () =>
      Object.keys(ALL_TEMPLATES).map((id) =>
        createShowcaseCard(id, id in ENEMY_CARDS ? 'enemy' : 'player'),
      ),
    [],
  );

  const [kindFilter, setKindFilter] = useState<'all' | '生物' | '事件'>('all');
  const [elemFilter, setElemFilter] = useState<ElementType | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(() => allCards[0]?.templateId ?? 'p_bio1');
  const [compactCards, setCompactCards] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 560 : false,
  );

  useEffect(() => {
    const onResize = () => setCompactCards(window.innerWidth <= 560);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const filtered = useMemo(
    () =>
      allCards.filter(
        (c) =>
          (kindFilter === 'all' || c.type === kindFilter) &&
          (elemFilter === 'all' || c.element === elemFilter),
      ),
    [allCards, kindFilter, elemFilter],
  );

  const activeCard = useMemo(
    () =>
      filtered.find((c) => c.templateId === selectedId) ??
      allCards.find((c) => c.templateId === selectedId) ??
      filtered[0] ??
      allCards[0],
    [allCards, filtered, selectedId],
  );

  return (
    <div
      id="card-showcase"
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="卡面展示"
    >
      <div
        className="parchment-panel showcase-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="showcase-toolbar">
          <div className="showcase-filters">
            <button
              type="button"
              className={`btn-storybook showcase-pill ${kindFilter === 'all' ? 'btn-terracotta' : ''}`}
              aria-label="全部卡牌"
              onClick={() => setKindFilter('all')}
            >
              <UIGlyph id="hand" size={18} color={kindFilter === 'all' ? '#fffaf0' : '#2a211d'} />
            </button>
            <button
              type="button"
              className={`btn-storybook showcase-pill ${kindFilter === '生物' ? 'btn-terracotta' : ''}`}
              aria-label="生物卡"
              onClick={() => setKindFilter('生物')}
            >
              <UIGlyph id="creature" size={18} color={kindFilter === '生物' ? '#fffaf0' : '#2a211d'} />
            </button>
            <button
              type="button"
              className={`btn-storybook showcase-pill ${kindFilter === '事件' ? 'btn-terracotta' : ''}`}
              aria-label="事件卡"
              onClick={() => setKindFilter('事件')}
            >
              <UIGlyph id="event" size={18} color={kindFilter === '事件' ? '#fffaf0' : '#2a211d'} />
            </button>

            <span className="showcase-divider" />

            {ELEMENTS.map((el) => {
              const active = elemFilter === el;
              return (
                <button
                  key={el}
                  type="button"
                  className={`btn-storybook showcase-pill ${active ? 'btn-terracotta' : ''}`}
                  aria-label={el}
                  onClick={() => setElemFilter(active ? 'all' : el)}
                >
                  <ElementGlyph element={el} size={17} color={active ? '#fffaf0' : '#2a211d'} />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            id="close-cards"
            className="btn-storybook showcase-close"
            aria-label="关闭"
            onClick={onClose}
          >
            <UIGlyph id="cancel" size={18} />
          </button>
        </div>

        <div className="showcase-content">
          {activeCard && (
            <div className="showcase-preview">
              <CardView card={activeCard} size="preview" />
            </div>
          )}

          <div className="showcase-grid">
            {filtered.map((card) => (
              <div key={card.templateId} className="showcase-cell">
                <CardView
                  card={card}
                  size={compactCards ? 'hand-mobile' : 'hand'}
                  selected={activeCard?.templateId === card.templateId}
                  onClick={() => setSelectedId(card.templateId)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

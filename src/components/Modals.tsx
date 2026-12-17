import React, { useState } from 'react';
import type { CardInstance, ElementType, GameState } from '../game/types';
import { ALL_ELEMENTS, ELEMENT_COUNTERS, ELEMENT_THEMES } from '../game/elements';
import { getAllBoardCards, getPaymentCandidates } from '../game/engine';
import { CardView } from './CardView';
import { TernaryDial } from './TernaryDial';
import { CardSigil, ElementGlyph, KeywordGlyph, UIGlyph } from './Glyphs';
import type { KeywordGlyphId, UIGlyphId } from './Glyphs';
import { sfx } from '../audio/sfx';

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(22, 16, 12, 0.72)',
  backdropFilter: 'blur(3px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 100,
  padding: 12,
};

/* ======================== 1. 开局固定顶部6张牌弹窗（零文字） ======================== */
export const PrepModal: React.FC<{
  deck: CardInstance[];
  onConfirm: (fixedUids: string[]) => void;
}> = ({ deck, onConfirm }) => {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (uid: string) => {
    sfx.playClick();
    setSelected((prev) =>
      prev.includes(uid)
        ? prev.filter((x) => x !== uid)
        : prev.length < 6
          ? [...prev, uid]
          : prev
    );
  };

  return (
    <div style={overlayStyle}>
      <div
        className="parchment-panel"
        style={{
          width: 'min(920px, 95vw)',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 18,
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <UIGlyph id="deck" size={26} color="#2a211d" />
            <UIGlyph id="arrow_r" size={20} color="#594b42" />
            <UIGlyph id="hand" size={26} color="#2a211d" />
            <TernaryDial value={6} size={28} fill="#d9a441" stroke="#2a211d" minRings={2} />
          </div>
          <div
            style={{
              background: '#2a211d',
              padding: '5px 14px',
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <TernaryDial value={selected.length} size={26} fill="#f5d98e" stroke="#f5d98e" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
            <svg width="10" height="20" viewBox="0 0 10 20">
              <line x1="8" y1="2" x2="2" y2="18" stroke="#f5d98e" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <TernaryDial value={6} size={26} fill="#9de394" stroke="#f5d98e" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignContent: 'flex-start',
            rowGap: 14,
            columnGap: 12,
            padding: '10px 6px',
            justifyContent: 'center',
          }}
        >
          {deck.map((card) => {
            const isSel = selected.includes(card.uid);
            return (
              <div key={card.uid} style={{ position: 'relative' }}>
                <CardView card={card} size="mini" selected={isSel} onClick={() => toggle(card.uid)} />
                {isSel && (
                  <div
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      background: '#d9a441',
                      border: '2px solid #2a211d',
                      borderRadius: '50%',
                      padding: 2,
                    }}
                  >
                    <TernaryDial
                      value={selected.indexOf(card.uid) + 1}
                      size={20}
                      fill="#2a211d"
                      stroke="#2a211d"
                      minRings={2}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button
            className="btn-storybook"
            style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => {
              sfx.playDice();
              onConfirm([]);
            }}
          >
            <UIGlyph id="dice" size={22} />
            <UIGlyph id="play" size={18} />
          </button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '9px 22px', display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => {
              sfx.playDice();
              onConfirm(selected);
            }}
          >
            <UIGlyph id="check" size={22} color="#fffaf0" />
            <TernaryDial value={selected.length} size={22} fill="#fffaf0" stroke="#fffaf0" emptyFill="rgba(255,255,255,0.2)" minRings={2} />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 2. 魔力费用支付抽屉（零文字） ======================== */
export const PaymentModal: React.FC<{
  state: GameState;
  cardToPlay: CardInstance;
  onConfirm: (paymentUids: string[]) => void;
  onCancel: () => void;
}> = ({ state, cardToPlay, onConfirm, onCancel }) => {
  const candidates = getPaymentCandidates(state, 'player', cardToPlay);
  const [selected, setSelected] = useState<string[]>([]);

  const selectedItems = candidates.filter((c) => selected.includes(c.card.uid));
  const paidMana = selectedItems.reduce((s, x) => s + x.manaValue, 0);
  const enough = paidMana >= cardToPlay.mana;
  const hasSelfSelected = selectedItems.some((x) => x.card.isSelf);

  const toggle = (uid: string) => {
    sfx.playClick();
    setSelected((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  return (
    <div style={overlayStyle}>
      <div
        className="parchment-panel"
        style={{
          width: 'min(780px, 94vw)',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 18,
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <UIGlyph id="mana" size={24} color="#2c3d55" />
            <CardSigil templateId={cardToPlay.templateId} size={22} />
            {cardToPlay.keywords.some((k) => k.startsWith('元素共鸣')) && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f5dfcc', padding: '3px 8px', borderRadius: 999, border: '1.5px solid #2a211d' }}>
                <KeywordGlyph id="元素共鸣" size={18} />
                <ElementGlyph element={cardToPlay.element} size={16} />
              </span>
            )}
          </div>
          <div
            style={{
              background: enough ? '#4d7a47' : '#2c3d55',
              padding: '5px 14px',
              borderRadius: 999,
              border: '2px solid #2a211d',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <TernaryDial value={paidMana} size={26} fill="#f7d674" stroke="#fff8e7" emptyFill="rgba(255,255,255,0.18)" minRings={cardToPlay.mana >= 9 ? 3 : 2} />
            <svg width="10" height="20" viewBox="0 0 10 20">
              <line x1="8" y1="2" x2="2" y2="18" stroke="#fff8e7" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <TernaryDial value={cardToPlay.mana} size={26} fill="#a8e69d" stroke="#fff8e7" emptyFill="rgba(255,255,255,0.18)" minRings={cardToPlay.mana >= 9 ? 3 : 2} />
          </div>
        </div>

        {hasSelfSelected && (
          <div
            style={{
              background: '#f5d4cc',
              border: '2px solid #b83b24',
              borderRadius: 8,
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <UIGlyph id="warning" size={22} color="#b83b24" />
            <KeywordGlyph id="代表" size={22} color="#b83b24" />
            <UIGlyph id="arrow_r" size={18} color="#b83b24" />
            <UIGlyph id="discard" size={22} color="#b83b24" />
            <UIGlyph id="arrow_r" size={18} color="#b83b24" />
            <UIGlyph id="leaf_fall" size={22} color="#b83b24" />
          </div>
        )}

        <div
          style={{
            flex: 1,
            minHeight: 196,
            display: 'flex',
            flexWrap: 'wrap',
            alignContent: 'flex-start',
            rowGap: 14,
            columnGap: 12,
            overflowY: 'auto',
            padding: '8px 4px 12px',
            justifyContent: 'center',
          }}
        >
          {candidates.map((item) => {
            const isSel = selected.includes(item.card.uid);
            return (
              <div key={item.card.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                <CardView card={item.card} size="mini" selected={isSel} onClick={() => toggle(item.card.uid)} />
                <div
                  style={{
                    background: isSel ? '#d9a441' : '#e4d6ba',
                    padding: '2px 8px',
                    borderRadius: 999,
                    border: '1.5px solid #2a211d',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <TernaryDial value={item.manaValue} size={18} fill="#2c3d55" stroke="#2a211d" signed="plus" minRings={2} />
                  {item.bonusFromResonance > 0 && <KeywordGlyph id="元素共鸣" size={14} />}
                  {item.zone === 'board' && <KeywordGlyph id="献祭" size={14} />}
                  {item.zone === 'discard' && <UIGlyph id="discard" size={14} />}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '8px 18px' }} onClick={onCancel}>
            <UIGlyph id="cancel" size={20} />
          </button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '8px 22px' }}
            disabled={!enough}
            onClick={() => onConfirm(selected)}
          >
            <UIGlyph id="check" size={22} color="#fffaf0" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 3. LIFO 响应窗口（事件3·零文字） ======================== */
export const ReactionModal: React.FC<{
  state: GameState;
  onPass: () => void;
  onCounter: (evtUid: string, payUids: string[], newTargetUid: string) => void;
}> = ({ state, onPass, onCounter }) => {
  const rw = state.reactionWindow;
  if (!rw) return null;
  const evt3 = state.player.hand.find((c) => c.templateId === 'p_evt3');
  const myCreatures = getAllBoardCards(state.player);
  const candidates = evt3 ? getPaymentCandidates(state, 'player', evt3) : [];

  const [newTargetUid, setNewTargetUid] = useState<string>(myCreatures[0]?.uid ?? '');
  const [payUids, setPayUids] = useState<string[]>([]);

  const paidMana = candidates
    .filter((c) => payUids.includes(c.card.uid))
    .reduce((s, c) => s + c.manaValue, 0);

  return (
    <div style={overlayStyle}>
      <div
        className="parchment-panel"
        style={{
          width: 'min(760px, 94vw)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          borderColor: '#4a7b9d',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeywordGlyph id="响应" size={26} color="#1f4966" />
            <UIGlyph id="stack" size={24} color="#1f4966" />
            <UIGlyph id="arrow_r" size={18} />
            <UIGlyph id="target" size={22} />
            <KeywordGlyph id="强壮" size={22} color="#c98a22" />
            <TernaryDial value={1} size={22} fill="#c98a22" minRings={1} />
          </div>
          <TernaryDial value={paidMana} size={26} fill={paidMana >= 1 ? '#4d7a47' : '#2c3d55'} minRings={1} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {myCreatures.map((c) => (
            <CardView
              key={c.uid}
              card={c}
              size="mini"
              selected={newTargetUid === c.uid}
              onClick={() => {
                sfx.playClick();
                setNewTargetUid(c.uid);
              }}
            />
          ))}
        </div>

        {evt3 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {candidates.map((item) => {
              const isSel = payUids.includes(item.card.uid);
              return (
                <button
                  key={item.card.uid}
                  className="btn-storybook"
                  style={{
                    padding: '6px 10px',
                    background: isSel ? '#d9a441' : undefined,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={() => {
                    sfx.playClick();
                    setPayUids((prev) =>
                      prev.includes(item.card.uid)
                        ? prev.filter((x) => x !== item.card.uid)
                        : [...prev, item.card.uid]
                    );
                  }}
                >
                  <CardSigil templateId={item.card.templateId} size={16} />
                  <TernaryDial value={item.manaValue} size={18} fill="#2c3d55" signed="plus" minRings={2} />
                </button>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button className="btn-storybook" style={{ padding: '8px 18px' }} onClick={onPass}>
            <UIGlyph id="cancel" size={20} />
          </button>
          {evt3 && (
            <button
              className="btn-storybook btn-sage"
              style={{ padding: '8px 22px', display: 'flex', alignItems: 'center', gap: 6 }}
              disabled={!newTargetUid || paidMana < 1}
              onClick={() => onCounter(evt3.uid, payUids, newTargetUid)}
            >
              <KeywordGlyph id="响应" size={20} color="#fffaf0" />
              <UIGlyph id="check" size={20} color="#fffaf0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== 4. 事件4：清泉窥命（零文字） ======================== */
export const ScryModal: React.FC<{
  playerTop: CardInstance[];
  enemyTop: CardInstance[];
  onConfirm: (playerOrder: string[], enemyOrder: string[]) => void;
  onCancel: () => void;
}> = ({ playerTop, enemyTop, onConfirm, onCancel }) => {
  const [pList, setPList] = useState<CardInstance[]>(playerTop);
  const [eList, setEList] = useState<CardInstance[]>(enemyTop);

  const move = (list: CardInstance[], setList: React.Dispatch<React.SetStateAction<CardInstance[]>>, idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    sfx.playClick();
    const copy = [...list];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setList(copy);
  };

  const renderRow = (list: CardInstance[], setList: React.Dispatch<React.SetStateAction<CardInstance[]>>, icon: UIGlyphId) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <UIGlyph id={icon} size={26} />
      {list.map((c, i) => (
        <div key={c.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
          <CardView card={c} size="mini" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <button className="btn-storybook" style={{ padding: '3px 7px' }} disabled={i === 0} onClick={() => move(list, setList, i, -1)}>
              <svg width="10" height="10" viewBox="0 0 12 12"><polygon points="9,1 2,6 9,11" fill="#2a211d" /></svg>
            </button>
            <TernaryDial value={i + 1} size={18} fill="#d9a441" minRings={1} />
            <button className="btn-storybook" style={{ padding: '3px 7px' }} disabled={i === list.length - 1} onClick={() => move(list, setList, i, 1)}>
              <svg width="10" height="10" viewBox="0 0 12 12"><polygon points="3,1 10,6 3,11" fill="#2a211d" /></svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div style={overlayStyle}>
      <div className="parchment-panel" style={{ width: 'min(760px, 94vw)', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UIGlyph id="eye" size={24} />
          <UIGlyph id="deck" size={24} />
          <TernaryDial value={3} size={24} fill="#4a7b9d" minRings={2} />
          <UIGlyph id="swap" size={22} />
        </div>
        {renderRow(pList, setPList, 'turn_sun')}
        {renderRow(eList, setEList, 'turn_moon')}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '7px 16px' }} onClick={onCancel}><UIGlyph id="cancel" size={20} /></button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '7px 20px' }}
            onClick={() => onConfirm(pList.map((c) => c.uid), eList.map((c) => c.uid))}
          >
            <UIGlyph id="check" size={20} color="#fffaf0" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 5. 事件8：行囊置换（零文字） ======================== */
export const SwapReserveModal: React.FC<{
  hand: CardInstance[];
  reserve: CardInstance[];
  excludeUid: string;
  onConfirm: (handUids: string[], reserveUids: string[]) => void;
  onCancel: () => void;
}> = ({ hand, reserve, excludeUid, onConfirm, onCancel }) => {
  const [selH, setSelH] = useState<string[]>([]);
  const [selR, setSelR] = useState<string[]>([]);
  const validHand = hand.filter((c) => c.uid !== excludeUid);
  const canConfirm = selH.length > 0 && selH.length === selR.length;

  return (
    <div style={overlayStyle}>
      <div className="parchment-panel" style={{ width: 'min(820px, 94vw)', maxHeight: '86vh', overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <UIGlyph id="hand" size={24} />
          <TernaryDial value={selH.length} size={24} fill="#d9a441" minRings={2} />
          <UIGlyph id="swap" size={24} />
          <UIGlyph id="reserve" size={24} />
          <TernaryDial value={selR.length} size={24} fill="#5e8a58" minRings={2} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <UIGlyph id="hand" size={22} />
          {validHand.map((c) => (
            <CardView
              key={c.uid}
              card={c}
              size="mini"
              selected={selH.includes(c.uid)}
              onClick={() => {
                sfx.playClick();
                setSelH((p) => (p.includes(c.uid) ? p.filter((x) => x !== c.uid) : [...p, c.uid]));
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <UIGlyph id="reserve" size={22} />
          {reserve.map((c) => (
            <CardView
              key={c.uid}
              card={c}
              size="mini"
              selected={selR.includes(c.uid)}
              onClick={() => {
                sfx.playClick();
                setSelR((p) => (p.includes(c.uid) ? p.filter((x) => x !== c.uid) : [...p, c.uid]));
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '7px 16px' }} onClick={onCancel}><UIGlyph id="cancel" size={20} /></button>
          <button className="btn-storybook btn-sage" style={{ padding: '7px 20px' }} disabled={!canConfirm} onClick={() => onConfirm(selH, selR)}>
            <UIGlyph id="check" size={20} color="#fffaf0" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 6. 事件9：五色回响（零文字） ======================== */
export const ElementPickModal: React.FC<{
  discard: CardInstance[];
  onConfirm: (el: ElementType) => void;
  onCancel: () => void;
}> = ({ discard, onConfirm, onCancel }) => {
  const counts = new Map<ElementType, number>();
  discard.forEach((c) => counts.set(c.element, (counts.get(c.element) ?? 0) + 1));

  return (
    <div style={overlayStyle}>
      <div className="parchment-panel" style={{ width: 'min(520px, 92vw)', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UIGlyph id="discard" size={24} />
          <UIGlyph id="arrow_r" size={20} />
          <UIGlyph id="mana" size={24} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {Array.from(counts.entries()).map(([el, cnt]) => {
            const theme = ELEMENT_THEMES[el];
            return (
              <button
                key={el}
                className="btn-storybook"
                style={{
                  padding: '8px 14px',
                  background: theme.badgeBg,
                  borderColor: theme.border,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
                onClick={() => onConfirm(el)}
              >
                <ElementGlyph element={el} size={22} color={theme.badgeText} />
                <TernaryDial value={cnt} size={20} fill={theme.border} minRings={2} />
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-storybook" style={{ padding: '6px 14px' }} onClick={onCancel}><UIGlyph id="cancel" size={18} /></button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 7. 零文字罗塞塔图鉴（克制表 + 三进制圆环对照 + 象形词典） ======================== */
const KEYWORD_FORMULAS: { id: KeywordGlyphId; diagram: React.ReactNode }[] = [
  { id: '嘲讽', diagram: <><KeywordGlyph id="前线" size={18} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="target" size={18} /></> },
  { id: '偷袭', diagram: <><UIGlyph id="board" size={18} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="sword" size={18} /></> },
  { id: '献祭', diagram: <><UIGlyph id="board" size={16} /><UIGlyph id="discard" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="mana" size={16} /><UIGlyph id="exile" size={16} /></> },
  { id: '满溢', diagram: <><UIGlyph id="mana" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="deck" size={16} /><TernaryDial value={1} size={18} fill="#d9a441" signed="plus" minRings={1} /></> },
  { id: '凋零', diagram: <><UIGlyph id="mana" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="deck" size={16} /><TernaryDial value={1} size={18} fill="#705782" signed="minus" minRings={1} /></> },
  { id: '主役', diagram: <><UIGlyph id="cancel" size={16} color="#b83b24" /><UIGlyph id="mana" size={16} /></> },
  { id: '备品', diagram: <><UIGlyph id="cancel" size={16} color="#b83b24" /><UIGlyph id="summon" size={16} /></> },
  { id: '元素共鸣', diagram: <><ElementGlyph element="火" size={16} /><ElementGlyph element="火" size={16} /><UIGlyph id="arrow_r" size={14} /><TernaryDial value={1} size={18} fill="#d96b43" signed="plus" minRings={1} /></> },
  { id: '引唤', diagram: <><UIGlyph id="summon" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="deck" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="hand" size={16} /></> },
  { id: '中毒', diagram: <><UIGlyph id="sword" size={16} /><UIGlyph id="move" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="heart" size={16} color="#c94c2e" /><TernaryDial value={1} size={16} fill="#7c4f94" signed="minus" minRings={1} /></> },
  { id: '燃烧', diagram: <><UIGlyph id="end_turn" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="heart" size={16} color="#c94c2e" /><TernaryDial value={1} size={16} fill="#c94c2e" signed="minus" minRings={1} /></> },
  { id: '冻结', diagram: <><UIGlyph id="cancel" size={16} color="#4682a3" /><UIGlyph id="sword" size={16} /><UIGlyph id="move" size={16} /></> },
  { id: '强壮', diagram: <><UIGlyph id="sword" size={16} /><TernaryDial value={1} size={18} fill="#c98a22" signed="plus" minRings={1} /></> },
  { id: '虚弱', diagram: <><UIGlyph id="sword" size={16} /><TernaryDial value={1} size={18} fill="#6e6560" signed="minus" minRings={1} /></> },
  { id: '代表', diagram: <><UIGlyph id="discard" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="leaf_fall" size={16} color="#b83b24" /></> },
  { id: '响应', diagram: <><UIGlyph id="stack" size={16} /><UIGlyph id="arrow_r" size={14} /><UIGlyph id="sword" size={16} /></> },
];

export const RulesCompendiumModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<'elements' | 'ternary' | 'keywords'>('elements');

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div
        className="parchment-panel"
        style={{
          width: 'min(860px, 95vw)',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 18,
          gap: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`btn-storybook ${tab === 'elements' ? 'btn-terracotta' : ''}`}
              style={{ padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setTab('elements')}
            >
              <ElementGlyph element="火" size={18} color={tab === 'elements' ? '#fffaf0' : '#2a211d'} />
              <UIGlyph id="sword" size={16} />
            </button>
            <button
              className={`btn-storybook ${tab === 'ternary' ? 'btn-terracotta' : ''}`}
              style={{ padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setTab('ternary')}
            >
              <TernaryDial
                value={5}
                size={22}
                fill={tab === 'ternary' ? '#ffe89e' : '#d9a441'}
                stroke={tab === 'ternary' ? '#fffaf0' : '#2a211d'}
                minRings={2}
              />
            </button>
            <button
              className={`btn-storybook ${tab === 'keywords' ? 'btn-terracotta' : ''}`}
              style={{ padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setTab('keywords')}
            >
              <KeywordGlyph id="嘲讽" size={18} color={tab === 'keywords' ? '#fffaf0' : '#2a211d'} />
              <UIGlyph id="codex" size={16} />
            </button>
          </div>
          <button className="btn-storybook" style={{ padding: '6px 12px' }} onClick={onClose}>
            <UIGlyph id="cancel" size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {/* 10×10 纯象形元素克制矩阵 */}
          {tab === 'elements' && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ border: '1.5px solid #2a211d', padding: 6, background: '#dfd2b8' }}>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <UIGlyph id="sword" size={18} />
                    </div>
                  </th>
                  {ALL_ELEMENTS.map((el) => (
                    <th key={el} style={{ border: '1.5px solid #2a211d', padding: 6, background: ELEMENT_THEMES[el].badgeBg }}>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <ElementGlyph element={el} size={20} color={ELEMENT_THEMES[el].badgeText} />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ALL_ELEMENTS.map((atk) => (
                  <tr key={atk}>
                    <td style={{ border: '1.5px solid #2a211d', padding: 6, background: ELEMENT_THEMES[atk].badgeBg }}>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <ElementGlyph element={atk} size={20} color={ELEMENT_THEMES[atk].badgeText} />
                      </div>
                    </td>
                    {ALL_ELEMENTS.map((def) => {
                      const strong = ELEMENT_COUNTERS[atk].includes(def);
                      const weak = ELEMENT_COUNTERS[def].includes(atk);
                      return (
                        <td
                          key={def}
                          style={{
                            border: '1px solid #8e8477',
                            padding: 5,
                            background: strong ? '#f5d482' : weak ? '#ded7cc' : '#faf5e8',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            {strong ? (
                              <TernaryDial value={2} size={20} fill="#b83b24" stroke="#2a211d" signed="times" minRings={1} />
                            ) : weak ? (
                              <TernaryDial value={0} size={18} fill="#7a7269" stroke="#7a7269" minRings={1} />
                            ) : (
                              <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#c9bfa8', display: 'block' }} />
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* 三进制圆环与扇形罗塞塔破译表（点阵 = 三进制圆环） */}
          {tab === 'ternary' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, padding: 6 }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 18].map((n) => (
                <div
                  key={n}
                  style={{
                    background: '#faf4e6',
                    border: '2px solid #8c7b6b',
                    borderRadius: 10,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <TernaryDial
                    value={n}
                    size={42}
                    fill="#d96b43"
                    outerFill="#d9a441"
                    stroke="#2a211d"
                    minRings={n >= 9 ? 3 : 2}
                  />
                  {/* 纯点阵数量演示，无阿拉伯数字 */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: 66, justifyContent: 'flex-end' }}>
                    {n === 0 ? (
                      <span style={{ width: 10, height: 10, borderRadius: '50%', border: '2px solid #8e8477', display: 'block' }} />
                    ) : (
                      Array.from({ length: n }).map((_, i) => (
                        <span
                          key={i}
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: i < 9 ? '#2a211d' : '#c4573b',
                            display: 'block',
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 象形关键词图解词典 */}
          {tab === 'keywords' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, padding: 4 }}>
              {KEYWORD_FORMULAS.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: '#faf4e6',
                    border: '1.5px solid #8c7b6b',
                    borderRadius: 10,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ background: '#e7dac0', padding: 6, borderRadius: 8, border: '1.5px solid #2a211d' }}>
                    <KeywordGlyph id={item.id} size={24} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>{item.diagram}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== 8. 区域检视弹窗（零文字） ======================== */
export const ZoneInspectModal: React.FC<{
  icon: UIGlyphId;
  cards: CardInstance[];
  onClose: () => void;
}> = ({ icon, cards, onClose }) => (
  <div style={overlayStyle} onClick={onClose}>
    <div
      className="parchment-panel"
      style={{ width: 'min(760px, 92vw)', maxHeight: '82vh', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <UIGlyph id={icon} size={24} />
          <TernaryDial value={cards.length} size={26} fill="#d9a441" minRings={2} />
        </div>
        <button className="btn-storybook" style={{ padding: '5px 12px' }} onClick={onClose}>
          <UIGlyph id="cancel" size={18} />
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', padding: 6 }}>
        {cards.length === 0 ? (
          <div style={{ padding: 28 }}>
            <TernaryDial value={0} size={44} stroke="#8e8477" minRings={2} />
          </div>
        ) : (
          cards.map((c) => <CardView key={c.uid} card={c} size="mini" />)
        )}
      </div>
    </div>
  </div>
);

import React, { useState } from 'react';
import type { CardInstance, ElementType, GameState } from '../game/types';
import { ALL_ELEMENTS, ELEMENT_COUNTERS, ELEMENT_THEMES } from '../game/elements';
import { KEYWORD_GLOSSARY } from '../game/cards';
import { getAllBoardCards, getPaymentCandidates } from '../game/engine';
import { CardView } from './CardView';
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
  padding: 20,
};

/* ======================== 1. 开局固定顶部6张牌弹窗 ======================== */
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
          padding: 20,
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 22 }}>
              📖 对局准备 · 挑选起始牌序
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-soft)' }}>
              规则 1.3.3：你可以从牌组中选择并固定至多 <b>6 张牌</b>置于牌组顶部（将作为你的起始手牌），其余卡牌洗切后掷 D6 决定先手。
            </p>
          </div>
          <div
            style={{
              background: '#2a211d',
              color: '#f5d98e',
              padding: '6px 14px',
              borderRadius: 999,
              fontFamily: 'var(--font-serif)',
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            已固定 {selected.length} / 6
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
                <CardView
                  card={card}
                  size="mini"
                  selected={isSel}
                  onClick={() => toggle(card.uid)}
                />
                {isSel && (
                  <div
                    style={{
                      position: 'absolute',
                      top: -7,
                      right: -7,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: '#d9a441',
                      color: '#2a211d',
                      border: '2px solid #2a211d',
                      fontWeight: 900,
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {selected.indexOf(card.uid) + 1}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button
            className="btn-storybook"
            style={{ padding: '9px 18px', fontSize: 14 }}
            onClick={() => {
              sfx.playDice();
              onConfirm([]);
            }}
          >
            🎲 随机洗牌开局
          </button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '9px 22px', fontSize: 15 }}
            onClick={() => {
              sfx.playDice();
              onConfirm(selected);
            }}
          >
            ✨ 确认固定并掷骰开战 ({selected.length}/6)
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 2. 魔力费用支付抽屉 ======================== */
export const PaymentModal: React.FC<{
  state: GameState;
  cardToPlay: CardInstance;
  title: string;
  onConfirm: (paymentUids: string[]) => void;
  onCancel: () => void;
}> = ({ state, cardToPlay, title, onConfirm, onCancel }) => {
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
          padding: 20,
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 20 }}>
              💎 {title} — 支付魔力费用
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--ink-soft)' }}>
              规则 6.10：丢弃手牌（或使用战场/弃牌区的【献祭】牌）支付魔力值。
              {cardToPlay.keywords.some((k) => k.startsWith('元素共鸣')) && (
                <b style={{ color: '#b84a32' }}>
                  {' '}
                  ★ 触发【元素共鸣】：同为【{cardToPlay.element}】元素的费用牌额外 +1 魔力！
                </b>
              )}
            </p>
          </div>
          <div
            style={{
              background: enough ? '#4d7a47' : '#2c3d55',
              color: '#fff8e7',
              padding: '6px 14px',
              borderRadius: 999,
              fontFamily: 'var(--font-serif)',
              fontWeight: 800,
              fontSize: 15,
              border: '2px solid #2a211d',
            }}
          >
            魔力 {paidMana} / {cardToPlay.mana}
          </div>
        </div>

        {hasSelfSelected && (
          <div
            style={{
              background: '#f5d4cc',
              border: '2px solid #b83b24',
              color: '#7a1f10',
              borderRadius: 8,
              padding: '6px 12px',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            ⚠ 警告：你选中了代表“自己”的卡牌【绒角守卫】作为费用！一旦弃置进入弃牌区将直接判负！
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
          {candidates.length === 0 ? (
            <div style={{ padding: 24, color: 'var(--ink-soft)' }}>没有可用于支付费用的卡牌。</div>
          ) : (
            candidates.map((item) => {
              const isSel = selected.includes(item.card.uid);
              return (
                <div key={item.card.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <CardView
                    card={item.card}
                    size="mini"
                    selected={isSel}
                    onClick={() => toggle(item.card.uid)}
                  />
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      background: isSel ? '#d9a441' : '#e4d6ba',
                      padding: '2px 8px',
                      borderRadius: 999,
                      border: '1.5px solid #2a211d',
                    }}
                  >
                    +{item.manaValue} 魔力
                    {item.bonusFromResonance > 0 ? ' (共鸣!)' : ''}
                    {item.zone === 'board' ? ' · 战场献祭' : item.zone === 'discard' ? ' · 墓地费用' : ''}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '8px 16px' }} onClick={onCancel}>
            取消
          </button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '8px 20px' }}
            disabled={!enough}
            onClick={() => onConfirm(selected)}
          >
            确认支付并发动
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 3. LIFO 响应窗口（事件3·水镜援护） ======================== */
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
          <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 21, color: '#1f4966' }}>
            🌊 LIFO 堆叠响应窗口 · 水镜援护（事件3）
          </h3>
          <span style={{ fontSize: 12, fontWeight: 700, background: '#d4e6f1', padding: '4px 10px', borderRadius: 999, border: '1.5px solid #2a211d' }}>
            后进先出结算
          </span>
        </div>

        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink)' }}>
          敌方正在发起攻击！你可以将手牌中的<b>【水镜援护 · 事件3】</b>压入堆叠顶端：支付 1 点魔力，将敌方的攻击目标改向你场上的任意 1 张生物，并使其获得<b>【强壮1】</b>。
        </p>

        <div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>① 选择新的承受攻击目标（己方战场生物）：</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
        </div>

        {evt3 && (
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              ② 支付 1 点魔力（已选 {paidMana} / 1）：
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {candidates.map((item) => {
                const isSel = payUids.includes(item.card.uid);
                return (
                  <button
                    key={item.card.uid}
                    className="btn-storybook"
                    style={{
                      padding: '6px 10px',
                      fontSize: 12,
                      background: isSel ? '#d9a441' : undefined,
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
                    {item.card.name} (+{item.manaValue}魔力)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button className="btn-storybook" style={{ padding: '8px 16px' }} onClick={onPass}>
            放弃响应（按原目标结算）
          </button>
          {evt3 && (
            <button
              className="btn-storybook btn-sage"
              style={{ padding: '8px 20px' }}
              disabled={!newTargetUid || paidMana < 1}
              onClick={() => onCounter(evt3.uid, payUids, newTargetUid)}
            >
              🌊 压入堆叠 · 发动水镜援护！
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== 4. 事件4：清泉窥命（双方牌堆顶3张排序） ======================== */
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

  return (
    <div style={overlayStyle}>
      <div className="parchment-panel" style={{ width: 'min(760px, 94vw)', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 20 }}>
          🔮 清泉窥命 · 调整双方牌组顶 3 张顺序（左为牌组最顶）
        </h3>

        <div>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>你的牌组顶 3 张：</div>
          <div style={{ display: 'flex', gap: 12 }}>
            {pList.map((c, i) => (
              <div key={c.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <CardView card={c} size="mini" />
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-storybook" style={{ padding: '2px 7px', fontSize: 11 }} disabled={i === 0} onClick={() => move(pList, setPList, i, -1)}>◀</button>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>顶#{i + 1}</span>
                  <button className="btn-storybook" style={{ padding: '2px 7px', fontSize: 11 }} disabled={i === pList.length - 1} onClick={() => move(pList, setPList, i, 1)}>▶</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>对手的牌组顶 3 张：</div>
          <div style={{ display: 'flex', gap: 12 }}>
            {eList.map((c, i) => (
              <div key={c.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <CardView card={c} size="mini" />
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-storybook" style={{ padding: '2px 7px', fontSize: 11 }} disabled={i === 0} onClick={() => move(eList, setEList, i, -1)}>◀</button>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>顶#{i + 1}</span>
                  <button className="btn-storybook" style={{ padding: '2px 7px', fontSize: 11 }} disabled={i === eList.length - 1} onClick={() => move(eList, setEList, i, 1)}>▶</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '7px 16px' }} onClick={onCancel}>取消</button>
          <button
            className="btn-storybook btn-sage"
            style={{ padding: '7px 18px' }}
            onClick={() => onConfirm(pList.map((c) => c.uid), eList.map((c) => c.uid))}
          >
            确认放回牌组顶
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 5. 事件8：行囊置换（手牌 ↔ 保留区） ======================== */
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
        <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 20 }}>
          🎒 行囊置换 · 选择等量的手牌与保留区卡牌交换
        </h3>
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
          当前已选：手牌 <b>{selH.length}</b> 张 ↔ 保留区 <b>{selR.length}</b> 张
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>你的手牌：</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>保留区（EX）：</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-storybook" style={{ padding: '7px 16px' }} onClick={onCancel}>取消</button>
          <button className="btn-storybook btn-sage" style={{ padding: '7px 18px' }} disabled={!canConfirm} onClick={() => onConfirm(selH, selR)}>
            确认交换 ({selH.length} 张)
          </button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 6. 事件9：五色回响（选择1种元素） ======================== */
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
        <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 20 }}>
          🌈 五色回响 · 选择 1 种元素
        </h3>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-soft)' }}>
          本回合内，弃牌区中所有该元素的卡牌都可直接作为魔力费用！
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Array.from(counts.entries()).map(([el, cnt]) => {
            const theme = ELEMENT_THEMES[el];
            return (
              <button
                key={el}
                className="btn-storybook"
                style={{
                  padding: '8px 14px',
                  background: theme.badgeBg,
                  color: theme.badgeText,
                  borderColor: theme.border,
                }}
                onClick={() => onConfirm(el)}
              >
                {theme.symbol} {el}（弃牌区 {cnt} 张）
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-storybook" style={{ padding: '6px 14px' }} onClick={onCancel}>取消</button>
        </div>
      </div>
    </div>
  );
};

/* ======================== 7. 元素克制表 & 关键词速查手册 ======================== */
export const RulesCompendiumModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<'elements' | 'keywords' | 'rules'>('elements');

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div
        className="parchment-panel"
        style={{
          width: 'min(880px, 95vw)',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 20,
          gap: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`btn-storybook ${tab === 'elements' ? 'btn-terracotta' : ''}`}
              style={{ padding: '6px 14px', fontSize: 13 }}
              onClick={() => setTab('elements')}
            >
              🔥 元素克制表
            </button>
            <button
              className={`btn-storybook ${tab === 'keywords' ? 'btn-terracotta' : ''}`}
              style={{ padding: '6px 14px', fontSize: 13 }}
              onClick={() => setTab('keywords')}
            >
              📜 关键词图鉴
            </button>
            <button
              className={`btn-storybook ${tab === 'rules' ? 'btn-terracotta' : ''}`}
              style={{ padding: '6px 14px', fontSize: 13 }}
              onClick={() => setTab('rules')}
            >
              📖 核心规则
            </button>
          </div>
          <button className="btn-storybook" style={{ padding: '5px 12px', fontSize: 13 }} onClick={onClose}>
            关闭 ✕
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {tab === 'elements' && (
            <div>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--ink-soft)' }}>
                <b>行 = 攻击方，列 = 防守方</b>。标记 <b>×2</b> 表示攻击方克制防守方（攻击力翻倍）；若防守方克制攻击方，则攻击力记为 <b>0</b>！
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'center' }}>
                <thead>
                  <tr>
                    <th style={{ border: '1.5px solid #2a211d', padding: 6, background: '#dfd2b8' }}>攻 \ 守</th>
                    {ALL_ELEMENTS.map((el) => (
                      <th
                        key={el}
                        style={{
                          border: '1.5px solid #2a211d',
                          padding: 6,
                          background: ELEMENT_THEMES[el].badgeBg,
                          color: ELEMENT_THEMES[el].badgeText,
                        }}
                      >
                        {ELEMENT_THEMES[el].symbol}
                        {el}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ALL_ELEMENTS.map((atk) => (
                    <tr key={atk}>
                      <td
                        style={{
                          border: '1.5px solid #2a211d',
                          padding: 6,
                          fontWeight: 700,
                          background: ELEMENT_THEMES[atk].badgeBg,
                          color: ELEMENT_THEMES[atk].badgeText,
                        }}
                      >
                        {ELEMENT_THEMES[atk].symbol} {atk}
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
                              fontWeight: strong ? 900 : 500,
                              color: strong ? '#9e2b16' : weak ? '#7a7269' : '#bbb',
                            }}
                          >
                            {strong ? '×2' : weak ? '0' : '·'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'keywords' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
              {KEYWORD_GLOSSARY.map((k) => (
                <div
                  key={k.term}
                  style={{
                    background: '#faf4e6',
                    border: '1.5px solid #8c7b6b',
                    borderRadius: 8,
                    padding: '8px 10px',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 14, color: '#9e3b24' }}>
                    【{k.term}】
                  </div>
                  <div style={{ fontSize: 12.5, marginTop: 3, lineHeight: 1.45 }}>{k.desc}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'rules' && (
            <div style={{ fontSize: 13.5, lineHeight: 1.75, padding: '0 6px' }}>
              <p><b>1. 胜负条件：</b>任一方的“代表自己”卡牌（👑标志）进入弃牌区/除外区，或在抽牌阶段牌组不足 3 张时，立即判负！</p>
              <p><b>2. 回合流程：</b>抽牌阶段（抽3张）→ 主要阶段（使用事件、攻击、移动、逃跑）→ 征召阶段（弃手牌支付魔力，将生物置入战场）→ 结束阶段。</p>
              <p><b>3. 5×3 战棋前线：</b>己方最靠近对手且存在生物的一排为“前线”。放置新生物必须与己方已有生物上下左右相邻（空场可任选格）。</p>
              <p><b>4. 攻击与移动：</b>普通攻击只能以对方前线生物为目标（若有嘲讽则必打嘲讽）；对方空场时可发动<b>直接攻击</b>，令对方从牌组顶弃置等同攻击力张数的牌！同一生物每回合攻击与移动二选一，前线生物不能向前移动。</p>
              <p><b>5. 费用支付：</b>使用卡牌需丢弃魔力总和 ≥ 费用的手牌（或使用战场/弃牌区的【献祭】牌）。注意切勿误弃自己的代表牌！</p>
              <p><b>6. LIFO 堆叠：</b>所有行动与效果遵循后进先出，对方攻击时若你持有《水镜援护·事件3》将自动触发响应窗口。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== 8. 区域检视弹窗（弃牌区/保留区/除外区） ======================== */
export const ZoneInspectModal: React.FC<{
  title: string;
  cards: CardInstance[];
  onClose: () => void;
}> = ({ title, cards, onClose }) => (
  <div style={overlayStyle} onClick={onClose}>
    <div
      className="parchment-panel"
      style={{ width: 'min(760px, 92vw)', maxHeight: '82vh', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 19 }}>
          {title}（共 {cards.length} 张）
        </h3>
        <button className="btn-storybook" style={{ padding: '4px 12px', fontSize: 13 }} onClick={onClose}>
          关闭 ✕
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', padding: 6 }}>
        {cards.length === 0 ? (
          <div style={{ padding: 28, color: 'var(--ink-soft)' }}>此区域目前为空。</div>
        ) : (
          cards.map((c) => <CardView key={c.uid} card={c} size="mini" />)
        )}
      </div>
    </div>
  </div>
);

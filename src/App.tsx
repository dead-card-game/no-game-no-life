import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CardInstance,
  CombatPreview,
  ElementType,
  FloatingFX,
  GameState,
  GridPos,
  OpponentId,
} from './game/types';
import { ALL_TEMPLATES, OPPONENTS } from './game/cards';
import {
  advanceToSummonPhase,
  canAffordCard,
  computeCombatPreview,
  createInitialGame,
  declareAttack,
  endCurrentTurn,
  escapeCreature,
  findBoardCard,
  finishPrepPhase,
  getAllBoardCards,
  getFrontlineRow,
  getValidAttackTargets,
  getValidMoveCells,
  getValidSummonCells,
  moveCreature,
  nextUid,
  passReactionWindow,
  playEventCard,
  playReactionEvent3,
  summonCreature,
} from './game/engine';
import { decideNextAIAction } from './game/ai';
import { CardView } from './components/CardView';
import { TargetArrow } from './components/TargetArrow';
import {
  ElementPickModal,
  PaymentModal,
  PrepModal,
  ReactionModal,
  RulesCompendiumModal,
  ScryModal,
  SwapReserveModal,
  ZoneInspectModal,
} from './components/Modals';
import { sfx } from './audio/sfx';
import { BookOpen, RotateCcw, Shield, Sparkles, Swords, Volume2, VolumeX } from 'lucide-react';

type PendingAction =
  | { kind: 'SUMMON_CELL'; card: CardInstance }
  | { kind: 'SUMMON_PAY'; card: CardInstance; dest: GridPos }
  | { kind: 'EVENT_TARGET'; card: CardInstance; maxTargets: number; selectedTargets: string[] }
  | { kind: 'EVENT_PAY'; card: CardInstance; targetUids?: string[]; chosenElement?: ElementType; scryPlayerOrder?: string[]; scryEnemyOrder?: string[]; swapHandUids?: string[]; swapReserveUids?: string[] }
  | { kind: 'EVENT_SCRY'; card: CardInstance }
  | { kind: 'EVENT_SWAP'; card: CardInstance }
  | { kind: 'EVENT_ELEM'; card: CardInstance }
  | null;

interface DragAim {
  attackerUid: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  hoveredTarget: string | 'DIRECT' | null;
  hoveredMove: GridPos | null;
}

export default function App() {
  const [screen, setScreen] = useState<'TITLE' | 'BATTLE'>('TITLE');
  const [selectedOpponent, setSelectedOpponent] = useState<OpponentId>('boss1');
  const [state, setState] = useState<GameState>(() => createInitialGame('boss1'));

  // 交互状态
  const [selectedBoardUid, setSelectedBoardUid] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [dragAim, setDragAim] = useState<DragAim | null>(null);
  const [hoveredCard, setHoveredCard] = useState<CardInstance | null>(null);
  const [hoveredHandIdx, setHoveredHandIdx] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [inspectZone, setInspectZone] = useState<{ title: string; cards: CardInstance[] } | null>(null);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // 动效状态
  const [animMap, setAnimMap] = useState<Record<string, string>>({});
  const [boardShake, setBoardShake] = useState(false);
  const [floatingFX, setFloatingFX] = useState<FloatingFX[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const triggerCardAnim = useCallback((uid: string, cls: string, duration = 420) => {
    setAnimMap((prev) => ({ ...prev, [uid]: cls }));
    window.setTimeout(() => {
      setAnimMap((prev) => {
        const copy = { ...prev };
        if (copy[uid] === cls) delete copy[uid];
        return copy;
      });
    }, duration);
  }, []);

  const spawnFX = useCallback((targetKey: string, text: string, tone: FloatingFX['tone']) => {
    const id = nextUid('fx');
    setFloatingFX((prev) => [...prev, { id, targetKey, text, tone, createdAt: Date.now() }]);
    window.setTimeout(() => {
      setFloatingFX((prev) => prev.filter((f) => f.id !== id));
    }, 1100);
  }, []);

  const triggerBoardShake = useCallback(() => {
    setBoardShake(true);
    window.setTimeout(() => setBoardShake(false), 320);
  }, []);

  const startBattle = (oppId: OpponentId) => {
    sfx.playClick();
    setSelectedOpponent(oppId);
    setState(createInitialGame(oppId));
    setSelectedBoardUid(null);
    setPendingAction(null);
    setDragAim(null);
    setHoveredCard(null);
    setScreen('BATTLE');
  };

  const toggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
  };

  // 计算高亮格与合法目标
  const playerFrontline = useMemo(() => getFrontlineRow(state.player), [state.player]);
  const enemyFrontline = useMemo(() => getFrontlineRow(state.enemy), [state.enemy]);

  const activeAttackerUid = dragAim?.attackerUid ?? selectedBoardUid;
  const validAttackTargets = useMemo(() => {
    if (!activeAttackerUid || state.activePlayer !== 'player' || state.phase !== 'MAIN') return [];
    return getValidAttackTargets(state, activeAttackerUid);
  }, [state, activeAttackerUid]);

  const validMoveCells = useMemo(() => {
    if (!activeAttackerUid || state.activePlayer !== 'player' || state.phase !== 'MAIN') return [];
    return getValidMoveCells(state, activeAttackerUid);
  }, [state, activeAttackerUid]);

  const validSummonCells = useMemo(() => {
    if (pendingAction?.kind !== 'SUMMON_CELL') return [];
    return getValidSummonCells(state.player);
  }, [state.player, pendingAction]);

  // 实时战斗预览
  const activePreview: CombatPreview | null = useMemo(() => {
    if (!dragAim || !dragAim.hoveredTarget) return null;
    return computeCombatPreview(state, dragAim.attackerUid, dragAim.hoveredTarget);
  }, [state, dragAim]);

  // 胜负音效
  useEffect(() => {
    if (state.phase === 'GAME_OVER' && state.winner) {
      sfx.playFanfare(state.winner === 'player');
    }
  }, [state.phase, state.winner]);

  // ======================== 玩家攻击 / 移动执行 ========================
  const executePlayerAttack = useCallback(
    (attackerUid: string, targetUid: string | 'DIRECT') => {
      const res = declareAttack(state, attackerUid, targetUid);
      triggerCardAnim(attackerUid, 'anim-lunge-up', 420);
      sfx.playAttack(res.relation);

      if (targetUid === 'DIRECT') {
        triggerBoardShake();
        spawnFX('enemy-deck', `直击弃牌 -${res.actualDamage}!`, 'mill');
      } else {
        triggerCardAnim(targetUid, 'anim-hit', 400);
        if (res.relation === 'strong') {
          triggerBoardShake();
          spawnFX(targetUid, `-${res.actualDamage}! ×2克制`, 'super');
        } else if (res.relation === 'weak') {
          spawnFX(targetUid, `0 被克制`, 'zero');
        } else {
          spawnFX(targetUid, `-${res.actualDamage}`, 'damage');
        }
      }

      setState(res.state);
      setSelectedBoardUid(null);
    },
    [state, triggerCardAnim, triggerBoardShake, spawnFX]
  );

  const executePlayerMove = useCallback(
    (cardUid: string, dest: GridPos) => {
      const res = moveCreature(state, cardUid, dest);
      if (res.ok) {
        sfx.playPickup();
        setState(res.state);
        setSelectedBoardUid(null);
      }
    },
    [state]
  );

  // ======================== 全局拖拽瞄准监听（炉石传说手感） ========================
  useEffect(() => {
    if (!dragAim) return;

    const handleMove = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const targetEl = el?.closest('[data-card-uid]') as HTMLElement | null;
      const directEl = el?.closest('[data-direct-target="true"]') as HTMLElement | null;
      const cellEl = el?.closest('[data-player-cell]') as HTMLElement | null;

      let hoveredTarget: string | 'DIRECT' | null = null;
      let hoveredMove: GridPos | null = null;

      if (directEl && validAttackTargets.includes('DIRECT')) {
        hoveredTarget = 'DIRECT';
      } else if (targetEl) {
        const uid = targetEl.getAttribute('data-card-uid')!;
        if (validAttackTargets.includes(uid)) {
          hoveredTarget = uid;
        }
      } else if (cellEl) {
        const [r, c] = cellEl.getAttribute('data-player-cell')!.split(',').map(Number);
        if (validMoveCells.some((m) => m.row === r && m.col === c)) {
          hoveredMove = { row: r, col: c };
        }
      }

      setDragAim((prev) =>
        prev
          ? {
              ...prev,
              to: { x: e.clientX, y: e.clientY },
              hoveredTarget,
              hoveredMove,
            }
          : null
      );
    };

    const handleUp = () => {
      if (dragAim.hoveredTarget) {
        executePlayerAttack(dragAim.attackerUid, dragAim.hoveredTarget);
      } else if (dragAim.hoveredMove) {
        executePlayerMove(dragAim.attackerUid, dragAim.hoveredMove);
      }
      setDragAim(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragAim, validAttackTargets, validMoveCells, executePlayerAttack, executePlayerMove]);

  // ======================== AI 逐拍自动行动 ========================
  useEffect(() => {
    if (screen !== 'BATTLE') return;
    if (state.phase === 'PREP' || state.phase === 'GAME_OVER') return;
    if (state.activePlayer !== 'enemy') return;
    if (state.reactionWindow?.active) return;

    const timer = window.setTimeout(() => {
      const action = decideNextAIAction(state);
      switch (action.type) {
        case 'ATTACK': {
          const res = declareAttack(state, action.attackerUid, action.targetUid);
          triggerCardAnim(action.attackerUid, 'anim-lunge-down', 420);
          if (!res.openedReaction) {
            sfx.playAttack(res.relation);
            if (action.targetUid === 'DIRECT') {
              triggerBoardShake();
              spawnFX('player-deck', `直击弃牌 -${res.actualDamage}!`, 'mill');
            } else {
              triggerCardAnim(action.targetUid, 'anim-hit', 400);
              if (res.relation === 'strong') {
                triggerBoardShake();
                spawnFX(action.targetUid, `-${res.actualDamage}! ×2克制`, 'super');
              } else if (res.relation === 'weak') {
                spawnFX(action.targetUid, `0 被克制`, 'zero');
              } else {
                spawnFX(action.targetUid, `-${res.actualDamage}`, 'damage');
              }
            }
          } else {
            sfx.playEvent();
          }
          setState(res.state);
          break;
        }
        case 'PLAY_EVENT': {
          const res = playEventCard(state, 'enemy', action.cardUid, action.paymentUids, {
            targetUids: action.targetUids,
          });
          if (res.ok) {
            sfx.playEvent();
            if (action.targetUids?.[0]) {
              spawnFX(action.targetUids[0], '事件生效!', 'info');
            }
            setState(res.state);
          } else {
            setState(advanceToSummonPhase(state));
          }
          break;
        }
        case 'MOVE': {
          const res = moveCreature(state, action.cardUid, action.dest);
          if (res.ok) {
            sfx.playPickup();
            setState(res.state);
          } else {
            setState(advanceToSummonPhase(state));
          }
          break;
        }
        case 'TO_SUMMON': {
          setState(advanceToSummonPhase(state));
          break;
        }
        case 'SUMMON': {
          const res = summonCreature(state, 'enemy', action.cardUid, action.dest, action.paymentUids);
          if (res.ok) {
            sfx.playPlace();
            triggerCardAnim(action.cardUid, 'anim-summon', 400);
            setState(res.state);
          } else {
            setState(endCurrentTurn(state));
          }
          break;
        }
        case 'END_TURN': {
          sfx.playClick();
          setState(endCurrentTurn(state));
          break;
        }
      }
    }, 760);

    return () => window.clearTimeout(timer);
  }, [screen, state, triggerCardAnim, triggerBoardShake, spawnFX]);

  // ======================== 手牌点击处理 ========================
  const handleHandCardClick = (card: CardInstance) => {
    if (state.activePlayer !== 'player' || state.phase === 'PREP' || state.phase === 'GAME_OVER') {
      return;
    }

    // 生物卡：允许在 MAIN（自动进 SUMMON）或 SUMMON 阶段选择落点
    if (card.type === '生物') {
      if (card.keywords.includes('备品')) {
        showToast('【备品】卡牌不能置入战场，只能作为费用使用。');
        return;
      }
      if (!canAffordCard(state, 'player', card)) {
        showToast(`魔力不足：需要 ${card.mana} 点魔力（可用手牌或献祭牌支付）。`);
        return;
      }
      const cells = getValidSummonCells(state.player);
      if (cells.length === 0) {
        showToast('你的 5×3 战场已满，无法征召新生物！');
        return;
      }
      sfx.playPickup();
      setSelectedBoardUid(null);
      setPendingAction({ kind: 'SUMMON_CELL', card });
      if (state.phase === 'MAIN') {
        showToast('请在己方发光格子选择落点（征召后将自动进入征召阶段）');
      }
      return;
    }

    // 事件卡：仅主要阶段可用
    if (state.phase !== 'MAIN') {
      showToast('事件卡只能在【主要阶段】使用！');
      return;
    }

    const tpl = ALL_TEMPLATES[card.templateId];
    if (tpl?.eventTargetType === 'reaction_attack') {
      showToast('【水镜援护·事件3】在敌方生物发起攻击时自动弹出响应窗口使用！');
      return;
    }

    if (!canAffordCard(state, 'player', card)) {
      showToast(`魔力不足：需要 ${card.mana} 点魔力！`);
      return;
    }

    if (card.templateId === 'p_evt9') {
      const uniqueElems = new Set(state.player.discard.map((c) => c.element));
      if (uniqueElems.size < 5) {
        showToast(`【五色回响】需要弃牌区至少有 5 种不同元素（当前 ${uniqueElems.size} 种）。`);
        return;
      }
      sfx.playPickup();
      setPendingAction({ kind: 'EVENT_ELEM', card });
      return;
    }

    if (tpl?.eventTargetType === 'scry_top3') {
      sfx.playPickup();
      setPendingAction({ kind: 'EVENT_SCRY', card });
      return;
    }

    if (tpl?.eventTargetType === 'swap_reserve') {
      if (state.player.reserve.length === 0) {
        showToast('保留区目前没有卡牌可交换！');
        return;
      }
      sfx.playPickup();
      setPendingAction({ kind: 'EVENT_SWAP', card });
      return;
    }

    if (tpl?.eventTargetType === 'any_creature' || tpl?.eventTargetType === 'multi_3_creatures') {
      const allUnits = [...getAllBoardCards(state.player), ...getAllBoardCards(state.enemy)];
      if (allUnits.length === 0) {
        showToast('战场上目前没有任何生物可作为目标！');
        return;
      }
      sfx.playPickup();
      setPendingAction({
        kind: 'EVENT_TARGET',
        card,
        maxTargets: tpl.eventTargetType === 'multi_3_creatures' ? 3 : 1,
        selectedTargets: [],
      });
      return;
    }

    // 无需目标的事件卡（事件2、事件5、事件7）
    sfx.playPickup();
    if (card.mana <= 0) {
      const res = playEventCard(state, 'player', card.uid, []);
      if (res.ok) {
        sfx.playEvent();
        setState(res.state);
      }
    } else {
      setPendingAction({ kind: 'EVENT_PAY', card });
    }
  };

  // 点击战场生物（用于攻击/选中/事件选目标）
  const handleBoardCardClick = (card: CardInstance) => {
    // 正在为事件选目标
    if (pendingAction?.kind === 'EVENT_TARGET') {
      sfx.playClick();
      const already = pendingAction.selectedTargets.includes(card.uid);
      const nextTargets = already
        ? pendingAction.selectedTargets.filter((x) => x !== card.uid)
        : pendingAction.selectedTargets.length < pendingAction.maxTargets
          ? [...pendingAction.selectedTargets, card.uid]
          : pendingAction.selectedTargets;

      if (pendingAction.maxTargets === 1 && nextTargets.length === 1) {
        if (pendingAction.card.mana <= 0) {
          const res = playEventCard(state, 'player', pendingAction.card.uid, [], {
            targetUids: nextTargets,
          });
          if (res.ok) {
            sfx.playEvent();
            spawnFX(nextTargets[0], '事件生效!', 'info');
            setState(res.state);
          }
          setPendingAction(null);
        } else {
          setPendingAction({ kind: 'EVENT_PAY', card: pendingAction.card, targetUids: nextTargets });
        }
      } else {
        setPendingAction({ ...pendingAction, selectedTargets: nextTargets });
      }
      return;
    }

    if (state.activePlayer !== 'player' || state.phase !== 'MAIN') return;

    // 若已选中己方生物，且点击的是合法敌方攻击目标 -> 攻击！
    if (selectedBoardUid && card.owner === 'enemy' && validAttackTargets.includes(card.uid)) {
      executePlayerAttack(selectedBoardUid, card.uid);
      return;
    }

    // 点击己方生物 -> 选中/取消选中
    if (card.owner === 'player') {
      sfx.playClick();
      setPendingAction(null);
      setSelectedBoardUid((prev) => (prev === card.uid ? null : card.uid));
    }
  };

  // 点击空格子（召唤落点或移动）
  const handlePlayerCellClick = (row: number, col: number) => {
    if (pendingAction?.kind === 'SUMMON_CELL') {
      const ok = validSummonCells.some((c) => c.row === row && c.col === col);
      if (!ok) {
        showToast('规则 4.2：新生物必须放置在与己方已有生物相邻的空格！');
        return;
      }
      sfx.playClick();
      if (pendingAction.card.mana <= 0) {
        const res = summonCreature(state, 'player', pendingAction.card.uid, { row, col }, []);
        if (res.ok) {
          sfx.playPlace();
          triggerCardAnim(pendingAction.card.uid, 'anim-summon', 400);
          setState(res.state);
        }
        setPendingAction(null);
      } else {
        setPendingAction({ kind: 'SUMMON_PAY', card: pendingAction.card, dest: { row, col } });
      }
      return;
    }

    if (selectedBoardUid && validMoveCells.some((m) => m.row === row && m.col === col)) {
      executePlayerMove(selectedBoardUid, { row, col });
    }
  };

  // 开始拖拽己方生物进行瞄准
  const handleBoardPointerDown = (e: React.PointerEvent, card: CardInstance) => {
    if (e.button !== 0) return;
    if (card.owner !== 'player' || state.activePlayer !== 'player' || state.phase !== 'MAIN') return;
    if (pendingAction) return;
    const canAtk = getValidAttackTargets(state, card.uid).length > 0;
    const canMv = getValidMoveCells(state, card.uid).length > 0;
    if (!canAtk && !canMv) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setSelectedBoardUid(card.uid);
    setDragAim({
      attackerUid: card.uid,
      from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      to: { x: e.clientX, y: e.clientY },
      hoveredTarget: null,
      hoveredMove: null,
    });
  };

  const renderFloatingFXFor = (key: string) =>
    floatingFX
      .filter((f) => f.targetKey === key)
      .map((f) => (
        <div
          key={f.id}
          className="anim-float-fx"
          style={{
            position: 'absolute',
            top: '28%',
            left: '50%',
            zIndex: 60,
            pointerEvents: 'none',
            fontFamily: 'var(--font-serif)',
            fontWeight: 900,
            fontSize: f.tone === 'super' ? 19 : 16,
            whiteSpace: 'nowrap',
            padding: '2px 8px',
            borderRadius: 8,
            border: '2px solid #2a211d',
            background:
              f.tone === 'super'
                ? '#f5ca5c'
                : f.tone === 'zero'
                  ? '#8a8279'
                  : f.tone === 'mill'
                    ? '#6b4c7a'
                    : f.tone === 'info'
                      ? '#5587a8'
                      : '#d14b32',
            color: f.tone === 'super' ? '#2a211d' : '#fffaf0',
            boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
          }}
        >
          {f.text}
        </div>
      ));

  // ======================== 标题选关界面 ========================
  if (screen === 'TITLE') {
    return (
      <div
        className="storybook-bg"
        style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          overflowY: 'auto',
        }}
      >
        <div
          className="parchment-panel"
          style={{
            position: 'relative',
            zIndex: 5,
            width: 'min(920px, 95vw)',
            padding: '28px 32px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, color: '#9e472d' }}>
                STORYBOOK TACTICAL CARD PROTOTYPE · 松浦圣绘本风
              </div>
              <h1 style={{ margin: '4px 0 0', fontFamily: 'var(--font-serif)', fontSize: 32, letterSpacing: 1 }}>
                林野牌谱 · 5×3 前线战棋卡牌
              </h1>
            </div>
            <button
              className="btn-storybook"
              style={{ padding: '8px 14px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                sfx.playClick();
                setShowRules(true);
              }}
            >
              <BookOpen size={16} /> 元素克制表 & 规则手册
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {(['boss1', 'boss2'] as OpponentId[]).map((oid) => {
              const opp = OPPONENTS[oid];
              const active = selectedOpponent === oid;
              return (
                <div
                  key={oid}
                  onClick={() => {
                    sfx.playClick();
                    setSelectedOpponent(oid);
                  }}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: 14,
                    borderRadius: 12,
                    border: active ? '3px solid #b84a32' : '2px solid #8c7b6b',
                    background: active ? '#fbf2dc' : '#f3e8cf',
                    cursor: 'pointer',
                    boxShadow: active ? '0 5px 0 #2a211d' : '0 2px 0 rgba(42,33,29,0.25)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <img
                    src={opp.avatar}
                    alt={opp.name}
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 10,
                      objectFit: 'cover',
                      border: '2px solid #2a211d',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 17 }}>
                      {opp.name}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#9e472d' }}>{opp.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                      {opp.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
              background: '#eadcc0',
              borderRadius: 10,
              padding: '12px 14px',
              border: '1.5px solid #9c8a75',
              fontSize: 12.5,
            }}
          >
            <div><b>👑 代表牌胜负：</b>己方代表牌【绒角守卫】阵亡或被弃置即判负；抽牌不足3张亦判负。</div>
            <div><b>🧭 5×3 前线推进：</b>新生物须相邻落子；普通攻击只打对方前线，空场可直击弃牌！</div>
            <div><b>💎 弃牌支付魔力：</b>丢弃手牌或献祭牌凑足魔力；同元素共鸣、满溢洗回成长！</div>
            <div><b>🔥 10元素克制：</b>克制伤害 ×2，被克制伤害归 0！拖拽瞄准实时预览克制伤害。</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
            <button
              className="btn-storybook btn-terracotta"
              style={{ padding: '13px 40px', fontSize: 18, letterSpacing: 2 }}
              onClick={() => startBattle(selectedOpponent)}
            >
              ⚔ 翻开绘本 · 开始对局
            </button>
          </div>
        </div>

        {showRules && <RulesCompendiumModal onClose={() => setShowRules(false)} />}
      </div>
    );
  }

  // ======================== 主战棋牌桌界面 ========================
  const isPlayerTurn = state.activePlayer === 'player' && state.phase !== 'GAME_OVER' && state.phase !== 'PREP';
  const selectedBoardCard = selectedBoardUid ? findBoardCard(state, selectedBoardUid)?.card : null;
  const enemyBoardEmpty = getAllBoardCards(state.enemy).length === 0;
  const showDirectBanner = isPlayerTurn && state.phase === 'MAIN' && validAttackTargets.includes('DIRECT');

  const phaseLabel =
    state.phase === 'PREP'
      ? '开局准备'
      : state.phase === 'MAIN'
        ? '主要阶段 · 攻击 / 移动 / 事件'
        : state.phase === 'SUMMON'
          ? '征召阶段 · 弃牌付魔力落场'
          : state.phase === 'GAME_OVER'
            ? '对局结束'
            : '结算中';

  return (
    <div
      className={`storybook-bg ${boardShake ? 'anim-board-shake' : ''}`}
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部 HUD */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          height: 46,
          flexShrink: 0,
          padding: '0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(180deg, rgba(42,33,29,0.92), rgba(42,33,29,0.72))',
          borderBottom: '2px solid #8a7356',
          color: '#f7eed7',
          gap: 10,
        }}
      >
        {/* 对手信息与区域 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src={OPPONENTS[state.opponentId].avatar}
            alt={state.enemy.name}
            style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', border: '2px solid #d9a441' }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 14 }}>
              {state.enemy.name}
            </div>
            <div style={{ fontSize: 11, color: '#d8cbb4', display: 'flex', gap: 8 }}>
              <span style={{ position: 'relative' }}>
                牌组 {state.enemy.deck.length}
                {renderFloatingFXFor('enemy-deck')}
              </span>
              <span>手牌 {state.enemy.hand.length}</span>
              <span
                style={{ cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => setInspectZone({ title: '对手弃牌区 (DR)', cards: state.enemy.discard })}
              >
                弃牌 {state.enemy.discard.length}
              </span>
              <span>保留 {state.enemy.reserve.length}</span>
            </div>
          </div>
        </div>

        {/* 中央回合与阶段丝带 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: isPlayerTurn ? 'rgba(94, 138, 88, 0.35)' : 'rgba(196, 87, 59, 0.35)',
            border: `1.5px solid ${isPlayerTurn ? '#8fd186' : '#e38368'}`,
            borderRadius: 999,
            padding: '4px 16px',
            fontFamily: 'var(--font-serif)',
            fontSize: 13.5,
            fontWeight: 700,
          }}
        >
          <span>第 {state.turn} 回合</span>
          <span>·</span>
          <span style={{ color: isPlayerTurn ? '#d6f5c9' : '#ffd5c7' }}>
            {state.activePlayer === 'player' ? `你的回合 (${phaseLabel})` : '对手行动中...'}
          </span>
        </div>

        {/* 右侧工具栏 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <button
            className="btn-storybook"
            style={{ padding: '4px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={() => {
              sfx.playClick();
              setShowRules(true);
            }}
          >
            <BookOpen size={14} /> 克制表/规则
          </button>
          <button
            className="btn-storybook"
            style={{ padding: '4px 8px', display: 'flex', alignItems: 'center' }}
            onClick={toggleMute}
            title={muted ? '开启音效' : '静音'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button
            className="btn-storybook"
            style={{ padding: '4px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={() => setScreen('TITLE')}
          >
            <RotateCcw size={13} /> 选关
          </button>
        </div>
      </header>

      {/* 主体区域：左侧留白/预览 + 中央 5×3 双战场 + 右侧阶段钮/日志 */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: '236px 1fr 250px',
          gap: 10,
          padding: '8px 12px 0',
        }}
      >
        {/* 左侧：悬浮放大卡面检视器（小丑牌细节预览） */}
        <aside style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {hoveredCard ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <CardView card={hoveredCard} size="preview" />
              <div
                style={{
                  background: 'rgba(42,33,29,0.85)',
                  color: '#f4ecd8',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  textAlign: 'center',
                  border: '1px solid #8a7356',
                  maxWidth: 224,
                }}
              >
                {hoveredCard.owner === 'player' ? '己方卡牌' : '敌方卡牌'} · {hoveredCard.rarity} · 元素【{hoveredCard.element}】
              </div>
            </div>
          ) : (
            <div
              style={{
                width: 210,
                padding: 14,
                borderRadius: 12,
                background: 'rgba(42, 33, 29, 0.45)',
                border: '1.5px dashed rgba(244, 236, 216, 0.35)',
                color: '#dfd3bc',
                fontSize: 12,
                lineHeight: 1.65,
              }}
            >
              <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 14, color: '#f2cf7c', marginBottom: 6 }}>
                ✨ 操作指引
              </div>
              <div>• <b>悬停任意卡牌</b>查看高清大图与完整效果。</div>
              <div>• <b>拖拽己方生物</b>拉出瞄准箭：拖向敌方前线攻击，拖向绿色空格移动！</div>
              <div>• <b>点击手牌</b>发动事件或征召生物（弃牌付魔力）。</div>
              {state.diceRoll && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.18)', color: '#f5d98e' }}>
                  🎲 开局掷骰：你 {state.diceRoll.playerRoll} vs 敌 {state.diceRoll.enemyRoll}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* 中央：5×3 敌方战场 + 战场边界 + 5×3 己方战场 */}
        <main
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 4,
            minHeight: 0,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* 敌方 5×3 网格 */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {showDirectBanner && enemyBoardEmpty && (
              <div
                data-direct-target="true"
                onClick={() => selectedBoardUid && executePlayerAttack(selectedBoardUid, 'DIRECT')}
                className="aura-target"
                style={{
                  position: 'absolute',
                  inset: 14,
                  zIndex: 25,
                  borderRadius: 14,
                  background: 'rgba(196, 71, 45, 0.72)',
                  border: '3px dashed #ffe08a',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fffaf0',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-serif)',
                  fontWeight: 900,
                  fontSize: 18,
                  textShadow: '0 2px 6px rgba(0,0,0,0.6)',
                }}
              >
                <span>⚡ 敌方空场 · 点击或拖放发动直接攻击！</span>
                <span style={{ fontSize: 12.5, fontWeight: 500, marginTop: 4 }}>
                  令对手从牌组顶弃置等同攻击力张数的卡牌
                </span>
              </div>
            )}

            {[0, 1, 2].map((r) => {
              const isFront = enemyFrontline === r;
              return (
                <div key={`e-row-${r}`} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      width: 44,
                      fontSize: 10.5,
                      fontWeight: 800,
                      textAlign: 'right',
                      color: isFront ? '#ff9d7e' : 'rgba(244,236,216,0.38)',
                      fontFamily: 'var(--font-serif)',
                    }}
                  >
                    {isFront ? '敌前线▸' : `后${r + 1}`}
                  </div>
                  {[0, 1, 2, 3, 4].map((c) => {
                    const card = state.enemy.grid[r][c];
                    const isAtkTarget = Boolean(card && validAttackTargets.includes(card.uid));
                    const isEventTarget = Boolean(card && pendingAction?.kind === 'EVENT_TARGET');
                    const isEventChosen = Boolean(
                      card &&
                        pendingAction?.kind === 'EVENT_TARGET' &&
                        pendingAction.selectedTargets.includes(card.uid)
                    );
                    return (
                      <div
                        key={`e-${r}-${c}`}
                        data-card-uid={card?.uid}
                        style={{
                          width: 'clamp(82px, 7.6vw, 108px)',
                          height: 'clamp(74px, 10.6vh, 102px)',
                          borderRadius: 10,
                          border: isFront
                            ? '1.5px solid rgba(235, 134, 102, 0.55)'
                            : '1.5px dashed rgba(244, 236, 216, 0.2)',
                          background: isFront
                            ? 'rgba(186, 74, 50, 0.14)'
                            : 'rgba(28, 22, 18, 0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          padding: 2,
                        }}
                      >
                        {card && (
                          <>
                            <CardView
                              card={card}
                              size="board"
                              selected={isEventChosen}
                              isTargetable={isAtkTarget || isEventTarget}
                              animClass={animMap[card.uid] ?? ''}
                              onClick={() => handleBoardCardClick(card)}
                              onMouseEnter={() => setHoveredCard(card)}
                              onMouseLeave={() => setHoveredCard(null)}
                            />
                            {renderFloatingFXFor(card.uid)}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* 战场中央手绘分割边界 */}
          <div
            style={{
              width: '100%',
              maxWidth: 660,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '2px 0',
            }}
          >
            <div style={{ flex: 1, height: 2, background: 'linear-gradient(90deg, transparent, #d9a441, transparent)' }} />
            <span
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 11,
                letterSpacing: 3,
                color: '#ebd9b0',
                opacity: 0.85,
              }}
            >
              ✦ 双方战场边界 ✦
            </span>
            <div style={{ flex: 1, height: 2, background: 'linear-gradient(90deg, transparent, #d9a441, transparent)' }} />
          </div>

          {/* 己方 5×3 网格 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[0, 1, 2].map((r) => {
              const isFront = playerFrontline === r;
              return (
                <div key={`p-row-${r}`} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      width: 44,
                      fontSize: 10.5,
                      fontWeight: 800,
                      textAlign: 'right',
                      color: isFront ? '#9de394' : 'rgba(244,236,216,0.38)',
                      fontFamily: 'var(--font-serif)',
                    }}
                  >
                    {isFront ? '己前线▸' : `排${r + 1}`}
                  </div>
                  {[0, 1, 2, 3, 4].map((c) => {
                    const card = state.player.grid[r][c];
                    const isValidSummon = validSummonCells.some((cell) => cell.row === r && cell.col === c);
                    const isValidMove = validMoveCells.some((cell) => cell.row === r && cell.col === c);
                    const canUnitAct = Boolean(
                      card &&
                        isPlayerTurn &&
                        state.phase === 'MAIN' &&
                        (getValidAttackTargets(state, card.uid).length > 0 ||
                          getValidMoveCells(state, card.uid).length > 0)
                    );
                    const isEventTarget = Boolean(card && pendingAction?.kind === 'EVENT_TARGET');
                    const isEventChosen = Boolean(
                      card &&
                        pendingAction?.kind === 'EVENT_TARGET' &&
                        pendingAction.selectedTargets.includes(card.uid)
                    );

                    return (
                      <div
                        key={`p-${r}-${c}`}
                        data-player-cell={`${r},${c}`}
                        data-card-uid={card?.uid}
                        onClick={() => !card && handlePlayerCellClick(r, c)}
                        className={isValidSummon ? 'aura-gold' : isValidMove ? 'aura-ready' : ''}
                        style={{
                          width: 'clamp(82px, 7.6vw, 108px)',
                          height: 'clamp(74px, 10.6vh, 102px)',
                          borderRadius: 10,
                          border: isValidSummon
                            ? '2px solid #f2cf66'
                            : isValidMove
                              ? '2px solid #85d47b'
                              : isFront
                                ? '1.5px solid rgba(133, 212, 123, 0.5)'
                                : '1.5px dashed rgba(244, 236, 216, 0.22)',
                          background: isValidSummon
                            ? 'rgba(217, 164, 65, 0.24)'
                            : isValidMove
                              ? 'rgba(116, 184, 106, 0.24)'
                              : isFront
                                ? 'rgba(94, 138, 88, 0.14)'
                                : 'rgba(28, 22, 18, 0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          cursor: isValidSummon || isValidMove ? 'pointer' : 'default',
                          transition: 'background 0.15s ease',
                          padding: 2,
                        }}
                      >
                        {!card && isValidSummon && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#ffe599' }}>＋ 征召落点</span>
                        )}
                        {!card && isValidMove && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#c4f5bd' }}>🐾 移至此格</span>
                        )}
                        {card && (
                          <>
                            <CardView
                              card={card}
                              size="board"
                              selected={selectedBoardUid === card.uid || isEventChosen}
                              canAct={canUnitAct}
                              isTargetable={isEventTarget}
                              animClass={animMap[card.uid] ?? ''}
                              onClick={() => handleBoardCardClick(card)}
                              onPointerDown={(e) => handleBoardPointerDown(e, card)}
                              onMouseEnter={() => setHoveredCard(card)}
                              onMouseLeave={() => setHoveredCard(null)}
                            />
                            {renderFloatingFXFor(card.uid)}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </main>

        {/* 右侧：炉石风阶段/回合转盘 + 选中生物快捷操作 + LIFO堆叠 + 战斗日志 */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, paddingBottom: 6 }}>
          {/* 阶段 & 结束回合大按钮 */}
          <div className="parchment-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {isPlayerTurn && state.phase === 'MAIN' ? (
              <button
                className="btn-storybook"
                style={{ padding: '11px 12px', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                onClick={() => {
                  sfx.playClick();
                  setSelectedBoardUid(null);
                  setPendingAction(null);
                  setState(advanceToSummonPhase(state));
                }}
              >
                <Sparkles size={16} /> 进入征召阶段
              </button>
            ) : null}

            <button
              className={`btn-storybook ${isPlayerTurn ? 'btn-terracotta' : ''}`}
              disabled={!isPlayerTurn}
              style={{ padding: '12px 12px', fontSize: 16, letterSpacing: 1 }}
              onClick={() => {
                sfx.playClick();
                setSelectedBoardUid(null);
                setPendingAction(null);
                setState(endCurrentTurn(state));
              }}
            >
              {isPlayerTurn ? '⏳ 结束我的回合' : '对手思考中...'}
            </button>

            {/* 选中己方生物时的操作提示条（含逃跑按钮） */}
            {selectedBoardCard && selectedBoardCard.owner === 'player' && isPlayerTurn && state.phase === 'MAIN' && (
              <div
                style={{
                  background: '#eadcc0',
                  border: '1.5px solid #8a7356',
                  borderRadius: 8,
                  padding: '8px 10px',
                  fontSize: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  已选中：{selectedBoardCard.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>
                  可直接点击红色目标攻击，或点击绿色空格移动。
                </div>
                <button
                  className="btn-storybook"
                  style={{ padding: '4px 8px', fontSize: 11.5 }}
                  onClick={() => {
                    if (selectedBoardCard.isSelf) {
                      if (!window.confirm('警告：让代表“自己”的卡牌逃跑将进入弃牌区并直接判负！确定吗？')) return;
                    }
                    sfx.playClick();
                    setState(escapeCreature(state, selectedBoardCard.uid));
                    setSelectedBoardUid(null);
                  }}
                >
                  💨 逃跑（移入弃牌区）
                </button>
              </div>
            )}

            {/* 多目标事件确认栏（如事件6：至多选3张燃烧2） */}
            {pendingAction?.kind === 'EVENT_TARGET' && (
              <div
                style={{
                  background: '#f7e5c6',
                  border: '2px solid #c4573b',
                  borderRadius: 8,
                  padding: 8,
                  fontSize: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700, color: '#9e2b16' }}>
                  🎯 为【{pendingAction.card.name}】选择目标（已选 {pendingAction.selectedTargets.length}/{pendingAction.maxTargets}）
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {pendingAction.maxTargets > 1 && (
                    <button
                      className="btn-storybook btn-sage"
                      style={{ flex: 1, padding: '5px 8px', fontSize: 12 }}
                      disabled={pendingAction.selectedTargets.length === 0}
                      onClick={() => {
                        setPendingAction({
                          kind: 'EVENT_PAY',
                          card: pendingAction.card,
                          targetUids: pendingAction.selectedTargets,
                        });
                      }}
                    >
                      确认目标
                    </button>
                  )}
                  <button
                    className="btn-storybook"
                    style={{ padding: '5px 8px', fontSize: 12 }}
                    onClick={() => setPendingAction(null)}
                  >
                    取消
                  </button>
                </div>
              </div>
            )}

            {pendingAction?.kind === 'SUMMON_CELL' && (
              <div
                style={{
                  background: '#f7e9c4',
                  border: '2px solid #c99b32',
                  borderRadius: 8,
                  padding: 8,
                  fontSize: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>✨ 点击金色格子征召【{pendingAction.card.name}】</span>
                <button
                  className="btn-storybook"
                  style={{ padding: '2px 9px', fontSize: 11, whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={() => setPendingAction(null)}
                >
                  取消
                </button>
              </div>
            )}
          </div>

          {/* LIFO 堆叠面板 */}
          {state.stack.length > 0 && (
            <div className="parchment-panel" style={{ padding: 10, borderColor: '#4a7b9d' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 13, color: '#1f4966', marginBottom: 4 }}>
                📚 LIFO 效果堆叠
              </div>
              {state.stack.map((item, i) => (
                <div
                  key={item.id}
                  style={{
                    fontSize: 11.5,
                    background: '#e3EEF4',
                    padding: '4px 7px',
                    borderRadius: 6,
                    marginTop: 4,
                    border: '1px solid #4a7b9d',
                  }}
                >
                  #{i + 1} {item.label} — {item.description}
                </div>
              ))}
            </div>
          )}

          {/* 战斗日志 */}
          <div
            className="parchment-panel"
            style={{
              flex: 1,
              minHeight: 0,
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Swords size={14} /> 战局纪要
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11.5, lineHeight: 1.45 }}>
              {state.logs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '4px 6px',
                    borderRadius: 6,
                    background:
                      log.tone === 'warning'
                        ? '#f5d7cf'
                        : log.tone === 'element'
                          ? '#f7ebcc'
                          : log.tone === 'event'
                            ? '#e4efe3'
                            : 'rgba(42,33,29,0.05)',
                    borderLeft: `3px solid ${
                      log.tone === 'warning'
                        ? '#c4462c'
                        : log.tone === 'element'
                          ? '#d9a441'
                          : log.tone === 'event'
                            ? '#5e8a58'
                            : '#8e8477'
                    }`,
                  }}
                >
                  <span style={{ opacity: 0.6, marginRight: 4 }}>[T{log.turn}]</span>
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 底部：玩家区域（牌组/保留/弃牌） + 小丑牌/炉石弧形手牌扇 */}
      <footer
        style={{
          position: 'relative',
          zIndex: 20,
          height: 174,
          flexShrink: 0,
          padding: '0 18px 10px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          background: 'linear-gradient(0deg, rgba(28,20,16,0.92) 0%, rgba(28,20,16,0.45) 75%, transparent 100%)',
        }}
      >
        {/* 左下：牌组 DE & 保留区 EX */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', paddingBottom: 6 }}>
          <div
            style={{
              position: 'relative',
              width: 78,
              height: 98,
              borderRadius: 10,
              background: 'linear-gradient(155deg, #523b2e, #2f221b)',
              border: '2.5px solid #d9a441',
              color: '#f7eed7',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 0 #1c1410, 0 8px 16px rgba(0,0,0,0.45)',
            }}
          >
            {renderFloatingFXFor('player-deck')}
            <div style={{ fontSize: 10, opacity: 0.8 }}>牌组 DE</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 26, color: state.player.deck.length < 6 ? '#ff8b70' : '#f5d98e' }}>
              {state.player.deck.length}
            </div>
            <div style={{ fontSize: 9, opacity: 0.7 }}>每回合抽3</div>
          </div>

          <button
            className="btn-storybook"
            style={{
              width: 74,
              height: 98,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: 4,
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ title: '己方保留区 (EX)', cards: state.player.reserve });
            }}
          >
            <span style={{ fontSize: 10 }}>保留 EX</span>
            <span style={{ fontSize: 22, fontWeight: 900 }}>{state.player.reserve.length}</span>
            <span style={{ fontSize: 9, color: 'var(--ink-soft)' }}>点击查看</span>
          </button>
        </div>

        {/* 中央：小丑牌 + 炉石传说弧形手牌扇 */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end',
            height: '100%',
            paddingBottom: 2,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            {state.player.hand.map((card, idx) => {
              const total = state.player.hand.length;
              const mid = (total - 1) / 2;
              const offset = idx - mid;
              const rot = offset * Math.min(2.2, 13 / Math.max(total, 1));
              const arcY = Math.abs(offset) * Math.abs(offset) * 0.9;
              const isHov = hoveredHandIdx === idx;
              const overlap = total > 8 ? -38 : total > 6 ? -24 : -10;

              const affordable = canAffordCard(state, 'player', card);
              const playableNow =
                isPlayerTurn &&
                affordable &&
                ((card.type === '生物' && !card.keywords.includes('备品')) ||
                  (card.type === '事件' &&
                    state.phase === 'MAIN' &&
                    ALL_TEMPLATES[card.templateId]?.eventTargetType !== 'reaction_attack'));

              // 相邻卡牌轻柔让位（小丑牌细节）
              let shiftX = 0;
              if (hoveredHandIdx !== null && hoveredHandIdx !== idx) {
                shiftX = idx < hoveredHandIdx ? -18 : 18;
              }

              return (
                <div
                  key={card.uid}
                  style={{
                    marginLeft: idx === 0 ? 0 : overlap,
                    transform: isHov
                      ? `translateY(-44px) scale(1.18) rotate(0deg)`
                      : `translateX(${shiftX}px) translateY(${arcY}px) rotate(${rot}deg)`,
                    zIndex: isHov ? 55 : idx + 1,
                    transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    transformOrigin: 'bottom center',
                  }}
                  onMouseEnter={() => {
                    setHoveredHandIdx(idx);
                    setHoveredCard(card);
                    sfx.playHover(idx);
                  }}
                  onMouseLeave={() => {
                    setHoveredHandIdx(null);
                    setHoveredCard(null);
                  }}
                >
                  <CardView
                    card={card}
                    size="hand"
                    canAct={playableNow}
                    selected={
                      pendingAction !== null &&
                      'card' in pendingAction &&
                      pendingAction.card.uid === card.uid
                    }
                    onClick={() => handleHandCardClick(card)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* 右下：弃牌区 DR & 除外区 */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', paddingBottom: 6 }}>
          <button
            className="btn-storybook"
            style={{
              width: 76,
              height: 98,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: 4,
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ title: '己方弃牌区 (DR)', cards: state.player.discard });
            }}
          >
            <span style={{ fontSize: 10 }}>弃牌 DR</span>
            <span style={{ fontSize: 22, fontWeight: 900 }}>{state.player.discard.length}</span>
            <span style={{ fontSize: 9, color: 'var(--ink-soft)' }}>
              {state.player.graveyardCostElements.length > 0
                ? `费用:${state.player.graveyardCostElements.join('')}`
                : '点击查看'}
            </span>
          </button>

          <button
            className="btn-storybook"
            style={{
              width: 64,
              height: 98,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: 4,
              background: 'linear-gradient(180deg, #dfd4c3, #c4b59f)',
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ title: '除外区（已撕毁）', cards: state.player.exiled });
            }}
          >
            <span style={{ fontSize: 10 }}>除外</span>
            <span style={{ fontSize: 20, fontWeight: 900 }}>{state.player.exiled.length}</span>
            <Shield size={12} opacity={0.6} />
          </button>
        </div>
      </footer>

      {/* 顶部浮提示 Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 62,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 120,
            background: '#2a211d',
            color: '#f7e7b4',
            border: '2px solid #d9a441',
            borderRadius: 999,
            padding: '7px 18px',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          }}
        >
          {toast}
        </div>
      )}

      {/* 炉石传说动态瞄准箭 */}
      {dragAim && (
        <TargetArrow
          from={dragAim.from}
          to={dragAim.to}
          mode={dragAim.hoveredMove ? 'move' : 'attack'}
          preview={activePreview}
        />
      )}

      {/* ======================== 各类弹窗 ======================== */}
      {state.phase === 'PREP' && (
        <PrepModal
          deck={state.player.deck}
          onConfirm={(fixedUids) => {
            setState(finishPrepPhase(state, fixedUids));
          }}
        />
      )}

      {pendingAction?.kind === 'SUMMON_PAY' && (
        <PaymentModal
          state={state}
          cardToPlay={pendingAction.card}
          title={`征召【${pendingAction.card.name}】`}
          onCancel={() => setPendingAction(null)}
          onConfirm={(payUids) => {
            const res = summonCreature(
              state,
              'player',
              pendingAction.card.uid,
              pendingAction.dest,
              payUids
            );
            if (res.ok) {
              sfx.playPlace();
              triggerCardAnim(pendingAction.card.uid, 'anim-summon', 420);
              setState(res.state);
              setPendingAction(null);
            } else {
              showToast(res.error ?? '征召失败');
            }
          }}
        />
      )}

      {pendingAction?.kind === 'EVENT_PAY' && (
        <PaymentModal
          state={state}
          cardToPlay={pendingAction.card}
          title={`发动事件【${pendingAction.card.name}】`}
          onCancel={() => setPendingAction(null)}
          onConfirm={(payUids) => {
            const res = playEventCard(state, 'player', pendingAction.card.uid, payUids, {
              targetUids: pendingAction.targetUids,
              chosenElement: pendingAction.chosenElement,
              scryPlayerOrder: pendingAction.scryPlayerOrder,
              scryEnemyOrder: pendingAction.scryEnemyOrder,
              swapHandUids: pendingAction.swapHandUids,
              swapReserveUids: pendingAction.swapReserveUids,
            });
            if (res.ok) {
              sfx.playEvent();
              pendingAction.targetUids?.forEach((tid) => spawnFX(tid, '事件生效!', 'info'));
              setState(res.state);
              setPendingAction(null);
            } else {
              showToast(res.error ?? '事件发动失败');
            }
          }}
        />
      )}

      {pendingAction?.kind === 'EVENT_SCRY' && (
        <ScryModal
          playerTop={state.player.deck.slice(0, 3)}
          enemyTop={state.enemy.deck.slice(0, 3)}
          onCancel={() => setPendingAction(null)}
          onConfirm={(pOrder, eOrder) => {
            const res = playEventCard(state, 'player', pendingAction.card.uid, [], {
              scryPlayerOrder: pOrder,
              scryEnemyOrder: eOrder,
            });
            if (res.ok) {
              sfx.playEvent();
              setState(res.state);
            }
            setPendingAction(null);
          }}
        />
      )}

      {pendingAction?.kind === 'EVENT_SWAP' && (
        <SwapReserveModal
          hand={state.player.hand}
          reserve={state.player.reserve}
          excludeUid={pendingAction.card.uid}
          onCancel={() => setPendingAction(null)}
          onConfirm={(hUids, rUids) => {
            setPendingAction({
              kind: 'EVENT_PAY',
              card: pendingAction.card,
              swapHandUids: hUids,
              swapReserveUids: rUids,
            });
          }}
        />
      )}

      {pendingAction?.kind === 'EVENT_ELEM' && (
        <ElementPickModal
          discard={state.player.discard}
          onCancel={() => setPendingAction(null)}
          onConfirm={(el) => {
            setPendingAction({
              kind: 'EVENT_PAY',
              card: pendingAction.card,
              chosenElement: el,
            });
          }}
        />
      )}

      {state.reactionWindow?.active && (
        <ReactionModal
          state={state}
          onPass={() => {
            const res = passReactionWindow(state);
            sfx.playAttack(res.relation);
            setState(res.state);
          }}
          onCounter={(evtUid, payUids, newTargetUid) => {
            const res = playReactionEvent3(state, evtUid, payUids, newTargetUid);
            if (res.ok) {
              sfx.playEvent();
              spawnFX(newTargetUid, '水镜援护 · 强壮+1!', 'buff');
              setState(res.state);
            } else {
              showToast(res.error ?? '无法响应');
            }
          }}
        />
      )}

      {showRules && <RulesCompendiumModal onClose={() => setShowRules(false)} />}
      {inspectZone && (
        <ZoneInspectModal
          title={inspectZone.title}
          cards={inspectZone.cards}
          onClose={() => setInspectZone(null)}
        />
      )}

      {/* 胜负结算绘本弹窗 */}
      {state.phase === 'GAME_OVER' && state.winner && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 130,
          }}
        >
          <div
            className="parchment-panel"
            style={{
              width: 'min(480px, 92vw)',
              padding: '28px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div style={{ fontSize: 44 }}>{state.winner === 'player' ? '🏆' : '🍂'}</div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 28 }}>
              {state.winner === 'player' ? '绘本凯旋 · 你获胜了！' : '旅途暂歇 · 你落败了'}
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
              {state.winReason}
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
              <button
                className="btn-storybook"
                style={{ padding: '10px 20px', fontSize: 14 }}
                onClick={() => setScreen('TITLE')}
              >
                更换对手
              </button>
              <button
                className="btn-storybook btn-terracotta"
                style={{ padding: '10px 24px', fontSize: 15 }}
                onClick={() => startBattle(state.opponentId)}
              >
                再来一局 ⚔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

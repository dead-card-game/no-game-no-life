import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CardInstance,
  CombatPreview,
  ElementType,
  GameState,
  GridPos,
  OpponentId,
  PlayerId,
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
import { TernaryDial } from './components/TernaryDial';
import { CardSigil, ElementGlyph, KeywordGlyph, UIGlyph } from './components/Glyphs';
import type { UIGlyphId } from './components/Glyphs';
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
import { DioramaGame } from './diorama/DioramaGame';
import type { WorldProgress } from './diorama/DioramaGame';
import { SettingsModal, StartScreen } from './components/StartScreen';
import type { SaveSummary } from './components/StartScreen';

const SAVE_KEY = 'ngnl_world_save_v1';

const DEFAULT_PROGRESS: WorldProgress = {
  defeatedBosses: [],
  collectedCardIds: ['p_bio1', 'p_bio3', 'p_bio4'],
  discoveredRoots: ['crown', 'ward'],
  verifiedRoots: [],
  openedChests: [],
  switchSolved: false,
  gateOpen: false,
};

function readSavedProgress(): WorldProgress | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

type PendingAction =
  | { kind: 'SUMMON_CELL'; card: CardInstance }
  | { kind: 'SUMMON_PAY'; card: CardInstance; dest: GridPos }
  | { kind: 'EVENT_TARGET'; card: CardInstance; maxTargets: number; selectedTargets: string[] }
  | {
      kind: 'EVENT_PAY';
      card: CardInstance;
      targetUids?: string[];
      chosenElement?: ElementType;
      scryPlayerOrder?: string[];
      scryEnemyOrder?: string[];
      swapHandUids?: string[];
      swapReserveUids?: string[];
    }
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

interface SymbolicFX {
  id: string;
  targetKey: string;
  icon: UIGlyphId;
  value?: number;
  signed?: 'minus' | 'plus' | 'times' | null;
  tone: 'damage' | 'super' | 'zero' | 'buff' | 'mill' | 'info';
}

interface SymbolicLog {
  id: string;
  turn: number;
  actor: PlayerId;
  action: UIGlyphId;
  cardTemplateId?: string;
  value?: number;
  tone: 'normal' | 'combat' | 'element' | 'event' | 'warning';
}

export default function App() {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [screen, setScreen] = useState<'START' | 'EXPLORE' | 'TITLE' | 'BATTLE'>('START');
  const [worldProgress, setWorldProgress] = useState<WorldProgress>(() => readSavedProgress() ?? DEFAULT_PROGRESS);
  const [savedSnapshot, setSavedSnapshot] = useState<WorldProgress | null>(() => readSavedProgress());
  const [showSettings, setShowSettings] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(6);
  const [selectedOpponent, setSelectedOpponent] = useState<OpponentId>('boss1');
  const [state, setState] = useState<GameState>(() => createInitialGame('boss1'));

  const [selectedBoardUid, setSelectedBoardUid] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [dragAim, setDragAim] = useState<DragAim | null>(null);
  const [hoveredCard, setHoveredCard] = useState<CardInstance | null>(null);
  const [inspectedCard, setInspectedCard] = useState<CardInstance | null>(null);
  const [hoveredHandIdx, setHoveredHandIdx] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [inspectZone, setInspectZone] = useState<{ icon: UIGlyphId; cards: CardInstance[] } | null>(null);
  const [muted, setMuted] = useState(false);
  const [toastIcon, setToastIcon] = useState<{ icon: UIGlyphId; value?: number } | null>(null);

  const [animMap, setAnimMap] = useState<Record<string, string>>({});
  const [boardShake, setBoardShake] = useState(false);
  const [floatingFX, setFloatingFX] = useState<SymbolicFX[]>([]);
  const [symLogs, setSymLogs] = useState<SymbolicLog[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const pushSymLog = useCallback(
    (
      turn: number,
      actor: PlayerId,
      action: UIGlyphId,
      tone: SymbolicLog['tone'] = 'normal',
      cardTemplateId?: string,
      value?: number
    ) => {
      setSymLogs((prev) => [
        { id: nextUid('sl'), turn, actor, action, cardTemplateId, value, tone },
        ...prev.slice(0, 35),
      ]);
    },
    []
  );

  const showToast = useCallback((icon: UIGlyphId, value?: number) => {
    setToastIcon({ icon, value });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastIcon(null), 1800);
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

  const spawnFX = useCallback(
    (
      targetKey: string,
      icon: UIGlyphId,
      tone: SymbolicFX['tone'],
      value?: number,
      signed: SymbolicFX['signed'] = null
    ) => {
      const id = nextUid('fx');
      setFloatingFX((prev) => [...prev, { id, targetKey, icon, value, signed, tone }]);
      window.setTimeout(() => {
        setFloatingFX((prev) => prev.filter((f) => f.id !== id));
      }, 1100);
    },
    []
  );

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
    setSymLogs([]);
    setScreen('BATTLE');
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    sfx.muted = nextMuted;
    setMuted(nextMuted);
  };

  const handleChangeVolume = (lvl: number) => {
    sfx.volumeLevel = lvl;
    sfx.muted = false;
    setMuted(false);
    setVolumeLevel(lvl);
  };

  const handleSaveProgress = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(worldProgress));
      setSavedSnapshot(worldProgress);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleLoadProgress = () => {
    const loaded = readSavedProgress();
    if (loaded) {
      setWorldProgress(loaded);
      setSavedSnapshot(loaded);
      setScreen('EXPLORE');
    }
  };

  const handleEraseSave = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setSavedSnapshot(null);
  };

  const saveSummary: SaveSummary = {
    exists: savedSnapshot !== null,
    collectedCount: savedSnapshot?.collectedCardIds.length ?? 0,
    verifiedCount: savedSnapshot?.verifiedRoots.length ?? 0,
    defeatedCount: savedSnapshot?.defeatedBosses.length ?? 0,
  };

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

  const activePreview: CombatPreview | null = useMemo(() => {
    if (!dragAim || !dragAim.hoveredTarget) return null;
    return computeCombatPreview(state, dragAim.attackerUid, dragAim.hoveredTarget);
  }, [state, dragAim]);

  useEffect(() => {
    if (state.phase === 'GAME_OVER' && state.winner) {
      sfx.playFanfare(state.winner === 'player');
      if (state.winner === 'player') {
        const bossReward = state.opponentId === 'boss1' ? 'e1_boss' : 'e2_boss';
        setWorldProgress((prev) => ({
          ...prev,
          defeatedBosses: prev.defeatedBosses.includes(state.opponentId)
            ? prev.defeatedBosses
            : [...prev.defeatedBosses, state.opponentId],
          collectedCardIds: prev.collectedCardIds.includes(bossReward)
            ? prev.collectedCardIds
            : [...prev.collectedCardIds, bossReward],
        }));
      }
    }
  }, [state.phase, state.winner, state.opponentId]);

  // ======================== 玩家攻击 / 移动执行 ========================
  const executePlayerAttack = useCallback(
    (attackerUid: string, targetUid: string | 'DIRECT') => {
      const attackerCard = findBoardCard(state, attackerUid)?.card;
      const res = declareAttack(state, attackerUid, targetUid);
      triggerCardAnim(attackerUid, 'anim-lunge-up', 420);
      sfx.playAttack(res.relation);

      if (targetUid === 'DIRECT') {
        triggerBoardShake();
        spawnFX('enemy-deck', 'direct', 'mill', res.actualDamage, 'minus');
        pushSymLog(state.turn, 'player', 'direct', 'combat', attackerCard?.templateId, res.actualDamage);
      } else {
        triggerCardAnim(targetUid, 'anim-hit', 400);
        if (res.relation === 'strong') {
          triggerBoardShake();
          spawnFX(targetUid, 'sword', 'super', res.actualDamage, 'minus');
          pushSymLog(state.turn, 'player', 'sword', 'element', attackerCard?.templateId, res.actualDamage);
        } else if (res.relation === 'weak') {
          spawnFX(targetUid, 'cancel', 'zero', 0);
          pushSymLog(state.turn, 'player', 'sword', 'normal', attackerCard?.templateId, 0);
        } else {
          spawnFX(targetUid, 'sword', 'damage', res.actualDamage, 'minus');
          pushSymLog(state.turn, 'player', 'sword', 'combat', attackerCard?.templateId, res.actualDamage);
        }
      }

      setState(res.state);
      setSelectedBoardUid(null);
    },
    [state, triggerCardAnim, triggerBoardShake, spawnFX, pushSymLog]
  );

  const executePlayerMove = useCallback(
    (cardUid: string, dest: GridPos) => {
      const card = findBoardCard(state, cardUid)?.card;
      const res = moveCreature(state, cardUid, dest);
      if (res.ok) {
        sfx.playPickup();
        pushSymLog(state.turn, 'player', 'move', 'normal', card?.templateId);
        setState(res.state);
        setSelectedBoardUid(null);
      }
    },
    [state, pushSymLog]
  );

  // ======================== 全局拖拽瞄准监听 ========================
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
          const atkCard = findBoardCard(state, action.attackerUid)?.card;
          const res = declareAttack(state, action.attackerUid, action.targetUid);
          triggerCardAnim(action.attackerUid, 'anim-lunge-down', 420);
          if (!res.openedReaction) {
            sfx.playAttack(res.relation);
            if (action.targetUid === 'DIRECT') {
              triggerBoardShake();
              spawnFX('player-deck', 'direct', 'mill', res.actualDamage, 'minus');
              pushSymLog(state.turn, 'enemy', 'direct', 'warning', atkCard?.templateId, res.actualDamage);
            } else {
              triggerCardAnim(action.targetUid, 'anim-hit', 400);
              if (res.relation === 'strong') {
                triggerBoardShake();
                spawnFX(action.targetUid, 'sword', 'super', res.actualDamage, 'minus');
              } else if (res.relation === 'weak') {
                spawnFX(action.targetUid, 'cancel', 'zero', 0);
              } else {
                spawnFX(action.targetUid, 'sword', 'damage', res.actualDamage, 'minus');
              }
              pushSymLog(state.turn, 'enemy', 'sword', 'combat', atkCard?.templateId, res.actualDamage);
            }
          } else {
            sfx.playEvent();
          }
          setState(res.state);
          break;
        }
        case 'PLAY_EVENT': {
          const evtCard = state.enemy.hand.find((c) => c.uid === action.cardUid);
          const res = playEventCard(state, 'enemy', action.cardUid, action.paymentUids, {
            targetUids: action.targetUids,
          });
          if (res.ok) {
            sfx.playEvent();
            if (action.targetUids?.[0]) {
              spawnFX(action.targetUids[0], 'event', 'info');
            }
            pushSymLog(state.turn, 'enemy', 'event', 'event', evtCard?.templateId);
            setState(res.state);
          } else {
            setState(advanceToSummonPhase(state));
          }
          break;
        }
        case 'MOVE': {
          const mvCard = findBoardCard(state, action.cardUid)?.card;
          const res = moveCreature(state, action.cardUid, action.dest);
          if (res.ok) {
            sfx.playPickup();
            pushSymLog(state.turn, 'enemy', 'move', 'normal', mvCard?.templateId);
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
          const sumCard = state.enemy.hand.find((c) => c.uid === action.cardUid);
          const res = summonCreature(state, 'enemy', action.cardUid, action.dest, action.paymentUids);
          if (res.ok) {
            sfx.playPlace();
            triggerCardAnim(action.cardUid, 'anim-summon', 400);
            pushSymLog(state.turn, 'enemy', 'summon', 'event', sumCard?.templateId);
            setState(res.state);
          } else {
            setState(endCurrentTurn(state));
          }
          break;
        }
        case 'END_TURN': {
          sfx.playClick();
          pushSymLog(state.turn, 'enemy', 'end_turn', 'normal');
          setState(endCurrentTurn(state));
          break;
        }
      }
    }, 760);

    return () => window.clearTimeout(timer);
  }, [screen, state, triggerCardAnim, triggerBoardShake, spawnFX, pushSymLog]);

  // ======================== 手牌点击处理 ========================
  const handleHandCardClick = (card: CardInstance) => {
    if (state.activePlayer !== 'player' || state.phase === 'PREP' || state.phase === 'GAME_OVER') {
      return;
    }

    if (card.type === '生物') {
      if (card.keywords.includes('备品')) {
        showToast('cancel');
        return;
      }
      if (!canAffordCard(state, 'player', card)) {
        showToast('mana', card.mana);
        return;
      }
      const cells = getValidSummonCells(state.player);
      if (cells.length === 0) {
        showToast('board');
        return;
      }
      sfx.playPickup();
      setSelectedBoardUid(null);
      setPendingAction({ kind: 'SUMMON_CELL', card });
      return;
    }

    if (state.phase !== 'MAIN') {
      showToast('cancel');
      return;
    }

    const tpl = ALL_TEMPLATES[card.templateId];
    if (tpl?.eventTargetType === 'reaction_attack') {
      showToast('stack');
      return;
    }

    if (!canAffordCard(state, 'player', card)) {
      showToast('mana', card.mana);
      return;
    }

    if (card.templateId === 'p_evt9') {
      const uniqueElems = new Set(state.player.discard.map((c) => c.element));
      if (uniqueElems.size < 5) {
        showToast('discard', 5);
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
        showToast('reserve');
        return;
      }
      sfx.playPickup();
      setPendingAction({ kind: 'EVENT_SWAP', card });
      return;
    }

    if (tpl?.eventTargetType === 'any_creature' || tpl?.eventTargetType === 'multi_3_creatures') {
      const allUnits = [...getAllBoardCards(state.player), ...getAllBoardCards(state.enemy)];
      if (allUnits.length === 0) {
        showToast('target');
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

    sfx.playPickup();
    if (card.mana <= 0) {
      const res = playEventCard(state, 'player', card.uid, []);
      if (res.ok) {
        sfx.playEvent();
        pushSymLog(state.turn, 'player', 'event', 'event', card.templateId);
        setState(res.state);
      }
    } else {
      setPendingAction({ kind: 'EVENT_PAY', card });
    }
  };

  const handleBoardCardClick = (card: CardInstance) => {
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
            spawnFX(nextTargets[0], 'event', 'info');
            pushSymLog(state.turn, 'player', 'event', 'event', pendingAction.card.templateId);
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

    if (selectedBoardUid && card.owner === 'enemy' && validAttackTargets.includes(card.uid)) {
      executePlayerAttack(selectedBoardUid, card.uid);
      return;
    }

    if (card.owner === 'player') {
      sfx.playClick();
      setPendingAction(null);
      setSelectedBoardUid((prev) => (prev === card.uid ? null : card.uid));
    }
  };

  const handlePlayerCellClick = (row: number, col: number) => {
    if (pendingAction?.kind === 'SUMMON_CELL') {
      const ok = validSummonCells.some((c) => c.row === row && c.col === col);
      if (!ok) {
        showToast('cancel');
        return;
      }
      sfx.playClick();
      if (pendingAction.card.mana <= 0) {
        const res = summonCreature(state, 'player', pendingAction.card.uid, { row, col }, []);
        if (res.ok) {
          sfx.playPlace();
          triggerCardAnim(pendingAction.card.uid, 'anim-summon', 400);
          pushSymLog(state.turn, 'player', 'summon', 'event', pendingAction.card.templateId);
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
            padding: '3px 8px',
            borderRadius: 10,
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
                      : f.tone === 'buff'
                        ? '#5e8a58'
                        : '#d14b32',
            color: f.tone === 'super' ? '#2a211d' : '#fffaf0',
            boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <UIGlyph id={f.icon} size={16} />
          {f.value !== undefined && (
            <TernaryDial
              value={f.value}
              size={22}
              fill={f.tone === 'super' ? '#b83b24' : '#fff3cf'}
              stroke={f.tone === 'super' ? '#2a211d' : '#fffaf0'}
              signed={f.signed}
              minRings={f.value >= 3 ? 2 : 1}
            />
          )}
        </div>
      ));

  // ======================== 零文字本体论开始界面（NO GAME, NO LIFE） ========================
  if (screen === 'START') {
    return (
      <>
        <StartScreen
          saveSummary={saveSummary}
          onContinue={() => {
            const loaded = readSavedProgress();
            if (loaded) setWorldProgress(loaded);
            setScreen('EXPLORE');
          }}
          onNewGame={() => {
            setWorldProgress(DEFAULT_PROGRESS);
            setScreen('EXPLORE');
          }}
          onOpenSettings={() => setShowSettings(true)}
          onOpenCardArena={() => setScreen('TITLE')}
          onOpenCodex={() => setShowRules(true)}
        />
        {showSettings && (
          <SettingsModal
            volumeLevel={volumeLevel}
            muted={muted}
            saveSummary={saveSummary}
            canSaveNow={false}
            onChangeVolume={handleChangeVolume}
            onToggleMute={toggleMute}
            onLoad={handleLoadProgress}
            onEraseSave={handleEraseSave}
            onClose={() => setShowSettings(false)}
          />
        )}
        {showRules && <RulesCompendiumModal onClose={() => setShowRules(false)} />}
      </>
    );
  }

  // ======================== 2.5D 立体箱庭探索模式（探索解谜 + 收集 + 触发卡牌战） ========================
  if (screen === 'EXPLORE') {
    return (
      <>
        <DioramaGame
          progress={worldProgress}
          onUpdateProgress={(updater) => setWorldProgress((prev) => updater(prev))}
          onStartBossBattle={(bossId) => startBattle(bossId)}
          onSwitchToCardGame={() => setScreen('TITLE')}
          onOpenSettings={() => setShowSettings(true)}
          onReturnToStart={() => setScreen('START')}
        />
        {showSettings && (
          <SettingsModal
            volumeLevel={volumeLevel}
            muted={muted}
            saveSummary={saveSummary}
            canSaveNow={true}
            onChangeVolume={handleChangeVolume}
            onToggleMute={toggleMute}
            onSave={handleSaveProgress}
            onLoad={handleLoadProgress}
            onEraseSave={handleEraseSave}
            onClose={() => setShowSettings(false)}
          />
        )}
      </>
    );
  }

  // ======================== 零文字标题选关界面 ========================
  if (screen === 'TITLE') {
    return (
      <div
        className="storybook-bg"
        style={{
          width: '100vw',
          height: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: isMobile ? 'flex-start' : 'center',
          padding: isMobile ? 12 : 24,
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div
          className="parchment-panel"
          style={{
            position: 'relative',
            zIndex: 5,
            width: 'min(860px, 96vw)',
            padding: isMobile ? '18px 16px' : '28px 32px',
            display: 'flex',
            flexDirection: 'column',
            gap: isMobile ? 14 : 22,
            margin: 'auto 0',
          }}
        >
          {/* 顶部象形徽记标题 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 14,
                  background: '#e7dac0',
                  border: '2.5px solid #2a211d',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CardSigil templateId="p_bio1" size={28} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <TernaryDial value={5} size={36} fill="#c4573b" outerFill="#d9a441" minRings={2} />
                <UIGlyph id="board" size={32} color="#2a211d" />
                <TernaryDial value={3} size={36} fill="#5e8a58" outerFill="#d9a441" minRings={2} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn-storybook btn-sage"
                style={{ padding: '9px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  sfx.playClick();
                  setScreen('EXPLORE');
                }}
              >
                <UIGlyph id="board" size={20} color="#fffaf0" />
                <UIGlyph id="move" size={18} color="#fffaf0" />
              </button>
              <button
                className="btn-storybook"
                style={{ padding: '9px 16px', display: 'flex', alignItems: 'center', gap: 8 }}
                onClick={() => {
                  sfx.playClick();
                  setShowRules(true);
                }}
              >
                <UIGlyph id="codex" size={22} />
                <ElementGlyph element="火" size={20} />
                <TernaryDial value={5} size={22} fill="#d9a441" minRings={2} />
              </button>
            </div>
          </div>

          {/* 两位 Boss 对手卡片（纯立绘 + 象形特征符号） */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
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
                    alignItems: 'center',
                    gap: 16,
                    padding: 16,
                    borderRadius: 14,
                    border: active ? '3.5px solid #b84a32' : '2px solid #8c7b6b',
                    background: active ? '#fbf2dc' : '#f3e8cf',
                    cursor: 'pointer',
                    boxShadow: active ? '0 5px 0 #2a211d' : '0 2px 0 rgba(42,33,29,0.25)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <img
                    src={opp.avatar}
                    alt=""
                    style={{
                      width: 104,
                      height: 104,
                      borderRadius: 12,
                      objectFit: 'cover',
                      border: '2.5px solid #2a211d',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CardSigil templateId={oid === 'boss1' ? 'e1_boss' : 'e2_boss'} size={24} />
                      <KeywordGlyph id="代表" size={20} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {oid === 'boss1' ? (
                        <>
                          <ElementGlyph element="光" size={22} />
                          <ElementGlyph element="暗" size={22} />
                          <KeywordGlyph id="嘲讽" size={22} />
                          <UIGlyph id="draw" size={22} />
                        </>
                      ) : (
                        <>
                          <KeywordGlyph id="中毒" size={22} />
                          <KeywordGlyph id="燃烧" size={22} />
                          <KeywordGlyph id="冻结" size={22} />
                          <KeywordGlyph id="虚弱" size={22} />
                          <KeywordGlyph id="引唤" size={22} />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 四枚零文字核心规则象形石板 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 10,
              background: '#eadcc0',
              borderRadius: 12,
              padding: '14px 16px',
              border: '1.5px solid #9c8a75',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <KeywordGlyph id="代表" size={20} />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="discard" size={20} />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="leaf_fall" size={20} color="#b83b24" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <UIGlyph id="hand" size={20} />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="mana" size={20} color="#2c3d55" />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="summon" size={20} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <ElementGlyph element="火" size={20} />
              <UIGlyph id="sword" size={18} />
              <ElementGlyph element="草" size={20} />
              <TernaryDial value={2} size={22} fill="#d9a441" signed="times" minRings={1} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <UIGlyph id="direct" size={20} color="#c4573b" />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="deck" size={20} />
              <UIGlyph id="arrow_r" size={16} />
              <UIGlyph id="discard" size={20} />
            </div>
          </div>

          {/* 开始按钮 */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              className="btn-storybook btn-terracotta"
              style={{ padding: '14px 48px', display: 'flex', alignItems: 'center', gap: 12 }}
              onClick={() => startBattle(selectedOpponent)}
            >
              <UIGlyph id="sword" size={26} color="#fffaf0" />
              <UIGlyph id="play" size={26} color="#fffaf0" />
            </button>
          </div>
        </div>

        {showRules && <RulesCompendiumModal onClose={() => setShowRules(false)} />}
      </div>
    );
  }

  // ======================== 零文字主战棋牌桌界面 ========================
  const isPlayerTurn = state.activePlayer === 'player' && state.phase !== 'GAME_OVER' && state.phase !== 'PREP';
  const selectedBoardCard = selectedBoardUid ? findBoardCard(state, selectedBoardUid)?.card : null;
  const enemyBoardEmpty = getAllBoardCards(state.enemy).length === 0;
  const showDirectBanner = isPlayerTurn && state.phase === 'MAIN' && validAttackTargets.includes('DIRECT');

  return (
    <div
      className={`storybook-bg ${boardShake ? 'anim-board-shake' : ''}`}
      style={{
        width: '100vw',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* 顶部零文字 HUD */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          height: isMobile ? 42 : 46,
          flexShrink: 0,
          padding: isMobile ? '0 8px' : '0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(180deg, rgba(42,33,29,0.92), rgba(42,33,29,0.72))',
          borderBottom: '2px solid #8a7356',
          color: '#f7eed7',
          gap: isMobile ? 4 : 10,
        }}
      >
        {/* 对手头像与三进制资源盘 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 12 }}>
          <img
            src={OPPONENTS[state.opponentId].avatar}
            alt=""
            style={{
              width: isMobile ? 28 : 34,
              height: isMobile ? 28 : 34,
              borderRadius: 7,
              objectFit: 'cover',
              border: '2px solid #d9a441',
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 12 }}>
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <UIGlyph id="deck" size={isMobile ? 14 : 16} color="#f5d98e" />
              <TernaryDial value={state.enemy.deck.length} size={isMobile ? 19 : 22} fill="#f5d98e" stroke="#f5d98e" emptyFill="rgba(255,255,255,0.16)" minRings={3} />
              {renderFloatingFXFor('enemy-deck')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <UIGlyph id="hand" size={isMobile ? 14 : 16} color="#d8cbb4" />
              <TernaryDial value={state.enemy.hand.length} size={isMobile ? 19 : 22} fill="#d8cbb4" stroke="#d8cbb4" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
            </span>
            <span
              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
              onClick={() => setInspectZone({ icon: 'discard', cards: state.enemy.discard })}
            >
              <UIGlyph id="discard" size={isMobile ? 14 : 16} color="#e69a82" />
              <TernaryDial value={state.enemy.discard.length} size={isMobile ? 19 : 22} fill="#e69a82" stroke="#e69a82" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
            </span>
          </div>
        </div>

        {/* 中央回合与阶段符号丝带 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: isMobile ? 5 : 10,
            background: isPlayerTurn ? 'rgba(94, 138, 88, 0.35)' : 'rgba(196, 87, 59, 0.35)',
            border: `1.5px solid ${isPlayerTurn ? '#8fd186' : '#e38368'}`,
            borderRadius: 999,
            padding: isMobile ? '2px 9px' : '4px 16px',
          }}
        >
          <UIGlyph id={state.activePlayer === 'player' ? 'turn_sun' : 'turn_moon'} size={isMobile ? 15 : 18} color={isPlayerTurn ? '#d6f5c9' : '#ffd5c7'} />
          <TernaryDial
            value={state.turn}
            size={isMobile ? 20 : 24}
            fill={isPlayerTurn ? '#d6f5c9' : '#ffd5c7'}
            stroke="#f7eed7"
            emptyFill="rgba(255,255,255,0.16)"
            minRings={2}
          />
          <UIGlyph
            id={state.phase === 'MAIN' ? 'sword' : state.phase === 'SUMMON' ? 'summon' : 'end_turn'}
            size={isMobile ? 15 : 18}
            color="#f5d98e"
          />
        </div>

        {/* 右侧工具图标 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 7 }}>
          <button
            className="btn-storybook"
            style={{ padding: isMobile ? '4px 7px' : '5px 10px', display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={() => {
              sfx.playClick();
              setShowRules(true);
            }}
          >
            <UIGlyph id="codex" size={isMobile ? 15 : 16} />
            {!isMobile && <ElementGlyph element="火" size={15} />}
          </button>
          <button
            className="btn-storybook"
            style={{ padding: isMobile ? '4px 7px' : '5px 9px', display: 'flex', alignItems: 'center' }}
            onClick={toggleMute}
          >
            <UIGlyph id={muted ? 'sound_off' : 'sound_on'} size={isMobile ? 15 : 16} />
          </button>
          <button
            className="btn-storybook"
            style={{ padding: isMobile ? '4px 7px' : '5px 9px', display: 'flex', alignItems: 'center' }}
            onClick={() => setScreen('TITLE')}
          >
            <UIGlyph id="home" size={isMobile ? 15 : 16} />
          </button>
        </div>
      </header>

      {/* 主体：桌面端三栏 | 移动端单栏全宽 5×3 双战场 */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          minHeight: 0,
          display: isMobile ? 'flex' : 'grid',
          flexDirection: isMobile ? 'column' : undefined,
          gridTemplateColumns: isMobile ? undefined : '236px 1fr 240px',
          gap: isMobile ? 0 : 10,
          padding: isMobile ? '4px 4px 0' : '8px 12px 0',
        }}
      >
        {/* 左侧（仅桌面端）：悬浮放大卡面检视器 / 零文字操作图示 */}
        {!isMobile && (
          <aside style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {hoveredCard ? (
            <CardView card={hoveredCard} size="preview" />
          ) : (
            <div
              style={{
                width: 204,
                padding: 16,
                borderRadius: 12,
                background: 'rgba(42, 33, 29, 0.45)',
                border: '1.5px dashed rgba(244, 236, 216, 0.35)',
                color: '#dfd3bc',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <UIGlyph id="hand" size={20} color="#f2cf7c" />
                <UIGlyph id="arrow_r" size={16} />
                <UIGlyph id="mana" size={20} color="#8bb9cf" />
                <UIGlyph id="arrow_r" size={16} />
                <UIGlyph id="summon" size={20} color="#9de394" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <UIGlyph id="creature" size={20} color="#9de394" />
                <UIGlyph id="arrow_r" size={16} />
                <UIGlyph id="sword" size={20} color="#e69a82" />
                <UIGlyph id="move" size={20} color="#9de394" />
              </div>
              {state.diceRoll && (
                <div
                  style={{
                    paddingTop: 10,
                    borderTop: '1px solid rgba(255,255,255,0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <UIGlyph id="dice" size={18} color="#f5d98e" />
                  <TernaryDial value={state.diceRoll.playerRoll} size={24} fill="#9de394" stroke="#f5d98e" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
                  <UIGlyph id="sword" size={14} color="#d8cbb4" />
                  <TernaryDial value={state.diceRoll.enemyRoll} size={24} fill="#e69a82" stroke="#f5d98e" emptyFill="rgba(255,255,255,0.16)" minRings={2} />
                </div>
              )}
            </div>
          )}
          </aside>
        )}

        {/* 中央：5×3 敌方战场 + 战场边界 + 5×3 己方战场 */}
        <main
          style={{
            flex: isMobile ? 1 : undefined,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: isMobile ? 3 : 4,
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
                  background: 'rgba(196, 71, 45, 0.76)',
                  border: '3px dashed #ffe08a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  color: '#fffaf0',
                  cursor: 'pointer',
                }}
              >
                <UIGlyph id="direct" size={34} color="#ffe08a" />
                <UIGlyph id="arrow_r" size={24} />
                <UIGlyph id="deck" size={34} />
                <UIGlyph id="arrow_r" size={24} />
                <UIGlyph id="discard" size={34} />
              </div>
            )}

            {[0, 1, 2].map((r) => {
              const isFront = enemyFrontline === r;
              return (
                <div key={`e-row-${r}`} style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 3 : 6 }}>
                  <div style={{ width: isMobile ? 16 : 24, display: 'flex', justifyContent: 'center' }}>
                    {isFront ? (
                      <KeywordGlyph id="前线" size={isMobile ? 14 : 20} color="#ff9d7e" />
                    ) : (
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(244,236,216,0.22)', display: 'block' }} />
                    )}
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
                          width: isMobile ? 'min(74px, calc((100vw - 42px) / 5))' : 'clamp(82px, 7.6vw, 108px)',
                          height: isMobile ? 'clamp(50px, 9.2dvh, 78px)' : 'clamp(74px, 10.6vh, 102px)',
                          borderRadius: isMobile ? 8 : 10,
                          border: isFront
                            ? '1.5px solid rgba(235, 134, 102, 0.55)'
                            : '1.5px dashed rgba(244, 236, 216, 0.2)',
                          background: isFront ? 'rgba(186, 74, 50, 0.14)' : 'rgba(28, 22, 18, 0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          padding: isMobile ? 1 : 2,
                        }}
                      >
                        {card && (
                          <>
                            <CardView
                              card={card}
                              size="board"
                              compactBoard={isMobile}
                              selected={isEventChosen}
                              isTargetable={isAtkTarget || isEventTarget}
                              animClass={animMap[card.uid] ?? ''}
                              onClick={() => handleBoardCardClick(card)}
                              onMouseEnter={() => !isMobile && setHoveredCard(card)}
                              onMouseLeave={() => !isMobile && setHoveredCard(null)}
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

          {/* 中央手绘战场边界线（零文字） */}
          <div style={{ width: '100%', maxWidth: 620, display: 'flex', alignItems: 'center', gap: 10, padding: '2px 0' }}>
            <div style={{ flex: 1, height: 2, background: 'linear-gradient(90deg, transparent, #d9a441, transparent)' }} />
            <svg width="20" height="14" viewBox="0 0 20 14">
              <polygon points="10,1 19,7 10,13 1,7" fill="#d9a441" stroke="#2a211d" strokeWidth="1.5" />
            </svg>
            <div style={{ flex: 1, height: 2, background: 'linear-gradient(90deg, transparent, #d9a441, transparent)' }} />
          </div>

          {/* 己方 5×3 网格 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[0, 1, 2].map((r) => {
              const isFront = playerFrontline === r;
              return (
                <div key={`p-row-${r}`} style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 3 : 6 }}>
                  <div style={{ width: isMobile ? 16 : 24, display: 'flex', justifyContent: 'center' }}>
                    {isFront ? (
                      <KeywordGlyph id="前线" size={isMobile ? 14 : 20} color="#9de394" />
                    ) : (
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(244,236,216,0.22)', display: 'block' }} />
                    )}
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
                          width: isMobile ? 'min(74px, calc((100vw - 42px) / 5))' : 'clamp(82px, 7.6vw, 108px)',
                          height: isMobile ? 'clamp(50px, 9.2dvh, 78px)' : 'clamp(74px, 10.6vh, 102px)',
                          borderRadius: isMobile ? 8 : 10,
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
                          padding: isMobile ? 1 : 2,
                        }}
                      >
                        {!card && isValidSummon && <UIGlyph id="summon" size={isMobile ? 20 : 26} color="#ffe599" />}
                        {!card && isValidMove && <UIGlyph id="move" size={isMobile ? 20 : 26} color="#c4f5bd" />}
                        {card && (
                          <>
                            <CardView
                              card={card}
                              size="board"
                              compactBoard={isMobile}
                              selected={selectedBoardUid === card.uid || isEventChosen}
                              canAct={canUnitAct}
                              isTargetable={isEventTarget}
                              animClass={animMap[card.uid] ?? ''}
                              onClick={() => handleBoardCardClick(card)}
                              onPointerDown={(e) => handleBoardPointerDown(e, card)}
                              onMouseEnter={() => !isMobile && setHoveredCard(card)}
                              onMouseLeave={() => !isMobile && setHoveredCard(null)}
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

        {/* 右侧（仅桌面端）：阶段钮 / 逃跑 / LIFO堆叠 / 纯象形战局纪要 */}
        {!isMobile && (
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, paddingBottom: 6 }}>
          <div className="parchment-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {isPlayerTurn && state.phase === 'MAIN' && (
              <button
                className="btn-storybook"
                style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onClick={() => {
                  sfx.playClick();
                  setSelectedBoardUid(null);
                  setPendingAction(null);
                  setState(advanceToSummonPhase(state));
                }}
              >
                <UIGlyph id="arrow_r" size={18} />
                <UIGlyph id="summon" size={22} />
              </button>
            )}

            <button
              className={`btn-storybook ${isPlayerTurn ? 'btn-terracotta' : ''}`}
              disabled={!isPlayerTurn}
              style={{ padding: '12px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              onClick={() => {
                sfx.playClick();
                setSelectedBoardUid(null);
                setPendingAction(null);
                pushSymLog(state.turn, 'player', 'end_turn', 'normal');
                setState(endCurrentTurn(state));
              }}
            >
              <UIGlyph id="end_turn" size={24} color={isPlayerTurn ? '#fffaf0' : '#2a211d'} />
              <UIGlyph id="arrow_r" size={18} color={isPlayerTurn ? '#fffaf0' : '#2a211d'} />
            </button>

            {selectedBoardCard && selectedBoardCard.owner === 'player' && isPlayerTurn && state.phase === 'MAIN' && (
              <div
                style={{
                  background: '#eadcc0',
                  border: '1.5px solid #8a7356',
                  borderRadius: 8,
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <CardSigil templateId={selectedBoardCard.templateId} size={18} />
                <button
                  className="btn-storybook"
                  style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 4 }}
                  onClick={() => {
                    sfx.playClick();
                    pushSymLog(state.turn, 'player', 'escape', 'warning', selectedBoardCard.templateId);
                    setState(escapeCreature(state, selectedBoardCard.uid));
                    setSelectedBoardUid(null);
                  }}
                >
                  <UIGlyph id="escape" size={16} />
                  <UIGlyph id="discard" size={15} />
                </button>
              </div>
            )}

            {pendingAction?.kind === 'EVENT_TARGET' && (
              <div
                style={{
                  background: '#f7e5c6',
                  border: '2px solid #c4573b',
                  borderRadius: 8,
                  padding: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <UIGlyph id="target" size={18} color="#9e2b16" />
                  <TernaryDial value={pendingAction.selectedTargets.length} size={20} fill="#c4573b" minRings={1} />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {pendingAction.maxTargets > 1 && (
                    <button
                      className="btn-storybook btn-sage"
                      style={{ padding: '5px 10px' }}
                      disabled={pendingAction.selectedTargets.length === 0}
                      onClick={() =>
                        setPendingAction({
                          kind: 'EVENT_PAY',
                          card: pendingAction.card,
                          targetUids: pendingAction.selectedTargets,
                        })
                      }
                    >
                      <UIGlyph id="check" size={16} color="#fffaf0" />
                    </button>
                  )}
                  <button className="btn-storybook" style={{ padding: '5px 9px' }} onClick={() => setPendingAction(null)}>
                    <UIGlyph id="cancel" size={16} />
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
                  padding: '6px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UIGlyph id="summon" size={18} color="#9e6d12" />
                  <CardSigil templateId={pendingAction.card.templateId} size={16} />
                </div>
                <button className="btn-storybook" style={{ padding: '4px 8px' }} onClick={() => setPendingAction(null)}>
                  <UIGlyph id="cancel" size={15} />
                </button>
              </div>
            )}
          </div>

          {/* 纯象形战局纪要 */}
          <div
            className="parchment-panel"
            style={{
              flex: 1,
              minHeight: 0,
              padding: '10px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 4, borderBottom: '1px dashed #b8a88e' }}>
              <UIGlyph id="stack" size={16} />
              <UIGlyph id="sword" size={16} />
              <UIGlyph id="codex" size={16} />
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
              {symLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 7,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 5,
                    background:
                      log.tone === 'warning'
                        ? '#f5d7cf'
                        : log.tone === 'element'
                          ? '#f7ebcc'
                          : log.tone === 'event'
                            ? '#e4efe3'
                            : 'rgba(42,33,29,0.06)',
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <TernaryDial value={log.turn} size={16} fill="#594b42" minRings={1} />
                    <UIGlyph id={log.actor === 'player' ? 'turn_sun' : 'turn_moon'} size={14} />
                    <UIGlyph id={log.action} size={15} />
                    {log.cardTemplateId && <CardSigil templateId={log.cardTemplateId} size={14} />}
                  </div>
                  {log.value !== undefined && (
                    <TernaryDial value={log.value} size={18} fill="#c4573b" minRings={log.value >= 3 ? 2 : 1} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
        )}
      </div>

      {/* 移动端专属操作条（牌组/保留/弃牌 + 选中生物检视/逃跑 + 阶段/结束回合大钮） */}
      {isMobile && (
        <div
          style={{
            position: 'relative',
            zIndex: 22,
            height: 44,
            flexShrink: 0,
            padding: '0 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            background: 'rgba(32, 24, 19, 0.88)',
            borderTop: '1.5px solid #8a7356',
          }}
        >
          {/* 己方精简区域盘 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <UIGlyph id="deck" size={14} color="#f5d98e" />
              <TernaryDial value={state.player.deck.length} size={20} fill="#f5d98e" stroke="#f7eed7" emptyFill="rgba(255,255,255,0.14)" minRings={3} />
              {renderFloatingFXFor('player-deck')}
            </span>
            <button
              className="btn-storybook"
              style={{ padding: '2px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}
              onClick={() => {
                sfx.playClick();
                setInspectZone({ icon: 'reserve', cards: state.player.reserve });
              }}
            >
              <UIGlyph id="reserve" size={13} />
              <TernaryDial value={state.player.reserve.length} size={17} fill="#5e8a58" minRings={2} />
            </button>
            <button
              className="btn-storybook"
              style={{ padding: '2px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}
              onClick={() => {
                sfx.playClick();
                setInspectZone({ icon: 'discard', cards: state.player.discard });
              }}
            >
              <UIGlyph id="discard" size={13} />
              <TernaryDial value={state.player.discard.length} size={17} fill="#c4573b" minRings={2} />
            </button>
          </div>

          {/* 上下文动作（检视/逃跑/取消/确认） */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {selectedBoardCard && (
              <button
                className="btn-storybook"
                style={{ padding: '4px 7px', display: 'inline-flex', alignItems: 'center' }}
                onClick={() => setInspectedCard(selectedBoardCard)}
              >
                <UIGlyph id="eye" size={15} />
              </button>
            )}
            {selectedBoardCard && selectedBoardCard.owner === 'player' && isPlayerTurn && state.phase === 'MAIN' && (
              <button
                className="btn-storybook"
                style={{ padding: '4px 7px', display: 'inline-flex', alignItems: 'center' }}
                onClick={() => {
                  sfx.playClick();
                  pushSymLog(state.turn, 'player', 'escape', 'warning', selectedBoardCard.templateId);
                  setState(escapeCreature(state, selectedBoardCard.uid));
                  setSelectedBoardUid(null);
                }}
              >
                <UIGlyph id="escape" size={15} />
              </button>
            )}
            {pendingAction?.kind === 'EVENT_TARGET' && pendingAction.maxTargets > 1 && (
              <button
                className="btn-storybook btn-sage"
                style={{ padding: '4px 8px' }}
                disabled={pendingAction.selectedTargets.length === 0}
                onClick={() =>
                  setPendingAction({
                    kind: 'EVENT_PAY',
                    card: pendingAction.card,
                    targetUids: pendingAction.selectedTargets,
                  })
                }
              >
                <UIGlyph id="check" size={15} color="#fffaf0" />
              </button>
            )}
            {(pendingAction?.kind === 'SUMMON_CELL' || pendingAction?.kind === 'EVENT_TARGET') && (
              <button className="btn-storybook" style={{ padding: '4px 7px' }} onClick={() => setPendingAction(null)}>
                <UIGlyph id="cancel" size={15} />
              </button>
            )}
          </div>

          {/* 拇指区：进征召 & 结束回合 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {isPlayerTurn && state.phase === 'MAIN' && (
              <button
                className="btn-storybook"
                style={{ padding: '5px 9px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                onClick={() => {
                  sfx.playClick();
                  setSelectedBoardUid(null);
                  setPendingAction(null);
                  setState(advanceToSummonPhase(state));
                }}
              >
                <UIGlyph id="summon" size={16} />
              </button>
            )}
            <button
              className={`btn-storybook ${isPlayerTurn ? 'btn-terracotta' : ''}`}
              disabled={!isPlayerTurn}
              style={{ padding: '5px 12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => {
                sfx.playClick();
                setSelectedBoardUid(null);
                setPendingAction(null);
                pushSymLog(state.turn, 'player', 'end_turn', 'normal');
                setState(endCurrentTurn(state));
              }}
            >
              <UIGlyph id="end_turn" size={17} color={isPlayerTurn ? '#fffaf0' : '#2a211d'} />
              <UIGlyph id="arrow_r" size={14} color={isPlayerTurn ? '#fffaf0' : '#2a211d'} />
            </button>
          </div>
        </div>
      )}

      {/* 底部：桌面端左右区域+弧形手牌扇 | 移动端横向顺滑触控手牌槽 */}
      <footer
        style={{
          position: 'relative',
          zIndex: 20,
          height: isMobile ? 132 : 174,
          flexShrink: 0,
          padding: isMobile ? '4px 8px 6px' : '0 18px 10px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          background: 'linear-gradient(0deg, rgba(28,20,16,0.94) 0%, rgba(28,20,16,0.52) 78%, transparent 100%)',
        }}
      >
        {/* 左下（仅桌面端）：牌组 DE & 保留区 EX */}
        {!isMobile && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', paddingBottom: 6 }}>
          <div
            style={{
              position: 'relative',
              width: 74,
              height: 96,
              borderRadius: 10,
              background: 'linear-gradient(155deg, #523b2e, #2f221b)',
              border: '2.5px solid #d9a441',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: '0 4px 0 #1c1410, 0 8px 16px rgba(0,0,0,0.45)',
            }}
          >
            {renderFloatingFXFor('player-deck')}
            <UIGlyph id="deck" size={22} color="#f5d98e" />
            <TernaryDial
              value={state.player.deck.length}
              size={38}
              fill={state.player.deck.length < 6 ? '#ff8b70' : '#f5d98e'}
              outerFill="#d9a441"
              stroke="#f7eed7"
              emptyFill="rgba(255,255,255,0.14)"
              minRings={3}
            />
          </div>

          <button
            className="btn-storybook"
            style={{
              width: 72,
              height: 96,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: 4,
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ icon: 'reserve', cards: state.player.reserve });
            }}
          >
            <UIGlyph id="reserve" size={22} />
            <TernaryDial value={state.player.reserve.length} size={34} fill="#5e8a58" minRings={2} />
          </button>
          </div>
        )}

        {/* 中央：桌面端弧形手牌扇 / 移动端横滑手牌槽 */}
        <div
          className={isMobile ? 'mobile-hand-scroll' : undefined}
          style={{
            flex: 1,
            display: 'flex',
            justifyContent: isMobile ? 'flex-start' : 'center',
            alignItems: 'flex-end',
            height: '100%',
            paddingBottom: 2,
            paddingLeft: isMobile ? 4 : 0,
            paddingRight: isMobile ? 4 : 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: isMobile ? 'flex-start' : 'center', gap: isMobile ? 6 : 0, margin: isMobile ? '0 auto' : undefined }}>
            {state.player.hand.map((card, idx) => {
              const total = state.player.hand.length;
              const mid = (total - 1) / 2;
              const offset = idx - mid;
              const rot = isMobile ? 0 : offset * Math.min(2.2, 13 / Math.max(total, 1));
              const arcY = isMobile ? 0 : Math.abs(offset) * Math.abs(offset) * 0.9;
              const isHov = !isMobile && hoveredHandIdx === idx;
              const overlap = isMobile ? 0 : total > 8 ? -38 : total > 6 ? -24 : -10;

              const affordable = canAffordCard(state, 'player', card);
              const playableNow =
                isPlayerTurn &&
                affordable &&
                ((card.type === '生物' && !card.keywords.includes('备品')) ||
                  (card.type === '事件' &&
                    state.phase === 'MAIN' &&
                    ALL_TEMPLATES[card.templateId]?.eventTargetType !== 'reaction_attack'));

              let shiftX = 0;
              if (!isMobile && hoveredHandIdx !== null && hoveredHandIdx !== idx) {
                shiftX = idx < hoveredHandIdx ? -18 : 18;
              }

              const isCardSelected =
                pendingAction !== null && 'card' in pendingAction && pendingAction.card.uid === card.uid;

              return (
                <div
                  key={card.uid}
                  style={{
                    flexShrink: 0,
                    marginLeft: idx === 0 ? 0 : overlap,
                    transform: isHov
                      ? `translateY(-44px) scale(1.18) rotate(0deg)`
                      : isMobile && isCardSelected
                        ? `translateY(-8px)`
                        : `translateX(${shiftX}px) translateY(${arcY}px) rotate(${rot}deg)`,
                    zIndex: isHov ? 55 : idx + 1,
                    transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    transformOrigin: 'bottom center',
                  }}
                  onMouseEnter={() => {
                    if (isMobile) return;
                    setHoveredHandIdx(idx);
                    setHoveredCard(card);
                    sfx.playHover(idx);
                  }}
                  onMouseLeave={() => {
                    if (isMobile) return;
                    setHoveredHandIdx(null);
                    setHoveredCard(null);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setInspectedCard(card);
                  }}
                >
                  <CardView
                    card={card}
                    size={isMobile ? 'hand-mobile' : 'hand'}
                    canAct={playableNow}
                    selected={isCardSelected}
                    onClick={() => handleHandCardClick(card)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* 右下（仅桌面端）：弃牌区 DR & 除外区 */}
        {!isMobile && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', paddingBottom: 6 }}>
          <button
            className="btn-storybook"
            style={{
              width: 72,
              height: 96,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: 4,
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ icon: 'discard', cards: state.player.discard });
            }}
          >
            <UIGlyph id="discard" size={22} />
            <TernaryDial value={state.player.discard.length} size={34} fill="#c4573b" minRings={2} />
          </button>

          <button
            className="btn-storybook"
            style={{
              width: 64,
              height: 96,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: 4,
              background: 'linear-gradient(180deg, #dfd4c3, #c4b59f)',
            }}
            onClick={() => {
              sfx.playClick();
              setInspectZone({ icon: 'exile', cards: state.player.exiled });
            }}
          >
            <UIGlyph id="exile" size={20} />
            <TernaryDial value={state.player.exiled.length} size={30} fill="#5f4b6b" minRings={2} />
          </button>
          </div>
        )}
      </footer>

      {/* 移动端长按/点击放大检视浮层 */}
      {inspectedCard && (
        <div
          onClick={() => setInspectedCard(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.72)',
            backdropFilter: 'blur(3px)',
            zIndex: 140,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CardView card={inspectedCard} size="preview" />
        </div>
      )}

      {/* 顶部零文字轻提示 */}
      {toastIcon && (
        <div
          style={{
            position: 'fixed',
            top: 58,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 120,
            background: '#2a211d',
            color: '#f7e7b4',
            border: '2px solid #d9a441',
            borderRadius: 999,
            padding: '6px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          }}
        >
          <UIGlyph id="warning" size={18} color="#f5d98e" />
          <UIGlyph id={toastIcon.icon} size={18} color="#f7e7b4" />
          {toastIcon.value !== undefined && (
            <TernaryDial value={toastIcon.value} size={22} fill="#f5d98e" stroke="#f5d98e" minRings={2} />
          )}
        </div>
      )}

      {/* 动态贝塞尔瞄准箭 */}
      {dragAim && (
        <TargetArrow
          from={dragAim.from}
          to={dragAim.to}
          mode={dragAim.hoveredMove ? 'move' : 'attack'}
          preview={activePreview}
        />
      )}

      {/* 零文字弹窗集合 */}
      {state.phase === 'PREP' && (
        <PrepModal
          deck={state.player.deck}
          onConfirm={(fixedUids) => {
            const next = finishPrepPhase(state, fixedUids);
            setState(next);
            pushSymLog(1, next.firstPlayer, 'dice', 'event', undefined, next.diceRoll?.playerRoll);
          }}
        />
      )}

      {pendingAction?.kind === 'SUMMON_PAY' && (
        <PaymentModal
          state={state}
          cardToPlay={pendingAction.card}
          onCancel={() => setPendingAction(null)}
          onConfirm={(payUids) => {
            const res = summonCreature(state, 'player', pendingAction.card.uid, pendingAction.dest, payUids);
            if (res.ok) {
              sfx.playPlace();
              triggerCardAnim(pendingAction.card.uid, 'anim-summon', 420);
              pushSymLog(state.turn, 'player', 'summon', 'event', pendingAction.card.templateId);
              setState(res.state);
              setPendingAction(null);
            } else {
              showToast('mana', pendingAction.card.mana);
            }
          }}
        />
      )}

      {pendingAction?.kind === 'EVENT_PAY' && (
        <PaymentModal
          state={state}
          cardToPlay={pendingAction.card}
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
              pendingAction.targetUids?.forEach((tid) => spawnFX(tid, 'event', 'info'));
              pushSymLog(state.turn, 'player', 'event', 'event', pendingAction.card.templateId);
              setState(res.state);
              setPendingAction(null);
            } else {
              showToast('mana', pendingAction.card.mana);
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
              pushSymLog(state.turn, 'player', 'eye', 'event', pendingAction.card.templateId);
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
              spawnFX(newTargetUid, 'stack', 'buff', 1, 'plus');
              pushSymLog(state.turn, 'player', 'stack', 'event', 'p_evt3');
              setState(res.state);
            } else {
              showToast('mana', 1);
            }
          }}
        />
      )}

      {showRules && <RulesCompendiumModal onClose={() => setShowRules(false)} />}
      {inspectZone && (
        <ZoneInspectModal icon={inspectZone.icon} cards={inspectZone.cards} onClose={() => setInspectZone(null)} />
      )}

      {/* 零文字胜负结算弹窗 */}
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
              width: 'min(380px, 90vw)',
              padding: '32px 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 22,
            }}
          >
            <UIGlyph
              id={state.winner === 'player' ? 'trophy' : 'leaf_fall'}
              size={64}
              color={state.winner === 'player' ? '#c99b32' : '#9c4b36'}
            />
            <div style={{ display: 'flex', gap: 16 }}>
              <button
                className="btn-storybook"
                style={{ padding: '12px 24px', display: 'flex', alignItems: 'center' }}
                onClick={() => setScreen('EXPLORE')}
              >
                <UIGlyph id="board" size={24} />
              </button>
              <button
                className="btn-storybook btn-terracotta"
                style={{ padding: '12px 32px', display: 'flex', alignItems: 'center' }}
                onClick={() => startBattle(state.opponentId)}
              >
                <UIGlyph id="refresh" size={24} color="#fffaf0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

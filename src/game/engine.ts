import type {
  CardInstance,
  CombatPreview,
  ElementType,
  GameState,
  GridPos,
  LogEntry,
  OpponentId,
  PendingAttack,
  PlayerId,
  PlayerState,
} from './types';
import { ALL_TEMPLATES, OPPONENTS, PLAYER_DECK_LIST, PLAYER_RESERVE_LIST } from './cards';
import { getElementRelation } from './elements';

let uidSeq = 1;
export function nextUid(prefix = 'c'): string {
  return `${prefix}_${uidSeq++}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createCardInstance(templateId: string, owner: PlayerId): CardInstance {
  const tpl = ALL_TEMPLATES[templateId];
  if (!tpl) {
    throw new Error(`Unknown card template: ${templateId}`);
  }
  return {
    uid: nextUid(owner === 'player' ? 'p' : 'e'),
    templateId: tpl.id,
    owner,
    sheetCode: tpl.sheetCode,
    name: tpl.name,
    type: tpl.type,
    baseAttack: tpl.attack ?? 0,
    attackMod: 0,
    maxHp: tpl.maxHp ?? 0,
    hp: tpl.maxHp ?? 0,
    mana: tpl.mana,
    element: tpl.element,
    rarity: tpl.rarity,
    effectText: tpl.effectText,
    costEffectText: tpl.costEffectText,
    keywords: [...tpl.keywords],
    isSelf: Boolean(tpl.isSelf),
    art: tpl.art,
    statuses: {},
    hasAttacked: false,
    hasMoved: false,
    hasUsedEffect: false,
  };
}

export function emptyGrid(): (CardInstance | null)[][] {
  return [
    [null, null, null, null, null],
    [null, null, null, null, null],
    [null, null, null, null, null],
  ];
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function getPlayer(state: GameState, id: PlayerId): PlayerState {
  return id === 'player' ? state.player : state.enemy;
}

export function getOpponentId(id: PlayerId): PlayerId {
  return id === 'player' ? 'enemy' : 'player';
}

export function addLog(
  state: GameState,
  text: string,
  tone: LogEntry['tone'] = 'normal'
): void {
  state.logs.unshift({
    id: nextUid('log'),
    turn: state.turn,
    text,
    tone,
  });
  if (state.logs.length > 60) {
    state.logs.length = 60;
  }
}

export function createInitialGame(opponentId: OpponentId = 'boss1'): GameState {
  const opp = OPPONENTS[opponentId];
  const playerDeck = PLAYER_DECK_LIST.map((id) => createCardInstance(id, 'player'));
  const playerReserve = PLAYER_RESERVE_LIST.map((id) => createCardInstance(id, 'player'));
  const enemyDeck = opp.deckList.map((id) => createCardInstance(id, 'enemy'));
  const enemyReserve = opp.reserveList.map((id) => createCardInstance(id, 'enemy'));

  const state: GameState = {
    turn: 1,
    activePlayer: 'player',
    firstPlayer: 'player',
    phase: 'PREP',
    opponentId,
    player: {
      id: 'player',
      name: '旅人（你）',
      title: '绘本牌手',
      deck: playerDeck,
      reserve: playerReserve,
      hand: [],
      discard: [],
      exiled: [],
      grid: emptyGrid(),
      graveyardCostElements: [],
    },
    enemy: {
      id: 'enemy',
      name: opp.name,
      title: opp.title,
      deck: enemyDeck,
      reserve: enemyReserve,
      hand: [],
      discard: [],
      exiled: [],
      grid: emptyGrid(),
      graveyardCostElements: [],
    },
    stack: [],
    reactionWindow: null,
    winner: null,
    winReason: null,
    diceRoll: null,
    logs: [],
    drawCountPerTurn: 3,
  };

  addLog(state, `对局准备：你可以从牌组中选择至多 6 张牌固定在牌组顶部，随后洗切其余卡牌并抽取 6 张起始手牌。`, 'event');
  return state;
}

/**
 * 完成开局准备：固定玩家选择的至多6张牌在牌组顶，洗切其余牌，各抽6张，掷D6决定先手
 */
export function finishPrepPhase(state: GameState, fixedUids: string[]): GameState {
  const next = cloneState(state);
  const chosenSet = new Set(fixedUids.slice(0, 6));

  const fixed = next.player.deck.filter((c) => chosenSet.has(c.uid));
  const rest = shuffle(next.player.deck.filter((c) => !chosenSet.has(c.uid)));
  next.player.deck = [...fixed, ...rest];

  // 对手也做合理开局整理：如果敌对1在牌组，尽量保证不卡手
  next.enemy.deck = shuffle(next.enemy.deck);

  // 各抽6张作为起始手牌
  for (let i = 0; i < 6; i++) {
    const pc = next.player.deck.shift();
    if (pc) next.player.hand.push(pc);
    const ec = next.enemy.deck.shift();
    if (ec) next.enemy.hand.push(ec);
  }

  // 掷 D6 决定先手
  let pRoll = 1 + Math.floor(Math.random() * 6);
  let eRoll = 1 + Math.floor(Math.random() * 6);
  while (pRoll === eRoll) {
    pRoll = 1 + Math.floor(Math.random() * 6);
    eRoll = 1 + Math.floor(Math.random() * 6);
  }

  const first: PlayerId = pRoll > eRoll ? 'player' : 'enemy';
  next.firstPlayer = first;
  next.activePlayer = first;
  next.diceRoll = {
    playerRoll: pRoll,
    enemyRoll: eRoll,
    faces: 6,
    label: first === 'player' ? '你赢得先手！' : `${next.enemy.name} 先手！`,
  };

  addLog(
    next,
    `掷骰判定先手：你掷出 ${pRoll}，对手掷出 ${eRoll} —— ${first === 'player' ? '你' : next.enemy.name}先手！`,
    'event'
  );

  // 先手第一回合直接进入主要阶段（已抽起始6张，按标准开局先手首回合也执行抽牌或直接进主阶段；这里按规则进入抽牌阶段，但首回合起始已有6张，为了节奏流畅先手第1回合直接进MAIN，之后每回合先DRAW再MAIN）
  next.phase = 'MAIN';
  addLog(next, `第 1 回合 · ${first === 'player' ? '你的' : '对手的'}主要阶段开始。`, 'normal');
  return next;
}

// ======================== 战场与前线计算 ========================

export function getAllBoardCards(p: PlayerState): CardInstance[] {
  const res: CardInstance[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const card = p.grid[r][c];
      if (card) res.push(card);
    }
  }
  return res;
}

export function findBoardCard(
  state: GameState,
  uid: string
): { card: CardInstance; owner: PlayerId; pos: GridPos } | null {
  for (const owner of ['player', 'enemy'] as PlayerId[]) {
    const p = getPlayer(state, owner);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const card = p.grid[r][c];
        if (card && card.uid === uid) {
          return { card, owner, pos: { row: r, col: c } };
        }
      }
    }
  }
  return null;
}

/**
 * 规则 4.4：己方最靠近对方且存在卡牌的一排称为“前线”
 * Player: row 0 最靠近对方，row 2 最靠后 -> 返回最小有牌行号
 * Enemy:  row 2 最靠近对方，row 0 最靠后 -> 返回最大有牌行号
 */
export function getFrontlineRow(p: PlayerState): number | null {
  if (p.id === 'player') {
    for (let r = 0; r < 3; r++) {
      if (p.grid[r].some((c) => c !== null)) return r;
    }
    return null;
  } else {
    for (let r = 2; r >= 0; r--) {
      if (p.grid[r].some((c) => c !== null)) return r;
    }
    return null;
  }
}

export function isOnFrontline(p: PlayerState, card: CardInstance): boolean {
  if (!card.pos) return false;
  const fl = getFrontlineRow(p);
  return fl !== null && card.pos.row === fl;
}

/**
 * 规则 4.2：放置新生物卡时，须与己方战场已有卡牌相邻（若战场为空则可放置任意格）
 */
export function getValidSummonCells(p: PlayerState): GridPos[] {
  const existing = getAllBoardCards(p);
  const cells: GridPos[] = [];
  if (existing.length === 0) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        cells.push({ row: r, col: c });
      }
    }
    return cells;
  }
  const seen = new Set<string>();
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const card of existing) {
    if (!card.pos) continue;
    for (const [dr, dc] of dirs) {
      const nr = card.pos.row + dr;
      const nc = card.pos.col + dc;
      if (nr >= 0 && nr < 3 && nc >= 0 && nc < 5 && !p.grid[nr][nc]) {
        const key = `${nr},${nc}`;
        if (!seen.has(key)) {
          seen.add(key);
          cells.push({ row: nr, col: nc });
        }
      }
    }
  }
  return cells;
}

export function isIncapacitated(card: CardInstance): boolean {
  return (card.statuses.freeze ?? 0) > 0 || (card.statuses.stun ?? 0) > 0;
}

/**
 * 规则 6.4：移动至相邻空白格；位于己方前线的卡牌不能向前移动；移动后不能攻击
 */
export function getValidMoveCells(state: GameState, cardUid: string): GridPos[] {
  const found = findBoardCard(state, cardUid);
  if (!found) return [];
  const { card, owner, pos } = found;
  if (owner !== state.activePlayer || state.phase !== 'MAIN') return [];
  if (card.hasMoved || card.hasAttacked) return [];
  if (isIncapacitated(card)) return [];
  if (card.keywords.includes('固定')) return [];

  const p = getPlayer(state, owner);
  const onFront = isOnFrontline(p, card);
  const forwardDr = owner === 'player' ? -1 : 1;

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const res: GridPos[] = [];
  for (const [dr, dc] of dirs) {
    if (onFront && dr === forwardDr) continue; // 前线不能向前移动
    const nr = pos.row + dr;
    const nc = pos.col + dc;
    if (nr >= 0 && nr < 3 && nc >= 0 && nc < 5 && !p.grid[nr][nc]) {
      res.push({ row: nr, col: nc });
    }
  }
  return res;
}

export function getEffectiveBaseAttack(card: CardInstance): number {
  const raw =
    card.baseAttack +
    card.attackMod +
    (card.statuses.strong ?? 0) -
    (card.statuses.weak ?? 0);
  return Math.max(0, raw);
}

/**
 * 规则 6.3 + 嘲讽 + 偷袭：返回可攻击的敌方卡牌 uid 列表，或 ['DIRECT']
 */
export function getValidAttackTargets(
  state: GameState,
  attackerUid: string
): (string | 'DIRECT')[] {
  const found = findBoardCard(state, attackerUid);
  if (!found) return [];
  const { card, owner } = found;
  if (owner !== state.activePlayer || state.phase !== 'MAIN') return [];
  if (card.hasAttacked || card.hasMoved) return [];
  if (isIncapacitated(card)) return [];
  if (card.keywords.includes('守备')) return [];

  // 若己方存在“怒火”单位且尚未攻击，优先允许怒火单位攻击（这里温和提示而不锁死UI，或者严格检查）
  const myPlayer = getPlayer(state, owner);
  const oppPlayer = getPlayer(state, getOpponentId(owner));
  const enemyBoard = getAllBoardCards(oppPlayer);

  if (enemyBoard.length === 0) {
    return ['DIRECT'];
  }

  const enemyFrontRow = getFrontlineRow(oppPlayer)!;
  const enemyFrontCards = enemyBoard.filter((c) => c.pos?.row === enemyFrontRow);
  const tauntCards = enemyFrontCards.filter((c) => c.keywords.includes('嘲讽'));

  const targets = new Set<string>();
  if (tauntCards.length > 0) {
    tauntCards.forEach((c) => targets.add(c.uid));
  } else {
    enemyFrontCards.forEach((c) => targets.add(c.uid));
  }

  // 偷袭：如果不位于前线，可以攻击对方不处于前线的卡牌
  if (card.keywords.includes('偷袭') && !isOnFrontline(myPlayer, card)) {
    enemyBoard
      .filter((c) => c.pos?.row !== enemyFrontRow)
      .forEach((c) => targets.add(c.uid));
  }

  return Array.from(targets);
}

export function computeCombatPreview(
  state: GameState,
  attackerUid: string,
  targetUid: string | 'DIRECT'
): CombatPreview | null {
  const atkFound = findBoardCard(state, attackerUid);
  if (!atkFound) return null;
  const attacker = atkFound.card;
  const baseAtk = getEffectiveBaseAttack(attacker);

  if (targetUid === 'DIRECT') {
    return {
      attackerUid,
      targetUid: 'DIRECT',
      baseAtk,
      finalDamage: baseAtk,
      elementRelation: 'neutral',
      isLethal: false,
      willMillDeck: baseAtk > 0,
    };
  }

  const defFound = findBoardCard(state, targetUid);
  if (!defFound) return null;
  const defender = defFound.card;
  const relation = getElementRelation(attacker.element, defender.element);

  let finalDamage = baseAtk;
  if (relation === 'strong') finalDamage = baseAtk * 2;
  else if (relation === 'weak') finalDamage = 0;

  if ((defender.statuses.shield ?? 0) > 0) {
    finalDamage = 0;
  }

  return {
    attackerUid,
    targetUid,
    baseAtk,
    finalDamage,
    elementRelation: relation,
    isLethal: finalDamage >= defender.hp && (defender.statuses.undying ?? 0) <= 0,
    willMillDeck: false,
  };
}

// ======================== 费用支付计算 ========================

export interface PaymentCandidate {
  card: CardInstance;
  zone: 'hand' | 'board' | 'discard';
  manaValue: number;
  bonusFromResonance: number;
}

/**
 * 列出玩家当前可用于支付某张卡牌费用的所有候选牌
 */
export function getPaymentCandidates(
  state: GameState,
  owner: PlayerId,
  cardToPlay: CardInstance
): PaymentCandidate[] {
  const p = getPlayer(state, owner);
  const resonanceMatch = cardToPlay.keywords.find((k) => k.startsWith('元素共鸣'));
  const resonanceBonus = resonanceMatch
    ? parseInt(resonanceMatch.replace('元素共鸣', ''), 10) || 1
    : 0;

  const list: PaymentCandidate[] = [];

  const calcBonus = (c: CardInstance) =>
    resonanceBonus > 0 && c.element === cardToPlay.element && c.element !== '无'
      ? resonanceBonus
      : 0;

  // 1. 手牌（除自身外，且不能是主役）
  for (const c of p.hand) {
    if (c.uid === cardToPlay.uid) continue;
    if (c.keywords.includes('主役')) continue;
    const bonus = calcBonus(c);
    list.push({
      card: c,
      zone: 'hand',
      manaValue: Math.max(0, c.mana) + bonus,
      bonusFromResonance: bonus,
    });
  }

  // 2. 战场上的【献祭/祭品】牌
  for (const c of getAllBoardCards(p)) {
    if (c.keywords.includes('献祭') || c.keywords.includes('祭品')) {
      const bonus = calcBonus(c);
      list.push({
        card: c,
        zone: 'board',
        manaValue: Math.max(0, c.mana) + bonus,
        bonusFromResonance: bonus,
      });
    }
  }

  // 3. 弃牌区中的【献祭/祭品】牌，或被《事件9》解锁的元素牌
  for (const c of p.discard) {
    const isSacrifice = c.keywords.includes('献祭') || c.keywords.includes('祭品');
    const isUnlockedElement = p.graveyardCostElements.includes(c.element);
    if ((isSacrifice || isUnlockedElement) && !c.keywords.includes('主役')) {
      const bonus = calcBonus(c);
      list.push({
        card: c,
        zone: 'discard',
        manaValue: Math.max(0, c.mana) + bonus,
        bonusFromResonance: bonus,
      });
    }
  }

  return list;
}

export function canAffordCard(
  state: GameState,
  owner: PlayerId,
  cardToPlay: CardInstance
): boolean {
  if (cardToPlay.mana <= 0) return true;
  const candidates = getPaymentCandidates(state, owner, cardToPlay);
  const total = candidates.reduce((s, c) => s + c.manaValue, 0);
  return total >= cardToPlay.mana;
}

/**
 * 支付费用（返回更新后的 state，处理满溢/凋零/献祭/主役/代表牌判负）
 */
export function payManaCost(
  state: GameState,
  owner: PlayerId,
  cardToPlay: CardInstance,
  paymentUids: string[]
): { ok: boolean; error?: string } {
  const candidates = getPaymentCandidates(state, owner, cardToPlay);
  const selected = candidates.filter((c) => paymentUids.includes(c.card.uid));
  const totalMana = selected.reduce((s, c) => s + c.manaValue, 0);
  if (totalMana < cardToPlay.mana) {
    return { ok: false, error: `魔力不足（已选 ${totalMana} / 需要 ${cardToPlay.mana}）` };
  }

  const p = getPlayer(state, owner);
  for (const item of selected) {
    const card = item.card;
    // 从原区域移除
    if (item.zone === 'hand') {
      p.hand = p.hand.filter((c) => c.uid !== card.uid);
    } else if (item.zone === 'board' && card.pos) {
      p.grid[card.pos.row][card.pos.col] = null;
      card.pos = undefined;
    } else if (item.zone === 'discard') {
      p.discard = p.discard.filter((c) => c.uid !== card.uid);
    }

    // 费用效果结算
    if (
      (item.zone === 'board' || item.zone === 'discard') &&
      (card.keywords.includes('献祭') || card.keywords.includes('祭品'))
    ) {
      // 祭品从战场/弃牌区作为费用后除外
      p.exiled.push(card);
      addLog(state, `${card.name} 作为献祭费用被除外！`, 'event');
    } else if (card.keywords.includes('满溢')) {
      card.mana += 1;
      p.deck.push(card);
      p.deck = shuffle(p.deck);
      addLog(state, `${card.name} 触发【满溢】，洗回牌组且魔力永久+1（现为 ${card.mana}）！`, 'event');
    } else if (card.keywords.includes('凋零')) {
      card.mana = Math.max(0, card.mana - 1);
      p.deck.push(card);
      p.deck = shuffle(p.deck);
      addLog(state, `${card.name} 触发【凋零】，洗回牌组且魔力永久-1（现为 ${card.mana}）！`, 'event');
    } else {
      p.discard.push(card);
    }
  }

  checkSelfLoss(state);
  return { ok: true };
}

// ======================== 胜负判定 ========================

export function checkSelfLoss(state: GameState): void {
  if (state.winner) return;
  for (const id of ['player', 'enemy'] as PlayerId[]) {
    const p = getPlayer(state, id);
    const lostCard = [...p.discard, ...p.exiled].find((c) => c.isSelf);
    if (lostCard) {
      state.winner = getOpponentId(id);
      state.phase = 'GAME_OVER';
      state.winReason =
        id === 'player'
          ? `你的代表卡牌【${lostCard.name}】进入了弃牌区/除外区！`
          : `对手的代表卡牌【${lostCard.name}】被击败了！`;
      addLog(state, `胜负已分！${state.winReason}`, 'warning');
      return;
    }
  }
}

// ======================== 伤害与死亡结算 ========================

export function dealDamageToCard(
  state: GameState,
  targetUid: string,
  amount: number,
  sourceLabel?: string
): { actualDamage: number; died: boolean } {
  const found = findBoardCard(state, targetUid);
  if (!found || amount <= 0) return { actualDamage: 0, died: false };
  const { card, owner, pos } = found;

  if ((card.statuses.shield ?? 0) > 0) {
    card.statuses.shield = (card.statuses.shield ?? 1) - 1;
    if (card.statuses.shield <= 0) delete card.statuses.shield;
    addLog(state, `${card.name} 的【护盾】抵挡了此次伤害！`, 'combat');
    return { actualDamage: 0, died: false };
  }

  card.hp -= amount;
  if (sourceLabel) {
    addLog(state, `${sourceLabel} 对 ${card.name} 造成了 ${amount} 点伤害（剩余生命 ${Math.max(0, card.hp)}）。`, 'combat');
  }

  if (card.hp <= 0) {
    if ((card.statuses.undying ?? 0) > 0) {
      card.hp = 1;
      card.statuses.undying = (card.statuses.undying ?? 1) - 1;
      if (card.statuses.undying <= 0) delete card.statuses.undying;
      addLog(state, `${card.name} 触发【不死】，生命回复至 1！`, 'event');
      return { actualDamage: amount, died: false };
    }
    // 死亡，移入弃牌区
    const p = getPlayer(state, owner);
    p.grid[pos.row][pos.col] = null;
    card.pos = undefined;
    card.statuses = {};
    card.hp = card.maxHp;
    p.discard.push(card);
    addLog(state, `💀 ${card.name} 阵亡，进入弃牌区！`, 'warning');
    checkSelfLoss(state);
    return { actualDamage: amount, died: true };
  }

  return { actualDamage: amount, died: false };
}

// ======================== 核心行动 ========================

/**
 * 发起攻击（如果对手持有《事件3》且有费用，则挂起至 LIFO 堆叠并开启响应窗口）
 */
export function declareAttack(
  state: GameState,
  attackerUid: string,
  targetUid: string | 'DIRECT'
): { state: GameState; openedReaction: boolean; actualDamage: number; relation: 'strong' | 'weak' | 'neutral' } {
  const next = cloneState(state);
  const found = findBoardCard(next, attackerUid);
  if (!found) return { state: next, openedReaction: false, actualDamage: 0, relation: 'neutral' };

  const defenderOwner = getOpponentId(found.owner);
  const defenderPlayer = getPlayer(next, defenderOwner);

  // 检查是否需要给玩家开启《事件3》响应窗口（当敌方攻击玩家生物，且玩家手牌有事件3且付得起1魔力）
  if (
    found.owner === 'enemy' &&
    targetUid !== 'DIRECT' &&
    getAllBoardCards(defenderPlayer).length >= 1
  ) {
    const evt3 = defenderPlayer.hand.find((c) => c.templateId === 'p_evt3');
    if (evt3 && canAffordCard(next, 'player', evt3)) {
      const pendingAttack: PendingAttack = {
        attackerUid,
        attackerOwner: found.owner,
        targetUid,
        originalTargetUid: targetUid,
      };
      const targetName = findBoardCard(next, targetUid)?.card.name ?? '目标';
      next.stack.push({
        id: nextUid('stk'),
        actor: 'enemy',
        kind: 'ATTACK',
        label: `${found.card.name} 发动攻击`,
        description: `目标：${targetName}`,
        cardUid: attackerUid,
        targetUid,
        pendingAttack,
      });
      next.reactionWindow = {
        active: true,
        responder: 'player',
        pendingAttack,
      };
      addLog(
        next,
        `⚡ 响应窗口！${found.card.name} 正准备攻击 ${targetName}，你可以使用【水镜援护·事件3】改变目标！`,
        'event'
      );
      return { state: next, openedReaction: true, actualDamage: 0, relation: 'neutral' };
    }
  }

  const res = resolveAttackNow(next, attackerUid, targetUid);
  return { state: next, openedReaction: false, ...res };
}

/**
 * 立即结算攻击（从堆叠顶端或直接结算）
 */
export function resolveAttackNow(
  state: GameState,
  attackerUid: string,
  targetUid: string | 'DIRECT'
): { actualDamage: number; relation: 'strong' | 'weak' | 'neutral' } {
  const found = findBoardCard(state, attackerUid);
  if (!found) return { actualDamage: 0, relation: 'neutral' };
  const attacker = found.card;
  const attackerOwner = found.owner;
  const oppOwner = getOpponentId(attackerOwner);
  const oppPlayer = getPlayer(state, oppOwner);

  const preview = computeCombatPreview(state, attackerUid, targetUid);
  if (!preview) return { actualDamage: 0, relation: 'neutral' };

  attacker.hasAttacked = true;
  // 消耗一次性战斗状态：强壮 / 虚弱
  if (attacker.statuses.strong) delete attacker.statuses.strong;
  if (attacker.statuses.weak) delete attacker.statuses.weak;

  let actualDamage = 0;

  if (targetUid === 'DIRECT') {
    const millCount = preview.finalDamage;
    actualDamage = millCount;
    const milled: string[] = [];
    for (let i = 0; i < millCount; i++) {
      const top = oppPlayer.deck.shift();
      if (top) {
        oppPlayer.discard.push(top);
        milled.push(top.name);
      }
    }
    addLog(
      state,
      `⚔ ${attacker.name} 发动直接攻击！对手从牌组顶弃置了 ${milled.length} 张牌${milled.length ? `（${milled.join('、')}）` : ''}！`,
      'combat'
    );
    checkSelfLoss(state);
  } else {
    const defFound = findBoardCard(state, targetUid);
    if (defFound) {
      const defender = defFound.card;
      const relNote =
        preview.elementRelation === 'strong'
          ? `【${attacker.element}克${defender.element} · ×2伤害!】`
          : preview.elementRelation === 'weak'
            ? `【${defender.element}克${attacker.element} · 伤害归0!】`
            : '';

      if (preview.finalDamage === 0) {
        addLog(
          state,
          `⚔ ${attacker.name} 攻击 ${defender.name} ${relNote} 未能造成伤害！`,
          'element'
        );
      } else {
        const dmgRes = dealDamageToCard(
          state,
          targetUid,
          preview.finalDamage,
          `⚔ ${attacker.name}${relNote}`
        );
        actualDamage = dmgRes.actualDamage;

        // 攻击造成伤害后的触发效果
        if (actualDamage > 0 && !dmgRes.died) {
          if (attacker.templateId === 'p_bio3' || attacker.templateId === 'e2_bio1') {
            defender.statuses.poison = (defender.statuses.poison ?? 0) + 1;
            addLog(state, `☠ ${defender.name} 中毒 +1！`, 'event');
          } else if (attacker.templateId === 'e2_bio2') {
            defender.statuses.burn = (defender.statuses.burn ?? 0) + 1;
            addLog(state, `🔥 ${defender.name} 燃烧 +1！`, 'event');
          } else if (attacker.templateId === 'e2_bio3') {
            defender.statuses.freeze = (defender.statuses.freeze ?? 0) + 1;
            addLog(state, `❄ ${defender.name} 冻结 +1！`, 'event');
          } else if (attacker.templateId === 'e2_bio4') {
            defender.statuses.weak = (defender.statuses.weak ?? 0) + 1;
            addLog(state, `💫 ${defender.name} 虚弱 +1！`, 'event');
          }
        }
        // 生物9：攻击造成伤害后，复制1张[生物2]置入弃牌区
        if (actualDamage > 0 && attacker.templateId === 'p_bio9') {
          const copy = createCardInstance('p_bio2', attackerOwner);
          getPlayer(state, attackerOwner).discard.push(copy);
          addLog(state, `✦ ${attacker.name} 复制了 1 张【烛火小灵·生物2】置入弃牌区！`, 'event');
        }
      }
    }
  }

  // 攻击后触发自身中毒（规则：攻击或移动后失去X生命，之后减少1中毒）
  if (findBoardCard(state, attackerUid) && (attacker.statuses.poison ?? 0) > 0) {
    const pVal = attacker.statuses.poison!;
    attacker.statuses.poison = pVal - 1;
    if (attacker.statuses.poison <= 0) delete attacker.statuses.poison;
    dealDamageToCard(state, attackerUid, pVal, `☠ 中毒结算`);
  }

  return { actualDamage, relation: preview.elementRelation };
}

/**
 * 响应窗口：玩家放弃响应，结算堆叠中的攻击
 */
export function passReactionWindow(state: GameState): {
  state: GameState;
  actualDamage: number;
  relation: 'strong' | 'weak' | 'neutral';
} {
  const next = cloneState(state);
  if (!next.reactionWindow) return { state: next, actualDamage: 0, relation: 'neutral' };
  const pa = next.reactionWindow.pendingAttack;
  next.reactionWindow = null;
  next.stack.pop();
  const res = resolveAttackNow(next, pa.attackerUid, pa.targetUid);
  return { state: next, ...res };
}

/**
 * 响应窗口：玩家打出《事件3·水镜援护》，压入 LIFO 堆叠并立刻结算（先改目标+强壮1，再结算攻击）
 */
export function playReactionEvent3(
  state: GameState,
  eventCardUid: string,
  paymentUids: string[],
  newTargetUid: string
): { state: GameState; ok: boolean; error?: string; actualDamage: number; relation: 'strong' | 'weak' | 'neutral' } {
  const next = cloneState(state);
  if (!next.reactionWindow) {
    return { state: next, ok: false, error: '当前无响应窗口', actualDamage: 0, relation: 'neutral' };
  }
  const player = next.player;
  const evtCard = player.hand.find((c) => c.uid === eventCardUid);
  if (!evtCard) {
    return { state: next, ok: false, error: '未找到事件卡', actualDamage: 0, relation: 'neutral' };
  }
  const paid = payManaCost(next, 'player', evtCard, paymentUids);
  if (!paid.ok) {
    return { state: next, ok: false, error: paid.error, actualDamage: 0, relation: 'neutral' };
  }

  // 移除手牌并置入弃牌区
  player.hand = player.hand.filter((c) => c.uid !== eventCardUid);
  player.discard.push(evtCard);

  const pa = next.reactionWindow.pendingAttack;
  // LIFO：事件3后进先出，先改目标并给新目标（及原目标）强壮1
  const newTarget = findBoardCard(next, newTargetUid)?.card;
  const oldTarget = pa.targetUid !== 'DIRECT' ? findBoardCard(next, pa.targetUid)?.card : null;
  if (newTarget) {
    newTarget.statuses.strong = (newTarget.statuses.strong ?? 0) + 1;
  }
  if (oldTarget && oldTarget.uid !== newTargetUid) {
    oldTarget.statuses.strong = (oldTarget.statuses.strong ?? 0) + 1;
  }

  addLog(
    next,
    `🌊 【LIFO堆叠响应】你发动【水镜援护·事件3】，将攻击目标改为 ${newTarget?.name ?? '己方生物'}，并赋予【强壮1】！`,
    'event'
  );

  pa.targetUid = newTargetUid;
  next.reactionWindow = null;
  next.stack = [];

  const res = resolveAttackNow(next, pa.attackerUid, pa.targetUid);
  return { state: next, ok: true, ...res };
}

/**
 * 移动生物
 */
export function moveCreature(
  state: GameState,
  cardUid: string,
  dest: GridPos
): { state: GameState; ok: boolean } {
  const next = cloneState(state);
  const valid = getValidMoveCells(next, cardUid);
  if (!valid.some((p) => p.row === dest.row && p.col === dest.col)) {
    return { state: next, ok: false };
  }
  const found = findBoardCard(next, cardUid)!;
  const p = getPlayer(next, found.owner);
  p.grid[found.pos.row][found.pos.col] = null;
  p.grid[dest.row][dest.col] = found.card;
  found.card.pos = { ...dest };
  found.card.hasMoved = true;

  addLog(next, `🐾 ${found.card.name} 移动到了 (${dest.row + 1}排, ${dest.col + 1}列)。`, 'normal');

  // 移动后触发自身中毒
  if ((found.card.statuses.poison ?? 0) > 0) {
    const pVal = found.card.statuses.poison!;
    found.card.statuses.poison = pVal - 1;
    if (found.card.statuses.poison <= 0) delete found.card.statuses.poison;
    dealDamageToCard(next, cardUid, pVal, `☠ 中毒结算`);
  }

  return { state: next, ok: true };
}

/**
 * 逃跑：将战场生物置入弃牌区
 */
export function escapeCreature(state: GameState, cardUid: string): GameState {
  const next = cloneState(state);
  const found = findBoardCard(next, cardUid);
  if (!found) return next;
  if (found.owner !== next.activePlayer || next.phase !== 'MAIN') return next;
  if (isIncapacitated(found.card) || found.card.keywords.includes('死战')) return next;

  const p = getPlayer(next, found.owner);
  p.grid[found.pos.row][found.pos.col] = null;
  found.card.pos = undefined;
  found.card.statuses = {};
  found.card.hp = found.card.maxHp;
  p.discard.push(found.card);
  addLog(next, `💨 ${found.card.name} 选择了逃跑，进入弃牌区。`, 'warning');
  checkSelfLoss(next);
  return next;
}

/**
 * 征召阶段：支付费用并将手牌中的生物置入战场
 */
export function summonCreature(
  state: GameState,
  owner: PlayerId,
  cardUid: string,
  dest: GridPos,
  paymentUids: string[]
): { state: GameState; ok: boolean; error?: string } {
  const next = cloneState(state);
  const p = getPlayer(next, owner);
  const card = p.hand.find((c) => c.uid === cardUid);
  if (!card || card.type !== '生物') {
    return { state: next, ok: false, error: '无效的生物卡' };
  }
  if (card.keywords.includes('备品')) {
    return { state: next, ok: false, error: '带有【备品】的卡牌不能置入战场' };
  }
  const validCells = getValidSummonCells(p);
  if (!validCells.some((cell) => cell.row === dest.row && cell.col === dest.col)) {
    return { state: next, ok: false, error: '必须放置在与己方生物相邻的空格' };
  }

  // 若在主要阶段拖拽召唤，自动推进至征召阶段（主要 -> 征召为单向）
  if (next.phase === 'MAIN' && owner === next.activePlayer) {
    next.phase = 'SUMMON';
  }

  const paid = payManaCost(next, owner, card, paymentUids);
  if (!paid.ok) {
    return { state: next, ok: false, error: paid.error };
  }

  p.hand = p.hand.filter((c) => c.uid !== cardUid);
  card.pos = { ...dest };
  card.hasAttacked = false;
  card.hasMoved = false;
  card.hasUsedEffect = false;
  p.grid[dest.row][dest.col] = card;

  addLog(
    next,
    `✨ ${owner === 'player' ? '你' : p.name} 征召了【${card.name}】至 (${dest.row + 1}排, ${dest.col + 1}列)！`,
    'event'
  );

  // 置入战场触发效果
  if (card.templateId === 'p_bio6') {
    card.statuses.poison = (card.statuses.poison ?? 0) + 3;
    addLog(next, `☠ ${card.name} 置入战场时获得【中毒3】！`, 'event');
  } else if (card.templateId === 'e1_boss') {
    for (let i = 0; i < 2; i++) {
      const drawn = p.deck.shift();
      if (drawn) p.hand.push(drawn);
    }
    addLog(next, `📜 ${card.name} 置入战场，抽取了 2 张牌！`, 'event');
  }

  // 引唤：置入战场时，将牌堆/保留牌组中1张同名卡牌加入手牌
  if (card.keywords.includes('引唤')) {
    const idxDeck = p.deck.findIndex((c) => c.templateId === card.templateId);
    if (idxDeck >= 0) {
      const [pulled] = p.deck.splice(idxDeck, 1);
      p.hand.push(pulled);
      addLog(next, `🔔 ${card.name} 触发【引唤】，从牌组检索 1 张同名牌加入手牌！`, 'event');
    } else {
      const idxRes = p.reserve.findIndex((c) => c.templateId === card.templateId);
      if (idxRes >= 0) {
        const [pulled] = p.reserve.splice(idxRes, 1);
        p.hand.push(pulled);
        addLog(next, `🔔 ${card.name} 触发【引唤】，从保留区检索 1 张同名牌加入手牌！`, 'event');
      }
    }
  }

  return { state: next, ok: true };
}

/**
 * 使用事件卡（支持所有包1与包2事件卡）
 */
export interface EventPlayParams {
  targetUids?: string[];
  chosenElement?: ElementType;
  scryPlayerOrder?: string[];
  scryEnemyOrder?: string[];
  swapHandUids?: string[];
  swapReserveUids?: string[];
}

export function playEventCard(
  state: GameState,
  owner: PlayerId,
  cardUid: string,
  paymentUids: string[],
  params: EventPlayParams = {}
): { state: GameState; ok: boolean; error?: string } {
  const next = cloneState(state);
  const p = getPlayer(next, owner);
  const opp = getPlayer(next, getOpponentId(owner));
  const card = p.hand.find((c) => c.uid === cardUid);
  if (!card || card.type !== '事件') {
    return { state: next, ok: false, error: '无效的事件卡' };
  }

  // 事件9前置条件：弃牌区有5种或以上不同元素的卡牌
  if (card.templateId === 'p_evt9') {
    const uniqueElems = new Set(p.discard.map((c) => c.element));
    if (uniqueElems.size < 5) {
      return {
        state: next,
        ok: false,
        error: `弃牌区需要至少 5 种不同元素才能使用（当前 ${uniqueElems.size} 种）`,
      };
    }
  }

  const paid = payManaCost(next, owner, card, paymentUids);
  if (!paid.ok) {
    return { state: next, ok: false, error: paid.error };
  }

  p.hand = p.hand.filter((c) => c.uid !== cardUid);
  p.discard.push(card);

  addLog(next, `📜 ${owner === 'player' ? '你' : p.name} 使用了事件【${card.name}】！`, 'event');

  switch (card.templateId) {
    case 'p_evt1': {
      // 使战场1卡牌受到1点伤害，之后生命值恢复至上限
      const tid = params.targetUids?.[0];
      if (tid) {
        const res = dealDamageToCard(next, tid, 1, card.name);
        if (!res.died) {
          const f = findBoardCard(next, tid);
          if (f) {
            f.card.hp = f.card.maxHp;
            addLog(next, `💚 ${f.card.name} 生命值已恢复至上限 (${f.card.maxHp})！`, 'event');
          }
        }
      }
      break;
    }
    case 'p_evt2': {
      // 抽3张牌，之后随机弃掉1张手牌
      for (let i = 0; i < 3; i++) {
        const d = p.deck.shift();
        if (d) p.hand.push(d);
      }
      if (p.hand.length > 0) {
        const idx = Math.floor(Math.random() * p.hand.length);
        const [disc] = p.hand.splice(idx, 1);
        p.discard.push(disc);
        addLog(next, `🍃 抽了 3 张牌，随机弃置了【${disc.name}】。`, 'event');
        checkSelfLoss(next);
      }
      break;
    }
    case 'p_evt4': {
      // 观看双方牌堆顶3张牌，按指定顺序放回
      if (params.scryPlayerOrder && params.scryPlayerOrder.length > 0) {
        const top3 = p.deck.splice(0, Math.min(3, p.deck.length));
        const ordered = params.scryPlayerOrder
          .map((uid) => top3.find((c) => c.uid === uid))
          .filter(Boolean) as CardInstance[];
        const remaining = top3.filter((c) => !ordered.some((o) => o.uid === c.uid));
        p.deck = [...ordered, ...remaining, ...p.deck];
      }
      if (params.scryEnemyOrder && params.scryEnemyOrder.length > 0) {
        const top3 = opp.deck.splice(0, Math.min(3, opp.deck.length));
        const ordered = params.scryEnemyOrder
          .map((uid) => top3.find((c) => c.uid === uid))
          .filter(Boolean) as CardInstance[];
        const remaining = top3.filter((c) => !ordered.some((o) => o.uid === c.uid));
        opp.deck = [...ordered, ...remaining, ...opp.deck];
      }
      addLog(next, `🔮 已重新排列双方牌组顶部的 3 张牌！`, 'event');
      break;
    }
    case 'p_evt5': {
      // 使战场位于己方前线的所有卡牌回到持有者手牌
      const fl = getFrontlineRow(p);
      if (fl !== null) {
        let count = 0;
        for (let c = 0; c < 5; c++) {
          const unit = p.grid[fl][c];
          if (unit) {
            p.grid[fl][c] = null;
            unit.pos = undefined;
            unit.statuses = {};
            unit.hp = unit.maxHp;
            p.hand.push(unit);
            count++;
          }
        }
        addLog(next, `⚡ 己方前线 ${count} 张生物已撤回手牌！`, 'event');
      }
      break;
    }
    case 'p_evt6': {
      // 使战场至多3卡牌获得燃烧2
      const tids = (params.targetUids ?? []).slice(0, 3);
      for (const tid of tids) {
        const f = findBoardCard(next, tid);
        if (f) {
          f.card.statuses.burn = (f.card.statuses.burn ?? 0) + 2;
          addLog(next, `🔥 ${f.card.name} 获得【燃烧2】！`, 'event');
        }
      }
      break;
    }
    case 'p_evt7': {
      // 使战场所有卡牌的元素改为无
      for (const u of [...getAllBoardCards(next.player), ...getAllBoardCards(next.enemy)]) {
        u.element = '无';
      }
      addLog(next, `🌫 战场所有卡牌的元素都褪色为【无】！`, 'element');
      break;
    }
    case 'p_evt8': {
      // 将手牌中的任意张牌与保留牌组中的等量牌交换
      const hUids = params.swapHandUids ?? [];
      const rUids = params.swapReserveUids ?? [];
      const count = Math.min(hUids.length, rUids.length);
      for (let i = 0; i < count; i++) {
        const hi = p.hand.findIndex((c) => c.uid === hUids[i]);
        const ri = p.reserve.findIndex((c) => c.uid === rUids[i]);
        if (hi >= 0 && ri >= 0) {
          const temp = p.hand[hi];
          p.hand[hi] = p.reserve[ri];
          p.reserve[ri] = temp;
        }
      }
      addLog(next, `🎒 与保留区交换了 ${count} 张卡牌！`, 'event');
      break;
    }
    case 'p_evt9': {
      // 选择1种元素，弃牌区中此种元素卡牌可作为费用
      if (params.chosenElement) {
        if (!p.graveyardCostElements.includes(params.chosenElement)) {
          p.graveyardCostElements.push(params.chosenElement);
        }
        addLog(
          next,
          `🌈 弃牌区中的【${params.chosenElement}】元素卡牌本回合可以作为费用！`,
          'event'
        );
      }
      break;
    }
    case 'e1_evt1': {
      // 使战场1卡牌攻击永久减少1（离开战场后仍保留）
      const tid = params.targetUids?.[0];
      if (tid) {
        const f = findBoardCard(next, tid);
        if (f) {
          f.card.attackMod -= 1;
          addLog(next, `🌑 ${f.card.name} 攻击力永久减少 1！`, 'event');
        }
      }
      break;
    }
    case 'e2_evt1': {
      // 对方战场每有1个非前线单位，抽1张牌
      const oppBoard = getAllBoardCards(opp);
      const oppFront = getFrontlineRow(opp);
      const nonFrontCount = oppBoard.filter((c) => c.pos?.row !== oppFront).length;
      for (let i = 0; i < nonFrontCount; i++) {
        const d = p.deck.shift();
        if (d) p.hand.push(d);
      }
      addLog(next, `👁 对方有 ${nonFrontCount} 个非前线单位，抽取了 ${nonFrontCount} 张牌！`, 'event');
      break;
    }
    case 'e2_evt2': {
      // 使战场1卡牌获得中毒1、燃烧1、冻结1、虚弱1
      const tid = params.targetUids?.[0];
      if (tid) {
        const f = findBoardCard(next, tid);
        if (f) {
          f.card.statuses.poison = (f.card.statuses.poison ?? 0) + 1;
          f.card.statuses.burn = (f.card.statuses.burn ?? 0) + 1;
          f.card.statuses.freeze = (f.card.statuses.freeze ?? 0) + 1;
          f.card.statuses.weak = (f.card.statuses.weak ?? 0) + 1;
          addLog(next, `🧪 ${f.card.name} 被施加了【中毒1、燃烧1、冻结1、虚弱1】！`, 'warning');
        }
      }
      break;
    }
  }

  return { state: next, ok: true };
}

// ======================== 回合流转 ========================

export function advanceToSummonPhase(state: GameState): GameState {
  const next = cloneState(state);
  if (next.phase === 'MAIN') {
    next.phase = 'SUMMON';
    addLog(
      next,
      `进入征召阶段：支付手牌魔力，将生物置入与己方生物相邻的格子。`,
      'normal'
    );
  }
  return next;
}

/**
 * 结束当前回合：结算结束阶段效果 -> 切换行动玩家 -> 执行抽牌阶段 -> 进入主要阶段
 */
export function endCurrentTurn(state: GameState): GameState {
  const next = cloneState(state);
  if (next.phase === 'GAME_OVER') return next;

  const active = getPlayer(next, next.activePlayer);
  const other = getPlayer(next, getOpponentId(next.activePlayer));

  // 1. 结算当前玩家的回合结束效果：燃烧X、眩晕-1、冻结自然消退1（原型友好处理）
  for (const card of [...getAllBoardCards(active)]) {
    if ((card.statuses.burn ?? 0) > 0) {
      const bVal = card.statuses.burn!;
      card.statuses.burn = bVal - 1;
      if (card.statuses.burn <= 0) delete card.statuses.burn;
      dealDamageToCard(next, card.uid, bVal, `🔥 燃烧结算`);
    }
    if (!findBoardCard(next, card.uid)) continue;
    if ((card.statuses.stun ?? 0) > 0) {
      card.statuses.stun = card.statuses.stun! - 1;
      if (card.statuses.stun <= 0) delete card.statuses.stun;
    }
    if ((card.statuses.freeze ?? 0) > 0) {
      // 冻结在回合结束时自动解冻1层（或在有手牌时也可手动解除；这里保证原型节奏不被永久锁死）
      card.statuses.freeze = card.statuses.freeze! - 1;
      if (card.statuses.freeze <= 0) {
        delete card.statuses.freeze;
        addLog(next, `❄ ${card.name} 的冻结融化了。`, 'normal');
      }
    }
  }

  // 2. 结算“对手回合结束时”效果（如 生物8：置入牌堆底部）
  for (const card of [...getAllBoardCards(other)]) {
    if (card.templateId === 'p_bio8' && card.pos) {
      other.grid[card.pos.row][card.pos.col] = null;
      card.pos = undefined;
      card.statuses = {};
      card.hp = card.maxHp;
      other.deck.push(card);
      addLog(next, `☄ ${card.name} 在对手回合结束时回到了牌堆底部！`, 'event');
    }
  }

  // 清除本回合临时墓地费用效果
  active.graveyardCostElements = [];

  if (next.winner) return next;

  // 3. 切换行动玩家
  const nextActiveId = getOpponentId(next.activePlayer);
  next.activePlayer = nextActiveId;
  if (nextActiveId === next.firstPlayer) {
    next.turn += 1;
  }

  const nextActive = getPlayer(next, nextActiveId);
  // 重置新行动方的生物行动状态
  for (const c of getAllBoardCards(nextActive)) {
    c.hasAttacked = false;
    c.hasMoved = false;
    c.hasUsedEffect = false;
  }

  // 4. 抽牌阶段（规则 5.1.1：牌组剩余不足 3 张，无法完成抽牌即判负）
  const needDraw = next.drawCountPerTurn;
  if (nextActive.deck.length < needDraw) {
    next.winner = getOpponentId(nextActiveId);
    next.phase = 'GAME_OVER';
    next.winReason =
      nextActiveId === 'player'
        ? `你的牌组剩余不足 ${needDraw} 张，无法完成抽牌阶段！`
        : `${nextActive.name} 牌组耗尽（不足 ${needDraw} 张），你获胜了！`;
    addLog(next, `🏁 ${next.winReason}`, 'warning');
    return next;
  }

  for (let i = 0; i < needDraw; i++) {
    const drawn = nextActive.deck.shift();
    if (drawn) nextActive.hand.push(drawn);
  }
  addLog(
    next,
    `第 ${next.turn} 回合 · ${nextActiveId === 'player' ? '你' : nextActive.name}抽取了 ${needDraw} 张牌，进入主要阶段。`,
    'normal'
  );

  next.phase = 'MAIN';
  return next;
}

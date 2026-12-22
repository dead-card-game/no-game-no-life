import {
  canAffordCard,
  computeCombatPreview,
  getAllBoardCards,
  getPaymentCandidates,
  getValidAttackTargets,
  getValidMoveCells,
  getValidSummonCells,
} from './engine';
import type { CardInstance, GameState, GridPos } from './types';

export type AIAction =
  | { type: 'ATTACK'; attackerUid: string; targetUid: string | 'DIRECT' }
  | { type: 'PLAY_EVENT'; cardUid: string; paymentUids: string[]; targetUids?: string[] }
  | { type: 'MOVE'; cardUid: string; dest: GridPos }
  | { type: 'TO_SUMMON' }
  | { type: 'SUMMON'; cardUid: string; dest: GridPos; paymentUids: string[] }
  | { type: 'END_TURN' };

/**
 * 为 AI 选择最优的魔力支付组合：绝不弃掉代表“自己”的牌（除非无别的选择——其实绝不弃掉，否则直接判负！）
 */
function pickPaymentUids(state: GameState, cardToPlay: CardInstance): string[] | null {
  if (cardToPlay.mana <= 0) return [];
  const candidates = getPaymentCandidates(state, 'enemy', cardToPlay).filter(
    // 绝不用代表牌付费用（除带凋零洗回牌组的敌对2外！）
    (c) => !c.card.isSelf || c.card.keywords.includes('凋零')
  );

  // 优先用凋零/满溢/献祭，再按魔力从小到大凑刚好够的
  candidates.sort((a, b) => {
    const score = (x: typeof a) => {
      if (x.card.keywords.includes('凋零')) return -10;
      if (x.card.keywords.includes('满溢')) return -8;
      if (x.zone !== 'hand') return -6;
      return x.manaValue;
    };
    return score(a) - score(b);
  });

  const picked: string[] = [];
  let sum = 0;
  for (const c of candidates) {
    picked.push(c.card.uid);
    sum += c.manaValue;
    if (sum >= cardToPlay.mana) return picked;
  }
  return null;
}

/**
 * 每次决策 1 个动作，让 UI 逐拍播放，拥有炉石传说般的节奏感与可读性
 */
export function decideNextAIAction(state: GameState): AIAction {
  if (state.activePlayer !== 'enemy' || state.phase === 'GAME_OVER') {
    return { type: 'END_TURN' };
  }

  const enemy = state.enemy;
  const player = state.player;
  const enemyBoard = getAllBoardCards(enemy);
  const playerBoard = getAllBoardCards(player);

  if (state.phase === 'MAIN') {
    // 1. 优先使用有利的事件卡（敌事件1削攻、敌2事件2四异常、敌2事件1过牌、事件2抽牌、事件6燃烧）
    for (const card of enemy.hand) {
      if (card.type !== '事件') continue;
      if (!canAffordCard(state, 'enemy', card)) continue;
      const pay = pickPaymentUids(state, card);
      if (!pay) continue;

      if (card.templateId === 'e1_evt1' && playerBoard.length > 0) {
        const bestTarget = [...playerBoard].sort((a, b) => b.baseAttack - a.baseAttack)[0];
        if (bestTarget && bestTarget.baseAttack + bestTarget.attackMod > 0) {
          return { type: 'PLAY_EVENT', cardUid: card.uid, paymentUids: pay, targetUids: [bestTarget.uid] };
        }
      }
      if (card.templateId === 'e2_evt2' && playerBoard.length > 0) {
        const bestTarget = [...playerBoard].sort((a, b) => (b.isSelf ? 10 : b.hp) - (a.isSelf ? 10 : a.hp))[0];
        return { type: 'PLAY_EVENT', cardUid: card.uid, paymentUids: pay, targetUids: [bestTarget.uid] };
      }
      if (card.templateId === 'e2_evt1' || card.templateId === 'p_evt2') {
        if (enemy.deck.length >= 6) {
          return { type: 'PLAY_EVENT', cardUid: card.uid, paymentUids: pay };
        }
      }
      if (card.templateId === 'p_evt6' && playerBoard.length > 0) {
        const targets = playerBoard.slice(0, 3).map((c) => c.uid);
        return { type: 'PLAY_EVENT', cardUid: card.uid, paymentUids: pay, targetUids: targets };
      }
    }

    // 2. 攻击：优先让有“怒火”的单位攻击，其次选克制/击杀收益最高的攻击
    const attackers = [...enemyBoard].sort((a, b) => {
      const aRage = a.keywords.includes('怒火') ? 1 : 0;
      const bRage = b.keywords.includes('怒火') ? 1 : 0;
      return bRage - aRage;
    });

    for (const unit of attackers) {
      const targets = getValidAttackTargets(state, unit.uid);
      if (targets.length === 0) continue;

      let bestTarget: string | 'DIRECT' | null = null;
      let bestScore = -1;

      for (const tid of targets) {
        const prev = computeCombatPreview(state, unit.uid, tid);
        if (!prev) continue;
        if (prev.finalDamage <= 0 && !unit.keywords.includes('怒火')) continue;

        let score = prev.finalDamage * 10;
        if (tid === 'DIRECT') score += 15;
        if (prev.isLethal) score += 25;
        if (prev.elementRelation === 'strong') score += 20;
        if (tid !== 'DIRECT') {
          const def = playerBoard.find((c) => c.uid === tid);
          if (def?.isSelf) score += 40;
        }
        if (score > bestScore) {
          bestScore = score;
          bestTarget = tid;
        }
      }

      if (bestTarget) {
        return { type: 'ATTACK', attackerUid: unit.uid, targetUid: bestTarget };
      }
    }

    // 3. 若非前线单位可向前推进（非固定），小概率向前压阵
    for (const unit of enemyBoard) {
      const moves = getValidMoveCells(state, unit.uid);
      const forward = moves.find((m) => unit.pos && m.row > unit.pos.row);
      if (forward && !unit.keywords.includes('偷袭')) {
        return { type: 'MOVE', cardUid: unit.uid, dest: forward };
      }
    }

    return { type: 'TO_SUMMON' };
  }

  if (state.phase === 'SUMMON') {
    const validCells = getValidSummonCells(enemy);
    if (validCells.length === 0) return { type: 'END_TURN' };

    // 最多保证场上节奏合理，从手牌挑选可召唤的生物（排除备品）
    const creatures = enemy.hand
      .filter((c) => c.type === '生物' && !c.keywords.includes('备品'))
      .sort((a, b) => {
        // 优先召唤带嘲讽或引唤的生物，或低费高收益
        const s = (c: CardInstance) =>
          (c.keywords.includes('嘲讽') ? 5 : 0) +
          (c.keywords.includes('引唤') ? 4 : 0) +
          (c.templateId === 'e1_boss' ? 6 : 0) +
          c.baseAttack +
          c.maxHp -
          c.mana * 0.6;
        return s(b) - s(a);
      });

    for (const card of creatures) {
      const pay = pickPaymentUids(state, card);
      if (!pay) continue;
      // 保留至少 1 张手牌避免太快打空，除非场上没怪
      if (enemy.hand.length - 1 - pay.length < 0) continue;

      // 选格策略：嘲讽/高血优先放靠前排（row大），低血/boss放靠后排（row小）
      const sortedCells = [...validCells].sort((a, b) => {
        const wantFront = card.keywords.includes('嘲讽') || card.maxHp >= 3;
        const rowDiff = wantFront ? b.row - a.row : a.row - b.row;
        if (rowDiff !== 0) return rowDiff;
        return Math.abs(a.col - 2) - Math.abs(b.col - 2);
      });

      return {
        type: 'SUMMON',
        cardUid: card.uid,
        dest: sortedCells[0],
        paymentUids: pay,
      };
    }

    return { type: 'END_TURN' };
  }

  return { type: 'END_TURN' };
}

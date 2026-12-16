export type ElementType =
  | '无'
  | '火'
  | '冰'
  | '水'
  | '土'
  | '草'
  | '电'
  | '光'
  | '暗'
  | '风';

export type CardType = '生物' | '事件';
export type Rarity = '普通' | '稀有' | '传说' | '奇迹';
export type PlayerId = 'player' | 'enemy';

export type Phase =
  | 'PREP'      // 选至多6张固定在牌组顶 + 掷骰决定先手
  | 'DRAW'      // 抽牌阶段（抽3张）
  | 'MAIN'      // 主要阶段（事件、攻击、移动、逃跑）
  | 'SUMMON'    // 征召阶段（支付费用置入生物）
  | 'END'       // 结束阶段
  | 'GAME_OVER';

export interface StatusMap {
  poison?: number;   // 中毒X：攻击或移动后失去X生命，之后-1
  burn?: number;     // 燃烧X：拥有者回合结束失去X生命，之后-1
  freeze?: number;   // 冻结X：不能攻击/移动/逃跑/发动效果；回合结束可付X魔力解除
  weak?: number;     // 虚弱X：下次战斗攻击力-X，之后移除
  strong?: number;   // 强壮X：下次战斗攻击力+X，之后移除
  stun?: number;     // 眩晕X：不能行动，回合结束-1
  shield?: number;   // 护盾：下次伤害改为0
  undying?: number;  // 不死X：致命伤害回复至1，之后-1
}

export interface GridPos {
  row: number; // 0..2  (Player: 0=最靠近敌方, 2=最后排; Enemy: 2=最靠近玩家, 0=最后排)
  col: number; // 0..4
}

export interface CardTemplate {
  id: string;
  sheetCode: string;      // e.g. '生物1', '事件3', '敌对1'
  name: string;           // Satoshi Matsuura storybook name
  subtitle?: string;      // Short flavor / role
  type: CardType;
  attack?: number;
  maxHp?: number;
  mana: number;
  element: ElementType;
  rarity: Rarity;
  effectText: string;
  costEffectText: string;
  keywords: string[];     // e.g. ['嘲讽'], ['偷袭'], ['满溢'], ['献祭'], ['主役'], ['元素共鸣1']
  isSelf?: boolean;       // 代表“自己”的卡牌
  art?: string;           // Path to /art/...jpg for creatures, or svg key for events
  eventTargetType?:
    | 'none'
    | 'any_creature'
    | 'multi_3_creatures'
    | 'reaction_attack'
    | 'scry_top3'
    | 'swap_reserve'
    | 'grave_element_cost';
}

export interface CardInstance {
  uid: string;
  templateId: string;
  owner: PlayerId;
  sheetCode: string;
  name: string;
  type: CardType;
  baseAttack: number;
  attackMod: number;      // 永久攻击修正（离开战场仍保留）
  maxHp: number;
  hp: number;
  mana: number;           // 可被满溢/凋零永久改变
  element: ElementType;   // 可被事件7改为无
  rarity: Rarity;
  effectText: string;
  costEffectText: string;
  keywords: string[];
  isSelf: boolean;
  art?: string;
  statuses: StatusMap;
  hasAttacked: boolean;
  hasMoved: boolean;
  hasUsedEffect: boolean;
  pos?: GridPos;          // 在战场上的坐标
}

export type OpponentId = 'boss1' | 'boss2';

export interface PlayerState {
  id: PlayerId;
  name: string;
  title: string;
  deck: CardInstance[];
  reserve: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  exiled: CardInstance[];
  // 5x3 grid: grid[row][col] = CardInstance | null
  grid: (CardInstance | null)[][];
  // 事件9解锁：本回合弃牌区中此元素的牌可作为费用
  graveyardCostElements: ElementType[];
}

export interface PendingAttack {
  attackerUid: string;
  attackerOwner: PlayerId;
  targetUid: string | 'DIRECT';
  originalTargetUid: string | 'DIRECT';
}

export interface StackItem {
  id: string;
  actor: PlayerId;
  kind: 'ATTACK' | 'EVENT' | 'SUMMON' | 'EFFECT';
  label: string;
  description: string;
  cardUid?: string;
  targetUid?: string | 'DIRECT';
  pendingAttack?: PendingAttack;
}

export interface CombatPreview {
  attackerUid: string;
  targetUid: string | 'DIRECT';
  baseAtk: number;
  finalDamage: number;
  elementRelation: 'strong' | 'weak' | 'neutral';
  isLethal: boolean;
  willMillDeck: boolean;
}

export interface FloatingFX {
  id: string;
  targetKey: string; // card uid or 'enemy-deck' or 'player-deck'
  text: string;
  tone: 'damage' | 'super' | 'zero' | 'heal' | 'poison' | 'burn' | 'buff' | 'mill' | 'info';
  createdAt: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  text: string;
  tone?: 'normal' | 'combat' | 'element' | 'event' | 'warning';
}

export interface GameState {
  turn: number;
  activePlayer: PlayerId;
  firstPlayer: PlayerId;
  phase: Phase;
  opponentId: OpponentId;
  player: PlayerState;
  enemy: PlayerState;
  stack: StackItem[];
  reactionWindow: {
    active: boolean;
    responder: PlayerId;
    pendingAttack: PendingAttack;
  } | null;
  winner: PlayerId | null;
  winReason: string | null;
  diceRoll: {
    playerRoll: number;
    enemyRoll: number;
    faces: number;
    label: string;
  } | null;
  logs: LogEntry[];
  drawCountPerTurn: number; // 规则文档：3（或1）张，默认3张
}

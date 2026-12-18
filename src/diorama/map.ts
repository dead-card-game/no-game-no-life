import type { TileId } from './tiles';
import type { NarrativeRootId } from '../components/Glyphs';
import type { OpponentId } from '../game/types';

/**
 * 22 × 16 立体箱庭 2D 俯视角瓦片地图（由瓦片集无缝拼接而成）
 * 分成三大海拔层 + 四大叙事主题区：
 * - 北部高台（圣坛）：封印大门（需破译双词根开启）
 * - 中央高台（草地广场）：灯火祭坛（灯/献）+ 水泉圣池（泉/窥）+ 旅人出生点
 * - 西侧密林（毒沼秘境）：背屋龟/毒蛙石碑（壳/毒/林）
 * - 东侧遗迹（钟楼暗庭）：鸦官与药师猫碑文（时/翼/影/药/傀）
 * - 南部低地（湖畔码头）：木桥、湖水与箱庭悬崖底面
 */

const LEGEND: Record<string, TileId> = {
  '.': 'VOID',
  '~': 'WATER',
  'g': 'GRASS',
  'f': 'GRASS_FLOWER',
  'm': 'GRASS_MOSS',
  'p': 'PATH',
  '-': 'BRIDGE_H',
  '|': 'BRIDGE_V',
  'C': 'CLIFF_S',
  'L': 'CLIFF_SW',
  'R': 'CLIFF_SE',
  'S': 'STAIRS_N',
  'W': 'WALL_STONE',
  'A': 'FLOOR_ALTAR',
  'X': 'SWAMP_POOL',
  'D': 'SHADOW_FLOOR',
  'O': 'SWITCH_PLATE',
};

const RAW_MAP: string[] = [
  '......................',
  '......WWAAAAAAWW......',
  '......WAAAAAAAAW......',
  '......WAAAppAAAW......',
  '......LLLCSCCRRR......',
  '..mggffgggpgggffWWDD..',
  '.mmXmmggppppgggfWDDDW.',
  '.mmXXmggpOfpgggfWDDDW.',
  '.mmmmm--pppp----WDDDW.',
  '..mmmmggpffpggggDDDD..',
  '..gfgfggppppgggfggfg..',
  '..LCCCCCCCCCSCCCCCCR..',
  '..~~~~~~~gppg~~~~~~~..',
  '..~~~~~~~gppg~~~~~~~..',
  '..~~~~~~~|~~|~~~~~~~..',
  '......................',
];

export const MAP_ROWS = RAW_MAP.length;
export const MAP_COLS = RAW_MAP[0].length;

export const WORLD_TILES: TileId[][] = RAW_MAP.map((row) =>
  row.split('').map((ch) => LEGEND[ch] ?? 'VOID')
);

export type PropKind =
  | 'TREE_PINE'
  | 'TREE_ROUND'
  | 'STELE'
  | 'LANTERN_SHRINE'
  | 'SPRING_FOUNTAIN'
  | 'SEALED_GATE'
  | 'CARD_CHEST'
  | 'NPC_OWL'
  | 'NPC_RAVEN'
  | 'NPC_CAT'
  | 'NPC_FROG';

export interface WorldInteractable {
  id: string;
  kind: PropKind;
  col: number; // 瓦片坐标 X
  row: number; // 瓦片坐标 Y
  solid: boolean;
  /** 石碑/NPC 的零文字象形句（由 21 个叙事词根拼接） */
  glyphSentence?: NarrativeRootId[];
  /** 对应的视觉提示图（松浦圣卡图，帮助玩家猜词） */
  hintArt?: string;
  /** 封印大门的解谜答案词根 */
  lockSolution?: [NarrativeRootId, NarrativeRootId];
  /** 宝箱内藏的收集卡牌 templateId */
  rewardCardId?: string;
  /** 是否需要踩下地面机关踏板才解锁显现 */
  requiresSwitch?: boolean;
  /** 触发卡牌对战的 Boss ID */
  battleBossId?: OpponentId;
}

// 塞尔达推石块解谜：初始石块位置与目标踏板位置
export const INITIAL_PUSH_BLOCK = { col: 10.5, row: 9.5 };
export const SWITCH_TARGET_TILE = { col: 9, row: 7 };

export const WORLD_PROPS: WorldInteractable[] = [
  // 北部高台：封印圣门 + 两侧树影
  {
    id: 'sealed_gate',
    kind: 'SEALED_GATE',
    col: 10.5,
    row: 1.6,
    solid: true,
    glyphSentence: ['crown', 'ward', 'lantern', 'offer'],
    lockSolution: ['lantern', 'offer'], // 献上「灯薪」开启圣门！
  },
  {
    id: 'stele_altar',
    kind: 'STELE',
    col: 8.2,
    row: 2.6,
    solid: true,
    glyphSentence: ['crown', 'ward', 'lantern', 'offer'],
    hintArt: 'art/creature_1.jpg',
  },
  {
    id: 'stele_altar_2',
    kind: 'STELE',
    col: 12.8,
    row: 2.6,
    solid: true,
    glyphSentence: ['lantern', 'shepherd', 'offer', 'lantern'],
    hintArt: 'art/creature_9.jpg',
  },

  // 中央广场：灯火圣坛 & 满溢泉池 & 灯牧猫头鹰
  {
    id: 'shrine_lantern',
    kind: 'LANTERN_SHRINE',
    col: 9.5,
    row: 6.5,
    solid: true,
    glyphSentence: ['lantern', 'offer'],
    hintArt: 'art/creature_2.jpg',
  },
  {
    id: 'shrine_spring',
    kind: 'SPRING_FOUNTAIN',
    col: 12.5,
    row: 7.5,
    solid: true,
    glyphSentence: ['spring', 'beast', 'spring', 'gaze'],
    hintArt: 'art/creature_4.jpg',
  },
  {
    id: 'npc_owl',
    kind: 'NPC_OWL',
    col: 7.4,
    row: 9.5,
    solid: true,
    glyphSentence: ['lantern', 'shepherd', 'crown', 'ward'],
    hintArt: 'art/creature_9.jpg',
  },

  // 西侧毒沼密林：毒蛙 + 毒沼石碑
  {
    id: 'npc_frog',
    kind: 'NPC_FROG',
    col: 4.5,
    row: 6.3,
    solid: true,
    glyphSentence: ['leaf', 'venom', 'shell', 'venom'],
    hintArt: 'art/creature_3.jpg',
  },
  {
    id: 'stele_swamp',
    kind: 'STELE',
    col: 2.8,
    row: 9.2,
    solid: true,
    glyphSentence: ['shell', 'venom', 'ember', 'beast'],
    hintArt: 'art/creature_6.jpg',
  },

  // 东侧钟楼暗庭：时鸦（Boss1卡牌战） + 药师猫（Boss2卡牌战）
  {
    id: 'npc_raven',
    kind: 'NPC_RAVEN',
    col: 18.0,
    row: 6.6,
    solid: true,
    glyphSentence: ['hourglass', 'wing', 'shadow', 'shell'],
    hintArt: 'art/boss_1.jpg',
    battleBossId: 'boss1',
  },
  {
    id: 'npc_cat',
    kind: 'NPC_CAT',
    col: 18.2,
    row: 9.0,
    solid: true,
    glyphSentence: ['vial', 'shepherd', 'venom', 'puppet'],
    hintArt: 'art/boss_2.jpg',
    battleBossId: 'boss2',
  },

  // 散落在箱庭各处的收集卡牌宝箱（探索解谜奖励）
  {
    id: 'chest_lantern',
    kind: 'CARD_CHEST',
    col: 11.5,
    row: 6.2,
    solid: true,
    rewardCardId: 'p_bio2',
    glyphSentence: ['lantern', 'offer'],
  },
  {
    id: 'chest_swamp',
    kind: 'CARD_CHEST',
    col: 2.5,
    row: 7.4,
    solid: true,
    rewardCardId: 'p_bio6',
    glyphSentence: ['shell', 'venom'],
  },
  {
    id: 'chest_switch_secret',
    kind: 'CARD_CHEST',
    col: 13.5,
    row: 9.4,
    solid: true,
    rewardCardId: 'p_bio7',
    glyphSentence: ['spark', 'wing'],
    requiresSwitch: true, // 推石块压住地面机关踏板后显现！
  },
  {
    id: 'chest_altar_crown',
    kind: 'CARD_CHEST',
    col: 10.5,
    row: 2.4,
    solid: true,
    rewardCardId: 'p_bio9',
    glyphSentence: ['lantern', 'shepherd'],
  },

  // 南部湖畔迎客石碑
  {
    id: 'stele_south',
    kind: 'STELE',
    col: 9.3,
    row: 12.6,
    solid: true,
    glyphSentence: ['crown', 'ward', 'journey', 'spring'],
    hintArt: 'art/creature_1.jpg',
  },

  // 装饰性立体松浦圣树木（Y 排序产生前后遮挡立体感）
  { id: 't1', kind: 'TREE_PINE',  col: 3.0,  row: 5.2, solid: true },
  { id: 't2', kind: 'TREE_ROUND', col: 6.0,  row: 5.4, solid: true },
  { id: 't3', kind: 'TREE_PINE',  col: 14.8, row: 5.4, solid: true },
  { id: 't4', kind: 'TREE_ROUND', col: 14.5, row: 10.1, solid: true },
  { id: 't5', kind: 'TREE_PINE',  col: 5.4,  row: 10.2, solid: true },
  { id: 't6', kind: 'TREE_ROUND', col: 3.1,  row: 10.3, solid: true },
  { id: 't7', kind: 'TREE_PINE',  col: 16.5, row: 10.2, solid: true },
];

/**
 * 破译验证页（Chants of Sennaar 风格：每页 3 个视觉绘本场景图，配对正确后盖章确认！）
 */
export interface VerificationPage {
  id: string;
  entries: {
    root: NarrativeRootId;
    art: string;
    color: string;
  }[];
}

export const VERIFICATION_PAGES: VerificationPage[] = [
  {
    id: 'page_1',
    entries: [
      { root: 'crown',   art: 'art/creature_1.jpg', color: '#c4573b' },
      { root: 'lantern', art: 'art/creature_2.jpg', color: '#d9a441' },
      { root: 'spring',  art: 'art/creature_4.jpg', color: '#4a7b9d' },
    ],
  },
  {
    id: 'page_2',
    entries: [
      { root: 'venom',   art: 'art/creature_3.jpg', color: '#6d4c7d' },
      { root: 'ember',   art: 'art/creature_5.jpg', color: '#cf5e3d' },
      { root: 'shell',   art: 'art/creature_6.jpg', color: '#8f6b47' },
    ],
  },
  {
    id: 'page_3',
    entries: [
      { root: 'shepherd',  art: 'art/creature_9.jpg', color: '#4a5c7a' },
      { root: 'hourglass', art: 'art/boss_1.jpg',     color: '#5f4b6b' },
      { root: 'vial',      art: 'art/boss_2.jpg',     color: '#6e4e7a' },
    ],
  },
];

export const PLAYER_SPAWN = { col: 10.5, row: 12.6 };

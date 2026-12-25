import type { OntoGlyphId, UIGlyphId } from '../components/Glyphs';
import type { ElementType } from '../game/types';

export type SymbolTone = 'gold' | 'jade' | 'ink' | 'crimson';

export type GlyphTokenSpec =
  | {
      kind: 'onto';
      glyphId: string;
      id: OntoGlyphId;
      color?: string;
      size?: number;
    }
  | {
      kind: 'symbol';
      glyphId: string;
      name: string;
      tone?: SymbolTone;
    }
  | {
      kind: 'ui';
      glyphId: string;
      id: UIGlyphId;
      color?: string;
      size?: number;
    }
  | {
      kind: 'dial';
      glyphId: string;
      value: number;
      size?: number;
      bgFill?: string;
      fill?: string;
    }
  | {
      kind: 'op';
      glyphId: string;
      op: 'Add' | 'Subtract' | 'Multiply' | 'Divide' | 'Eq';
    }
  | {
      kind: 'element';
      glyphId: string;
      element: ElementType;
      size?: number;
    };

export type SentenceCategory = 'study' | 'cell' | 'math' | 'door' | 'passage';

export interface SentenceDef {
  id: string;
  category: SentenceCategory;
  meaning: string;
  literal?: string;
  tokens: GlyphTokenSpec[];
}

export const STUDY_SIGN_IDS = [
  'StudySign1',
  'StudySign2',
  'StudySign3',
  'StudySign4',
] as const;

export const CELL_SIGN_IDS = [
  'CellSign1',
  'CellSign2',
  'CellSign3',
  'CellSign4',
] as const;

const CN_NUM = { 1: '一', 2: '二', 3: '三', 4: '四' } as const;

const makeStudySign = (num: 1 | 2 | 3 | 4): SentenceDef => ({
  id: `StudySign${num}`,
  category: 'study',
  meaning: `学习室 ${num}`,
  literal: `西翼第${CN_NUM[num]}间学习室门牌（学习室 · ${num}）`,
  tokens: [
    { kind: 'onto', glyphId: 'onto:study', id: 'study', color: '#2a211d', size: 40 },
    {
      kind: 'dial',
      glyphId: `num:${num}`,
      value: num,
      size: 36,
      bgFill: '#FBF0CD',
      fill: '#D99B26',
    },
  ],
});

const makeCellSign = (num: 1 | 2 | 3 | 4): SentenceDef => ({
  id: `CellSign${num}`,
  category: 'cell',
  meaning: `牢房 ${num}`,
  literal: `东翼第${CN_NUM[num]}间牢房门牌（牢房 · ${num}）`,
  tokens: [
    { kind: 'onto', glyphId: 'onto:cell', id: 'cell', color: '#2a211d', size: 40 },
    {
      kind: 'dial',
      glyphId: `num:${num}`,
      value: num,
      size: 36,
      bgFill: '#F8E2DA',
      fill: '#C4573B',
    },
  ],
});

export const SENTENCE_DEFS: Record<string, SentenceDef> = {
  StudySign1: makeStudySign(1),
  StudySign2: makeStudySign(2),
  StudySign3: makeStudySign(3),
  StudySign4: makeStudySign(4),

  CellSign1: makeCellSign(1),
  CellSign2: makeCellSign(2),
  CellSign3: makeCellSign(3),
  CellSign4: makeCellSign(4),

  Add: {
    id: 'Add',
    category: 'math',
    meaning: '加符文 = 1 + 2 = 3',
    literal: '学习室一的加法法则石碑',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:a', name: 'a', tone: 'jade' },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:1', value: 1, size: 32 },
      { kind: 'op', glyphId: 'op:Add', op: 'Add' },
      { kind: 'dial', glyphId: 'num:2', value: 2, size: 32 },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:3', value: 3, size: 34, bgFill: '#FBF0CD', fill: '#D99B26' },
    ],
  },
  Subtract: {
    id: 'Subtract',
    category: 'math',
    meaning: '减符文 = 3 − 1 = 2',
    literal: '学习室二的减法法则石碑',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:s', name: 's', tone: 'jade' },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:3', value: 3, size: 32 },
      { kind: 'op', glyphId: 'op:Subtract', op: 'Subtract' },
      { kind: 'dial', glyphId: 'num:1', value: 1, size: 32 },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:2', value: 2, size: 34, bgFill: '#FBF0CD', fill: '#D99B26' },
    ],
  },
  Multiply: {
    id: 'Multiply',
    category: 'math',
    meaning: '乘符文 = 2 × 3 = 6',
    literal: '学习室三的乘法法则石碑',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:m', name: 'm', tone: 'jade' },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:2', value: 2, size: 32 },
      { kind: 'op', glyphId: 'op:Multiply', op: 'Multiply' },
      { kind: 'dial', glyphId: 'num:3', value: 3, size: 32 },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:6', value: 6, size: 34, bgFill: '#FBF0CD', fill: '#D99B26' },
    ],
  },
  Divide: {
    id: 'Divide',
    category: 'math',
    meaning: '除符文 = 6 ÷ 2 = 3',
    literal: '学习室四的除法法则石碑',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:d', name: 'd', tone: 'jade' },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:6', value: 6, size: 32 },
      { kind: 'op', glyphId: 'op:Divide', op: 'Divide' },
      { kind: 'dial', glyphId: 'num:2', value: 2, size: 32 },
      { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
      { kind: 'dial', glyphId: 'num:3', value: 3, size: 34, bgFill: '#FBF0CD', fill: '#D99B26' },
    ],
  },

  greenLocked: {
    id: 'greenLocked',
    category: 'door',
    meaning: '翡翠大门已锁，需要来自地下暗渠的翡翠钥匙',
    literal: '翡翠锁 · 不可 → 翡翠钥匙 · 水道',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:jade_lock', name: 'lock', tone: 'jade' },
      { kind: 'onto', glyphId: 'onto:negation', id: 'negation', color: '#c4573b', size: 32 },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:jade_key', name: 'key', tone: 'jade' },
      { kind: 'symbol', glyphId: 'sym:wave', name: 'wave', tone: 'ink' },
    ],
  },
  greenOpen: {
    id: 'greenOpen',
    category: 'door',
    meaning: '使用翡翠钥匙开启大门，可以进入',
    literal: '翡翠钥匙 → 进入 · 完成',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:jade_key', name: 'key', tone: 'jade' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'onto', glyphId: 'onto:enter', id: 'enter', color: '#1f7a5c', size: 36 },
      { kind: 'ui', glyphId: 'ui:check', id: 'check', color: '#52784e', size: 30 },
    ],
  },
  locked: {
    id: 'locked',
    category: 'door',
    meaning: '门已上锁，无法通行，需要金色钥匙',
    literal: '金锁 · 不可 → 金钥匙',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:lock', name: 'lock', tone: 'gold' },
      { kind: 'onto', glyphId: 'onto:negation', id: 'negation', color: '#c4573b', size: 32 },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:key', name: 'key', tone: 'gold' },
    ],
  },
  open: {
    id: 'open',
    category: 'door',
    meaning: '门锁已解开，可以进入',
    literal: '金钥匙 → 进入 · 完成',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:key', name: 'key', tone: 'gold' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'onto', glyphId: 'onto:enter', id: 'enter', color: '#52784e', size: 36 },
      { kind: 'ui', glyphId: 'ui:check', id: 'check', color: '#52784e', size: 30 },
    ],
  },
  GreenKey: {
    id: 'GreenKey',
    category: 'door',
    meaning: '获得翡翠钥匙，可用于开启翡翠大门',
    literal: '翡翠钥匙 → 翡翠锁 · 完成',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:jade_key', name: 'key', tone: 'jade' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:jade_lock', name: 'lock', tone: 'jade' },
      { kind: 'ui', glyphId: 'ui:check', id: 'check', color: '#1f7a5c', size: 30 },
    ],
  },
  Warden: {
    id: 'Warden',
    category: 'door',
    meaning: '与守卫交涉，获得金色钥匙并放行',
    literal: '铁栅守卫 → 金钥匙',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:bars', name: 'bars', tone: 'ink' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:key', name: 'key', tone: 'gold' },
    ],
  },

  SanctumDrop: {
    id: 'SanctumDrop',
    category: 'passage',
    meaning: '从上方翡翠圣殿掉落下来的遗落物',
    literal: '上方圣光 · 向下掉落 → 遗落物 · 暗渠',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:sun', name: 'sun', tone: 'gold' },
      { kind: 'symbol', glyphId: 'sym:down', name: 'down', tone: 'ink' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:card', name: 'card', tone: 'jade' },
      { kind: 'symbol', glyphId: 'sym:wave', name: 'wave', tone: 'jade' },
    ],
  },

  GrateGleam: {
    id: 'GrateGleam',
    category: 'passage',
    meaning: '铁栅栏对面洁净水道深处闪烁着微光',
    literal: '铁栅栏 · 洁净水流 → 彼端微光 · 凝望',
    tokens: [
      { kind: 'symbol', glyphId: 'sym:bars', name: 'bars', tone: 'ink' },
      { kind: 'symbol', glyphId: 'sym:wave', name: 'wave', tone: 'jade' },
      { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 24 },
      { kind: 'symbol', glyphId: 'sym:sun', name: 'sun', tone: 'gold' },
      { kind: 'symbol', glyphId: 'sym:eye', name: 'eye', tone: 'ink' },
    ],
  },

  MicrowaveNote: {
    id: 'MicrowaveNote',
    category: 'passage',
    meaning: '不要加热金属',
    literal: '不要 · 加热 · 金属',
    tokens: [
      { kind: 'onto', glyphId: 'onto:negation', id: 'negation', color: '#c4573b', size: 36 },
      { kind: 'onto', glyphId: 'onto:heat', id: 'heat', color: '#c85a32', size: 38 },
      { kind: 'onto', glyphId: 'onto:metal', id: 'metal', color: '#46585c', size: 38 },
    ],
  },

  FridgeNote: {
    id: 'FridgeNote',
    category: 'passage',
    meaning: '不要食物腐败',
    literal: '不要 · 食物 · 腐败',
    tokens: [
      { kind: 'onto', glyphId: 'onto:negation', id: 'negation', color: '#c4573b', size: 36 },
      { kind: 'onto', glyphId: 'onto:food', id: 'food', color: '#8f6224', size: 38 },
      { kind: 'onto', glyphId: 'onto:rot', id: 'rot', color: '#6b4f78', size: 38 },
    ],
  },
};

const SCENE_ALIASES: Record<string, string> = {
  WardenFront: 'Warden',
  WardenBack: 'Warden',
};

/** Maps any dialog scene ID to its canonical SentenceDef ID (if it is a glyph sentence). */
export function resolveSentenceId(sceneId: string): string | null {
  const canonical = SCENE_ALIASES[sceneId] ?? sceneId;
  return canonical in SENTENCE_DEFS ? canonical : null;
}

export function getSentenceDef(sceneId: string): SentenceDef | null {
  const id = resolveSentenceId(sceneId);
  return id ? SENTENCE_DEFS[id] : null;
}

export interface AnswerGlyphEntry {
  token: GlyphTokenSpec;
  answer: string;
  hint: string;
}

export interface AnswerCodexPage {
  id: string;
  title: string;
  subtitle: string;
  entries: AnswerGlyphEntry[];
  sentences?: SentenceDef[];
}

export const ANSWER_CODEX_PAGES: AnswerCodexPage[] = [
  {
    id: 'rooms',
    title: '区域与房间',
    subtitle: '一层走廊两侧的房间标识与核心本体字',
    entries: [
      {
        token: { kind: 'onto', glyphId: 'onto:study', id: 'study', color: '#2a211d', size: 38 },
        answer: '学习室',
        hint: '西翼四间藏有算符石碑的房间（学习室一至四）',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:cell', id: 'cell', color: '#2a211d', size: 38 },
        answer: '牢房 / 房间',
        hint: '东翼四间带铁栅的囚室（牢房一至四）',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:enter', id: 'enter', color: '#1f7a5c', size: 36 },
        answer: '进入 / 开启',
        hint: '步入拱门、解锁通行或开启新局',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:negation', id: 'negation', color: '#c4573b', size: 34 },
        answer: '否定 / 不可 / 无',
        hint: '断环斜斩，表示封锁、禁止、静音或缺失',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:game', id: 'game', color: '#2a211d', size: 38 },
        answer: '游戏 = 生命',
        hint: '此文明本体论圣字，棋盘与生息同形同义',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:bars', name: 'bars', tone: 'ink' },
        answer: '铁栅 / 看守',
        hint: '牢门栅栏与走廊守卫',
      },
    ],
  },
  {
    id: 'numbers',
    title: '三进制数字',
    subtitle: '内环 1~3 瓣，满 3 进外环（每外环瓣 = 3）',
    entries: [
      {
        token: { kind: 'dial', glyphId: 'num:0', value: 0, size: 36, bgFill: '#EFE7D4' },
        answer: '零（0）',
        hint: '空心虚线圆，表示零或空位',
      },
      {
        token: { kind: 'dial', glyphId: 'num:1', value: 1, size: 36, bgFill: '#FBF0CD', fill: '#D99B26' },
        answer: '一（1）',
        hint: '单环点亮 1 瓣（如学习室一、牢房一）',
      },
      {
        token: { kind: 'dial', glyphId: 'num:2', value: 2, size: 36, bgFill: '#FBF0CD', fill: '#D99B26' },
        answer: '二（2）',
        hint: '单环点亮 2 瓣（如学习室二、牢房二）',
      },
      {
        token: { kind: 'dial', glyphId: 'num:3', value: 3, size: 36, bgFill: '#FBF0CD', fill: '#D99B26' },
        answer: '三（3）',
        hint: '单环点满 3 瓣（如学习室三、牢房三）',
      },
      {
        token: { kind: 'dial', glyphId: 'num:4', value: 4, size: 36, bgFill: '#F8E2DA', fill: '#C4573B' },
        answer: '四（4）',
        hint: '外环 1 瓣（3）+ 内环 1 瓣（1）= 4',
      },
      {
        token: { kind: 'dial', glyphId: 'num:6', value: 6, size: 36, bgFill: '#FBF0CD', fill: '#D99B26' },
        answer: '六（6）',
        hint: '外环 2 瓣（2×3）+ 内环 0 瓣 = 6',
      },
    ],
  },
  {
    id: 'math',
    title: '算符与运算',
    subtitle: '四间学习室石碑所刻的四则运算符号',
    entries: [
      {
        token: { kind: 'symbol', glyphId: 'sym:a', name: 'a', tone: 'jade' },
        answer: '加符文（Add）',
        hint: '三角符文，对应学习室一的加法石碑',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:s', name: 's', tone: 'jade' },
        answer: '减符文（Sub）',
        hint: '圆环符文，对应学习室二的减法石碑',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:m', name: 'm', tone: 'jade' },
        answer: '乘符文（Mul）',
        hint: '菱形符文，对应学习室三的乘法石碑',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:d', name: 'd', tone: 'jade' },
        answer: '除符文（Div）',
        hint: '方印符文，对应学习室四的除法石碑',
      },
      {
        token: { kind: 'op', glyphId: 'op:Add', op: 'Add' },
        answer: '加（+）',
        hint: '交汇星心，两数相加',
      },
      {
        token: { kind: 'op', glyphId: 'op:Subtract', op: 'Subtract' },
        answer: '减（−）',
        hint: '断轨空心，数值相减',
      },
      {
        token: { kind: 'op', glyphId: 'op:Multiply', op: 'Multiply' },
        answer: '乘（×）',
        hint: '交叉金菱，倍增相乘',
      },
      {
        token: { kind: 'op', glyphId: 'op:Divide', op: 'Divide' },
        answer: '除（÷）',
        hint: '上下分星，均分相除',
      },
      {
        token: { kind: 'op', glyphId: 'op:Eq', op: 'Eq' },
        answer: '等于（=）',
        hint: '双平行星轨与平衡菱形，表示等价',
      },
    ],
  },
  {
    id: 'doors',
    title: '门锁、钥匙与通道',
    subtitle: '探索牢房、地下暗渠与密室时的机关标识',
    entries: [
      {
        token: { kind: 'symbol', glyphId: 'sym:lock', name: 'lock', tone: 'gold' },
        answer: '金锁',
        hint: '普通上锁的铁门或封印',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:key', name: 'key', tone: 'gold' },
        answer: '金钥匙',
        hint: '可从守卫处获得的金色钥匙',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:jade_lock', name: 'lock', tone: 'jade' },
        answer: '翡翠锁',
        hint: '通往东侧圣殿的翡翠大门',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:jade_key', name: 'key', tone: 'jade' },
        answer: '翡翠钥匙',
        hint: '藏在地下暗渠中的翡翠钥匙',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:down', name: 'down', tone: 'ink' },
        answer: '向下 / 潜入',
        hint: '通往地下层（暗渠）的下行入口',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:up', name: 'up', tone: 'ink' },
        answer: '向上 / 返回',
        hint: '返回地面层（牢房与学习室层）的阶梯',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:wave', name: 'wave', tone: 'jade' },
        answer: '水道 / 暗渠',
        hint: '地下排水暗渠层',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:sun', name: 'sun', tone: 'gold' },
        answer: '日光 / 地面',
        hint: '地面层与圣殿光辉',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:eye', name: 'eye', tone: 'ink' },
        answer: '窥视 / 密道',
        hint: '隐秘通道或暗墙入口',
      },
      {
        token: { kind: 'symbol', glyphId: 'sym:card', name: 'card', tone: 'jade' },
        answer: '遗落物 / 残页',
        hint: '从上方圣殿掉落到排水口底下的遗物或卡牌',
      },
      {
        token: { kind: 'ui', glyphId: 'ui:arrow_r', id: 'arrow_r', color: '#594b42', size: 28 },
        answer: '指向 / 需要 / 前往',
        hint: '连接条件与结果、或指示去向',
      },
      {
        token: { kind: 'ui', glyphId: 'ui:check', id: 'check', color: '#52784e', size: 30 },
        answer: '完成 / 允许 / 确认',
        hint: '条件已满足或门扉已开启',
      },
    ],
  },
  {
    id: 'guardroom',
    title: '值班室便签',
    subtitle: '贴在看守值班室微波炉与冰箱上的日常提醒字',
    entries: [
      {
        token: { kind: 'onto', glyphId: 'onto:heat', id: 'heat', color: '#c85a32', size: 36 },
        answer: '加热',
        hint: '贴在微波炉便签上，底部微火与上升热浪',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:metal', id: 'metal', color: '#46585c', size: 36 },
        answer: '金属',
        hint: '锻造金属锭与冷光棱面，不可放入微波炉加热',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:food', id: 'food', color: '#8f6224', size: 36 },
        answer: '食物',
        hint: '盛满谷果的食器碗钵，存放于冰箱中',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:rot', id: 'rot', color: '#6b4f78', size: 36 },
        answer: '腐败',
        hint: '干瘪开裂的有机形体与腐气，提醒防食物腐败',
      },
    ],
  },
  {
    id: 'system',
    title: '系统与界面铭文',
    subtitle: '主菜单、设置与石碑界面的零文字象形词',
    entries: [
      {
        token: { kind: 'onto', glyphId: 'onto:resume', id: 'resume', color: '#2a211d', size: 36 },
        answer: '继续游戏 / 续局',
        hint: '衔接上次自动保存的棋局进度',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:save', id: 'save', color: '#2a211d', size: 36 },
        answer: '存档 / 铭刻',
        hint: '将当前进度铭刻入石碑',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:load', id: 'load', color: '#2a211d', size: 36 },
        answer: '读档 / 唤回',
        hint: '从石碑中唤回已记录的进度',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:tune', id: 'tune', color: '#2a211d', size: 36 },
        answer: '设置 / 校准',
        hint: '调节音量、音乐、配音与界面选项',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:sound', id: 'sound', color: '#2a211d', size: 36 },
        answer: '音量 / 声响',
        hint: '控制全局主音量大小',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:music', id: 'music', color: '#2a211d', size: 36 },
        answer: '背景音乐 / 乐音',
        hint: '开关各楼层背景配乐',
      },
      {
        token: { kind: 'onto', glyphId: 'onto:voice', id: 'voice', color: '#2a211d', size: 36 },
        answer: '角色配音 / 语息',
        hint: '开关事件与角色语音合成',
      },
    ],
  },
  {
    id: 'elements',
    title: '十大元素印记',
    subtitle: '卡牌与世界观中的十种基础元素象形',
    entries: [
      { token: { kind: 'element', glyphId: 'elem:无', element: '无', size: 34 }, answer: '无元素', hint: '虚空与无属性' },
      { token: { kind: 'element', glyphId: 'elem:火', element: '火', size: 34 }, answer: '火元素', hint: '烈焰与灼烧' },
      { token: { kind: 'element', glyphId: 'elem:冰', element: '冰', size: 34 }, answer: '冰元素', hint: '寒霜与冻结' },
      { token: { kind: 'element', glyphId: 'elem:水', element: '水', size: 34 }, answer: '水元素', hint: '泉水与潮汐' },
      { token: { kind: 'element', glyphId: 'elem:土', element: '土', size: 34 }, answer: '土元素', hint: '山岩与稳固' },
      { token: { kind: 'element', glyphId: 'elem:草', element: '草', size: 34 }, answer: '草元素', hint: '林木与生长' },
      { token: { kind: 'element', glyphId: 'elem:电', element: '电', size: 34 }, answer: '电元素', hint: '雷霆与闪击' },
      { token: { kind: 'element', glyphId: 'elem:光', element: '光', size: 34 }, answer: '光元素', hint: '辉光与启明' },
      { token: { kind: 'element', glyphId: 'elem:暗', element: '暗', size: 34 }, answer: '暗元素', hint: '夜幕与暗影' },
      { token: { kind: 'element', glyphId: 'elem:风', element: '风', size: 34 }, answer: '风元素', hint: '疾风与流转' },
    ],
  },
  {
    id: 'sentences',
    title: '完整句子释义',
    subtitle: '游戏中全部象形短句的官方完整含义与逐字对照',
    entries: [],
    sentences: Object.values(SENTENCE_DEFS),
  },
];


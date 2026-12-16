import type { ElementType } from './types';

export const ALL_ELEMENTS: ElementType[] = [
  '无', '火', '冰', '水', '土', '草', '电', '光', '暗', '风',
];

// 严格对应表格《元素克制》：key 克制 values 中的元素
export const ELEMENT_COUNTERS: Record<ElementType, ElementType[]> = {
  无: [],
  火: ['冰', '草'],
  冰: ['水'],
  水: ['土'],
  土: ['火', '电'],
  草: ['土'],
  电: ['暗'],
  光: ['暗'],
  暗: ['火', '冰', '水', '土', '草'],
  风: ['火', '光'],
};

export type ElementRelation = 'strong' | 'weak' | 'neutral';

/**
 * 规则 6.9：
 * 若攻击方元素克制被攻击方元素 -> 攻击力 2 倍 ('strong')
 * 若被攻击方元素克制攻击方元素 -> 攻击力 0 ('weak')
 * 若双方互克或均不克制 -> 原攻击力 ('neutral')
 */
export function getElementRelation(
  attacker: ElementType,
  defender: ElementType
): ElementRelation {
  const atkBeatsDef = ELEMENT_COUNTERS[attacker]?.includes(defender) ?? false;
  const defBeatsAtk = ELEMENT_COUNTERS[defender]?.includes(attacker) ?? false;
  if (atkBeatsDef && !defBeatsAtk) return 'strong';
  if (defBeatsAtk && !atkBeatsDef) return 'weak';
  return 'neutral';
}

export interface ElementTheme {
  label: string;
  symbol: string;
  border: string;      // 卡牌边框色（松浦圣低饱和水粉/色铅笔色调）
  bgTint: string;      // 卡面底部淡染
  badgeBg: string;
  badgeText: string;
  glow: string;
}

export const ELEMENT_THEMES: Record<ElementType, ElementTheme> = {
  无: {
    label: '无',
    symbol: '◯',
    border: '#8E8477',
    bgTint: '#EFE9DC',
    badgeBg: '#DDD4C3',
    badgeText: '#4A4238',
    glow: 'rgba(142, 132, 119, 0.35)',
  },
  火: {
    label: '火',
    symbol: '🔥',
    border: '#C4573B',
    bgTint: '#F8E7DF',
    badgeBg: '#E69A82',
    badgeText: '#5C1E10',
    glow: 'rgba(196, 87, 59, 0.45)',
  },
  冰: {
    label: '冰',
    symbol: '❄',
    border: '#6698AD',
    bgTint: '#E5F1F5',
    badgeBg: '#B7DAE6',
    badgeText: '#1F4B5C',
    glow: 'rgba(102, 152, 173, 0.45)',
  },
  水: {
    label: '水',
    symbol: '💧',
    border: '#4A7B9D',
    bgTint: '#E3EEF4',
    badgeBg: '#A6C7DC',
    badgeText: '#193C54',
    glow: 'rgba(74, 123, 157, 0.45)',
  },
  土: {
    label: '土',
    symbol: '⛰',
    border: '#9C734B',
    bgTint: '#F2E8DC',
    badgeBg: '#D4B696',
    badgeText: '#4A3118',
    glow: 'rgba(156, 115, 75, 0.45)',
  },
  草: {
    label: '草',
    symbol: '🌿',
    border: '#5E8A58',
    bgTint: '#E7F0E4',
    badgeBg: '#B4CFAF',
    badgeText: '#23421F',
    glow: 'rgba(94, 138, 88, 0.45)',
  },
  电: {
    label: '电',
    symbol: '⚡',
    border: '#C99B32',
    bgTint: '#F7F1DA',
    badgeBg: '#E8CF84',
    badgeText: '#573F09',
    glow: 'rgba(201, 155, 50, 0.5)',
  },
  光: {
    label: '光',
    symbol: '✦',
    border: '#C9A24B',
    bgTint: '#FBF5E4',
    badgeBg: '#EFE0AF',
    badgeText: '#5C4612',
    glow: 'rgba(201, 162, 75, 0.5)',
  },
  暗: {
    label: '暗',
    symbol: '☾',
    border: '#5F4B6B',
    bgTint: '#EAE4EE',
    badgeBg: '#C0B0CA',
    badgeText: '#2C1E35',
    glow: 'rgba(95, 75, 107, 0.5)',
  },
  风: {
    label: '风',
    symbol: '༄',
    border: '#639A88',
    bgTint: '#E4F1EC',
    badgeBg: '#B3D6CA',
    badgeText: '#1D473B',
    glow: 'rgba(99, 154, 136, 0.45)',
  },
};

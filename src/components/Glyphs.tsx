import React from 'react';
import type { ElementType } from '../game/types';
import { TernaryDial } from './TernaryDial';

export interface GlyphProps {
  size?: number;
  color?: string;
  accent?: string;
}

/* ==================== 1. 十大元素手绘 SVG 造字 ==================== */
export const ElementGlyph: React.FC<{ element: ElementType; size?: number; color?: string }> = ({
  element,
  size = 16,
  color = '#2a211d',
}) => {
  const s = { stroke: color, strokeWidth: 2.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', flexShrink: 0 }}>
      {element === '无' && (
        <g {...s}>
          <circle cx="16" cy="16" r="10" strokeDasharray="4 3" />
          <circle cx="16" cy="16" r="3" />
        </g>
      )}
      {element === '火' && (
        <g {...s}>
          <path d="M16 4 C10 12 7 17 9 23 C11 27 21 27 23 23 C25 17 21 12 16 4 Z" fill="#d96b43" fillOpacity="0.32" />
          <path d="M16 14 C13 18 13 22 16 24 C19 22 19 18 16 14 Z" />
        </g>
      )}
      {element === '冰' && (
        <g {...s}>
          <line x1="16" y1="4" x2="16" y2="28" />
          <line x1="5.6" y1="10" x2="26.4" y2="22" />
          <line x1="26.4" y1="10" x2="5.6" y2="22" />
          <polygon points="16,11 20,16 16,21 12,16" fill="#7cb8cf" fillOpacity="0.35" />
        </g>
      )}
      {element === '水' && (
        <g {...s}>
          <path d="M16 5 C11 13 8 17 8 21 A8 8 0 0 0 24 21 C24 17 21 13 16 5 Z" fill="#5e96ba" fillOpacity="0.32" />
          <path d="M12 21 Q16 24 20 21" />
        </g>
      )}
      {element === '土' && (
        <g {...s}>
          <polygon points="5,25 16,7 27,25" fill="#b3885c" fillOpacity="0.34" />
          <line x1="10" y1="19" x2="22" y2="19" />
        </g>
      )}
      {element === '草' && (
        <g {...s}>
          <path d="M7 25 C7 13 15 7 25 7 C25 17 19 25 7 25 Z" fill="#6ea165" fillOpacity="0.34" />
          <path d="M7 25 L20 12" />
        </g>
      )}
      {element === '电' && (
        <g {...s}>
          <polygon points="18,4 8,17 15,17 13,28 24,14 17,14" fill="#e6be4c" fillOpacity="0.45" />
        </g>
      )}
      {element === '光' && (
        <g {...s}>
          <circle cx="16" cy="16" r="5" fill="#f2cf66" fillOpacity="0.5" />
          <path d="M16 3 L16 8 M16 24 L16 29 M3 16 L8 16 M24 16 L29 16 M7 7 L10.5 10.5 M21.5 21.5 L25 25 M25 7 L21.5 10.5 M10.5 21.5 L7 25" />
        </g>
      )}
      {element === '暗' && (
        <g {...s}>
          <path d="M21 6 A11 11 0 1 0 25 22 A8.5 8.5 0 1 1 21 6 Z" fill="#705782" fillOpacity="0.4" />
          <circle cx="23" cy="12" r="1.6" fill={color} />
        </g>
      )}
      {element === '风' && (
        <g {...s}>
          <path d="M5 13 H20 A4 4 0 1 0 18 7" />
          <path d="M5 19 H23 A4 4 0 1 1 21 25" />
          <path d="M7 16 H15" />
        </g>
      )}
    </svg>
  );
};

/* ==================== 2. 关键词 & 状态单符号 SVG 造字 ==================== */
export type KeywordGlyphId =
  | '嘲讽'
  | '偷袭'
  | '献祭'
  | '满溢'
  | '凋零'
  | '主役'
  | '备品'
  | '元素共鸣'
  | '引唤'
  | '怒火'
  | '固定'
  | '中毒'
  | '燃烧'
  | '冻结'
  | '强壮'
  | '虚弱'
  | '眩晕'
  | '护盾'
  | '不死'
  | '响应'
  | '代表'
  | '前线';

export const KeywordGlyph: React.FC<{ id: KeywordGlyphId; size?: number; color?: string }> = ({
  id,
  size = 18,
  color = '#2a211d',
}) => {
  const s = { stroke: color, strokeWidth: 2.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', flexShrink: 0 }}>
      {/* 嘲讽：绘本盾牌内含锁定圆心 */}
      {id === '嘲讽' && (
        <g {...s}>
          <path d="M16 4 L26 8 V16 C26 22 21 26 16 28 C11 26 6 22 6 16 V8 Z" fill="#6a7f91" fillOpacity="0.28" />
          <circle cx="16" cy="15" r="4.5" />
          <circle cx="16" cy="15" r="1.4" fill={color} />
        </g>
      )}
      {/* 偷袭：越过城墙的弧线匕首 */}
      {id === '偷袭' && (
        <g {...s}>
          <line x1="6" y1="24" x2="26" y2="24" strokeDasharray="3 3" />
          <path d="M7 19 Q16 5 24 14" />
          <polygon points="26,16 20,15 24,10" fill={color} />
        </g>
      )}
      {/* 献祭：圣杯与升腾火苗 */}
      {id === '献祭' && (
        <g {...s}>
          <path d="M10 14 H22 L19 22 H13 Z" fill="#d9a441" fillOpacity="0.35" />
          <line x1="16" y1="22" x2="16" y2="27" />
          <line x1="11" y1="27" x2="21" y2="27" />
          <path d="M16 4 C13 8 13 11 16 12 C19 11 19 8 16 4 Z" fill="#d96b43" fillOpacity="0.5" />
        </g>
      )}
      {/* 满溢：溢出陶壶 + 向上增长尖角 */}
      {id === '满溢' && (
        <g {...s}>
          <path d="M9 15 H23 L21 26 H11 Z" fill="#5e96ba" fillOpacity="0.32" />
          <path d="M12 11 L16 5 L20 11" />
          <path d="M16 5 V15" />
        </g>
      )}
      {/* 凋零：下垂枯叶 + 向下尖角 */}
      {id === '凋零' && (
        <g {...s}>
          <path d="M9 9 H23 L21 19 H11 Z" fill="#705782" fillOpacity="0.28" />
          <path d="M12 22 L16 28 L20 22" />
          <path d="M16 17 V27" />
        </g>
      )}
      {/* 主役：皇冠菱形下加禁止横杠（不可作费用） */}
      {id === '主役' && (
        <g {...s}>
          <polygon points="16,4 25,14 16,24 7,14" fill="#e6be4c" fillOpacity="0.35" />
          <line x1="6" y1="26" x2="26" y2="26" strokeWidth="2.8" />
          <line x1="11" y1="14" x2="21" y2="14" />
        </g>
      )}
      {/* 备品：封闭格子（不可上场） */}
      {id === '备品' && (
        <g {...s}>
          <rect x="6" y="6" width="20" height="20" rx="4" fill="#8e8477" fillOpacity="0.25" />
          <line x1="8" y1="8" x2="24" y2="24" />
          <line x1="24" y1="8" x2="8" y2="24" />
        </g>
      )}
      {/* 元素共鸣：双联共振环 */}
      {id === '元素共鸣' && (
        <g {...s}>
          <circle cx="12" cy="16" r="7" fill="#d96b43" fillOpacity="0.25" />
          <circle cx="20" cy="16" r="7" fill="#e6be4c" fillOpacity="0.25" />
          <circle cx="16" cy="16" r="2" fill={color} />
        </g>
      )}
      {/* 引唤：绘本摇铃与声波 */}
      {id === '引唤' && (
        <g {...s}>
          <path d="M16 6 C11 6 9 11 9 18 L7 22 H25 L23 18 C23 11 21 6 16 6 Z" fill="#d9a441" fillOpacity="0.38" />
          <circle cx="16" cy="25" r="2.2" fill={color} />
          <path d="M4 12 Q2 16 4 20 M28 12 Q30 16 28 20" />
        </g>
      )}
      {/* 怒火：双角爆裂星 */}
      {id === '怒火' && (
        <g {...s}>
          <polygon points="16,4 19,12 27,9 22,16 27,23 19,20 16,28 13,20 5,23 10,16 5,9 13,12" fill="#c94c2e" fillOpacity="0.4" />
        </g>
      )}
      {/* 固定：铁锚石柱 */}
      {id === '固定' && (
        <g {...s}>
          <circle cx="16" cy="8" r="3" />
          <line x1="16" y1="11" x2="16" y2="26" />
          <line x1="10" y1="15" x2="22" y2="15" />
          <path d="M7 20 A9 9 0 0 0 25 20" />
        </g>
      )}
      {/* 中毒：毒液滴与气泡 */}
      {id === '中毒' && (
        <g {...s}>
          <path d="M16 5 C11 13 8 17 8 21 A8 8 0 0 0 24 21 C24 17 21 13 16 5 Z" fill="#7c4f94" fillOpacity="0.45" />
          <circle cx="13.5" cy="20" r="1.5" fill={color} />
          <circle cx="18.5" cy="20" r="1.5" fill={color} />
          <line x1="13" y1="24" x2="19" y2="24" />
        </g>
      )}
      {/* 燃烧：三舌余烬 */}
      {id === '燃烧' && (
        <g {...s}>
          <path d="M16 4 C10 12 7 18 10 24 C12 27 20 27 22 24 C25 18 22 12 16 4 Z" fill="#d95338" fillOpacity="0.5" />
          <path d="M16 13 C14 17 14 21 16 23 C18 21 18 17 16 13 Z" fill="#f7d674" />
        </g>
      )}
      {/* 冻结：六芒霜晶 */}
      {id === '冻结' && (
        <g {...s}>
          <line x1="16" y1="4" x2="16" y2="28" />
          <line x1="5.6" y1="10" x2="26.4" y2="22" />
          <line x1="26.4" y1="10" x2="5.6" y2="22" />
          <circle cx="16" cy="16" r="4" fill="#7ac0db" fillOpacity="0.5" />
        </g>
      )}
      {/* 强壮：双层上扬利刃 */}
      {id === '强壮' && (
        <g {...s}>
          <path d="M7 22 L16 12 L25 22" strokeWidth="2.8" />
          <path d="M9 14 L16 6 L23 14" strokeWidth="2.8" />
        </g>
      )}
      {/* 虚弱：双层下折钝刃 */}
      {id === '虚弱' && (
        <g {...s}>
          <path d="M7 10 L16 20 L25 10" strokeWidth="2.8" />
          <path d="M9 18 L16 26 L23 18" strokeWidth="2.8" />
        </g>
      )}
      {/* 眩晕：螺旋晕环 */}
      {id === '眩晕' && (
        <g {...s}>
          <path d="M16 16 m-1 0 a1 1 0 1 0 2 0 a3 3 0 1 0 -6 0 a5 5 0 1 0 10 0 a7 7 0 1 0 -14 0 a9 9 0 1 0 18 0" />
        </g>
      )}
      {/* 护盾：六边结界 */}
      {id === '护盾' && (
        <g {...s}>
          <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" fill="#7daac2" fillOpacity="0.35" />
        </g>
      )}
      {/* 不死：无限衔尾 */}
      {id === '不死' && (
        <g {...s}>
          <path d="M11 16 C7 11 4 19 9 20 C13 21 19 11 23 12 C28 13 25 21 21 16 C17 11 13 21 11 16 Z" />
        </g>
      )}
      {/* 响应：折返闪电环 */}
      {id === '响应' && (
        <g {...s}>
          <path d="M24 12 A9 9 0 1 0 23 21" />
          <polygon points="26,14 20,12 24,7" fill={color} />
          <path d="M17 10 L13 17 H17 L15 22" />
        </g>
      )}
      {/* 代表自己：太阳王冠印 */}
      {id === '代表' && (
        <g {...s}>
          <path d="M5 23 L7 10 L13 16 L16 7 L19 16 L25 10 L27 23 Z" fill="#f2cf66" fillOpacity="0.65" />
          <line x1="6" y1="26" x2="26" y2="26" />
        </g>
      )}
      {/* 前线：双横战线与箭头 */}
      {id === '前线' && (
        <g {...s}>
          <line x1="4" y1="16" x2="24" y2="16" strokeWidth="2.8" />
          <polygon points="28,16 21,11 21,21" fill={color} />
        </g>
      )}
    </svg>
  );
};

/* ==================== 3. 通用 UI 造字符号（零文字界面全套） ==================== */
export type UIGlyphId =
  | 'sword'       // 攻击 AT
  | 'heart'       // 生命 LF
  | 'mana'        // 魔力 MG
  | 'creature'    // 生物类型
  | 'event'       // 事件类型
  | 'deck'        // 牌组 DE
  | 'reserve'     // 保留 EX
  | 'hand'        // 手牌 HD
  | 'discard'     // 弃牌 DR
  | 'exile'       // 除外/撕毁
  | 'board'       // 5x3 战场
  | 'arrow_r'     // 箭头 →
  | 'swap'        // 交换 ⇄
  | 'draw'        // 抽牌
  | 'summon'      // 落场/征召
  | 'move'        // 移动脚印
  | 'escape'      // 逃跑
  | 'end_turn'    // 沙漏/结束回合
  | 'play'        // 翻开绘本/开始
  | 'codex'       // 图鉴/克制表
  | 'dice'        // 骰子
  | 'check'       // 确认 ✓
  | 'cancel'      // 取消 ✕
  | 'eye'         // 窥视/观顶
  | 'copy'        // 复制
  | 'stack'       // LIFO 堆叠
  | 'direct'      // 直接攻击牌堆
  | 'infinity'    // 永久修正
  | 'target'      // 瞄准目标
  | 'trophy'      // 胜利
  | 'leaf_fall'   // 失败
  | 'sound_on'
  | 'sound_off'
  | 'home'
  | 'refresh'
  | 'warning'
  | 'turn_sun'    // 回合太阳
  | 'turn_moon';  // 对手月亮

export const UIGlyph: React.FC<{ id: UIGlyphId; size?: number; color?: string }> = ({
  id,
  size = 18,
  color = 'currentColor',
}) => {
  const s = { stroke: color, strokeWidth: 2.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', flexShrink: 0 }}>
      {id === 'sword' && (
        <g {...s}>
          <path d="M25 7 L11 21 M25 7 L19 7 M25 7 L25 13" />
          <line x1="9" y1="17" x2="15" y2="23" />
          <line x1="7" y1="25" x2="11" y2="21" />
        </g>
      )}
      {id === 'heart' && (
        <g {...s}>
          <path d="M16 26 C16 26 5 19 5 12 A5.5 5.5 0 0 1 16 10 A5.5 5.5 0 0 1 27 12 C27 19 16 26 16 26 Z" fill={color} fillOpacity="0.24" />
        </g>
      )}
      {id === 'mana' && (
        <g {...s}>
          <polygon points="16,4 25,16 16,28 7,16" fill={color} fillOpacity="0.24" />
          <circle cx="16" cy="16" r="2.5" fill={color} />
        </g>
      )}
      {id === 'creature' && (
        <g {...s}>
          <circle cx="16" cy="18" r="7" />
          <path d="M11 12 L9 6 L14 10 M21 12 L23 6 L18 10" />
          <circle cx="13.5" cy="17.5" r="1" fill={color} />
          <circle cx="18.5" cy="17.5" r="1" fill={color} />
        </g>
      )}
      {id === 'event' && (
        <g {...s}>
          <path d="M8 6 H24 V24 Q16 28 8 24 Z" />
          <line x1="12" y1="12" x2="20" y2="12" />
          <line x1="12" y1="17" x2="20" y2="17" />
        </g>
      )}
      {id === 'deck' && (
        <g {...s}>
          <rect x="8" y="6" width="14" height="19" rx="2.5" />
          <path d="M12 28 H24 V10" />
        </g>
      )}
      {id === 'reserve' && (
        <g {...s}>
          <rect x="6" y="11" width="20" height="15" rx="3" />
          <path d="M11 11 V8 A5 5 0 0 1 21 8 V11" />
          <line x1="6" y1="17" x2="26" y2="17" />
        </g>
      )}
      {id === 'hand' && (
        <g {...s}>
          <rect x="6" y="10" width="9" height="14" rx="2" transform="rotate(-14 10 17)" />
          <rect x="12" y="8" width="9" height="14" rx="2" />
          <rect x="17" y="10" width="9" height="14" rx="2" transform="rotate(14 21 17)" />
        </g>
      )}
      {id === 'discard' && (
        <g {...s}>
          <path d="M8 26 V13 A8 8 0 0 1 24 13 V26 Z" />
          <line x1="5" y1="26" x2="27" y2="26" />
          <line x1="16" y1="12" x2="16" y2="20" />
          <line x1="12" y1="15" x2="20" y2="15" />
        </g>
      )}
      {id === 'exile' && (
        <g {...s}>
          <path d="M7 6 H14 L12 16 L15 26 H7 Z" />
          <path d="M18 6 H25 V26 H19 L16 16 Z" />
        </g>
      )}
      {id === 'board' && (
        <g {...s}>
          <rect x="5" y="7" width="22" height="18" rx="2" />
          <line x1="5" y1="16" x2="27" y2="16" />
          <line x1="12" y1="7" x2="12" y2="25" />
          <line x1="20" y1="7" x2="20" y2="25" />
        </g>
      )}
      {id === 'arrow_r' && (
        <g {...s}>
          <line x1="5" y1="16" x2="25" y2="16" />
          <polyline points="19,10 26,16 19,22" />
        </g>
      )}
      {id === 'swap' && (
        <g {...s}>
          <path d="M6 12 H24 L20 8" />
          <path d="M26 20 H8 L12 24" />
        </g>
      )}
      {id === 'draw' && (
        <g {...s}>
          <rect x="9" y="10" width="14" height="17" rx="2.5" />
          <path d="M16 15 V4 M12 8 L16 4 L20 8" />
        </g>
      )}
      {id === 'summon' && (
        <g {...s}>
          <path d="M16 5 V21 M10 15 L16 21 L22 15" />
          <ellipse cx="16" cy="25" rx="10" ry="3" />
        </g>
      )}
      {id === 'move' && (
        <g {...s}>
          <ellipse cx="11" cy="14" rx="3.5" ry="5" transform="rotate(-15 11 14)" />
          <ellipse cx="21" cy="19" rx="3.5" ry="5" transform="rotate(15 21 19)" />
        </g>
      )}
      {id === 'escape' && (
        <g {...s}>
          <path d="M6 16 H22 M17 10 L23 16 L17 22" />
          <path d="M25 7 V25" />
        </g>
      )}
      {id === 'end_turn' && (
        <g {...s}>
          <line x1="8" y1="5" x2="24" y2="5" />
          <line x1="8" y1="27" x2="24" y2="27" />
          <path d="M10 5 C10 13 16 15 16 16 C16 17 10 19 10 27" />
          <path d="M22 5 C22 13 16 15 16 16 C16 17 22 19 22 27" />
        </g>
      )}
      {id === 'play' && (
        <g {...s}>
          <polygon points="9,6 26,16 9,26" fill={color} fillOpacity="0.28" />
        </g>
      )}
      {id === 'codex' && (
        <g {...s}>
          <path d="M5 7 Q16 5 16 9 V26 Q16 23 5 25 Z" />
          <path d="M27 7 Q16 5 16 9 V26 Q16 23 27 25 Z" />
        </g>
      )}
      {id === 'dice' && (
        /* 随机符号：散乱的圆环断弧与倾斜飘散的扇形碎片（与三进制整齐同心环形成秩序/随机对照） */
        <g {...s}>
          {/* 散开的圆环断弧 */}
          <path d="M7 11 A11 11 0 0 1 19 5" />
          <path d="M26 16 A11 11 0 0 1 16 27" />
          {/* 倾斜散落的扇形碎片 1（左上） */}
          <path d="M13 15 L6 18 A8 8 0 0 0 12 24 Z" fill={color} fillOpacity="0.32" />
          {/* 倾斜散落的扇形碎片 2（右上） */}
          <path d="M18 14 L23 7 A8 8 0 0 1 27 14 Z" fill={color} fillOpacity="0.45" />
          {/* 飘离圆心的孤立小点 */}
          <circle cx="16.5" cy="18.5" r="1.7" fill={color} />
        </g>
      )}
      {id === 'check' && (
        <g {...s}>
          <polyline points="6,17 13,24 26,9" strokeWidth="3" />
        </g>
      )}
      {id === 'cancel' && (
        <g {...s}>
          <line x1="8" y1="8" x2="24" y2="24" strokeWidth="2.8" />
          <line x1="24" y1="8" x2="8" y2="24" strokeWidth="2.8" />
        </g>
      )}
      {id === 'eye' && (
        <g {...s}>
          <path d="M4 16 Q16 6 28 16 Q16 26 4 16 Z" />
          <circle cx="16" cy="16" r="4" />
          <circle cx="16" cy="16" r="1.3" fill={color} />
        </g>
      )}
      {id === 'copy' && (
        <g {...s}>
          <rect x="6" y="10" width="13" height="16" rx="2" />
          <path d="M13 10 V6 H25 V21 H19" />
        </g>
      )}
      {id === 'stack' && (
        <g {...s}>
          <polygon points="16,5 27,11 16,17 5,11" />
          <polyline points="5,17 16,23 27,17" />
          <polyline points="5,22 16,28 27,22" />
        </g>
      )}
      {id === 'direct' && (
        <g {...s}>
          <path d="M18 4 L9 17 H16 L13 28 L24 14 H17 Z" fill={color} fillOpacity="0.3" />
        </g>
      )}
      {id === 'infinity' && (
        <g {...s}>
          <path d="M10 16 C6 11 4 21 10 21 C14 21 18 11 22 11 C28 11 26 21 22 21 C18 21 14 11 10 16 Z" />
        </g>
      )}
      {id === 'target' && (
        <g {...s}>
          <circle cx="16" cy="16" r="9" />
          <circle cx="16" cy="16" r="3" />
          <line x1="16" y1="3" x2="16" y2="8" />
          <line x1="16" y1="24" x2="16" y2="29" />
          <line x1="3" y1="16" x2="8" y2="16" />
          <line x1="24" y1="16" x2="29" y2="16" />
        </g>
      )}
      {id === 'trophy' && (
        <g {...s}>
          <path d="M9 6 H23 V14 A7 7 0 0 1 9 14 Z" fill={color} fillOpacity="0.3" />
          <path d="M9 9 H5 V13 A4 4 0 0 0 9 16 M23 9 H27 V13 A4 4 0 0 1 23 16" />
          <line x1="16" y1="21" x2="16" y2="26" />
          <line x1="10" y1="26" x2="22" y2="26" />
        </g>
      )}
      {id === 'leaf_fall' && (
        <g {...s}>
          <path d="M8 24 C8 12 18 6 25 8 C24 18 17 24 8 24 Z" />
          <path d="M8 24 L20 12" />
        </g>
      )}
      {id === 'sound_on' && (
        <g {...s}>
          <polygon points="6,12 12,12 18,7 18,25 12,20 6,20" fill={color} fillOpacity="0.25" />
          <path d="M22 11 Q26 16 22 21" />
          <path d="M25 8 Q30 16 25 24" />
        </g>
      )}
      {id === 'sound_off' && (
        <g {...s}>
          <polygon points="6,12 12,12 18,7 18,25 12,20 6,20" fill={color} fillOpacity="0.25" />
          <line x1="22" y1="12" x2="28" y2="20" />
          <line x1="28" y1="12" x2="22" y2="20" />
        </g>
      )}
      {id === 'home' && (
        <g {...s}>
          <polyline points="5,15 16,5 27,15" />
          <path d="M8 14 V26 H24 V14" />
        </g>
      )}
      {id === 'refresh' && (
        <g {...s}>
          <path d="M24 12 A9 9 0 1 0 23 21" />
          <polyline points="20,12 25,12 25,7" />
        </g>
      )}
      {id === 'warning' && (
        <g {...s}>
          <polygon points="16,4 28,26 4,26" fill={color} fillOpacity="0.2" />
          <line x1="16" y1="12" x2="16" y2="19" />
          <circle cx="16" cy="23" r="1.2" fill={color} />
        </g>
      )}
      {id === 'turn_sun' && (
        <g {...s}>
          <circle cx="16" cy="16" r="6" fill={color} fillOpacity="0.3" />
          <path d="M16 3 V7 M16 25 V29 M3 16 H7 M25 16 H29 M7 7 L10 10 M22 22 L25 25 M25 7 L22 10 M10 22 L7 25" />
        </g>
      )}
      {id === 'turn_moon' && (
        <g {...s}>
          <path d="M21 6 A11 11 0 1 0 25 22 A8.5 8.5 0 1 1 21 6 Z" fill={color} fillOpacity="0.3" />
        </g>
      )}
    </svg>
  );
};

/* ==================== 4. 叙事词根（18 个原子象形字）与卡牌双词根复合名印 ==================== */
export type NarrativeRootId =
  | 'crown'     // 冠：主宰、己身、契约核心
  | 'ward'      // 守：盾壁、阻挡、庇护
  | 'lantern'   // 灯：微火、灯灵、引路之光
  | 'offer'     // 献：薪柴、祭坛、化为代价
  | 'leaf'      // 林：草木、生长、林野
  | 'venom'     // 毒：紫露、沼泽、缓慢侵蚀
  | 'spring'    // 泉：流水、水镜、满溢之源
  | 'beast'     // 兽：林野走兽、灵兽
  | 'ember'     // 烬：余火、灼热、烈焰
  | 'shell'     // 壳：甲壳、石屋、坚硬载体
  | 'spark'     // 雷：疾电、闪击、骤变
  | 'wing'      // 翼：飞禽、滑翔、高空来客
  | 'journey'   // 旅：行囊、归途、迁徙置换
  | 'shepherd'  // 牧：牧杖、汇聚、召唤驱使
  | 'gaze'      // 窥：慧眼、预知、审视
  | 'mist'      // 雾：无色、褪色、遗忘之境
  | 'shadow'    // 影：暗幕、夜色、低语
  | 'hourglass' // 时：沙漏、钟楼、轮回终焉
  | 'vial'      // 药：秘药瓶、灾厄容器
  | 'puppet'    // 傀：丝线木偶、替身造物
  | 'frost';    // 霜：寒冰、凝滞、冬霜

/**
 * 叙事原子象形词根：极简手绘单字，既用于卡牌复合名，也用于世界观叙事石碑
 */
export const RootGlyph: React.FC<{ id: NarrativeRootId; size?: number; color?: string }> = ({
  id,
  size = 16,
  color = '#2a211d',
}) => {
  const s = { stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style={{ display: 'block', flexShrink: 0 }}>
      <g {...s}>
        {id === 'crown' && (
          <><path d="M5 20 L7 9 L12 14 L14 6 L16 14 L21 9 L23 20 Z" /><line x1="6" y1="23" x2="22" y2="23" /></>
        )}
        {id === 'ward' && (
          <><path d="M14 4 L22 7 V14 C22 19 18 22 14 24 C10 22 6 19 6 14 V7 Z" /><line x1="14" y1="9" x2="14" y2="19" /></>
        )}
        {id === 'lantern' && (
          <><path d="M14 4 C12 7 12 9 14 10 C16 9 16 7 14 4 Z" /><rect x="9" y="11" width="10" height="11" rx="3" /><line x1="11" y1="24" x2="17" y2="24" /></>
        )}
        {id === 'offer' && (
          <><path d="M8 12 H20 L17 19 H11 Z" /><line x1="14" y1="19" x2="14" y2="24" /><line x1="10" y1="24" x2="18" y2="24" /><path d="M11 8 Q14 4 17 8" /></>
        )}
        {id === 'leaf' && (
          <><path d="M6 22 C6 12 13 6 22 6 C22 15 16 22 6 22 Z" /><line x1="6" y1="22" x2="17" y2="11" /></>
        )}
        {id === 'venom' && (
          <><path d="M14 4 C10 11 7 14 7 18 A7 7 0 0 0 21 18 C21 14 18 11 14 4 Z" /><circle cx="12" cy="18" r="1.2" fill={color} /><circle cx="16" cy="18" r="1.2" fill={color} /></>
        )}
        {id === 'spring' && (
          <><path d="M5 11 Q10 7 14 11 T23 11" /><path d="M5 17 Q10 13 14 17 T23 17" /><circle cx="14" cy="22" r="2" /></>
        )}
        {id === 'beast' && (
          <><path d="M9 11 L7 5 L12 9 M19 11 L21 5 L16 9" /><circle cx="14" cy="16" r="6" /><circle cx="12" cy="15.5" r="1" fill={color} /><circle cx="16" cy="15.5" r="1" fill={color} /></>
        )}
        {id === 'ember' && (
          <><path d="M14 4 C9 10 7 15 9 20 C11 23 17 23 19 20 C21 15 19 10 14 4 Z" /><circle cx="14" cy="17" r="2.2" fill={color} /></>
        )}
        {id === 'shell' && (
          <><path d="M5 20 A9 10 0 0 1 23 20 Z" /><line x1="5" y1="20" x2="23" y2="20" /><path d="M14 10 V20" /></>
        )}
        {id === 'spark' && (
          <polygon points="16,4 8,15 14,15 12,24 20,12 14,12" />
        )}
        {id === 'wing' && (
          <><path d="M4 16 Q11 6 24 8 Q18 15 14 21 Q9 21 4 16 Z" /><path d="M10 15 Q15 12 20 11" /></>
        )}
        {id === 'journey' && (
          <><rect x="7" y="10" width="14" height="12" rx="3" /><path d="M11 10 V7 A3 3 0 0 1 17 7 V10" /><line x1="7" y1="15" x2="21" y2="15" /></>
        )}
        {id === 'shepherd' && (
          <><path d="M14 24 V9 A4 4 0 0 1 22 9" /><circle cx="9" cy="15" r="2" /><circle cx="9" cy="21" r="2" /></>
        )}
        {id === 'gaze' && (
          <><path d="M4 14 Q14 6 24 14 Q14 22 4 14 Z" /><circle cx="14" cy="14" r="3" /><circle cx="14" cy="14" r="1" fill={color} /></>
        )}
        {id === 'mist' && (
          <><circle cx="14" cy="14" r="8" strokeDasharray="3.5 3" /><path d="M9 14 H19" /></>
        )}
        {id === 'shadow' && (
          <><path d="M18 6 A9 9 0 1 0 21 20 A7 7 0 1 1 18 6 Z" /><circle cx="20" cy="11" r="1.4" fill={color} /></>
        )}
        {id === 'hourglass' && (
          <><line x1="7" y1="5" x2="21" y2="5" /><line x1="7" y1="23" x2="21" y2="23" /><path d="M9 5 L19 23 M19 5 L9 23" /></>
        )}
        {id === 'vial' && (
          <><line x1="11" y1="5" x2="17" y2="5" /><path d="M12 5 V10 L7 19 A4 4 0 0 0 11 23 H17 A4 4 0 0 0 21 19 L16 10 V5" /><line x1="9" y1="18" x2="19" y2="18" /></>
        )}
        {id === 'puppet' && (
          <><line x1="6" y1="6" x2="22" y2="6" /><line x1="10" y1="6" x2="10" y2="14" /><line x1="18" y1="6" x2="18" y2="14" /><circle cx="14" cy="18" r="5" /></>
        )}
        {id === 'frost' && (
          <><line x1="14" y1="4" x2="14" y2="24" /><line x1="5.5" y1="9" x2="22.5" y2="19" /><line x1="22.5" y1="9" x2="5.5" y2="19" /></>
        )}
      </g>
    </svg>
  );
};

/**
 * 卡牌双词根复合名映射（所有词根均可直接复用在游戏叙事中）
 */
export const CARD_NAME_ROOTS: Record<string, [NarrativeRootId, NarrativeRootId]> = {
  // 包1：旅人牌组
  p_bio1: ['crown', 'ward'],      // 冠守
  p_bio2: ['lantern', 'offer'],   // 灯薪
  p_bio3: ['leaf', 'venom'],      // 林露
  p_bio4: ['spring', 'beast'],    // 泉兽
  p_bio5: ['ember', 'beast'],     // 烬狐
  p_bio6: ['shell', 'venom'],     // 壳沼
  p_bio7: ['spark', 'wing'],      // 雷翼
  p_bio8: ['ember', 'journey'],   // 烬旅
  p_bio9: ['lantern', 'shepherd'],// 灯牧
  p_evt1: ['ember', 'leaf'],      // 烬愈
  p_evt2: ['leaf', 'journey'],    // 林拾
  p_evt3: ['spring', 'ward'],     // 镜守
  p_evt4: ['spring', 'gaze'],     // 泉窥
  p_evt5: ['spark', 'journey'],   // 雷归
  p_evt6: ['ember', 'shepherd'],  // 烬漫
  p_evt7: ['mist', 'shell'],      // 雾褪
  p_evt8: ['journey', 'shell'],   // 囊换
  p_evt9: ['mist', 'offer'],      // 雾献

  // 包2：对手1（钟楼光暗）
  e1_boss: ['hourglass', 'wing'], // 时鸦
  e1_bio1: ['shadow', 'shell'],   // 影壳
  e1_bio2: ['lantern', 'ward'],   // 灯守
  e1_evt1: ['shadow', 'mist'],    // 影蚀

  // 包2：对手2（秘药傀儡师）
  e2_boss: ['vial', 'shepherd'],  // 药牧
  e2_bio1: ['venom', 'puppet'],   // 毒傀
  e2_bio2: ['ember', 'puppet'],   // 烬傀
  e2_bio3: ['frost', 'puppet'],   // 霜傀
  e2_bio4: ['shadow', 'puppet'],  // 影傀
  e2_bio5: ['shell', 'puppet'],   // 石傀
  e2_evt1: ['wing', 'gaze'],      // 翼窥
  e2_evt2: ['vial', 'venom'],     // 灾瓶
};

/**
 * 卡牌顶部居中复合象形名印：[词根A] · [词根B]
 */
export const CardSigil: React.FC<{ templateId: string; size?: number; color?: string }> = ({
  templateId,
  size = 18,
  color = '#2a211d',
}) => {
  const pair = CARD_NAME_ROOTS[templateId] ?? ['mist', 'shell'];
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: Math.max(2, Math.round(size * 0.14)) }}>
      <RootGlyph id={pair[0]} size={size} color={color} />
      <span
        style={{
          width: Math.max(2.5, size * 0.16),
          height: Math.max(2.5, size * 0.16),
          borderRadius: '50%',
          background: color,
          opacity: 0.45,
          display: 'block',
        }}
      />
      <RootGlyph id={pair[1]} size={size} color={color} />
    </div>
  );
};

/* ==================== 5. 卡牌效果纯符号句（零文字规则表达） ==================== */
export const CardEffectSentence: React.FC<{
  templateId: string;
  size?: number;
}> = ({ templateId, size = 16 }) => {
  const gap = Math.max(3, Math.round(size * 0.25));
  const dialSz = Math.round(size * 1.08);
  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap,
  };

  switch (templateId) {
    case 'p_bio1': // 嘲讽 + 代表自己
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="嘲讽" size={size} />
          <KeywordGlyph id="代表" size={size} />
        </div>
      );
    case 'p_bio2': // 献祭
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="献祭" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <UIGlyph id="exile" size={size} />
        </div>
      );
    case 'p_bio3': // 攻击造伤 -> 中毒1
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <KeywordGlyph id="中毒" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#7c4f94" minRings={1} />
        </div>
      );
    case 'p_bio4': // 满溢（作费用洗回且魔力+1）
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="满溢" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <UIGlyph id="deck" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#d9a441" signed="plus" minRings={1} />
        </div>
      );
    case 'p_bio5': // 元素共鸣1
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="元素共鸣" size={size} />
          <ElementGlyph element="火" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#d96b43" signed="plus" minRings={1} />
        </div>
      );
    case 'p_bio6': // 置入战场 -> 中毒3
      return (
        <div style={rowStyle}>
          <UIGlyph id="summon" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <KeywordGlyph id="中毒" size={size} />
          <TernaryDial value={3} size={dialSz} fill="#7c4f94" minRings={2} />
        </div>
      );
    case 'p_bio7': // 偷袭
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="偷袭" size={size} />
        </div>
      );
    case 'p_bio8': // 对手回合结束 -> 置入牌堆底
      return (
        <div style={rowStyle}>
          <UIGlyph id="turn_moon" size={size} />
          <UIGlyph id="end_turn" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <UIGlyph id="deck" size={size} />
        </div>
      );
    case 'p_bio9': // 攻击造伤 -> 复制1张[烛火小灵]进弃牌；主役
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="copy" size={size} />
          <KeywordGlyph id="献祭" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="discard" size={size} />
        </div>
      );
    case 'p_evt1': // 1目标受1伤后回满血
      return (
        <div style={rowStyle}>
          <UIGlyph id="target" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#c94c2e" signed="minus" minRings={1} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="heart" size={size} color="#4d7a47" />
        </div>
      );
    case 'p_evt2': // 抽3，随机弃1
      return (
        <div style={rowStyle}>
          <UIGlyph id="draw" size={size} />
          <TernaryDial value={3} size={dialSz} fill="#5e8a58" minRings={2} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="dice" size={size * 0.9} />
          <UIGlyph id="discard" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#8e8477" minRings={1} />
        </div>
      );
    case 'p_evt3': // 响应：改向攻击目标 + 强壮1
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="响应" size={size} />
          <UIGlyph id="sword" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <KeywordGlyph id="强壮" size={size} />
          <TernaryDial value={1} size={dialSz} fill="#c98a22" minRings={1} />
        </div>
      );
    case 'p_evt4': // 窥视双方牌顶3张并重排
      return (
        <div style={rowStyle}>
          <UIGlyph id="eye" size={size} />
          <UIGlyph id="deck" size={size} />
          <TernaryDial value={3} size={dialSz} fill="#4a7b9d" minRings={2} />
          <UIGlyph id="swap" size={size * 0.9} />
        </div>
      );
    case 'p_evt5': // 己方前线全体回手
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="前线" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <UIGlyph id="hand" size={size} />
        </div>
      );
    case 'p_evt6': // 3目标燃烧2
      return (
        <div style={rowStyle}>
          <UIGlyph id="target" size={size} />
          <TernaryDial value={3} size={dialSz} fill="#c94c2e" minRings={2} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <KeywordGlyph id="燃烧" size={size} />
          <TernaryDial value={2} size={dialSz} fill="#c94c2e" minRings={1} />
        </div>
      );
    case 'p_evt7': // 全场元素变为无
      return (
        <div style={rowStyle}>
          <UIGlyph id="board" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.85} />
          <ElementGlyph element="无" size={size} />
        </div>
      );
    case 'p_evt8': // 手牌与保留区等量交换
      return (
        <div style={rowStyle}>
          <UIGlyph id="hand" size={size} />
          <UIGlyph id="swap" size={size} />
          <UIGlyph id="reserve" size={size} />
        </div>
      );
    case 'p_evt9': // 弃牌区5种元素 -> 弃牌区某元素作费用
      return (
        <div style={rowStyle}>
          <UIGlyph id="discard" size={size} />
          <TernaryDial value={5} size={dialSz} fill="#d9a441" minRings={2} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="mana" size={size} />
        </div>
      );
    case 'e1_boss': // 置入战场抽2
      return (
        <div style={rowStyle}>
          <UIGlyph id="summon" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="draw" size={size} />
          <TernaryDial value={2} size={dialSz} fill="#c9a24b" minRings={1} />
          <KeywordGlyph id="代表" size={size} />
        </div>
      );
    case 'e1_bio1':
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="嘲讽" size={size} />
        </div>
      );
    case 'e1_evt1': // 1目标永久攻击-1
      return (
        <div style={rowStyle}>
          <UIGlyph id="target" size={size} />
          <UIGlyph id="sword" size={size * 0.9} />
          <TernaryDial value={1} size={dialSz} fill="#5f4b6b" signed="minus" minRings={1} />
          <UIGlyph id="infinity" size={size * 0.9} />
        </div>
      );
    case 'e2_boss': // 代表 + 备品 + 凋零
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="代表" size={size} />
          <KeywordGlyph id="备品" size={size} />
          <KeywordGlyph id="凋零" size={size} />
        </div>
      );
    case 'e2_bio1':
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.75} />
          <KeywordGlyph id="中毒" size={size} />
          <KeywordGlyph id="引唤" size={size} />
        </div>
      );
    case 'e2_bio2':
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.75} />
          <KeywordGlyph id="燃烧" size={size} />
          <KeywordGlyph id="引唤" size={size} />
        </div>
      );
    case 'e2_bio3':
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.75} />
          <KeywordGlyph id="冻结" size={size} />
          <KeywordGlyph id="引唤" size={size} />
        </div>
      );
    case 'e2_bio4':
      return (
        <div style={rowStyle}>
          <UIGlyph id="sword" size={size * 0.9} />
          <UIGlyph id="arrow_r" size={size * 0.75} />
          <KeywordGlyph id="虚弱" size={size} />
          <KeywordGlyph id="引唤" size={size} />
        </div>
      );
    case 'e2_bio5':
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="怒火" size={size} />
          <KeywordGlyph id="固定" size={size} />
        </div>
      );
    case 'e2_evt1':
      return (
        <div style={rowStyle}>
          <UIGlyph id="board" size={size} />
          <UIGlyph id="arrow_r" size={size * 0.8} />
          <UIGlyph id="draw" size={size} />
        </div>
      );
    case 'e2_evt2':
      return (
        <div style={rowStyle}>
          <KeywordGlyph id="中毒" size={size * 0.9} />
          <KeywordGlyph id="燃烧" size={size * 0.9} />
          <KeywordGlyph id="冻结" size={size * 0.9} />
          <KeywordGlyph id="虚弱" size={size * 0.9} />
        </div>
      );
    default:
      return <ElementGlyph element="无" size={size * 0.9} color="#9e9485" />;
  }
};

/**
 * 费用特性单符号列表（用于卡面右下 CS 栏）
 */
export const CardCostGlyphs: React.FC<{ keywords: string[]; size?: number }> = ({
  keywords,
  size = 14,
}) => {
  const costIds: KeywordGlyphId[] = [];
  if (keywords.includes('献祭') || keywords.includes('祭品')) costIds.push('献祭');
  if (keywords.includes('满溢')) costIds.push('满溢');
  if (keywords.includes('凋零')) costIds.push('凋零');
  if (keywords.includes('主役')) costIds.push('主役');
  if (keywords.includes('备品')) costIds.push('备品');
  if (keywords.some((k) => k.startsWith('元素共鸣'))) costIds.push('元素共鸣');
  if (keywords.includes('响应')) costIds.push('响应');

  if (costIds.length === 0) return null;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {costIds.map((id) => (
        <KeywordGlyph key={id} id={id} size={size} />
      ))}
    </div>
  );
};

/* ==================== 6. 游戏本体论与系统词表（No Game No Life / 音量 / 存档） ==================== */
export type OntoGlyphId =
  | 'negation' // 否定（非 / 无 / 抹去 / 静音）
  | 'game'     // 游戏 = 生命（此文明的本体论核心：游戏与生命为同一词，棋盘即生息）
  | 'life'     // 与 game 同词同形（保留类型别名以便语义标注）
  | 'sound'    // 声响（共鸣铃舌与扩散声波 -> 音量）
  | 'music'    // 乐音（双音符连梁 -> 背景音乐）
  | 'voice'    // 语息（发声口形与语波 -> 角色配音）
  | 'save'     // 铭刻（将棋局刻入石碑 -> 存档）
  | 'load'     // 唤回（从石碑召回棋局 -> 读档）
  | 'tune'     // 校准（天平与调节旋钮 -> 设置）
  | 'enter'    // 启局（推开圣门步入棋盘 -> 新游戏/开始）
  | 'resume'   // 续局（衔接棋迹继续前行 -> 继续游戏）
  | 'cell'     // 牢房 / 房间（拱形石室与竖向铁栅）
  | 'study'    // 学习室（拱形石室与翻开的典籍星火）
  | 'heat'     // 加热（温热托盘与上升热浪火苗）
  | 'metal'    // 金属（锻造金属锭与冷光棱面）
  | 'food'     // 食物（盛满谷果的食器碗钵）
  | 'rot';     // 腐败（干瘪裂果与升腾腐气斑点）

/**
 * 以「游戏为本体论」文明的最高阶象形字：
 * - 「游戏」与「生命」在本文明中为同一个词（[game] = Game / Life）
 * - 标题：NO GAME, NO LIFE = [negation][game] · [negation][game]
 * - 静音：[negation][sound]
 * - 删档：[negation][save]
 * - 存档：[save][game] / 读档：[load][game]
 */
export const OntoGlyph: React.FC<{ id: OntoGlyphId; size?: number; color?: string; strokeWidth?: number }> = ({
  id,
  size = 32,
  color = '#2a211d',
  strokeWidth = 2.4,
}) => {
  const s = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ display: 'block', flexShrink: 0 }}>
      <g {...s}>
        {id === 'negation' && (
          /* 否定：空虚断环 + 凌厉斜斩（复用于标题、静音、删档，让玩家在界面中自然破译「否定」） */
          <>
            <path d="M10 12 A11 11 0 0 1 25 10" />
            <path d="M26 24 A11 11 0 0 1 11 26" />
            <line x1="7" y1="29" x2="29" y2="7" strokeWidth={strokeWidth + 0.5} />
          </>
        )}
        {(id === 'game' || id === 'life') && (
          /* 游戏 = 生命（文明本体论唯一圣字）：菱形世界棋盘 + 中心生息脉动双叶 + 顶底对弈双子 */
          <>
            <polygon points="18,4 32,18 18,32 4,18" fill="#d9a441" fillOpacity="0.22" />
            <line x1="18" y1="9" x2="18" y2="27" />
            <path d="M18 19 C13 18.5 11 15.5 12 13 C15 13 17 15.5 18 18" fill="#5e8a58" fillOpacity="0.35" />
            <path d="M18 19 C23 18.5 25 15.5 24 13 C21 13 19 15.5 18 18" fill="#5e8a58" fillOpacity="0.35" />
            <circle cx="18" cy="10.5" r="2.3" fill={color} />
            <circle cx="18" cy="25.5" r="2.3" fill="#f9f3e3" />
          </>
        )}
        {id === 'sound' && (
          /* 声响：绘本铜铃与向外扩散的声波弧 */
          <>
            <path d="M14 9 C10 9 8 13 8 19 L6 23 H22 L20 19 C20 13 18 9 14 9 Z" fill="#d9a441" fillOpacity="0.28" />
            <circle cx="14" cy="26" r="2" fill={color} />
            <path d="M25 13 Q29 18 25 23" />
            <path d="M29 9 Q34 18 29 27" />
          </>
        )}
        {id === 'music' && (
          /* 乐音：绘本双八分音符（背景音乐开关） */
          <>
            <path d="M14 25 V10 L27 7 V22" />
            <path d="M14 14 L27 11" />
            <ellipse cx="11" cy="25.5" rx="3.4" ry="2.5" fill="#d9a441" fillOpacity="0.4" />
            <ellipse cx="24" cy="22.5" rx="3.4" ry="2.5" fill="#d9a441" fillOpacity="0.4" />
          </>
        )}
        {id === 'voice' && (
          /* 语息：侧影对话气泡与声律脉冲（角色配音开关） */
          <>
            <path
              d="M6 17 C6 10.5 11.5 7 18.5 7 C25.5 7 30 10.8 30 16.5 C30 22.2 25.5 26 18.5 26 C16.3 26 14.3 25.6 12.6 24.8 L7 28 L8.8 22.5 C7 21 6 19.2 6 17 Z"
              fill="#5e8a58"
              fillOpacity="0.22"
            />
            <line x1="13" y1="16.5" x2="13" y2="16.5" strokeWidth={strokeWidth + 0.8} />
            <line x1="18.5" y1="13" x2="18.5" y2="20" />
            <line x1="23.5" y1="14.8" x2="23.5" y2="18.2" />
          </>
        )}
        {id === 'save' && (
          /* 铭刻（存档）：将印记凿入石碑向下封存 */
          <>
            <path d="M9 12 H27 V29 H9 Z" fill="#c28e53" fillOpacity="0.24" />
            <line x1="18" y1="5" x2="18" y2="20" />
            <polyline points="13,15 18,21 23,15" />
            <circle cx="18" cy="25" r="1.8" fill={color} />
          </>
        )}
        {id === 'load' && (
          /* 唤回（读档）：从石碑中向上升起棋迹 */
          <>
            <path d="M9 14 H27 V30 H9 Z" fill="#4a7b9d" fillOpacity="0.24" />
            <line x1="18" y1="22" x2="18" y2="6" />
            <polyline points="13,11 18,5 23,11" />
          </>
        )}
        {id === 'tune' && (
          /* 校准（设置）：三轨星盘滑杆天平 */
          <>
            <line x1="7" y1="10" x2="29" y2="10" />
            <circle cx="14" cy="10" r="3" fill="#f9f3e3" />
            <line x1="7" y1="18" x2="29" y2="18" />
            <circle cx="23" cy="18" r="3" fill="#f9f3e3" />
            <line x1="7" y1="26" x2="29" y2="26" />
            <circle cx="16" cy="26" r="3" fill="#f9f3e3" />
          </>
        )}
        {id === 'enter' && (
          /* 启局（开始新游戏）：拱形石门 + 踏入箭头 */
          <>
            <path d="M10 30 V14 A8 8 0 0 1 26 14 V30" />
            <line x1="18" y1="29" x2="18" y2="15" />
            <polyline points="13,20 18,14 23,20" />
          </>
        )}
        {id === 'resume' && (
          /* 续局（继续游戏）：双圆衔接向前推进 */
          <>
            <circle cx="11" cy="18" r="5" fill="#5e8a58" fillOpacity="0.25" />
            <line x1="16" y1="18" x2="29" y2="18" />
            <polyline points="23,12 29,18 23,24" />
          </>
        )}
        {id === 'cell' && (
          /* 牢房 / 房间：拱形石室部首 + 三道竖向铁栅与横锁杠 */
          <>
            <path
              d="M6 30 V14 A12 10 0 0 1 30 14 V30 Z"
              fill="#8a6c52"
              fillOpacity="0.16"
            />
            <line x1="13" y1="9" x2="13" y2="30" />
            <line x1="18" y1="7" x2="18" y2="30" />
            <line x1="23" y1="9" x2="23" y2="30" />
            <line x1="6" y1="19" x2="30" y2="19" />
          </>
        )}
        {id === 'study' && (
          /* 学习室：同源拱形石室部首 + 室内翻开典籍与启迪星火 */
          <>
            <path
              d="M6 30 V14 A12 10 0 0 1 30 14 V30"
              fill="#d9a441"
              fillOpacity="0.16"
            />
            <line x1="4" y1="30" x2="32" y2="30" />
            <path d="M10 25 Q14 23 18 25.5 Q22 23 26 25 V17 Q22 15 18 17.5 Q14 15 10 17 Z" fill="#f9f3e3" />
            <line x1="18" y1="17.5" x2="18" y2="25.5" />
            <circle cx="18" cy="10.5" r="2.1" fill="#d9a441" />
          </>
        )}
        {id === 'heat' && (
          /* 加热：底部火焰弧与三道向上升腾的热浪波纹 */
          <>
            <path
              d="M9 27 Q18 22 27 27"
              fill="#d96b43"
              fillOpacity="0.28"
            />
            <line x1="7" y1="29" x2="29" y2="29" />
            <path d="M12 22 Q10 18 12 14 Q14 10 12 7" />
            <path d="M18 21 Q16 17 18 13 Q20 9 18 6" />
            <path d="M24 22 Q22 18 24 14 Q26 10 24 7" />
          </>
        )}
        {id === 'metal' && (
          /* 金属：梯形锻造金属锭 + 顶面反光星芒 */
          <>
            <polygon
              points="10,14 26,14 30,27 6,27"
              fill="#8a9a9e"
              fillOpacity="0.34"
            />
            <line x1="12" y1="19" x2="24" y2="19" />
            <line x1="18" y1="5" x2="18" y2="10" />
            <line x1="15.5" y1="7.5" x2="20.5" y2="7.5" />
          </>
        )}
        {id === 'food' && (
          /* 食物：绘本陶碗与碗中饱满圆果/面包轮廓 */
          <>
            <path
              d="M7 18 H29 C28 25 24 29 18 29 C12 29 8 25 7 18 Z"
              fill="#d9a441"
              fillOpacity="0.3"
            />
            <path d="M10 18 C10 12 14 9 18 9 C22 9 26 12 26 18" fill="#e8c474" fillOpacity="0.28" />
            <line x1="13" y1="30" x2="23" y2="30" />
          </>
        )}
        {id === 'rot' && (
          /* 腐败：开裂干瘪有机形体 + 上升腐气与霉斑 */
          <>
            <path
              d="M10 21 C10 15 14 13 18 14 C22 13 26 16 25 22 C24 27 20 29 16 28 C12 28 10 25 10 21 Z"
              fill="#705782"
              fillOpacity="0.32"
            />
            <path d="M15 18 L18 22 L21 19" />
            <path d="M13 10 Q11 8 13 6" />
            <path d="M22 11 Q24 8 22 6" />
            <circle cx="14" cy="24" r="1.2" fill={color} />
            <circle cx="21" cy="24.5" r="1.2" fill={color} />
          </>
        )}
      </g>
    </svg>
  );
};

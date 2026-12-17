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

/* ==================== 4. 卡牌专属象形文字印记（Pictographic Hieroglyphs） ==================== */
/**
 * 每一张生物与事件卡都拥有专属的手绘象形文字（如鹿角盾、烛灵、毒蛙、水壶、火狐、背屋龟、飞鼠、刺猬、灯鸮、鸦官、药师猫等）
 */
export const CardSigil: React.FC<{ templateId: string; size?: number; color?: string }> = ({
  templateId,
  size = 18,
  color = '#2a211d',
}) => {
  const s = { stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size * 1.9} height={size} viewBox="0 0 56 30" style={{ display: 'block', flexShrink: 0 }}>
      <g {...s}>
        {templateId === 'p_bio1' && (
          /* 鹿角守卫象形：双枝鹿角 + 圆盾 */
          <>
            <path d="M18 14 L14 5 M16 9 L10 7 M38 14 L42 5 M40 9 L46 7" />
            <circle cx="28" cy="18" r="8" />
            <circle cx="28" cy="18" r="2" fill={color} />
          </>
        )}
        {templateId === 'p_bio2' && (
          /* 烛火小灵象形：小火苗 + 蜡柱 + 双小翅 */
          <>
            <path d="M28 4 C25 8 25 11 28 12 C31 11 31 8 28 4 Z" />
            <rect x="24" y="13" width="8" height="12" rx="2" />
            <path d="M24 17 Q14 14 12 21 M32 17 Q42 14 44 21" />
          </>
        )}
        {templateId === 'p_bio3' && (
          /* 青苔毒蛙象形：蛙眼圆丘 + 蹲伏足 + 毒滴 */
          <>
            <circle cx="22" cy="11" r="3" />
            <circle cx="34" cy="11" r="3" />
            <path d="M16 17 Q28 11 40 17 Q38 25 28 25 Q18 25 16 17 Z" />
            <path d="M13 24 L18 22 M43 24 L38 22" />
          </>
        )}
        {templateId === 'p_bio4' && (
          /* 满溢水獭象形：双耳圆头 + 溢出水波陶罐 */
          <>
            <path d="M20 11 H36 L34 25 H22 Z" />
            <path d="M14 9 Q28 3 42 9" />
            <path d="M16 17 Q11 19 14 23 M40 17 Q45 19 42 23" />
          </>
        )}
        {templateId === 'p_bio5' && (
          /* 赤焰火狐象形：尖耳狐面 + 卷曲焰尾 */
          <>
            <polygon points="18,14 15,5 23,11 33,11 41,5 38,14 28,25" />
            <path d="M40 22 Q49 18 47 10" />
          </>
        )}
        {templateId === 'p_bio6' && (
          /* 沼屋巨龟象形：穹顶龟甲 + 小屋尖顶 */
          <>
            <path d="M11 23 A17 11 0 0 1 45 23 Z" />
            <path d="M22 12 L28 5 L34 12" />
            <line x1="16" y1="23" x2="16" y2="27" />
            <line x1="40" y1="23" x2="40" y2="27" />
          </>
        )}
        {templateId === 'p_bio7' && (
          /* 电尾飞鼠象形：滑翔飞翼 + 折线电尾 */
          <>
            <path d="M10 13 Q28 6 46 13 L35 21 H21 Z" />
            <polyline points="28,21 24,25 32,26 28,29" />
          </>
        )}
        {templateId === 'p_bio8' && (
          /* 炭刺小猬象形：圆身 + 放射背刺 */
          <>
            <path d="M15 23 A13 11 0 0 1 41 23 Z" />
            <path d="M16 14 L11 9 M22 10 L20 4 M28 9 L28 3 M34 10 L36 4 M40 14 L45 9" />
          </>
        )}
        {templateId === 'p_bio9' && (
          /* 星灯牧鸮象形：鸮耳双大眼 + 悬灯牧杖 */
          <>
            <circle cx="22" cy="14" r="4" />
            <circle cx="34" cy="14" r="4" />
            <path d="M17 9 L21 11 M39 9 L35 11" />
            <polygon points="28,16 26,20 30,20" fill={color} />
            <path d="M12 26 V10 Q12 5 16 6" />
          </>
        )}
        {templateId === 'e1_boss' && (
          /* 沙漏鸦官象形：尖喙鸦帽 + 沙漏 */
          <>
            <path d="M15 11 L28 4 L41 11 Z" />
            <path d="M21 14 H35 L21 26 H35 Z" />
          </>
        )}
        {templateId === 'e2_boss' && (
          /* 四瓶药师猫象形：猫耳兜帽 + 四圆药滴 */
          <>
            <path d="M18 16 L20 6 L26 11 H30 L36 6 L38 16" />
            <circle cx="15" cy="23" r="2.2" />
            <circle cx="23.5" cy="23" r="2.2" />
            <circle cx="32.5" cy="23" r="2.2" />
            <circle cx="41" cy="23" r="2.2" />
          </>
        )}
        {templateId === 'e1_bio1' && (
          /* 钟盔甲虫象形：大铜钟 + 双触角 */
          <>
            <path d="M18 24 C18 12 22 8 28 8 C34 8 38 12 38 24 Z" />
            <path d="M23 8 L19 4 M33 8 L37 4" />
            <circle cx="28" cy="26" r="1.8" fill={color} />
          </>
        )}
        {templateId === 'e1_bio2' && (
          /* 微光守灯人象形：提灯 + 四芒星 */
          <>
            <polygon points="28,5 36,15 28,25 20,15" />
            <circle cx="28" cy="15" r="2.5" fill={color} />
            <line x1="12" y1="15" x2="17" y2="15" />
            <line x1="39" y1="15" x2="44" y2="15" />
          </>
        )}
        {templateId.startsWith('e2_bio') && (
          /* 引唤傀儡象形：木偶十字架 + 铃 */
          <>
            <line x1="14" y1="7" x2="42" y2="7" />
            <line x1="20" y1="7" x2="20" y2="16" />
            <line x1="36" y1="7" x2="36" y2="16" />
            <circle cx="28" cy="19" r="6" />
          </>
        )}
        {templateId.includes('evt') && (
          /* 事件卷轴象形：双卷轴端 + 中央星印 */
          <>
            <rect x="13" y="7" width="30" height="16" rx="3" />
            <line x1="9" y1="7" x2="9" y2="23" />
            <line x1="47" y1="7" x2="47" y2="23" />
            <polygon points="28,10 31,15 28,20 25,15" fill={color} />
          </>
        )}
      </g>
    </svg>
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

import React from 'react';
import type { ElementType } from '../game/types';
import { ELEMENT_THEMES } from '../game/elements';

interface Props {
  templateId: string;
  element: ElementType;
}

/**
 * 松浦圣风格手绘木刻 / 水粉事件卡插图
 */
export const EventIllustration: React.FC<Props> = ({ templateId, element }) => {
  const theme = ELEMENT_THEMES[element];

  const renderGlyph = () => {
    switch (templateId) {
      case 'p_evt1': // 炽伤愈合：温暖火苗包裹嫩芽
        return (
          <g stroke="#2a211d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M50 82 C28 76 26 52 38 36 C43 29 50 18 50 18 C50 18 58 30 62 38 C74 53 71 76 50 82Z" fill="#d97252" />
            <path d="M50 76 C39 71 39 56 46 46 C49 41 50 35 50 35 C50 35 52 42 55 47 C62 56 61 71 50 76Z" fill="#f2ca6b" />
            <path d="M50 72 L50 52 M50 61 C42 58 40 50 47 50 M50 57 C58 54 60 46 53 46" fill="none" stroke="#4d7a47" strokeWidth="2.8" />
          </g>
        );
      case 'p_evt2': // 林风采撷：藤编篮与三片飘飞树叶
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 60 Q50 42 78 60" fill="none" stroke="#6d8f66" strokeDasharray="4 4" />
            <ellipse cx="32" cy="40" rx="11" ry="6" transform="rotate(-28 32 40)" fill="#7ca46f" />
            <ellipse cx="52" cy="30" rx="12" ry="6.5" transform="rotate(14 52 30)" fill="#98ba85" />
            <ellipse cx="69" cy="44" rx="10" ry="5.5" transform="rotate(-12 69 44)" fill="#6a9160" />
            <path d="M28 60 L72 60 L66 80 L34 80 Z" fill="#c7975c" />
            <path d="M36 60 Q50 45 64 60" fill="none" stroke="#8c6239" strokeWidth="2.8" />
          </g>
        );
      case 'p_evt3': // 水镜援护：手绘铜框水镜与波纹盾
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="50" cy="48" rx="24" ry="30" fill="#c79b52" />
            <ellipse cx="50" cy="48" rx="18" ry="24" fill="#8bb9cf" />
            <path d="M38 44 Q50 36 62 44 M36 54 Q50 47 64 54" fill="none" stroke="#f5f1e3" strokeWidth="2.2" />
            <path d="M44 78 L56 78 L53 88 L47 88 Z" fill="#b3823e" />
            <circle cx="50" cy="22" r="4" fill="#f2d683" />
          </g>
        );
      case 'p_evt4': // 清泉窥命：泉水与三张星月小卡
        return (
          <g stroke="#2a211d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="50" cy="74" rx="32" ry="11" fill="#7daac2" />
            <rect x="22" y="26" width="18" height="26" rx="3" transform="rotate(-14 31 39)" fill="#f4ecd8" />
            <rect x="41" y="20" width="18" height="26" rx="3" fill="#f9f2e1" />
            <rect x="60" y="26" width="18" height="26" rx="3" transform="rotate(14 69 39)" fill="#f4ecd8" />
            <circle cx="50" cy="33" r="4" fill="#d9a441" />
          </g>
        );
      case 'p_evt5': // 疾雷撤阵：号角与金色闪电羽翼
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M56 16 L34 50 L49 50 L42 84 L68 44 L52 44 Z" fill="#e6be4c" />
            <path d="M20 66 Q30 56 38 66 M64 28 Q74 20 82 28" fill="none" stroke="#5a6e82" strokeWidth="2.2" />
          </g>
        );
      case 'p_evt6': // 余烬漫野：三簇跳动篝火
        return (
          <g stroke="#2a211d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M24 72 C17 62 22 46 28 40 C31 48 37 56 32 72 Z" fill="#cf5e3d" />
            <path d="M50 74 C38 62 43 34 50 22 C58 35 63 60 50 74 Z" fill="#d96b43" />
            <path d="M50 68 C45 60 47 46 50 40 C54 46 56 60 50 68 Z" fill="#f2ca6b" />
            <path d="M74 72 C68 62 72 48 76 42 C82 50 83 62 74 72 Z" fill="#cf5e3d" />
            <line x1="18" y1="76" x2="82" y2="76" stroke="#5c4033" strokeWidth="3.5" />
          </g>
        );
      case 'p_evt7': // 褪色雾幕：绘本云雾与漂浮画笔
        return (
          <g stroke="#2a211d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 64 C16 64 14 52 24 50 C25 38 40 34 48 42 C56 34 72 38 73 50 C83 52 82 64 74 64 Z" fill="#e8e2d5" />
            <path d="M28 74 Q50 68 72 74" fill="none" stroke="#8e8477" strokeWidth="2.4" strokeDasharray="5 4" />
            <circle cx="50" cy="26" r="6" fill="none" stroke="#8e8477" strokeWidth="2.2" />
          </g>
        );
      case 'p_evt8': // 行囊置换：旅人帆布行囊与双向箭
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="28" y="34" width="44" height="40" rx="10" fill="#b88856" />
            <path d="M28 48 L72 48" stroke="#2a211d" />
            <rect x="44" y="44" width="12" height="12" rx="2" fill="#e6be5c" />
            <path d="M38 34 C38 22 62 22 62 34" fill="none" stroke="#7d5632" strokeWidth="3" />
          </g>
        );
      case 'p_evt9': // 五色回响：五颗彩珠环绕法阵
        return (
          <g stroke="#2a211d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="50" cy="50" r="24" fill="none" stroke="#7d6f5d" strokeDasharray="4 3" />
            <circle cx="50" cy="26" r="7" fill="#d96b43" />
            <circle cx="73" cy="43" r="7" fill="#6b9cc4" />
            <circle cx="64" cy="69" r="7" fill="#7aa66d" />
            <circle cx="36" cy="69" r="7" fill="#e6be4c" />
            <circle cx="27" cy="43" r="7" fill="#826991" />
            <circle cx="50" cy="50" r="6" fill="#f7eed7" />
          </g>
        );
      case 'e1_evt1': // 黯蚀低语：弯月与折断小剑
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M58 22 A26 26 0 1 0 74 66 A20 20 0 1 1 58 22 Z" fill="#6c567b" />
            <line x1="34" y1="74" x2="66" y2="42" stroke="#c9b89b" strokeWidth="3.2" />
            <line x1="45" y1="52" x2="55" y2="62" stroke="#2a211d" strokeWidth="2.5" />
          </g>
        );
      case 'e2_evt1': // 后阵窥视：林间猫头鹰眼与望远镜
        return (
          <g stroke="#2a211d" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 50 Q50 24 82 50 Q50 76 18 50 Z" fill="#e9e2cf" />
            <circle cx="50" cy="50" r="13" fill="#689989" />
            <circle cx="50" cy="50" r="5" fill="#2a211d" />
            <circle cx="54" cy="46" r="2.2" fill="#fffaf0" stroke="none" />
          </g>
        );
      case 'e2_evt2': // 四重灾厄瓶：四个小药水瓶
      default:
        return (
          <g stroke="#2a211d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="20" y="42" width="12" height="24" rx="5" fill="#6c9963" />
            <rect x="36" y="34" width="12" height="32" rx="5" fill="#d16041" />
            <rect x="52" y="38" width="12" height="28" rx="5" fill="#6da0ba" />
            <rect x="68" y="44" width="12" height="22" rx="5" fill="#7c638c" />
            <line x1="22" y1="39" x2="30" y2="39" />
            <line x1="38" y1="31" x2="46" y2="31" />
            <line x1="54" y1="35" x2="62" y2="35" />
            <line x1="70" y1="41" x2="78" y2="41" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        background: `radial-gradient(circle at 50% 45%, #fbf6e8 0%, ${theme.bgTint} 78%, ${theme.badgeBg} 100%)`,
      }}
    >
      {/* 绘本角落装帧小花纹 */}
      <path d="M6 16 L6 6 L16 6" fill="none" stroke={theme.border} strokeWidth="1.5" opacity="0.55" />
      <path d="M94 16 L94 6 L84 6" fill="none" stroke={theme.border} strokeWidth="1.5" opacity="0.55" />
      <path d="M6 84 L6 94 L16 94" fill="none" stroke={theme.border} strokeWidth="1.5" opacity="0.55" />
      <path d="M94 84 L94 94 L84 94" fill="none" stroke={theme.border} strokeWidth="1.5" opacity="0.55" />
      {renderGlyph()}
    </svg>
  );
};

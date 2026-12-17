import React from 'react';
import type { ElementType } from '../game/types';
import { ELEMENT_THEMES } from '../game/elements';

interface Props {
  templateId: string;
  element: ElementType;
}

/**
 * 极简松浦圣色块风事件插图：大片纯色块、极少线条、简洁几何造型
 */
export const EventIllustration: React.FC<Props> = ({ templateId, element }) => {
  const theme = ELEMENT_THEMES[element];

  const renderFlatArt = () => {
    switch (templateId) {
      case 'p_evt1': // 炽伤愈合：大片红焰色块 + 极简嫩绿圆芽
        return (
          <g>
            <path d="M50 84 C26 78 24 50 38 33 C44 25 50 15 50 15 C50 15 57 26 62 34 C76 50 74 78 50 84 Z" fill="#cf5e3d" />
            <path d="M50 78 C37 73 37 54 46 43 L50 36 L54 43 C63 54 63 73 50 78 Z" fill="#f2c966" />
            <circle cx="50" cy="60" r="9" fill="#5e8a58" />
          </g>
        );
      case 'p_evt2': // 林风采撷：三片大色块树叶 + 暖棕圆篮
        return (
          <g>
            <ellipse cx="30" cy="36" rx="14" ry="8" transform="rotate(-24 30 36)" fill="#5e8a58" />
            <ellipse cx="52" cy="26" rx="15" ry="8.5" transform="rotate(12 52 26)" fill="#7fa86f" />
            <ellipse cx="70" cy="40" rx="13" ry="7.5" transform="rotate(-14 70 40)" fill="#4b7346" />
            <path d="M26 56 H74 L67 82 H33 Z" fill="#c28e53" />
          </g>
        );
      case 'p_evt3': // 水镜援护：大椭圆金框 + 纯蓝水镜
        return (
          <g>
            <ellipse cx="50" cy="50" rx="26" ry="33" fill="#c99b44" />
            <ellipse cx="50" cy="50" rx="19" ry="26" fill="#6b9ec2" />
            <ellipse cx="44" cy="40" rx="5" ry="10" transform="rotate(-15 44 40)" fill="#e8f3f8" opacity="0.7" />
          </g>
        );
      case 'p_evt4': // 清泉窥命：三张大色块纸牌 + 蓝半圆泉水
        return (
          <g>
            <rect x="19" y="25" width="20" height="30" rx="4" transform="rotate(-14 29 40)" fill="#d9a441" />
            <rect x="40" y="18" width="20" height="30" rx="4" fill="#f7f0de" />
            <rect x="61" y="25" width="20" height="30" rx="4" transform="rotate(14 71 40)" fill="#c4573b" />
            <path d="M14 76 A36 22 0 0 1 86 76 Z" fill="#4a7b9d" />
          </g>
        );
      case 'p_evt5': // 疾雷撤阵：极简大片金电色块
        return (
          <g>
            <circle cx="50" cy="50" r="34" fill="#e8d28b" opacity="0.55" />
            <polygon points="58,12 30,52 48,52 40,88 72,44 53,44" fill="#d99f26" />
          </g>
        );
      case 'p_evt6': // 余烬漫野：三团扁平火焰色块
        return (
          <g>
            <path d="M23 76 C15 64 20 46 27 38 C32 48 37 64 23 76 Z" fill="#c4573b" />
            <path d="M50 78 C36 64 42 32 50 18 C59 32 64 64 50 78 Z" fill="#d96b43" />
            <path d="M50 72 C44 62 46 46 50 38 C54 46 56 62 50 72 Z" fill="#f2ca6b" />
            <path d="M77 76 C68 64 71 48 76 38 C83 48 85 64 77 76 Z" fill="#c4573b" />
            <rect x="14" y="76" width="72" height="7" rx="3.5" fill="#594336" />
          </g>
        );
      case 'p_evt7': // 褪色雾幕：大片柔和白雾圆块
        return (
          <g>
            <circle cx="34" cy="54" r="18" fill="#dfd8c8" />
            <circle cx="52" cy="46" r="22" fill="#f2ece0" />
            <circle cx="68" cy="56" r="16" fill="#dfd8c8" />
            <rect x="24" y="54" width="52" height="18" fill="#eae3d5" />
          </g>
        );
      case 'p_evt8': // 行囊置换：扁平帆布袋 + 金扣
        return (
          <g>
            <path d="M36 34 A14 14 0 0 1 64 34" fill="none" stroke="#7d5632" strokeWidth="6" strokeLinecap="round" />
            <rect x="24" y="34" width="52" height="44" rx="12" fill="#b88450" />
            <rect x="24" y="34" width="52" height="16" rx="8" fill="#9c6b3c" />
            <rect x="43" y="44" width="14" height="14" rx="3" fill="#e6be5c" />
          </g>
        );
      case 'p_evt9': // 五色回响：五枚纯色圆点成环
        return (
          <g>
            <circle cx="50" cy="24" r="10" fill="#cf5e3d" />
            <circle cx="75" cy="42" r="10" fill="#5e96ba" />
            <circle cx="65" cy="72" r="10" fill="#638f5b" />
            <circle cx="35" cy="72" r="10" fill="#d9a441" />
            <circle cx="25" cy="42" r="10" fill="#705782" />
          </g>
        );
      case 'e1_evt1': // 黯蚀低语：扁平暗紫弯月
        return (
          <g>
            <circle cx="50" cy="50" r="34" fill="#c7b8d1" opacity="0.45" />
            <path d="M60 18 A30 30 0 1 0 76 68 A23 23 0 1 1 60 18 Z" fill="#5f4b6b" />
          </g>
        );
      case 'e2_evt1': // 后阵窥视：大椭圆白眼 + 青绿瞳孔
        return (
          <g>
            <path d="M14 50 Q50 18 86 50 Q50 82 14 50 Z" fill="#f7f0de" />
            <circle cx="50" cy="50" r="16" fill="#5d9483" />
            <circle cx="50" cy="50" r="7" fill="#2a211d" />
          </g>
        );
      case 'e2_evt2': // 四重灾厄瓶：四个扁平纯色圆瓶
      default:
        return (
          <g>
            <rect x="17" y="40" width="14" height="32" rx="7" fill="#638f5b" />
            <rect x="35" y="30" width="14" height="42" rx="7" fill="#cf5e3d" />
            <rect x="53" y="34" width="14" height="38" rx="7" fill="#5e96ba" />
            <rect x="71" y="42" width="14" height="30" rx="7" fill="#705782" />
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
        background: theme.bgTint,
      }}
    >
      {renderFlatArt()}
    </svg>
  );
};

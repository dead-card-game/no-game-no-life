/**
 * 松浦圣极简大片纯色块瓦片集（2.5D 俯视角立体箱庭）
 * 所有瓦片均为 48×48 逻辑像素的程序化扁平水粉绘本图块，可直接渲染至主地图或瓦片图集预览
 */

export type TileId =
  | 'VOID'         // 箱庭外柔和虚空
  | 'WATER'        // 宁静水波
  | 'GRASS'        // 暖鼠尾草绿草地
  | 'GRASS_FLOWER' // 点缀小花的草地
  | 'GRASS_MOSS'   // 苔藓沼泽草地
  | 'PATH'         // 暖羊皮纸石板路
  | 'BRIDGE_H'     // 横向木桥
  | 'BRIDGE_V'     // 纵向木桥
  | 'CLIFF_S'      // 立体悬崖南面（赋予箱庭厚度的核心瓦片）
  | 'CLIFF_SW'     // 悬崖西南转角
  | 'CLIFF_SE'     // 悬崖东南转角
  | 'STAIRS_N'     // 石阶（连接不同海拔层）
  | 'WALL_STONE'   // 遗迹石墙（带立体顶面与立面）
  | 'FLOOR_ALTAR'  // 圣坛浅金石砖
  | 'SWAMP_POOL'   // 毒沼紫水
  | 'SHADOW_FLOOR' // 钟楼暗石地砖
  | 'SWITCH_PLATE';// 塞尔达式地面压力机关踏板

export interface TileMeta {
  id: TileId;
  name: string;
  solid: boolean;
  elevationShift?: boolean; // 台阶允许跨海拔通行
  color: string;
}

export const TILE_DEFS: Record<TileId, TileMeta> = {
  VOID:         { id: 'VOID',         name: '虚空',   solid: true,  color: '#2e3832' },
  WATER:        { id: 'WATER',        name: '湖水',   solid: true,  color: '#6b9ab0' },
  GRASS:        { id: 'GRASS',        name: '草地',   solid: false, color: '#7fa171' },
  GRASS_FLOWER: { id: 'GRASS_FLOWER', name: '花草地', solid: false, color: '#86a877' },
  GRASS_MOSS:   { id: 'GRASS_MOSS',   name: '苔地',   solid: false, color: '#6b8764' },
  PATH:         { id: 'PATH',         name: '石板路', solid: false, color: '#dfd0b0' },
  BRIDGE_H:     { id: 'BRIDGE_H',     name: '横木桥', solid: false, color: '#b88551' },
  BRIDGE_V:     { id: 'BRIDGE_V',     name: '纵木桥', solid: false, color: '#b88551' },
  CLIFF_S:      { id: 'CLIFF_S',      name: '南悬崖', solid: true,  color: '#9c6e4b' },
  CLIFF_SW:     { id: 'CLIFF_SW',     name: '西南崖', solid: true,  color: '#8f6342' },
  CLIFF_SE:     { id: 'CLIFF_SE',     name: '东南崖', solid: true,  color: '#8f6342' },
  STAIRS_N:     { id: 'STAIRS_N',     name: '石阶',   solid: false, elevationShift: true, color: '#d4c3a1' },
  WALL_STONE:   { id: 'WALL_STONE',   name: '石墙',   solid: true,  color: '#b8ad99' },
  FLOOR_ALTAR:  { id: 'FLOOR_ALTAR',  name: '圣坛砖', solid: false, color: '#eadbc0' },
  SWAMP_POOL:   { id: 'SWAMP_POOL',   name: '毒沼池', solid: true,  color: '#735882' },
  SHADOW_FLOOR: { id: 'SHADOW_FLOOR', name: '暗石砖', solid: false, color: '#635c6b' },
  SWITCH_PLATE: { id: 'SWITCH_PLATE', name: '机关板', solid: false, color: '#d9a441' },
};

export const TILE_SIZE = 48;

/**
 * 绘制单枚 48×48 松浦圣极简色块瓦片（无杂线、大片哑光色块 + 立体边缘层次）
 */
export function drawTile(
  ctx: CanvasRenderingContext2D,
  tileId: TileId,
  x: number,
  y: number,
  s: number,
  timeSec: number,
  seed = 0
): void {
  ctx.save();
  ctx.translate(x, y);

  switch (tileId) {
    case 'VOID': {
      ctx.fillStyle = '#2d3731';
      ctx.fillRect(0, 0, s, s);
      break;
    }

    case 'WATER': {
      ctx.fillStyle = '#6898b0';
      ctx.fillRect(0, 0, s, s);
      // 极简柔和波纹（无杂线）
      const waveOffset = Math.sin(timeSec * 1.8 + seed * 1.3) * 3;
      ctx.fillStyle = 'rgba(235, 245, 248, 0.34)';
      ctx.beginPath();
      ctx.roundRect(s * 0.16 + waveOffset, s * 0.28, s * 0.34, s * 0.08, 4);
      ctx.roundRect(s * 0.48 - waveOffset, s * 0.66, s * 0.32, s * 0.08, 4);
      ctx.fill();
      break;
    }

    case 'GRASS': {
      ctx.fillStyle = (seed % 2 === 0) ? '#7fa171' : '#7a9c6d';
      ctx.fillRect(0, 0, s, s);
      // 极简两笔草色块
      if (seed % 3 === 0) {
        ctx.fillStyle = '#6c8e5f';
        ctx.beginPath();
        ctx.arc(s * 0.3, s * 0.65, s * 0.09, Math.PI, 0);
        ctx.arc(s * 0.72, s * 0.32, s * 0.07, Math.PI, 0);
        ctx.fill();
      }
      break;
    }

    case 'GRASS_FLOWER': {
      ctx.fillStyle = '#82a473';
      ctx.fillRect(0, 0, s, s);
      // 松浦圣式极简圆点小花
      const flowerColors = ['#f5e8c4', '#e8a27c', '#f2cf66'];
      ctx.fillStyle = flowerColors[seed % 3];
      ctx.beginPath();
      ctx.arc(s * 0.28, s * 0.34, s * 0.09, 0, Math.PI * 2);
      ctx.arc(s * 0.7, s * 0.68, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d98c4a';
      ctx.beginPath();
      ctx.arc(s * 0.28, s * 0.34, s * 0.035, 0, Math.PI * 2);
      ctx.arc(s * 0.7, s * 0.68, s * 0.03, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'GRASS_MOSS': {
      ctx.fillStyle = (seed % 2 === 0) ? '#698561' : '#637f5b';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#536e4d';
      ctx.beginPath();
      ctx.ellipse(s * 0.5, s * 0.55, s * 0.26, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'PATH': {
      ctx.fillStyle = '#dfd0b0';
      ctx.fillRect(0, 0, s, s);
      // 大块圆角暖石板
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.roundRect(s * 0.08, s * 0.08, s * 0.42, s * 0.38, 6);
      ctx.roundRect(s * 0.54, s * 0.12, s * 0.38, s * 0.44, 6);
      ctx.roundRect(s * 0.12, s * 0.54, s * 0.38, s * 0.38, 6);
      ctx.roundRect(s * 0.56, s * 0.62, s * 0.34, s * 0.3, 6);
      ctx.fill();
      break;
    }

    case 'BRIDGE_H': {
      // 下层水色
      ctx.fillStyle = '#5a889e';
      ctx.fillRect(0, 0, s, s);
      // 桥底阴影
      ctx.fillStyle = 'rgba(32, 24, 18, 0.25)';
      ctx.fillRect(0, s * 0.84, s, s * 0.12);
      // 暖木桥面（大块扁平木板）
      ctx.fillStyle = '#bf8c56';
      ctx.fillRect(0, s * 0.12, s, s * 0.74);
      ctx.fillStyle = '#a3713e';
      ctx.fillRect(0, s * 0.12, s, s * 0.08);
      ctx.fillRect(0, s * 0.78, s, s * 0.08);
      // 木板缝隙色块
      ctx.fillStyle = '#8c5e32';
      ctx.fillRect(s * 0.32, s * 0.2, 2.5, s * 0.58);
      ctx.fillRect(s * 0.66, s * 0.2, 2.5, s * 0.58);
      break;
    }

    case 'BRIDGE_V': {
      ctx.fillStyle = '#5a889e';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#bf8c56';
      ctx.fillRect(s * 0.12, 0, s * 0.76, s);
      ctx.fillStyle = '#a3713e';
      ctx.fillRect(s * 0.12, 0, s * 0.08, s);
      ctx.fillRect(s * 0.8, 0, s * 0.08, s);
      ctx.fillStyle = '#8c5e32';
      ctx.fillRect(s * 0.2, s * 0.32, s * 0.6, 2.5);
      ctx.fillRect(s * 0.2, s * 0.66, s * 0.6, 2.5);
      break;
    }

    case 'CLIFF_S': {
      // 立体箱庭核心：厚实赭红岩壁 + 顶部草皮垂边 + 底部投射阴影
      ctx.fillStyle = '#8f6242';
      ctx.fillRect(0, 0, s, s);
      // 下半层暗色岩层（立体层次）
      ctx.fillStyle = '#754d32';
      ctx.fillRect(0, s * 0.58, s, s * 0.42);
      // 顶部圆润草皮垂缘
      ctx.fillStyle = '#6b8e5e';
      ctx.fillRect(0, 0, s, s * 0.2);
      ctx.beginPath();
      ctx.arc(s * 0.25, s * 0.2, s * 0.14, 0, Math.PI);
      ctx.arc(s * 0.72, s * 0.2, s * 0.16, 0, Math.PI);
      ctx.fill();
      // 极简高光岩块
      ctx.fillStyle = '#a67653';
      ctx.beginPath();
      ctx.roundRect(s * 0.14, s * 0.34, s * 0.28, s * 0.18, 5);
      ctx.roundRect(s * 0.58, s * 0.42, s * 0.26, s * 0.16, 5);
      ctx.fill();
      break;
    }

    case 'CLIFF_SW':
    case 'CLIFF_SE': {
      ctx.fillStyle = '#785034';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#5e3d26';
      ctx.fillRect(tileId === 'CLIFF_SW' ? 0 : s * 0.5, 0, s * 0.5, s);
      ctx.fillStyle = '#648558';
      ctx.fillRect(0, 0, s, s * 0.2);
      break;
    }

    case 'STAIRS_N': {
      // 立体石阶：4 级暖色台阶（从上到下渐变阴影）
      ctx.fillStyle = '#8f6242';
      ctx.fillRect(0, 0, s, s);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const sy = (s / steps) * i;
        const sh = s / steps;
        ctx.fillStyle = i % 2 === 0 ? '#e8dcc0' : '#dfd0b0';
        ctx.fillRect(s * 0.1, sy, s * 0.8, sh - 2.5);
        ctx.fillStyle = '#b09d7b';
        ctx.fillRect(s * 0.1, sy + sh - 2.5, s * 0.8, 2.5);
      }
      // 两侧石阶矮护栏
      ctx.fillStyle = '#c4b495';
      ctx.fillRect(0, 0, s * 0.1, s);
      ctx.fillRect(s * 0.9, 0, s * 0.1, s);
      break;
    }

    case 'WALL_STONE': {
      // 2.5D 遗迹矮石墙：亮顶面 + 暗立面
      ctx.fillStyle = '#998d7a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#d6cab4';
      ctx.beginPath();
      ctx.roundRect(2, 2, s - 4, s * 0.56, 5);
      ctx.fill();
      ctx.fillStyle = '#7a6f5e';
      ctx.fillRect(2, s * 0.62, s - 4, s * 0.34);
      break;
    }

    case 'FLOOR_ALTAR': {
      ctx.fillStyle = '#ede0c4';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#f5ecd7';
      ctx.beginPath();
      ctx.roundRect(3, 3, s - 6, s - 6, 6);
      ctx.fill();
      if (seed % 4 === 0) {
        ctx.fillStyle = 'rgba(217, 164, 65, 0.26)';
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'SWAMP_POOL': {
      ctx.fillStyle = '#715580';
      ctx.fillRect(0, 0, s, s);
      const pulse = Math.sin(timeSec * 2.2 + seed) * 2.5;
      ctx.fillStyle = '#9474a6';
      ctx.beginPath();
      ctx.arc(s * 0.35, s * 0.4, Math.max(2, 5 + pulse * 0.5), 0, Math.PI * 2);
      ctx.arc(s * 0.7, s * 0.68, Math.max(2, 4 - pulse * 0.4), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'SHADOW_FLOOR': {
      ctx.fillStyle = (seed % 2 === 0) ? '#5e5666' : '#564f5e';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(244, 236, 216, 0.08)';
      ctx.beginPath();
      ctx.roundRect(4, 4, s - 8, s - 8, 5);
      ctx.fill();
      break;
    }

    case 'SWITCH_PLATE': {
      // 塞尔达风格地面凹槽压力机关踏板
      ctx.fillStyle = '#dfd0b0';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#9c8b6e';
      ctx.beginPath();
      ctx.roundRect(s * 0.12, s * 0.12, s * 0.76, s * 0.76, 8);
      ctx.fill();
      ctx.fillStyle = '#e6be4c';
      ctx.beginPath();
      ctx.roundRect(s * 0.22, s * 0.22, s * 0.56, s * 0.56, 6);
      ctx.fill();
      ctx.fillStyle = '#c4573b';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.5, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

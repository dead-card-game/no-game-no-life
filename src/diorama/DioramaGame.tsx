import React, { useEffect, useRef, useState } from 'react';
import {
  drawTile,
  TILE_DEFS,
  TILE_SIZE,
} from './tiles';
import type { TileId } from './tiles';
import {
  INITIAL_PUSH_BLOCK,
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN,
  SWITCH_TARGET_TILE,
  VERIFICATION_PAGES,
  WORLD_PROPS,
  WORLD_TILES,
} from './map';
import type { WorldInteractable } from './map';
import type { OpponentId } from '../game/types';
import { createCardInstance } from '../game/engine';
import { CardView } from '../components/CardView';
import { OntoGlyph, RootGlyph, UIGlyph } from '../components/Glyphs';
import type { NarrativeRootId } from '../components/Glyphs';
import { TernaryDial } from '../components/TernaryDial';
import { sfx } from '../audio/sfx';

export interface WorldProgress {
  defeatedBosses: OpponentId[];
  collectedCardIds: string[];
  discoveredRoots: NarrativeRootId[];
  verifiedRoots: NarrativeRootId[];
  openedChests: string[];
  switchSolved: boolean;
  gateOpen: boolean;
}

interface Props {
  progress: WorldProgress;
  onUpdateProgress: (updater: (prev: WorldProgress) => WorldProgress) => void;
  onStartBossBattle: (bossId: OpponentId) => void;
  onSwitchToCardGame: () => void;
  onOpenSettings: () => void;
  onReturnToStart: () => void;
}

/**
 * 在 Canvas 上绘制松浦圣极简大片色块 2.5D 物件与角色（带柔和椭圆投影）
 */
function drawPropOrCharacter(
  ctx: CanvasRenderingContext2D,
  prop: WorldInteractable,
  timeSec: number,
  gateOpen: boolean,
  isNearby: boolean,
  isOpenedChest: boolean,
  isDefeatedBoss: boolean
) {
  const x = prop.col * TILE_SIZE;
  const y = prop.row * TILE_SIZE;
  const bob = Math.sin(timeSec * 2.6 + prop.col) * 2;

  ctx.save();
  ctx.translate(x, y);

  // 柔和地面投影
  ctx.fillStyle = 'rgba(32, 24, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 4, prop.kind === 'SEALED_GATE' ? 42 : 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (prop.kind) {
    case 'TREE_PINE': {
      // 暖棕树干
      ctx.fillStyle = '#755038';
      ctx.beginPath();
      ctx.roundRect(-6, -12, 12, 18, 3);
      ctx.fill();
      // 三层松浦圣扁平三角松冠（无杂线）
      ctx.fillStyle = '#486e49';
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.lineTo(24, -14);
      ctx.lineTo(-24, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5c875a';
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(19, -30);
      ctx.lineTo(-19, -30);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'TREE_ROUND': {
      ctx.fillStyle = '#7d563c';
      ctx.beginPath();
      ctx.roundRect(-6, -16, 12, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#577d52';
      ctx.beginPath();
      ctx.arc(0, -34, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#739c68';
      ctx.beginPath();
      ctx.arc(-5, -39, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'STELE': {
      // 古老羊皮纸色象形石碑
      ctx.fillStyle = '#b0a289';
      ctx.beginPath();
      ctx.roundRect(-15, -38, 30, 42, [12, 12, 3, 3]);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.roundRect(-12, -35, 24, 34, [9, 9, 2, 2]);
      ctx.fill();
      // 碑面发光象形刻痕
      ctx.fillStyle = isNearby ? '#d98f26' : '#8a7860';
      ctx.beginPath();
      ctx.arc(0, -22, 4.5, 0, Math.PI * 2);
      ctx.roundRect(-7, -13, 14, 3.5, 2);
      ctx.roundRect(-5, -7, 10, 3, 2);
      ctx.fill();
      break;
    }

    case 'LANTERN_SHRINE': {
      // 石座 + 温暖呼吸金灯
      ctx.fillStyle = '#a89a82';
      ctx.beginPath();
      ctx.roundRect(-14, -12, 28, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#dfd0b0';
      ctx.beginPath();
      ctx.roundRect(-10, -32, 20, 22, 6);
      ctx.fill();
      const glowR = 14 + Math.sin(timeSec * 3.5) * 2.5;
      ctx.fillStyle = 'rgba(245, 206, 98, 0.34)';
      ctx.beginPath();
      ctx.arc(0, -22, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5ca5c';
      ctx.beginPath();
      ctx.arc(0, -22, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'SPRING_FOUNTAIN': {
      // 满溢泉池（浅蓝水盆 + 跳动水弧）
      ctx.fillStyle = '#c9bba0';
      ctx.beginPath();
      ctx.ellipse(0, -4, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c93b0';
      ctx.beginPath();
      ctx.ellipse(0, -6, 19, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dceef5';
      ctx.beginPath();
      ctx.arc(0, -11 + Math.sin(timeSec * 4) * 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'SEALED_GATE': {
      // 北部圣坛双石柱与封印光幕
      ctx.fillStyle = '#b5a78e';
      ctx.beginPath();
      ctx.roundRect(-42, -52, 18, 56, 5);
      ctx.roundRect(24, -52, 18, 56, 5);
      ctx.roundRect(-46, -60, 92, 14, 6);
      ctx.fill();
      if (!gateOpen) {
        // 封印光幕（待破译双词根）
        ctx.fillStyle = 'rgba(217, 164, 65, 0.45)';
        ctx.fillRect(-24, -46, 48, 48);
        ctx.fillStyle = '#f7e5ad';
        ctx.beginPath();
        ctx.arc(-8, -22, 6, 0, Math.PI * 2);
        ctx.arc(8, -22, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 已解封：温暖星光通道
        ctx.fillStyle = 'rgba(133, 212, 123, 0.32)';
        ctx.beginPath();
        ctx.arc(0, -22, 18 + Math.sin(timeSec * 3) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'CARD_CHEST': {
      // 松浦圣暖木铜扣卡牌宝箱（未开闪烁金芒，已开敞盖）
      ctx.fillStyle = '#9e6b3b';
      ctx.beginPath();
      ctx.roundRect(-15, -20, 30, 22, 5);
      ctx.fill();
      ctx.fillStyle = isOpenedChest ? '#6e4726' : '#c2884c';
      ctx.beginPath();
      ctx.roundRect(-16, isOpenedChest ? -28 : -24, 32, isOpenedChest ? 10 : 12, 5);
      ctx.fill();
      if (!isOpenedChest) {
        ctx.fillStyle = '#f2ca52';
        ctx.beginPath();
        ctx.roundRect(-4, -15, 8, 8, 2);
        ctx.fill();
        ctx.fillStyle = `rgba(245, 214, 118, ${0.25 + Math.sin(timeSec * 4) * 0.15})`;
        ctx.beginPath();
        ctx.arc(0, -14, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'NPC_OWL': {
      // 灯牧猫头鹰（极简蓝斗篷 + 白圆脸 + 小金灯）
      ctx.fillStyle = '#3f5470';
      ctx.beginPath();
      ctx.ellipse(0, -14 + bob * 0.5, 14, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5eedc';
      ctx.beginPath();
      ctx.arc(0, -26 + bob * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a211d';
      ctx.beginPath();
      ctx.arc(-4, -26 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.arc(4, -26 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2ca52';
      ctx.beginPath();
      ctx.arc(15, -18 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'NPC_FROG': {
      // 青苔毒蛙（圆绿身 + 荷叶帽 + 紫毒泡）
      ctx.fillStyle = '#5e8a58';
      ctx.beginPath();
      ctx.ellipse(0, -11 + bob * 0.6, 14, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ba86c';
      ctx.beginPath();
      ctx.ellipse(0, -22 + bob * 0.6, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a211d';
      ctx.beginPath();
      ctx.arc(-4.5, -13 + bob * 0.6, 2, 0, Math.PI * 2);
      ctx.arc(4.5, -13 + bob * 0.6, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b63a3';
      ctx.beginPath();
      ctx.arc(14, -22 - bob, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'NPC_RAVEN': {
      // 时鸦（深紫斗篷 + 高尖帽 + 金沙漏）
      ctx.fillStyle = '#4a3a54';
      ctx.beginPath();
      ctx.ellipse(0, -15 + bob * 0.5, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33273b';
      ctx.beginPath();
      ctx.moveTo(-12, -26 + bob * 0.5);
      ctx.lineTo(12, -26 + bob * 0.5);
      ctx.lineTo(3, -48 + bob * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2cf66';
      ctx.beginPath();
      ctx.arc(-4, -23 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.arc(4, -23 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'NPC_CAT': {
      // 药牧猫（兜帽紫猫 + 漂浮彩色圆瓶）
      ctx.fillStyle = '#5c446b';
      ctx.beginPath();
      ctx.ellipse(0, -14 + bob * 0.5, 13, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10, -24);
      ctx.lineTo(-7, -36);
      ctx.lineTo(-1, -27);
      ctx.moveTo(10, -24);
      ctx.lineTo(7, -36);
      ctx.lineTo(1, -27);
      ctx.fill();
      ctx.fillStyle = '#f5d36c';
      ctx.beginPath();
      ctx.arc(-4, -20 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.arc(4, -20 + bob * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
      const orbCols = ['#638f5b', '#cf5e3d', '#5e96ba', '#8b63a3'];
      orbCols.forEach((c, idx) => {
        const ang = timeSec * 1.6 + idx * (Math.PI / 2);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 20, -22 + Math.sin(ang) * 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }

  // 已击败的 Boss 头顶浮现金色奖杯冠印
  if (isDefeatedBoss) {
    ctx.fillStyle = '#f2cf66';
    ctx.strokeStyle = '#2a211d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 靠近可交互物体时，头顶浮现温暖呼吸气泡
  if (isNearby && (prop.glyphSentence || prop.lockSolution || prop.rewardCardId || prop.battleBossId)) {
    const bubbleY = prop.kind === 'SEALED_GATE' ? -72 : -54;
    ctx.fillStyle = '#f9f2df';
    ctx.strokeStyle = '#2a211d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, bubbleY + Math.sin(timeSec * 5) * 2.5, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c4573b';
    ctx.beginPath();
    ctx.arc(0, bubbleY + Math.sin(timeSec * 5) * 2.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * 绘制玩家角色「冠守」（极简松浦圣红斗篷鹿角小骑士）
 */
function drawHero(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  facingX: number,
  walkPhase: number
) {
  const bounce = Math.abs(Math.sin(walkPhase)) * 4;
  ctx.save();
  ctx.translate(px, py);

  // 柔和椭圆投影
  ctx.fillStyle = 'rgba(32, 24, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 赭红小斗篷
  ctx.fillStyle = '#c4573b';
  ctx.beginPath();
  ctx.moveTo(-13, 1 - bounce);
  ctx.quadraticCurveTo(-11, -18 - bounce, 0, -20 - bounce);
  ctx.quadraticCurveTo(11, -18 - bounce, 13, 1 - bounce);
  ctx.closePath();
  ctx.fill();

  // 小圆木盾
  ctx.fillStyle = '#ba8344';
  ctx.beginPath();
  ctx.arc(facingX >= 0 ? 11 : -11, -8 - bounce, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a45b';
  ctx.beginPath();
  ctx.arc(facingX >= 0 ? 11 : -11, -8 - bounce, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 圆润暖白小头 + 鹿角
  ctx.fillStyle = '#f5eedc';
  ctx.beginPath();
  ctx.arc(0, -24 - bounce, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // 小鹿角（松浦圣浅木色）
  ctx.strokeStyle = '#c9a677';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -33 - bounce);
  ctx.lineTo(-9, -41 - bounce);
  ctx.moveTo(5, -33 - bounce);
  ctx.lineTo(9, -41 - bounce);
  ctx.stroke();

  // 极简豆豆眼
  ctx.fillStyle = '#2a211d';
  const eyeShift = facingX * 2;
  ctx.beginPath();
  ctx.arc(-3.5 + eyeShift, -24 - bounce, 1.9, 0, Math.PI * 2);
  ctx.arc(3.5 + eyeShift, -24 - bounce, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 瓦片图集单块 Canvas 预览组件（直观展示拼接地图所用的每一块瓦片）
 */
const TileSwatch: React.FC<{ tileId: TileId }> = ({ tileId }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 48, 48);
    drawTile(ctx, tileId, 0, 0, 48, 0.8, 2);
  }, [tileId]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ borderRadius: 8, border: '2px solid #2a211d', display: 'block' }}
    />
  );
};

export const DioramaGame: React.FC<Props> = ({
  progress,
  onUpdateProgress,
  onStartBossBattle,
  onSwitchToCardGame,
  onOpenSettings,
  onReturnToStart,
}) => {
  const {
    defeatedBosses,
    collectedCardIds,
    discoveredRoots,
    verifiedRoots,
    openedChests,
    switchSolved,
    gateOpen,
  } = progress;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef({
    x: PLAYER_SPAWN.col * TILE_SIZE,
    y: PLAYER_SPAWN.row * TILE_SIZE,
    facingX: 0,
    walkPhase: 0,
    targetX: null as number | null,
    targetY: null as number | null,
  });
  // 塞尔达推石块实时坐标
  const blockRef = useRef({
    x: (switchSolved ? SWITCH_TARGET_TILE.col + 0.5 : INITIAL_PUSH_BLOCK.col) * TILE_SIZE,
    y: (switchSolved ? SWITCH_TARGET_TILE.row + 0.5 : INITIAL_PUSH_BLOCK.row) * TILE_SIZE,
  });
  const camRef = useRef({
    x: PLAYER_SPAWN.col * TILE_SIZE,
    y: PLAYER_SPAWN.row * TILE_SIZE,
  });
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const [nearbyProp, setNearbyProp] = useState<WorldInteractable | null>(null);
  const [activeDialog, setActiveDialog] = useState<WorldInteractable | null>(null);
  const [showNotebook, setShowNotebook] = useState(false);
  const [showTileAtlas, setShowTileAtlas] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [rewardCardPopup, setRewardCardPopup] = useState<string | null>(null);
  // 笔记本验证页当前摆放：pageId -> [root|null, root|null, root|null]
  const [notebookSlots, setNotebookSlots] = useState<Record<string, (NarrativeRootId | null)[]>>({
    page_1: [null, null, null],
    page_2: [null, null, null],
    page_3: [null, null, null],
  });
  const [pickedRoot, setPickedRoot] = useState<NarrativeRootId | null>(null);
  const [gateSlots, setGateSlots] = useState<[NarrativeRootId | null, NarrativeRootId | null]>([null, null]);

  const nearbyRef = useRef<WorldInteractable | null>(null);
  const gateOpenRef = useRef(false);
  gateOpenRef.current = gateOpen;
  const switchSolvedRef = useRef(false);
  switchSolvedRef.current = switchSolved;
  const openedChestsRef = useRef<string[]>([]);
  openedChestsRef.current = openedChests;
  const defeatedBossesRef = useRef<OpponentId[]>(defeatedBosses);
  defeatedBossesRef.current = defeatedBosses;

  const isTileBlocked = (px: number, py: number, ignoreBlock = false): boolean => {
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);
    if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return true;
    const tid = WORLD_TILES[row][col];
    if (TILE_DEFS[tid].solid) return true;
    if (!ignoreBlock) {
      if (Math.hypot(px - blockRef.current.x, py - blockRef.current.y) < 26) return true;
    }
    // 碰撞实体物件
    for (const p of WORLD_PROPS) {
      if (!p.solid) continue;
      if (p.requiresSwitch && !switchSolvedRef.current) continue;
      if (p.kind === 'SEALED_GATE' && gateOpenRef.current) continue;
      const dist = Math.hypot(px - p.col * TILE_SIZE, py - p.row * TILE_SIZE);
      const r = p.kind === 'SEALED_GATE' ? 32 : p.kind === 'SPRING_FOUNTAIN' ? 22 : 17;
      if (dist < r) return true;
    }
    return false;
  };

  const openInteract = (prop: WorldInteractable) => {
    if (prop.glyphSentence) {
      onUpdateProgress((prev) => {
        const set = new Set(prev.discoveredRoots);
        prop.glyphSentence!.forEach((r) => set.add(r));
        return { ...prev, discoveredRoots: Array.from(set) };
      });
    }
    // 开启卡牌宝箱 -> 收集卡牌 + 弹出炫酷卡片展示
    if (prop.kind === 'CARD_CHEST' && prop.rewardCardId) {
      if (!openedChestsRef.current.includes(prop.id)) {
        sfx.playFanfare(true);
        const rid = prop.rewardCardId;
        onUpdateProgress((prev) => ({
          ...prev,
          openedChests: prev.openedChests.includes(prop.id) ? prev.openedChests : [...prev.openedChests, prop.id],
          collectedCardIds: prev.collectedCardIds.includes(rid) ? prev.collectedCardIds : [...prev.collectedCardIds, rid],
        }));
        setRewardCardPopup(rid);
      } else {
        sfx.playClick();
        setRewardCardPopup(prop.rewardCardId);
      }
      return;
    }
    sfx.playClick();
    setActiveDialog(prop);
  };

  // 键盘控制
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if ((e.key === ' ' || e.key.toLowerCase() === 'e') && nearbyRef.current && !activeDialog && !showNotebook) {
        e.preventDefault();
        openInteract(nearbyRef.current);
      }
      if (e.key === 'Escape') {
        setActiveDialog(null);
        setShowNotebook(false);
        setShowTileAtlas(false);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [activeDialog, showNotebook]);

  // 60fps 主渲染与箱庭物理循环
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;

      const cvs = canvasRef.current;
      if (cvs) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = cvs.clientWidth;
        const h = cvs.clientHeight;
        if (cvs.width !== Math.floor(w * dpr) || cvs.height !== Math.floor(h * dpr)) {
          cvs.width = Math.floor(w * dpr);
          cvs.height = Math.floor(h * dpr);
        }

        // 1. 更新玩家移动（键盘 / 虚拟摇杆 / 点地寻路）
        const hero = heroRef.current;
        const k = keysRef.current;
        let dx = dpadRef.current.dx;
        let dy = dpadRef.current.dy;
        if (k['w'] || k['arrowup']) dy -= 1;
        if (k['s'] || k['arrowdown']) dy += 1;
        if (k['a'] || k['arrowleft']) dx -= 1;
        if (k['d'] || k['arrowright']) dx += 1;

        if (dx !== 0 || dy !== 0) {
          hero.targetX = null;
          hero.targetY = null;
        } else if (hero.targetX !== null && hero.targetY !== null) {
          const tdx = hero.targetX - hero.x;
          const tdy = hero.targetY - hero.y;
          if (Math.hypot(tdx, tdy) > 8) {
            dx = tdx;
            dy = tdy;
          } else {
            hero.targetX = null;
            hero.targetY = null;
          }
        }

        const speed = 152;
        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          const vx = (dx / len) * speed * dt;
          const vy = (dy / len) * speed * dt;
          if (Math.abs(vx) > 0.1) hero.facingX = Math.sign(vx);

          // 塞尔达推石块物理：顶住可推石块时缓缓推动石块滑向地面机关踏板
          const blk = blockRef.current;
          const nextDistBlk = Math.hypot(hero.x + vx - blk.x, hero.y + vy - blk.y);
          if (nextDistBlk < 27 && !switchSolvedRef.current) {
            const pvx = vx * 0.65;
            const pvy = vy * 0.65;
            if (!isTileBlocked(blk.x + pvx, blk.y, true)) blk.x += pvx;
            if (!isTileBlocked(blk.x, blk.y + pvy, true)) blk.y += pvy;
            // 检测石块是否压上机关踏板 (SWITCH_TARGET_TILE)
            const swX = (SWITCH_TARGET_TILE.col + 0.5) * TILE_SIZE;
            const swY = (SWITCH_TARGET_TILE.row + 0.5) * TILE_SIZE;
            if (Math.hypot(blk.x - swX, blk.y - swY) < 18) {
              blk.x = swX;
              blk.y = swY;
              sfx.playFanfare(true);
              onUpdateProgress((prev) => ({ ...prev, switchSolved: true }));
            }
          }

          if (!isTileBlocked(hero.x + vx, hero.y)) hero.x += vx;
          if (!isTileBlocked(hero.x, hero.y + vy)) hero.y += vy;
          hero.walkPhase += dt * 11;
        } else {
          hero.walkPhase = 0;
        }

        // 2. 检测附近可交互石碑/NPC/宝箱
        let closest: WorldInteractable | null = null;
        let minDist = 66;
        for (const p of WORLD_PROPS) {
          if (p.requiresSwitch && !switchSolvedRef.current) continue;
          if (!p.glyphSentence && !p.lockSolution && !p.rewardCardId && !p.battleBossId) continue;
          const d = Math.hypot(hero.x - p.col * TILE_SIZE, hero.y - p.row * TILE_SIZE);
          if (d < minDist) {
            minDist = d;
            closest = p;
          }
        }
        if (closest?.id !== nearbyRef.current?.id) {
          nearbyRef.current = closest;
          setNearbyProp(closest);
        }

        // 3. 相机平滑跟随
        camRef.current.x += (hero.x - camRef.current.x) * Math.min(1, dt * 7);
        camRef.current.y += (hero.y - camRef.current.y) * Math.min(1, dt * 7);

        // 4. 渲染立体箱庭地图
        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          // 箱庭外柔和松浦圣深林纸底
          ctx.fillStyle = '#2d3731';
          ctx.fillRect(0, 0, w, h);

          const zoom = w < 640 ? 0.92 : 1.15;
          ctx.translate(w / 2, h / 2);
          ctx.scale(zoom, zoom);
          ctx.translate(-camRef.current.x, -camRef.current.y);

          // 瓦片层：逐格绘制拼接好的 2D 俯视角瓦片地图
          for (let r = 0; r < MAP_ROWS; r++) {
            for (let c = 0; c < MAP_COLS; c++) {
              const tid = WORLD_TILES[r][c];
              if (tid === 'VOID') continue;
              drawTile(ctx, tid, c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, timeSec, r * 31 + c * 17);
            }
          }

          // 点击移动目的地涟漪
          if (hero.targetX !== null && hero.targetY !== null) {
            ctx.strokeStyle = 'rgba(247, 231, 180, 0.75)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(hero.targetX, hero.targetY, 6 + Math.sin(timeSec * 8) * 2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 2.5D Y-Sort 实体渲染层（角色、可推石块、宝箱、树木、石碑、NPC 按脚底 Y 排序）
          const renderList: { y: number; draw: () => void }[] = WORLD_PROPS.filter(
            (p) => !p.requiresSwitch || switchSolvedRef.current
          ).map((p) => ({
            y: p.row * TILE_SIZE,
            draw: () =>
              drawPropOrCharacter(
                ctx,
                p,
                timeSec,
                gateOpenRef.current,
                nearbyRef.current?.id === p.id,
                openedChestsRef.current.includes(p.id),
                Boolean(p.battleBossId && defeatedBossesRef.current.includes(p.battleBossId))
              ),
          }));
          // 塞尔达可推雕纹石块
          renderList.push({
            y: blockRef.current.y,
            draw: () => {
              const bx = blockRef.current.x;
              const by = blockRef.current.y;
              ctx.save();
              ctx.translate(bx, by);
              ctx.fillStyle = 'rgba(32, 24, 18, 0.28)';
              ctx.beginPath();
              ctx.ellipse(0, 5, 19, 8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = switchSolvedRef.current ? '#8c9c78' : '#9c8f7a';
              ctx.beginPath();
              ctx.roundRect(-16, -24, 32, 28, 6);
              ctx.fill();
              ctx.fillStyle = switchSolvedRef.current ? '#dcecd6' : '#dfd2b8';
              ctx.beginPath();
              ctx.roundRect(-15, -26, 30, 18, 5);
              ctx.fill();
              ctx.fillStyle = switchSolvedRef.current ? '#4d7a47' : '#c4573b';
              ctx.beginPath();
              ctx.arc(0, -17, 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            },
          });
          renderList.push({
            y: hero.y,
            draw: () => drawHero(ctx, hero.x, hero.y, hero.facingX, hero.walkPhase),
          });
          renderList.sort((a, b) => a.y - b.y);
          renderList.forEach((item) => item.draw());

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // 点击地图任意位置直接移动（或点击石碑交互）
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const rect = cvs.getBoundingClientRect();
    const zoom = cvs.clientWidth < 640 ? 0.92 : 1.15;
    const worldX = (e.clientX - rect.left - cvs.clientWidth / 2) / zoom + camRef.current.x;
    const worldY = (e.clientY - rect.top - cvs.clientHeight / 2) / zoom + camRef.current.y;

    // 若直接点了身边的石碑/NPC，直接打开交互
    for (const p of WORLD_PROPS) {
      if (!p.glyphSentence && !p.lockSolution) continue;
      if (Math.hypot(worldX - p.col * TILE_SIZE, worldY - p.row * TILE_SIZE) < 34) {
        if (Math.hypot(heroRef.current.x - p.col * TILE_SIZE, heroRef.current.y - p.row * TILE_SIZE) < 88) {
          openInteract(p);
          return;
        }
      }
    }

    heroRef.current.targetX = worldX;
    heroRef.current.targetY = worldY;
  };

  // 笔记本 3 词配对验证（Chants of Sennaar 核心机制）
  const assignNotebookSlot = (pageId: string, idx: number) => {
    if (!pickedRoot) return;
    sfx.playClick();
    const nextSlots = [...(notebookSlots[pageId] ?? [null, null, null])];
    nextSlots[idx] = pickedRoot;
    const nextMap = { ...notebookSlots, [pageId]: nextSlots };
    setNotebookSlots(nextMap);

    const page = VERIFICATION_PAGES.find((p) => p.id === pageId);
    if (page && page.entries.every((e, i) => nextSlots[i] === e.root)) {
      sfx.playFanfare(true);
      onUpdateProgress((prev) => ({
        ...prev,
        verifiedRoots: Array.from(new Set([...prev.verifiedRoots, ...page.entries.map((e) => e.root)])),
      }));
    }
  };

  // 封印大门放词根解锁
  const placeGateSlot = (slotIdx: 0 | 1) => {
    if (!pickedRoot || !activeDialog?.lockSolution) return;
    sfx.playClick();
    const next: [NarrativeRootId | null, NarrativeRootId | null] = [...gateSlots] as [
      NarrativeRootId | null,
      NarrativeRootId | null,
    ];
    next[slotIdx] = pickedRoot;
    setGateSlots(next);
    if (next[0] === activeDialog.lockSolution[0] && next[1] === activeDialog.lockSolution[1]) {
      sfx.playFanfare(true);
      onUpdateProgress((prev) => ({ ...prev, gateOpen: true }));
    }
  };

  const getVerifiedArt = (root: NarrativeRootId): string | null => {
    if (!verifiedRoots.includes(root)) return null;
    for (const p of VERIFICATION_PAGES) {
      const hit = p.entries.find((e) => e.root === root);
      if (hit) return hit.art;
    }
    return null;
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100dvh',
        position: 'relative',
        overflow: 'hidden',
        background: '#2d3731',
      }}
    >
      {/* 2.5D 俯视角立体箱庭 Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        style={{ width: '100%', height: '100%', display: 'block', cursor: 'pointer', touchAction: 'none' }}
      />

      {/* 顶部极简零文字浮层 HUD */}
      <header
        style={{
          position: 'fixed',
          top: 'max(10px, env(safe-area-inset-top))',
          left: 12,
          right: 12,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pointerEvents: 'none',
        }}
      >
        {/* 左上：破译进度三进制盘 */}
        <div
          className="parchment-panel"
          style={{
            pointerEvents: 'auto',
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <UIGlyph id="codex" size={20} color="#2a211d" />
          <TernaryDial value={verifiedRoots.length} size={24} fill="#588f52" outerFill="#3b6e36" bgFill="#dcecd6" />
          <svg width="10" height="18" viewBox="0 0 10 18">
            <line x1="8" y1="2" x2="2" y2="16" stroke="#594b42" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <TernaryDial value={9} size={24} fill="#d99b26" outerFill="#b57a12" bgFill="#fbf0cd" />
        </div>

        {/* 右上：笔记本 / 瓦片图集 / 切换卡牌模式 / 音效 */}
        <div style={{ display: 'flex', gap: 7, pointerEvents: 'auto' }}>
          <button
            className="btn-storybook"
            style={{ padding: '7px 11px', display: 'flex', alignItems: 'center', gap: 5 }}
            onClick={() => {
              sfx.playClick();
              setShowNotebook(true);
            }}
          >
            <UIGlyph id="codex" size={18} />
            <TernaryDial value={discoveredRoots.length} size={20} fill="#c4573b" />
          </button>

          <button
            className="btn-storybook"
            style={{ padding: '7px 10px', display: 'flex', alignItems: 'center' }}
            onClick={() => {
              sfx.playClick();
              setShowTileAtlas(true);
            }}
          >
            <UIGlyph id="board" size={18} />
          </button>

          <button
            className="btn-storybook"
            style={{ padding: '7px 11px', display: 'flex', alignItems: 'center', gap: 5 }}
            onClick={() => {
              sfx.playClick();
              setShowCollection(true);
            }}
          >
            <UIGlyph id="hand" size={18} />
            <TernaryDial value={collectedCardIds.length} size={20} fill="#d99b26" />
          </button>

          <button
            className="btn-storybook btn-terracotta"
            style={{ padding: '7px 11px', display: 'flex', alignItems: 'center' }}
            onClick={() => {
              sfx.playClick();
              onSwitchToCardGame();
            }}
          >
            <UIGlyph id="sword" size={18} color="#fffaf0" />
          </button>

          <button
            className="btn-storybook"
            style={{ padding: '7px 9px', display: 'flex', alignItems: 'center' }}
            onClick={() => {
              sfx.playClick();
              onOpenSettings();
            }}
          >
            <OntoGlyph id="tune" size={18} />
          </button>

          <button
            className="btn-storybook"
            style={{ padding: '7px 9px', display: 'flex', alignItems: 'center' }}
            onClick={() => {
              sfx.playClick();
              onReturnToStart();
            }}
          >
            <UIGlyph id="home" size={18} />
          </button>
        </div>
      </header>

      {/* 左下角：移动端/触屏十字方向键 */}
      <div
        style={{
          position: 'fixed',
          bottom: 'max(18px, env(safe-area-inset-bottom))',
          left: 16,
          zIndex: 20,
          display: 'grid',
          gridTemplateColumns: '42px 42px 42px',
          gridTemplateRows: '42px 42px 42px',
          gap: 4,
          opacity: 0.85,
        }}
      >
        <div />
        <button
          className="btn-storybook touch-draggable"
          onPointerDown={() => (dpadRef.current = { dx: 0, dy: -1 })}
          onPointerUp={() => (dpadRef.current = { dx: 0, dy: 0 })}
          onPointerLeave={() => (dpadRef.current = { dx: 0, dy: 0 })}
        >
          ▲
        </button>
        <div />
        <button
          className="btn-storybook touch-draggable"
          onPointerDown={() => (dpadRef.current = { dx: -1, dy: 0 })}
          onPointerUp={() => (dpadRef.current = { dx: 0, dy: 0 })}
          onPointerLeave={() => (dpadRef.current = { dx: 0, dy: 0 })}
        >
          ◀
        </button>
        <div />
        <button
          className="btn-storybook touch-draggable"
          onPointerDown={() => (dpadRef.current = { dx: 1, dy: 0 })}
          onPointerUp={() => (dpadRef.current = { dx: 0, dy: 0 })}
          onPointerLeave={() => (dpadRef.current = { dx: 0, dy: 0 })}
        >
          ▶
        </button>
        <div />
        <button
          className="btn-storybook touch-draggable"
          onPointerDown={() => (dpadRef.current = { dx: 0, dy: 1 })}
          onPointerUp={() => (dpadRef.current = { dx: 0, dy: 0 })}
          onPointerLeave={() => (dpadRef.current = { dx: 0, dy: 0 })}
        >
          ▼
        </button>
        <div />
      </div>

      {/* 右下角：靠近石碑/NPC时的交互大按钮 */}
      {nearbyProp && !activeDialog && (
        <button
          className="btn-storybook btn-sage aura-gold"
          style={{
            position: 'fixed',
            bottom: 'max(28px, env(safe-area-inset-bottom))',
            right: 22,
            zIndex: 25,
            width: 64,
            height: 64,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={() => openInteract(nearbyProp)}
        >
          <UIGlyph id="eye" size={30} color="#fffaf0" />
        </button>
      )}

      {/* ======================== 石碑 / NPC / 封印大门 交互面板（零文字） ======================== */}
      {activeDialog && (
        <div
          onClick={() => setActiveDialog(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="parchment-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(520px, 94vw)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
            }}
          >
            {activeDialog.hintArt && (
              <img
                src={activeDialog.hintArt}
                alt=""
                style={{
                  width: 128,
                  height: 128,
                  borderRadius: 14,
                  objectFit: 'cover',
                  border: '2.5px solid #2a211d',
                }}
              />
            )}

            {/* 象形碑文句（已破译的词根下方会显示对应绘本缩略图！） */}
            {activeDialog.glyphSentence && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  background: '#eadcc0',
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: '2px solid #2a211d',
                  width: '100%',
                }}
              >
                {activeDialog.glyphSentence.map((root, i) => {
                  const vArt = getVerifiedArt(root);
                  return (
                    <div
                      key={`${root}-${i}`}
                      onClick={() => {
                        sfx.playClick();
                        setPickedRoot(root);
                        setShowNotebook(true);
                      }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        padding: 6,
                        borderRadius: 10,
                        background: vArt ? '#fbf0cd' : '#f9f3e3',
                        border: vArt ? '2px solid #d99b26' : '1.5px solid #8c7b6b',
                        cursor: 'pointer',
                      }}
                    >
                      <RootGlyph id={root} size={32} />
                      {vArt && (
                        <img
                          src={vArt}
                          alt=""
                          style={{ width: 24, height: 24, borderRadius: 5, objectFit: 'cover', border: '1px solid #2a211d' }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 北部封印大门：双词根机关锁 */}
            {activeDialog.lockSolution && (
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {[0, 1].map((idx) => (
                    <button
                      key={idx}
                      className="btn-storybook"
                      style={{
                        width: 64,
                        height: 64,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: gateOpen ? '#dcecd6' : undefined,
                      }}
                      onClick={() => placeGateSlot(idx as 0 | 1)}
                    >
                      {gateSlots[idx] ? <RootGlyph id={gateSlots[idx]!} size={34} /> : <UIGlyph id="target" size={24} />}
                    </button>
                  ))}
                  {gateOpen && <UIGlyph id="trophy" size={34} color="#c99b32" />}
                </div>
                {!gateOpen && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                    {discoveredRoots.map((r) => (
                      <button
                        key={r}
                        className="btn-storybook"
                        style={{
                          padding: 6,
                          background: pickedRoot === r ? '#f2cf66' : undefined,
                        }}
                        onClick={() => {
                          sfx.playClick();
                          setPickedRoot(r);
                        }}
                      >
                        <RootGlyph id={r} size={22} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              {activeDialog.battleBossId && (
                <button
                  className="btn-storybook btn-terracotta"
                  style={{ padding: '9px 24px', display: 'flex', alignItems: 'center', gap: 8 }}
                  onClick={() => {
                    const bossId = activeDialog.battleBossId!;
                    setActiveDialog(null);
                    onStartBossBattle(bossId);
                  }}
                >
                  <UIGlyph id="sword" size={22} color="#fffaf0" />
                  <UIGlyph id="hand" size={22} color="#fffaf0" />
                </button>
              )}
              <button className="btn-storybook" style={{ padding: '8px 20px' }} onClick={() => setActiveDialog(null)}>
                <UIGlyph id="check" size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================== 宝箱获得新卡展示浮层 ======================== */}
      {rewardCardPopup && (
        <div
          onClick={() => setRewardCardPopup(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.72)',
            backdropFilter: 'blur(3px)',
            zIndex: 70,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
          }}
        >
          <div className="anim-summon">
            <CardView card={createCardInstance(rewardCardPopup, 'player')} size="preview" />
          </div>
          <button className="btn-storybook btn-sage" style={{ padding: '8px 24px' }} onClick={() => setRewardCardPopup(null)}>
            <UIGlyph id="check" size={22} color="#fffaf0" />
          </button>
        </div>
      )}

      {/* ======================== 卡牌收集图鉴袋 ======================== */}
      {showCollection && (
        <div
          onClick={() => setShowCollection(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.72)',
            backdropFilter: 'blur(3px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <div
            className="parchment-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(740px, 94vw)',
              maxHeight: '86dvh',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <UIGlyph id="hand" size={24} />
                <TernaryDial value={collectedCardIds.length} size={26} fill="#d99b26" bgFill="#fbf0cd" />
              </div>
              <button className="btn-storybook" style={{ padding: '5px 12px' }} onClick={() => setShowCollection(false)}>
                <UIGlyph id="cancel" size={18} />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', padding: 6 }}>
              {collectedCardIds.map((tplId) => (
                <CardView key={tplId} card={createCardInstance(tplId, 'player')} size="mini" />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================== 破译笔记本（Chants of Sennaar 3 词盖章验证） ======================== */}
      {showNotebook && (
        <div
          onClick={() => setShowNotebook(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.72)',
            backdropFilter: 'blur(3px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <div
            className="parchment-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(760px, 95vw)',
              maxHeight: '88dvh',
              display: 'flex',
              flexDirection: 'column',
              padding: 18,
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <UIGlyph id="codex" size={24} />
                <TernaryDial value={verifiedRoots.length} size={26} fill="#588f52" bgFill="#dcecd6" />
              </div>
              <button className="btn-storybook" style={{ padding: '5px 12px' }} onClick={() => setShowNotebook(false)}>
                <UIGlyph id="cancel" size={18} />
              </button>
            </div>

            {/* 已收集词根池（点击选中后点下方图片槽配对） */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 7,
                padding: 10,
                background: '#eadcc0',
                borderRadius: 10,
                border: '1.5px solid #8c7b6b',
              }}
            >
              {discoveredRoots.map((r) => {
                const isVer = verifiedRoots.includes(r);
                const isPick = pickedRoot === r;
                return (
                  <button
                    key={r}
                    className="btn-storybook"
                    style={{
                      padding: 7,
                      background: isPick ? '#f2cf66' : isVer ? '#dcecd6' : undefined,
                      borderColor: isVer ? '#4d7a47' : undefined,
                    }}
                    onClick={() => {
                      sfx.playClick();
                      setPickedRoot(r);
                    }}
                  >
                    <RootGlyph id={r} size={24} />
                  </button>
                );
              })}
            </div>

            {/* 3 页绘本配对验证 */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {VERIFICATION_PAGES.map((page) => {
                const slots = notebookSlots[page.id] ?? [null, null, null];
                const pageSolved = page.entries.every((e, i) => slots[i] === e.root);
                return (
                  <div
                    key={page.id}
                    style={{
                      background: pageSolved ? '#e5f0e1' : '#faf4e6',
                      border: `2px solid ${pageSolved ? '#4d7a47' : '#9c8a75'}`,
                      borderRadius: 12,
                      padding: 12,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 10,
                    }}
                  >
                    {page.entries.map((entry, idx) => (
                      <div
                        key={entry.root}
                        onClick={() => !pageSolved && assignNotebookSlot(page.id, idx)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 8,
                          cursor: pageSolved ? 'default' : 'pointer',
                        }}
                      >
                        <img
                          src={entry.art}
                          alt=""
                          style={{
                            width: 78,
                            height: 78,
                            borderRadius: 10,
                            objectFit: 'cover',
                            border: '2px solid #2a211d',
                          }}
                        />
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 10,
                            border: `2px ${slots[idx] ? 'solid' : 'dashed'} #2a211d`,
                            background: pageSolved ? '#f2cf66' : '#f4ecd8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {slots[idx] ? <RootGlyph id={slots[idx]!} size={28} /> : <UIGlyph id="target" size={18} color="#8e8477" />}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================== 瓦片图集检视器（展示拼图所用的 16 块松浦圣瓦片） ======================== */}
      {showTileAtlas && (
        <div
          onClick={() => setShowTileAtlas(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 16, 12, 0.72)',
            backdropFilter: 'blur(3px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <div
            className="parchment-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(540px, 94vw)',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UIGlyph id="board" size={24} />
                <TernaryDial value={Object.keys(TILE_DEFS).length} size={26} fill="#d9a441" />
              </div>
              <button className="btn-storybook" style={{ padding: '5px 12px' }} onClick={() => setShowTileAtlas(false)}>
                <UIGlyph id="cancel" size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              {(Object.keys(TILE_DEFS) as TileId[]).map((tid) => (
                <TileSwatch key={tid} tileId={tid} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

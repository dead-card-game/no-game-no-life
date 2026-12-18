import React, { useState } from 'react';
import { OntoGlyph, UIGlyph } from './Glyphs';
import { TernaryDial } from './TernaryDial';
import { sfx } from '../audio/sfx';

export interface SaveSummary {
  exists: boolean;
  collectedCount: number;
  verifiedCount: number;
  defeatedCount: number;
}

interface SettingsModalProps {
  volumeLevel: number;
  muted: boolean;
  saveSummary: SaveSummary;
  canSaveNow?: boolean;
  onChangeVolume: (level: number) => void;
  onToggleMute: () => void;
  onSave?: () => void;
  onLoad?: () => void;
  onEraseSave: () => void;
  onClose: () => void;
}

/**
 * 零文字设置面板：以「游戏为本体论」的文明词汇表达音量、静音、存档、读档与删档
 * - 静音 = [否定][声]
 * - 存档 = [刻][游戏]
 * - 读档 = [读][游戏]
 * - 删档 = [否定][刻]
 */
export const SettingsModal: React.FC<SettingsModalProps> = ({
  volumeLevel,
  muted,
  saveSummary,
  canSaveNow = false,
  onChangeVolume,
  onToggleMute,
  onSave,
  onLoad,
  onEraseSave,
  onClose,
}) => {
  const [flashAction, setFlashAction] = useState<'save' | 'load' | 'erase' | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  const triggerFlash = (kind: 'save' | 'load' | 'erase') => {
    setFlashAction(kind);
    window.setTimeout(() => setFlashAction(null), 900);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(22, 16, 12, 0.74)',
        backdropFilter: 'blur(4px)',
        zIndex: 110,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      <div
        className="parchment-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(480px, 94vw)',
          padding: '22px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* 顶栏：[校准] 符号 + 关闭 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: '#eadcc0',
                border: '2px solid #2a211d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <OntoGlyph id="tune" size={26} />
            </div>
            <OntoGlyph id="game" size={28} />
          </div>
          <button className="btn-storybook" style={{ padding: '6px 12px' }} onClick={onClose}>
            <UIGlyph id="cancel" size={18} />
          </button>
        </div>

        {/* 区块一：音量控制（[声] / [否定][声] + 三进制 0..9 刻度） */}
        <div
          style={{
            background: '#efe3ca',
            border: '2px solid #9c8a75',
            borderRadius: 12,
            padding: '14px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <button
              className={`btn-storybook ${muted || volumeLevel === 0 ? 'btn-terracotta' : ''}`}
              style={{ padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                onToggleMute();
                sfx.playClick();
              }}
            >
              {(muted || volumeLevel === 0) && (
                <OntoGlyph id="negation" size={22} color="#fffaf0" />
              )}
              <OntoGlyph id="sound" size={22} color={muted || volumeLevel === 0 ? '#fffaf0' : '#2a211d'} />
            </button>

            {/* 9 格可点触控音量石块条 */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                const active = !muted && volumeLevel >= lvl;
                return (
                  <button
                    key={lvl}
                    onClick={() => {
                      onChangeVolume(lvl);
                      sfx.playHover(lvl);
                    }}
                    style={{
                      flex: 1,
                      height: 16 + lvl * 1.8,
                      borderRadius: 4,
                      border: '1.5px solid #2a211d',
                      background: active ? '#d9a441' : 'rgba(42,33,29,0.12)',
                      cursor: 'pointer',
                      padding: 0,
                      transition: 'transform 0.1s ease, background 0.12s ease',
                    }}
                  />
                );
              })}
            </div>

            <TernaryDial
              value={muted ? 0 : volumeLevel}
              size={30}
              bgFill="#FBF0CD"
              fill="#D99B26"
              outerFill="#B57A12"
            />
          </div>
        </div>

        {/* 区块二：存档控制（[刻][游戏] 存档 / [读][游戏] 读档 / [否定][刻] 删档） */}
        <div
          style={{
            background: '#efe3ca',
            border: '2px solid #9c8a75',
            borderRadius: 12,
            padding: '14px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* 存档石碑状态预览 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderRadius: 10,
              background: saveSummary.exists ? '#faf4e6' : 'rgba(42,33,29,0.06)',
              border: `1.5px ${saveSummary.exists ? 'solid #8c7b6b' : 'dashed #9c8a75'}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <OntoGlyph id="save" size={24} color={saveSummary.exists ? '#2a211d' : '#9c8a75'} />
              <OntoGlyph id="game" size={24} color={saveSummary.exists ? '#2a211d' : '#9c8a75'} />
            </div>
            {saveSummary.exists ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <UIGlyph id="codex" size={16} />
                  <TernaryDial value={saveSummary.verifiedCount} size={22} bgFill="#DCECD6" fill="#588F52" />
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <UIGlyph id="hand" size={16} />
                  <TernaryDial value={saveSummary.collectedCount} size={22} bgFill="#FBF0CD" fill="#D99B26" />
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <UIGlyph id="trophy" size={16} color="#c99b32" />
                  <TernaryDial value={saveSummary.defeatedCount} size={22} bgFill="#FADCD2" fill="#D45B3E" />
                </span>
              </div>
            ) : (
              <TernaryDial value={0} size={24} stroke="#8e8477" />
            )}
          </div>

          {/* 存档操作三钮 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {/* 存档：[刻] · [游戏] */}
            <button
              className={`btn-storybook ${flashAction === 'save' ? 'btn-sage' : ''}`}
              disabled={!canSaveNow}
              style={{
                padding: '10px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              onClick={() => {
                sfx.playPlace();
                onSave?.();
                triggerFlash('save');
              }}
            >
              {flashAction === 'save' ? (
                <UIGlyph id="check" size={24} color="#fffaf0" />
              ) : (
                <>
                  <OntoGlyph id="save" size={22} />
                  <OntoGlyph id="game" size={22} />
                </>
              )}
            </button>

            {/* 读档：[读] · [游戏] */}
            <button
              className={`btn-storybook ${flashAction === 'load' ? 'btn-sage' : ''}`}
              disabled={!saveSummary.exists || !onLoad}
              style={{
                padding: '10px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              onClick={() => {
                sfx.playEvent();
                onLoad?.();
                triggerFlash('load');
              }}
            >
              {flashAction === 'load' ? (
                <UIGlyph id="check" size={24} color="#fffaf0" />
              ) : (
                <>
                  <OntoGlyph id="load" size={22} />
                  <OntoGlyph id="game" size={22} />
                </>
              )}
            </button>

            {/* 删档：[否定] · [刻]（二次确认防误删） */}
            <button
              className={`btn-storybook ${confirmErase ? 'btn-terracotta' : ''}`}
              disabled={!saveSummary.exists}
              style={{
                padding: '10px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              onClick={() => {
                if (!confirmErase) {
                  sfx.playClick();
                  setConfirmErase(true);
                  return;
                }
                sfx.playAttack('weak');
                onEraseSave();
                setConfirmErase(false);
                triggerFlash('erase');
              }}
            >
              {confirmErase ? (
                <>
                  <UIGlyph id="warning" size={20} color="#fffaf0" />
                  <UIGlyph id="check" size={20} color="#fffaf0" />
                </>
              ) : (
                <>
                  <OntoGlyph id="negation" size={22} color="#b83b24" />
                  <OntoGlyph id="save" size={22} color="#b83b24" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StartScreenProps {
  saveSummary: SaveSummary;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenSettings: () => void;
  onOpenCardArena: () => void;
  onOpenCodex: () => void;
}

/**
 * 零文字开始界面：
 * 中央石碑以 4 个本体论象形字铭刻文明箴言 ——
 * [否定] [游戏] · [否定] [生命] （NO GAME, NO LIFE）
 */
export const StartScreen: React.FC<StartScreenProps> = ({
  saveSummary,
  onContinue,
  onNewGame,
  onOpenSettings,
  onOpenCardArena,
  onOpenCodex,
}) => {
  return (
    <div
      className="storybook-bg"
      style={{
        width: '100vw',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 角落装饰：漂浮的极简世界棋盘暗纹 */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.08,
          zIndex: 1,
        }}
      >
        <OntoGlyph id="game" size={460} color="#f6efdd" strokeWidth={1.1} />
      </div>

      {/* 主羊皮纸石碑卡片 */}
      <div
        className="parchment-panel"
        style={{
          position: 'relative',
          zIndex: 5,
          width: 'min(620px, 94vw)',
          padding: '32px 26px 28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 26,
        }}
      >
        {/* 顶部三联松浦圣绘本圆窗剪影（冠守 · 灯薪 · 时鸦） */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img
            src="art/creature_2.jpg"
            alt=""
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2.5px solid #2a211d',
              boxShadow: '0 3px 0 rgba(42,33,29,0.35)',
            }}
          />
          <img
            src="art/creature_1.jpg"
            alt=""
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '3px solid #2a211d',
              boxShadow: '0 4px 0 rgba(42,33,29,0.45)',
            }}
          />
          <img
            src="art/boss_1.jpg"
            alt=""
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2.5px solid #2a211d',
              boxShadow: '0 3px 0 rgba(42,33,29,0.35)',
            }}
          />
        </div>

        {/* 文明本体论标题石板：[否定][游戏] · [否定][生命] (NO GAME, NO LIFE) */}
        <div
          style={{
            width: '100%',
            background: '#eadcc0',
            border: '2.5px solid #2a211d',
            borderRadius: 16,
            padding: '18px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'clamp(8px, 3vw, 22px)',
            boxShadow: 'inset 0 0 0 2px rgba(255,250,238,0.65)',
          }}
        >
          {/* NO GAME */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <OntoGlyph id="negation" size={50} color="#c4573b" strokeWidth={2.7} />
            <OntoGlyph id="game" size={54} color="#2a211d" strokeWidth={2.5} />
          </div>

          {/* 中央菱形分隔点 */}
          <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0 }}>
            <polygon points="7,1 13,7 7,13 1,7" fill="#d9a441" stroke="#2a211d" strokeWidth="1.5" />
          </svg>

          {/* NO LIFE */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <OntoGlyph id="negation" size={50} color="#c4573b" strokeWidth={2.7} />
            <OntoGlyph id="life" size={54} color="#2a211d" strokeWidth={2.5} />
          </div>
        </div>

        {/* 主菜单按钮组（纯本体论象形组合，零文字） */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: '100%' }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
            {/* 若已有存档，显示 [续局][游戏] 继续按钮 */}
            {saveSummary.exists && (
              <button
                className="btn-storybook btn-sage"
                style={{
                  padding: '13px 28px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
                onClick={() => {
                  sfx.playEvent();
                  onContinue();
                }}
              >
                <OntoGlyph id="resume" size={28} color="#fffaf0" />
                <OntoGlyph id="game" size={28} color="#fffaf0" />
              </button>
            )}

            {/* [启局][游戏] 开始新旅途 */}
            <button
              className="btn-storybook btn-terracotta"
              style={{
                padding: '13px 34px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
              onClick={() => {
                sfx.playPlace();
                onNewGame();
              }}
            >
              <OntoGlyph id="enter" size={28} color="#fffaf0" />
              <OntoGlyph id="game" size={28} color="#fffaf0" />
            </button>
          </div>

          {/* 副功能排：设置 [校准] · 卡牌对战 [剑] · 罗塞塔图鉴 [书] */}
          <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
            <button
              className="btn-storybook"
              style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                sfx.playClick();
                onOpenSettings();
              }}
            >
              <OntoGlyph id="tune" size={24} />
            </button>

            <button
              className="btn-storybook"
              style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                sfx.playClick();
                onOpenCardArena();
              }}
            >
              <UIGlyph id="sword" size={22} />
              <UIGlyph id="hand" size={22} />
            </button>

            <button
              className="btn-storybook"
              style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                sfx.playClick();
                onOpenCodex();
              }}
            >
              <UIGlyph id="codex" size={24} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

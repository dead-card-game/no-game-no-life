import React, { useEffect } from 'react';
import { OntoGlyph, UIGlyph } from './Glyphs';
import { TernaryDial } from './TernaryDial';
import { sfx } from '../pet/sfx';
import type { PetSettings } from '../pet/storage';

interface SettingsModalProps {
  inGame: boolean;
  canToggleTouchControls?: boolean;
  settings: PetSettings;
  onChangeSettings: (next: PetSettings) => void;
  onReturnHome?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  inGame,
  canToggleTouchControls = false,
  settings,
  onChangeSettings,
  onReturnHome,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const isMuted = settings.muted || settings.volumeLevel === 0;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="parchment-panel tablet-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏：[校准][游戏] + 关闭 */}
        <div className="tablet-header">
          <div className="tablet-tabs">
            <span className="settings-badge">
              <OntoGlyph id="tune" size={22} />
            </span>
            <OntoGlyph id="game" size={24} />
          </div>

          <button
            type="button"
            className="btn-storybook tablet-close"
            aria-label="关闭"
            onClick={() => {
              sfx.playClick();
              onClose();
            }}
          >
            <UIGlyph id="cancel" size={18} />
          </button>
        </div>

        <div className="tablet-section-list">
          {/* 音量与静音（[声] / [否定][声] + 三进制 0..9 刻度盘 + 音乐/配音分控） */}
          <div className="tablet-card settings-audio-card">
            <div className="settings-volume-row">
              <button
                type="button"
                className={`btn-storybook settings-pill ${isMuted ? 'btn-terracotta' : ''}`}
                aria-label="静音切换"
                onClick={() => {
                  const nextMuted = !settings.muted;
                  const nextVol =
                    !nextMuted && settings.volumeLevel === 0
                      ? 6
                      : settings.volumeLevel;
                  onChangeSettings({
                    ...settings,
                    muted: nextMuted,
                    volumeLevel: nextVol,
                  });
                  if (!nextMuted) {
                    sfx.sync(
                      nextVol,
                      false,
                      settings.bgmEnabled,
                      settings.voiceEnabled,
                    );
                    sfx.playClick();
                  }
                }}
              >
                {isMuted && (
                  <OntoGlyph id="negation" size={21} color="#fffaf0" />
                )}
                <OntoGlyph
                  id="sound"
                  size={22}
                  color={isMuted ? '#fffaf0' : '#2a211d'}
                />
              </button>

              <div className="volume-bars">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                  const active = !settings.muted && settings.volumeLevel >= lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      className={`volume-bar ${active ? 'volume-bar-on' : ''}`}
                      style={{ height: `${15 + lvl * 2}px` }}
                      aria-label={`音量 ${lvl}`}
                      onClick={() => {
                        onChangeSettings({
                          ...settings,
                          muted: false,
                          volumeLevel: lvl,
                        });
                        sfx.sync(
                          lvl,
                          false,
                          settings.bgmEnabled,
                          settings.voiceEnabled,
                        );
                        sfx.playHover(lvl);
                      }}
                    />
                  );
                })}
              </div>

              <TernaryDial
                value={isMuted ? 0 : settings.volumeLevel}
                size={34}
                bgFill="#FBF0CD"
                fill="#D99B26"
                outerFill="#B57A12"
              />
            </div>

            <div className="settings-audio-subrow">
              <button
                type="button"
                className={`btn-storybook settings-audio-chip ${
                  settings.bgmEnabled && !isMuted
                    ? 'btn-sage'
                    : 'settings-chip-off'
                }`}
                aria-label="背景音乐开关"
                aria-pressed={settings.bgmEnabled}
                onClick={() => {
                  const nextBgm = !settings.bgmEnabled;
                  onChangeSettings({
                    ...settings,
                    bgmEnabled: nextBgm,
                  });
                  sfx.sync(
                    settings.volumeLevel,
                    settings.muted,
                    nextBgm,
                    settings.voiceEnabled,
                  );
                  sfx.playClick();
                }}
              >
                {(!settings.bgmEnabled || isMuted) && (
                  <OntoGlyph
                    id="negation"
                    size={18}
                    color={
                      settings.bgmEnabled && !isMuted ? '#fffaf0' : '#2a211d'
                    }
                  />
                )}
                <OntoGlyph
                  id="music"
                  size={21}
                  color={
                    settings.bgmEnabled && !isMuted ? '#fffaf0' : '#2a211d'
                  }
                />
              </button>

              <button
                type="button"
                className={`btn-storybook settings-audio-chip ${
                  settings.voiceEnabled && !isMuted
                    ? 'btn-sage'
                    : 'settings-chip-off'
                }`}
                aria-label="角色配音开关"
                aria-pressed={settings.voiceEnabled}
                onClick={() => {
                  const nextVoice = !settings.voiceEnabled;
                  onChangeSettings({
                    ...settings,
                    voiceEnabled: nextVoice,
                  });
                  sfx.sync(
                    settings.volumeLevel,
                    settings.muted,
                    settings.bgmEnabled,
                    nextVoice,
                  );
                  if (nextVoice && !isMuted) {
                    sfx.playSceneVoice('greeting');
                  } else {
                    sfx.playClick();
                  }
                }}
              >
                {(!settings.voiceEnabled || isMuted) && (
                  <OntoGlyph
                    id="negation"
                    size={18}
                    color={
                      settings.voiceEnabled && !isMuted ? '#fffaf0' : '#2a211d'
                    }
                  />
                )}
                <OntoGlyph
                  id="voice"
                  size={21}
                  color={
                    settings.voiceEnabled && !isMuted ? '#fffaf0' : '#2a211d'
                  }
                />
              </button>
            </div>
          </div>

          {canToggleTouchControls && (
            <div className="tablet-card settings-toggle-row">
              <span className="settings-badge" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2a211d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" />
                </svg>
              </span>
              <button
                type="button"
                className={`btn-storybook settings-audio-chip settings-touch-chip ${
                  settings.showControls ? 'btn-sage' : 'settings-chip-off'
                }`}
                aria-label="触控方向键开关"
                aria-pressed={settings.showControls}
                onClick={() => {
                  sfx.playClick();
                  onChangeSettings({
                    ...settings,
                    showControls: !settings.showControls,
                  });
                }}
              >
                {!settings.showControls && (
                  <OntoGlyph id="negation" size={18} color="#2a211d" />
                )}
                <UIGlyph
                  id="hand"
                  size={20}
                  color={settings.showControls ? '#fffaf0' : '#2a211d'}
                />
              </button>
            </div>
          )}

          {inGame && onReturnHome && (
            <button
              type="button"
              className="btn-storybook settings-home-btn"
              aria-label="返回主菜单"
              onClick={() => {
                sfx.playClick();
                onReturnHome();
              }}
            >
              <UIGlyph id="home" size={22} />
              <OntoGlyph id="game" size={24} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface StartMenuProps {
  hasSave: boolean;
  onNewGame: () => void;
  onContinueGame: () => void;
  onOpenSettings: () => void;
  onOpenCards: () => void;
  onOpenGlossary: () => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  hasSave,
  onNewGame,
  onContinueGame,
  onOpenSettings,
  onOpenCards,
  onOpenGlossary,
}) => {
  const base = import.meta.env.BASE_URL;

  return (
    <div className="start-screen">
      {/* 漂浮的世界棋盘本体论圣字暗纹 */}
      <div className="start-watermark" aria-hidden="true">
        <OntoGlyph id="game" size={460} color="#f6efdd" strokeWidth={1.1} />
      </div>

      <div className="parchment-panel start-panel">
        {/* 顶部三联松浦圣绘本圆窗徽章 */}
        <div className="start-medallions" aria-hidden="true">
          <img
            src={`${base}art/creature_2.jpg`}
            alt=""
            className="start-medallion start-medallion-sm"
          />
          <img
            src={`${base}art/creature_1.jpg`}
            alt=""
            className="start-medallion start-medallion-lg"
          />
          <img
            src={`${base}art/boss_1.jpg`}
            alt=""
            className="start-medallion start-medallion-sm"
          />
        </div>

        {/* 文明本体论主标题石碑：[否定][游戏] ◆ [否定][游戏] (NO GAME, NO LIFE) */}
        <div className="start-title-tablet" aria-label="No Game No Life">
          <div className="start-title-half">
            <OntoGlyph
              id="negation"
              size={50}
              color="#c4573b"
              strokeWidth={2.7}
            />
            <OntoGlyph id="game" size={54} color="#2a211d" strokeWidth={2.5} />
          </div>

          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            className="start-title-diamond"
            aria-hidden="true"
          >
            <polygon
              points="8,1 15,8 8,15 1,8"
              fill="#d9a441"
              stroke="#2a211d"
              strokeWidth="1.6"
            />
          </svg>

          <div className="start-title-half">
            <OntoGlyph
              id="negation"
              size={50}
              color="#c4573b"
              strokeWidth={2.7}
            />
            <OntoGlyph id="life" size={54} color="#2a211d" strokeWidth={2.5} />
          </div>
        </div>

        {/* 极简主菜单：仅「新游戏」与「继续游戏（读取自动存档）」 */}
        <div className="start-actions">
          <div className="start-primary-row">
            {/* [续局][游戏] 继续自动存档 */}
            {hasSave && (
              <button
                type="button"
                className="btn-storybook btn-sage start-main-btn"
                aria-label="继续游戏"
                onClick={() => {
                  sfx.playEvent();
                  onContinueGame();
                }}
              >
                <OntoGlyph id="resume" size={28} color="#fffaf0" />
                <OntoGlyph id="game" size={28} color="#fffaf0" />
              </button>
            )}

            {/* [启局][游戏] 新的游戏 */}
            <button
              type="button"
              className="btn-storybook btn-terracotta start-main-btn"
              aria-label="新的游戏"
              onClick={() => {
                sfx.playPlace();
                onNewGame();
              }}
            >
              <OntoGlyph id="enter" size={28} color="#fffaf0" />
              <OntoGlyph id="game" size={28} color="#fffaf0" />
            </button>
          </div>

          {/* 副功能排：[校准] 设置 · [手牌] 卡面画廊 · [典籍] 词表 */}
          <div className="start-secondary-row">
            <button
              type="button"
              className="btn-storybook start-sub-btn"
              aria-label="设置"
              onClick={() => {
                sfx.playClick();
                onOpenSettings();
              }}
            >
              <OntoGlyph id="tune" size={24} />
            </button>

            <button
              type="button"
              className="btn-storybook start-sub-btn"
              aria-label="卡面展示"
              onClick={() => {
                sfx.playClick();
                onOpenCards();
              }}
            >
              <UIGlyph id="hand" size={23} />
            </button>

            <button
              type="button"
              className="btn-storybook start-sub-btn"
              aria-label="开发词表"
              onClick={() => {
                sfx.playClick();
                onOpenGlossary();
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

import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../pet/sfx';
import type { GlyphTokenSpec, SymbolTone } from '../pet/sentences';
import { icon } from '../pet/symbols';
import { ElementGlyph, OntoGlyph, UIGlyph } from './Glyphs';
import { TernaryDial } from './TernaryDial';

const HOVER_REVEAL_MS = 480;

const EqGlyph: React.FC = () => (
  <svg width="32" height="18" viewBox="0 0 36 20" aria-hidden="true">
    <line x1="2" y1="6" x2="12" y2="6" stroke="#2a211d" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="24" y1="6" x2="34" y2="6" stroke="#2a211d" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="2" y1="14" x2="12" y2="14" stroke="#2a211d" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="24" y1="14" x2="34" y2="14" stroke="#2a211d" strokeWidth="2.4" strokeLinecap="round" />
    <polygon points="18,3 24,10 18,17 12,10" fill="#f9f3e3" stroke="#2a211d" strokeWidth="2.2" />
  </svg>
);

const AstrolabeOp: React.FC<{ kind: 'Add' | 'Subtract' | 'Multiply' | 'Divide' }> = ({ kind }) => {
  if (kind === 'Add') {
    return (
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
        <line x1="4" y1="15" x2="26" y2="15" stroke="#2a211d" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="15" y1="4" x2="15" y2="26" stroke="#2a211d" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="15" cy="15" r="4" fill="#d9a441" stroke="#2a211d" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === 'Subtract') {
    return (
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
        <line x1="4" y1="15" x2="11" y2="15" stroke="#c4573b" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="19" y1="15" x2="26" y2="15" stroke="#c4573b" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="15" cy="15" r="3.6" fill="#f9f3e3" stroke="#c4573b" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === 'Multiply') {
    return (
      <svg width="30" height="26" viewBox="0 0 32 26" aria-hidden="true">
        <line x1="6" y1="4" x2="26" y2="22" stroke="#2a211d" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="26" y1="4" x2="6" y2="22" stroke="#2a211d" strokeWidth="2.2" strokeLinecap="round" />
        <polygon
          points="16,7 22,13 16,19 10,13"
          fill="#e6be4c"
          fillOpacity="0.75"
          stroke="#2a211d"
          strokeWidth="2"
        />
      </svg>
    );
  }
  return (
    <svg width="32" height="26" viewBox="0 0 34 26" aria-hidden="true">
      <line x1="4" y1="13" x2="30" y2="13" stroke="#2a211d" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="17" cy="5.5" r="3" fill="#f9f3e3" stroke="#4b80a6" strokeWidth="2" />
      <circle cx="17" cy="20.5" r="3" fill="#4b80a6" stroke="#2a211d" strokeWidth="1.8" />
    </svg>
  );
};

const SymbolBadge: React.FC<{ name: string; tone?: SymbolTone }> = ({ name, tone = 'ink' }) => {
  const palette = {
    gold: { bg: '#fbf0cd', fg: '#b57a12', border: '#8c6318' },
    jade: { bg: '#d7f2e7', fg: '#1f7a5c', border: '#1d5e48' },
    crimson: { bg: '#f8e2da', fg: '#b83b24', border: '#8f2e1c' },
    ink: { bg: '#eadcc0', fg: '#2a211d', border: '#57432d' },
  }[tone];
  return (
    <span
      className="dlg-symbol-badge"
      style={{
        background: palette.bg,
        color: palette.fg,
        borderColor: palette.border,
      }}
      dangerouslySetInnerHTML={{ __html: icon(name) }}
    />
  );
};

export const GlyphVisual: React.FC<{ token: GlyphTokenSpec; scale?: number }> = ({
  token,
  scale = 1,
}) => {
  if (token.kind === 'onto') {
    return (
      <OntoGlyph
        id={token.id}
        size={Math.round((token.size ?? 36) * scale)}
        color={token.color ?? '#2a211d'}
      />
    );
  }
  if (token.kind === 'symbol') {
    return (
      <span style={scale !== 1 ? { transform: `scale(${scale})`, display: 'inline-flex' } : undefined}>
        <SymbolBadge name={token.name} tone={token.tone} />
      </span>
    );
  }
  if (token.kind === 'ui') {
    return (
      <UIGlyph
        id={token.id}
        size={Math.round((token.size ?? 26) * scale)}
        color={token.color ?? '#2a211d'}
      />
    );
  }
  if (token.kind === 'dial') {
    return (
      <TernaryDial
        value={token.value}
        size={Math.round((token.size ?? 34) * scale)}
        bgFill={token.bgFill}
        fill={token.fill}
      />
    );
  }
  if (token.kind === 'element') {
    return (
      <ElementGlyph
        element={token.element}
        size={Math.round((token.size ?? 32) * scale)}
      />
    );
  }
  if (token.op === 'Eq') {
    return <EqGlyph />;
  }
  return <AstrolabeOp kind={token.op} />;
};

interface GlyphNoteEditorProps {
  token: GlyphTokenSpec;
  initialValue: string;
  onSave: (glyphId: string, value: string) => void;
  onClose: () => void;
}

export const GlyphNoteEditor: React.FC<GlyphNoteEditorProps> = ({
  token,
  initialValue,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const commit = () => {
    sfx.playPlace();
    onSave(token.glyphId, draft.trim());
    onClose();
  };

  return (
    <div
      className="glyph-editor-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="编辑字符释义"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div
        className="parchment-panel glyph-editor-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="glyph-editor-preview">
          <GlyphVisual token={token} scale={1.18} />
        </div>
        <form
          className="glyph-editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            className="glyph-editor-input"
            value={draft}
            maxLength={24}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <div className="glyph-editor-actions">
            <button
              type="submit"
              className="btn-storybook btn-sage glyph-editor-btn"
              aria-label="保存释义"
            >
              <UIGlyph id="check" size={18} color="#fffaf0" />
            </button>
            {initialValue && (
              <button
                type="button"
                className="btn-storybook btn-terracotta glyph-editor-btn"
                aria-label="清除释义"
                onClick={() => {
                  sfx.playErase();
                  onSave(token.glyphId, '');
                  onClose();
                }}
              >
                <OntoGlyph id="negation" size={18} color="#fffaf0" />
              </button>
            )}
            <button
              type="button"
              className="btn-storybook glyph-editor-btn"
              aria-label="取消"
              onClick={() => {
                sfx.playClick();
                onClose();
              }}
            >
              <UIGlyph id="cancel" size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CursorProgressRingProps {
  x: number;
  y: number;
  progress: number;
}

const CursorProgressRing: React.FC<CursorProgressRingProps> = ({ x, y, progress }) => {
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  return (
    <div
      className="glyph-cursor-progress"
      style={{ left: `${x + 15}px`, top: `${y + 15}px` }}
      aria-hidden="true"
    >
      <svg width="28" height="28" viewBox="0 0 28 28">
        <circle
          cx="14"
          cy="14"
          r={radius}
          fill="rgba(35, 51, 44, 0.86)"
          stroke="rgba(253, 243, 215, 0.28)"
          strokeWidth="3"
        />
        <circle
          cx="14"
          cy="14"
          r={radius}
          fill="none"
          stroke="#e6be4c"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 14 14)"
        />
      </svg>
    </div>
  );
};

interface InteractiveGlyphProps {
  token: GlyphTokenSpec;
  note?: string;
  /** 仅图鉴页面为 true，允许左键编辑并即时悬停；普通页面为 false，只读且悬停读条后显示注释 */
  editable?: boolean;
  onEditRequest?: (token: GlyphTokenSpec) => void;
}

export const InteractiveGlyph: React.FC<InteractiveGlyphProps> = ({
  token,
  note,
  editable = true,
  onEditRequest,
}) => {
  const trimmed = note?.trim() ?? '';
  const hasNote = trimmed.length > 0;

  const [hoverProgress, setHoverProgress] = useState(0);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const rafRef = useRef<number | null>(null);
  const tokenRef = useRef<HTMLSpanElement | null>(null);

  const stopHoverTimer = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoverProgress(0);
    setHoverPos(null);
    setRevealed(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (editable || !revealed) return;
    const onOutsidePointer = (e: PointerEvent) => {
      if (tokenRef.current && e.target instanceof Node && !tokenRef.current.contains(e.target)) {
        setRevealed(false);
      }
    };
    document.addEventListener('pointerdown', onOutsidePointer, true);
    return () => document.removeEventListener('pointerdown', onOutsidePointer, true);
  }, [editable, revealed]);

  if (editable) {
    return (
      <button
        type="button"
        className={`glyph-token-btn ${hasNote ? 'glyph-token-noted' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          sfx.playClick();
          onEditRequest?.(token);
        }}
        aria-label={hasNote ? `释义：${trimmed}（点击修改）` : '点击为该字符写下释义'}
      >
        <span className="glyph-token-visual">
          <GlyphVisual token={token} />
        </span>
        <span className={`glyph-token-dot ${hasNote ? 'glyph-token-dot-on' : ''}`} aria-hidden="true" />
        <span
          className={`glyph-tooltip ${hasNote ? 'glyph-tooltip-filled' : 'glyph-tooltip-empty'}`}
          role="tooltip"
        >
          {hasNote ? trimmed : '···'}
        </span>
      </button>
    );
  }

  // 普通页面：桌面端鼠标悬停读条展示注释；移动端/触控直接轻点切换展示注释
  const startHoverTimer = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoverPos({ x: e.clientX, y: e.clientY });
    setRevealed(false);
    setHoverProgress(0.01);

    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / HOVER_REVEAL_MS);
      setHoverProgress(p);
      if (p >= 1) {
        rafRef.current = null;
        setRevealed(true);
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (hoverPos && !revealed) {
      setHoverPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return;
    stopHoverTimer();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoverProgress(0);
    setHoverPos(null);
    sfx.playClick();
    setRevealed((prev) => !prev);
  };

  return (
    <span
      ref={tokenRef}
      role="button"
      tabIndex={0}
      className={`glyph-token-readonly ${hasNote ? 'glyph-token-noted' : ''} ${
        revealed ? 'glyph-token-revealed' : ''
      }`}
      onPointerEnter={startHoverTimer}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          setRevealed((prev) => !prev);
        }
      }}
      aria-label={hasNote ? `注释：${trimmed}` : '未记录释义'}
    >
      <span className="glyph-token-visual">
        <GlyphVisual token={token} />
      </span>
      <span className={`glyph-token-dot ${hasNote ? 'glyph-token-dot-on' : ''}`} aria-hidden="true" />
      <span
        className={`glyph-tooltip ${hasNote ? 'glyph-tooltip-filled' : 'glyph-tooltip-empty'}`}
        role="tooltip"
      >
        {hasNote ? trimmed : '···'}
      </span>
      {hoverPos && !revealed && hoverProgress > 0 && (
        <CursorProgressRing x={hoverPos.x} y={hoverPos.y} progress={hoverProgress} />
      )}
    </span>
  );
};

interface GlyphSentenceRowProps {
  tokens: GlyphTokenSpec[];
  glyphNotes: Record<string, string>;
  editable?: boolean;
  onUpdateGlyphNote?: (glyphId: string, note: string) => void;
}

export const GlyphSentenceRow: React.FC<GlyphSentenceRowProps> = ({
  tokens,
  glyphNotes,
  editable = false,
  onUpdateGlyphNote,
}) => {
  const [editing, setEditing] = useState<GlyphTokenSpec | null>(null);

  return (
    <>
      <div className="dlg-scene-row glyph-sentence-row">
        {tokens.map((tok, idx) => (
          <InteractiveGlyph
            key={`${tok.glyphId}-${idx}`}
            token={tok}
            note={glyphNotes[tok.glyphId]}
            editable={editable}
            onEditRequest={editable ? setEditing : undefined}
          />
        ))}
      </div>
      {editable && editing && onUpdateGlyphNote && (
        <GlyphNoteEditor
          token={editing}
          initialValue={glyphNotes[editing.glyphId] ?? ''}
          onSave={onUpdateGlyphNote}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
};

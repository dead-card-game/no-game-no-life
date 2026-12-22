import React, { useEffect, useMemo, useState } from 'react';
import {
  ANSWER_CODEX_PAGES,
  CELL_SIGN_IDS,
  SENTENCE_DEFS,
  STUDY_SIGN_IDS,
} from '../pet/sentences';
import type { GlyphTokenSpec, SentenceCategory, SentenceDef } from '../pet/sentences';
import { sfx } from '../pet/sfx';
import { icon } from '../pet/symbols';
import { GlyphNoteEditor, GlyphVisual, InteractiveGlyph } from './GlyphSentence';
import { OntoGlyph, UIGlyph } from './Glyphs';
import { TernaryDial } from './TernaryDial';

interface CodexModalProps {
  seenSentences: string[];
  glyphNotes: Record<string, string>;
  onUpdateGlyphNote: (glyphId: string, note: string) => void;
  onClose: () => void;
}

type FilterMode = 'all' | 'study' | 'cell' | 'other';
type ViewTab = 'sentences' | 'glyphs' | 'answers';

const CategoryBadge: React.FC<{ category: SentenceCategory }> = ({ category }) => {
  if (category === 'study') {
    return <OntoGlyph id="study" size={20} color="#8c6318" />;
  }
  if (category === 'cell') {
    return <OntoGlyph id="cell" size={20} color="#8f2e1c" />;
  }
  if (category === 'math') {
    return <TernaryDial value={3} size={19} bgFill="#FBF0CD" fill="#D99B26" />;
  }
  if (category === 'door') {
    return <OntoGlyph id="enter" size={20} color="#1f7a5c" />;
  }
  return <UIGlyph id="eye" size={19} color="#594b42" />;
};

export const CodexModal: React.FC<CodexModalProps> = ({
  seenSentences,
  glyphNotes,
  onUpdateGlyphNote,
  onClose,
}) => {
  const [tab, setTab] = useState<ViewTab>('sentences');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [answerPage, setAnswerPage] = useState<number>(0);
  const [editing, setEditing] = useState<GlyphTokenSpec | null>(null);

  const totalPages = ANSWER_CODEX_PAGES.length;
  const currentAnswerPage = ANSWER_CODEX_PAGES[answerPage] ?? ANSWER_CODEX_PAGES[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (tab === 'answers') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          setAnswerPage((p) => {
            if (p <= 0) return p;
            sfx.playClick();
            return p - 1;
          });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          setAnswerPage((p) => {
            if (p >= totalPages - 1) return p;
            sfx.playClick();
            return p + 1;
          });
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, editing, tab, totalPages]);

  const seenSet = useMemo(() => new Set(seenSentences), [seenSentences]);

  const discoveredSentences = useMemo(() => {
    const list: SentenceDef[] = [];
    for (const id of seenSentences) {
      const def = SENTENCE_DEFS[id];
      if (def) list.push(def);
    }
    return list;
  }, [seenSentences]);

  const filteredSentences = useMemo(() => {
    if (filter === 'all') return discoveredSentences;
    if (filter === 'study') return discoveredSentences.filter((s) => s.category === 'study');
    if (filter === 'cell') return discoveredSentences.filter((s) => s.category === 'cell');
    return discoveredSentences.filter((s) => s.category !== 'study' && s.category !== 'cell');
  }, [discoveredSentences, filter]);

  const uniqueGlyphs = useMemo(() => {
    const map = new Map<string, GlyphTokenSpec>();
    for (const sentence of discoveredSentences) {
      for (const tok of sentence.tokens) {
        if (!map.has(tok.glyphId)) {
          map.set(tok.glyphId, tok);
        }
      }
    }
    return Array.from(map.values());
  }, [discoveredSentences]);

  const studyDiscovered = STUDY_SIGN_IDS.filter((id) => seenSet.has(id)).length;
  const cellDiscovered = CELL_SIGN_IDS.filter((id) => seenSet.has(id)).length;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="句子与字符图鉴"
      onClick={() => {
        sfx.playClick();
        onClose();
      }}
    >
      <div
        className="parchment-panel codex-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏：三视图切换（已见句子 · 字符笔记 · 答案图鉴翻页） + 关闭 */}
        <div className="codex-header">
          <div className="tablet-tabs">
            <button
              type="button"
              className={`btn-storybook tablet-tab ${tab === 'sentences' ? 'tablet-tab-active' : ''}`}
              aria-label="已见句子"
              onClick={() => {
                sfx.playClick();
                setTab('sentences');
              }}
            >
              <UIGlyph id="codex" size={19} />
              <span className="codex-tab-label">已见句子</span>
              <TernaryDial
                value={discoveredSentences.length}
                size={20}
                bgFill="#FBF0CD"
                fill="#D99B26"
              />
            </button>

            <button
              type="button"
              className={`btn-storybook tablet-tab ${tab === 'glyphs' ? 'tablet-tab-active' : ''}`}
              aria-label="字符笔记"
              onClick={() => {
                sfx.playClick();
                setTab('glyphs');
              }}
            >
              <UIGlyph id="eye" size={19} />
              <span className="codex-tab-label">字符笔记</span>
              <TernaryDial
                value={uniqueGlyphs.length}
                size={20}
                bgFill="#DCECD6"
                fill="#588F52"
              />
            </button>

            <button
              type="button"
              className={`btn-storybook tablet-tab ${tab === 'answers' ? 'tablet-tab-active' : ''}`}
              aria-label="全字答案图鉴"
              onClick={() => {
                sfx.playClick();
                setTab('answers');
              }}
            >
              <OntoGlyph id="study" size={20} />
              <span className="codex-tab-label">全字答案</span>
            </button>
          </div>

          <button
            type="button"
            className="btn-storybook tablet-close"
            aria-label="关闭图鉴"
            onClick={() => {
              sfx.playClick();
              onClose();
            }}
          >
            <UIGlyph id="cancel" size={18} />
          </button>
        </div>

        {/* 地图区域规划总览：仅在句子/笔记页显示 */}
        {tab !== 'answers' && (
          <div className="codex-region-bar">
            <button
              type="button"
              className={`codex-wing-card ${filter === 'study' ? 'codex-wing-active' : ''}`}
              aria-label={`学习室区域（已发现 ${studyDiscovered}/4）`}
              onClick={() => {
                sfx.playClick();
                setTab('sentences');
                setFilter((prev) => (prev === 'study' ? 'all' : 'study'));
              }}
            >
              <span className="codex-wing-glyph">
                <OntoGlyph id="study" size={28} color="#2a211d" />
              </span>
              <div className="codex-wing-rooms">
                {STUDY_SIGN_IDS.map((id, idx) => {
                  const found = seenSet.has(id);
                  return (
                    <span
                      key={id}
                      className={`codex-room-pip ${found ? 'codex-room-pip-study' : ''}`}
                    >
                      <TernaryDial
                        value={idx + 1}
                        size={22}
                        bgFill={found ? '#FBF0CD' : 'transparent'}
                        fill={found ? '#D99B26' : '#8e8477'}
                      />
                    </span>
                  );
                })}
              </div>
            </button>

            <button
              type="button"
              className={`codex-wing-card ${filter === 'cell' ? 'codex-wing-active' : ''}`}
              aria-label={`牢房区域（已发现 ${cellDiscovered}/4）`}
              onClick={() => {
                sfx.playClick();
                setTab('sentences');
                setFilter((prev) => (prev === 'cell' ? 'all' : 'cell'));
              }}
            >
              <span className="codex-wing-glyph">
                <OntoGlyph id="cell" size={28} color="#2a211d" />
              </span>
              <div className="codex-wing-rooms">
                {CELL_SIGN_IDS.map((id, idx) => {
                  const found = seenSet.has(id);
                  return (
                    <span
                      key={id}
                      className={`codex-room-pip ${found ? 'codex-room-pip-cell' : ''}`}
                    >
                      <TernaryDial
                        value={idx + 1}
                        size={22}
                        bgFill={found ? '#F8E2DA' : 'transparent'}
                        fill={found ? '#C4573B' : '#8e8477'}
                      />
                    </span>
                  );
                })}
              </div>
            </button>

            {filter !== 'all' && (
              <button
                type="button"
                className="btn-storybook codex-reset-filter"
                aria-label="显示全部句子"
                onClick={() => {
                  sfx.playClick();
                  setFilter('all');
                }}
              >
                <UIGlyph id="refresh" size={18} />
              </button>
            )}
          </div>
        )}

        {/* 主内容区 */}
        {tab === 'answers' ? (
          <div className="codex-book-wrap">
            {/* 当前页眉 */}
            <div className="codex-book-head">
              <div className="codex-book-titles">
                <h3 className="codex-book-title">{currentAnswerPage.title}</h3>
                <p className="codex-book-subtitle">{currentAnswerPage.subtitle}</p>
              </div>
              <div className="codex-book-page-tag">
                第 {answerPage + 1} / {totalPages} 页
              </div>
            </div>

            {/* 当前页字符与官方答案列表（或完整句子释义列表） */}
            <div className="codex-book-body">
              {currentAnswerPage.sentences ? (
                <div className="codex-sentence-list">
                  {currentAnswerPage.sentences.map((sentence) => (
                    <div key={sentence.id} className="codex-sentence-card">
                      <div className="codex-sentence-cat">
                        <CategoryBadge category={sentence.category} />
                      </div>
                      <div className="codex-sentence-main">
                        <div className="codex-sentence-tokens">
                          {sentence.tokens.map((tok, idx) => (
                            <InteractiveGlyph
                              key={`ans-${sentence.id}-${tok.glyphId}-${idx}`}
                              token={tok}
                              note={glyphNotes[tok.glyphId]}
                              onEditRequest={setEditing}
                            />
                          ))}
                        </div>
                        <div className="codex-sentence-meaning">
                          <span className="codex-sentence-meaning-text">
                            {sentence.meaning}
                          </span>
                          {sentence.literal && (
                            <span className="codex-sentence-literal">
                              {sentence.literal}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="codex-answer-grid">
                  {currentAnswerPage.entries.map((entry) => {
                    const userNote = glyphNotes[entry.token.glyphId]?.trim() ?? '';
                    return (
                      <div key={entry.token.glyphId} className="codex-answer-card">
                        <button
                          type="button"
                          className="codex-answer-glyph-box"
                          aria-label={`编辑「${entry.answer}」的个人笔记`}
                          onClick={() => {
                            sfx.playClick();
                            setEditing(entry.token);
                          }}
                        >
                          <GlyphVisual token={entry.token} scale={1} />
                        </button>
                        <div className="codex-answer-info">
                          <div className="codex-answer-title-row">
                            <span className="codex-answer-name">{entry.answer}</span>
                            {userNote && (
                              <span className="codex-answer-user-tag" title="你的笔记">
                                {userNote}
                              </span>
                            )}
                          </div>
                          <p className="codex-answer-hint">{entry.hint}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 底部翻页栏（支持点击与左右方向键一页页翻） */}
            <div className="codex-book-pager">
              <button
                type="button"
                className="btn-storybook codex-page-arrow"
                disabled={answerPage === 0}
                aria-label="上一页"
                onClick={() => {
                  sfx.playClick();
                  setAnswerPage((p) => Math.max(0, p - 1));
                }}
              >
                <span
                  className="codex-page-arrow-svg"
                  dangerouslySetInnerHTML={{ __html: icon('back') }}
                />
                <span>上一页</span>
              </button>

              <div className="codex-page-dots" role="tablist" aria-label="图鉴页码">
                {ANSWER_CODEX_PAGES.map((pg, idx) => (
                  <button
                    key={pg.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === answerPage}
                    title={`${idx + 1}. ${pg.title}`}
                    className={`codex-page-pill ${idx === answerPage ? 'codex-page-pill-active' : ''}`}
                    onClick={() => {
                      sfx.playClick();
                      setAnswerPage(idx);
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn-storybook codex-page-arrow"
                disabled={answerPage >= totalPages - 1}
                aria-label="下一页"
                onClick={() => {
                  sfx.playClick();
                  setAnswerPage((p) => Math.min(totalPages - 1, p + 1));
                }}
              >
                <span>下一页</span>
                <span
                  className="codex-page-arrow-svg"
                  dangerouslySetInnerHTML={{ __html: icon('next') }}
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="codex-scroll">
            {tab === 'sentences' ? (
              filteredSentences.length === 0 ? (
                <div className="codex-empty">
                  <UIGlyph id="eye" size={34} color="#8c7b6b" />
                  <UIGlyph id="arrow_r" size={22} color="#8c7b6b" />
                  <UIGlyph id="codex" size={34} color="#8c7b6b" />
                </div>
              ) : (
                <div className="codex-sentence-list">
                  {filteredSentences.map((sentence) => (
                    <div key={sentence.id} className="codex-sentence-card">
                      <div className="codex-sentence-cat">
                        <CategoryBadge category={sentence.category} />
                      </div>
                      <div className="codex-sentence-main">
                        <div className="codex-sentence-tokens">
                          {sentence.tokens.map((tok, idx) => (
                            <InteractiveGlyph
                              key={`${sentence.id}-${tok.glyphId}-${idx}`}
                              token={tok}
                              note={glyphNotes[tok.glyphId]}
                              onEditRequest={setEditing}
                            />
                          ))}
                        </div>
                        <div className="codex-sentence-meaning">
                          <span className="codex-sentence-meaning-text">
                            {sentence.meaning}
                          </span>
                          {sentence.literal && (
                            <span className="codex-sentence-literal">
                              {sentence.literal}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : uniqueGlyphs.length === 0 ? (
              <div className="codex-empty">
                <UIGlyph id="eye" size={34} color="#8c7b6b" />
                <UIGlyph id="arrow_r" size={22} color="#8c7b6b" />
                <UIGlyph id="codex" size={34} color="#8c7b6b" />
              </div>
            ) : (
              <div className="codex-glyph-grid">
                {uniqueGlyphs.map((tok) => {
                  const note = glyphNotes[tok.glyphId]?.trim() ?? '';
                  return (
                    <button
                      key={tok.glyphId}
                      type="button"
                      className={`codex-glyph-tile ${note ? 'codex-glyph-tile-noted' : ''}`}
                      onClick={() => {
                        sfx.playClick();
                        setEditing(tok);
                      }}
                      aria-label={note ? `字符释义：${note}` : '点击写下字符释义'}
                    >
                      <div className="codex-glyph-tile-icon">
                        <GlyphVisual token={tok} scale={0.95} />
                      </div>
                      <div
                        className={`codex-glyph-tile-note ${note ? '' : 'codex-glyph-tile-empty'}`}
                      >
                        {note || '···'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {editing && (
        <GlyphNoteEditor
          token={editing}
          initialValue={glyphNotes[editing.glyphId] ?? ''}
          onSave={onUpdateGlyphNote}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};

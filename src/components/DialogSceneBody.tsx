import React from 'react';
import { createShowcaseCard } from '../game/cards';
import { getSentenceDef } from '../pet/sentences';
import { CardView } from './CardView';
import { GlyphSentenceRow } from './GlyphSentence';
import { OntoGlyph, UIGlyph } from './Glyphs';

interface DialogSceneBodyProps {
  scene: string | null;
  glyphNotes: Record<string, string>;
}

const CARD_MAP: Record<string, string> = {
  Beacon: 'p_bio1',
  Cache: 'p_evt4',
  Origin: 'p_bio2',
  Witness: 'p_bio9',
  Archive: 'e1_boss',
  Escape: 'p_evt5',
};

export const DialogSceneBody: React.FC<DialogSceneBodyProps> = ({
  scene,
  glyphNotes,
}) => {
  if (!scene) return null;

  const sentence = getSentenceDef(scene);
  if (sentence) {
    return (
      <div className="dlg-scene-col">
        <GlyphSentenceRow
          tokens={sentence.tokens}
          glyphNotes={glyphNotes}
          editable={false}
        />
      </div>
    );
  }

  if (scene in CARD_MAP) {
    const cardId = CARD_MAP[scene];
    const owner = cardId.startsWith('e') ? 'enemy' : 'player';
    const card = createShowcaseCard(cardId, owner);
    const isPickup = scene === 'Beacon' || scene === 'Cache';
    return (
      <div className="dlg-scene-card">
        <CardView card={card} size="hand" />
        {isPickup && (
          <div className="dlg-card-sigils">
            <UIGlyph id="check" size={28} color="#52784e" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="dlg-scene-row">
      <OntoGlyph id="game" size={40} color="#2a211d" />
    </div>
  );
};

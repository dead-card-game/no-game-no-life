import type { Level } from './map';
import { Story } from './map';
import type { Direction } from './movement';

export interface PetSaveData {
  z: number;
  x: number;
  y: number;
  face: Direction;
  seen: string[];
  seenSentences: string[];
  /** Serialized opened barrier points: `${levelIdx}:${name}:${x}:${y}` */
  opened: string[];
  pass: boolean;
  key: boolean;
  greenKey: boolean;
  cache: boolean;
  beacon: boolean;
  underGrate?: boolean;
  updatedAt: number;
}

export interface PetSettings {
  volumeLevel: number;
  muted: boolean;
  bgmEnabled: boolean;
  voiceEnabled: boolean;
  defaultWide: boolean;
  showControls: boolean;
}

const AUTOSAVE_KEY = 'ngnl_pet_autosave_v1';
const LEGACY_SLOTS_KEY = 'ngnl_pet_saves_v1';
const SETTINGS_KEY = 'ngnl_pet_settings_v1';
const GLYPH_NOTES_KEY = 'ngnl_pet_glyph_notes_v1';

export function loadGlyphNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(GLYPH_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveGlyphNotes(notes: Record<string, string>): void {
  try {
    localStorage.setItem(GLYPH_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

export const DEFAULT_SETTINGS: PetSettings = {
  volumeLevel: 6,
  muted: false,
  bgmEnabled: true,
  voiceEnabled: true,
  defaultWide: false,
  showControls: true,
};

export function loadSettings(): PetSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PetSettings>;
    return {
      volumeLevel:
        typeof parsed.volumeLevel === 'number'
          ? Math.max(0, Math.min(9, Math.round(parsed.volumeLevel)))
          : DEFAULT_SETTINGS.volumeLevel,
      muted:
        typeof parsed.muted === 'boolean'
          ? parsed.muted
          : DEFAULT_SETTINGS.muted,
      bgmEnabled:
        typeof parsed.bgmEnabled === 'boolean'
          ? parsed.bgmEnabled
          : DEFAULT_SETTINGS.bgmEnabled,
      voiceEnabled:
        typeof parsed.voiceEnabled === 'boolean'
          ? parsed.voiceEnabled
          : DEFAULT_SETTINGS.voiceEnabled,
      defaultWide:
        typeof parsed.defaultWide === 'boolean'
          ? parsed.defaultWide
          : DEFAULT_SETTINGS.defaultWide,
      showControls:
        typeof parsed.showControls === 'boolean'
          ? parsed.showControls
          : DEFAULT_SETTINGS.showControls,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next: PetSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeSave(item: Partial<PetSaveData> | null | undefined): PetSaveData | null {
  if (
    !item ||
    typeof item.z !== 'number' ||
    typeof item.x !== 'number' ||
    typeof item.y !== 'number'
  ) {
    return null;
  }
  return {
    z: item.z,
    x: item.x,
    y: item.y,
    face: (item.face ?? 0) as Direction,
    seen: Array.isArray(item.seen) ? item.seen : [],
    seenSentences: Array.isArray(item.seenSentences) ? item.seenSentences : [],
    opened: Array.isArray(item.opened) ? item.opened : [],
    pass: Boolean(item.pass),
    key: Boolean(item.key),
    greenKey: Boolean(item.greenKey),
    cache: Boolean(item.cache),
    beacon: Boolean(item.beacon),
    underGrate: Boolean(item.underGrate),
    updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
  };
}

export function loadAutoSave(): PetSaveData | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (raw) {
      const normalized = normalizeSave(JSON.parse(raw) as Partial<PetSaveData>);
      if (normalized) return normalized;
    }
    // 兼容迁移旧版档位中的最新进度
    const legacyRaw = localStorage.getItem(LEGACY_SLOTS_KEY);
    if (!legacyRaw) return null;
    const parsed = JSON.parse(legacyRaw) as Record<string, Partial<PetSaveData> | null>;
    let best: PetSaveData | null = null;
    for (const k of ['1', '2', '3']) {
      const candidate = normalizeSave(parsed[k]);
      if (candidate && (!best || candidate.updatedAt >= best.updatedAt)) {
        best = candidate;
      }
    }
    if (best) {
      writeAutoSave(best);
    }
    return best;
  } catch {
    return null;
  }
}

export function writeAutoSave(data: PetSaveData): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function createFreshSaveData(spawnX = 28, spawnY = 13): PetSaveData {
  return {
    z: 0,
    x: spawnX,
    y: spawnY,
    face: 0,
    seen: [],
    seenSentences: [],
    opened: [],
    pass: false,
    key: false,
    greenKey: false,
    cache: false,
    beacon: false,
    underGrate: false,
    updatedAt: Date.now(),
  };
}

export function serializeSession(
  levels: Level[],
  z: number,
  x: number,
  y: number,
  face: Direction,
  state: Story,
): PetSaveData {
  const openedKeys: string[] = [];
  levels.forEach((lvl, lvlIdx) => {
    for (const ev of lvl.events) {
      if (state.opened.has(ev)) {
        openedKeys.push(`${lvlIdx}:${ev.n}:${ev.x}:${ev.y}`);
      }
    }
  });
  return {
    z,
    x,
    y,
    face,
    seen: Array.from(state.seen),
    seenSentences: [...state.seenSentences],
    opened: openedKeys,
    pass: state.pass,
    key: state.key,
    greenKey: state.greenKey,
    cache: state.cache,
    beacon: state.beacon,
    underGrate: state.underGrate,
    updatedAt: Date.now(),
  };
}

export function hydrateStory(levels: Level[], data: PetSaveData): Story {
  const s = new Story();
  for (const name of data.seen) s.seen.add(name);
  s.seenSentences = Array.isArray(data.seenSentences)
    ? [...data.seenSentences]
    : [];
  const openedLookup = new Set(data.opened);
  levels.forEach((lvl, lvlIdx) => {
    for (const ev of lvl.events) {
      if (openedLookup.has(`${lvlIdx}:${ev.n}:${ev.x}:${ev.y}`)) {
        s.opened.add(ev);
      }
    }
  });
  s.pass = data.pass;
  s.key = data.key;
  s.greenKey = data.greenKey;
  s.cache = data.cache;
  s.beacon = data.beacon;
  s.underGrate = Boolean(data.underGrate);
  s.wardenPos = null;
  return s;
}

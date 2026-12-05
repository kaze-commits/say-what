import {
  BoardLength,
  BoardTile,
  Card,
  CardCategory,
  CEFRLevel,
  Deck,
  GameConfig,
  Team,
} from '../types/game';

export const TEAM_PALETTE = [
  { name: 'Team Vermilion', color: '#E64A33', pawn: '🦊' },
  { name: 'Team Cobalt', color: '#2563EB', pawn: '🐳' },
  { name: 'Team Emerald', color: '#0F8A5F', pawn: '🐸' },
  { name: 'Team Marigold', color: '#D97706', pawn: '🦁' },
];

export const CATEGORY_META: Record<
  CardCategory,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    cardBg: string;
    accent: string;
    headerBg: string;
    badgeBg: string;
    badgeText: string;
    subtitle: string;
  }
> = {
  vocabulary: {
    label: 'Vocabulary',
    shortLabel: 'Vocabulary',
    emoji: '📘',
    cardBg: '#EFF6FF',
    accent: '#2563EB',
    headerBg: '#1E3A8A',
    badgeBg: '#DBEAFE',
    badgeText: '#1D4ED8',
    subtitle: 'Define words, explain idioms & phrasal verbs, or use them in examples',
  },
  grammar: {
    label: 'Grammar',
    shortLabel: 'Grammar',
    emoji: '⚙️',
    cardBg: '#FFFBEB',
    accent: '#D97706',
    headerBg: '#78350F',
    badgeBg: '#FEF3C7',
    badgeText: '#B45309',
    subtitle: 'Passive voice, reported speech, spot the mistake, conditionals & more',
  },
  speaking: {
    label: 'Speaking',
    shortLabel: 'Speaking',
    emoji: '💬',
    cardBg: '#ECFDF5',
    accent: '#0F8A5F',
    headerBg: '#064E3B',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    subtitle: 'Real-life conversations, excuses, requests & everyday scenarios',
  },
};

export const CEFR_META: Record<CEFRLevel, { label: string; bg: string; text: string }> = {
  A2: { label: 'A2 Elementary', bg: '#DCFCE7', text: '#166534' },
  B1: { label: 'B1 Intermediate', bg: '#DBEAFE', text: '#1E40AF' },
  B2: { label: 'B2 Upper-Int', bg: '#FEF3C7', text: '#92400E' },
  C1: { label: 'C1 Advanced', bg: '#F3E8FF', text: '#6B21A8' },
};

export function createInitialTeams(count = 2): Team[] {
  return TEAM_PALETTE.slice(0, count).map((preset, idx) => ({
    id: `team-${idx + 1}`,
    name: preset.name,
    color: preset.color,
    pawn: preset.pawn,
    position: 0,
    passedCount: 0,
    totalStepsEarned: 0,
    misses: 0,
    turnsPlayed: 0,
  }));
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getFilteredCardPool(decks: Deck[], config: GameConfig): Card[] {
  const selectedDeckSet = new Set(config.selectedDeckIds);
  const selectedLevelSet = new Set(config.selectedLevels);

  const cards: Card[] = [];
  for (const deck of decks) {
    if (!selectedDeckSet.has(deck.id)) continue;
    for (const card of deck.cards) {
      if (card.target.trim() && selectedLevelSet.has(card.cefr)) {
        cards.push(card);
      }
    }
  }
  return cards;
}

/**
 * Generates a long, colorful storybook ribbon path from START (0) to FINISH (length - 1)
 * with periodic Lucky Tailwind Boost (+2) stars to keep the race exciting!
 */
export function generateBoard(length: BoardLength): BoardTile[] {
  const tiles: BoardTile[] = [];
  const boostInterval = length === 32 ? 9 : length === 42 ? 10 : 12;

  for (let i = 0; i < length; i++) {
    if (i === 0) {
      tiles.push({ index: 0, type: 'start', colorIndex: 0, label: 'START' });
      continue;
    }
    if (i === length - 1) {
      tiles.push({ index: i, type: 'finish', colorIndex: 0, label: 'FINISH' });
      continue;
    }

    const isBoost = i > 4 && i < length - 4 && i % boostInterval === 0;
    if (isBoost) {
      tiles.push({
        index: i,
        type: 'boost',
        colorIndex: i % 4,
        label: '+2',
        boostSteps: 2,
      });
    } else {
      tiles.push({
        index: i,
        type: 'normal',
        colorIndex: (i - 1) % 4,
        label: `${i}`,
      });
    }
  }

  return tiles;
}

export function getDefaultConfig(allDeckIds: string[]): GameConfig {
  return {
    selectedDeckIds: allDeckIds,
    selectedLevels: ['A2', 'B1', 'B2', 'C1'],
    boardLength: 42,
    turnSeconds: 45,
    untimed: false,
    soundEnabled: true,
  };
}

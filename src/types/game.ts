export type CEFRLevel = 'A2' | 'B1' | 'B2' | 'C1';

/**
 * The 3 core categories teams choose from on every turn:
 * - 'vocabulary': Define a word, explain a phrasal verb/idiom, or use it in an example
 * - 'grammar': Passive voice, reported speech, spot the mistake, conditionals, modals, etc.
 * - 'speaking': Real-life situations (cold food at restaurant, 45 min late to class, etc.)
 */
export type CardCategory = 'vocabulary' | 'grammar' | 'speaking';

export interface Card {
  id: string;
  category: CardCategory;
  /** Shown BEFORE clicking the card (e.g., "Passive Voice", "45 Min Late to Class", "Idiom in Context") */
  subjectPreview: string;
  /** Main title/target shown once opened (e.g., "Break the ice", "Spot the Mistake", "Cold Food at a Restaurant") */
  target: string;
  /** The actual prompt/question shown once opened */
  prompt: string;
  cefr: CEFRLevel;
  /** Teacher answer key / meaning / grammar fix */
  answer: string;
  /** Natural example sentence or sample dialogue */
  example: string;
  deckId: string;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  emoji: string;
  accent: string;
  isCustom?: boolean;
  cards: Card[];
}

export type BoardTileType = 'start' | 'normal' | 'boost' | 'bonus-star' | 'finish';

export interface BoardTile {
  index: number;
  type: BoardTileType;
  colorIndex: number;
  label: string;
  boostSteps?: number;
}

export type BoardLength = 32 | 42 | 52;

export interface Team {
  id: string;
  name: string;
  color: string;
  pawn: string;
  position: number;
  passedCount: number;
  totalStepsEarned: number;
  misses: number;
  turnsPlayed: number;
}

export interface GameConfig {
  selectedDeckIds: string[];
  selectedLevels: CEFRLevel[];
  boardLength: BoardLength;
  turnSeconds: number;
  untimed: boolean;
  soundEnabled: boolean;
}

export type TurnOutcome = 'passed' | 'missed' | 'timeout';

export interface PlayedTurn {
  turnNumber: number;
  roundNumber: number;
  teamId: string;
  teamName: string;
  teamColor: string;
  card: Card;
  rolledPoints: 1 | 2 | 3;
  outcome: TurnOutcome;
  fromTile: number;
  toTile: number;
  boostTriggered?: number;
}

export interface OfferedCard {
  card: Card;
  points: 1 | 2 | 3;
}

export type TurnOffer = Record<CardCategory, OfferedCard | null>;

export type BoardPhase =
  | 'choosing-card'
  | 'challenge-ready'
  | 'challenge-active'
  | 'challenge-paused'
  | 'turn-result'
  | 'moving';

export type AppScreen = 'lobby' | 'play' | 'recap' | 'deck-builder';

import { Card, CardCategory, CEFRLevel, Deck, PlayedTurn, Team } from '../types/game';

const CUSTOM_DECKS_KEY = 'say-what:custom-decks:v3';

export function loadCustomDecks(): Deck[] {
  try {
    const raw = localStorage.getItem(CUSTOM_DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveCustomDecks(decks: Deck[]): void {
  try {
    localStorage.setItem(CUSTOM_DECKS_KEY, JSON.stringify(decks));
  } catch {
    // ignore storage quota errors gracefully
  }
}

const VALID_LEVELS: CEFRLevel[] = ['A2', 'B1', 'B2', 'C1'];

function normalizeLevel(val?: string): CEFRLevel {
  const upper = (val || '').trim().toUpperCase() as CEFRLevel;
  return VALID_LEVELS.includes(upper) ? upper : 'B1';
}

function normalizeCategory(val?: string): CardCategory {
  const lower = (val || '').trim().toLowerCase();
  if (lower.startsWith('gram')) return 'grammar';
  if (lower.startsWith('speak') || lower.startsWith('sit') || lower.startsWith('role')) {
    return 'speaking';
  }
  return 'vocabulary';
}

/**
 * Quick-paste parser for custom lesson decks.
 * Supported per line:
 *   - Plain target word/phrase: "Stubborn" (auto-generates prompt!)
 *   - Pipe or Tab separated: "Subject Preview | Title/Target | Full Prompt | Answer/Meaning | Example | vocabulary/grammar/speaking | CEFR"
 */
export function parseQuickPaste(
  rawText: string,
  deckId: string,
  defaultLevel: CEFRLevel = 'B1',
  defaultCategory: CardCategory = 'vocabulary'
): Card[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  return lines.map((line, index) => {
    const delimiter = line.includes('|') ? '|' : line.includes('\t') ? '\t' : null;
    if (!delimiter) {
      const defaultSubject =
        defaultCategory === 'grammar'
          ? 'Grammar Challenge'
          : defaultCategory === 'speaking'
          ? 'Real-Life Situation'
          : 'Define & Use';
      const defaultPrompt =
        defaultCategory === 'grammar'
          ? line
          : defaultCategory === 'speaking'
          ? `What would you say in this situation: ${line}?`
          : `Define "${line}" in your own words or use it naturally in a sentence!`;

      return {
        id: `${deckId}-c-${Date.now()}-${index}`,
        category: defaultCategory,
        subjectPreview: defaultSubject,
        target: line,
        prompt: defaultPrompt,
        cefr: defaultLevel,
        answer: '',
        example: '',
        deckId,
      };
    }

    const parts = line.split(delimiter).map((p) => p.trim());
    const subjectPreview = parts[0] || 'Lesson Topic';
    const target = parts[1] || subjectPreview;
    const prompt = parts[2] || target;
    const answer = parts[3] || '';
    const example = parts[4] || '';
    const category = parts[5] ? normalizeCategory(parts[5]) : defaultCategory;
    const cefr = parts[6] ? normalizeLevel(parts[6]) : defaultLevel;

    return {
      id: `${deckId}-c-${Date.now()}-${index}`,
      category,
      subjectPreview,
      target,
      prompt,
      cefr,
      answer,
      example,
      deckId,
    };
  });
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function deckToCsv(deck: Deck): string {
  const header = 'Subject Preview,Target,Prompt,Answer,Example,Category,CEFR';
  const rows = deck.cards.map((c) =>
    [
      escapeCsvCell(c.subjectPreview),
      escapeCsvCell(c.target),
      escapeCsvCell(c.prompt),
      escapeCsvCell(c.answer),
      escapeCsvCell(c.example),
      escapeCsvCell(c.category),
      escapeCsvCell(c.cefr),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvToDeck(csvText: string, fileName: string): Deck {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const deckId = `custom-${Date.now()}`;
  const cleanName = fileName.replace(/\.(csv|txt)$/i, '').replace(/[-_]+/g, ' ') || 'Imported Deck';

  const startIdx =
    lines.length > 0 && lines[0].toLowerCase().startsWith('subject') ? 1 : 0;

  const cards: Card[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (!cols[0] && !cols[1]) continue;
    cards.push({
      id: `${deckId}-c-${i}`,
      subjectPreview: cols[0] || 'Lesson Topic',
      target: cols[1] || cols[0] || `Card ${i}`,
      prompt: cols[2] || cols[1] || cols[0] || '',
      answer: cols[3] || '',
      example: cols[4] || '',
      category: normalizeCategory(cols[5]),
      cefr: normalizeLevel(cols[6]),
      deckId,
    });
  }

  return {
    id: deckId,
    name: cleanName,
    description: `Imported CSV deck (${cards.length} cards)`,
    emoji: '📝',
    accent: '#0F8A5F',
    isCustom: true,
    cards,
  };
}

export function formatRecapForChat(teams: Team[], history: PlayedTurn[], boardLength: number): string {
  const sorted = [...teams].sort((a, b) => b.position - a.position || b.passedCount - a.passedCount);
  const lines: string[] = [];
  lines.push('🎲 SAY WHAT?! — Voyage to Fluency Recap');
  lines.push('────────────────────────────────');
  lines.push(
    '🏆 Standings: ' +
      sorted
        .map((t) => `${t.pawn} ${t.name}: Spot ${t.position}/${boardLength - 1}`)
        .join(' | ')
  );
  lines.push('');

  const passed = history.filter((h) => h.outcome === 'passed');
  const missed = history.filter((h) => h.outcome !== 'passed');

  if (passed.length > 0) {
    lines.push(`✅ Nailed (${passed.length}):`);
    passed.forEach((h) => {
      const answer = h.card.answer ? ` — ${h.card.answer}` : '';
      lines.push(`• [${h.card.subjectPreview}] ${h.card.target} (${h.card.cefr})${answer}`);
      if (h.card.example) lines.push(`  Ex: ${h.card.example}`);
    });
    lines.push('');
  }

  if (missed.length > 0) {
    lines.push(`🔁 To Review (${missed.length}):`);
    missed.forEach((h) => {
      const answer = h.card.answer ? ` — ${h.card.answer}` : '';
      lines.push(`• [${h.card.subjectPreview}] ${h.card.target} (${h.card.cefr})${answer}`);
      if (h.card.example) lines.push(`  Ex: ${h.card.example}`);
    });
  }

  return lines.join('\n').trim();
}

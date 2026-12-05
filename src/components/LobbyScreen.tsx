import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { BoardLength, Card, CEFRLevel, Deck, GameConfig, Team } from '../types/game';
import { CATEGORY_META, CEFR_META, generateBoard, TEAM_PALETTE } from '../utils/helpers';
import { AdventureBoard } from './AdventureBoard';

interface LobbyScreenProps {
  decks: Deck[];
  teams: Team[];
  config: GameConfig;
  filteredPool: Card[];
  onUpdateTeams: (teams: Team[]) => void;
  onUpdateConfig: (patch: Partial<GameConfig>) => void;
  onStartMatch: () => void;
  onOpenDeckBuilder: () => void;
}

const ALL_LEVELS: CEFRLevel[] = ['A2', 'B1', 'B2', 'C1'];
const TIMER_PRESETS = [30, 45, 60, 90];
const BOARD_SIZES: { length: BoardLength; label: string; sub: string }[] = [
  { length: 32, label: 'Standard', sub: '32 spots' },
  { length: 42, label: 'Classic', sub: '42 spots' },
  { length: 52, label: 'Epic', sub: '52 spots' },
];

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  decks,
  teams,
  config,
  filteredPool,
  onUpdateTeams,
  onUpdateConfig,
  onStartMatch,
  onOpenDeckBuilder,
}) => {
  const [showCustomize, setShowCustomize] = useState(false);

  const previewBoard = useMemo(
    () => generateBoard(config.boardLength),
    [config.boardLength]
  );

  // Showcase pawns spaced nicely along the archipelago preview so the homepage looks alive!
  const previewTeams = useMemo(() => {
    const showcasePositions = [5, 14, 24, 32];
    return teams.map((t, idx) => ({
      ...t,
      position: Math.min(previewBoard.length - 3, showcasePositions[idx] ?? idx + 2),
    }));
  }, [teams, previewBoard.length]);

  const countsByCategory = useMemo(() => {
    return {
      vocabulary: filteredPool.filter((c) => c.category === 'vocabulary').length,
      grammar: filteredPool.filter((c) => c.category === 'grammar').length,
      speaking: filteredPool.filter((c) => c.category === 'speaking').length,
    };
  }, [filteredPool]);

  const toggleDeck = (deckId: string) => {
    const exists = config.selectedDeckIds.includes(deckId);
    const next = exists
      ? config.selectedDeckIds.filter((id) => id !== deckId)
      : [...config.selectedDeckIds, deckId];
    onUpdateConfig({ selectedDeckIds: next });
  };

  const toggleLevel = (lvl: CEFRLevel) => {
    const exists = config.selectedLevels.includes(lvl);
    if (exists && config.selectedLevels.length === 1) return;
    const next = exists
      ? config.selectedLevels.filter((l) => l !== lvl)
      : [...config.selectedLevels, lvl];
    onUpdateConfig({ selectedLevels: next });
  };

  const addTeam = () => {
    if (teams.length >= 4) return;
    const preset = TEAM_PALETTE[teams.length];
    onUpdateTeams([
      ...teams,
      {
        id: `team-${Date.now()}`,
        name: preset.name,
        color: preset.color,
        pawn: preset.pawn,
        position: 0,
        passedCount: 0,
        totalStepsEarned: 0,
        misses: 0,
        turnsPlayed: 0,
      },
    ]);
  };

  const removeTeam = (id: string) => {
    if (teams.length <= 2) return;
    onUpdateTeams(teams.filter((t) => t.id !== id));
  };

  const renameTeam = (id: string, name: string) => {
    onUpdateTeams(teams.map((t) => (t.id === id ? { ...t, name } : t)));
  };

  const canStart = filteredPool.length > 0 && teams.length >= 2;

  return (
    <div className="home-container">
      <section className="home-hero-grid">
        {/* Left: Live Illustrated Board Showcase */}
        <div className="hero-map-column">
          <div className="hero-map-badge-row">
            <span className="pill" style={{ background: '#FEF08A', fontSize: '0.96rem', padding: '0.38rem 0.9rem' }}>
              <Compass size={17} />
              Voyage to Fluency • Live Board Preview
            </span>
            <span className="pill" style={{ background: '#E0F2FE', color: '#0369A1', fontSize: '0.96rem', padding: '0.38rem 0.9rem' }}>
              {config.boardLength} Spots • {filteredPool.length} Cards Ready
            </span>
          </div>

          <AdventureBoard
            board={previewBoard}
            teams={previewTeams}
            activeTeamIndex={0}
            previewMode
          />

          <div className="hero-legend-strip">
            <span className="legend-chip" style={{ background: CATEGORY_META.vocabulary.badgeBg }}>
              📘 Vocabulary ({countsByCategory.vocabulary})
            </span>
            <span className="legend-chip" style={{ background: CATEGORY_META.grammar.badgeBg }}>
              ⚙️ Grammar ({countsByCategory.grammar})
            </span>
            <span className="legend-chip" style={{ background: CATEGORY_META.speaking.badgeBg }}>
              💬 Speaking ({countsByCategory.speaking})
            </span>
            <span className="legend-chip" style={{ background: '#CCFBF1' }}>
              ⭐ +2 Tailwind Boost
            </span>
            <span className="legend-chip" style={{ background: '#FEF08A' }}>
              🎲 Random 1–3 Steps / Card
            </span>
          </div>
        </div>

        {/* Right: Clean Storybook Launch Panel */}
        <div className="hero-launch-panel">
          <div>
            <div className="story-kicker">FROM PORT ZERO TO FLUENCY ISLAND</div>
            <h1 className="hero-title">Say What?!</h1>
            <p className="hero-tagline">
              Choose <strong>Vocabulary</strong>, <strong>Grammar</strong>, or{' '}
              <strong>Speaking</strong> — each card shows its subject &amp; exact 1–3 points! Race
              across the sea to Fluency Castle.
            </p>
          </div>

          <div className="quick-box">
            <div className="quick-box-header">
              <span>
                <Users size={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Crews ({teams.length})
              </span>
              {teams.length < 4 && (
                <button className="btn btn-sm" onClick={addTeam}>
                  <Plus size={14} />
                  Add Crew
                </button>
              )}
            </div>
            <div className="team-list">
              {teams.map((team) => (
                <div className="team-row" key={team.id}>
                  <span
                    className="board-pawn"
                    style={{ background: team.color, width: 42, height: 42, fontSize: '1.35rem', flexShrink: 0 }}
                  >
                    {team.pawn}
                  </span>
                  <input
                    className="input-field"
                    value={team.name}
                    onChange={(e) => renameTeam(team.id, e.target.value)}
                    placeholder="Team name..."
                    maxLength={24}
                  />
                  {teams.length > 2 && (
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => removeTeam(team.id)}
                      aria-label={`Remove ${team.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="quick-box">
            <div className="quick-box-header">
              <span>Board Length</span>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>Updates map live</span>
            </div>
            <div className="voyage-size-grid">
              {BOARD_SIZES.map((s) => (
                <button
                  key={s.length}
                  type="button"
                  className={`voyage-size-btn ${config.boardLength === s.length ? 'active' : ''}`}
                  onClick={() => onUpdateConfig({ boardLength: s.length })}
                >
                  <strong>{s.label}</strong>
                  <span>{s.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="quick-box">
            <div className="quick-box-header">
              <span>English Level (CEFR)</span>
            </div>
            <div style={{ display: 'flex', gap: '0.42rem', flexWrap: 'wrap' }}>
              {ALL_LEVELS.map((lvl) => {
                const active = config.selectedLevels.includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    className={`chip-toggle ${active ? 'active' : ''}`}
                    style={{ flex: '1 1 60px', justifyContent: 'center', padding: '0.4rem 0.5rem' }}
                    onClick={() => toggleLevel(lvl)}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg hero-play-btn"
            disabled={!canStart}
            onClick={onStartMatch}
          >
            <Play size={22} fill="currentColor" />
            {canStart ? 'Set Sail & Play!' : 'Select at Least 1 Deck Below'}
          </button>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              style={{ flex: 1 }}
              onClick={() => setShowCustomize((v) => !v)}
            >
              <SlidersHorizontal size={16} />
              Customize Decks &amp; Timer
              {showCustomize ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <button type="button" className="btn" onClick={onOpenDeckBuilder}>
              <BookOpen size={16} />
              My Decks
            </button>
          </div>
        </div>
      </section>

      {showCustomize && (
        <section className="customize-drawer">
          <div className="lobby-grid">
            <div className="card-panel">
              <div className="section-heading">
                <div className="section-heading-left">
                  <span>Card Decks ({config.selectedDeckIds.length} active)</span>
                </div>
                <button
                  className="btn btn-sm"
                  onClick={() => onUpdateConfig({ selectedDeckIds: decks.map((d) => d.id) })}
                >
                  Select All
                </button>
              </div>

              <div className="deck-grid">
                {decks.map((deck) => {
                  const selected = config.selectedDeckIds.includes(deck.id);
                  const matchingCount = deck.cards.filter(
                    (c) => c.target.trim() && config.selectedLevels.includes(c.cefr)
                  ).length;

                  return (
                    <button
                      key={deck.id}
                      type="button"
                      className={`deck-card ${selected ? 'selected' : ''}`}
                      style={selected ? { borderColor: deck.accent } : undefined}
                      onClick={() => toggleDeck(deck.id)}
                    >
                      <div className="deck-card-header">
                        <span className="deck-emoji">{deck.emoji}</span>
                        <span className="deck-check">
                          {selected && <Check size={15} strokeWidth={3} />}
                        </span>
                      </div>
                      <div className="deck-title">
                        {deck.name}
                        {deck.isCustom && (
                          <span
                            className="pill"
                            style={{ marginLeft: 6, fontSize: '0.68rem', background: '#fef3c7' }}
                          >
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="deck-desc">{deck.description}</div>
                      <div className="deck-meta">
                        <span>{matchingCount} ready</span>
                        <span style={{ color: deck.accent }}>{deck.cards.length} total</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card-panel">
              <div className="section-heading">
                <span>Timer &amp; Level Overview</span>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">
                    <Clock size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    Challenge Timer
                  </div>
                  <div className="setting-sub">Cards open paused so teams can read first</div>
                </div>
                <div className="segmented">
                  {TIMER_PRESETS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={!config.untimed && config.turnSeconds === sec ? 'active' : ''}
                      onClick={() => onUpdateConfig({ turnSeconds: sec, untimed: false })}
                    >
                      {sec}s
                    </button>
                  ))}
                  <button
                    type="button"
                    className={config.untimed ? 'active' : ''}
                    onClick={() => onUpdateConfig({ untimed: true })}
                  >
                    Chill
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-sub">CEFR levels included:</div>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {config.selectedLevels.map((lvl) => (
                    <span
                      key={lvl}
                      className="pill"
                      style={{ background: CEFR_META[lvl].bg, color: CEFR_META[lvl].text }}
                    >
                      {lvl}
                    </span>
                  ))}
                </div>
              </div>

              <div
                style={{
                  marginTop: '0.75rem',
                  background: '#faf6ed',
                  border: '2px dashed rgba(26,34,32,0.2)',
                  borderRadius: '12px',
                  padding: '0.8rem 0.95rem',
                  fontSize: '0.86rem',
                  color: 'var(--ink-muted)',
                  lineHeight: 1.45,
                }}
              >
                <strong>How turns work:</strong> Each turn deals 3 preview cards (
                <strong>Vocabulary</strong>, <strong>Grammar</strong>, <strong>Speaking</strong>)
                showing only the <em>subject preview</em>. Switch any card before or after opening.
                Clicking a card randomly rolls <strong>1, 2, or 3 steps</strong>!
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

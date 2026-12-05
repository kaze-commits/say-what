import React, { useState } from 'react';
import { Check, Copy, Home, RotateCcw, Trophy, RefreshCw } from 'lucide-react';
import { Card, PlayedTurn, Team } from '../types/game';
import { CATEGORY_META, CEFR_META } from '../utils/helpers';
import { formatRecapForChat } from '../utils/storage';

interface RecapScreenProps {
  teams: Team[];
  history: PlayedTurn[];
  boardLength: number;
  onPlayAgain: () => void;
  onReplayMissed: (cards: Card[]) => void;
  onBackToLobby: () => void;
}

type RecapFilter = 'all' | 'passed' | 'missed';

export const RecapScreen: React.FC<RecapScreenProps> = ({
  teams,
  history,
  boardLength,
  onPlayAgain,
  onReplayMissed,
  onBackToLobby,
}) => {
  const [filter, setFilter] = useState<RecapFilter>('all');
  const [copied, setCopied] = useState(false);

  const finishIndex = boardLength - 1;
  const sortedTeams = [...teams].sort(
    (a, b) => b.position - a.position || b.passedCount - a.passedCount
  );
  const topPos = sortedTeams[0]?.position ?? 0;
  const winners = sortedTeams.filter((t) => t.position === topPos && topPos > 0);

  const passedTurns = history.filter((h) => h.outcome === 'passed');
  const missedTurns = history.filter((h) => h.outcome !== 'passed');

  const uniqueMissedCards = Array.from(
    new Map(missedTurns.map((h) => [h.card.id, h.card])).values()
  );

  const visibleHistory =
    filter === 'passed' ? passedTurns : filter === 'missed' ? missedTurns : history;

  const handleCopySummary = async () => {
    const text = formatRecapForChat(teams, history, boardLength);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div className="page-container">
      <div className="lobby-hero">
        <div>
          <div
            className="pill"
            style={{ background: '#fef3c7', marginBottom: '0.5rem', fontSize: '0.84rem' }}
          >
            <Trophy size={14} />
            Voyage Complete!
          </div>
          <h1>
            {winners.length === 1
              ? `${winners[0].pawn} ${winners[0].name} Conquered Fluency Island!`
              : winners.length > 1
              ? `It's a Tie — ${winners.map((w) => `${w.pawn} ${w.name}`).join(' & ')}!`
              : 'Great Classroom Session!'}
          </h1>
          <p>
            {history.length} challenges played • {passedTurns.length} nailed •{' '}
            {uniqueMissedCards.length} ready to review together
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleCopySummary}>
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? 'Copied Recap for Chat!' : 'Copy Class Recap'}
          </button>

          {uniqueMissedCards.length > 0 && (
            <button
              className="btn btn-cobalt"
              onClick={() => onReplayMissed(uniqueMissedCards)}
            >
              <RefreshCw size={16} />
              Replay {uniqueMissedCards.length} Missed Card
              {uniqueMissedCards.length === 1 ? '' : 's'}
            </button>
          )}

          <button className="btn btn-emerald" onClick={onPlayAgain}>
            <RotateCcw size={16} />
            Play Again
          </button>

          <button className="btn" onClick={onBackToLobby}>
            <Home size={16} />
            Home
          </button>
        </div>
      </div>

      {/* Podium */}
      <div className="podium-grid">
        {sortedTeams.map((team, index) => {
          const isWinner = topPos > 0 && team.position === topPos;
          return (
            <div key={team.id} className={`podium-card ${isWinner ? 'winner' : ''}`}>
              <div style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
                {isWinner ? '🏆' : index === 1 ? '🥈' : index === 2 ? '🥉' : '⛵'}
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.15rem',
                }}
              >
                <span
                  className="board-pawn"
                  style={{ background: team.color, width: 30, height: 30, fontSize: '0.95rem' }}
                >
                  {team.pawn}
                </span>
                {team.name}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '2.15rem',
                  fontWeight: 700,
                  lineHeight: 1.2,
                  margin: '0.35rem 0',
                  color: team.color,
                }}
              >
                Spot {team.position}/{finishIndex}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 700 }}>
                {team.passedCount} passed • {team.misses} missed • {team.turnsPlayed} turns
              </div>
            </div>
          );
        })}
      </div>

      {/* Review Board */}
      <div className="card-panel">
        <div className="section-heading" style={{ flexWrap: 'wrap' }}>
          <span>Vocabulary, Grammar &amp; Speaking Recap</span>
          <div className="segmented">
            <button
              type="button"
              className={filter === 'all' ? 'active' : ''}
              onClick={() => setFilter('all')}
            >
              All ({history.length})
            </button>
            <button
              type="button"
              className={filter === 'passed' ? 'active' : ''}
              onClick={() => setFilter('passed')}
            >
              Nailed ({passedTurns.length})
            </button>
            <button
              type="button"
              className={filter === 'missed' ? 'active' : ''}
              onClick={() => setFilter('missed')}
            >
              To Review ({missedTurns.length})
            </button>
          </div>
        </div>

        {visibleHistory.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', margin: '0.5rem 0' }}>
            No cards in this filter yet.
          </p>
        ) : (
          <div className="recap-list">
            {visibleHistory.map((item) => {
              const catMeta = CATEGORY_META[item.card.category];
              const cefrMeta = CEFR_META[item.card.cefr];
              const isSuccess = item.outcome === 'passed';

              return (
                <div className="recap-item" key={`${item.turnNumber}-${item.card.id}`}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.4rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <span
                        className="pill"
                        style={{ background: catMeta.badgeBg, color: catMeta.badgeText }}
                      >
                        {catMeta.emoji} {catMeta.label}
                      </span>
                      <span
                        className="pill"
                        style={{ background: cefrMeta.bg, color: cefrMeta.text }}
                      >
                        {item.card.cefr}
                      </span>
                    </div>

                    <span
                      className="pill"
                      style={{
                        background: isSuccess ? '#d1fae5' : '#fff1f2',
                        color: isSuccess ? '#065f46' : '#be123c',
                      }}
                    >
                      {isSuccess
                        ? `+${item.rolledPoints}${
                            item.boostTriggered ? ` (+${item.boostTriggered})` : ''
                          } Steps`
                        : item.outcome === 'timeout'
                        ? '⏰ Time Up'
                        : '❌ Missed'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
                    {item.card.subjectPreview}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 800,
                      fontSize: '1.16rem',
                    }}
                  >
                    {item.card.target}
                  </div>

                  {item.card.answer && (
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, lineHeight: 1.4 }}>
                      {item.card.answer}
                    </div>
                  )}

                  {item.card.example && (
                    <div
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--ink-muted)',
                        fontStyle: 'italic',
                        lineHeight: 1.38,
                      }}
                    >
                      {item.card.example}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '0.45rem',
                      borderTop: '1.5px dashed rgba(26, 34, 32, 0.14)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span
                        className="score-dot"
                        style={{ background: item.teamColor, width: 11, height: 11 }}
                      />
                      {item.teamName}
                    </span>
                    <span>Spot #{item.toTile}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

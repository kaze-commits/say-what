import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  BoardPhase,
  BoardTile,
  Card,
  CardCategory,
  PlayedTurn,
  Team,
  TurnOffer,
  TurnOutcome,
} from '../types/game';
import { CATEGORY_META, CEFR_META } from '../utils/helpers';
import { AdventureBoard } from './AdventureBoard';

interface PlayScreenProps {
  board: BoardTile[];
  teams: Team[];
  activeTeamIndex: number;
  roundNumber: number;
  cardsRemaining: number;
  phase: BoardPhase;
  turnOffer: TurnOffer;
  currentCard: Card | null;
  rolledPoints: 1 | 2 | 3;
  thinkTotalSeconds: number;
  timeLeft: number;
  lastTurn: PlayedTurn | null;
  isMatchFinished: boolean;
  highlightSpot: number;
  onChooseCategory: (category: CardCategory) => void;
  onSwapOfferCard: (category: CardCategory) => void;
  onSwapAllOffers: () => void;
  onStartThinkTimer: (seconds: number) => void;
  onAddThinkTime: (deltaSeconds: number) => void;
  onResetThinkTimer: () => void;
  onTogglePause: () => void;
  onSwapOpenCard: () => void;
  onCloseCardModal: () => void;
  onResolveTurn: (outcome: TurnOutcome) => void;
  onFinishTurnOverlay: () => void;
  onEndMatchEarly: () => void;
}

const CATEGORIES: CardCategory[] = ['vocabulary', 'grammar', 'speaking'];
const THINK_PRESETS = [
  { seconds: 15, label: '15s' },
  { seconds: 30, label: '30s' },
  { seconds: 45, label: '45s' },
  { seconds: 60, label: '60s' },
  { seconds: 90, label: '90s' },
  { seconds: 120, label: '2m' },
];

const TEAM_SOFT_BG: Record<string, string> = {
  '#E64A33': '#FFF1EE',
  '#2563EB': '#EFF6FF',
  '#0F8A5F': '#ECFDF5',
  '#D97706': '#FFFBEB',
};

const POINTS_BADGE_STYLE: Record<1 | 2 | 3, { bg: string; color: string; stars: string; label: string }> = {
  1: { bg: '#162633', color: '#E0F2FE', stars: '⭐', label: '+1 PT' },
  2: { bg: '#F59E0B', color: '#162633', stars: '⭐⭐', label: '+2 PTS' },
  3: { bg: '#E11D48', color: '#FFFDF7', stars: '⭐⭐⭐', label: '+3 PTS' },
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({
  board,
  teams,
  activeTeamIndex,
  roundNumber,
  cardsRemaining,
  phase,
  turnOffer,
  currentCard,
  rolledPoints,
  thinkTotalSeconds,
  timeLeft,
  lastTurn,
  isMatchFinished,
  highlightSpot,
  onChooseCategory,
  onSwapOfferCard,
  onSwapAllOffers,
  onStartThinkTimer,
  onAddThinkTime,
  onResetThinkTimer,
  onTogglePause,
  onSwapOpenCard,
  onCloseCardModal,
  onResolveTurn,
  onFinishTurnOverlay,
  onEndMatchEarly,
}) => {
  const [showAnswer, setShowAnswer] = useState(false);
  const [showThinkPicker, setShowThinkPicker] = useState(false);
  const [selectedThinkSec, setSelectedThinkSec] = useState(30);

  const activeTeam = teams[activeTeamIndex];
  const activeTeamName = activeTeam?.name.trim() || `Team ${activeTeamIndex + 1}`;
  const finishIndex = board.length - 1;

  useEffect(() => {
    setShowAnswer(false);
    setShowThinkPicker(false);
  }, [currentCard?.id, phase === 'choosing-card']);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (
          phase === 'challenge-ready' ||
          phase === 'challenge-active' ||
          phase === 'challenge-paused'
        ) {
          onCloseCardModal();
          return;
        }
        if (phase === 'turn-result') {
          onFinishTurnOverlay();
          return;
        }
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'challenge-active' || phase === 'challenge-paused') onTogglePause();
        else if (phase === 'turn-result') onFinishTurnOverlay();
      } else if (
        e.key.toLowerCase() === 'm' &&
        (phase === 'challenge-ready' || phase === 'challenge-active' || phase === 'challenge-paused')
      ) {
        setShowAnswer((v) => !v);
      } else if (
        phase === 'challenge-active' ||
        phase === 'challenge-paused' ||
        phase === 'challenge-ready'
      ) {
        if (e.key.toLowerCase() === 'g') onResolveTurn('passed');
        else if (e.key.toLowerCase() === 's') onResolveTurn('missed');
      } else if (e.key === 'Enter' && phase === 'turn-result') {
        onFinishTurnOverlay();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, onTogglePause, onCloseCardModal, onResolveTurn, onFinishTurnOverlay]);

  const showModal =
    phase === 'challenge-ready' ||
    phase === 'challenge-active' ||
    phase === 'challenge-paused' ||
    phase === 'turn-result';

  const catMeta = currentCard ? CATEGORY_META[currentCard.category] : null;
  const cefrInfo = currentCard ? CEFR_META[currentCard.cefr] : null;
  const timerRunningOrPaused = phase === 'challenge-active' || phase === 'challenge-paused';
  const timeIsUp = timerRunningOrPaused && timeLeft === 0;

  const progressPct = timerRunningOrPaused
    ? Math.max(0, Math.min(100, (timeLeft / Math.max(1, thinkTotalSeconds)) * 100))
    : 100;
  const isUrgent = phase === 'challenge-active' && timeLeft <= 5 && timeLeft > 0;
  const progressColor = timeIsUp
    ? '#e11d48'
    : isUrgent
    ? '#e11d48'
    : timeLeft <= 12 && timerRunningOrPaused
    ? '#f59e0b'
    : '#0f8a5f';

  return (
    <div className="play-viewport">
      {/* Compact Top Crew Standings + Round Info Bar */}
      <div className="play-top-hud">
        <div className="play-teams-row">
          {teams.map((team, idx) => {
            const isActive = idx === activeTeamIndex;
            const displayName = team.name.trim() || `Team ${idx + 1}`;
            const softBg = TEAM_SOFT_BG[team.color] ?? '#ffffff';

            return (
              <div
                key={team.id}
                className={`hud-team-pill ${isActive ? 'active' : ''}`}
                style={{
                  background: isActive ? softBg : 'rgba(255, 255, 255, 0.84)',
                  borderColor: isActive ? team.color : 'var(--border-ink)',
                }}
              >
                <span
                  className={`board-pawn ${isActive ? 'hud-pawn-wiggle' : ''}`}
                  style={{ background: team.color, width: 44, height: 44, fontSize: '1.45rem' }}
                >
                  {team.pawn}
                </span>
                <div className="hud-team-meta">
                  <div className="hud-team-name">{displayName}</div>
                  <div className="hud-team-sub">
                    {isActive ? '✨ Up Now!' : `${team.passedCount} passed`}
                  </div>
                </div>
                <div className="hud-team-spot" style={{ color: team.color }}>
                  {team.position}
                  <span>/{finishIndex}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="play-hud-right">
          <span
            className="pill"
            style={{ background: '#FEF08A', fontSize: '0.96rem', padding: '0.4rem 0.85rem' }}
          >
            ⛵ Round {roundNumber}
          </span>
          <button className="btn" onClick={onEndMatchEarly}>
            <Flag size={17} />
            End &amp; Recap
          </button>
        </div>
      </div>

      {/* ZERO-SCROLL SIDE-BY-SIDE ARENA: BOARD LEFT + 3 PREVIEW CARDS RIGHT */}
      <div className="play-arena-split">
        <div className="play-board-pane">
          <AdventureBoard
            board={board}
            teams={teams}
            activeTeamIndex={activeTeamIndex}
            highlightSpot={highlightSpot}
            cardsRemaining={cardsRemaining}
          />
        </div>

        {/* RIGHT: 3 Preview Cards Showing Subject + EXACT 1–3 Points! */}
        <aside className="play-cards-pane">
          <div className="cards-pane-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
              <span
                className="board-pawn"
                style={{
                  background: activeTeam.color,
                  width: 42,
                  height: 42,
                  fontSize: '1.35rem',
                  flexShrink: 0,
                }}
              >
                {activeTeam.pawn}
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="cards-pane-title">{activeTeamName}&apos;s Turn</div>
                <div className="cards-pane-sub">
                  {phase === 'moving'
                    ? 'Sailing across the map!'
                    : 'Choose a card — points shown on each!'}
                </div>
              </div>
            </div>

            <button
              className="btn btn-primary"
              style={{ padding: '0.5rem 0.85rem', fontSize: '0.92rem' }}
              disabled={phase !== 'choosing-card'}
              onClick={onSwapAllOffers}
              title="Switch all 3 preview cards"
            >
              <Shuffle size={16} />
              All 3
            </button>
          </div>

          <div className="cards-vertical-stack">
            {CATEGORIES.map((category) => {
              const offered = turnOffer[category];
              const card = offered?.card ?? null;
              const pts = offered?.points ?? 1;
              const ptsStyle = POINTS_BADGE_STYLE[pts];
              const meta = CATEGORY_META[category];

              return (
                <div
                  key={category}
                  className={`side-preview-card cat-${category} ${
                    phase !== 'choosing-card' || !card ? 'is-disabled' : ''
                  }`}
                >
                  <button
                    type="button"
                    className="side-preview-main"
                    disabled={phase !== 'choosing-card' || !card}
                    onClick={() => onChooseCategory(category)}
                  >
                    <div className="preview-card-top">
                      <span
                        className="pill"
                        style={{
                          background: meta.accent,
                          color: '#fff',
                          borderColor: '#162633',
                          fontSize: '0.92rem',
                          padding: '0.3rem 0.78rem',
                        }}
                      >
                        {meta.emoji} {meta.label}
                      </span>

                      {offered && (
                        <span
                          className="points-value-pill"
                          style={{
                            background: ptsStyle.bg,
                            color: ptsStyle.color,
                          }}
                        >
                          <span>{ptsStyle.stars}</span>
                          <span>{ptsStyle.label}</span>
                        </span>
                      )}
                    </div>

                    <div className="side-preview-center">
                      <span className="side-preview-big-icon" aria-hidden="true">
                        {meta.emoji}
                      </span>
                      <div className="side-preview-subject">
                        {card ? card.subjectPreview : 'No cards in level'}
                      </div>
                    </div>

                    <div className="preview-card-footer" style={{ paddingTop: '0.1rem' }}>
                      {card && (
                        <span
                          className="pill"
                          style={{
                            background: CEFR_META[card.cefr].bg,
                            color: CEFR_META[card.cefr].text,
                            fontSize: '0.88rem',
                            padding: '0.22rem 0.65rem',
                          }}
                        >
                          {card.cefr}
                        </span>
                      )}
                      <span className="preview-open-cta" style={{ color: meta.accent }}>
                        Open Card →
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="side-swap-strip"
                    disabled={phase !== 'choosing-card' || !card}
                    onClick={() => onSwapOfferCard(category)}
                  >
                    <RefreshCw size={15} />
                    Switch {meta.shortLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* ACTIVE CHALLENGE MODAL OVERLAY */}
      {showModal && (
        <div className="challenge-backdrop">
          <div className="challenge-modal pop-in">
            <div className="stage-card">
              {(phase === 'challenge-ready' ||
                phase === 'challenge-active' ||
                phase === 'challenge-paused') &&
                currentCard &&
                catMeta &&
                cefrInfo && (
                  <>
                    <div className="card-timer-bar" style={{ background: catMeta.headerBg }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span
                          className="pill"
                          style={{
                            background: activeTeam.color,
                            color: '#fff',
                            borderColor: '#0b1411',
                            fontSize: '0.92rem',
                          }}
                        >
                          {activeTeam.pawn} {activeTeamName}
                        </span>
                        <span
                          className="pill bounce-badge"
                          style={{
                            background: POINTS_BADGE_STYLE[rolledPoints].bg,
                            color: POINTS_BADGE_STYLE[rolledPoints].color,
                            borderColor: '#0b1411',
                            fontSize: '0.96rem',
                            padding: '0.32rem 0.85rem',
                          }}
                        >
                          <Sparkles size={15} />
                          {POINTS_BADGE_STYLE[rolledPoints].stars} WORTH +{rolledPoints}{' '}
                          {rolledPoints === 1 ? 'POINT' : 'POINTS'}!
                        </span>
                      </div>

                      {/* Live Think Timer Display when teacher started one */}
                      <div className="timer-readout">
                        {timerRunningOrPaused ? (
                          <>
                            <Timer size={22} />
                            <span className={`timer-digits ${isUrgent || timeIsUp ? 'urgent' : ''}`}>
                              {timeIsUp ? "TIME'S UP!" : formatClock(timeLeft)}
                            </span>
                            {!timeIsUp && (
                              <button className="btn btn-sm btn-dark" onClick={onTogglePause}>
                                {phase === 'challenge-paused' ? (
                                  <Play size={15} />
                                ) : (
                                  <Pause size={15} />
                                )}
                                {phase === 'challenge-paused' ? 'Resume' : 'Pause'}
                              </button>
                            )}
                            <button
                              className="btn btn-sm btn-dark"
                              onClick={() => {
                                onAddThinkTime(15);
                                if (timeIsUp) onTogglePause();
                              }}
                              title="Give 15 more seconds"
                            >
                              +15s
                            </button>
                            <button
                              className="btn btn-sm btn-dark"
                              onClick={onResetThinkTimer}
                              title="Change or cancel think timer"
                            >
                              <RotateCcw size={14} />
                            </button>
                          </>
                        ) : (
                          <button
                            className={`btn ${showThinkPicker ? 'btn-primary' : 'btn-dark'}`}
                            onClick={() => setShowThinkPicker((v) => !v)}
                          >
                            <Clock size={19} />
                            {showThinkPicker ? 'Close Time Picker' : 'Give Time to Think'}
                          </button>
                        )}
                        <button
                          className="btn btn-close-modal"
                          onClick={onCloseCardModal}
                          title="Close card (Esc)"
                          aria-label="Close card"
                        >
                          <X size={24} strokeWidth={3} />
                        </button>
                      </div>
                    </div>

                    {timerRunningOrPaused && (
                      <div className="timer-progress-track">
                        <div
                          className="timer-progress-fill"
                          style={{ width: `${progressPct}%`, backgroundColor: progressColor }}
                        />
                      </div>
                    )}

                    {/* TEACHER "GIVE TIME TO THINK" BAR */}
                    {phase === 'challenge-ready' && showThinkPicker && (
                      <div className="think-picker-bar pop-in">
                        <div className="think-picker-left">
                          <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
                            ⏱️ How much time to think &amp; answer?
                          </div>
                          <div className="think-presets-row">
                            {THINK_PRESETS.map((p) => (
                              <button
                                key={p.seconds}
                                type="button"
                                className={`chip-toggle ${
                                  selectedThinkSec === p.seconds ? 'active' : ''
                                }`}
                                style={{ padding: '0.42rem 0.78rem', fontSize: '0.95rem' }}
                                onClick={() => setSelectedThinkSec(p.seconds)}
                              >
                                {p.label}
                              </button>
                            ))}

                            <div className="custom-sec-stepper">
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setSelectedThinkSec((s) => Math.max(5, s - 5))}
                                aria-label="Minus 5 seconds"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="custom-sec-val">{formatClock(selectedThinkSec)}</span>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setSelectedThinkSec((s) => Math.min(300, s + 5))}
                                aria-label="Plus 5 seconds"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>
                        </div>

                        <button
                          className="btn btn-primary btn-lg"
                          onClick={() => {
                            setShowThinkPicker(false);
                            onStartThinkTimer(selectedThinkSec);
                          }}
                        >
                          <Play size={19} fill="currentColor" />
                          Start {formatClock(selectedThinkSec)} Timer
                        </button>
                      </div>
                    )}

                    <div className="card-body">
                      <div className="card-type-row">
                        <div className="card-badges">
                          <span
                            className="pill"
                            style={{
                              background: catMeta.badgeBg,
                              color: catMeta.badgeText,
                              fontSize: '0.9rem',
                            }}
                          >
                            {catMeta.emoji} {catMeta.label}
                          </span>
                          <span
                            className="pill"
                            style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.9rem' }}
                          >
                            {currentCard.subjectPreview}
                          </span>
                          <span
                            className="pill"
                            style={{
                              background: cefrInfo.bg,
                              color: cefrInfo.text,
                              fontSize: '0.9rem',
                            }}
                          >
                            {currentCard.cefr}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {(currentCard.answer || currentCard.example) && (
                            <button
                              className="btn btn-sm"
                              onClick={() => setShowAnswer((v) => !v)}
                              title="Toggle teacher answer & example (M)"
                            >
                              <HelpCircle size={15} />
                              {showAnswer ? 'Hide Answer' : 'Check Answer (M)'}
                            </button>
                          )}
                          <button
                            className="btn btn-sm"
                            onClick={onSwapOpenCard}
                            title="Switch this card for another in the same category"
                          >
                            <Shuffle size={15} />
                            Switch Card
                          </button>
                        </div>
                      </div>

                      <div className="card-target-block">
                        <h2 className="card-target-text" style={{ marginBottom: '0.65rem' }}>
                          {currentCard.target}
                        </h2>
                        <div className="challenge-prompt-box">{currentCard.prompt}</div>
                      </div>

                      {showAnswer && (currentCard.answer || currentCard.example) && (
                        <div className="answer-reveal-box pop-in">
                          {currentCard.answer && (
                            <div className="answer-uppercase-block">
                              <span className="answer-eyebrow">ANSWER / KEY</span>
                              <div className="answer-uppercase-text">{currentCard.answer}</div>
                            </div>
                          )}
                          {currentCard.example && (
                            <div className="answer-example-text">
                              <strong>Example:</strong> {currentCard.example}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* BOTTOM ACTION DOCK: GIVE TIME TO THINK + PASS / MISS */}
                    <div className="play-controls-dock">
                      <div className="scoring-buttons">
                        <button
                          className="btn btn-emerald btn-lg"
                          onClick={() => onResolveTurn('passed')}
                        >
                          <CheckCircle2 size={21} />
                          Pass — Advance +{rolledPoints}{' '}
                          {rolledPoints === 1 ? 'Point' : 'Points'}!
                          <span className="kbd-hint">G</span>
                        </button>

                        <button
                          className="btn btn-crimson btn-lg"
                          onClick={() => onResolveTurn('missed')}
                        >
                          <XCircle size={21} />
                          Miss (0)
                          <span className="kbd-hint">S</span>
                        </button>
                      </div>

                      {phase === 'challenge-ready' && (
                        <button
                          className="btn btn-primary btn-lg"
                          onClick={() => setShowThinkPicker((v) => !v)}
                        >
                          <Clock size={20} />
                          {showThinkPicker ? 'Hide Timer Picker' : 'Give Time to Think'}
                        </button>
                      )}
                    </div>
                  </>
                )}

              {/* TURN RESULT & QUICK TEACHING REVIEW */}
              {phase === 'turn-result' && lastTurn && (
                <div className="result-stage" style={{ position: 'relative' }}>
                  <button
                    className="btn btn-close-modal result-close-btn"
                    onClick={onFinishTurnOverlay}
                    title="Close (Esc)"
                    aria-label="Close"
                  >
                    <X size={24} strokeWidth={3} />
                  </button>
                  {lastTurn.outcome === 'passed' && (
                    <div className="confetti-burst" aria-hidden="true">
                      <span>🎉</span>
                      <span>✨</span>
                      <span>⭐</span>
                      <span>🎈</span>
                    </div>
                  )}

                  <div
                    className="result-chip bounce-badge"
                    style={{
                      background: lastTurn.outcome === 'passed' ? '#d1fae5' : '#fff1f2',
                      color: lastTurn.outcome === 'passed' ? '#065f46' : '#be123c',
                    }}
                  >
                    {isMatchFinished &&
                      `🏆 ${lastTurn.teamName} REACHED FLUENCY ISLAND AND WINS!`}
                    {!isMatchFinished &&
                      lastTurn.outcome === 'passed' &&
                      (lastTurn.boostTriggered
                        ? `✨ +${lastTurn.rolledPoints} Points + ⭐ +${lastTurn.boostTriggered} Tailwind Boost → Spot #${lastTurn.toTile}!`
                        : `✅ Passed! Moving +${lastTurn.rolledPoints} ${
                            lastTurn.rolledPoints === 1 ? 'Point' : 'Points'
                          } → Spot #${lastTurn.toTile}!`)}
                    {!isMatchFinished &&
                      lastTurn.outcome === 'timeout' &&
                      `⏰ Time's Up — Staying at Spot #${lastTurn.toTile}`}
                    {!isMatchFinished &&
                      lastTurn.outcome === 'missed' &&
                      `❌ Missed — Staying at Spot #${lastTurn.toTile}`}
                  </div>

                  <h2
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.75rem, 3.6vw, 2.55rem)',
                      margin: 0,
                    }}
                  >
                    {lastTurn.card.target}
                  </h2>

                  {(lastTurn.card.answer || lastTurn.card.example) && (
                    <div className="result-vocab-card">
                      <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          className="pill"
                          style={{
                            background: CATEGORY_META[lastTurn.card.category].badgeBg,
                            color: CATEGORY_META[lastTurn.card.category].badgeText,
                          }}
                        >
                          {CATEGORY_META[lastTurn.card.category].emoji}{' '}
                          {CATEGORY_META[lastTurn.card.category].label}
                        </span>
                        <span className="pill" style={{ background: '#e0f2fe', color: '#0369a1' }}>
                          {lastTurn.card.subjectPreview}
                        </span>
                        <span
                          className="pill"
                          style={{
                            background: CEFR_META[lastTurn.card.cefr].bg,
                            color: CEFR_META[lastTurn.card.cefr].text,
                          }}
                        >
                          {lastTurn.card.cefr}
                        </span>
                      </div>
                      {lastTurn.card.answer && (
                        <p style={{ margin: '0 0 0.45rem 0', fontWeight: 700, fontSize: '1rem' }}>
                          {lastTurn.card.answer}
                        </p>
                      )}
                      {lastTurn.card.example && (
                        <p
                          style={{
                            margin: 0,
                            color: 'var(--ink-muted)',
                            fontStyle: 'italic',
                            fontSize: '0.96rem',
                          }}
                        >
                          {lastTurn.card.example}
                        </p>
                      )}
                    </div>
                  )}

                  <button className="btn btn-primary btn-lg" onClick={onFinishTurnOverlay}>
                    {isMatchFinished ? (
                      <>
                        <Trophy size={20} />
                        See Winner Podium &amp; Class Recap
                      </>
                    ) : lastTurn.outcome === 'passed' ? (
                      <>
                        Move Pawn on Map!
                        <ArrowRight size={20} />
                      </>
                    ) : (
                      <>
                        Back to Map — Next Crew
                        <ArrowRight size={20} />
                      </>
                    )}
                    <span className="kbd-hint">SPACE</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

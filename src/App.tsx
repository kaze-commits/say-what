import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, BookOpen, Home } from 'lucide-react';
import { BUILTIN_DECKS } from './data/decks';
import {
  AppScreen,
  BoardPhase,
  BoardTile,
  Card,
  CardCategory,
  Deck,
  GameConfig,
  OfferedCard,
  PlayedTurn,
  Team,
  TurnOffer,
  TurnOutcome,
} from './types/game';
import {
  createInitialTeams,
  generateBoard,
  getDefaultConfig,
  getFilteredCardPool,
  shuffleArray,
} from './utils/helpers';
import { loadCustomDecks, saveCustomDecks } from './utils/storage';
import { sound } from './utils/sound';
import { LobbyScreen } from './components/LobbyScreen';
import { PlayScreen } from './components/PlayScreen';
import { DeckBuilderScreen } from './components/DeckBuilderScreen';
import { RecapScreen } from './components/RecapScreen';

const EMPTY_OFFER: TurnOffer = {
  vocabulary: null,
  grammar: null,
  speaking: null,
};

function randomPoints(): 1 | 2 | 3 {
  return (Math.floor(Math.random() * 3) + 1) as 1 | 2 | 3;
}

export function App() {
  const [customDecks, setCustomDecks] = useState<Deck[]>(() => loadCustomDecks());
  const allDecks = useMemo(() => [...customDecks, ...BUILTIN_DECKS], [customDecks]);

  const [screen, setScreen] = useState<AppScreen>('lobby');
  const [teams, setTeams] = useState<Team[]>(() => createInitialTeams(2));
  const [config, setConfig] = useState<GameConfig>(() =>
    getDefaultConfig(BUILTIN_DECKS.map((d) => d.id))
  );

  // Board Game runtime state
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [drawPile, setDrawPile] = useState<Card[]>([]);
  const [activePoolBackup, setActivePoolBackup] = useState<Card[]>([]);
  const [activeTeamIndex, setActiveTeamIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<BoardPhase>('choosing-card');
  const [turnOffer, setTurnOffer] = useState<TurnOffer>(EMPTY_OFFER);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [rolledPoints, setRolledPoints] = useState<1 | 2 | 3>(2);
  const [thinkTotalSeconds, setThinkTotalSeconds] = useState(30);
  const [timeLeft, setTimeLeft] = useState(30);
  const [history, setHistory] = useState<PlayedTurn[]>([]);
  const [lastTurn, setLastTurn] = useState<PlayedTurn | null>(null);
  const [pendingMoveTarget, setPendingMoveTarget] = useState<number | null>(null);
  const [highlightSpot, setHighlightSpot] = useState<number>(-1);
  const [isMatchFinished, setIsMatchFinished] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  useEffect(() => {
    sound.setEnabled(config.soundEnabled);
  }, [config.soundEnabled]);

  const filteredPool = useMemo(
    () => getFilteredCardPool(allDecks, config),
    [allDecks, config]
  );

  const handleSaveCustomDecks = (nextCustom: Deck[]) => {
    const prevIds = new Set(customDecks.map((d) => d.id));
    const newlyAddedIds = nextCustom
      .filter((d) => !prevIds.has(d.id))
      .map((d) => d.id);

    setCustomDecks(nextCustom);
    saveCustomDecks(nextCustom);

    if (newlyAddedIds.length > 0) {
      setConfig((prev) => ({
        ...prev,
        selectedDeckIds: Array.from(new Set([...prev.selectedDeckIds, ...newlyAddedIds])),
      }));
    }
  };

  const handleUpdateConfig = (patch: Partial<GameConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const pullCardForCategory = useCallback(
    (
      workingPile: Card[],
      backupPool: Card[],
      category: CardCategory,
      excludeId?: string
    ): Card | null => {
      let idx = workingPile.findIndex((c) => c.category === category && c.id !== excludeId);
      if (idx === -1) {
        const catBackup = backupPool.filter((c) => c.category === category);
        if (catBackup.length === 0) return null;
        workingPile.push(...shuffleArray(catBackup));
        idx = workingPile.findIndex((c) => c.category === category && c.id !== excludeId);
        if (idx === -1) idx = workingPile.findIndex((c) => c.category === category);
      }
      if (idx === -1) return null;
      const [chosen] = workingPile.splice(idx, 1);
      return chosen;
    },
    []
  );

  const makeOffered = (card: Card | null): OfferedCard | null =>
    card ? { card, points: randomPoints() } : null;

  const dealThreeOffers = useCallback(
    (startingPile: Card[], backupPool: Card[], prevOffer?: TurnOffer) => {
      const pile = [...startingPile];
      const offer: TurnOffer = {
        vocabulary: makeOffered(
          pullCardForCategory(pile, backupPool, 'vocabulary', prevOffer?.vocabulary?.card.id)
        ),
        grammar: makeOffered(
          pullCardForCategory(pile, backupPool, 'grammar', prevOffer?.grammar?.card.id)
        ),
        speaking: makeOffered(
          pullCardForCategory(pile, backupPool, 'speaking', prevOffer?.speaking?.card.id)
        ),
      };
      setDrawPile(pile);
      setTurnOffer(offer);
    },
    [pullCardForCategory]
  );

  const startMatchWithCards = useCallback(
    (cardsToUse: Card[]) => {
      if (cardsToUse.length === 0) return;
      clearScheduledTimers();
      const generatedBoard = generateBoard(config.boardLength);
      const shuffled = shuffleArray(cardsToUse);
      setBoard(generatedBoard);
      setActivePoolBackup(cardsToUse);
      setTeams((prev) =>
        prev.map((t) => ({
          ...t,
          position: 0,
          passedCount: 0,
          totalStepsEarned: 0,
          misses: 0,
          turnsPlayed: 0,
        }))
      );
      setActiveTeamIndex(0);
      setRoundNumber(1);
      setCurrentCard(null);
      setHistory([]);
      setLastTurn(null);
      setPendingMoveTarget(null);
      setHighlightSpot(-1);
      setIsMatchFinished(false);
      setThinkTotalSeconds(config.turnSeconds);
      setTimeLeft(config.turnSeconds);
      setPhase('choosing-card');
      dealThreeOffers(shuffled, cardsToUse);
      setScreen('play');
    },
    [clearScheduledTimers, config.boardLength, config.turnSeconds, dealThreeOffers]
  );

  const handleSwapOfferCard = useCallback(
    (category: CardCategory) => {
      const pile = [...drawPile];
      const currentInSlot = turnOffer[category];
      const replacement = pullCardForCategory(
        pile,
        activePoolBackup,
        category,
        currentInSlot?.card.id
      );
      if (currentInSlot) {
        pile.push(currentInSlot.card);
      }
      setDrawPile(pile);
      setTurnOffer((prev) => ({ ...prev, [category]: makeOffered(replacement) }));
      sound.playReveal();
    },
    [drawPile, turnOffer, pullCardForCategory, activePoolBackup]
  );

  const handleSwapAllOffers = useCallback(() => {
    const pile = [...drawPile];
    (['vocabulary', 'grammar', 'speaking'] as CardCategory[]).forEach((cat) => {
      if (turnOffer[cat]) pile.push(turnOffer[cat]!.card);
    });
    dealThreeOffers(pile, activePoolBackup, turnOffer);
    sound.playReveal();
  }, [drawPile, turnOffer, dealThreeOffers, activePoolBackup]);

  const handleChooseCategory = useCallback(
    (category: CardCategory) => {
      const offered = turnOffer[category];
      if (!offered || phase !== 'choosing-card') return;
      clearScheduledTimers();

      const pile = [...drawPile];
      (['vocabulary', 'grammar', 'speaking'] as CardCategory[]).forEach((cat) => {
        if (cat !== category && turnOffer[cat]) {
          pile.push(turnOffer[cat]!.card);
        }
      });
      setDrawPile(pile);

      setCurrentCard(offered.card);
      setRolledPoints(offered.points);
      setThinkTotalSeconds(config.turnSeconds);
      setTimeLeft(config.turnSeconds);
      setPhase('challenge-ready');
      sound.playReveal();
    },
    [turnOffer, phase, clearScheduledTimers, drawPile, config.turnSeconds]
  );

  const handleCloseCardModal = useCallback(() => {
    if (!currentCard) {
      setPhase('choosing-card');
      return;
    }
    clearScheduledTimers();
    // Restore the cancelled card back into its preview slot so the team can pick again
    setTurnOffer((prev) => ({
      ...prev,
      [currentCard.category]: { card: currentCard, points: rolledPoints },
    }));
    setCurrentCard(null);
    setPhase('choosing-card');
  }, [currentCard, clearScheduledTimers, rolledPoints]);

  const handleSwapOpenCard = useCallback(() => {
    if (!currentCard) return;
    const pile = [...drawPile];
    const replacement = pullCardForCategory(
      pile,
      activePoolBackup,
      currentCard.category,
      currentCard.id
    );
    if (!replacement) return;
    pile.push(currentCard);
    setDrawPile(pile);
    setCurrentCard(replacement);
    setRolledPoints(randomPoints());
    if (phase === 'challenge-ready') {
      setTimeLeft(thinkTotalSeconds);
    }
    sound.playReveal();
  }, [currentCard, drawPile, pullCardForCategory, activePoolBackup, phase, thinkTotalSeconds]);

  const handleStartThinkTimer = useCallback((seconds: number) => {
    const clamped = Math.max(5, Math.min(600, Math.round(seconds)));
    setThinkTotalSeconds(clamped);
    setTimeLeft(clamped);
    setPhase('challenge-active');
    sound.playStart();
  }, []);

  const handleAddThinkTime = useCallback((deltaSeconds: number) => {
    setTimeLeft((prev) => Math.max(1, prev + deltaSeconds));
    setThinkTotalSeconds((prev) => Math.max(prev, prev + deltaSeconds));
  }, []);

  const handleResetThinkTimer = useCallback(() => {
    setPhase('challenge-ready');
    setTimeLeft(thinkTotalSeconds);
  }, [thinkTotalSeconds]);

  const handleTogglePause = useCallback(() => {
    setPhase((prev) =>
      prev === 'challenge-active'
        ? 'challenge-paused'
        : prev === 'challenge-paused'
        ? 'challenge-active'
        : prev
    );
  }, []);

  const handleResolveTurn = useCallback(
    (outcome: TurnOutcome) => {
      if (!currentCard || board.length === 0) return;
      const finishIdx = board.length - 1;
      const activeTeam = teams[activeTeamIndex];
      const startPos = activeTeam.position;

      let destPos = startPos;
      let boostSteps = 0;

      if (outcome === 'passed') {
        const landedPos = Math.min(finishIdx, startPos + rolledPoints);
        const landedTile = board[landedPos];
        if (landedTile?.type === 'boost' && landedTile.boostSteps) {
          boostSteps = landedTile.boostSteps;
          destPos = Math.min(finishIdx, landedPos + boostSteps);
          sound.playBonus();
        } else {
          destPos = landedPos;
          sound.playGuessed();
        }
      } else if (outcome === 'timeout') {
        sound.playTimeUp();
      } else {
        sound.playSlideBack();
      }

      const won = outcome === 'passed' && destPos >= finishIdx;
      if (won) {
        sound.playVictory();
      }

      const played: PlayedTurn = {
        turnNumber: history.length + 1,
        roundNumber,
        teamId: activeTeam.id,
        teamName: activeTeam.name.trim() || `Team ${activeTeamIndex + 1}`,
        teamColor: activeTeam.color,
        card: currentCard,
        rolledPoints,
        outcome,
        fromTile: startPos,
        toTile: destPos,
        boostTriggered: boostSteps > 0 ? boostSteps : undefined,
      };

      setTeams((prev) =>
        prev.map((t, idx) =>
          idx !== activeTeamIndex
            ? t
            : {
                ...t,
                passedCount: t.passedCount + (outcome === 'passed' ? 1 : 0),
                totalStepsEarned: t.totalStepsEarned + (destPos - startPos),
                misses: t.misses + (outcome === 'passed' ? 0 : 1),
                turnsPlayed: t.turnsPlayed + 1,
                position: won ? destPos : t.position,
              }
        )
      );

      setPendingMoveTarget(outcome === 'passed' && !won ? destPos : null);
      setHistory((prev) => [...prev, played]);
      setLastTurn(played);
      setIsMatchFinished(won);
      setPhase('turn-result');
    },
    [currentCard, board, teams, activeTeamIndex, rolledPoints, history.length, roundNumber]
  );

  // Countdown tick whenever teacher started a think timer
  useEffect(() => {
    if (screen !== 'play' || phase !== 'challenge-active') return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 6) sound.playTick(true);
        else if (prev <= 11) sound.playTick(false);
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, phase]);

  // Play time-up horn when thinking timer reaches 0 (let teacher decide Pass/Miss rather than auto-failing!)
  useEffect(() => {
    if (screen === 'play' && phase === 'challenge-active' && timeLeft === 0) {
      sound.playTimeUp();
      setPhase('challenge-paused');
    }
  }, [screen, phase, timeLeft]);

  const advanceToNextTeam = useCallback(
    (currentPile: Card[]) => {
      const nextIdx = (activeTeamIndex + 1) % teams.length;
      if (nextIdx === 0) {
        setRoundNumber((r) => r + 1);
      }
      setActiveTeamIndex(nextIdx);
      setCurrentCard(null);
      setHighlightSpot(-1);
      setTimeLeft(config.turnSeconds);
      dealThreeOffers(currentPile, activePoolBackup);
      setPhase('choosing-card');
    },
    [activeTeamIndex, teams.length, config.turnSeconds, dealThreeOffers, activePoolBackup]
  );

  const handleFinishTurnOverlay = useCallback(() => {
    if (isMatchFinished) {
      setScreen('recap');
      return;
    }

    const activeTeam = teams[activeTeamIndex];
    const startPos = activeTeam.position;
    const destPos = pendingMoveTarget;

    if (destPos !== null && destPos > startPos) {
      clearScheduledTimers();
      setPhase('moving');
      setPendingMoveTarget(null);
      const totalSteps = destPos - startPos;

      for (let step = 1; step <= totalSteps; step++) {
        const id = window.setTimeout(() => {
          const nextPos = startPos + step;
          sound.playStep(step - 1);
          setHighlightSpot(nextPos);
          setTeams((prev) =>
            prev.map((t, idx) => (idx === activeTeamIndex ? { ...t, position: nextPos } : t))
          );

          if (step === totalSteps) {
            const doneId = window.setTimeout(() => {
              advanceToNextTeam(drawPile);
            }, 460);
            timersRef.current.push(doneId);
          }
        }, step * 250);
        timersRef.current.push(id);
      }
      return;
    }

    advanceToNextTeam(drawPile);
  }, [
    isMatchFinished,
    teams,
    activeTeamIndex,
    pendingMoveTarget,
    clearScheduledTimers,
    advanceToNextTeam,
    drawPile,
  ]);

  const handleEndMatchEarly = () => {
    clearScheduledTimers();
    sound.playVictory();
    setScreen('recap');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div
          className="brand"
          onClick={() => {
            clearScheduledTimers();
            setScreen('lobby');
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              clearScheduledTimers();
              setScreen('lobby');
            }
          }}
        >
          <span className="brand-mark">?!</span>
          <div>
            <div className="brand-title">Say What?!</div>
            <div className="brand-sub">Voyage to Fluency • ESL Board Game</div>
          </div>
        </div>

        <div className="topbar-actions">
          {screen !== 'lobby' && (
            <button
              className="btn btn-sm btn-dark"
              onClick={() => {
                clearScheduledTimers();
                setScreen('lobby');
              }}
            >
              <Home size={15} />
              Lobby
            </button>
          )}
          {screen !== 'deck-builder' && screen !== 'play' && (
            <button className="btn btn-sm btn-dark" onClick={() => setScreen('deck-builder')}>
              <BookOpen size={15} />
              Custom Decks ({customDecks.length})
            </button>
          )}
          <button
            className="btn btn-sm btn-dark"
            onClick={() => handleUpdateConfig({ soundEnabled: !config.soundEnabled })}
            title={config.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {config.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {config.soundEnabled ? 'SFX On' : 'Muted'}
          </button>
        </div>
      </header>

      {screen === 'lobby' && (
        <LobbyScreen
          decks={allDecks}
          teams={teams}
          config={config}
          filteredPool={filteredPool}
          onUpdateTeams={setTeams}
          onUpdateConfig={handleUpdateConfig}
          onStartMatch={() => startMatchWithCards(filteredPool)}
          onOpenDeckBuilder={() => setScreen('deck-builder')}
        />
      )}

      {screen === 'play' && (
        <PlayScreen
          board={board}
          teams={teams}
          activeTeamIndex={activeTeamIndex}
          roundNumber={roundNumber}
          cardsRemaining={drawPile.length}
          phase={phase}
          turnOffer={turnOffer}
          currentCard={currentCard}
          rolledPoints={rolledPoints}
          thinkTotalSeconds={thinkTotalSeconds}
          timeLeft={timeLeft}
          lastTurn={lastTurn}
          isMatchFinished={isMatchFinished}
          highlightSpot={highlightSpot}
          onChooseCategory={handleChooseCategory}
          onSwapOfferCard={handleSwapOfferCard}
          onSwapAllOffers={handleSwapAllOffers}
          onStartThinkTimer={handleStartThinkTimer}
          onAddThinkTime={handleAddThinkTime}
          onResetThinkTimer={handleResetThinkTimer}
          onTogglePause={handleTogglePause}
          onSwapOpenCard={handleSwapOpenCard}
          onCloseCardModal={handleCloseCardModal}
          onResolveTurn={handleResolveTurn}
          onFinishTurnOverlay={handleFinishTurnOverlay}
          onEndMatchEarly={handleEndMatchEarly}
        />
      )}

      {screen === 'deck-builder' && (
        <DeckBuilderScreen
          customDecks={customDecks}
          onSaveCustomDecks={handleSaveCustomDecks}
          onBackToLobby={() => setScreen('lobby')}
        />
      )}

      {screen === 'recap' && (
        <RecapScreen
          teams={teams}
          history={history}
          boardLength={board.length || config.boardLength}
          onPlayAgain={() =>
            startMatchWithCards(activePoolBackup.length > 0 ? activePoolBackup : filteredPool)
          }
          onReplayMissed={(missedCards) => startMatchWithCards(missedCards)}
          onBackToLobby={() => setScreen('lobby')}
        />
      )}
    </div>
  );
}

export default App;

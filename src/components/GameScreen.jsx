import { useEffect, useRef, useState, useCallback } from 'react';
import Scoreboard from './Scoreboard';
import ShotQueue from './ShotQueue';
import Court from './Court';
import ShootControls from './ShootControls';
import StatsStrip from './StatsStrip';
import GameOver from './GameOver';
import { useLiveScore } from '../hooks/useLiveScore';
import { useShootingGame } from '../hooks/useShootingGame';
import { determineShotOutcome, SHOT_DURATION } from '../utils/physics';

const ANIM_FPS = 60;
const ANIM_DURATION_MS = SHOT_DURATION * 1000;

export default function GameScreen({ selectedGame, selectedTeamIndex, onPlayAgain }) {
  const [aimValue, setAimValue] = useState(0.5);
  const [animating, setAnimating] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
  const [flashEffect, setFlashEffect] = useState(null); // 'make' | 'miss' | null
  const [shooting, setShooting] = useState(false);

  const animFrameRef = useRef(null);
  const animStartRef = useRef(null);

  const {
    queue,
    yourScore,
    shotsMade,
    shotsAttempted,
    streakHistory,
    currentStreak,
    multiplier,
    gameOver,
    lastShotResult,
    queueFillRatio,
    isDanger,
    addToQueue,
    checkOverflow,
    shootNext,
    triggerGameOver,
    resetGame,
    setLastShotResult,
  } = useShootingGame();

  const handleScoringEvent = useCallback((event) => {
    addToQueue(event);
  }, [addToQueue]);

  const { currentGameData, isSimMode } = useLiveScore(
    selectedGame,
    selectedTeamIndex,
    handleScoringEvent,
  );

  // Check for queue overflow
  useEffect(() => {
    if (queue.length >= 12 && !gameOver) {
      triggerGameOver('overflow', currentGameData?.competitors?.[1 - selectedTeamIndex]?.score ?? 0);
    }
  }, [queue.length, gameOver]); // eslint-disable-line

  // Check for game over (real game ended)
  useEffect(() => {
    if (!currentGameData || gameOver) return;
    if (currentGameData.status?.type?.name === 'STATUS_FINAL') {
      triggerGameOver('gameover', currentGameData?.competitors?.[1 - selectedTeamIndex]?.score ?? 0);
    }
  }, [currentGameData?.status?.type?.name, gameOver]); // eslint-disable-line

  // Animate ball
  const startAnimation = useCallback((result) => {
    setAnimating(true);
    setAnimProgress(0);
    animStartRef.current = null;

    const animate = (timestamp) => {
      if (!animStartRef.current) animStartRef.current = timestamp;
      const elapsed = timestamp - animStartRef.current;
      const progress = Math.min(elapsed / ANIM_DURATION_MS, 1);
      setAnimProgress(progress);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setAnimating(false);
        setShooting(false);
        // Flash effect
        setFlashEffect(result);
        setTimeout(() => setFlashEffect(null), 700);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  }, []);

  const handleShoot = useCallback((aim, power) => {
    if (shooting || animating || queue.length === 0 || gameOver) return;

    setShooting(true);
    setAimValue(aim);

    const result = determineShotOutcome(aim, power);
    shootNext(result === 'make');
    startAnimation(result);
  }, [shooting, animating, queue.length, gameOver, shootNext, startAnimation]);

  useEffect(() => {
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  if (gameOver) {
    return (
      <GameOver
        gameOver={gameOver}
        yourScore={yourScore}
        shotsMade={shotsMade}
        shotsAttempted={shotsAttempted}
        currentGameData={currentGameData}
        selectedTeamIndex={selectedTeamIndex}
        onPlayAgain={() => { resetGame(); onPlayAgain(); }}
      />
    );
  }

  const currentShot = queue[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Fixed scoreboard */}
      <Scoreboard
        currentGameData={currentGameData}
        selectedTeamIndex={selectedTeamIndex}
        yourScore={yourScore}
      />

      {/* Spacer for fixed header */}
      <div className="h-[76px]" />

      {/* Shot queue */}
      <div className="py-3">
        <ShotQueue
          queue={queue}
          isDanger={isDanger}
          queueFillRatio={queueFillRatio}
        />
      </div>

      {/* Court canvas */}
      <div className="px-4 max-w-2xl mx-auto w-full">
        <Court
          aimValue={aimValue}
          animating={animating}
          animProgress={animProgress}
          flashEffect={flashEffect}
        />
      </div>

      {/* Stats */}
      <div className="py-2">
        <StatsStrip
          shotsMade={shotsMade}
          shotsAttempted={shotsAttempted}
          streakHistory={streakHistory}
          currentStreak={currentStreak}
          multiplier={multiplier}
        />
      </div>

      {/* Controls */}
      <ShootControls
        currentShot={currentShot}
        onShoot={handleShoot}
        disabled={shooting || animating || queue.length === 0}
      />

      {/* Empty queue hint */}
      {queue.length === 0 && !shooting && (
        <div className="text-center py-4 text-white/30 text-sm font-dm-mono">
          Waiting for scoring events…
        </div>
      )}
    </div>
  );
}

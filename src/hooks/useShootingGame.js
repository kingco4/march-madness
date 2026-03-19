import { useState, useCallback, useRef } from 'react';

const MAX_QUEUE = 12;
const OVERFLOW_THRESHOLD = 0.75;

const STREAK_MULTIPLIERS = [
  { streak: 7, multiplier: 3 },
  { streak: 5, multiplier: 2 },
  { streak: 3, multiplier: 1.5 },
];

function getMultiplier(streak) {
  for (const { streak: s, multiplier: m } of STREAK_MULTIPLIERS) {
    if (streak >= s) return m;
  }
  return 1;
}

export function useShootingGame() {
  const [queue, setQueue] = useState([]);
  const [yourScore, setYourScore] = useState(0);
  const [shotsMade, setShotsMade] = useState(0);
  const [shotsAttempted, setShotsAttempted] = useState(0);
  const [streakHistory, setStreakHistory] = useState([]); // last 8 results: 'make'|'miss'
  const [currentStreak, setCurrentStreak] = useState(0);
  const [gameOver, setGameOver] = useState(null); // null | { reason, finalScore }
  const [lastShotResult, setLastShotResult] = useState(null); // 'make' | 'miss' | null

  const queueRef = useRef([]);

  const addToQueue = useCallback((event) => {
    setQueue(prev => {
      const next = [...prev, { ...event, id: Date.now() + Math.random() }];
      if (next.length > MAX_QUEUE) {
        // Queue overflow
        return next; // let game over trigger in component
      }
      queueRef.current = next;
      return next;
    });
  }, []);

  const checkOverflow = useCallback((q) => {
    return q.length >= MAX_QUEUE;
  }, []);

  const shootNext = useCallback((isHit) => {
    setQueue(prev => {
      if (prev.length === 0) return prev;
      const [current, ...rest] = prev;
      queueRef.current = rest;

      // Update stats
      setShotsAttempted(a => a + 1);

      setStreakHistory(h => {
        const next = [...h, isHit ? 'make' : 'miss'].slice(-8);
        return next;
      });

      if (isHit) {
        setShotsMade(m => m + 1);
        setCurrentStreak(s => {
          const newStreak = s + 1;
          const multiplier = getMultiplier(newStreak);
          setYourScore(score => score + Math.round(current.points * multiplier));
          return newStreak;
        });
        setLastShotResult('make');
      } else {
        setCurrentStreak(0);
        setLastShotResult('miss');
      }

      return rest;
    });
  }, []);

  const triggerGameOver = useCallback((reason, opponentScore = 0) => {
    setGameOver({ reason, opponentScore, yourScore });
  }, [yourScore]);

  const resetGame = useCallback(() => {
    setQueue([]);
    setYourScore(0);
    setShotsMade(0);
    setShotsAttempted(0);
    setStreakHistory([]);
    setCurrentStreak(0);
    setGameOver(null);
    setLastShotResult(null);
    queueRef.current = [];
  }, []);

  const queueFillRatio = queue.length / MAX_QUEUE;
  const isDanger = queueFillRatio >= OVERFLOW_THRESHOLD;
  const multiplier = getMultiplier(currentStreak);

  return {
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
  };
}

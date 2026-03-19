import { useState, useEffect, useRef, useCallback } from 'react';
import { generateSimMatchup, createSimulator } from '../utils/simulator';

const ESPN_URL =
  'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?groups=100';

const POLL_INTERVAL = 15000;
const MAX_QUEUE_PER_POLL = 2;

function parseGames(data) {
  if (!data?.events) return [];
  return data.events
    .filter(e => {
      const status = e.status?.type?.name;
      return status === 'STATUS_IN_PROGRESS' || status === 'STATUS_FINAL' || status === 'STATUS_SCHEDULED';
    })
    .map(e => ({
      id: e.id,
      name: e.name,
      isSim: false,
      status: e.status,
      competitors: e.competitions?.[0]?.competitors?.map(c => ({
        team: { abbreviation: c.team?.abbreviation, displayName: c.team?.displayName },
        score: parseInt(c.score, 10) || 0,
        homeAway: c.homeAway,
      })) ?? [],
    }));
}

function deltaToEvents(delta) {
  const events = [];
  let remaining = Math.min(Math.max(delta, 0), 6); // clamp 0-6
  while (remaining > 0) {
    if (remaining >= 3) { events.push({ type: 'three', points: 3 }); remaining -= 3; }
    else if (remaining === 2) { events.push({ type: 'two', points: 2 }); remaining -= 2; }
    else { events.push({ type: 'free', points: 1 }); remaining -= 1; }
  }
  return events;
}

export function useLiveScore(selectedGame, selectedTeamIndex, onScoringEvent) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentGameData, setCurrentGameData] = useState(null);
  const [isSimMode, setIsSimMode] = useState(false);

  const prevScoreRef = useRef(null);
  const simCleanupRef = useRef(null);
  const pollTimerRef = useRef(null);

  // Fetch all live games once on mount
  const fetchGames = useCallback(async () => {
    try {
      const res = await fetch(ESPN_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('ESPN API error');
      const data = await res.json();
      const parsed = parseGames(data);
      const live = parsed.filter(g => g.status?.type?.name === 'STATUS_IN_PROGRESS');
      setGames(parsed.length > 0 ? parsed : []);
      if (live.length === 0 && parsed.length === 0) {
        setIsSimMode(true);
      }
      setError(null);
    } catch (e) {
      // Fall back silently
      setIsSimMode(true);
      setError('sim');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchGames(); }, [fetchGames]);

  // Poll for score updates when a game is selected
  const pollGame = useCallback(async () => {
    if (!selectedGame || selectedGame.isSim) return;
    try {
      const res = await fetch(ESPN_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('ESPN API error');
      const data = await res.json();
      const parsed = parseGames(data);
      const game = parsed.find(g => g.id === selectedGame.id);
      if (!game) return;

      setCurrentGameData(game);

      const teamScore = game.competitors[selectedTeamIndex]?.score ?? 0;
      const prev = prevScoreRef.current;

      if (prev !== null && teamScore > prev) {
        const delta = teamScore - prev;
        const events = deltaToEvents(delta);
        const capped = events.slice(0, MAX_QUEUE_PER_POLL);
        capped.forEach(ev => onScoringEvent(ev));
      }

      if (prev === null) {
        prevScoreRef.current = teamScore;
      } else {
        prevScoreRef.current = teamScore;
      }
    } catch {
      // silently ignore poll failures
    }
  }, [selectedGame, selectedTeamIndex, onScoringEvent]);

  // Start polling when a game is selected
  useEffect(() => {
    if (!selectedGame) return;

    if (selectedGame.isSim) {
      // Simulator mode
      prevScoreRef.current = 0;
      const cleanup = createSimulator((event) => {
        if (event.type === 'gameOver') {
          setCurrentGameData(prev => prev ? {
            ...prev,
            status: { ...prev.status, type: { name: 'STATUS_FINAL' } }
          } : null);
          return;
        }
        setCurrentGameData(prev => {
          if (!prev) return prev;
          const updated = { ...prev };
          updated.competitors = prev.competitors.map((c, i) => ({
            ...c,
            score: event.score[i],
          }));
          updated.status = {
            ...prev.status,
            displayClock: event.clock,
            period: event.period,
          };
          return updated;
        });
        onScoringEvent({ type: event.type, points: event.points });
      }, selectedTeamIndex);

      simCleanupRef.current = cleanup;
      setCurrentGameData(selectedGame);
      return () => {
        cleanup();
        simCleanupRef.current = null;
      };
    }

    // Real game polling
    prevScoreRef.current = null;
    setCurrentGameData(selectedGame);
    pollGame();
    pollTimerRef.current = setInterval(pollGame, POLL_INTERVAL);

    return () => {
      clearInterval(pollTimerRef.current);
    };
  }, [selectedGame, selectedTeamIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  return { games, loading, error, currentGameData, isSimMode };
}

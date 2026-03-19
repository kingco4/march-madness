import { useState, useCallback, useEffect } from 'react';
import GameSelect from './components/GameSelect';
import GameScreen from './components/GameScreen';

const ESPN_URL =
  'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?groups=100';

function parseGames(data) {
  const events = data?.events ?? [];
  return events
    .filter(e => {
      const s = e.status?.type?.name;
      return s === 'STATUS_IN_PROGRESS' || s === 'STATUS_FINAL' || s === 'STATUS_SCHEDULED';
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

export default function App() {
  const [screen, setScreen] = useState('select');
  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(0);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSimMode, setIsSimMode] = useState(false);

  useEffect(() => {
    fetch(ESPN_URL, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        const parsed = parseGames(data);
        setGames(parsed);
        const live = parsed.filter(g => g.status?.type?.name === 'STATUS_IN_PROGRESS');
        if (live.length === 0) setIsSimMode(true);
      })
      .catch(() => setIsSimMode(true))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectGame = useCallback((game, teamIndex) => {
    setSelectedGame(game);
    setSelectedTeamIndex(teamIndex);
    setScreen('game');
  }, []);

  const handlePlayAgain = useCallback(() => {
    setSelectedGame(null);
    setSelectedTeamIndex(0);
    setScreen('select');
  }, []);

  if (screen === 'game' && selectedGame) {
    return (
      <GameScreen
        selectedGame={selectedGame}
        selectedTeamIndex={selectedTeamIndex}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  return (
    <GameSelect
      games={games}
      loading={loading}
      isSimMode={isSimMode}
      onSelect={handleSelectGame}
    />
  );
}

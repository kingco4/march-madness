// Scoring event simulator for offline/no-live-games mode

const TOURNAMENT_TEAMS = [
  'DUKE', 'UNC', 'KU', 'UK', 'UConn', 'Gonzaga', 'Houston',
  'Purdue', 'Tennessee', 'Auburn', 'Florida', 'Alabama',
  'Iowa St', 'Texas', 'Creighton', 'Marquette',
];

const TEAM_NAMES = {
  'DUKE': 'Duke Blue Devils',
  'UNC': 'North Carolina Tar Heels',
  'KU': 'Kansas Jayhawks',
  'UK': 'Kentucky Wildcats',
  'UConn': 'Connecticut Huskies',
  'Gonzaga': 'Gonzaga Bulldogs',
  'Houston': 'Houston Cougars',
  'Purdue': 'Purdue Boilermakers',
  'Tennessee': 'Tennessee Volunteers',
  'Auburn': 'Auburn Tigers',
  'Florida': 'Florida Gators',
  'Alabama': 'Alabama Crimson Tide',
  'Iowa St': 'Iowa State Cyclones',
  'Texas': 'Texas Longhorns',
  'Creighton': 'Creighton Bluejays',
  'Marquette': 'Marquette Golden Eagles',
};

export function generateSimMatchup() {
  const idx1 = Math.floor(Math.random() * TOURNAMENT_TEAMS.length);
  let idx2 = Math.floor(Math.random() * (TOURNAMENT_TEAMS.length - 1));
  if (idx2 >= idx1) idx2++;
  const abbr1 = TOURNAMENT_TEAMS[idx1];
  const abbr2 = TOURNAMENT_TEAMS[idx2];
  return {
    id: 'sim-' + Date.now(),
    name: `${TEAM_NAMES[abbr1]} vs ${TEAM_NAMES[abbr2]}`,
    isSim: true,
    status: { type: { name: 'STATUS_IN_PROGRESS' }, displayClock: '20:00', period: 1 },
    competitors: [
      { team: { abbreviation: abbr1, displayName: TEAM_NAMES[abbr1] }, score: 0, homeAway: 'home' },
      { team: { abbreviation: abbr2, displayName: TEAM_NAMES[abbr2] }, score: 0, homeAway: 'away' },
    ],
  };
}

/**
 * Generate a weighted random scoring event
 * ~60% twos, ~30% threes, ~10% free throws
 */
export function randomScoringEvent() {
  const r = Math.random();
  if (r < 0.10) return { type: 'free', points: 1 };
  if (r < 0.40) return { type: 'three', points: 3 };
  return { type: 'two', points: 2 };
}

/**
 * Create a simulator that fires events at NCAA pace
 * ~1.4 pts/team/min → roughly one scoring event every 25-40 seconds per team
 * Returns a cleanup function
 */
export function createSimulator(onEvent, teamIndex = 0) {
  let running = true;
  let elapsed = 0; // seconds of game time
  let score = [0, 0];
  let period = 1;
  let clockSeconds = 20 * 60;

  const tick = () => {
    if (!running) return;
    // Schedule next event: 15-35 real seconds
    const delay = (15 + Math.random() * 20) * 1000;

    setTimeout(() => {
      if (!running) return;

      // Advance game clock (simulate ~3-5 game minutes per real tick)
      const gameMinutes = 3 + Math.random() * 2;
      clockSeconds -= gameMinutes * 60;

      if (clockSeconds <= 0) {
        period++;
        clockSeconds = 20 * 60;
        if (period > 2) {
          // Game over
          onEvent({ type: 'gameOver', period, clock: '0:00', score });
          return;
        }
      }

      const mins = Math.floor(clockSeconds / 60);
      const secs = Math.floor(clockSeconds % 60);
      const clock = `${mins}:${secs.toString().padStart(2, '0')}`;

      // Fire scoring event for chosen team
      const event = randomScoringEvent();
      score[teamIndex] += event.points;

      // Occasionally score for the other team too
      if (Math.random() > 0.5) {
        const oppEvent = randomScoringEvent();
        score[1 - teamIndex] += oppEvent.points;
      }

      onEvent({
        ...event,
        period,
        clock,
        score: [...score],
      });

      tick();
    }, delay);
  };

  tick();

  return () => { running = false; };
}

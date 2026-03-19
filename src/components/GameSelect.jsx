import { generateSimMatchup } from '../utils/simulator';

function StatusBadge({ status, isSim }) {
  if (isSim) return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-purple-700 text-purple-100">
      SIM
    </span>
  );
  const name = status?.type?.name;
  if (name === 'STATUS_IN_PROGRESS') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-green-700 text-green-100 live-blink">
      <span className="w-1.5 h-1.5 rounded-full bg-green-300 inline-block" />
      LIVE
    </span>
  );
  if (name === 'STATUS_FINAL') return (
    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-700 text-gray-300">
      FINAL
    </span>
  );
  return (
    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-800 text-blue-200">
      UPCOMING
    </span>
  );
}

function GameCard({ game, onSelect }) {
  const [home, away] = game.competitors ?? [];
  const isLive = game.status?.type?.name === 'STATUS_IN_PROGRESS' || game.isSim;
  const isFinal = game.status?.type?.name === 'STATUS_FINAL';

  return (
    <div
      className={`
        relative bg-white/5 border rounded-2xl p-5 cursor-pointer transition-all duration-200
        hover:bg-white/10 hover:border-orange-500 hover:scale-[1.02] hover:shadow-xl
        ${isLive ? 'border-green-600/50' : isFinal ? 'border-white/10' : 'border-white/15'}
      `}
    >
      <div className="flex items-start justify-between mb-3">
        <StatusBadge status={game.status} isSim={game.isSim} />
        <span className="font-dm-mono text-xs text-white/40">
          {game.isSim ? 'Simulation' : `P${game.status?.period ?? 1} · ${game.status?.displayClock ?? ''}`}
        </span>
      </div>

      {/* Teams */}
      <div className="space-y-3">
        {[home, away].map((comp, i) => comp && (
          <div key={i} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                <span className="font-bebas text-sm text-white/80">{comp.team.abbreviation?.[0]}</span>
              </div>
              <div>
                <div className="font-bebas text-lg leading-tight text-white">{comp.team.abbreviation}</div>
                <div className="text-xs text-white/40 leading-tight hidden sm:block">
                  {comp.team.displayName}
                </div>
              </div>
            </div>
            <div className="font-bebas text-3xl text-white">{comp.score ?? 0}</div>
          </div>
        ))}
      </div>

      {/* Pick team buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[home, away].map((comp, i) => comp && (
          <button
            key={i}
            onClick={() => onSelect(game, i)}
            className="py-2 px-3 rounded-xl text-sm font-semibold transition-all duration-150
              bg-orange-600 hover:bg-orange-500 text-white hover:shadow-lg hover:shadow-orange-900/40
              active:scale-95"
          >
            Play as {comp.team.abbreviation}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function GameSelect({ games, loading, isSimMode, onSelect }) {
  const simGame = generateSimMatchup();

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-10">
      {/* Header */}
      <div className="mb-10 text-center">
        <div className="font-bebas text-6xl sm:text-8xl text-white tracking-wide mb-1">
          MARCH MADNESS
        </div>
        <div className="font-bebas text-2xl sm:text-3xl text-orange-400 tracking-widest">
          POINTS RACE
        </div>
        <p className="mt-3 text-white/50 text-sm">
          Real games fuel your shot queue. Drain it before it overflows.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center gap-3 text-white/40">
          <div className="w-10 h-10 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Fetching live games…</span>
        </div>
      ) : (
        <div className="w-full max-w-2xl">
          {isSimMode || games.filter(g => g.status?.type?.name === 'STATUS_IN_PROGRESS').length === 0 ? (
            <>
              <div className="text-center mb-6">
                <span className="inline-block px-4 py-1.5 rounded-full bg-purple-900/50 border border-purple-600/50 text-purple-300 text-sm">
                  No live games right now — simulation mode available
                </span>
              </div>
              <GameCard game={simGame} onSelect={onSelect} />

              {games.length > 0 && (
                <>
                  <div className="my-6 border-t border-white/10" />
                  <p className="text-white/40 text-xs uppercase tracking-widest mb-4 text-center">
                    Other games
                  </p>
                  <div className="space-y-3">
                    {games.map(g => <GameCard key={g.id} game={g} onSelect={onSelect} />)}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-5 text-center">
                {games.filter(g => g.status?.type?.name === 'STATUS_IN_PROGRESS').length} game(s) live — pick your team
              </p>
              <div className="space-y-3">
                {games.map(g => <GameCard key={g.id} game={g} onSelect={onSelect} />)}
              </div>
              <div className="mt-5">
                <GameCard game={simGame} onSelect={onSelect} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

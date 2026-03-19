export default function GameOver({ gameOver, yourScore, shotsMade, shotsAttempted, currentGameData, selectedTeamIndex, onPlayAgain }) {
  const isOverflow = gameOver?.reason === 'overflow';
  const isGameEnd = gameOver?.reason === 'gameover';

  const oppTeam = currentGameData?.competitors?.[1 - selectedTeamIndex];
  const myTeam = currentGameData?.competitors?.[selectedTeamIndex];
  const oppScore = oppTeam?.score ?? 0;
  const win = yourScore > oppScore;
  const tie = yourScore === oppScore;

  const pct = shotsAttempted > 0 ? Math.round((shotsMade / shotsAttempted) * 100) : 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Result card */}
        <div className={`rounded-3xl border p-8 text-center shadow-2xl mb-6
          ${isOverflow
            ? 'bg-red-950/60 border-red-600/50'
            : win
            ? 'bg-green-950/60 border-green-600/50'
            : tie
            ? 'bg-yellow-950/60 border-yellow-600/50'
            : 'bg-purple-950/60 border-purple-600/50'
          }`}
        >
          <div className="font-bebas text-6xl mb-2 tracking-wide">
            {isOverflow
              ? '🚨 QUEUE BUSTED'
              : win
              ? '🏆 YOU WIN!'
              : tie
              ? "IT'S A TIE"
              : 'GAME OVER'}
          </div>

          <p className="text-white/60 mb-6 text-sm">
            {isOverflow
              ? 'Your shot queue overflowed — too many unshot attempts!'
              : win
              ? `You outscored ${oppTeam?.team?.abbreviation ?? 'the opponent'}!`
              : tie
              ? "Dead even — incredible game!"
              : `${oppTeam?.team?.abbreviation ?? 'Opponent'} got the better of you this time.`}
          </p>

          {/* Score comparison */}
          <div className="flex items-center justify-center gap-8 mb-6">
            <div>
              <div className="font-bebas text-5xl text-orange-400">{yourScore}</div>
              <div className="text-xs text-white/40 font-dm-mono">YOUR SCORE</div>
            </div>
            <div className="font-bebas text-2xl text-white/30">VS</div>
            <div>
              <div className="font-bebas text-5xl text-white">{oppScore}</div>
              <div className="text-xs text-white/40 font-dm-mono">
                {oppTeam?.team?.abbreviation ?? 'OPP'} (REAL)
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 bg-white/5 rounded-2xl p-4">
            <div>
              <div className="font-bebas text-3xl text-white">{shotsMade}</div>
              <div className="text-xs text-white/40">MADE</div>
            </div>
            <div>
              <div className="font-bebas text-3xl text-white">{shotsAttempted}</div>
              <div className="text-xs text-white/40">ATTEMPTS</div>
            </div>
            <div>
              <div className="font-bebas text-3xl text-white">{pct}%</div>
              <div className="text-xs text-white/40">FG%</div>
            </div>
          </div>
        </div>

        {/* Play again */}
        <button
          onClick={onPlayAgain}
          className="w-full py-4 rounded-2xl font-bebas text-3xl tracking-widest
            bg-orange-600 hover:bg-orange-500 text-white transition-all duration-150
            active:scale-95 shadow-lg hover:shadow-orange-900/50 hover:shadow-xl"
        >
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
}

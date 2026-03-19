export default function StatsStrip({ shotsMade, shotsAttempted, streakHistory, currentStreak, multiplier }) {
  const pct = shotsAttempted > 0 ? Math.round((shotsMade / shotsAttempted) * 100) : 0;

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pb-2">
      <div className="bg-white/5 rounded-2xl p-3 flex items-center justify-between gap-4">
        {/* Shooting % */}
        <div className="text-center">
          <div className="font-dm-mono text-lg font-bold text-white">{pct}%</div>
          <div className="text-xs text-white/40">FG%</div>
        </div>

        {/* Made/att */}
        <div className="text-center">
          <div className="font-dm-mono text-lg font-bold text-white">{shotsMade}/{shotsAttempted}</div>
          <div className="text-xs text-white/40">MADE</div>
        </div>

        {/* Last 8 shots */}
        <div className="flex-1 flex flex-col items-center gap-1">
          <div className="flex gap-1">
            {Array.from({ length: 8 }).map((_, i) => {
              const result = streakHistory[streakHistory.length - 8 + i];
              if (!result) return (
                <div key={i} className="w-4 h-4 rounded-full bg-white/10" />
              );
              return (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full ${result === 'make' ? 'bg-green-500' : 'bg-red-500'}`}
                />
              );
            })}
          </div>
          <div className="text-xs text-white/40">LAST 8</div>
        </div>

        {/* Streak multiplier */}
        <div className="text-center">
          {multiplier > 1 ? (
            <div className="streak-badge">
              <div className="font-bebas text-2xl text-orange-400">{multiplier}x</div>
              <div className="text-xs text-orange-400/60">STREAK</div>
            </div>
          ) : (
            <>
              <div className="font-dm-mono text-lg font-bold text-white/30">1x</div>
              <div className="text-xs text-white/20">STREAK</div>
            </>
          )}
        </div>

        {/* Current streak */}
        {currentStreak >= 3 && (
          <div className="text-center">
            <div className="font-bebas text-2xl text-yellow-400">{currentStreak}</div>
            <div className="text-xs text-yellow-400/60">IN A ROW</div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useRef, useEffect, useState } from 'react';

function AnimatedScore({ value, className }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [flipping, setFlipping] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    if (value !== prevRef.current) {
      setFlipping(true);
      const t = setTimeout(() => {
        setDisplayValue(value);
        setFlipping(false);
      }, 150);
      prevRef.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span className={`${className} overflow-hidden inline-block`}>
      <span className={flipping ? 'score-flip inline-block' : 'inline-block'}>
        {displayValue}
      </span>
    </span>
  );
}

export default function Scoreboard({ currentGameData, selectedTeamIndex, yourScore }) {
  if (!currentGameData) return null;

  const [teamA, teamB] = currentGameData.competitors ?? [];
  const myTeam = currentGameData.competitors[selectedTeamIndex];
  const oppTeam = currentGameData.competitors[1 - selectedTeamIndex];
  const period = currentGameData.status?.period ?? 1;
  const clock = currentGameData.status?.displayClock ?? '20:00';
  const isLive = currentGameData.status?.type?.name === 'STATUS_IN_PROGRESS' || currentGameData.isSim;

  const gap = yourScore - (oppTeam?.score ?? 0);
  const gapText = gap === 0 ? 'TIED' : gap > 0 ? `YOU'RE UP ${gap}` : `DOWN ${Math.abs(gap)}`;
  const gapColor = gap > 0 ? 'text-green-400' : gap < 0 ? 'text-red-400' : 'text-yellow-400';

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-[#12052A]/95 backdrop-blur-md border-b border-white/10 shadow-xl">
      <div className="max-w-2xl mx-auto px-4">
        {/* Main score row */}
        <div className="flex items-center justify-between py-2">
          {/* Opponent score */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="text-right">
              <div className="font-bebas text-xs text-white/40 tracking-wider">
                {oppTeam?.team?.abbreviation ?? 'OPP'}
              </div>
              <AnimatedScore
                value={oppTeam?.score ?? 0}
                className="font-bebas text-3xl text-white font-dm-mono"
              />
            </div>
          </div>

          {/* Center: period + clock */}
          <div className="text-center flex-1 px-3">
            <div className="flex items-center justify-center gap-2">
              {isLive && (
                <span className="w-2 h-2 rounded-full bg-green-400 live-blink inline-block" />
              )}
              <span className="font-dm-mono text-white/60 text-sm">
                {currentGameData.isSim ? 'SIM' : `P${period}`}
              </span>
            </div>
            <div className="font-bebas text-2xl text-white tracking-widest">{clock}</div>
            <div className={`font-dm-mono text-xs font-semibold ${gapColor}`}>{gapText}</div>
          </div>

          {/* Your score */}
          <div className="text-left">
            <div className="font-bebas text-xs text-orange-400 tracking-wider">YOU</div>
            <AnimatedScore
              value={yourScore}
              className="font-bebas text-3xl text-orange-400 font-dm-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';

const POWER_SWEEP_DURATION = 2000; // ms for full sweep

const SHOT_LABELS = {
  two: '2-POINT ATTEMPT',
  three: '3-POINTER',
  free: 'FREE THROW',
};

const SHOT_COLORS = {
  two: 'text-orange-400',
  three: 'text-purple-400',
  free: 'text-yellow-400',
};

export default function ShootControls({ currentShot, onShoot, disabled }) {
  const [aimValue, setAimValue] = useState(0.5);
  const [powerValue, setPowerValue] = useState(0);
  const [powerLocked, setPowerLocked] = useState(false);
  const [direction, setDirection] = useState(1); // 1 = left→right, -1 = right→left
  const animRef = useRef(null);
  const lastTimeRef = useRef(null);
  const powerRef = useRef(0);
  const directionRef = useRef(1);
  const lockedRef = useRef(false);

  // Auto-sweep power slider
  useEffect(() => {
    if (disabled) {
      cancelAnimationFrame(animRef.current);
      return;
    }

    // Reset on new shot
    lockedRef.current = false;
    setPowerLocked(false);
    powerRef.current = 0;
    setPowerValue(0);
    directionRef.current = 1;
    lastTimeRef.current = null;

    const animate = (timestamp) => {
      if (lockedRef.current) return;

      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }

      const delta = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      const speed = directionRef.current / POWER_SWEEP_DURATION;
      powerRef.current = Math.max(0, Math.min(1, powerRef.current + speed * delta));

      if (powerRef.current >= 1) {
        directionRef.current = -1;
      } else if (powerRef.current <= 0) {
        directionRef.current = 1;
      }

      setPowerValue(powerRef.current);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [disabled, currentShot?.id]);

  const handleLockAndShoot = () => {
    if (disabled || !currentShot) return;
    lockedRef.current = true;
    setPowerLocked(true);
    cancelAnimationFrame(animRef.current);
    onShoot(aimValue, powerRef.current);
  };

  // Power bar color
  const pct = powerValue * 100;
  const isIdeal = pct >= 52 && pct <= 72;
  const powerBarColor = isIdeal ? 'bg-green-500' : pct < 52 ? 'bg-red-500' : 'bg-yellow-500';

  const shotLabel = currentShot ? SHOT_LABELS[currentShot.type] ?? '2-POINT ATTEMPT' : 'NO SHOT';
  const shotColor = currentShot ? SHOT_COLORS[currentShot.type] ?? 'text-orange-400' : 'text-white/30';

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pb-4">
      {/* Shot type label */}
      <div className={`text-center font-bebas text-2xl tracking-widest mb-3 ${shotColor}`}>
        {shotLabel}
      </div>

      {/* Aim slider */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-white/40 font-dm-mono">← LEFT</span>
          <span className="text-xs text-white/60 font-semibold">AIM</span>
          <span className="text-xs text-white/40 font-dm-mono">RIGHT →</span>
        </div>
        <div className="relative">
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={aimValue}
            onChange={e => setAimValue(parseFloat(e.target.value))}
            disabled={disabled}
            className="w-full"
            style={{
              background: `linear-gradient(90deg,
                rgba(239,68,68,0.4) 0%,
                rgba(34,197,94,0.6) 38%,
                rgba(34,197,94,0.8) 50%,
                rgba(34,197,94,0.6) 62%,
                rgba(239,68,68,0.4) 100%)`,
            }}
          />
          {/* Sweet-spot indicator */}
          <div
            className="absolute top-0 pointer-events-none"
            style={{
              left: '38%',
              width: '24%',
              height: '8px',
              borderLeft: '2px solid rgba(34,197,94,0.8)',
              borderRight: '2px solid rgba(34,197,94,0.8)',
              borderRadius: '0',
            }}
          />
        </div>
      </div>

      {/* Power bar (auto-sweep, player taps to lock) */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-white/40 font-dm-mono">WEAK</span>
          <span className="text-xs text-white/60 font-semibold">POWER</span>
          <span className="text-xs text-white/40 font-dm-mono">STRONG</span>
        </div>
        <div className="relative h-8 bg-white/10 rounded-lg overflow-hidden cursor-pointer"
          onClick={handleLockAndShoot}
        >
          <div
            className={`h-full rounded-lg transition-none ${powerBarColor}`}
            style={{ width: `${pct}%` }}
          />
          {/* Ideal zone markers */}
          <div
            className="absolute inset-y-0 pointer-events-none"
            style={{
              left: '52%',
              width: '20%',
              background: 'rgba(255,255,255,0.1)',
              borderLeft: '2px solid rgba(255,255,255,0.5)',
              borderRight: '2px solid rgba(255,255,255,0.5)',
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="font-dm-mono text-white/80 text-sm font-bold">
              {Math.round(pct)}%
            </span>
          </div>
        </div>
        <div className="text-center mt-1">
          <span className="text-xs text-white/30">Tap the bar or SHOOT to lock power</span>
        </div>
      </div>

      {/* Shoot button */}
      <button
        onClick={handleLockAndShoot}
        disabled={disabled || !currentShot}
        className={`
          w-full py-4 rounded-2xl font-bebas text-3xl tracking-widest
          transition-all duration-150 shadow-lg
          ${disabled || !currentShot
            ? 'bg-white/10 text-white/30 cursor-not-allowed'
            : 'bg-orange-600 hover:bg-orange-500 text-white active:scale-95 hover:shadow-orange-900/50 hover:shadow-xl'
          }
        `}
      >
        {powerLocked ? 'SHOOTING…' : 'SHOOT'}
      </button>
    </div>
  );
}

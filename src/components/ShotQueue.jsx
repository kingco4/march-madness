import { useEffect, useRef, useState } from 'react';

const MAX_QUEUE = 12;

const DOT_COLORS = {
  two: { bg: 'bg-orange-500', border: 'border-orange-400', label: '2' },
  three: { bg: 'bg-purple-500', border: 'border-purple-400', label: '3' },
  free: { bg: 'bg-yellow-400', border: 'border-yellow-300', label: 'F' },
};

function QueueDot({ shot, isDanger, isNew }) {
  const colors = DOT_COLORS[shot.type] ?? DOT_COLORS.two;
  return (
    <div
      className={`
        relative w-8 h-8 rounded-full border-2 flex items-center justify-center
        text-xs font-bold text-white shadow-md
        ${colors.bg} ${colors.border}
        ${isDanger ? 'dot-danger' : ''}
        ${isNew ? 'dot-enter' : ''}
        transition-all duration-300
      `}
    >
      {colors.label}
    </div>
  );
}

function EmptyDot({ isDanger }) {
  return (
    <div
      className={`
        w-8 h-8 rounded-full border-2
        ${isDanger ? 'border-red-500/60 bg-red-900/20' : 'border-white/15 bg-white/3'}
        transition-all duration-200
      `}
    />
  );
}

export default function ShotQueue({ queue, isDanger, queueFillRatio }) {
  const prevLengthRef = useRef(queue.length);
  const [newIds, setNewIds] = useState(new Set());

  useEffect(() => {
    const prev = prevLengthRef.current;
    if (queue.length > prev) {
      // New dots added
      const addedSlice = queue.slice(prev);
      const ids = new Set(addedSlice.map(s => s.id));
      setNewIds(ids);
      const t = setTimeout(() => setNewIds(new Set()), 500);
      prevLengthRef.current = queue.length;
      return () => clearTimeout(t);
    }
    prevLengthRef.current = queue.length;
  }, [queue]);

  const dots = Array.from({ length: MAX_QUEUE }, (_, i) => queue[i] ?? null);
  const overflowPct = Math.min(queueFillRatio * 100, 100);

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      {/* Legend */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3 text-xs text-white/50">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> 2pt
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-purple-500 inline-block" /> 3pt
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-yellow-400 inline-block" /> FT
          </span>
        </div>
        <span className={`font-dm-mono text-xs font-semibold ${isDanger ? 'text-red-400' : 'text-white/40'}`}>
          {queue.length}/{MAX_QUEUE}
        </span>
      </div>

      {/* Dots */}
      <div className="flex items-center justify-between gap-1 py-2">
        {dots.map((shot, i) =>
          shot ? (
            <QueueDot
              key={shot.id}
              shot={shot}
              isDanger={isDanger}
              isNew={newIds.has(shot.id)}
            />
          ) : (
            <EmptyDot key={i} isDanger={isDanger} />
          )
        )}
      </div>

      {/* Overflow bar */}
      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mt-1">
        <div
          className={`
            h-full rounded-full transition-all duration-500
            ${overflowPct >= 75 ? (overflowPct >= 92 ? 'bg-red-500 overflow-danger' : 'bg-orange-500') : 'bg-green-500'}
          `}
          style={{ width: `${overflowPct}%` }}
        />
      </div>
    </div>
  );
}

// Parabolic trajectory physics for basketball shot

export const GRAVITY = 1800; // px/s²
export const SHOT_DURATION = 0.85; // seconds

/**
 * Compute (x, y) position along parabolic arc at time t (0..1 normalized)
 */
export function getBallPosition(startX, startY, endX, endY, t) {
  const peakY = Math.min(startY, endY) - 140; // arc peak above the lower point
  // Use quadratic bezier-like approach
  const midX = (startX + endX) / 2;
  const mid1X = startX + (midX - startX) * 0.3;
  const mid1Y = peakY;

  // Parametric: blend start → peak → end
  if (t <= 0.5) {
    const s = t / 0.5;
    return {
      x: startX + (mid1X - startX) * s,
      y: startY + (mid1Y - startY) * s,
    };
  } else {
    const s = (t - 0.5) / 0.5;
    return {
      x: mid1X + (endX - mid1X) * s,
      y: mid1Y + (endY - mid1Y) * s,
    };
  }
}

/**
 * More physically correct parabolic arc
 */
export function getArcPoints(startX, startY, targetX, targetY, numPoints = 40) {
  const dx = targetX - startX;
  const dy = targetY - startY;
  const points = [];

  // Choose launch angle to create a nice arc
  const g = GRAVITY;
  const duration = SHOT_DURATION;

  const vx = dx / duration;
  const vy = (dy - 0.5 * (-g) * duration * duration) / duration;

  for (let i = 0; i <= numPoints; i++) {
    const t = (i / numPoints) * duration;
    const x = startX + vx * t;
    const y = startY + vy * t + 0.5 * (-g) * t * t;
    points.push({ x, y });
  }
  return points;
}

/**
 * Get ball position at normalized time t (0-1) along the arc
 */
export function getBallAtTime(startX, startY, targetX, targetY, t) {
  const dx = targetX - startX;
  const dy = targetY - startY;
  const g = GRAVITY;
  const duration = SHOT_DURATION;

  const vx = dx / duration;
  const vy = (dy - 0.5 * (-g) * duration * duration) / duration;

  const time = t * duration;
  return {
    x: startX + vx * time,
    y: startY + vy * time + 0.5 * (-g) * time * time,
  };
}

/**
 * Determine shot outcome based on aim and power values
 */
export function determineShotOutcome(aimValue, powerValue) {
  const aimSuccess = Math.abs(aimValue - 0.5) < 0.12;
  const powerSuccess = powerValue > 0.52 && powerValue < 0.72;

  if (aimSuccess && powerSuccess) {
    // In sweet spot — 15% random miss
    return Math.random() > 0.15 ? 'make' : 'miss';
  } else if (!aimSuccess && !powerSuccess) {
    // Both wrong — rare make
    return Math.random() < 0.04 ? 'make' : 'miss';
  } else {
    // One off — 8% random make
    return Math.random() < 0.08 ? 'make' : 'miss';
  }
}

/**
 * Determine where the ball lands relative to hoop for miss type
 */
export function getMissType(aimValue, powerValue) {
  if (powerValue <= 0.52) return 'short';
  if (powerValue >= 0.72) return 'long';
  if (aimValue < 0.38) return 'left';
  if (aimValue > 0.62) return 'right';
  return 'rim'; // hit rim
}

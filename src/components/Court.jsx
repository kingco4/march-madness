import { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { getBallAtTime, getArcPoints, SHOT_DURATION } from '../utils/physics';

const COURT_BG = '#C8913A';
const COURT_LINE = '#F5DFA0';
const HOOP_COLOR = '#E8571A';
const BALL_COLOR = '#E8571A';
const BALL_LINES = '#8B2500';

// Layout constants (relative to canvas width)
const PLAYER_X_RATIO = 0.18;
const HOOP_X_RATIO = 0.82;
const FLOOR_Y_RATIO = 0.78;
const HOOP_Y_RATIO = 0.38;

function drawCourt(ctx, W, H) {
  // Floor
  ctx.fillStyle = COURT_BG;
  ctx.fillRect(0, H * FLOOR_Y_RATIO, W, H * (1 - FLOOR_Y_RATIO));

  // Floor lines
  ctx.strokeStyle = COURT_LINE;
  ctx.lineWidth = 2;

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * FLOOR_Y_RATIO);
  ctx.lineTo(W * 0.5, H);
  ctx.stroke();

  // Three-point arc (simplified as arc on floor)
  ctx.beginPath();
  ctx.strokeStyle = COURT_LINE;
  ctx.lineWidth = 2;
  ctx.moveTo(W * HOOP_X_RATIO - 5, H * FLOOR_Y_RATIO);
  ctx.quadraticCurveTo(W * HOOP_X_RATIO - 80, H * FLOOR_Y_RATIO - 20, W * 0.5, H * FLOOR_Y_RATIO);
  ctx.stroke();

  // Lane lines
  ctx.strokeStyle = COURT_LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(W * 0.6, H * FLOOR_Y_RATIO, W * 0.22, H * 0.1);
  ctx.stroke();

  // Floor line at court edge
  ctx.beginPath();
  ctx.moveTo(0, H * FLOOR_Y_RATIO);
  ctx.lineTo(W, H * FLOOR_Y_RATIO);
  ctx.strokeStyle = COURT_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBackboard(ctx, W, H) {
  const bx = W * HOOP_X_RATIO + 32;
  const by = H * HOOP_Y_RATIO - 40;
  const bw = 10;
  const bh = 80;

  // Backboard pole
  ctx.fillStyle = '#888';
  ctx.fillRect(bx + 1, by + bh, 8, H * FLOOR_Y_RATIO - (by + bh));

  // Backboard
  ctx.fillStyle = 'rgba(200,220,255,0.85)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#aaa';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, bw, bh);

  // Inner square on backboard
  ctx.strokeStyle = '#E8571A';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 1, by + 25, 8, 28);
}

function drawHoop(ctx, W, H) {
  const hoopX = W * HOOP_X_RATIO;
  const hoopY = H * HOOP_Y_RATIO;
  const rimW = 28;

  // Net (simplified as lines)
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const nx = hoopX - rimW / 2 + (rimW / 5) * i;
    ctx.beginPath();
    ctx.moveTo(nx, hoopY + 2);
    ctx.lineTo(hoopX - rimW / 4 + (rimW / 2 / 4) * i, hoopY + 22);
    ctx.stroke();
  }

  // Rim
  ctx.beginPath();
  ctx.strokeStyle = HOOP_COLOR;
  ctx.lineWidth = 4;
  ctx.moveTo(hoopX - rimW / 2, hoopY);
  ctx.lineTo(hoopX + rimW / 2, hoopY);
  ctx.stroke();

  // Rim dots
  ctx.fillStyle = HOOP_COLOR;
  ctx.beginPath();
  ctx.arc(hoopX - rimW / 2, hoopY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hoopX + rimW / 2, hoopY, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, W, H) {
  const px = W * PLAYER_X_RATIO;
  const py = H * FLOOR_Y_RATIO;
  const scale = H * 0.0022;

  ctx.save();
  ctx.translate(px, py);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18 * scale * 6, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#2d1b69';
  ctx.beginPath();
  ctx.moveTo(-8 * scale, -5 * scale);
  ctx.lineTo(-12 * scale, -55 * scale);
  ctx.lineTo(-4 * scale, -55 * scale);
  ctx.lineTo(0, -15 * scale);
  ctx.lineTo(4 * scale, -55 * scale);
  ctx.lineTo(12 * scale, -55 * scale);
  ctx.lineTo(8 * scale, -5 * scale);
  ctx.fill();

  // Body / jersey
  ctx.fillStyle = '#E8571A';
  ctx.beginPath();
  ctx.moveTo(-14 * scale, -55 * scale);
  ctx.lineTo(-10 * scale, -100 * scale);
  ctx.lineTo(10 * scale, -100 * scale);
  ctx.lineTo(14 * scale, -55 * scale);
  ctx.closePath();
  ctx.fill();

  // Arms (shooting pose)
  ctx.strokeStyle = '#E8571A';
  ctx.lineWidth = 8 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10 * scale, -90 * scale);
  ctx.lineTo(22 * scale, -115 * scale);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#F5CBA7';
  ctx.beginPath();
  ctx.arc(0, -112 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBall(ctx, x, y, radius = 14, trail = []) {
  // Trail
  trail.forEach((pt, i) => {
    const alpha = (i / trail.length) * 0.3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius * (0.3 + 0.7 * (i / trail.length)), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 87, 26, ${alpha})`;
    ctx.fill();
  });

  // Ball
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, radius);
  grad.addColorStop(0, '#F08030');
  grad.addColorStop(1, '#A03010');
  ctx.fillStyle = grad;
  ctx.fill();

  // Seam lines
  ctx.strokeStyle = BALL_LINES;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - radius, y);
  ctx.lineTo(x + radius, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.6, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.6, Math.PI + 0.2, -0.2);
  ctx.stroke();
}

function drawPreviewArc(ctx, points, alpha = 0.4) {
  if (points.length < 2) return;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();
  ctx.restore();
}

const Court = forwardRef(function Court({ aimValue, animating, animProgress, missType, flashEffect }, ref) {
  const canvasRef = useRef(null);
  const trailRef = useRef([]);

  // Expose canvas dimensions to parent
  useImperativeHandle(ref, () => ({
    getLayout: () => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const W = canvas.width;
      const H = canvas.height;
      return {
        startX: W * PLAYER_X_RATIO + 22,
        startY: H * FLOOR_Y_RATIO - 90,
        targetX: W * HOOP_X_RATIO - 14,
        targetY: H * HOOP_Y_RATIO,
        W, H,
      };
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    // Aim offset from center (aimValue 0-1, center=0.5)
    const aimOffset = (aimValue - 0.5) * 40;

    const startX = W * PLAYER_X_RATIO + 22;
    const startY = H * FLOOR_Y_RATIO - 90;
    const targetX = W * HOOP_X_RATIO - 14 + aimOffset;
    const targetY = H * HOOP_Y_RATIO;

    ctx.clearRect(0, 0, W, H);

    // Draw court, player, hoop
    drawCourt(ctx, W, H);
    drawBackboard(ctx, W, H);
    drawHoop(ctx, W, H);
    drawPlayer(ctx, W, H);

    // Flash overlay
    if (flashEffect) {
      ctx.fillStyle = flashEffect === 'make'
        ? 'rgba(34,197,94,0.18)'
        : 'rgba(239,68,68,0.18)';
      ctx.fillRect(0, 0, W, H);
    }

    // Preview arc (only when not animating)
    if (!animating) {
      const previewPoints = getArcPoints(startX, startY, targetX, targetY, 30);
      drawPreviewArc(ctx, previewPoints, 0.35);
    }

    // Ball animation
    if (animating) {
      const realTargetX = W * HOOP_X_RATIO - 14 + aimOffset;
      const pos = getBallAtTime(startX, startY, realTargetX, targetY, animProgress);

      // Update trail
      trailRef.current = [...trailRef.current, { x: pos.x, y: pos.y }].slice(-8);
      drawBall(ctx, pos.x, pos.y, 14, trailRef.current);

      // Draw hoop on top of ball trail
      drawHoop(ctx, W, H);
    } else {
      trailRef.current = [];
      // Draw ball at player position
      drawBall(ctx, startX, startY - 20, 14, []);
    }
  }, [aimValue, animating, animProgress, flashEffect]);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl"
      style={{ background: 'linear-gradient(180deg, #2A0D5E 0%, #1a0a3e 60%, #0a0520 100%)' }}>
      <canvas
        ref={canvasRef}
        width={600}
        height={340}
        className="w-full h-auto block"
        style={{ maxHeight: '340px' }}
      />
    </div>
  );
});

export default Court;

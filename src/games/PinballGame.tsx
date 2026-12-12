import { useEffect, useRef, useState } from 'react';
import { submitScore } from '../lib/scores';

const W = 480;
const H = 640;
const BALL_R = 9;

interface Bumper {
  x: number;
  y: number;
  r: number;
  flash: number;
}
interface Target {
  x: number;
  y: number;
  w: number;
  h: number;
  hit: boolean;
}
interface Slingshot {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PState {
  ball: { x: number; y: number; vx: number; vy: number; active: boolean; ready: boolean };
  bumpers: Bumper[];
  targets: Target[];
  slingshots: Slingshot[];
  score: number;
  over: boolean;
  tilt: number;
  plunger: number; // 0..1 charge
  holding: boolean;
}

function initState(): PState {
  return {
    ball: { x: W - 36, y: H - 80, vx: 0, vy: 0, active: false, ready: true },
    bumpers: [
      { x: W * 0.38, y: 130, r: 22, flash: 0 },
      { x: W * 0.62, y: 130, r: 22, flash: 0 },
      { x: W * 0.5, y: 205, r: 22, flash: 0 },
    ],
    targets: Array.from({ length: 4 }, (_, i) => ({
      x: 70 + i * 80,
      y: 320,
      w: 46,
      h: 14,
      hit: false,
    })),
    slingshots: [
      { x: 40, y: 520, w: 60, h: 34 },
      { x: W - 100, y: 520, w: 60, h: 34 },
    ],
    score: 0,
    over: false,
    tilt: 0,
    plunger: 0,
    holding: false,
  };
}

function allTargetsDown(s: PState): boolean {
  return s.targets.every((t) => t.hit);
}

export default function PinballGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'lost'>('playing');
  const [scoreName, setScoreName] = useState('Player');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const st = useRef<PState>(initState());

  const launch = (power: number) => {
    const s = st.current;
    if (!s.ball.ready || s.ball.active || s.over) return;
    s.ball.vy = -(12 + power * 14);
    s.ball.vx = -0.4;
    s.ball.active = true;
    s.ball.ready = false;
  };

  const doSubmit = () => {
    if (scoreSubmitted) return;
    submitScore({ name: scoreName.trim() || 'Player', score: st.current.score, game: 'pinball', date: new Date().toISOString().slice(0, 10) });
    setScoreSubmitted(true);
  };

  // input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = st.current;
      if (s.over) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') s.tilt = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd') s.tilt = 1;
      else if (e.key === ' ' || e.key === 'p') {
        e.preventDefault();
        s.holding = true;
      }
    };
    const offKey = (e: KeyboardEvent) => {
      const s = st.current;
      if (e.key === 'ArrowLeft' || e.key === 'a') s.tilt = 0;
      if (e.key === 'ArrowRight' || e.key === 'd') s.tilt = 0;
      if ((e.key === ' ' || e.key === 'p') && s.holding) {
        launch(s.plunger);
        s.holding = false;
        s.plunger = 0;
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', offKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', offKey);
    };
  }, []);

  // physics loop
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const s = st.current;
      // plunger charge
      if (s.holding && !s.ball.active) s.plunger = Math.min(1, s.plunger + 0.035);

      if (s.ball.active) {
        const b = s.ball;
        const g = 0.16;
        b.vy += g;
        // tilt steers the ball horizontally
        b.vx += s.tilt * 0.06;
        // friction
        b.vx *= 0.998;
        b.vy *= 0.998;
        b.x += b.vx;
        b.y += b.vy;

        // walls: left, right, top dome
        const minX = BALL_R + 14;
        const maxX = W - BALL_R - 12;
        if (b.x < minX) {
          b.x = minX;
          b.vx = Math.abs(b.vx) * 0.85;
        }
        if (b.x > maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx) * 0.85;
        }
        if (b.y < BALL_R + 12) {
          b.y = BALL_R + 12;
          b.vy = Math.abs(b.vy) * 0.85;
        }
        // top dome: reflect inward, curve ball toward center
        const archY = 90;
        if (b.y < archY && b.vy < 0) {
          b.vy = Math.abs(b.vy) * 0.6 + 1.2;
          b.vx += (W / 2 - b.x) * 0.002;
        }

        // bumpers
        for (const bp of s.bumpers) {
          const dx = b.x - bp.x;
          const dy = b.y - bp.y;
          const d = Math.hypot(dx, dy);
          const min = BALL_R + bp.r;
          if (d < min && d > 0) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = bp.x + nx * min;
            b.y = bp.y + ny * min;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 1.7 * dot * nx) * 1.15;
            b.vy = (b.vy - 1.7 * dot * ny) * 1.15;
            bp.flash = 8;
            s.score += 50;
          }
          if (bp.flash > 0) bp.flash--;
        }

        // slingshots (angled kick)
        for (const sl of s.slingshots) {
          if (
            b.x > sl.x &&
            b.x < sl.x + sl.w &&
            b.y > sl.y &&
            b.y < sl.y + sl.h &&
            (sl.x > W / 2 ? b.vx > 0 : b.vx < 0)
          ) {
            b.vx = (sl.x > W / 2 ? -1 : 1) * Math.abs(b.vx) * 1.5 + (sl.x > W / 2 ? -3 : 3);
            b.vy = -3;
            s.score += 100;
          }
        }

        // targets
        for (const t of s.targets) {
          if (
            t.hit === false &&
            b.x > t.x - BALL_R &&
            b.x < t.x + t.w + BALL_R &&
            b.y > t.y - BALL_R &&
            b.y < t.y + t.h + BALL_R
          ) {
            t.hit = true;
            s.score += 500;
            b.vy = -Math.max(3, Math.abs(b.vy));
          }
        }
        // bonus when all targets down → refill
        if (allTargetsDown(s)) {
          s.score += 1000;
          for (const t of s.targets) t.hit = false;
        }

        // drain
        if (b.y > H - BALL_R - 6) {
          // ball fell into the drain → game over
          s.ball.active = false;
          s.ball.ready = true;
          s.ball.x = W - 36;
          s.ball.y = H - 80;
          s.ball.vx = 0;
          s.ball.vy = 0;
          s.over = true;
          setStatus('lost');
        }
        setScore(s.score);
      }

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  // render
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    const draw = () => {
      const s = st.current;
      // bg
      ctx.fillStyle = '#1a0b2e';
      ctx.fillRect(0, 0, W, H);
      // playfield rails
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 12, W - 28, H - 24);
      // lane guide
      ctx.beginPath();
      ctx.moveTo(W - 26, H - 200);
      ctx.lineTo(W - 10, H - 10);
      ctx.stroke();

      // plunger
      const b = s.ball;
      if (b.ready && !b.active) {
        const top = H - 40 - s.plunger * 60;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x - 10, top, 20, H - 20 - top);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(b.x, top, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // bumpers
      for (const bp of s.bumpers) {
        ctx.fillStyle = bp.flash > 0 ? '#fde047' : '#dc2626';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, bp.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // targets
      for (const t of s.targets) {
        ctx.fillStyle = t.hit ? '#334155' : '#22c55e';
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x, t.y, t.w, t.h);
      }

      // slingshots
      for (const sl of s.slingshots) {
        ctx.fillStyle = '#8b5cf6';
        ctx.beginPath();
        if (sl.x < W / 2) {
          ctx.moveTo(sl.x, sl.y);
          ctx.lineTo(sl.x + sl.w, sl.y);
          ctx.lineTo(sl.x + sl.w, sl.y + sl.h);
          ctx.closePath();
        } else {
          ctx.moveTo(sl.x + sl.w, sl.y);
          ctx.lineTo(sl.x, sl.y);
          ctx.lineTo(sl.x, sl.y + sl.h);
          ctx.closePath();
        }
        ctx.fill();
      }

      // ball
      if (b.active || b.ready) {
        const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, BALL_R);
        g.addColorStop(0, '#fff');
        g.addColorStop(1, '#94a3b8');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  const restart = () => {
    st.current = initState();
    setScore(0);
    setScoreSubmitted(false);
    setStatus('playing');
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-lg font-bold">Score: {score}</div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="rounded-lg border-2 border-amber-700"
        />
        {status === 'lost' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 rounded-lg">
            <h2 className="text-3xl font-extrabold text-amber-400">BALL LOST</h2>
            <p className="text-lg text-gray-300">Final score: {score}</p>
            {scoreSubmitted ? (
              <p className="text-sm text-emerald-400">Score submitted ✓</p>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  value={scoreName}
                  onChange={(e) => setScoreName(e.target.value)}
                  maxLength={16}
                  className="w-44 rounded bg-gray-800 px-3 py-1.5 text-center text-sm text-white border border-gray-600 focus:outline-none focus:border-amber-400"
                  placeholder="Your name"
                />
                <button
                  onClick={doSubmit}
                  className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-500"
                >
                  Submit
                </button>
              </div>
            )}
            <button
              onClick={restart}
              className="rounded bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-500"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-gray-400">
        Hold Space (or P) to charge the plunger, release to launch. ←/→ or A/D to tilt the flippers…
        actually: use ←/→ to steer the ball, bumpers + targets score points. Miss the lane and the
        ball drains!
      </p>
    </div>
  );
}

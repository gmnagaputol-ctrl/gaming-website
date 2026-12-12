import { useEffect, useRef, useState } from 'react';
import { submitScore } from '../lib/scores';

const COLS = 11;
const ROWS = 11;
const CELL = 40;
const W = COLS * CELL;
const H = ROWS * CELL;

// row 0: goal pads | rows 1-4: road | rows 5-8: water (logs + turtles) | row 10: start bank
const GOAL_PADS = [1, 3, 5, 7, 9];

interface Car {
  x: number; // px
  row: number;
  speed: number;
  w: number;
  color: string;
}
interface Log {
  x: number;
  row: number;
  speed: number;
  len: number;
}
interface Turtle {
  x: number;
  row: number;
  speed: number;
}

function initTraffic(): { cars: Car[]; logs: Log[]; turtles: Turtle[] } {
  const carRows = [
    { row: 1, speed: 2.2, dir: 1 },
    { row: 2, speed: 1.6, dir: -1 },
    { row: 3, speed: 2.8, dir: 1 },
    { row: 4, speed: 1.9, dir: -1 },
  ];
  const cars: Car[] = [];
  const colors = ['#f87171', '#fbbf24', '#a78bfa', '#34d399', '#f472b6'];
  for (const cr of carRows) {
    const count = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      cars.push({
        x: (i * W) / count + Math.random() * 20,
        row: cr.row,
        speed: cr.speed * cr.dir,
        w: CELL * 1.6,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }
  const logRows = [5, 6, 7, 8];
  const logs: Log[] = [];
  for (const r of logRows) {
    const count = 3;
    for (let i = 0; i < count; i++) {
      logs.push({
        x: (i * W) / count,
        row: r,
        speed: (r % 2 === 0 ? 1 : -1) * (1.2 + Math.random() * 0.8),
        len: CELL * 2.4,
      });
    }
  }
  const turtles: Turtle[] = [];
  for (let i = 0; i < 4; i++) {
    turtles.push({
      x: Math.random() * W,
      row: 5 + Math.floor(Math.random() * 4),
      speed: 0.35,
    });
  }
  return { cars, logs, turtles };
}

export default function FroggerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [status, setStatus] = useState<'playing' | 'lost'>('playing');
  const [scoreName, setScoreName] = useState('Player');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const state = useRef({
    frog: { x: 5 * CELL, y: 10 * CELL },
    cars: [] as Car[],
    logs: [] as Log[],
    turtles: [] as Turtle[],
    lives: 5,
    score: 0,
    over: false,
    respawnTimer: 0,
  });

  const reset = () => {
    const t = initTraffic();
    state.current.cars = t.cars;
    state.current.logs = t.logs;
    state.current.turtles = t.turtles;
    state.current.frog = { x: 5 * CELL, y: 10 * CELL };
  };
  useEffect(reset, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      if (s.over) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')
        e.preventDefault();
      if (s.respawnTimer > 0) return;
      const f = s.frog;
      if (e.key === 'ArrowLeft') f.x = Math.max(0, f.x - CELL);
      if (e.key === 'ArrowRight') f.x = Math.min(W - CELL, f.x + CELL);
      if (e.key === 'ArrowUp') f.y = Math.max(0, f.y - CELL);
      if (e.key === 'ArrowDown') f.y = Math.min(H - CELL, f.y + CELL);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const s = state.current;
      // move traffic
      for (const c of s.cars) {
        c.x += c.speed;
        if (c.x > W + 10) c.x = -c.w;
        if (c.x + c.w < 0) c.x = W;
      }
      for (const l of s.logs) {
        l.x += l.speed;
        if (l.speed > 0 && l.x > W) l.x = -l.len;
        if (l.speed < 0 && l.x + l.len < 0) l.x = W;
      }
      for (const t of s.turtles) {
        t.x += t.speed;
        if (t.x > W) t.x = 0;
        if (t.x < 0) t.x = W;
      }

      if (s.over) return;
      if (s.respawnTimer > 0) {
        s.respawnTimer--;
        if (s.respawnTimer === 0) s.frog = { x: 5 * CELL, y: 10 * CELL };
        setScore(s.score);
        return;
      }

      const f = s.frog;
      const fx = f.x + CELL / 2;
      const fy = f.y + CELL / 2;
      let lost = false;

      // goal pads
      if (f.y === 0) {
        const reached = GOAL_PADS.some(
          (p) => Math.abs(p * CELL + CELL / 2 - fx) < CELL * 0.6 && f.y === 0
        );
        if (reached) {
          s.score += 100;
          s.respawnTimer = 45;
          setScore(s.score);
          return;
        }
      }

      // cars
      if (f.y >= 1 * CELL && f.y <= 4 * CELL) {
        for (const c of s.cars) {
          if (
            fx > c.x + 6 &&
            fx < c.x + c.w - 6 &&
            fy > c.row * CELL + 6 &&
            fy < c.row * CELL + CELL - 6
          ) {
            lost = true;
            break;
          }
        }
      }
      // water rows: drown unless on log or turtle
      if (!lost && f.y >= 5 * CELL && f.y <= 8 * CELL) {
        let safe = false;
        for (const l of s.logs) {
          if (
            l.row * CELL === f.y &&
            fx > l.x + 4 &&
            fx < l.x + l.len - 4
          ) {
            safe = true;
            f.x += l.speed;
            break;
          }
        }
        for (const t of s.turtles) {
          if (
            t.row * CELL === f.y &&
            fx > t.x - CELL / 2 + 4 &&
            fx < t.x + CELL / 2 - 4
          ) {
            safe = true;
            break;
          }
        }
        if (!safe || f.x < -CELL || f.x > W) lost = true;
      }

      if (lost) {
        s.lives--;
        setLives(s.lives);
        if (s.lives <= 0) {
          s.over = true;
          setStatus('lost');
        } else {
          s.respawnTimer = 45;
        }
      }
      setScore(s.score);
    }, 30);
    return () => clearInterval(id);
  }, [status === 'playing']);

  // render
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    const draw = () => {
      const s = state.current;
      ctx.clearRect(0, 0, W, H);
      // rows
      for (let r = 0; r < ROWS; r++) {
        ctx.fillStyle =
          r === 0 ? '#14532d' : r <= 4 ? '#1f2937' : r <= 8 ? '#1e3a8a' : '#14532d';
        ctx.fillRect(0, r * CELL, W, CELL);
      }
      // goal pads
      for (const p of GOAL_PADS) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(p * CELL + CELL / 2, CELL / 2, CELL / 2 - 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.font = '16px sans-serif';
        ctx.fillText('🐸', p * CELL + CELL / 2 - 8, CELL / 2 + 5);
      }
      // cars
      for (const car of s.cars) {
        ctx.fillStyle = car.color;
        ctx.beginPath();
        ctx.roundRect(car.x, car.row * CELL + 4, car.w, CELL - 8, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath();
        ctx.roundRect(car.x + car.w * 0.25, car.row * CELL + 8, car.w * 0.5, CELL - 16, 4);
        ctx.fill();
      }
      // logs
      for (const l of s.logs) {
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.roundRect(l.x, l.row * CELL + 6, l.len, CELL - 12, 10);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          const lx = l.x + (l.len / 4) * i;
          ctx.beginPath();
          ctx.moveTo(lx, l.row * CELL + 6);
          ctx.lineTo(lx, l.row * CELL + CELL - 6);
          ctx.stroke();
        }
      }
      // turtles
      for (const t of s.turtles) {
        ctx.font = '20px sans-serif';
        ctx.fillText('🐢', t.x, t.row * CELL + CELL - 10);
      }
      // frog
      if (!(s.respawnTimer > 0 && s.respawnTimer % 10 < 5)) {
        ctx.font = '26px sans-serif';
        ctx.fillText('🐸', s.frog.x + 6, s.frog.y + CELL - 8);
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  const restart = () => {
    const s = state.current;
    s.lives = 5;
    s.score = 0;
    s.over = false;
    s.respawnTimer = 0;
    reset();
    setLives(5);
    setScore(0);
    setScoreSubmitted(false);
    setStatus('playing');
  };

  useEffect(() => {
    if (status === 'lost' && !scoreSubmitted) {
      submitScore({ name: scoreName.trim() || 'Player', score, game: 'frogger', date: new Date().toISOString().slice(0, 10) });
      setScoreSubmitted(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-6 text-lg font-bold">
        <span>Score: {score}</span>
        <span className="text-emerald-400">
          {'🐸'.repeat(Math.max(0, lives))}
        </span>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="rounded-lg border-2 border-emerald-800 bg-[#0f172a]"
        />
        {status === 'lost' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 rounded-lg">
            <h2 className="text-3xl font-extrabold text-rose-400">GAME OVER</h2>
            <p className="text-lg text-gray-300">Final score: {score}</p>
            {scoreSubmitted ? (
              <p className="text-sm text-emerald-400">Score submitted ✓</p>
            ) : (
              <input
                value={scoreName}
                onChange={(e) => setScoreName(e.target.value)}
                maxLength={16}
                className="w-44 rounded bg-gray-800 px-3 py-1.5 text-center text-sm text-white border border-gray-600 focus:outline-none focus:border-emerald-400"
                placeholder="Your name"
              />
            )}
            <button
              onClick={restart}
              className="rounded bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-500"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-gray-400">
        Arrow keys to move. Ride the logs, dodge the cars, reach a frog pad!
      </p>
    </div>
  );
}

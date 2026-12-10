import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const W = 800;
const H = 500;
const BALL = 10;
const PADDLE_W = 110;
const PADDLE_H = 14;
const PADDLE_Y = H - 24;
const TICK_MS = 16;
const ROWS = 5;
const COLS = 10;
const MARGIN = 10;
const BRICK_H = 26;
const TOP_OFFSET = 50;

type Brick = { x: number; y: number; w: number; h: number; color: string; alive: boolean };
type PowerUp = { x: number; y: number; vy: number; active: boolean };

const COLORS = ['#f0455c', '#ff8c42', '#ffd166', '#38e07a', '#4cc9f0'];

function buildBricks(): Brick[] {
  const brickW = (W - MARGIN * 2 - (COLS - 1) * 4) / COLS;
  const bricks: Brick[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: MARGIN + c * (brickW + 4),
        y: TOP_OFFSET + r * (BRICK_H + 4),
        w: brickW,
        h: BRICK_H,
        color: COLORS[r],
        alive: true,
      });
    }
  }
  return bricks;
}

export default function BreakoutGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  const state = useRef({
    paddleX: W / 2 - PADDLE_W / 2,
    ball: { x: W / 2, y: H - 60, vx: 4, vy: -4 },
    bricks: buildBricks(),
    powerUps: [] as PowerUp[],
    score: 0,
    lives: 3,
    over: false,
    paused: false,
    keys: { left: false, right: false },
  });
  const savedRef = useRef(false);

  const resetMatch = () => {
    const s = state.current;
    s.paddleX = W / 2 - PADDLE_W / 2;
    s.ball = { x: W / 2, y: H - 60, vx: 4, vy: -4 };
    s.bricks = buildBricks();
    s.powerUps = [];
    s.score = 0;
    s.lives = 3;
    s.over = false;
    s.paused = false;
    setScore(0);
    setLives(3);
    setGameOver(false);
    setPaused(false);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = state.current;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        s.keys.left = true;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        s.keys.right = true;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (s.over) {
          resetMatch();
          savedRef.current = false;
        } else {
          s.paused = !s.paused;
          setPaused(s.paused);
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') state.current.keys.left = false;
      if (e.key === 'ArrowRight') state.current.keys.right = false;
    };
    document.addEventListener('keydown', down);
    document.addEventListener('keyup', up);
    return () => {
      document.removeEventListener('keydown', down);
      document.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const s = state.current;
      if (s.paused || s.over) return;

      const speed = 9;
      if (s.keys.left) s.paddleX -= speed;
      if (s.keys.right) s.paddleX += speed;
      s.paddleX = Math.max(0, Math.min(s.paddleX, W - PADDLE_W));

      const b = s.ball;
      b.x += b.vx;
      b.y += b.vy;

      // Walls
      if (b.x < 0) {
        b.x = 0;
        b.vx = Math.abs(b.vx);
      } else if (b.x > W - BALL) {
        b.x = W - BALL;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < 0) {
        b.y = 0;
        b.vy = Math.abs(b.vy);
      }

      // Paddle
      if (
        b.vy > 0 &&
        b.y + BALL >= PADDLE_Y &&
        b.y + BALL <= PADDLE_Y + PADDLE_H + 6 &&
        b.x + BALL >= s.paddleX &&
        b.x <= s.paddleX + PADDLE_W
      ) {
        const rel = (b.x + BALL / 2 - (s.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
        b.vy = -Math.abs(b.vy) - 0.5;
        b.vx = rel * 6;
        b.y = PADDLE_Y - BALL;
      }

      // Bricks
      for (const brick of s.bricks) {
        if (!brick.alive) continue;
        if (
          b.x + BALL > brick.x &&
          b.x < brick.x + brick.w &&
          b.y + BALL > brick.y &&
          b.y < brick.y + brick.h
        ) {
          brick.alive = false;
          s.score += 10;
          setScore(s.score);
          const fromTop = b.y + BALL / 2 < brick.y + brick.h / 2;
          b.vy = fromTop ? Math.abs(b.vy) : -Math.abs(b.vy);
          if (Math.random() < 0.08) {
            s.powerUps.push({
              x: brick.x + brick.w / 2,
              y: brick.y + brick.h / 2,
              vy: 2.5,
              active: true,
            });
          }
          break;
        }
      }

      // Power-ups falling
      for (const p of s.powerUps) {
        if (!p.active) continue;
        p.y += p.vy;
        if (
          p.y > PADDLE_Y - 6 &&
          p.y < PADDLE_Y + PADDLE_H + 10 &&
          p.x > s.paddleX - 10 &&
          p.x < s.paddleX + PADDLE_W + 10
        ) {
          p.active = false;
          s.score += 50;
          s.lives = Math.min(s.lives + 1, 5);
          setScore(s.score);
          setLives(s.lives);
        }
      }
      s.powerUps = s.powerUps.filter((p) => p.active && p.y < H + 20);

      // Ball lost
      if (b.y > H + BALL) {
        s.lives -= 1;
        setLives(s.lives);
        if (s.lives <= 0) {
          s.over = true;
          setGameOver(true);
          if (!savedRef.current) {
            submitScore({
              name: 'Player',
              score: s.score,
              game: 'breakout',
              date: new Date().toISOString().slice(0, 10),
            });
            savedRef.current = true;
          }
        } else {
          b.x = W / 2;
          b.y = H - 60;
          b.vx = 4;
          b.vy = -4;
          s.paddleX = W / 2 - PADDLE_W / 2;
        }
      }

      // Level complete
      if (!s.bricks.some((brick) => brick.alive)) {
        s.score += 1000;
        setScore(s.score);
        s.bricks = buildBricks();
        const boost = Math.abs(b.vx) + 1;
        b.vx = b.vx > 0 ? boost : -boost;
        b.vy = Math.min(Math.abs(b.vy) + 0.5, 9);
        if (b.vy > 0) b.vy = -b.vy;
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = state.current;
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, W, H);

    for (const brick of s.bricks) {
      if (!brick.alive) continue;
      ctx.fillStyle = brick.color;
      ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
    }

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(s.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.ball.x, s.ball.y, BALL, BALL);

    for (const p of s.powerUps) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0f1e';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+', p.x, p.y + 4);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText(`SCORE ${s.score}`, 12, 28);

    if (s.paused && !s.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#facc15';
      ctx.font = '30px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, H / 2);
      ctx.textAlign = 'left';
    }

    if (s.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f0455c';
      ctx.font = '34px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', W / 2, H / 2 - 12);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '16px "Courier New", monospace';
      ctx.fillText(`Final score: ${s.score} — press SPACE to restart`, W / 2, H / 2 + 24);
      ctx.textAlign = 'left';
    }
  }, [score, lives, gameOver, paused]);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-fuchsia-400 mb-4">BREAKOUT</h1>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="rounded-lg border border-gray-700 bg-[#0a0f1e] max-w-full"
        aria-label="Breakout game board"
      />
      <div className="flex gap-8 mt-3 font-display text-sm">
        <span>
          Score: <span className="text-cyan-300">{score}</span>
        </span>
        <span>
          Lives: <span className="text-yellow-400">{lives}</span>
        </span>
      </div>
      <p className="text-gray-500 text-sm mt-3">
        Arrow keys to move · Space to pause / restart · Catch the yellow power-ups
      </p>
      <Link
        to="/"
        className="mt-4 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}

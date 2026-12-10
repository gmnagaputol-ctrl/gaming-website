import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const W = 800;
const H = 400;
const PADDLE_W = 12;
const PADDLE_H = 80;
const BALL = 12;
const TICK_MS = 16;
const WIN_SCORE = 5;

type BallState = { x: number; y: number; vx: number; vy: number };

const centerBall = (): BallState => ({
  x: W / 2,
  y: H / 2,
  vx: 4.5,
  vy: 3,
});

export default function PongGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  const state = useRef({
    p1: H / 2 - PADDLE_H / 2,
    p2: H / 2 - PADDLE_H / 2,
    ball: centerBall(),
    s1: 0,
    s2: 0,
    over: false,
    paused: false,
    keys: { w: false, s: false },
  });
  const savedRef = useRef(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 's') {
        e.preventDefault();
        state.current.keys[k] = true;
      }
      if (e.key === ' ') {
        e.preventDefault();
        const s = state.current;
        if (s.over) {
          s.p1 = H / 2 - PADDLE_H / 2;
          s.p2 = H / 2 - PADDLE_H / 2;
          s.ball = centerBall();
          s.s1 = 0;
          s.s2 = 0;
          s.over = false;
          s.paused = false;
          setP1Score(0);
          setP2Score(0);
          setGameOver(false);
          setPaused(false);
          savedRef.current = false;
        } else {
          s.paused = !s.paused;
          setPaused(s.paused);
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 's') state.current.keys[k] = false;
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

      // Player paddle
      if (s.keys.w) s.p1 -= 7;
      if (s.keys.s) s.p1 += 7;
      s.p1 = Math.max(0, Math.min(s.p1, H - PADDLE_H));

      // AI paddle: track the ball with capped speed
      const aiSpeed = 4.2;
      const aiCenter = s.p2 + PADDLE_H / 2;
      const target = s.ball.y + BALL / 2;
      if (target > aiCenter + 10) s.p2 += aiSpeed;
      else if (target < aiCenter - 10) s.p2 -= aiSpeed;
      s.p2 = Math.max(0, Math.min(s.p2, H - PADDLE_H));

      const b = s.ball;
      b.x += b.vx;
      b.y += b.vy;

      // Top / bottom walls
      if (b.y < 0) {
        b.y = 0;
        b.vy = Math.abs(b.vy);
      } else if (b.y > H - BALL) {
        b.y = H - BALL;
        b.vy = -Math.abs(b.vy);
      }

      // Paddle collisions
      const hitPaddle = (px: number, paddleTop: number, dir: 1 | -1) => {
        if (
          (dir === 1 && b.x <= PADDLE_W + 2 && b.x >= 0 &&
            b.y + BALL >= paddleTop && b.y <= paddleTop + PADDLE_H) ||
          (dir === -1 && b.x + BALL >= W - PADDLE_W - 2 && b.x + BALL <= W &&
            b.y + BALL >= paddleTop && b.y <= paddleTop + PADDLE_H)
        ) {
          const rel = (b.y + BALL / 2 - (paddleTop + PADDLE_H / 2)) / (PADDLE_H / 2);
          b.vx = dir * -Math.abs(b.vx);
          b.vy = rel * 6;
        }
      };
      hitPaddle(PADDLE_W, s.p1, 1);
      hitPaddle(W - PADDLE_W, s.p2, -1);

      // Scoring
      if (b.x < -BALL) {
        s.s2 += 1;
        setP2Score(s.s2);
        s.ball = centerBall();
        if (s.s2 >= WIN_SCORE) endRound(2);
      } else if (b.x > W + BALL) {
        s.s1 += 1;
        setP1Score(s.s1);
        s.ball = centerBall();
        if (s.s1 >= WIN_SCORE) endRound(1);
      }

      function endRound(winner: 1 | 2) {
        s.over = true;
        setGameOver(true);
        if (!savedRef.current) {
          submitScore({
            name: winner === 1 ? 'Player' : 'CPU',
            score: winner === 1 ? WIN_SCORE * 10 : 0,
            game: 'pong',
            date: new Date().toISOString().slice(0, 10),
          });
          savedRef.current = true;
        }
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

    // Net
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paddles
    ctx.fillStyle = '#38e07a';
    ctx.fillRect(0, s.p1, PADDLE_W, PADDLE_H);
    ctx.fillStyle = '#f0455c';
    ctx.fillRect(W - PADDLE_W, s.p2, PADDLE_W, PADDLE_H);

    // Ball
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.ball.x, s.ball.y, BALL, BALL);

    // Scores
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '40px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(s.s1), W / 4, 52);
    ctx.fillText(String(s.s2), (3 * W) / 4, 52);

    if (s.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = s.s1 > s.s2 ? '#38e07a' : '#f0455c';
      ctx.font = '30px "Courier New", monospace';
      ctx.fillText(s.s1 > s.s2 ? 'YOU WIN!' : 'CPU WINS', W / 2, H / 2 - 8);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '16px "Courier New", monospace';
      ctx.fillText('Press SPACE to play again', W / 2, H / 2 + 28);
      ctx.textAlign = 'left';
    } else if (s.paused) {
      ctx.fillStyle = '#facc15';
      ctx.font = '28px "Courier New", monospace';
      ctx.fillText('PAUSED', W / 2, H / 2);
      ctx.textAlign = 'left';
    }
  }, [p1Score, p2Score, gameOver, paused]);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-sky-400 mb-4">PONG</h1>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="rounded-lg border border-gray-700 bg-[#0a0f1e] max-w-full"
        aria-label="Pong game board"
      />
      <div className="flex gap-8 mt-3 font-display text-sm">
        <span>
          You: <span className="text-green-400">{p1Score}</span>
        </span>
        <span>
          CPU: <span className="text-red-400">{p2Score}</span>
        </span>
      </div>
      <p className="text-gray-500 text-sm mt-3">
        W / S to move · Space to pause / restart · First to {WIN_SCORE} wins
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

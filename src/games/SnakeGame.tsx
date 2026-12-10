import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const GRID = 20;
const COLS = 20;
const ROWS = 20;
const CANVAS_W = COLS * GRID;
const CANVAS_H = ROWS * GRID;
const TICK_MS = 110;

type Point = { x: number; y: number };
type Dir = { x: number; y: number };

const startSnake = (): Point[] => [
  { x: 8, y: 10 },
  { x: 7, y: 10 },
  { x: 6, y: 10 },
];

function randomFood(snake: Point[]): Point {
  let p: Point;
  do {
    p = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  const state = useRef({
    snake: startSnake(),
    food: randomFood(startSnake()),
    dir: { x: 1, y: 0 } as Dir,
    queuedDir: { x: 1, y: 0 } as Dir,
    score: 0,
    over: false,
    paused: false,
  });
  const savedRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      const dirs: Record<string, Dir> = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
      };
      const next = dirs[e.key];
      if (next) {
        e.preventDefault();
        if (next.x !== -s.dir.x || next.y !== -s.dir.y) s.queuedDir = next;
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (s.over) {
          s.snake = startSnake();
          s.food = randomFood(s.snake);
          s.dir = { x: 1, y: 0 };
          s.queuedDir = { x: 1, y: 0 };
          s.score = 0;
          s.over = false;
          s.paused = false;
          setScore(0);
          setGameOver(false);
          setPaused(false);
          savedRef.current = false;
        } else {
          s.paused = !s.paused;
          setPaused(s.paused);
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const s = state.current;
      if (s.paused || s.over) return;

      s.dir = s.queuedDir;
      const head = {
        x: s.snake[0].x + s.dir.x,
        y: s.snake[0].y + s.dir.y,
      };

      const hitWall =
        head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
      const hitSelf = s.snake.some((seg) => seg.x === head.x && seg.y === head.y);

      if (hitWall || hitSelf) {
        s.over = true;
        setGameOver(true);
        if (!savedRef.current) {
          if (s.score > 0) {
            submitScore({
              name: 'Player',
              score: s.score,
              game: 'snake',
              date: new Date().toISOString().slice(0, 10),
            });
          }
          savedRef.current = true;
        }
        return;
      }

      s.snake = [head, ...s.snake];
      if (head.x === s.food.x && head.y === s.food.y) {
        s.score += 1;
        s.food = randomFood(s.snake);
        setScore(s.score);
      } else {
        s.snake.pop();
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
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = '#ff4757';
    ctx.fillRect(
      s.food.x * GRID + 2,
      s.food.y * GRID + 2,
      GRID - 4,
      GRID - 4
    );

    s.snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#38e07a' : '#1f9d57';
      ctx.fillRect(seg.x * GRID + 1, seg.y * GRID + 1, GRID - 2, GRID - 2);
    });

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText(`SCORE ${s.score}`, 10, 24);

    if (s.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = '#ff4757';
      ctx.font = '28px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', CANVAS_W / 2, CANVAS_H / 2 - 10);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '16px "Courier New", monospace';
      ctx.fillText('Press SPACE to play again', CANVAS_W / 2, CANVAS_H / 2 + 24);
      ctx.textAlign = 'left';
    } else if (s.paused) {
      ctx.fillStyle = '#facc15';
      ctx.font = '28px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2);
      ctx.textAlign = 'left';
    }
  }, [score, gameOver, paused]);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-green-400 mb-4">SNAKE</h1>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="rounded-lg border border-gray-700 bg-[#0a0f1e]"
        aria-label="Snake game board"
      />
      <div className="flex gap-8 mt-3 font-display text-sm">
        <span>
          Score: <span className="text-green-400">{score}</span>
        </span>
        {gameOver && <span className="text-red-400">Game Over</span>}
        {paused && !gameOver && <span className="text-yellow-400">Paused</span>}
      </div>
      <p className="text-gray-500 text-sm mt-3">
        Arrow keys to move · Space to pause / restart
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

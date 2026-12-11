import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const SHAPES = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]],
};

const COLORS = {
  I: '#00f0f0',
  J: '#0000f0',
  L: '#f0a000',
  O: '#f0f000',
  S: '#00f000',
  T: '#a000f0',
  Z: '#f00000',
};

type Piece = {
  shape: number[][];
  color: string;
  x: number;
  y: number;
};

export default function TetrisGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  
  const state = useRef({
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
    activePiece: null as Piece | null,
    score: 0,
    over: false,
    dropCounter: 0,
    dropInterval: 1000,
    lastTime: 0,
  });

  const createPiece = (): Piece => {
    const keys = Object.keys(SHAPES) as (keyof typeof SHAPES)[];
    const type = keys[Math.floor(Math.random() * keys.length)];
    const shape = SHAPES[type];
    return {
      shape,
      color: COLORS[type],
      x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
      y: 0,
    };
  };

  const collide = (grid: any[][], piece: Piece) => {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x] !== 0) {
          const boardX = piece.x + x;
          const boardY = piece.y + y;
          if (
            boardX < 0 || 
            boardX >= COLS || 
            boardY >= ROWS || 
            (boardY >= 0 && grid[boardY][boardX] !== 0)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const merge = (grid: any[][], piece: Piece) => {
    piece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          if (piece.y + y >= 0) {
            grid[piece.y + y][piece.x + x] = piece.color;
          }
        }
      });
    });
  };

  const rotate = (matrix: number[][]) => {
    const rotated = matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
    return rotated;
  };

  const clearLines = (grid: any[][]) => {
    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (grid[y].every(cell => cell !== 0)) {
        grid.splice(y, 1);
        grid.unshift(Array(COLS).fill(0));
        linesCleared++;
        y++;
      }
    }
    if (linesCleared > 0) {
      state.current.score += [0, 100, 300, 500, 800][linesCleared];
      setScore(state.current.score);
      state.current.dropInterval = Math.max(100, 1000 - (state.current.score / 100) * 10);
    }
  };

  const drop = () => {
    const s = state.current;
    if (!s.activePiece) return;
    s.activePiece.y++;
    if (collide(s.grid, s.activePiece)) {
      s.activePiece.y--;
      merge(s.grid, s.activePiece);
      clearLines(s.grid);
      s.activePiece = createPiece();
      if (collide(s.grid, s.activePiece)) {
        s.over = true;
        setGameOver(true);
        if (s.score > 0) {
          submitScore({
            name: 'Player',
            score: s.score,
            game: 'tetris',
            date: new Date().toISOString().slice(0, 10),
          });
        }
      }
    }
    s.dropCounter = 0;
  };

  const move = (dir: number) => {
    const s = state.current;
    if (!s.activePiece || s.over) return;
    s.activePiece.x += dir;
    if (collide(s.grid, s.activePiece)) {
      s.activePiece.x -= dir;
    }
  };

  const playerRotate = () => {
    const s = state.current;
    if (!s.activePiece || s.over) return;
    const oldShape = s.activePiece.shape;
    s.activePiece.shape = rotate(s.activePiece.shape);
    if (collide(s.grid, s.activePiece)) {
      s.activePiece.shape = oldShape;
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowDown') drop();
      if (e.key === 'ArrowUp') playerRotate();
      if (e.key === ' ' && state.current.over) {
        state.current = {
          grid: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
          activePiece: createPiece(),
          score: 0,
          over: false,
          dropCounter: 0,
          dropInterval: 1000,
          lastTime: 0,
        };
        setScore(0);
        setGameOver(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    state.current.activePiece = createPiece();
    let animationId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const update = (time = 0) => {
      const s = state.current;
      const deltaTime = time - s.lastTime;
      s.lastTime = time;

      if (!s.over) {
        s.dropCounter += deltaTime;
        if (s.dropCounter > s.dropInterval) {
          drop();
        }
      }

      if (ctx) {
        ctx.fillStyle = '#0a0f1e';
        ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);

        // Draw grid
        s.grid.forEach((row, y) => {
          row.forEach((value, x) => {
            if (value !== 0) {
              ctx.fillStyle = value;
              ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
            }
          });
        });

        // Draw active piece
        if (s.activePiece) {
          ctx.fillStyle = s.activePiece.color;
          s.activePiece.shape.forEach((row, y) => {
            row.forEach((value, x) => {
              if (value !== 0) {
                ctx.fillRect(
                  (s.activePiece!.x + x) * BLOCK_SIZE,
                  (s.activePiece!.y + y) * BLOCK_SIZE,
                  BLOCK_SIZE - 1,
                  BLOCK_SIZE - 1
                );
              }
            });
          });
        }

        if (s.over) {
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);
          ctx.fillStyle = '#ff4757';
          ctx.font = '30px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('GAME OVER', (COLS * BLOCK_SIZE) / 2, (ROWS * BLOCK_SIZE) / 2);
          ctx.fillStyle = '#fff';
          ctx.font = '16px "Courier New", monospace';
          ctx.fillText('Press SPACE to restart', (COLS * BLOCK_SIZE) / 2, (ROWS * BLOCK_SIZE) / 2 + 40);
        }
      }
      animationId = requestAnimationFrame(update);
    };

    animationId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-blue-400 mb-4">TETRIS</h1>
      <div className="flex gap-8">
        <div className="border-4 border-gray-800 rounded-lg overflow-hidden shadow-2xl">
          <canvas
            ref={canvasRef}
            width={COLS * BLOCK_SIZE}
            height={ROWS * BLOCK_SIZE}
            className="bg-[#0a0f1e]"
          />
        </div>
        <div className="flex flex-col gap-4">
          <div className="bg-gray-900 p-4 rounded-lg border border-gray-700 min-w-[120px]">
            <h2 className="text-gray-400 text-xs uppercase tracking-widest mb-1">Score</h2>
            <p className="text-2xl font-display text-blue-400">{score}</p>
          </div>
          <div className="text-gray-500 text-sm max-w-[150px]">
            <p className="mb-2">Controls:</p>
            <p>← → : Move</p>
            <p>↑ : Rotate</p>
            <p>↓ : Soft Drop</p>
          </div>
          <Link to="/" className="mt-auto text-cyan-400 hover:text-cyan-300 text-sm">
            ← Back
          </Link>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const SIZE = 4;
type Board = number[][];

const tileColors: Record<number, string> = {
  2: 'bg-slate-700 text-gray-100',
  4: 'bg-slate-600 text-gray-100',
  8: 'bg-amber-600 text-white',
  16: 'bg-amber-500 text-white',
  32: 'bg-orange-500 text-white',
  64: 'bg-red-500 text-white',
  128: 'bg-yellow-400 text-gray-900',
  256: 'bg-yellow-300 text-gray-900',
  512: 'bg-lime-400 text-gray-900',
  1024: 'bg-emerald-400 text-gray-900',
  2048: 'bg-cyan-400 text-gray-900',
};

function emptyBoard(): Board {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function addRandomTile(board: Board): Board {
  const empty: Array<[number, number]> = [];
  board.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v === 0) empty.push([r, c]);
    })
  );
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function startBoard(): Board {
  return addRandomTile(addRandomTile(emptyBoard()));
}

/** Slide + merge a single line toward index 0. */
function slideLine(line: number[]): { line: number[]; gained: number } {
  const vals = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] === vals[i + 1]) {
      const m = vals[i] * 2;
      merged.push(m);
      gained += m;
      i++;
    } else {
      merged.push(vals[i]);
    }
  }
  while (merged.length < SIZE) merged.push(0);
  return { line: merged, gained };
}

function moveBoard(
  board: Board,
  dir: 'left' | 'right' | 'up' | 'down'
): { board: Board; gained: number; moved: boolean } {
  const next = board.map((row) => [...row]);
  let gained = 0;
  let moved = false;

  const processLine = (line: number[]) => {
    const res = slideLine(line);
    if (res.line.some((v, i) => v !== line[i])) moved = true;
    gained += res.gained;
    return res.line;
  };

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < SIZE; r++) {
      const line =
        dir === 'left' ? board[r] : [...board[r]].reverse();
      const res = processLine(line);
      for (let c = 0; c < SIZE; c++) {
        const target = dir === 'left' ? c : SIZE - 1 - c;
        next[r][target] = res[c];
      }
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      const line =
        dir === 'up'
          ? [board[0][c], board[1][c], board[2][c], board[3][c]]
          : [board[3][c], board[2][c], board[1][c], board[0][c]];
      const res = processLine(line);
      for (let r = 0; r < SIZE; r++) {
        const target = dir === 'up' ? r : SIZE - 1 - r;
        next[target][c] = res[r];
      }
    }
  }

  return { board: next, gained, moved };
}

function hasMoves(board: Board): boolean {
  if (board.some((row) => row.some((v) => v === 0))) return true;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      if (c < SIZE - 1 && board[r][c + 1] === v) return true;
      if (r < SIZE - 1 && board[r + 1][c] === v) return true;
    }
  }
  return false;
}

export default function Game2048() {
  const [board, setBoard] = useState<Board>(startBoard);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const savedRef = useRef(false);

  const handleMove = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (over) return;
      const res = moveBoard(board, dir);
      if (!res.moved) return;
      const withTile = addRandomTile(res.board);
      const ns = score + res.gained;
      setBoard(withTile);
      setScore(ns);
      setBest((b) => Math.max(b, ns));
      if (withTile.flat().some((v) => v >= 2048)) setWon(true);
      if (!hasMoves(withTile)) {
        setOver(true);
        if (!savedRef.current && ns > 0) {
          savedRef.current = true;
          submitScore({
            name: 'Player',
            score: ns,
            game: '2048',
            date: new Date().toISOString().slice(0, 10),
          });
        }
      }
    },
    [board, score, over]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        handleMove(dir);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [handleMove]);

  const restart = () => {
    setBoard(startBoard());
    setScore(0);
    setOver(false);
    setWon(false);
    savedRef.current = false;
  };

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-amber-400 mb-4">2048</h1>
      <div className="flex gap-6 mb-4 font-display text-sm">
        <span>
          Score: <span className="text-amber-400">{score}</span>
        </span>
        <span>
          Best: <span className="text-yellow-300">{best}</span>
        </span>
      </div>
      <div
        className="relative rounded-xl bg-gray-800 p-2"
        style={{ touchAction: 'none' }}
      >
        <div className="grid grid-cols-4 gap-2">
          {board.map((row, r) =>
            row.map((v, c) => (
              <div
                key={`${r}-${c}`}
                className={`flex h-16 w-16 items-center justify-center rounded-lg text-xl font-bold transition-colors sm:h-20 sm:w-20 sm:text-2xl ${
                  v === 0 ? 'bg-gray-700/60' : (tileColors[v] ?? 'bg-cyan-300 text-gray-900')
                }`}
              >
                {v > 0 ? v : ''}
              </div>
            ))
          )}
        </div>
        {(over || won) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/70">
            <p className={`font-display text-3xl ${won ? 'text-cyan-400' : 'text-red-400'}`}>
              {won ? 'YOU WIN!' : 'GAME OVER'}
            </p>
            <button
              onClick={restart}
              className="mt-4 rounded-lg bg-gray-700 px-4 py-2 text-sm hover:bg-gray-600 transition-colors"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
      <p className="text-gray-500 text-sm mt-3">
        Arrow keys to move tiles · Merge equal tiles to reach 2048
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

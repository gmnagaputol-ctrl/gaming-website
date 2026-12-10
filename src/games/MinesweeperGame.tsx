import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const ROWS = 9;
const COLS = 9;
const MINES = 10;

type CellState = 'hidden' | 'revealed' | 'flagged';
type Cell = {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  neighbors: number;
};

function buildMines(firstSafe: [number, number]): boolean[][] {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (grid[r][c]) continue;
    if (r === firstSafe[0] && c === firstSafe[1]) continue;
    grid[r][c] = true;
    placed++;
  }
  return grid;
}

function neighborsOf(r: number, c: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push([nr, nc]);
    }
  }
  return out;
}

function initBoard(mineGrid: boolean[][]): Cell[][] {
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({
      mine: mineGrid[r][c],
      revealed: false,
      flagged: false,
      neighbors: neighborsOf(r, c).filter(([nr, nc]) => mineGrid[nr][nc]).length,
    }))
  );
}

function floodReveal(cells: Cell[][], r: number, c: number): void {
  const stack: Array<[number, number]> = [[r, c]];
  while (stack.length > 0) {
    const [cr, cc] = stack.pop()!;
    const cell = cells[cr][cc];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.neighbors === 0 && !cell.mine) {
      neighborsOf(cr, cc).forEach(([nr, nc]) => {
        if (!cells[nr][nc].revealed) stack.push([nr, nc]);
      });
    }
  }
}

const numberColors: Record<number, string> = {
  1: 'text-blue-400',
  2: 'text-green-400',
  3: 'text-red-400',
  4: 'text-purple-400',
  5: 'text-yellow-400',
  6: 'text-cyan-400',
  7: 'text-pink-400',
  8: 'text-white',
};

export default function MinesweeperGame() {
  const [cells, setCells] = useState<Cell[][]>(() => initBoard(buildMines([0, 0])));
  const [firstClick, setFirstClick] = useState(true);
  const [gameOver, setGameOver] = useState<null | 'win' | 'lose'>(null);
  const [flags, setFlags] = useState(0);
  const [time, setTime] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const savedRef = useRef(false);

  // Timer runs between first click and game over.
  useEffect(() => {
    if (firstClick || gameOver) return;
    if (startTimeRef.current === null) startTimeRef.current = Date.now() - time * 1000;
    const id = setInterval(() => {
      setTime(Math.floor((Date.now() - (startTimeRef.current ?? 0)) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [firstClick, gameOver, time]);

  const revealedCount = useMemo(
    () => cells.flat().filter((c) => c.revealed).length,
    [cells]
  );

  const restart = () => {
    setCells(initBoard(buildMines([0, 0])));
    setFirstClick(true);
    setGameOver(null);
    setFlags(0);
    setTime(0);
    startTimeRef.current = null;
    savedRef.current = false;
  };

  const finish = (result: 'win' | 'lose') => {
    setGameOver(result);
    if (result === 'win' && !savedRef.current) {
      savedRef.current = true;
      // Lower time is better — convert to a positive score.
      const score = Math.max(1, 1000 - time * 5);
      submitScore({
        name: 'Player',
        score,
        game: 'minesweeper',
        date: new Date().toISOString().slice(0, 10),
      });
    }
  };

  const reveal = (r: number, c: number) => {
    if (gameOver || cells[r][c].flagged || cells[r][c].revealed) return;

    let board = cells.map((row) => row.map((cell) => ({ ...cell })));
    if (firstClick) {
      // (Re)seed mines so the first click is never a mine.
      const mineGrid = buildMines([r, c]);
      board = initBoard(mineGrid);
      setFirstClick(false);
    }

    if (board[r][c].mine) {
      board.forEach((row) =>
        row.forEach((cell) => {
          if (cell.mine) cell.revealed = true;
        })
      );
      setCells(board);
      finish('lose');
      return;
    }

    floodReveal(board, r, c);
    setCells(board);
    const revealed = board.flat().filter((x) => x.revealed).length;
    if (revealed === ROWS * COLS - MINES) finish('win');
  };

  const toggleFlag = (r: number, c: number) => {
    if (gameOver || cells[r][c].revealed) return;
    const board = cells.map((row) => row.map((cell) => ({ ...cell })));
    board[r][c].flagged = !board[r][c].flagged;
    setFlags((f) => f + (board[r][c].flagged ? 1 : -1));
    setCells(board);
  };

  const flagsRemaining = MINES - flags;

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-red-400 mb-4">MINESWEEPER</h1>
      <div className="flex items-center gap-6 mb-4 font-display text-sm">
        <span>
          💣 <span className="text-red-400">{flagsRemaining}</span>
        </span>
        <span>
          ⏱ <span className="text-yellow-400">{time}s</span>
        </span>
        <button
          onClick={restart}
          className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm hover:bg-gray-700 transition-colors"
        >
          New Game
        </button>
      </div>

      <div
        className="grid gap-0.5 rounded-lg bg-gray-800 p-2"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
      >
        {cells.map((row, r) =>
          row.map((cell, c) => {
            const content = cell.revealed
              ? cell.mine
                ? '💥'
                : cell.neighbors > 0
                  ? cell.neighbors
                  : ''
              : cell.flagged
                ? '🚩'
                : '';
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => reveal(r, c)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  toggleFlag(r, c);
                }}
                aria-label={`Cell row ${r + 1} column ${c + 1}`}
                className={[
                  'flex h-7 w-7 items-center justify-center rounded-sm text-sm font-bold sm:h-8 sm:w-8',
                  cell.revealed
                    ? cell.mine
                      ? 'bg-red-900/60'
                      : 'bg-gray-700'
                    : 'bg-gray-600 hover:bg-gray-500',
                  cell.revealed && !cell.mine && cell.neighbors > 0
                    ? (numberColors[cell.neighbors] ?? 'text-white')
                    : '',
                ].join(' ')}
              >
                {content}
              </button>
            );
          })
        )}
      </div>

      {gameOver && (
        <p
          className={`font-display mt-4 text-xl ${
            gameOver === 'win' ? 'text-green-400' : 'text-red-400'
          }`}
        >
          {gameOver === 'win' ? `Cleared in ${time}s!` : 'Boom! Click "New Game" to retry.'}
        </p>
      )}

      <p className="text-gray-500 text-sm mt-3">
        Left-click to reveal · Right-click to flag · Clear all safe cells to win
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

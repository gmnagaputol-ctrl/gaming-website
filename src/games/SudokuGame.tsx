import { useEffect, useMemo, useState } from 'react';
import { submitScore } from '../lib/scores';

const SIZE = 9;

type Grid = number[][]; // 0 = empty

function makeSolvedGrid(): number[] {
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  // base band
  const rows: number[] = [];
  // generate a valid solved grid via backtracking from random start
  const grid: number[] = new Array(SIZE * SIZE).fill(0);
  function ok(i: number, v: number): boolean {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    for (let k = 0; k < SIZE; k++) {
      if (grid[r * SIZE + k] === v) return false;
      if (grid[k * SIZE + c] === v) return false;
      const br = r - (r % 3);
      const bc = c - (c % 3);
      if (grid[(br + Math.floor(k / 3)) * SIZE + (bc + (k % 3))] === v) return false;
    }
    return true;
  }
  function solve(i: number): boolean {
    if (i === SIZE * SIZE) return true;
    const values = [...nums].sort(() => Math.random() - 0.5);
    for (const v of values) {
      if (ok(i, v)) {
        grid[i] = v;
        if (solve(i + 1)) return true;
        grid[i] = 0;
      }
    }
    return false;
  }
  solve(0);
  rows.push(...grid);
  return rows;
}

function digHoles(solved: number[], holes: number): Grid {
  const grid = solved.map((v) => v);
  const removed = new Set<number>();
  const order = [...Array(grid.length).keys()].sort(() => Math.random() - 0.5);
  for (const i of order) {
    if (removed.size >= holes) break;
    const backup = grid[i];
    grid[i] = 0;
    // only remove if puzzle still has a unique-ish look: verify still solvable fast
    if (isSolvable(grid, backup === 0 ? 1 : undefined, i)) {
      removed.add(i);
    } else {
      grid[i] = backup;
    }
  }
  return grid.map((_, r) => grid.slice(r * SIZE, r * SIZE + SIZE));
}

function isSolvable(gridIn: number[], _fixed?: number, skip?: number): boolean {
  const g = gridIn.slice();
  function ok(i: number, v: number): boolean {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    for (let k = 0; k < SIZE; k++) {
      if (g[r * SIZE + k] === v) return false;
      if (g[k * SIZE + c] === v) return false;
      const br = r - (r % 3);
      const bc = c - (c % 3);
      if (g[(br + Math.floor(k / 3)) * SIZE + (bc + (k % 3))] === v) return false;
    }
    return true;
  }
  function solve(i: number): boolean {
    let start = i;
    while (start < SIZE * SIZE && g[start] !== 0) start++;
    if (start === SIZE * SIZE) return true;
    for (let v = 1; v <= 9; v++) {
      if (ok(start, v)) {
        g[start] = v;
        if (solve(start + 1)) return true;
        g[start] = 0;
      }
    }
    return false;
  }
  return solve(0);
}

const DIFFICULTIES = [
  { label: 'Easy', holes: 35, bonus: 300 },
  { label: 'Medium', holes: 45, bonus: 500 },
  { label: 'Hard', holes: 55, bonus: 700 },
] as const;

export default function SudokuGame() {
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]['label']>('Medium');
  const [seed, setSeed] = useState(0);
  const [solvedGrid, setSolvedGrid] = useState<number[]>([]);
  const [grid, setGrid] = useState<Grid>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');
  const [mistakes, setMistakes] = useState(0);
  const [scoreName, setScoreName] = useState('Player');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const diff = DIFFICULTIES.find((d) => d.label === difficulty)!;

  const finalScore = useMemo(() => {
    if (status !== 'won') return 0;
    return Math.max(50, diff.bonus - time * 2 - mistakes * 25);
  }, [status, time, mistakes, diff]);

  const puzzle = useMemo(() => {
    const solved = makeSolvedGrid();
    return { solved, puzzle: digHoles(solved, diff.holes) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, difficulty]);

  useEffect(() => {
    setSolvedGrid(puzzle.solved);
    setGrid(puzzle.puzzle);
    setStatus('playing');
    setTime(0);
    setMistakes(0);
    setSelected(null);
    setScoreSubmitted(false);
  }, [puzzle]);

  // timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [status, seed, difficulty]);

  const isGiven = (r: number, c: number) => puzzle.solved[r * SIZE + c] !== 0 && grid[r][c] !== 0;

  const place = (r: number, c: number, v: number) => {
    if (status !== 'playing') return;
    if (puzzle.puzzle[r][c] !== 0) return; // given cell
    const g = grid.map((row) => row.slice());
    g[r][c] = v;
    setGrid(g);
    if (v !== 0 && puzzle.solved[r * SIZE + c] !== v) {
      setMistakes((m) => m + 1);
    }
    if (g.every((row, rr) => row.every((cell, cc) => cell === puzzle.solved[rr * SIZE + cc]))) {
      setStatus('won');
    }
  };

  const submit = () => {
    if (scoreSubmitted) return;
    submitScore({ name: scoreName.trim() || 'Player', score: finalScore, game: 'sudoku', date: new Date().toISOString().slice(0, 10) });
    setScoreSubmitted(true);
  };

  const selNum = selected !== null ? grid[Math.floor(selected / SIZE)][selected % SIZE] : 0;

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSeed((s) => s + 1)}
          className="rounded bg-indigo-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-indigo-500"
        >
          New Puzzle
        </button>
        {DIFFICULTIES.map((d) => (
          <button
            key={d.label}
            onClick={() => {
              setDifficulty(d.label);
              setSeed((s) => s + 1);
            }}
            className={`rounded px-3 py-1.5 text-sm font-bold ${
              difficulty === d.label
                ? 'bg-yellow-500 text-black'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {d.label}
          </button>
        ))}
        <span className="ml-auto text-lg font-bold tabular-nums">⏱ {fmt(time)}</span>
        <span className="text-sm text-rose-400">Mistakes: {mistakes}</span>
      </div>

      <div
        className="grid grid-cols-9 overflow-hidden rounded-lg border-4 border-indigo-800"
        style={{ gridTemplateColumns: 'repeat(9, 3rem)' }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected === r * SIZE + c;
            const conflict =
              cell !== 0 &&
              puzzle.solved[r * SIZE + c] !== cell;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => setSelected(r * SIZE + c)}
                onDoubleClick={() => place(r, c, 0)}
                aria-label={`cell ${r + 1},${c + 1}`}
                className={[
                  'flex h-12 w-12 items-center justify-center text-xl font-bold',
                  'border-gray-700',
                  c % 3 === 2 && c !== 8 ? 'border-r-2 border-r-indigo-800' : '',
                  r % 3 === 2 && r !== 8 ? 'border-b-2 border-b-indigo-800' : '',
                  cell === puzzle.solved[r * SIZE + c] && cell !== 0 ? 'text-emerald-400' : '',
                  puzzle.puzzle[r][c] !== 0 ? 'text-sky-300' : '',
                  conflict ? 'text-rose-500 bg-rose-900/40' : isSel ? 'bg-indigo-700/50' : 'hover:bg-gray-800',
                ].join(' ')}
              >
                {cell === 0 ? '' : cell}
              </button>
            );
          })
        )}
      </div>

      {status === 'playing' ? (
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
            <button
              key={n}
              onClick={() => selected !== null && place(Math.floor(selected / SIZE), selected % SIZE, n)}
              className={`h-10 w-10 rounded-lg text-lg font-bold ${
                n === selNum
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
              }`}
            >
              {n === 0 ? '✕' : n}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-lg bg-emerald-900/40 p-4">
          <h2 className="text-2xl font-extrabold text-emerald-400">Puzzle Solved! 🎉</h2>
          <p className="text-gray-200">
            Score: <span className="font-bold text-yellow-400">{finalScore}</span> · Time: {fmt(time)} ·
            Mistakes: {mistakes}
          </p>
          {scoreSubmitted ? (
            <p className="text-sm text-emerald-400">Score submitted ✓</p>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={scoreName}
                onChange={(e) => setScoreName(e.target.value)}
                maxLength={16}
                className="w-40 rounded bg-gray-800 px-3 py-1.5 text-center text-sm text-white border border-gray-600 focus:outline-none focus:border-indigo-400"
                placeholder="Your name"
              />
              <button
                onClick={submit}
                className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                Submit
              </button>
            </div>
          )}
        </div>
      )}
      <p className="text-sm text-gray-400">
        Click a cell, then tap a number (✕ to clear). Double-click a cell to clear it too.
      </p>
    </div>
  );
}

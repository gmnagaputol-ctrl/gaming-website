import { useEffect, useRef, useState } from 'react';
import { submitScore } from '../lib/scores';

const COLS = 11;
const ROWS = 9;
const CELL = 30;
const W = COLS * CELL;
const H = ROWS * CELL;

const MAZE = [
  '###########',
  '#o.#.#.#.o#',
  '###.#.#.###',
  '#o...#...o#',
  'o         o',
  '#o.#.#.#.o#',
  '###.#.#.###',
  '#o.#.#.#.o#',
  '###########',
];

const PAC_START = { x: 5, y: 4 };
const GHOST_STARTS = [
  { x: 3, y: 3, color: '#ff4444' },
  { x: 7, y: 3, color: '#ff88ff' },
  { x: 3, y: 5, color: '#00ffff' },
];
const TICK_MS = 170;

type Dir = { x: number; y: number };
const DIRS: Dir[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function isWall(x: number, y: number): boolean {
  if (y < 0 || y >= ROWS) return true;
  // tunnel row wraps horizontally
  if (x < 0 || x >= COLS) return y === 4 ? false : true;
  return MAZE[y][x] === '#';
}

function pelletsFromMaze(): Set<number> {
  const s = new Set<number>();
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (x < 0 || x >= COLS) continue;
      if (MAZE[y][x] === '.' || MAZE[y][x] === 'o') s.add(y * COLS + x);
    }
  return s;
}

interface Ghost {
  x: number;
  y: number;
  dir: Dir;
  color: string;
}

export default function PacmanGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [scoreName, setScoreName] = useState('Player');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const state = useRef({
    pac: { ...PAC_START },
    pacDir: DIRS[0],
    pacBuf: DIRS[0],
    ghosts: [] as Ghost[],
    pellets: pelletsFromMaze(),
    frightened: 0,
    lives: 3,
    score: 0,
    over: false,
    won: false,
  });

  const resetPositions = () => {
    const s = state.current;
    s.pac = { ...PAC_START };
    s.pacDir = DIRS[0];
    s.pacBuf = DIRS[0];
    s.ghosts = GHOST_STARTS.map((g) => ({ ...g, dir: DIRS[Math.floor(Math.random() * 4)] }));
    s.frightened = 0;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      if (s.over) return;
      const map: Record<string, Dir> = {
        ArrowLeft: DIRS[1],
        ArrowRight: DIRS[0],
        ArrowUp: DIRS[3],
        ArrowDown: DIRS[2],
        a: DIRS[1],
        d: DIRS[0],
        w: DIRS[3],
        s: DIRS[2],
      };
      const d = map[e.key];
      if (d) {
        e.preventDefault();
        s.pacBuf = d;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const s = state.current;
      if (s.over) return;

      // move pacman (buffered turn if next cell open)
      let d = s.pacDir;
      const nx = s.pac.x + s.pacBuf.x;
      const ny = s.pac.y + s.pacBuf.y;
      if (!isWall(nx, ny)) s.pacDir = s.pacBuf;
      const px = s.pac.x + s.pacDir.x;
      const py = s.pac.y + s.pacDir.y;
      if (!isWall(px, py)) {
        s.pac.x = px === -1 ? COLS - 1 : px === COLS ? 0 : px;
        s.pac.y = py;
      }

      // pellets
      const cellIdx = s.pac.y * COLS + s.pac.x;
      if (s.pellets.delete(cellIdx)) {
        if (MAZE[s.pac.y][s.pac.x] === 'o') {
          s.score += 50;
          s.frightened = 40;
        } else {
          s.score += 10;
        }
      }

      // ghosts
      for (const g of s.ghosts) {
        if (s.frightened > 0) {
          // flee: pick random open direction, prefer reversing
          const options = DIRS.filter((dd) => {
            const gx = g.x + dd.x;
            const gy = g.y + dd.y;
            return !isWall(gx, gy);
          });
          if (options.length) {
            const rev = options.find((o) => o.x === -g.dir.x && o.y === -g.dir.y);
            g.dir = rev ?? options[Math.floor(Math.random() * options.length)];
          }
        } else {
          // chase: pick direction minimizing distance to pacman
          const options = DIRS.filter((dd) => {
            const gx = g.x + dd.x;
            const gy = g.y + dd.y;
            return !isWall(gx, gy);
          });
          if (options.length) {
            options.sort(
              (a, b) =>
                Math.abs(g.x + a.x - s.pac.x) + Math.abs(g.y + a.y - s.pac.y) -
                (Math.abs(g.x + b.x - s.pac.x) + Math.abs(g.y + b.y - s.pac.y))
            );
            g.dir = options[Math.floor(Math.random() * Math.min(2, options.length))];
          }
        }
        const gx = g.x + g.dir.x;
        const gy = g.y + g.dir.y;
        if (!isWall(gx, gy)) {
          g.x = gx === -1 ? COLS - 1 : gx === COLS ? 0 : gx;
          g.y = gy;
        }
      }
      if (s.frightened > 0) s.frightened--;

      // collisions
      for (let i = 0; i < s.ghosts.length; i++) {
        const g = s.ghosts[i];
        if (g.x === s.pac.x && g.y === s.pac.y) {
          if (s.frightened > 0) {
            s.score += 100;
            resetPositions();
            break;
          }
          s.lives--;
          setLives(s.lives);
          resetPositions();
          if (s.lives <= 0) {
            s.over = true;
            s.won = false;
            setStatus('lost');
          }
          break;
        }
      }

      // win
      if (!s.over && s.pellets.size === 0) {
        s.score += 1000;
        s.over = true;
        s.won = true;
        setStatus('won');
      }
      setScore(s.score);
    }, TICK_MS);

    return () => clearInterval(id);
  }, [status === 'playing']);

  // render loop
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let frame = 0;
    const draw = () => {
      frame++;
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      const s = state.current;
      // maze
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const ch = MAZE[y][x];
          if (ch === '#') {
            ctx.fillStyle = '#2244cc';
            ctx.fillRect(x * CELL + 6, y * CELL + 6, CELL - 12, CELL - 12);
            ctx.fillStyle = '#4466ff';
            ctx.fillRect(x * CELL + 9, y * CELL + 9, CELL - 18, CELL - 18);
          }
        }
      }
      // pellets
      s.pellets.forEach((idx) => {
        const x = idx % COLS;
        const y = Math.floor(idx / COLS);
        const power = MAZE[y][x] === 'o';
        ctx.fillStyle = power ? '#ffb3de' : '#ffe880';
        ctx.beginPath();
        ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, power ? 6 : 3, 0, Math.PI * 2);
        ctx.fill();
      });
      // pacman
      const mouth = Math.abs(Math.sin(frame * 0.15)) * 0.25 + 0.08;
      let angle = 0;
      if (s.pacDir.x === -1) angle = Math.PI;
      else if (s.pacDir.y === 1) angle = Math.PI / 2;
      else if (s.pacDir.y === -1) angle = -Math.PI / 2;
      ctx.fillStyle = '#ffe000';
      ctx.beginPath();
      ctx.moveTo(s.pac.x * CELL + CELL / 2, s.pac.y * CELL + CELL / 2);
      ctx.arc(
        s.pac.x * CELL + CELL / 2,
        s.pac.y * CELL + CELL / 2,
        CELL / 2 - 3,
        angle + mouth,
        angle - mouth + Math.PI * 2
      );
      ctx.closePath();
      ctx.fill();
      // ghosts
      for (const g of s.ghosts) {
        const cx = g.x * CELL + CELL / 2;
        const cy = g.y * CELL + CELL / 2;
        const color = s.frightened > 0 ? '#3045ff' : g.color;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy - 3, CELL / 2 - 4, Math.PI, 0);
        ctx.lineTo(cx + CELL / 2 - 4, cy + CELL / 2 - 4);
        // wavy bottom
        for (let i = 0; i < 3; i++) {
          const wx = cx + CELL / 2 - 4 - ((i + 1) * (CELL - 8)) / 3;
          ctx.quadraticCurveTo(wx + 4, cy + CELL / 2 - 10, wx, cy + CELL / 2 - 4);
        }
        ctx.closePath();
        ctx.fill();
        // eyes
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx - 5, cy - 5, 4, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy - 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.frightened > 0 ? '#fff' : '#222';
        ctx.beginPath();
        ctx.arc(cx - 5 + g.dir.x * 2, cy - 5 + g.dir.y * 2, 2, 0, Math.PI * 2);
        ctx.arc(cx + 5 + g.dir.x * 2, cy - 5 + g.dir.y * 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  const doSubmit = () => {
    if (scoreSubmitted) return;
    submitScore({ name: scoreName.trim() || 'Player', score, game: 'pacman', date: new Date().toISOString().slice(0, 10) });
    setScoreSubmitted(true);
  };

  const restart = () => {
    const s = state.current;
    s.lives = 3;
    s.score = 0;
    s.over = false;
    s.won = false;
    s.pellets = pelletsFromMaze();
    resetPositions();
    setLives(3);
    setScore(0);
    setScoreSubmitted(false);
    setStatus('playing');
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-6 text-lg font-bold">
        <span>Score: {score}</span>
        <span className="text-yellow-400">{'●'.repeat(Math.max(0, lives))}</span>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="rounded-lg border-2 border-indigo-700 bg-[#0a0a1a]"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 rounded-lg">
            <h2 className="text-3xl font-extrabold text-yellow-400">
              {status === 'won' ? 'MAZE CLEARED!' : 'GAME OVER'}
            </h2>
            <p className="text-lg text-gray-300">Final score: {score}</p>
            {scoreSubmitted ? (
              <p className="text-sm text-emerald-400">Score submitted ✓</p>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  value={scoreName}
                  onChange={(e) => setScoreName(e.target.value)}
                  maxLength={16}
                  className="w-44 rounded bg-gray-800 px-3 py-1.5 text-center text-sm text-white border border-gray-600 focus:outline-none focus:border-indigo-400"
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
              className="rounded bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-500"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-gray-400">
        Arrow keys / WASD to move. Grab dots, avoid the ghosts — power pellets turn the tables!
      </p>
    </div>
  );
}

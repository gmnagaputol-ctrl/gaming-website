import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const COLS = 7;
const ROWS = 6;
const MINIMAX_DEPTH = 5;

type Cell = 0 | 1 | 2; // 0 empty, 1 player, 2 AI
type Board = Cell[][];

const emptyBoard = (): Board => Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);

// Bottom row is index 0.
function dropRow(board: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function checkWin(board: Board, r: number, c: number, player: Cell): boolean {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1],
  ];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (const sign of [1, -1]) {
      let rr = r + dr * sign;
      let cc = c + dc * sign;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr][cc] === player) {
        count++;
        rr += dr * sign;
        cc += dc * sign;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}

function boardIsFull(board: Board): boolean {
  return board[ROWS - 1].every((c) => c !== 0);
}

function evaluateWindow(window: Cell[], player: Cell): number {
  const opp: Cell = player === 1 ? 2 : 1;
  const mine = window.filter((c) => c === player).length;
  const theirs = window.filter((c) => c === opp).length;
  const empty = window.filter((c) => c === 0).length;
  let score = 0;
  if (mine === 4) score += 100000;
  else if (mine === 3 && empty === 1) score += 80;
  else if (mine === 2 && empty === 2) score += 8;
  if (theirs === 4) score -= 100000;
  else if (theirs === 3 && empty === 1) score -= 90;
  else if (theirs === 2 && empty === 2) score -= 8;
  return score;
}

function scoreBoard(board: Board, player: Cell): number {
  let score = 0;
  // Center column bonus
  for (let r = 0; r < ROWS; r++) {
    if (board[r][3] === player) score += 6;
  }
  const windows: Cell[][] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS) windows.push([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]]);
      if (r + 3 < ROWS) windows.push([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]]);
      if (r + 3 < ROWS && c + 3 < COLS) {
        windows.push([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]]);
        windows.push([board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]]);
      }
    }
  }
  return windows.reduce((acc, w) => acc + evaluateWindow(w, player), 0);
}

function legalMoves(board: Board): number[] {
  const moves: number[] = [];
  for (let c = 0; c < COLS; c++) {
    if (dropRow(board, c) !== -1) moves.push(c);
  }
  return moves;
}

function minimax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  isMax: boolean
): { score: number; col: number } {
  const legal = legalMoves(board);
  if (depth === 0 || legal.length === 0) {
    return { score: scoreBoard(board, 2), col: -1 };
  }

  if (isMax) {
    let best = { score: -Infinity, col: legal[0] };
    // Play center moves first for better pruning.
    const ordered = [...legal].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
    for (const col of ordered) {
      const r = dropRow(board, col);
      board[r][col] = 2;
      const res = minimax(board, depth - 1, alpha, beta, false);
      board[r][col] = 0;
      if (res.score > best.score) best = { score: res.score, col };
      alpha = Math.max(alpha, res.score);
      if (alpha >= beta) break;
    }
    return best;
  }

  let best = { score: Infinity, col: legal[0] };
  const ordered = [...legal].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  for (const col of ordered) {
    const r = dropRow(board, col);
    board[r][col] = 1;
    const res = minimax(board, depth - 1, alpha, beta, true);
    board[r][col] = 0;
    if (res.score < best.score) best = { score: res.score, col };
    beta = Math.min(beta, res.score);
    if (beta <= alpha) break;
  }
  return best;
}

export default function ConnectFourGame() {
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<Cell | 3 | null>(null); // 3 = draw
  const [status, setStatus] = useState<'idle' | 'playing' | 'done'>('idle');
  const [winCount, setWinCount] = useState(0);
  const [lastMove, setLastMove] = useState<{ r: number; c: number } | null>(null);
  const [best, setBest] = useState(0);
  const savedRef = useRef(false);

  const startGame = () => {
    setBoard(emptyBoard());
    setTurn(1);
    setWinner(null);
    setStatus('playing');
    setLastMove(null);
    savedRef.current = false;
  };

  const placeDisc = (col: number, player: 1 | 2) => {
    if (status !== 'playing' || winner !== null) return;
    const r = dropRow(board, col);
    if (r === -1) return;
    const next = board.map((row) => [...row]) as Board;
    next[r][col] = player;
    setBoard(next);
    setLastMove({ r, c: col });
    if (checkWin(next, r, col, player)) {
      setWinner(player);
      setStatus('done');
      if (player === 1) {
        setWinCount((w) => w + 1);
      }
    } else if (boardIsFull(next)) {
      setWinner(3);
      setStatus('done');
    } else {
      setTurn(player === 1 ? 2 : 1);
    }
  };

  const handleColumnClick = (col: number) => {
    if (status !== 'playing' || turn !== 1 || winner !== null) return;
    placeDisc(col, 1);
  };

  // AI move
  useEffect(() => {
    if (status !== 'playing' || turn !== 2 || winner !== null) return;
    const t = window.setTimeout(() => {
      const search = board.map((row) => [...row]) as Board;
      const legal = legalMoves(search);
      if (legal.length === 0) return;
      // Fast win / block detection on top row
      const tryMove = (col: number, player: Cell): boolean => {
        const r = dropRow(search, col);
        if (r === -1) return false;
        search[r][col] = player;
        const won = checkWin(search, r, col, player);
        search[r][col] = 0;
        return won;
      };
      let chosen: number | null = null;
      for (const col of legal) if (tryMove(col, 2)) { chosen = col; break; }
      if (chosen === null) for (const col of legal) if (tryMove(col, 1)) { chosen = col; break; }
      if (chosen === null) {
        const res = minimax(search, MINIMAX_DEPTH, -Infinity, Infinity, true);
        chosen = res.col !== -1 ? res.col : legal[Math.floor(Math.random() * legal.length)];
      }
      placeDisc(chosen, 2);
    }, 350);
    return () => window.clearTimeout(t);
  }, [status, turn, winner, board]);

  // Submit score at end of a finished round
  useEffect(() => {
    if (status === 'done' && winner === 1 && !savedRef.current) {
      submitScore({
        name: 'Player',
        score: winCount,
        game: 'connect4',
        date: new Date().toISOString().slice(0, 10),
      });
      savedRef.current = true;
      setBest((b) => Math.max(b, winCount));
    }
  }, [status, winner, winCount]);

  const displayBoard = useMemo(() => {
    // Flip for display: top of grid is row ROWS-1.
    return Array.from({ length: ROWS }, (_, i) => board[ROWS - 1 - i]);
  }, [board]);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-cyan-400 mb-4">CONNECT FOUR</h1>
      <div className="flex items-center gap-6 mb-4 font-display text-sm">
        <span className={turn === 1 && status === 'playing' ? 'text-rose-400' : 'text-gray-500'}>
          ● You (Red) {turn === 1 && status === 'playing' ? '— your turn' : ''}
        </span>
        <span className={turn === 2 && status === 'playing' ? 'text-yellow-400' : 'text-gray-500'}>
          ● CPU (Yellow) {turn === 2 && status === 'playing' ? '— thinking…' : ''}
        </span>
      </div>

      <div className="relative border-4 border-gray-800 rounded-xl overflow-hidden shadow-2xl bg-blue-950 p-3">
        <div className="grid grid-cols-7 gap-2" role="grid" aria-label="Connect Four board">
          {displayBoard.map((row, dr) =>
            row.map((cell, c) => {
              const isLast = lastMove !== null && cell !== 0 &&
                ROWS - 1 - dr === lastMove.r && c === lastMove.c;
              const cellContent =
                cell === 1 ? 'bg-rose-500 shadow-rose-900' :
                cell === 2 ? 'bg-yellow-400 shadow-yellow-700' : 'bg-blue-900/60';
              return (
                <button
                  key={`${dr}-${c}`}
                  type="button"
                  aria-label={`Drop in column ${c + 1}`}
                  disabled={status !== 'playing' || turn !== 1}
                  onClick={() => handleColumnClick(c)}
                  className={[
                    'w-10 h-10 rounded-full transition-transform sm:w-12 sm:h-12',
                    cellContent,
                    'border-2 border-blue-950',
                    isLast ? 'scale-110 ring-2 ring-cyan-400' : '',
                    status === 'playing' && turn === 1 ? 'hover:brightness-125 cursor-pointer' : 'cursor-default',
                    'shadow-lg',
                  ].join(' ')}
                />
              );
            })
          )}
        </div>

        {status === 'idle' && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-4">
            <p className="text-white text-lg">Line up four discs to beat the CPU.</p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-display font-bold transition-colors"
            >
              Start Game
            </button>
          </div>
        )}

        {status === 'done' && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-4">
            <p className={`text-3xl font-display ${winner === 1 ? 'text-rose-400' : winner === 2 ? 'text-yellow-400' : 'text-gray-300'}`}>
              {winner === 1 ? 'YOU WIN! 🎉' : winner === 2 ? 'CPU WINS' : "IT'S A DRAW"}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-display font-bold transition-colors"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-8 mt-4 font-display">
        <span className="text-xl">Wins this session: <span className="text-rose-400">{winCount}</span></span>
        {best > 0 && <span className="text-xl">Best: <span className="text-yellow-400">{best}</span></span>}
      </div>
      <p className="text-gray-500 text-sm mt-4">Click any column to drop your red disc. CPU plays yellow.</p>
      <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300 flex items-center gap-2">
        ← Back to Arcade
      </Link>
    </div>
  );
}

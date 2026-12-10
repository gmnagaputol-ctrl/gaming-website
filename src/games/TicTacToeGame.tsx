import { useState, useEffect, useCallback } from 'react';
import { submitScore } from '../lib/scores';
import { X, Circle, Minus, RefreshCw, Trophy, Zap, Shield } from 'lucide-react';

type Cell = 'X' | 'O' | null;
type Player = 'X' | 'O';
type GameStatus = 'playing' | 'won' | 'draw';

const WIN_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6]             // diagonals
];

const TICTACTOE_STORAGE_KEY = 'arcade_tictactoe_best';

export function TicTacToeGame() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X');
  const [status, setStatus] = useState<GameStatus>('playing');
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [xScore, setXScore] = useState(0);
  const [oScore, setOScore] = useState(0);
  const [draws, setDraws] = useState(0);
  const [bestTime, setBestTime] = useState<number | null>(null);
  const [gameStartTime, setGameStartTime] = useState(Date.now());
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [vsAI, setVsAI] = useState(true);

  // Load best time from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(TICTACTOE_STORAGE_KEY);
    if (stored) setBestTime(JSON.parse(stored));
  }, []);

  const checkWinner = useCallback((b: Cell[]): { winner: Player | null; line: number[] | null } => {
    for (const combo of WIN_COMBINATIONS) {
      const [a, b1, c] = combo;
      if (b[a] && b[a] === b[b1] && b[a] === b[c]) {
        return { winner: b[a], line: combo };
      }
    }
    return { winner: null, line: null };
  }, []);

  const isBoardFull = useCallback((b: Cell[]) => b.every(cell => cell !== null), []);

  const handleCellClick = (index: number) => {
    if (board[index] !== null || status !== 'playing') return;
    if (vsAI && currentPlayer === 'O') return;

    const newBoard = [...board];
    newBoard[index] = currentPlayer;
    setBoard(newBoard);

    const { winner, line } = checkWinner(newBoard);
    if (winner) {
      setStatus('won');
      setWinningLine(line);
      if (winner === 'X') setXScore(s => s + 1);
      else setOScore(s => s + 1);
      
      // Record best time for X wins (human player)
      if (winner === 'X') {
        const elapsed = Math.floor((Date.now() - gameStartTime) / 1000);
        if (bestTime === null || elapsed < bestTime) {
          setBestTime(elapsed);
          localStorage.setItem(TICTACTOE_STORAGE_KEY, JSON.stringify(elapsed));
        }
        submitScore({ name: 'YOU', score: elapsed, game: 'tictactoe', date: new Date().toISOString().split('T')[0] });
      }
      return;
    }

    if (isBoardFull(newBoard)) {
      setStatus('draw');
      setDraws(s => s + 1);
      return;
    }

    setCurrentPlayer(p => p === 'X' ? 'O' : 'X');

    // AI move
    if (vsAI && currentPlayer === 'X') {
      setTimeout(() => {
        if (status !== 'playing') return;
        const aiIndex = getAIMove(newBoard, aiDifficulty);
        if (aiIndex !== -1) {
          const aiBoard = [...newBoard];
          aiBoard[aiIndex] = 'O';
          setBoard(aiBoard);

          const { winner: aiWinner, line: aiLine } = checkWinner(aiBoard);
          if (aiWinner) {
            setStatus('won');
            setWinningLine(aiLine);
            setOScore(s => s + 1);
          } else if (isBoardFull(aiBoard)) {
            setStatus('draw');
            setDraws(s => s + 1);
          } else {
            setCurrentPlayer('X');
          }
        }
      }, 400 + Math.random() * 400);
    }
  };

  const getAIMove = (b: Cell[], difficulty: string): number => {
    const emptyIndices = b.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
    
    // Try to win
    for (const idx of emptyIndices) {
      const testBoard = [...b];
      testBoard[idx] = 'O';
      if (checkWinner(testBoard).winner === 'O') return idx;
    }
    
    // Block player win
    if (difficulty !== 'easy') {
      for (const idx of emptyIndices) {
        const testBoard = [...b];
        testBoard[idx] = 'X';
        if (checkWinner(testBoard).winner === 'X') return idx;
      }
    }
    
    // Take center
    if (b[4] === null && difficulty === 'hard') return 4;
    
    // Take corners
    const corners = [0, 2, 6, 8].filter(i => b[i] === null);
    if (corners.length > 0 && difficulty !== 'easy') {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    
    // Random
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setStatus('playing');
    setWinningLine(null);
    setGameStartTime(Date.now());
  };

  const resetMatch = () => {
    resetGame();
    setXScore(0);
    setOScore(0);
    setDraws(0);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 font-mono">
      {/* Header */}
      <header className="border-b border-cyan-900/50 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <Zap className="w-6 h-6 text-slate-950" />
            </div>
            <h1 className="text-xl font-bold tracking-wide bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
              TIC-TAC-TOE
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={vsAI}
                onChange={e => setVsAI(e.target.checked)}
                className="accent-cyan-500"
              />
              VS AI
            </label>
            <select
              value={aiDifficulty}
              onChange={e => setAiDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              className="bg-slate-900 border border-cyan-900/50 text-slate-100 text-xs px-2 py-1 rounded accent-cyan-500 focus:border-cyan-500 focus:outline-none"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Score Board */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-slate-900/60 border border-cyan-900/30 rounded-xl p-4 text-center">
            <div className="text-xs text-slate-400 mb-1">PLAYER X (YOU)</div>
            <div className="text-3xl font-bold text-cyan-400">{xScore}</div>
          </div>
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 text-center">
            <div className="text-xs text-slate-400 mb-1">{vsAI ? 'AI (O)' : 'PLAYER O'}</div>
            <div className="text-3xl font-bold text-orange-400">{oScore}</div>
          </div>
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 text-center">
            <div className="text-xs text-slate-400 mb-1">DRAWS</div>
            <div className="text-3xl font-bold text-slate-400">{draws}</div>
          </div>
        </div>

        {/* Best Time */}
        {bestTime !== null && (
          <div className="mb-6 p-3 bg-gradient-to-r from-amber-900/30 to-orange-900/30 border border-amber-900/30 rounded-xl text-center">
            <div className="text-xs text-amber-400 mb-1">⏱ BEST TIME (X WIN)</div>
            <div className="text-lg font-bold text-amber-300">{formatTime(bestTime)}</div>
          </div>
        )}

        {/* Game Board */}
        <div className="flex justify-center mb-6">
          <div 
            className="grid grid-cols-3 gap-2 w-72 h-72 sm:w-80 sm:h-80 md:w-96 md:h-96"
            role="grid"
            aria-label="Tic-tac-toe board"
          >
            {board.map((cell, index) => (
              <button
                key={index}
                onClick={() => handleCellClick(index)}
                disabled={board[index] !== null || status !== 'playing'}
                className={`
                  aspect-square bg-slate-900 border-2 rounded-lg
                  font-bold text-4xl sm:text-5xl md:text-6xl transition-all duration-150
                  ${winningLine?.includes(index) 
                    ? 'bg-cyan-900/50 border-cyan-400 animate-pulse shadow-[0_0_20px_theme(colors.cyan.500)]' 
                    : 'border-slate-700 hover:border-cyan-500/50'}
                  ${cell === 'X' ? 'text-cyan-400' : 'text-orange-400'}
                  ${board[index] === null ? 'hover:bg-slate-800' : ''}
                  ${status !== 'playing' || board[index] !== null ? 'cursor-not-allowed' : 'cursor-pointer'}
                `}
                role="gridcell"
                aria-label={`Cell ${Math.floor(index / 3) + 1}, ${(index % 3) + 1}${cell ? `, ${cell === 'X' ? 'X' : 'O'}` : ', empty'}`}
              >
                {cell === 'X' && <X className="w-full h-full mx-auto" />}
                {cell === 'O' && <Circle className="w-full h-full mx-auto" />}
              </button>
            ))}
          </div>
        </div>

        {/* Status */}
        <div className="text-center mb-6 min-h-[2.5rem]">
          {status === 'playing' && (
            <div className="flex items-center justify-center gap-2 text-slate-300">
              <div className={`w-3 h-3 rounded-full ${currentPlayer === 'X' ? 'bg-cyan-400 animate-pulse' : 'bg-slate-700'}`} />
              <span className="text-lg">
                {currentPlayer === 'X' ? 'Your turn (X)' : vsAI ? 'AI thinking... (O)' : 'Player O turn'}
              </span>
              <div className={`w-3 h-3 rounded-full ${currentPlayer === 'O' ? 'bg-orange-400 animate-pulse' : 'bg-slate-700'}`} />
            </div>
          )}
          {status === 'won' && (
            <div className="flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400 animate-bounce" />
              <span className="text-xl font-bold">
                {winningLine?.[0] !== undefined && board[winningLine[0]] === 'X' 
                  ? 'You won! 🎉' 
                  : vsAI ? 'AI won! 🤖' : 'Player O won!'}
              </span>
              <Trophy className="w-6 h-6 text-amber-400 animate-bounce" />
            </div>
          )}
          {status === 'draw' && (
            <div className="flex items-center justify-center gap-2 text-slate-400">
              <Minus className="w-6 h-6" />
              <span className="text-xl font-bold">It's a draw!</span>
              <Minus className="w-6 h-6" />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={resetGame}
            className="px-6 py-3 bg-slate-800 border border-slate-700 text-slate-100 font-medium rounded-xl hover:border-cyan-500 hover:bg-slate-700 transition-all"
          >
            Next Round
          </button>
          <button
            onClick={resetMatch}
            className="px-6 py-3 bg-slate-800 border border-slate-700 text-slate-100 font-medium rounded-xl hover:border-amber-500 hover:bg-slate-700 transition-all"
          >
            <Shield className="w-5 h-5 inline mr-2" /> Reset Match
          </button>
        </div>
      </main>

      <footer className="border-t border-cyan-900/30 py-4 text-center text-xs text-slate-500">
        Click any empty cell to place your mark. Get three in a row to win!
        <br />
        <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-xs">R</kbd> Restart • <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-xs">M</kbd> Reset Match
      </footer>
    </div>
  );
}

export default TicTacToeGame;
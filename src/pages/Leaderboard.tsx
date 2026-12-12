import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Medal, Gamepad2 } from 'lucide-react';
import { loadScores, type ScoreEntry } from '../lib/scores';

const gameLabels: Record<ScoreEntry['game'], string> = {
  snake: 'Snake',
  pong: 'Pong',
  breakout: 'Breakout',
  '2048': '2048',
  minesweeper: 'Minesweeper',
  memory: 'Memory Match',
  whack: 'Whack-a-Mole',
  tictactoe: 'Tic-Tac-Toe',
  flappy: 'Flappy Bird',
  tetris: 'Tetris',
  'space-invaders': 'Space Invaders',
  dino: 'Dino Runner',
  connect4: 'Connect Four',
  doodle: 'Doodle Jump',
  wordle: 'Word Hunt',
  asteroids: 'Asteroids',
  simon: 'Simon Says',
  'rock-paper-scissors': 'Rock Paper Scissors',
  pacman: 'Pac-Man',
  sudoku: 'Sudoku',
  blackjack: 'Blackjack',
  frogger: 'Frogger',
  pinball: 'Pinball',
};

export default function Leaderboard() {
  const [scores] = useState<ScoreEntry[]>(() => loadScores());

  const top = useMemo(
    () => [...scores].sort((a, b) => b.score - a.score).slice(0, 10),
    [scores]
  );

  const medalColor = (rank: number) =>
    rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-gray-300' : rank === 3 ? 'text-amber-600' : 'text-gray-500';

  return (
    <div>
      <section className="text-center py-8">
        <Trophy className="w-12 h-12 mx-auto text-yellow-400 mb-3" aria-hidden="true" />
        <h1 className="font-display text-3xl md:text-4xl text-cyan-400 mb-2">Leaderboard</h1>
        <p className="text-gray-400">Top 10 scores across all cabinets.</p>
      </section>

      <section aria-label="Top scores" className="max-w-2xl mx-auto">
        {top.length === 0 ? (
          <p className="text-center text-gray-500 py-10">
            No scores yet — be the first to set one!
          </p>
        ) : (
          <ol className="space-y-3">
            {top.map((entry, i) => (
              <li
                key={`${entry.name}-${entry.date}-${i}`}
                className="flex items-center gap-4 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3"
              >
                <span className={`flex items-center gap-1 w-12 ${medalColor(i + 1)}`}>
                  {i < 3 ? (
                    <Medal className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <span className="font-display text-sm">#{i + 1}</span>
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm truncate text-white">{entry.name}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Gamepad2 className="w-3 h-3" aria-hidden="true" />
                    {gameLabels[entry.game] ?? entry.game} · {entry.date}
                  </p>
                </div>
                <span className="font-display text-lg text-cyan-300">
                  {entry.score.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="mt-8 text-center">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

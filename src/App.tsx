import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Gamepad2, Trophy, Hash, Bomb, Brain, Target, Box, Bird, Rocket, Grid } from 'lucide-react';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import SnakeGame from './games/SnakeGame';
import PongGame from './games/PongGame';
import BreakoutGame from './games/BreakoutGame';
import Game2048 from './games/2048Game';
import MinesweeperGame from './games/MinesweeperGame';
import MemoryGame from './games/MemoryGame';
import TicTacToeGame from './games/TicTacToeGame';
import WhackAMoleGame from './games/WhackAMoleGame';
import FlappyBirdGame from './games/FlappyBirdGame';
import TetrisGame from './games/TetrisGame';
import SpaceInvadersGame from './games/SpaceInvadersGame';

const navLinks = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/snake', label: 'Snake', icon: Gamepad2 },
  { to: '/tetris', label: 'Tetris', icon: Box },
  { to: '/space-invaders', label: 'Invaders', icon: Rocket },
  { to: '/flappy', label: 'Flappy', icon: Bird },
  { to: '/tictactoe', label: 'TicTacToe', icon: Grid },
  { to: '/pong', label: 'Pong', icon: Gamepad2 },
  { to: '/breakout', label: 'Breakout', icon: Gamepad2 },
  { to: '/2048', label: '2048', icon: Hash },
  { to: '/minesweeper', label: 'Mines', icon: Bomb },
  { to: '/memory', label: 'Memory', icon: Brain },
  { to: '/whack-a-mole', label: 'Whack', icon: Target },
  { to: '/leaderboard', label: 'Scores', icon: Trophy },
];

export default function App() {
  const location = useLocation();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-body">
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-display text-lg text-cyan-400 shrink-0">
            <Gamepad2 className="w-6 h-6" aria-hidden="true" />
            Arcade Hub
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-1 overflow-x-auto py-2">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={[
                  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors shrink-0',
                  isActive(to)
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white',
                ].join(' ')}
                aria-current={isActive(to) ? 'page' : undefined}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="hidden md:inline">{label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/snake" element={<SnakeGame />} />
          <Route path="/pong" element={<PongGame />} />
          <Route path="/breakout" element={<BreakoutGame />} />
          <Route path="/2048" element={<Game2048 />} />
          <Route path="/minesweeper" element={<MinesweeperGame />} />
          <Route path="/memory" element={<MemoryGame />} />
          <Route path="/whack-a-mole" element={<WhackAMoleGame />} />
          <Route path="/tictactoe" element={<TicTacToeGame />} />
          <Route path="/flappy" element={<FlappyBirdGame />} />
          <Route path="/tetris" element={<TetrisGame />} />
          <Route path="/space-invaders" element={<SpaceInvadersGame />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-800 py-6 text-center text-sm text-gray-500">
        Arcade Hub — Ultimate Retro Gaming Collection
      </footer>
    </div>
  );
}

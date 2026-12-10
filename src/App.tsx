import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Gamepad2, Trophy } from 'lucide-react';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import SnakeGame from './games/SnakeGame';
import PongGame from './games/PongGame';
import BreakoutGame from './games/BreakoutGame';

const navLinks = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/snake', label: 'Snake', icon: Gamepad2 },
  { to: '/pong', label: 'Pong', icon: Gamepad2 },
  { to: '/breakout', label: 'Breakout', icon: Gamepad2 },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

export default function App() {
  const location = useLocation();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-body">
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-display text-lg text-cyan-400">
            <Gamepad2 className="w-6 h-6" aria-hidden="true" />
            Arcade Hub
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={[
                  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive(to)
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white',
                ].join(' ')}
                aria-current={isActive(to) ? 'page' : undefined}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/snake" element={<SnakeGame />} />
          <Route path="/pong" element={<PongGame />} />
          <Route path="/breakout" element={<BreakoutGame />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-800 py-6 text-center text-sm text-gray-500">
        Arcade Hub — play Snake, Pong &amp; Breakout
      </footer>
    </div>
  );
}

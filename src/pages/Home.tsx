import { Link } from 'react-router-dom';
import { Gamepad2, Trophy, ArrowRight } from 'lucide-react';

const games = [
  {
    to: '/snake',
    title: 'Snake',
    description: 'Eat, grow, and don\u2019t bite yourself. Classic arcade action on a 20-grid arena.',
    controls: 'Arrow keys to move · Space to pause / restart',
    color: 'from-green-500 to-emerald-700',
  },
  {
    to: '/pong',
    title: 'Pong',
    description: 'Two-player paddle duel. First to score wins the point; keep rallying until you drop the ball.',
    controls: 'P1: W/S · P2: Arrow keys · Space to restart',
    color: 'from-sky-500 to-blue-700',
  },
  {
    to: '/breakout',
    title: 'Breakout',
    description: 'Smash every brick, catch the power-ups, and clear the whole wall to level up.',
    controls: 'Arrow keys to move · Space to pause',
    color: 'from-fuchsia-500 to-purple-700',
  },
];

export default function Home() {
  return (
    <div>
      <section className="text-center py-10">
        <h1 className="font-display text-4xl md:text-5xl text-cyan-400 mb-4">
          Welcome to Arcade Hub
        </h1>
        <p className="text-xl text-gray-400">
          Pick a cabinet and start playing. Three classics, zero waiting.
        </p>
      </section>

      <section aria-label="Games" className="grid gap-6 md:grid-cols-3">
        {games.map((game) => (
          <Link
            key={game.to}
            to={game.to}
            className="group block rounded-2xl border border-gray-800 bg-gray-900 p-6 transition-transform hover:-translate-y-1 hover:border-gray-700"
          >
            <div
              className={`flex h-32 items-center justify-center rounded-xl bg-gradient-to-br ${game.color}`}
            >
              <Gamepad2 className="w-12 h-12 text-white/90" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl mt-4 mb-2 text-white">
              {game.title}
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-3">
              {game.description}
            </p>
            <p className="text-xs text-gray-500 mb-4">{game.controls}</p>
            <span className="inline-flex items-center gap-1 text-cyan-400 font-medium">
              Play now <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-10 flex justify-center">
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors"
        >
          <Trophy className="w-5 h-5 text-yellow-400" aria-hidden="true" />
          View Leaderboard
        </Link>
      </section>
    </div>
  );
}

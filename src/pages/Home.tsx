import { Link } from 'react-router-dom';
import {
  Gamepad2,
  Trophy,
  ArrowRight,
  Hash,
  Bomb,
  Brain,
  Target,
  Box,
  Bird,
  Rocket,
  Grid,
  Dices,
  Rabbit,
  Cloud,
  Type,
  Zap,
  Music,
  Scissors,
  type LucideIcon,
} from 'lucide-react';

const games: Array<{
  to: string;
  title: string;
  description: string;
  controls: string;
  color: string;
  icon: LucideIcon;
}> = [
  {
    to: '/snake',
    title: 'Snake',
    description: 'Eat, grow, and don’t bite yourself. Classic arcade action on a 20-grid arena.',
    controls: 'Arrow keys to move · Space to pause / restart',
    color: 'from-green-500 to-emerald-700',
    icon: Gamepad2,
  },
  {
    to: '/tetris',
    title: 'Tetris',
    description: 'Stack falling blocks, complete lines, and clear the board before it fills up!',
    controls: 'Arrow keys to move and rotate · Down to drop',
    color: 'from-blue-600 to-indigo-800',
    icon: Box,
  },
  {
    to: '/space-invaders',
    title: 'Space Invaders',
    description: 'Defend Earth from waves of descending alien invaders in this arcade shooter.',
    controls: 'Arrow keys to move · Space to shoot',
    color: 'from-red-600 to-rose-800',
    icon: Rocket,
  },
  {
    to: '/flappy',
    title: 'Flappy Bird',
    description: 'Flap your wings and dodge between retro green pipes to beat high scores.',
    controls: 'Space / Up Arrow to flap',
    color: 'from-yellow-500 to-amber-700',
    icon: Bird,
  },
  {
    to: '/pong',
    title: 'Pong',
    description: 'Paddle duel — keep the rally alive and drop your opponent first.',
    controls: 'P1: W/S · P2: ↑/↓ · Space to restart',
    color: 'from-sky-500 to-blue-700',
    icon: Gamepad2,
  },
  {
    to: '/breakout',
    title: 'Breakout',
    description: 'Smash every brick, catch the power-ups, and clear the whole wall to level up.',
    controls: 'Arrow keys to move · Space to pause',
    color: 'from-fuchsia-500 to-purple-700',
    icon: Gamepad2,
  },
  {
    to: '/2048',
    title: '2048',
    description: 'Slide and merge tiles, chasing that elusive 2048. One wrong move locks you out.',
    controls: 'Arrow keys to slide tiles',
    color: 'from-amber-500 to-orange-700',
    icon: Hash,
  },
  {
    to: '/minesweeper',
    title: 'Minesweeper',
    description: 'Nine-by-nine grid, ten buried bombs. Clear every safe cell in the fastest time.',
    controls: 'Left-click reveal · Right-click flag',
    color: 'from-red-500 to-rose-700',
    icon: Bomb,
  },
  {
    to: '/memory',
    title: 'Memory Match',
    description: 'Flip pairs of cards and hunt all 8 matches. Fewer moves, bigger glory.',
    controls: 'Click two cards to compare',
    color: 'from-purple-500 to-indigo-700',
    icon: Brain,
  },
  {
    to: '/whack-a-mole',
    title: 'Whack-a-Mole',
    description: 'Thirty seconds of pure reflex. The mole gets faster the longer the round lasts.',
    controls: 'Click the mole before it ducks',
    color: 'from-orange-500 to-amber-700',
    icon: Target,
  },
  {
    to: '/tictactoe',
    title: 'Tic-Tac-Toe',
    description: 'Three in a row wins the game. Play against the AI or challenge a friend.',
    controls: 'Click any cell to place your mark',
    color: 'from-teal-500 to-emerald-700',
    icon: Grid,
  },
  {
    to: '/connect4',
    title: 'Connect Four',
    description: 'Drop discs and outsmart the CPU — first to line up four claims the round.',
    controls: 'Click a column to drop your disc',
    color: 'from-rose-500 to-red-700',
    icon: Dices,
  },
  {
    to: '/dino',
    title: 'Dino Runner',
    description: 'Jump the cacti, duck the birds — a speed-ramping endless dash through the night.',
    controls: 'Space / Up to jump · Down to duck',
    color: 'from-lime-500 to-green-700',
    icon: Rabbit,
  },
  {
    to: '/doodle',
    title: 'Doodle Jump',
    description: 'Bounce up the platforms. Spring pads super-jump, breakable ones vanish!',
    controls: '← → to move · Space to jump',
    color: 'from-pink-500 to-rose-700',
    icon: Cloud,
  },
  {
    to: '/wordle',
    title: 'Word Hunt',
    description: 'Crack the hidden 5-letter word in six tries with color-coded hints.',
    controls: 'Type letters · Enter to submit',
    color: 'from-amber-400 to-orange-600',
    icon: Type,
  },
  {
    to: '/asteroids',
    title: 'Asteroids',
    description: 'Vector-ship action. Dodge, blast, and hyperspace through the debris field.',
    controls: '← → turn · ↑ thrust · Space shoot · Shift warp',
    color: 'from-slate-400 to-gray-700',
    icon: Zap,
  },
  {
    to: '/simon',
    title: 'Simon Says',
    description: 'Watch the pads light up, then repeat the sequence as it grows longer each level.',
    controls: 'Click the pads in order',
    color: 'from-indigo-500 to-purple-700',
    icon: Music,
  },
  {
    to: '/rock-paper-scissors',
    title: 'Rock · Paper · Scissors',
    description: 'Call your move and beat the CPU in a fast countdown duel.',
    controls: 'Pick a hand to lock it in',
    color: 'from-red-400 to-pink-600',
    icon: Scissors,
  },
];

export default function Home() {
  return (
    <div>
      <section className="text-center py-10">
        <h1 className="font-display text-4xl md:text-5xl text-cyan-400 mb-4">
          Welcome to Geordan Arcade for Fun
        </h1>
        <p className="text-xl text-gray-400">
          Pick a cabinet and start playing. {games.length} classic 2D games, zero waiting.
        </p>
      </section>

      <section aria-label="Games" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <Link
            key={game.to}
            to={game.to}
            className="group block rounded-2xl border border-gray-800 bg-gray-900 p-6 transition-transform hover:-translate-y-1 hover:border-gray-700"
          >
            <div
              className={`flex h-32 items-center justify-center rounded-xl bg-gradient-to-br ${game.color}`}
            >
              <game.icon className="w-12 h-12 text-white/90" aria-hidden="true" />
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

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
  Smile,
  Coins,
  PawPrint,
  Circle,
  Play,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

const games: Array<{
  to: string;
  title: string;
  description: string;
  controls: string;
  color: string;
  image: string;
  icon: LucideIcon;
  tag?: string;
}> = [
  {
    to: '/snake',
    title: 'Snake',
    description: 'Eat, grow, and don’t bite yourself. Classic arcade action on a 20-grid arena.',
    controls: 'Arrow keys to move · Space to pause / restart',
    color: 'from-green-500 to-emerald-700',
    image: '/images/snake.png',
    icon: Gamepad2,
    tag: 'Classic',
  },
  {
    to: '/tetris',
    title: 'Tetris',
    description: 'Stack falling blocks, complete lines, and clear the board before it fills up!',
    controls: 'Arrow keys to move and rotate · Down to drop',
    color: 'from-blue-600 to-indigo-800',
    image: '/images/tetris.png',
    icon: Box,
    tag: 'Classic',
  },
  {
    to: '/space-invaders',
    title: 'Space Invaders',
    description: 'Defend Earth from waves of descending alien invaders in this arcade shooter.',
    controls: 'Arrow keys to move · Space to shoot',
    color: 'from-red-600 to-rose-800',
    image: '/images/invaders.png',
    icon: Rocket,
    tag: 'Shooter',
  },
  {
    to: '/flappy',
    title: 'Flappy Bird',
    description: 'Flap your wings and dodge between retro green pipes to beat high scores.',
    controls: 'Space / Up Arrow to flap',
    color: 'from-yellow-500 to-amber-700',
    image: '/images/flappy.png',
    icon: Bird,
    tag: 'Reflex',
  },
  {
    to: '/pong',
    title: 'Pong',
    description: 'Paddle duel — keep the rally alive and drop your opponent first.',
    controls: 'P1: W/S · P2: ↑/↓ · Space to restart',
    color: 'from-sky-500 to-blue-700',
    image: '/images/pong.png',
    icon: Gamepad2,
    tag: 'Versus',
  },
  {
    to: '/breakout',
    title: 'Breakout',
    description: 'Smash every brick, catch the power-ups, and clear the whole wall to level up.',
    controls: 'Arrow keys to move · Space to pause',
    color: 'from-fuchsia-500 to-purple-700',
    image: '/images/breakout.png',
    icon: Gamepad2,
    tag: 'Arcade',
  },
  {
    to: '/2048',
    title: '2048',
    description: 'Slide and merge tiles, chasing that elusive 2048. One wrong move locks you out.',
    controls: 'Arrow keys to slide tiles',
    color: 'from-amber-500 to-orange-700',
    image: '/images/2048.png',
    icon: Hash,
    tag: 'Puzzle',
  },
  {
    to: '/minesweeper',
    title: 'Minesweeper',
    description: 'Nine-by-nine grid, ten buried bombs. Clear every safe cell in the fastest time.',
    controls: 'Left-click reveal · Right-click flag',
    color: 'from-red-500 to-rose-700',
    image: '/images/minesweeper.png',
    icon: Bomb,
    tag: 'Logic',
  },
  {
    to: '/memory',
    title: 'Memory Match',
    description: 'Flip pairs of cards and hunt all 8 matches. Fewer moves, bigger glory.',
    controls: 'Click two cards to compare',
    color: 'from-purple-500 to-indigo-700',
    image: '/images/memory.png',
    icon: Brain,
    tag: 'Memory',
  },
  {
    to: '/whack-a-mole',
    title: 'Whack-a-Mole',
    description: 'Thirty seconds of pure reflex. The mole gets faster the longer the round lasts.',
    controls: 'Click the mole before it ducks',
    color: 'from-orange-500 to-amber-700',
    image: '/images/whackamole.png',
    icon: Target,
    tag: 'Reflex',
  },
  {
    to: '/tictactoe',
    title: 'Tic-Tac-Toe',
    description: 'Three in a row wins the game. Play against the AI or challenge a friend.',
    controls: 'Click any cell to place your mark',
    color: 'from-teal-500 to-emerald-700',
    image: '/images/tic_tac_toe.png',
    icon: Grid,
    tag: 'Versus',
  },
  {
    to: '/connect4',
    title: 'Connect Four',
    description: 'Drop discs and outsmart the CPU — first to line up four claims the round.',
    controls: 'Click a column to drop your disc',
    color: 'from-rose-500 to-red-700',
    image: '/images/connect4.png',
    icon: Dices,
    tag: 'Strategy',
  },
  {
    to: '/dino',
    title: 'Dino Runner',
    description: 'Jump the cacti, duck the birds — a speed-ramping endless dash through the night.',
    controls: 'Space / Up to jump · Down to duck',
    color: 'from-lime-500 to-green-700',
    image: '/images/dino.png',
    icon: Rabbit,
    tag: 'Endless',
  },
  {
    to: '/doodle',
    title: 'Doodle Jump',
    description: 'Bounce up the platforms. Spring pads super-jump, breakable ones vanish!',
    controls: '← → to move · Space to jump',
    color: 'from-pink-500 to-rose-700',
    image: '/images/doodle.png',
    icon: Cloud,
    tag: 'Endless',
  },
  {
    to: '/wordle',
    title: 'Word Hunt',
    description: 'Crack the hidden 5-letter word in six tries with color-coded hints.',
    controls: 'Type letters · Enter to submit',
    color: 'from-amber-400 to-orange-600',
    image: '/images/wordle.png',
    icon: Type,
    tag: 'Word',
  },
  {
    to: '/asteroids',
    title: 'Asteroids',
    description: 'Vector-ship action. Dodge, blast, and hyperspace through the debris field.',
    controls: '← → turn · ↑ thrust · Space shoot · Shift warp',
    color: 'from-slate-400 to-gray-700',
    image: '/images/asteroids.png',
    icon: Zap,
    tag: 'Shooter',
  },
  {
    to: '/simon',
    title: 'Simon Says',
    description: 'Watch the pads light up, then repeat the sequence as it grows longer each level.',
    controls: 'Click the pads in order',
    color: 'from-indigo-500 to-purple-700',
    image: '/images/simon.png',
    icon: Music,
    tag: 'Memory',
  },
  {
    to: '/rock-paper-scissors',
    title: 'Rock · Paper · Scissors',
    description: 'Call your move and beat the CPU in a fast countdown duel.',
    controls: 'Pick a hand to lock it in',
    color: 'from-red-400 to-pink-600',
    image: '/images/rps.png',
    icon: Scissors,
    tag: 'Versus',
  },
  {
    to: '/pacman',
    title: 'Pac-Man',
    description: 'Gobble every dot, chase the power pellets, and outmaneuver four hunting ghosts.',
    controls: 'Arrow keys / WASD to move',
    color: 'from-yellow-400 to-amber-600',
    image: '/images/pacman.png',
    icon: Smile,
    tag: 'Classic',
  },
  {
    to: '/sudoku',
    title: 'Sudoku',
    description: 'Fill the 9×9 grid with numbers that never repeat a row, column, or box. Three difficulties.',
    controls: 'Click a cell, then tap a number',
    color: 'from-cyan-500 to-blue-700',
    image: '/images/sudoku.png',
    icon: Grid,
    tag: 'Puzzle',
  },
  {
    to: '/blackjack',
    title: 'Blackjack',
    description: 'Hit, stand, and beat the dealer without busting. Blackjack pays 3:2 — how far will your stack climb?',
    controls: 'Set a bet · Hit / Stand buttons',
    color: 'from-emerald-500 to-green-800',
    image: '/images/blackjack.png',
    icon: Coins,
    tag: 'Casino',
  },
  {
    to: '/frogger',
    title: 'Frogger',
    description: 'Hurdle the traffic, ride the logs, and guide every frog home to a safe pad.',
    controls: 'Arrow keys to move',
    color: 'from-lime-500 to-emerald-700',
    image: '/images/frogger.png',
    icon: PawPrint,
    tag: 'Classic',
  },
  {
    to: '/pinball',
    title: 'Pinball',
    description: 'Charge the plunger, bank off the bumpers, and light every target before the ball drains.',
    controls: 'Space to launch · ←/→ to steer',
    color: 'from-purple-500 to-fuchsia-700',
    image: '/images/pinball.png',
    icon: Circle,
    tag: 'Arcade',
  },
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="text-center py-12 relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/10 blur-3xl rounded-full" />
        </div>
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {games.length} games · zero install · zero waiting
          </div>
          <h1 className="font-display text-5xl md:text-6xl mb-4 leading-tight">
            <span className="text-white">Geordan </span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">
              Arcade
            </span>
          </h1>
          <p className="text-lg text-gray-400 max-w-xl mx-auto">
            Pick a cabinet and start playing right away. Classic 2D action,
            brain-benders, and endless runners — all in your browser.
          </p>
        </div>
      </section>

      {/* Games grid */}
      <section aria-label="Games" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <Link
            key={game.to}
            to={game.to}
            className="group relative flex flex-col rounded-2xl border border-gray-800 bg-gray-900/80 overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-500/40 hover:shadow-[0_8px_40px_-8px_rgba(0,200,255,0.35)]"
          >
            {/* Cover art */}
            <div className={`relative h-44 bg-gradient-to-br ${game.color}`}>
              {game.image ? (
                <img
                  src={game.image}
                  alt={`${game.title} game art`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <game.icon className="w-16 h-16 text-white/80 game-icon" aria-hidden="true" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-transparent to-transparent" />
              {game.tag && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur text-[11px] font-semibold uppercase tracking-wider text-cyan-300 border border-cyan-500/30">
                  {game.tag}
                </span>
              )}
              <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-cyan-500 text-gray-950 shadow-lg">
                  <Play className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="flex flex-col flex-1 p-5">
              <h2 className="font-display text-xl mb-1.5 text-white group-hover:text-cyan-400 transition-colors">
                {game.title}
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                {game.description}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-gray-500">{game.controls}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1.5 text-cyan-400 text-sm font-semibold">
                Play now
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Leaderboard CTA */}
      <section className="mt-12 rounded-2xl border border-gray-800 bg-gray-900/60 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
            <Trophy className="w-6 h-6 text-yellow-400" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg text-white">Beat the top scores</h2>
            <p className="text-sm text-gray-400">Check the leaderboard and see if you can take the crown.</p>
          </div>
        </div>
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 text-gray-950 font-semibold hover:bg-cyan-400 transition-colors"
        >
          View Leaderboard
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

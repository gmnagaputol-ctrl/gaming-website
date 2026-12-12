export type GameKey =
  | 'snake'
  | 'pong'
  | 'breakout'
  | '2048'
  | 'minesweeper'
  | 'memory'
  | 'whack'
  | 'tictactoe'
  | 'flappy'
  | 'tetris'
  | 'space-invaders'
  | 'dino'
  | 'connect4'
  | 'doodle'
  | 'wordle'
  | 'asteroids'
  | 'simon'
  | 'rock-paper-scissors'
  | 'pacman'
  | 'sudoku'
  | 'blackjack'
  | 'frogger'
  | 'pinball';

export interface ScoreEntry {
  name: string;
  score: number;
  game: GameKey;
  date: string;
}

const STORAGE_KEY = 'arcade-hub-scores';
const MAX_ENTRIES = 50;

const seed: ScoreEntry[] = [
  { name: 'NEON_KAT', score: 1420, game: 'breakout', date: '2025-01-12' },
  { name: 'PaddleLord', score: 960, game: 'breakout', date: '2025-01-15' },
  { name: 'Mossy', score: 42, game: 'snake', date: '2025-02-01' },
  { name: 'Zippy', score: 38, game: 'snake', date: '2025-02-03' },
  { name: 'Ace', score: 11, game: 'pong', date: '2025-02-10' },
  { name: 'TileWizard', score: 2048, game: '2048', date: '2025-02-14' },
  { name: 'DefuseMe', score: 850, game: 'minesweeper', date: '2025-02-14' },
  { name: 'MindReader', score: 410, game: 'memory', date: '2025-02-15' },
  { name: 'MoleWhacker', score: 18, game: 'whack', date: '2025-02-15' },
  { name: 'BlockMaster', score: 3400, game: 'tetris', date: '2025-02-16' },
  { name: 'SpaceAce', score: 2200, game: 'space-invaders', date: '2025-02-16' },
  { name: 'FlappyPro', score: 54, game: 'flappy', date: '2025-02-16' },
  { name: 'DinoDasher', score: 680, game: 'dino', date: '2025-02-18' },
  { name: 'FourInRow', score: 4, game: 'connect4', date: '2025-02-18' },
  { name: 'BouncyJump', score: 920, game: 'doodle', date: '2025-02-19' },
  { name: 'WordWizard', score: 400, game: 'wordle', date: '2025-02-19' },
  { name: 'WakaMaster', score: 4850, game: 'pacman', date: '2025-02-20' },
  { name: 'GridGenius', score: 1250, game: 'sudoku', date: '2025-02-20' },
  { name: 'HighRoller', score: 3500, game: 'blackjack', date: '2025-02-21' },
  { name: 'LilyHopper', score: 1120, game: 'frogger', date: '2025-02-21' },
  { name: 'BumperKing', score: 18450, game: 'pinball', date: '2025-02-22' },
];

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveScores(seed);
      return [...seed];
    }
    const parsed = JSON.parse(raw) as ScoreEntry[];
    if (!Array.isArray(parsed)) return [...seed];
    return parsed;
  } catch {
    return [...seed];
  }
}

export function saveScores(entries: ScoreEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage unavailable (private mode etc.) — silently ignore.
  }
}

export function submitScore(entry: ScoreEntry): void {
  const entries = loadScores();
  entries.push(entry);
  const top = entries
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ENTRIES);
  saveScores(top);
}

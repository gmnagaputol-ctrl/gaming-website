export interface ScoreEntry {
  name: string;
  score: number;
  game: 'snake' | 'pong' | 'breakout';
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

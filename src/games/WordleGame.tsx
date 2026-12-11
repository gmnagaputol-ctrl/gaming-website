import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

// 5-letter target words
const WORDS = [
  'CRANE', 'PLOTS', 'BRUSH', 'GRASP', 'SHINE', 'OATHS', 'TRAIL',
  'GLIDE', 'WHISK', 'SPARK', 'BLEND', 'MOSSY', 'FABLE', 'PLUMB',
  'DROVE', 'TAPER', 'KNELT', 'SWAMP', 'RIDGE', 'FROZE', 'MAKER',
  'GHOST', 'PLANT', 'WORMS', 'LIGHT', 'SPICE', 'CLANK', 'EAGLE',
  'STONE', 'HUMOR', 'BRAVE', 'CLOUD', 'GRAND', 'FLARE', 'STICK',
  'OCCUR', 'SMILE', 'DREAM', 'TIGER', 'OCEAN', 'WHALE', 'CRAFT',
  'STORM', 'BLOOM', 'FAINT', 'QUILT', 'ROAST', 'MIRTH', 'PULSE',
];

const ALL_KEYS = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('');

type Status = 'HIT' | 'GOOD' | 'MISS';
type RoundResult = { guess: string; statuses: Status[] };

const isWord = (w: string) => WORDS.includes(w);

function feedback(guess: string, target: string): Status[] {
  const result: Status[] = Array(5).fill('MISS');
  const remaining: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      result[i] = 'HIT';
    } else {
      remaining[target[i]] = (remaining[target[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] !== 'HIT') {
      if ((remaining[guess[i]] || 0) > 0) {
        result[i] = 'GOOD';
        remaining[guess[i]]--;
      }
    }
  }
  return result;
}

const tileColors: Record<Status, string> = {
  HIT: 'bg-green-500 text-white',
  GOOD: 'bg-yellow-400 text-gray-900',
  MISS: 'bg-gray-700 text-gray-300',
};

const keyColors: Record<Status, string> = {
  HIT: 'bg-green-500 text-white',
  GOOD: 'bg-yellow-400 text-gray-900',
  MISS: 'bg-gray-600 text-gray-300',
};

export default function WordleGame() {
  const [target] = useState(() => WORDS[Math.floor(Math.random() * WORDS.length)]);
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [current, setCurrent] = useState('');
  const [done, setDone] = useState<null | 'win' | 'lose'>(null);
  const [shake, setShake] = useState(false);
  const [flips, setFlips] = useState(0);
  const [best, setBest] = useState(0);
  const [plays, setPlays] = useState(0);
  const [wins, setWins] = useState(0);
  const [wordTooShort, setWordTooShort] = useState(false);
  const MAX = 6;

  const keyStatus = useMemo(() => {
    const map: Record<string, Status> = {};
    const rank = (a: Status, b: Status): Status =>
      a === 'HIT' ? 'HIT' : b === 'HIT' ? 'HIT' : a === 'GOOD' ? 'GOOD' : b === 'GOOD' ? 'GOOD' : 'MISS';
    rounds.forEach((r) =>
      r.statuses.forEach((s, i) => {
        const k = r.guess[i];
        if (!map[k] || rank(s, map[k]) !== map[k]) map[k] = s;
      })
    );
    return map;
  }, [rounds]);

  const submitGuess = () => {
    if (done || current.length < 5) return;
    if (!isWord(current)) {
      setWordTooShort(true);
      setShake(true);
      window.setTimeout(() => {
        setShake(false);
        setWordTooShort(false);
      }, 500);
      return;
    }
    const statuses = feedback(current, target);
    const next = [...rounds, { guess: current, statuses }];
    setRounds(next);
    setCurrent('');
    setFlips((f) => f + 1);
    if (statuses.every((s) => s === 'HIT')) {
      setDone('win');
      const w = wins + 1;
      const earned = 1000 - next.length * 100;
      setWins(w);
      setPlays(plays + 1);
      setBest((b) => Math.max(b, earned));
      submitScore({
        name: 'Player',
        score: earned,
        game: 'wordle',
        date: new Date().toISOString().slice(0, 10),
      });
    } else if (next.length >= MAX) {
      setDone('lose');
      setPlays(plays + 1);
    }
  };

  const handleKey = (k: string) => {
    if (done) return;
    if (k === 'ENTER') submitGuess();
    else if (k === 'BACK') {
      if (current.length > 0) setCurrent(current.slice(0, -1));
    } else if (current.length < 5 && /[A-Z]/.test(k)) {
      setCurrent(current + k);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      if (k === 'BACKSPACE') handleKey('BACK');
      else if (k === 'ENTER') handleKey('ENTER');
      else if (k.length === 1 && k >= 'A' && k <= 'Z') handleKey(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, rounds, done]);

  const newGame = () => {
    setRounds([]);
    setCurrent('');
    setDone(null);
  };

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-amber-400 mb-2">WORD HUNT</h1>
      <p className="text-gray-400 text-sm mb-4">
        Guess the 5-letter word in 6 tries. Green = right spot, yellow = in the word, gray = not in word.
      </p>

      {wordTooShort && (
        <p className="text-rose-400 text-sm mb-3 font-display animate-pulse">Not in our word list!</p>
      )}

      {/* Board */}
      <div
        className={`grid grid-rows-6 gap-1.5 ${shake ? 'animate-pulse' : ''}`}
        role="grid"
        aria-label="Word Hunt board"
      >
        {Array.from({ length: MAX }, (_, r) => {
          const filled = r < rounds.length;
          const isCurrent = r === rounds.length && !done;
          const guess = filled ? rounds[r].guess : isCurrent ? current.padEnd(5, ' ') : '      ';
          const statuses = filled ? rounds[r].statuses : null;
          return (
            <div key={r} className="grid grid-cols-5 gap-1.5">
              {guess.split('').map((ch, i) => {
                let cls = 'border-2 border-gray-700 text-gray-100';
                if (isCurrent && ch !== ' ') {
                  cls = 'border-2 border-gray-500 text-gray-100 scale-105 transition-transform';
                }
                if (statuses && ch !== ' ') {
                  cls = tileColors[statuses[i]];
                }
                return (
                  <div
                    key={i}
                    className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded font-display text-2xl ${cls}`}
                  >
                    {filled || isCurrent ? ch : ''}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Result */}
      {done && (
        <div className="mt-5 text-center">
          <p className={`font-display text-2xl mb-3 ${done === 'win' ? 'text-green-400' : 'text-rose-400'}`}>
            {done === 'win' ? `Solved in ${rounds.length}! 🎉` : `The word was ${target}`}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              type="button"
              onClick={newGame}
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-gray-950 font-display font-bold transition-colors"
            >
              New Game
            </button>
            <Link
              to="/"
              className="px-5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 font-display transition-colors"
            >
              Back to Arcade
            </Link>
          </div>
          <div className="flex justify-center gap-8 mt-4 font-display text-sm text-gray-400">
            <span>Played: {plays}</span>
            <span>Won: {wins}</span>
            <span>Best score: <span className="text-yellow-400">{best}</span></span>
          </div>
        </div>
      )}

      {/* On-screen keyboard */}
      {!done && (
        <div className="mt-6 flex flex-col gap-1.5 items-center">
          {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, ri) => (
            <div key={ri} className="flex gap-1.5">
              {ri === 2 && (
                <button
                  type="button"
                  onClick={() => handleKey('ENTER')}
                  className={`px-3 rounded text-xs font-bold ${
                    keyStatus['ENTER'] || 'bg-gray-700 text-gray-300'
                  }`}
                  aria-label="Enter"
                >
                  ↵
                </button>
              )}
              {row.split('').map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKey(k)}
                  className={`w-9 h-12 sm:w-10 rounded text-sm font-display transition-colors ${
                    keyStatus[k] ? keyColors[keyStatus[k]] : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
                  }`}
                >
                  {k}
                </button>
              ))}
              {ri === 2 && (
                <button
                  type="button"
                  onClick={() => handleKey('BACK')}
                  className="px-3 rounded text-xs font-bold bg-gray-700 hover:bg-gray-600 text-gray-200"
                  aria-label="Backspace"
                >
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {flips > 0 && !done && (
        <p className="text-gray-500 text-sm mt-5">Use your keyboard or the buttons above.</p>
      )}
      {done === null && (
        <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300 flex items-center gap-2 text-sm">
          ← Back to Arcade
        </Link>
      )}
    </div>
  );
}

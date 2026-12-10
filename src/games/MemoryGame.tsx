import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const EMOJIS = ['👾', '🚀', '🎮', '⚡', '🔥', '💎', '🕹️', '🛸'];

function shuffledDeck(): string[] {
  const deck = [...EMOJIS, ...EMOJIS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryGame() {
  const [deck, setDeck] = useState<string[]>(shuffledDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(Date.now());
  const savedRef = useRef(false);

  const won = matched.size === deck.length;

  useEffect(() => {
    if (won && !savedRef.current) {
      savedRef.current = true;
      const elapsed = Math.round(
        (Date.now() - startRef.current) / 1000
      );
      const score = Math.max(1, 1000 - moves * 20 - elapsed * 2);
      submitScore({
        name: 'Player',
        score,
        game: 'memory',
        date: new Date().toISOString().slice(0, 10),
      });
      startRef.current = Date.now();
    }
  }, [won, moves]);

  const restart = () => {
    setDeck(shuffledDeck());
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setLock(false);
    startRef.current = Date.now();
    savedRef.current = false;
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  };

  const flip = useCallback(
    (idx: number) => {
      if (lock || flipped.length === 2 || flipped.includes(idx) || matched.has(idx)) return;
      const next = [...flipped, idx];
      setFlipped(next);
      if (next.length === 2) {
        setMoves((m) => m + 1);
        if (deck[next[0]] === deck[next[1]]) {
          setMatched((prev) => new Set([...prev, ...next]));
          setFlipped([]);
        } else {
          setLock(true);
          timerRef.current = window.setTimeout(() => {
            setFlipped([]);
            setLock(false);
          }, 700);
        }
      }
    },
    [deck, flipped, lock, matched]
  );

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const pairsLeft = useMemo(
    () => deck.length / 2 - matched.size,
    [deck.length, matched]
  );

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-purple-400 mb-4">MEMORY MATCH</h1>
      <div className="flex gap-6 mb-4 font-display text-sm">
        <span>
          Moves: <span className="text-purple-400">{moves}</span>
        </span>
        <span>
          Pairs left: <span className="text-pink-400">{pairsLeft}</span>
        </span>
        <button
          onClick={restart}
          className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm hover:bg-gray-700 transition-colors"
        >
          Shuffle
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {deck.map((emoji, idx) => {
          const isUp = flipped.includes(idx) || matched.has(idx);
          return (
            <button
              key={idx}
              onClick={() => flip(idx)}
              aria-label={isUp ? `Card ${emoji}` : 'Hidden card'}
              className={[
                'flex h-16 w-16 items-center justify-center rounded-xl text-3xl transition-all duration-200 sm:h-20 sm:w-20',
                isUp
                  ? matched.has(idx)
                    ? 'bg-gray-700 ring-2 ring-green-500/60'
                    : 'bg-gray-700'
                  : 'bg-gradient-to-br from-purple-800 to-indigo-900 hover:from-purple-700 hover:to-indigo-800',
              ].join(' ')}
            >
              {isUp ? emoji : <span className="text-purple-400/60">?</span>}
            </button>
          );
        })}
      </div>

      {won && (
        <p className="font-display mt-4 text-xl text-green-400">
          Cleared in {moves} moves! 🎉
        </p>
      )}

      <p className="text-gray-500 text-sm mt-3">
        Flip two cards at a time · Match all 8 pairs in as few moves as you can
      </p>
      <Link
        to="/"
        className="mt-4 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}

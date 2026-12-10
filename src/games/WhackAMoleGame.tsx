import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const HOLES = 9;
const GAME_SECONDS = 30;

export default function WhackAMoleGame() {
  const [mole, setMole] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [whacked, setWhacked] = useState<number | null>(null);
  const moleTimerRef = useRef<number | null>(null);
  const savedRef = useRef(false);
  const scoreRef = useRef(0);

  scoreRef.current = score;

  const hideMole = useCallback(() => {
    setMole((cur) => {
      if (cur === null) return cur;
      // Pick a different hole so the mole visibly moves.
      let next = Math.floor(Math.random() * HOLES);
      while (next === cur) next = Math.floor(Math.random() * HOLES);
      return next;
    });
  }, []);

  // Countdown timer.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  // Mole movement: faster as the round goes on.
  useEffect(() => {
    if (!running || mole === null) return;
    const remaining = timeLeft;
    const base = 900 - Math.min(remaining, GAME_SECONDS) * 12; // gets snappier over time
    const delay = Math.max(380, base) + Math.random() * 300;
    moleTimerRef.current = window.setTimeout(() => {
      setMole((cur) => {
        let next = Math.floor(Math.random() * HOLES);
        while (next === cur) next = Math.floor(Math.random() * HOLES);
        return next;
      });
    }, delay);
    return () => {
      if (moleTimerRef.current !== null) clearTimeout(moleTimerRef.current);
    };
  }, [running, mole, timeLeft]);

  // End of round.
  useEffect(() => {
    if (!running || timeLeft > 0) return;
    setRunning(false);
    setFinished(true);
    setMole(null);
    if (!savedRef.current && scoreRef.current > 0) {
      savedRef.current = true;
      submitScore({
        name: 'Player',
        score: scoreRef.current,
        game: 'whack',
        date: new Date().toISOString().slice(0, 10),
      });
    }
  }, [timeLeft, running]);

  const start = () => {
    setScore(0);
    setTimeLeft(GAME_SECONDS);
    setFinished(false);
    setWhacked(null);
    setRunning(true);
    setMole(Math.floor(Math.random() * HOLES));
  };

  const whack = (idx: number) => {
    if (!running || idx !== mole) return;
    setScore((s) => s + 1);
    setWhacked(idx);
    window.setTimeout(() => setWhacked(null), 250);
    hideMole();
  };

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-orange-400 mb-4">WHACK-A-MOLE</h1>
      <div className="flex items-center gap-6 mb-4 font-display text-sm">
        <span>
          Score: <span className="text-orange-400">{score}</span>
        </span>
        <span>
          Time: <span className="text-yellow-400">{timeLeft}s</span>
        </span>
        <button
          onClick={start}
          disabled={running}
          className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {running ? 'In progress…' : finished ? 'Play Again' : 'Start'}
        </button>
      </div>

      <div
        className="grid grid-cols-3 gap-3 rounded-2xl bg-green-950/60 p-4 sm:p-6"
        aria-label="Mole holes"
      >
        {Array.from({ length: HOLES }, (_, i) => (
          <button
            key={i}
            onClick={() => whack(i)}
            aria-label={`Hole ${i + 1}`}
            className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-amber-900/70 sm:h-24 sm:w-24"
          >
            <span className="absolute bottom-2 h-10 w-16 rounded-[50%] bg-black/60 sm:h-12 sm:w-20" />
            <span
              className={[
                'relative text-4xl transition-transform duration-150 sm:text-5xl',
                mole === i ? 'translate-y-0' : 'translate-y-14',
                whacked === i ? 'grayscale' : '',
              ].join(' ')}
            >
              🐹
            </span>
          </button>
        ))}
      </div>

      {finished && (
        <p className="font-display mt-4 text-xl text-green-400">
          Round over — {score} {score === 1 ? 'mole' : 'moles'} whacked!
        </p>
      )}
      {!running && !finished && (
        <p className="text-gray-400 text-sm mt-4">
          Press Start, then smash the mole before it ducks back down!
        </p>
      )}

      <p className="text-gray-500 text-sm mt-3">
        Click the mole · {GAME_SECONDS} second rounds · the mole speeds up over time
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

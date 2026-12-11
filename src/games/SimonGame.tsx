import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Play, Volume2, Trophy } from 'lucide-react';
import { submitScore } from '../lib/scores';

const PAD_COLORS = [
  { bg: 'bg-green-600', glow: 'shadow-green-400/80', ring: 'ring-green-300' },
  { bg: 'bg-red-600', glow: 'shadow-red-400/80', ring: 'ring-red-300' },
  { bg: 'bg-yellow-500', glow: 'shadow-yellow-300/80', ring: 'ring-yellow-200' },
  { bg: 'bg-blue-600', glow: 'shadow-blue-400/80', ring: 'ring-blue-300' },
];

type Phase = 'idle' | 'watch' | 'input' | 'gameover';

export default function SimonGame() {
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(false);

  const timersRef = useRef<number[]>([]);
  const inputLockRef = useRef(false);

  const playTone = (pad: number) => {
    if (muted) return;
    try {
      const ctx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const freqs = [329.63, 261.63, 392.0, 196.0];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freqs[pad];
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
      osc.onended = () => ctx.close();
    } catch {
      // Audio unavailable — game still works.
    }
  };

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const flashPad = (pad: number) => {
    playTone(pad);
    setLitPad(pad);
    timersRef.current.push(
      window.setTimeout(() => {
        setLitPad((cur) => (cur === pad ? null : cur));
      }, 320)
    );
  };

  const startRound = (seq: number[]) => {
    clearTimers();
    inputLockRef.current = true;
    setPhase('watch');
    setSequence(seq);
    setScore(seq.length - 1);
    seq.forEach((pad, i) => {
      timersRef.current.push(
        window.setTimeout(() => {
          flashPad(pad);
          if (i === seq.length - 1) {
            timersRef.current.push(
              window.setTimeout(() => {
                inputLockRef.current = false;
                setPhase('input');
                setInputIndex(0);
              }, 500)
            );
          }
        }, i * 600 + 400)
      );
    });
  };

  const nextSequence = (seq: number[]) => {
    const next = [...seq, Math.floor(Math.random() * 4)];
    startRound(next);
  };

  const handleStart = () => {
    setBest((b) => Math.max(b, 0));
    setScore(0);
    startRound([Math.floor(Math.random() * 4)]);
  };

  const handlePad = (pad: number) => {
    if (phase !== 'input' || inputLockRef.current) return;
    flashPad(pad);
    if (pad === sequence[inputIndex]) {
      if (inputIndex + 1 === sequence.length) {
        inputLockRef.current = true;
        timersRef.current.push(
          window.setTimeout(() => {
            setBest((b) => Math.max(b, sequence.length));
            nextSequence(sequence);
          }, 600)
        );
      } else {
        setInputIndex(inputIndex + 1);
      }
    } else {
      clearTimers();
      inputLockRef.current = true;
      setPhase('gameover');
      submitScore({
        name: 'SIMON',
        score: sequence.length * 10,
        game: 'simon',
        date: new Date().toISOString().slice(0, 10),
      });
      setBest((b) => Math.max(b, sequence.length));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-cyan-400">Simon Says</h1>
        <Link to="/" className="text-sm text-gray-400 hover:text-white transition-colors">
          ← All games
        </Link>
      </div>

      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-center gap-8 mb-4 font-display text-sm">
          <div className="text-center">
            <p className="text-gray-500">Level</p>
            <p className="text-2xl text-white">{score}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500">Best</p>
            <p className="text-2xl text-cyan-300">{best}</p>
          </div>
          <button
            onClick={() => setMuted((m) => !m)}
            className={`flex flex-col items-center text-xs transition-colors ${muted ? 'text-gray-600' : 'text-gray-300'}`}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
            {muted ? 'Muted' : 'Sound on'}
          </button>
        </div>

        <div className="relative rounded-full bg-gray-800 border border-gray-700 p-5 shadow-inner">
          <div className="grid grid-cols-2 gap-4">
            {PAD_COLORS.map((pad, i) => {
              const lit = litPad === i;
              return (
                <button
                  key={i}
                  onClick={() => handlePad(i)}
                  disabled={phase === 'watch'}
                  aria-label={`Simon pad ${i + 1}`}
                  className={[
                    'aspect-square rounded-[40%] border transition-all duration-150 focus:outline-none focus:ring-2',
                    pad.bg,
                    lit
                      ? `shadow-lg ${pad.glow} ${pad.ring} ring-4 scale-105`
                      : 'opacity-80 hover:opacity-100 active:scale-95',
                    phase === 'watch' ? 'cursor-default' : 'cursor-pointer',
                  ].join(' ')}
                />
              );
            })}
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-32 h-32 rounded-full bg-gray-900 border-4 border-gray-700 flex flex-col items-center justify-center text-center px-4">
              {phase === 'idle' && (
                <>
                  <p className="font-display text-lg text-cyan-300 mb-2">SIMON</p>
                  <button
                    onClick={handleStart}
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" /> Start
                  </button>
                </>
              )}
              {phase === 'watch' && (
                <p className="font-display text-sm text-yellow-300 animate-pulse">Watch…</p>
              )}
              {phase === 'input' && (
                <p className="font-display text-sm text-green-300">Your turn!</p>
              )}
              {phase === 'gameover' && (
                <div className="pointer-events-auto">
                  <p className="font-display text-sm text-red-400 mb-2">
                    {score + 1}th step — missed!
                  </p>
                  <button
                    onClick={handleStart}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Retry
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          Repeat the flashing sequence. The pattern grows one pad each level.
        </p>

        <div className="mt-6 flex justify-center">
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <Trophy className="w-4 h-4 text-yellow-400" aria-hidden="true" /> View Leaderboard
          </Link>
        </div>
      </div>
    </div>
  );
}

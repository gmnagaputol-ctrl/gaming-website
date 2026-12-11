import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hand, RotateCcw, Trophy } from 'lucide-react';
import { submitScore } from '../lib/scores';

type Move = 'rock' | 'paper' | 'scissors';

const MOVES: Array<{ key: Move; label: string; icon: string; beats: Move }> = [
  { key: 'rock', label: 'Rock', icon: '✊', beats: 'scissors' },
  { key: 'paper', label: 'Paper', icon: '✋', beats: 'rock' },
  { key: 'scissors', label: 'Scissors', icon: '✌️', beats: 'paper' },
];

function decide(win: Move, lose: Move): 'win' | 'lose' | 'draw' {
  if (win === lose) return 'draw';
  const winner = MOVES.find((m) => m.key === win)!;
  return winner.beats === lose ? 'win' : 'lose';
}

export default function RockPaperScissorsGame() {
  const [playerPick, setPlayerPick] = useState<Move | null>(null);
  const [cpuPick, setCpuPick] = useState<Move | null>(null);
  const [result, setResult] = useState<'win' | 'lose' | 'draw' | null>(null);
  const [score, setScore] = useState({ wins: 0, losses: 0, draws: 0 });
  const [round, setRound] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      resolveRound();
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  const resolveRound = () => {
    if (!playerPick || !cpuPick) return;
    const outcome = decide(playerPick, cpuPick);
    setResult(outcome);
    setRound((r) => r + 1);
    if (outcome === 'win') setScore((s) => ({ ...s, wins: s.wins + 1 }));
    else if (outcome === 'lose') setScore((s) => ({ ...s, losses: s.losses + 1 }));
    else setScore((s) => ({ ...s, draws: s.draws + 1 }));

    submittedRef.current = false;
  };

  const submitScoreOnce = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    submitScore({
      name: 'GAMBLER',
      score: Math.max(score.wins, 1) * 15,
      game: 'rock-paper-scissors',
      date: new Date().toISOString().slice(0, 10),
    });
  };

  const pick = (move: Move) => {
    if (countdown !== null || result !== null) return;
    const cpu = MOVES[Math.floor(Math.random() * 3)].key;
    setPlayerPick(move);
    setCpuPick(cpu);
    setResult(null);
    setCountdown(3);
  };

  const rematch = () => {
    setPlayerPick(null);
    setCpuPick(null);
    setResult(null);
    submitScoreOnce();
  };

  const newSession = () => {
    submitScoreOnce();
    setScore({ wins: 0, losses: 0, draws: 0 });
    setRound(0);
    setPlayerPick(null);
    setCpuPick(null);
    setResult(null);
  };

  const outcomeText =
    result === 'win' ? 'You win the round!' : result === 'lose' ? 'CPU takes it!' : "It's a draw!";

  const outcomeColor =
    result === 'win' ? 'text-green-400' : result === 'lose' ? 'text-red-400' : 'text-yellow-300';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-cyan-400">Rock · Paper · Scissors</h1>
        <Link to="/" className="text-sm text-gray-400 hover:text-white transition-colors">
          ← All games
        </Link>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="grid grid-cols-3 text-center mb-6">
          {[
            { label: 'Wins', value: score.wins, color: 'text-green-400' },
            { label: 'Draws', value: score.draws, color: 'text-yellow-300' },
            { label: 'Losses', value: score.losses, color: 'text-red-400' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-gray-800 bg-gray-900 py-3">
              <p className="font-display text-3xl text-white">{s.value}</p>
              <p className={`text-xs ${s.color}`}>{s.label}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
          <div className="flex items-center justify-around mb-6">
            <div className="text-center flex-1">
              <p className="text-xs text-gray-500 mb-2">You</p>
              <div
                className={`text-7xl h-24 flex items-center justify-center transition-transform ${
                  countdown !== null ? 'animate-pulse scale-110' : 'scale-100'
                } ${result ? 'scale-125' : ''}`}
                aria-label={playerPick ? `You picked ${playerPick}` : 'Your move'}
              >
                {playerPick ? MOVES.find((m) => m.key === playerPick)!.icon : '❔'}
              </div>
            </div>

            <div className="w-16 text-center font-display text-lg text-gray-600">VS</div>

            <div className="text-center flex-1">
              <p className="text-xs text-gray-500 mb-2">CPU</p>
              <div
                className={`text-7xl h-24 flex items-center justify-center transition-transform ${
                  countdown !== null ? 'animate-pulse scale-110' : 'scale-100'
                } ${result ? 'scale-125' : ''}`}
                aria-label={cpuPick ? `CPU picked ${cpuPick}` : 'CPU move'}
              >
                {cpuPick ? MOVES.find((m) => m.key === cpuPick)!.icon : '❔'}
              </div>
            </div>
          </div>

          {countdown !== null ? (
            <p className="text-center font-display text-2xl text-cyan-300 mb-4 animate-pulse">
              {countdown}…
            </p>
          ) : (
            <p className={`text-center font-display text-xl mb-4 ${result ? outcomeColor : 'text-gray-500'}`}>
              {result ? outcomeText : 'Make your move!'}
            </p>
          )}

          {!result && countdown === null ? (
            <div className="grid grid-cols-3 gap-3" role="group" aria-label="Choose your move">
              {MOVES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => pick(m.key)}
                  className="group flex flex-col items-center gap-2 rounded-xl border border-gray-700 bg-gray-800 py-5 transition-all hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <span className="text-4xl transition-transform group-hover:scale-110">{m.icon}</span>
                  <span className="text-sm font-medium text-gray-300 group-hover:text-white">
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center gap-3">
              <button
                onClick={rematch}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition-colors"
              >
                <Hand className="w-4 h-4" aria-hidden="true" /> Next Round
              </button>
              <button
                onClick={newSession}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 font-medium transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> New Session
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          Round {round} played · Rock crushes scissors, scissors cut paper, paper covers rock.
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

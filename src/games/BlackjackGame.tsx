import { useEffect, useState } from 'react';
import { submitScore } from '../lib/scores';

interface Card {
  rank: string;
  suit: string;
  value: number;
}

const RANKS: [string, number][] = [
  ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7], ['8', 8],
  ['9', 9], ['10', 10], ['J', 10], ['Q', 10], ['K', 10], ['A', 11],
];
const SUITS = ['♠', '♥', '♦', '♣'];

function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS)
    for (const [rank, value] of RANKS)
      deck.push({ rank, suit, value });
  // Fisher-Yates
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function handValue(hand: Card[]): number {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    total += c.value;
    if (c.rank === 'A') aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

function CardView({ card, hidden }: { card: Card; hidden?: boolean }) {
  const red = card.suit === '♥' || card.suit === '♦';
  if (hidden)
    return (
      <div className="flex h-20 w-14 items-center justify-center rounded-lg border-2 border-gray-500 bg-indigo-900 text-2xl">
        🂠
      </div>
    );
  return (
    <div className="relative flex h-20 w-14 flex-col items-center justify-center rounded-lg border-2 bg-white shadow-md">
      <span className={`text-2xl font-bold ${red ? 'text-rose-600' : 'text-gray-900'}`}>{card.rank}</span>
      <span className={`text-xl ${red ? 'text-rose-600' : 'text-gray-900'}`}>{card.suit}</span>
      <span className={`absolute left-1 top-0.5 text-[10px] font-bold ${red ? 'text-rose-600' : 'text-gray-900'}`}>
        {card.rank}
      </span>
    </div>
  );
}

export default function BlackjackGame() {
  const [deck, setDeck] = useState<Card[]>([]);
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [bet, setBet] = useState(10);
  const [balance, setBalance] = useState(100);
  const [phase, setPhase] = useState<'bet' | 'player' | 'dealer' | 'done'>('bet');
  const [message, setMessage] = useState('Place your bet and deal!');
  const [result, setResult] = useState<'' | 'win' | 'lose' | 'push' | 'blackjack'>('');
  const [scoreName, setScoreName] = useState('Player');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const dealerHidden = phase === 'player' || phase === 'bet';

  const deal = () => {
    if (bet <= 0 || bet > balance || phase !== 'bet') return;
    const d = makeDeck();
    const p = [d.pop()!, d.pop()!];
    const dl = [d.pop()!, d.pop()!];
    setDeck(d);
    setPlayer(p);
    setDealer(dl);
    const pVal = handValue(p);
    if (pVal === 21) {
      setResult('blackjack');
      setPhase('done');
      const winAmt = Math.round(bet * 2.5);
      setBalance((b) => b + winAmt);
      setMessage(`BLACKJACK! You win $${winAmt}`);
      return;
    }
    setPhase('player');
    setMessage('Hit or stand?');
    setResult('');
  };

  const hit = () => {
    if (phase !== 'player') return;
    const d = deck.slice();
    const p = [...player, d.pop()!];
    setDeck(d);
    setPlayer(p);
    const v = handValue(p);
    if (v > 21) {
      setPhase('done');
      setResult('lose');
      setBalance((b) => b - bet);
      setMessage(`Bust! ${v} — you lose $${bet}`);
    } else if (v === 21) {
      setPhase('done');
      finishRound(p, dealer, 'player');
    }
  };

  const stand = () => {
    if (phase !== 'player') return;
    setPhase('dealer');
  };

  // dealer draws when it's their turn — local arrays so the loop never sees stale state
  useEffect(() => {
    if (phase !== 'dealer') return;
    let dk = deck.slice();
    let dl = dealer.slice();
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      if (handValue(dl) < 17) {
        dl = [...dl, dk.pop()!];
        setDeck(dk.slice());
        setDealer(dl.slice());
        setTimeout(tick, 500);
      } else {
        const pVal = handValue(player);
        const dVal = handValue(dl);
        if (dVal > 21) {
          setResult('win');
          setBalance((b) => b + bet * 2);
          setMessage(`Dealer busts with ${dVal}! You win $${bet * 2}`);
        } else if (pVal > dVal) {
          setResult('win');
          setBalance((b) => b + bet * 2);
          setMessage(`${pVal} beats ${dVal} — you win $${bet * 2}`);
        } else if (pVal < dVal) {
          setResult('lose');
          setBalance((b) => b - bet);
          setMessage(`${pVal} vs ${dVal} — dealer wins. You lose $${bet}`);
        } else {
          setResult('push');
          setMessage(`Push at ${pVal}. Bet returned.`);
        }
        setPhase('done');
      }
    };
    const id = setTimeout(tick, 400);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const finishRound = (p: Card[], dl: Card[], why: 'player' | 'auto') => {
    if (why === 'player' && handValue(p) === 21) {
      const dVal = handValue(dl);
      if (dVal === 21) {
        setResult('push');
        setPhase('done');
        setMessage('Both 21 — push.');
      } else {
        setResult('win');
        setBalance((b) => b + bet * 2);
        setPhase('done');
        setMessage(`21! You win $${bet * 2}`);
      }
    }
  };

  const nextRound = () => {
    setPlayer([]);
    setDealer([]);
    setResult('');
    setMessage(balance <= 0 ? 'Out of chips — new balance of $100!' : 'Place your bet and deal!');
    setBalance((b) => (b <= 0 ? 100 : b));
    setPhase('bet');
  };

  const dealerVal = handValue(dealer);
  const playerVal = handValue(player);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-lg font-bold">
        Balance: <span className="text-emerald-400">${balance}</span>
        {result !== '' && phase === 'done' && (
          <span
            className={`ml-4 rounded px-2 py-0.5 text-sm ${
              result === 'push'
                ? 'bg-gray-700 text-gray-300'
                : result === 'lose'
                  ? 'bg-rose-700 text-white'
                  : 'bg-emerald-700 text-white'
            }`}
          >
            {result === 'blackjack' ? 'BLACKJACK ×2.5!' : result === 'win' ? 'WIN' : result === 'lose' ? 'LOSE' : 'PUSH'}
          </span>
        )}
      </div>

      <div className="flex w-full max-w-xl flex-col items-center gap-5 rounded-xl bg-gradient-to-b from-emerald-950 to-emerald-900 p-6 shadow-inner">
        <div>
          <p className="mb-1 text-center text-sm font-bold text-gray-300">
            Dealer {!dealerHidden && dealer.length > 0 ? ` (${dealerVal})` : ''}
          </p>
          <div className="flex gap-2">
            {dealer.map((c, i) => (
              <CardView key={i} card={c} hidden={dealerHidden && i === 1} />
            ))}
            {dealer.length === 0 && <div className="text-gray-500">—</div>}
          </div>
        </div>

        <p className="font-mono text-base text-yellow-300">{message}</p>

        <div>
          <p className="mb-1 text-center text-sm font-bold text-gray-300">
            You {player.length > 0 ? `(${playerVal})` : ''}
          </p>
          <div className="flex gap-2">
            {player.map((c, i) => (
              <CardView key={i} card={c} />
            ))}
            {player.length === 0 && <div className="text-gray-500">—</div>}
          </div>
        </div>
      </div>

      {phase === 'bet' && (
        <div className="flex items-center gap-2">
          {[5, 10, 25, 50].map((v) => (
            <button
              key={v}
              onClick={() => setBet(v)}
              disabled={v > balance}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                bet === v ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-white hover:bg-gray-600'
              } disabled:opacity-30`}
            >
              ${v}
            </button>
          ))}
          <button
            onClick={deal}
            disabled={bet > balance}
            className="rounded bg-emerald-600 px-5 py-1.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            Deal
          </button>
        </div>
      )}

      {phase === 'player' && (
        <div className="flex gap-3">
          <button
            onClick={hit}
            className="rounded bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-500"
          >
            Hit
          </button>
          <button
            onClick={stand}
            className="rounded bg-rose-600 px-6 py-2 text-sm font-bold text-white hover:bg-rose-500"
          >
            Stand
          </button>
        </div>
      )}

      {phase === 'done' && (
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={nextRound}
            className="rounded bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-500"
          >
            {balance <= 0 ? 'Refill Chips & Play Again' : 'Next Hand'}
          </button>
          {scoreSubmitted ? (
            <p className="text-sm text-emerald-400">Score submitted ✓</p>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={scoreName}
                onChange={(e) => setScoreName(e.target.value)}
                maxLength={16}
                className="w-40 rounded bg-gray-800 px-3 py-1.5 text-center text-sm text-white border border-gray-600 focus:outline-none focus:border-indigo-400"
                placeholder="Your name"
              />
              <button
                onClick={() => {
                  submitScore({ name: scoreName.trim() || 'Player', score: balance, game: 'blackjack', date: new Date().toISOString().slice(0, 10) });
                  setScoreSubmitted(true);
                }}
                className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                Submit Score
              </button>
            </div>
          )}
        </div>
      )}
      <p className="text-sm text-gray-400">
        Blackjack pays 3:2 (2.5×). Hit, stand — the dealer must hit to 17.
      </p>
    </div>
  );
}

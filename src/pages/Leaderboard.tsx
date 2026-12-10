import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface Score {
  player1: number;
  player2: number;
}

export default function Leaderboard() {
  const [scores, setScores] = useState<Score>({ player1: 0, player2: 0 });
  const [sortedScores, setSortedScores] = useState<Score[]>([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchScores = async () => {
      try {
        const response = await fetch('/api/scores');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const data = await response.json();
        setScores(data);
        setSortedScores(data.sort((a, b) => b.player1 - a.player1));
        setLoading(false);
      } catch (error) {
        setError(error.message);
      }
    };

    fetchScores();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Leaderboard</h1>
      <ul className="text-2xl font-display mb-4">
        <li className="text-green-400">Player 1: {scores.player1}</li>
        <li className="text-blue-400">Player 2: {scores.player2}</li>
      </ul>
      <button
        onClick={() => navigate('/games')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Back to Games
      </button>
    </div>
  );
}

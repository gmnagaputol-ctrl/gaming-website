import React from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import SnakeGame from './games/SnakeGame';
import PongGame from './games/PongGame';
import BreakoutGame from './games/BreakoutGame';
import Leaderboard from './pages/Leaderboard';
import './index.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/games" element={<Games />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Welcome to Arcade Hub</h1>
      <p className="text-xl mb-4">Choose a game to play!</p>
      <button
        onClick={() => navigate('/games')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Play Games
      </button>
    </div>
  );
}

function Games() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Games</h1>
      <button
        onClick={() => navigate('/leaderboard')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Leaderboard
      </button>
      <button
        onClick={() => navigate('/leaderboard')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Snake
      </button>
      <button
        onClick={() => navigate('/leaderboard')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Pong
      </button>
      <button
        onClick={() => navigate('/leaderboard')} 
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Breakout
      </button>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/games" element={<Games />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}


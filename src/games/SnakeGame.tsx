import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface Score {
  id: number;
  player: string;
  score: number;
  date: string;
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  // Snake and food configuration
  const gridSize = 20;
  const canvasWidth = 400;
  const canvasHeight = 400;

  // Initialize game state
  const [snake, setSnake] = useState([{ x: 2, y: 2 }]);
  const [food, setFood] = useState({ x: 2, y: 2 });
  const [direction, setDirection] = useState({ x: 0, y: 0 });

  const navigate = useNavigate();

  // Generate random food position
  const generateFood = useCallback(() => {
    const maxX = Math.floor(canvasWidth / gridSize) - 1;
    const maxY = Math.floor(canvasHeight / gridSize) - 1;
    let newX, newY;
    do {
      newX = Math.floor(Math.random() * (maxX + 1));
      newY = Math.floor(Math.random() * (maxY + 1));
    } while (
      snake.some((segment) => segment.x === newX && segment.y === newY)
    );
    setFood({ x: newX, y: newY });
  }, [snake]);

  const checkCollision = useCallback((head: { x: number; y: number }) => {
    // Wall collision
    if (head.x < 0 || head.x >= canvasWidth / gridSize ||
        head.y < 0 || head.y >= canvasHeight / gridSize) {
      return true;
    }
    // Self collision
    if (snake.slice(1).some((segment) => segment.x === head.x && segment.y === head.y)) {
      return true;
    }
    return false;
  }, [snake]);

  const moveSnake = useCallback(() => {
    if (gameOver || paused) return;

    const head = { ...snake[0] };
    head.x += direction.x;
    head.y += direction.y;

    if (checkCollision(head)) {
      setGameOver(true);
      return;
    }

    const newSnake = [head, ...snake.slice(1)];
    setSnake(newSnake);

    // Check if food eaten
    if (head.x === food.x && head.y === food.y) {
      setScore((prev) => prev + 1);
      generateFood();
      // Grow snake
      const tail = snake[snake.length - 1];
      newSnake.push(tail);
    }
  }, [snake, direction, food, gameOver, paused, checkCollision, generateFood]);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          if (gameOver) {
            // Reset game
            setSnake([{ x: 2, y: 2 }]);
            setFood({ x: 2, y: 2 });
            setDirection({ x: 0, y: 0 });
            setScore(0);
            setGameOver(false);
          } else {
            setPaused(!paused);
          }
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [direction, gameOver, paused]);

  // Game loop
  useEffect(() => {
    const interval = setInterval(moveSnake, 100);
    return () => clearInterval(interval);
  }, [moveSnake]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw snake
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00ff00' : '#00aa00';
      ctx.fillRect(
        segment.x * gridSize,
        segment.y * gridSize,
        gridSize - 2,
        gridSize - 2
      );
    });

    // Draw food
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(
      food.x * gridSize,
      food.y * gridSize,
      gridSize - 2,
      gridSize - 2
    );

    // Draw score
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`Score: ${score}`, 10, 30);

    if (gameOver) {
      ctx.fillStyle = '#ff0000';
      ctx.font = '40px monospace';
      ctx.fillText('GAME OVER', canvasWidth / 2 - 80, canvasHeight / 2);
    }
    if (paused && !gameOver) {
      ctx.fillStyle = '#ffff00';
      ctx.font = '30px monospace';
      ctx.fillText('PAUSED', canvasWidth / 2 - 60, canvasHeight / 2);
    }
  }, [snake, food, score, gameOver, paused]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Snake</h1>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className="border border-gray-600"
        />
        <div className="absolute top-2 right-2 text-sm text-gray-400">
          Use arrow keys to move, space to pause/restart
        </div>
      </div>
      <div className="mt-4 text-xl">Score: {score}</div>
      <button
        onClick={() => navigate('/games')}
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Back to Games
      </button>
    </div>
  );
}

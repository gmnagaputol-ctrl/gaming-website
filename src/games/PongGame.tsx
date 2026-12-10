import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface Score {
  player1: number;
  player2: number;
}

export default function PongGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();

  // Game state
  const [score, setScore] = useState<Score>({ player1: 0, player2: 0 });
  const [ball, setBall] = useState({ x: 400, y: 200 });
  const [ballVelocity, setBallVelocity] = useState({ x: 5, y: 5 });
  const [paddle1Y, setPaddle1Y] = useState(150);
  const [paddle2Y, setPaddle2Y] = useState(150);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState('');

  const canvasWidth = 800;
  const canvasHeight = 400;
  const paddleWidth = 10;
  const paddleHeight = 80;
  const ballSize = 10;

  // Paddle movement speed
  const paddleSpeed = 8;

  const moveBall = useCallback(() => {
    if (gameOver) return;

    setBall(prev => {
      let newX = prev.x + ballVelocity.x;
      let newY = prev.y + ballVelocity.y;

      // Ball collision with top/bottom walls
      if (newY < 0 || newY > canvasHeight - ballSize) {
        setBallVelocity(prev => ({ ...prev, y: -prev.y }));
        newY = Math.max(0, Math.min(newY, canvasHeight - ballSize));
      }
    
      // Ball collision with paddles
      if (
        (newX < paddleWidth &&
          newY > paddle1Y &&
          newY < paddle1Y + paddleHeight) ||
        (newX > canvasWidth - paddleWidth &&
          newY > paddle2Y &&
          newY < paddle2Y + paddleHeight)
      ) {
        setBallVelocity(prev => ({ ...prev, x: -prev.x }));
        // Add spin effect
        const paddleCenter = (
          newX < paddleWidth ? paddle1Y + paddleHeight / 2 : paddle2Y + paddleHeight / 2
        );
        const diffFromCenter = newY - paddleCenter;
        setBallVelocity(prev => ({
          ...prev,
          y: (diffFromCenter / 20) * (Math.random() > 0.5 ? 1 : -1)
        }));
      }

      // Goal scored
      if (newX < 0 || newX > canvasWidth - ballSize) {
        if (newX < 0) {
          setScore(prev => ({ ...prev, player2: prev.player2 + 1 }));
          setWinner('Player 2');
        } else {
          setScore(prev => ({ ...prev, player1: prev.player1 + 1 }));
          setWinner('Player 1');
        }
        setBall({ x: canvasWidth / 2, y: canvasHeight / 2 });
        setBallVelocity({ x: 5, y: 5 });
        setGameOver(true);
      }

      return { x: newX, y: newY };
    });
  }, [ballVelocity, gameOver]);

  const movePaddle1 = useCallback((direction: 'up' | 'down') => {
    setPaddle1Y(prev => {
      const newY = direction === 'up' ? prev - paddleSpeed : prev + paddleSpeed;
      return Math.max(0, Math.min(newY, canvasHeight - paddleHeight));
    });
  }, []);

  const movePaddle2 = useCallback((direction: 'up' | 'down') => {
    setPaddle2Y(prev => {
      const newY = direction === 'up' ? prev - paddleSpeed : prev + paddleSpeed;
      return Math.max(0, Math.min(newY, canvasHeight - paddleHeight));
    });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver) {
        if (e.key === ' ') {
          // Reset game
          setScore({ player1: 0, player2: 0 });
          setBall({ x: canvasWidth / 2, y: canvasHeight / 2 });
          setBallVelocity({ x: 5, y: 5 });
          setPaddle1Y(150);
          setPaddle2Y(150);
          setGameOver(false);
          setWinner('');
        }
        return;
      }

      switch (e.key) {
        case 'w':
          movePaddle1('up');
          break;
        case 's':
          movePaddle1('up');
          break;
        case 'ArrowUp':
          movePaddle2('up');
          break;
        case 'ArrowDown':
          movePaddle2('down');
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameOver, movePaddle1, movePaddle2]);

  // Game loop
  useEffect(() => {
    const interval = setInterval(moveBall, 16);
    return () => clearInterval(interval);
  }, [moveBall]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw paddles
    ctx.fillStyle = '#fff';
    // Player 1 paddle
    ctx.fillRect(0, paddle1Y, paddleWidth, paddleHeight);
    // Player 2 paddle
    ctx.fillRect(canvasWidth - paddleWidth, paddle2Y, paddleWidth, paddleHeight);

    // Draw ball
    ctx.fillStyle = '#fff';
    ctx.fillRect(ball.x, ball.y, ballSize, ballSize);

    // Draw net
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2, 0);
    ctx.lineTo(canvasWidth / 2, canvasHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw scores
    ctx.fillStyle = '#fff';
    ctx.font = '40px monospace';
    ctx.fillText(score.player1, canvasWidth / 4, 50);
    ctx.fillText(score.player2, (3 * canvasWidth) / 4, 50);

    if (gameOver) {
      ctx.fillStyle = '#ff0';
      ctx.font = '60px monospace';
      ctx.fillText(`${winner} Wins!`, canvasWidth / 2 - 100, canvasHeight / 2);
      ctx.font = '20px monospace';
      ctx.fillText('Press space to play again', canvasWidth / 2 - 100, canvasHeight / 2 + 40);
    }
  }, [ball, paddle1Y, paddle2Y, score, gameOver, winner]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Pong</h1>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className="border border-gray-600"
        />
        <div className="absolute top-2 right-2 text-sm text-gray-400">
          <div>Player 1: W/S (up/down)</div>
          <div>Player 2: Arrow keys</div>
          <div>Space to restart</div>
        </div>
      </div>
      <div className="mt-4 text-2xl font-display">
        <span className="text-green-400">{score.player1}</span> - {' '}
        <span className="text-blue-400">{score.player2}</span>
      </div>
      <button
        onClick={() => navigate('/games')}
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-display"
      >
        Back to Games
      </button>
    </div>
  );
}

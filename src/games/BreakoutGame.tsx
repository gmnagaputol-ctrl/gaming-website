import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  destroyed: boolean;
  color: string;
}

interface Score {
  score: number;
  lives: number;
}

export default function BreakoutGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();

  // Game state
  const [score, setScore] = useState<Score>({ score: 0, lives: 3 });
  const [ball, setBall] = useState({ x: 400, y: 300 });
  const [ballVelocity, setBallVelocity] = useState({ x: 5, y: -5 });
  const [paddleY, setPaddleY] = useState(340);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [bricks, setBricks] = useState<Brick[]>([]);
  const [powerUp, setPowerUp] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  const canvasWidth = 800;
  const canvasHeight = 500;
  const ballSize = 10;
  const paddleWidth = 120;
  const paddleHeight = 20;

  // Initialize bricks
  const initBricks = useCallback(() => {
    const rows = 5;
    const cols = 10;
    const brickWidth = (canvasWidth - 20) / cols;
    const brickHeight = 30;
    const colors = ['#ff0000', '#ff6600', '#ffcc00', '#00ff00', '#0066ff'];
    const newBricks: Brick[] = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const color = colors[row % colors.length];
        newBricks.push({
          x: 10 + col * brickWidth,
          y: 50 + row * brickHeight,
          width: brickWidth,
          height: brickHeight,
          destroyed: false,
          color,
        });
      }
    }
    setBricks(newBricks);
  }, [canvasWidth]);

  const checkBallBrickCollision = useCallback((ballX: number, ballY: number) => {
    let brickHit = null;
    bricks.forEach((brick) => {
      if (!brick.destroyed &&
          ballX > brick.x &&
          ballX < brick.x + brick.width &&
          ballY > brick.y &&
          ballY < brick.y + brick.height) {
        brickHit = brick;
      }
    });
    return brickHit;
  }, [bricks]);

  const moveBall = useCallback(() => {
    if (gameOver || paused) return;

    setBall(prev => {
      let newX = prev.x + ballVelocity.x;
      let newY = prev.y + ballVelocity.y;

      // Ball collision with walls
      if (newX < 0 || newX > canvasWidth - ballSize) {
        setBallVelocity(prev => ({ ...prev, x: -prev.x }));
        newX = Math.max(0, Math.min(newX, canvasWidth - ballSize));
      }
      if (newY < 0) {
        setBallVelocity(prev => ({ ...prev, y: -prev.y }));
        newY = 5;
      }

      // Ball collision with paddle
      if (
        newX > paddleY &&
        newX < paddleY + paddleWidth &&
        newY > canvasHeight - paddleHeight - ballSize
      ) {
        setBallVelocity(prev => ({
          ...prev,
          y: -Math.abs(prev.y) - 2,
          x: ((newX - paddleY) - paddleWidth / 2) / (paddleWidth / 2) * 8
        }));
      }

      // Check brick collision
      const brickHit = checkBallBrickCollision(newX, newY);
      if (brickHit) {
        setBallVelocity(prev => ({ ...prev, y: -prev.y }));
        setScore(prev => ({ ...prev, score: prev.score + 10 }));
        brickHit.destroyed = true;

        // Check for power-up drop
        if (Math.random() < 0.1) {
          setPowerUp({ x: brickHit.x + brickHit.width / 2, y: brickHit.y + brickHit.height / 2, active: true });
        }
      }

      return { x: newX, y: newY };
    });
  }, [ballVelocity, gameOver, paused, paddleY, checkBallBrickCollision]);

  const movePaddle = useCallback((direction: 'left' | 'right') => {
    setPaddleY(prev => {
      const newX = direction === 'left' ? prev - 8 : prev + 8;
      return Math.max(0, Math.min(newX, canvasWidth - paddleWidth));
    });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver) {
        if (e.key === ' ') {
          initBricks();
          setScore({ score: 0, lives: 3 });
          setBall({ x: canvasWidth / 2, y: canvasHeight / 2 });
          setBallVelocity({ x: 5, y: -5 });
          setPaddleY(340);
          setGameOver(false);
          setPaused(false);
          setPowerUp({ x: 0, y: 0, active: false });
        }
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          movePaddle('left');
          break;
        case 'ArrowRight':
          movePaddle('right');
          break;
        case ' ':
          setPaused(!paused);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameOver, paused, movePaddle]);

  // Paddle follow power-up
  useEffect(() => {
    if (powerUp.active) {
      const dx = powerUp.x - (paddleY + paddleWidth / 2);
      if (Math.abs(dx) > 2) {
        setPaddleY(prev => prev + Math.sign(dx) * 4);
      }
    }
  }, [powerUp, paddleY]);

  // Remove power-up when collected
  const collectPowerUp = useCallback(() => {
    if (powerUp.active &&
        ball.x > powerUp.x - 20 &&
        ball.x < powerUp.x + 20 &&
        ball.y > powerUp.y - 20 &&
        ball.y < powerUp.y + 20) {
      setPowerUp({ x: 0, y: 0, active: false });
      // Give extra life or points
      setScore(prev => ({ ...prev, score: prev.score + 50, lives: Math.min(prev.lives + 1, 5) }));
    }
  }, [powerUp, ball]);

  // Check if all bricks destroyed
  const checkLevelComplete = useCallback(() => {
    if (!bricks.some((brick) => !brick.destroyed)) {
      setScore(prev => ({ ...prev, score: prev.score + 1000 }));
      initBricks();
      setBallVelocity(prev => ({ ...prev, x: prev.x > 0 ? 8 : -8 }));
    }
  }, [bricks]);

  // Game loop
  useEffect(() => {
    const interval = setInterval(() => {
      moveBall();
      collectPowerUp();
      checkLevelComplete();
    }, 16);
    return () => clearInterval(interval);
  }, [moveBall, collectPowerUp, checkLevelComplete]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw bricks
    bricks.forEach((brick) => {
      if (!brick.destroyed) {
        ctx.fillStyle = brick.color;
        ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
      }
    });

    // Draw paddle
    ctx.fillStyle = '#fff';
    ctx.fillRect(paddleY, canvasHeight - paddleHeight, paddleWidth, paddleHeight);

    // Draw ball
    ctx.fillStyle = '#fff';
    ctx.fillRect(ball.x, ball.y, ballSize, ballSize);

    // Draw power-up
    if (powerUp.active) {
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(powerUp.x, powerUp.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '12px monospace';
      ctx.fillText('+', powerUp.x - 4, powerUp.y + 14);
    }

    // Draw score and lives
    ctx.fillStyle = '#fff';
    ctx.font = '24px monospace';
    ctx.fillText(`Score: ${score.score}`, 10, 30);
    ctx.fillText(`Lives: ${score.lives}`, 10, 60);

    // Draw pause overlay
    if (paused && !gameOver) {
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = '#fff';
      ctx.font = '40px monospace';
      ctx.fillText('PAUSED', canvasWidth / 2 - 60, canvasHeight / 2);
    }

    // Draw game over
    if (gameOver) {
      ctx.fillStyle = '#ff0000';
      ctx.font = '40px monospace';
      ctx.fillText('GAME OVER', canvasWidth / 2 - 80, canvasHeight / 2 - 40);
      ctx.fillStyle = '#fff';
      ctx.font = '20px monospace';
      ctx.fillText(`Final Score: ${score.score}`, canvasWidth / 2 - 80, canvasHeight / 2);
      ctx.fillText('Press space to restart', canvasWidth / 2 - 100, canvasHeight / 2 + 40);
    }
  }, [ball, paddleY, score, bricks, paused, gameOver, powerUp]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-display mb-4">Breakout</h1>
      <div className="relative">
        <canvas
          ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
          className="border border-gray-600"
        />
        <div className="absolute top-2 right-2 text-sm text-gray-400">
          <div>Arrow keys to move, space to pause</div>
          <div>Destroy all bricks to level up!</div>
        </div>
      </div>
      <div className="mt-4 text-xl font-display">
        <span className="text-yellow-400">Lives: {score.lives}</span>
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

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const W = 500;
const H = 260;
const GROUND_Y = H - 30;
const DINO_X = 60;
const DINO_W = 34;
const DINO_H = 34;
const DUCK_H = 18;
const GRAVITY = 0.6;
const JUMP_V = -11;

type Obstacle = {
  x: number;
  w: number;
  h: number;
  kind: 'cactus' | 'bird';
};

export default function DinoRunnerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const state = useRef({
    y: GROUND_Y - DINO_H,
    vy: 0,
    ducking: false,
    onGround: true,
    obstacles: [] as Obstacle[],
    speed: 5,
    distance: 0,
    frame: 0,
    over: false,
    startRequested: false,
  });
  const savedRef = useRef(false);

  const spawnObstacle = () => {
    const s = state.current;
    const isBird = s.speed > 6 && Math.random() < 0.3;
    if (isBird) {
      const flightH = GROUND_Y - 20 - Math.floor(Math.random() * 30);
      s.obstacles.push({ x: W + 20, w: 32, h: 22, kind: 'bird' });
      s.obstacles[s.obstacles.length - 1].h = flightH - (GROUND_Y - 20);
    } else {
      const n = 1 + Math.floor(Math.random() * 2);
      s.obstacles.push({ x: W + 20, w: 14 * n, h: 28 + n * 4, kind: 'cactus' });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (s.over) {
          s.y = GROUND_Y - DINO_H;
          s.vy = 0;
          s.ducking = false;
          s.onGround = true;
          s.obstacles = [];
          s.speed = 5;
          s.distance = 0;
          s.frame = 0;
          s.over = false;
          savedRef.current = false;
          setGameOver(false);
          setScore(0);
        } else {
          s.startRequested = true;
          if (s.onGround) {
            s.vy = JUMP_V;
            s.onGround = false;
            s.ducking = false;
          }
        }
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        s.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') state.current.ducking = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let animationId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const update = () => {
      const s = state.current;
      if (s.over || !s.startRequested) return;

      s.frame++;
      s.distance += s.speed;
      s.speed = 5 + s.distance / 1000;
      const displayScore = Math.floor(s.distance / 10);
      setScore(displayScore);

      // Physics
      s.vy += GRAVITY;
      s.y += s.vy;
      if (s.y >= GROUND_Y - DINO_H) {
        s.y = GROUND_Y - DINO_H;
        s.vy = 0;
        s.onGround = true;
      }

      // Obstacles
      if (s.frame % Math.max(50, 90 - Math.floor(s.speed * 4)) === 0) {
        spawnObstacle();
      }
      s.obstacles.forEach((o) => {
        o.x -= s.speed;
      });
      s.obstacles = s.obstacles.filter((o) => o.x + o.w > -10);

      // Collision
      const h = s.ducking && s.onGround ? DUCK_H : DINO_H;
      const top = s.y + (DINO_H - h);
      const birdTop = GROUND_Y - 20;
      for (const o of s.obstacles) {
        const oTop = o.kind === 'bird' ? birdTop : GROUND_Y - o.h;
        const oBottom = o.kind === 'bird' ? birdTop + 16 : GROUND_Y;
        if (
          DINO_X + DINO_W - 4 > o.x &&
          DINO_X + 4 < o.x + o.w &&
          top + h - 4 > oTop &&
          top + 4 < oBottom
        ) {
          s.over = true;
          break;
        }
      }

      if (s.over) {
        setGameOver(true);
        if (displayScore > best) setBest(displayScore);
        if (!savedRef.current && displayScore > 0) {
          submitScore({
            name: 'Player',
            score: displayScore,
            game: 'dino',
            date: new Date().toISOString().slice(0, 10),
          });
          savedRef.current = true;
        }
      }
    };

    const draw = () => {
      if (!ctx) return;
      const s = state.current;

      ctx.fillStyle = '#0a0f1e';
      ctx.fillRect(0, 0, W, H);

      // Ground line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y + 2);
      ctx.lineTo(W, GROUND_Y + 2);
      ctx.stroke();

      // Obstacles
      s.obstacles.forEach((o) => {
        if (o.kind === 'cactus') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(o.x, GROUND_Y - o.h, o.w, o.h);
        } else {
          ctx.fillStyle = '#f43f5e';
          const by = GROUND_Y - 20;
          ctx.fillRect(o.x, by - 8, o.w, 16);
          ctx.fillRect(o.x - 8, by - 2, 8, 8);
        }
      });

      // Dino
      const h = s.ducking && s.onGround ? DUCK_H : DINO_H;
      const top = s.y + (DINO_H - h);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(DINO_X, top, DINO_W, h);
      ctx.fillStyle = '#0a0f1e';
      ctx.fillRect(DINO_X + DINO_W - 10, top + 4, 5, 5);

      if (!s.startRequested && !s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff';
        ctx.font = '20px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press SPACE to run', W / 2, H / 2 - 10);
        ctx.font = '14px "Courier New", monospace';
        ctx.fillText('Up/Space = jump · Down = duck', W / 2, H / 2 + 16);
      }

      if (s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ff4757';
        ctx.font = '28px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', W / 2, H / 2 - 20);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '16px "Courier New", monospace';
        ctx.fillText(`Score: ${Math.floor(s.distance / 10)}`, W / 2, H / 2 + 8);
        ctx.fillText('Press SPACE to restart', W / 2, H / 2 + 34);
      }
    };

    const loop = () => {
      update();
      draw();
      animationId = requestAnimationFrame(loop);
    };
    animationId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-lime-400 mb-4">DINO RUNNER</h1>
      <div className="relative border-4 border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="bg-[#0a0f1e]"
        />
      </div>
      <div className="flex gap-8 mt-4 font-display">
        <span className="text-xl">Score: <span className="text-lime-400">{score}</span></span>
        {best > 0 && <span className="text-xl">Best: <span className="text-yellow-400">{best}</span></span>}
      </div>
      <p className="text-gray-500 text-sm mt-4">Space / Up to jump · Down to duck · Speed keeps rising!</p>
      {gameOver && (
        <p className="text-rose-400 text-sm mt-2 font-display">Run over — hit Space to try again</p>
      )}
      <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300 flex items-center gap-2">
        ← Back to Arcade
      </Link>
    </div>
  );
}

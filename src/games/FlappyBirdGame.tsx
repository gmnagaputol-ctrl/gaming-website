import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const CANVAS_W = 400;
const CANVAS_H = 500;
const GRAVITY = 0.25;
const JUMP = -4.5;
const PIPE_SPEED = 2;
const PIPE_WIDTH = 50;
const PIPE_GAP = 150;
const BIRD_SIZE = 12;

type Pipe = {
  x: number;
  top: number;
  passed: boolean;
};

export default function FlappyBirdGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const state = useRef({
    birdY: CANVAS_H / 2,
    velocity: 0,
    pipes: [] as Pipe[],
    score: 0,
    over: false,
    started: false,
    frame: 0,
  });
  const savedRef = useRef(false);

  const reset = () => {
    state.current = {
      birdY: CANVAS_H / 2,
      velocity: 0,
      pipes: [],
      score: 0,
      over: false,
      started: false,
      frame: 0,
    };
    setScore(0);
    setGameOver(false);
    setStarted(false);
    savedRef.current = false;
  };

  const spawnPipe = () => {
    const minH = 50;
    const maxH = CANVAS_H - PIPE_GAP - minH;
    const top = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
    state.current.pipes.push({ x: CANVAS_W, top, passed: false });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.current.over) {
          reset();
        } else {
          if (!state.current.started) {
            state.current.started = true;
            setStarted(true);
          }
          state.current.velocity = JUMP;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let animationId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const update = () => {
      const s = state.current;
      if (!s.started || s.over) return;

      s.frame++;
      s.velocity += GRAVITY;
      s.birdY += s.velocity;

      if (s.frame % 100 === 0) {
        spawnPipe();
      }

      s.pipes.forEach((p) => {
        p.x -= PIPE_SPEED;
      });

      s.pipes = s.pipes.filter((p) => p.x + PIPE_WIDTH > 0);

      // Collisions
      if (s.birdY + BIRD_SIZE > CANVAS_H || s.birdY - BIRD_SIZE < 0) {
        s.over = true;
      }

      s.pipes.forEach((p) => {
        if (
          100 + BIRD_SIZE > p.x &&
          100 - BIRD_SIZE < p.x + PIPE_WIDTH
        ) {
          if (s.birdY - BIRD_SIZE < p.top || s.birdY + BIRD_SIZE > p.top + PIPE_GAP) {
            s.over = true;
          }
        }
        if (!p.passed && p.x + PIPE_WIDTH < 100) {
          p.passed = true;
          s.score++;
          setScore(s.score);
        }
      });

      if (s.over) {
        setGameOver(true);
        if (!savedRef.current && s.score > 0) {
          submitScore({
            name: 'Player',
            score: s.score,
            game: 'flappy',
            date: new Date().toISOString().slice(0, 10),
          });
          savedRef.current = true;
        }
      }
    };

    const draw = () => {
      if (!ctx) return;
      const s = state.current;

      // Background
      ctx.fillStyle = '#0a0f1e';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Pipes
      ctx.fillStyle = '#22c55e';
      s.pipes.forEach((p) => {
        ctx.fillRect(p.x, 0, PIPE_WIDTH, p.top);
        ctx.fillRect(p.x, p.top + PIPE_GAP, PIPE_WIDTH, CANVAS_H - p.top - PIPE_GAP);
      });

      // Bird
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(100, s.birdY, BIRD_SIZE, 0, Math.PI * 2);
      ctx.fill();

      if (!s.started && !s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = '#fff';
        ctx.font = '20px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press SPACE to start', CANVAS_W / 2, CANVAS_H / 2);
      }

      if (s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = '#ff4757';
        ctx.font = '28px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', CANVAS_W / 2, CANVAS_H / 2 - 10);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '16px "Courier New", monospace';
        ctx.fillText(`Score: ${s.score}`, CANVAS_W / 2, CANVAS_H / 2 + 20);
        ctx.fillText('Press SPACE to restart', CANVAS_W / 2, CANVAS_H / 2 + 50);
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
      <h1 className="font-display text-3xl text-yellow-400 mb-4">FLAPPY BIRD</h1>
      <div className="relative border-4 border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="bg-[#0a0f1e]"
        />
      </div>
      <div className="flex gap-8 mt-4 font-display">
        <span className="text-xl">Score: <span className="text-yellow-400">{score}</span></span>
      </div>
      <p className="text-gray-500 text-sm mt-4">
        Space / Up Arrow to Jump
      </p>
      <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300 flex items-center gap-2">
        ← Back to Arcade
      </Link>
    </div>
  );
}

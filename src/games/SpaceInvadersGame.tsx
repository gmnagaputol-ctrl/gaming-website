import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const CANVAS_W = 600;
const CANVAS_H = 500;
const PLAYER_W = 40;
const PLAYER_H = 20;
const INVADER_W = 30;
const INVADER_H = 20;
const INVADER_ROWS = 4;
const INVADER_COLS = 10;
const BULLET_SPEED = 7;
const INVADER_SPEED = 1;

type Entity = { x: number; y: number; w: number; h: number };
type Invader = Entity & { alive: boolean; type: number };

export default function SpaceInvadersGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);

  const state = useRef({
    player: { x: CANVAS_W / 2 - PLAYER_W / 2, y: CANVAS_H - 40, w: PLAYER_W, h: PLAYER_H },
    bullets: [] as Entity[],
    invaderBullets: [] as Entity[],
    invaders: [] as Invader[],
    invaderDir: 1,
    invaderMoveTimer: 0,
    score: 0,
    over: false,
    win: false,
    keys: {} as Record<string, boolean>,
  });
  const savedRef = useRef(false);

  const initInvaders = () => {
    const invaders: Invader[] = [];
    for (let r = 0; r < INVADER_ROWS; r++) {
      for (let c = 0; c < INVADER_COLS; c++) {
        invaders.push({
          x: c * (INVADER_W + 15) + 50,
          y: r * (INVADER_H + 15) + 50,
          w: INVADER_W,
          h: INVADER_H,
          alive: true,
          type: r,
        });
      }
    }
    return invaders;
  };

  const reset = () => {
    state.current.player.x = CANVAS_W / 2 - PLAYER_W / 2;
    state.current.bullets = [];
    state.current.invaderBullets = [];
    state.current.invaders = initInvaders();
    state.current.invaderDir = 1;
    state.current.score = 0;
    state.current.over = false;
    state.current.win = false;
    setScore(0);
    setGameOver(false);
    setWin(false);
    savedRef.current = false;
  };

  useEffect(() => {
    state.current.invaders = initInvaders();

    const onKeyDown = (e: KeyboardEvent) => {
      state.current.keys[e.key] = true;
      if (e.key === ' ' && !state.current.over && !state.current.win) {
        if (state.current.bullets.length < 3) {
          state.current.bullets.push({
            x: state.current.player.x + PLAYER_W / 2 - 2,
            y: state.current.player.y,
            w: 4,
            h: 10,
          });
        }
      }
      if (e.key === ' ' && (state.current.over || state.current.win)) {
        reset();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => (state.current.keys[e.key] = false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let animationId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const update = () => {
      const s = state.current;
      if (s.over || s.win) return;

      // Player move
      if (s.keys['ArrowLeft'] && s.player.x > 0) s.player.x -= 5;
      if (s.keys['ArrowRight'] && s.player.x < CANVAS_W - PLAYER_W) s.player.x += 5;

      // Bullets
      s.bullets.forEach((b, i) => {
        b.y -= BULLET_SPEED;
        if (b.y < 0) s.bullets.splice(i, 1);
      });

      s.invaderBullets.forEach((b, i) => {
        b.y += BULLET_SPEED / 1.5;
        if (b.y > CANVAS_H) s.invaderBullets.splice(i, 1);
        
        // Player hit
        if (
          b.x < s.player.x + s.player.w &&
          b.x + b.w > s.player.x &&
          b.y < s.player.y + s.player.h &&
          b.y + b.h > s.player.y
        ) {
          s.over = true;
          setGameOver(true);
        }
      });

      // Invaders move
      let touchWall = false;
      s.invaders.forEach((inv) => {
        if (!inv.alive) return;
        inv.x += INVADER_SPEED * s.invaderDir;
        if (inv.x <= 0 || inv.x + INVADER_W >= CANVAS_W) touchWall = true;
      });

      if (touchWall) {
        s.invaderDir *= -1;
        s.invaders.forEach((inv) => {
          inv.y += 20;
          if (inv.alive && inv.y + INVADER_H >= s.player.y) {
            s.over = true;
            setGameOver(true);
          }
        });
      }

      // Invader shooting
      if (Math.random() < 0.02) {
        const aliveInvaders = s.invaders.filter(i => i.alive);
        if (aliveInvaders.length > 0) {
          const shooter = aliveInvaders[Math.floor(Math.random() * aliveInvaders.length)];
          s.invaderBullets.push({ x: shooter.x + INVADER_W/2, y: shooter.y + INVADER_H, w: 4, h: 10 });
        }
      }

      // Collisions
      s.bullets.forEach((b, bi) => {
        s.invaders.forEach((inv) => {
          if (inv.alive && 
              b.x < inv.x + inv.w &&
              b.x + b.w > inv.x &&
              b.y < inv.y + inv.h &&
              b.y + b.h > inv.y) {
            inv.alive = false;
            s.bullets.splice(bi, 1);
            s.score += 100;
            setScore(s.score);
          }
        });
      });

      if (s.invaders.every(i => !i.alive)) {
        s.win = true;
        setWin(true);
      }

      if (s.over || s.win) {
        if (!savedRef.current && s.score > 0) {
          submitScore({
            name: 'Player',
            score: s.score,
            game: 'space-invaders',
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
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Player
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(s.player.x, s.player.y, s.player.w, s.player.h);

      // Invaders
      s.invaders.forEach((inv) => {
        if (!inv.alive) return;
        const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e'];
        ctx.fillStyle = colors[inv.type % colors.length];
        ctx.fillRect(inv.x, inv.y, inv.w, inv.h);
      });

      // Bullets
      ctx.fillStyle = '#fff';
      s.bullets.forEach((b) => ctx.fillRect(b.x, b.y, b.w, b.h));
      
      ctx.fillStyle = '#ff4757';
      s.invaderBullets.forEach((b) => ctx.fillRect(b.x, b.y, b.w, b.h));

      if (s.over || s.win) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.textAlign = 'center';
        ctx.fillStyle = s.win ? '#22c55e' : '#ef4444';
        ctx.font = '40px "Courier New", monospace';
        ctx.fillText(s.win ? 'MISSION SUCCESS' : 'GAME OVER', CANVAS_W / 2, CANVAS_H / 2);
        ctx.fillStyle = '#fff';
        ctx.font = '20px "Courier New", monospace';
        ctx.fillText(`Final Score: ${s.score}`, CANVAS_W / 2, CANVAS_H / 2 + 50);
        ctx.fillText('Press SPACE to restart', CANVAS_W / 2, CANVAS_H / 2 + 80);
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
      <h1 className="font-display text-3xl text-red-500 mb-4 tracking-tighter">SPACE INVADERS</h1>
      <div className="border-4 border-gray-800 rounded shadow-2xl overflow-hidden">
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="bg-black" />
      </div>
      <div className="mt-4 flex gap-12 font-display">
        <div className="text-center">
          <p className="text-gray-500 text-xs uppercase">Score</p>
          <p className="text-2xl text-red-500">{score}</p>
        </div>
      </div>
      <div className="mt-6 text-gray-500 text-sm flex gap-6">
        <span>← → : Move</span>
        <span>Space : Fire</span>
      </div>
      <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300">
        ← Back to Arcade
      </Link>
    </div>
  );
}

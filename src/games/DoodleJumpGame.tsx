import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const W = 360;
const H = 480;
const GRAVITY = 0.35;
const JUMP_V = -11;
const PLAYER_W = 32;
const PLAYER_H = 32;
const PLATFORM_H = 10;

type Platform = {
  x: number;
  y: number;
  w: number;
  moving: boolean;
  dir: number;
  kind: 'static' | 'moving' | 'spring' | 'break';
  broken?: boolean;
};

type Star = { x: number; y: number; r: number };

export default function DoodleJumpGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const state = useRef({
    px: W / 2 - PLAYER_W / 2,
    py: H - 60,
    vy: 0,
    facing: 1,
    platforms: [] as Platform[],
    springs: [] as Star[],
    camY: 0,
    maxAltitude: 0,
    started: false,
    over: false,
    frame: 0,
  });
  const savedRef = useRef(false);

  const makePlatform = (y: number): Platform => {
    const r = Math.random();
    const kind: Platform['kind'] =
      r < 0.12 ? 'spring' : r < 0.22 ? 'break' : r < 0.5 ? 'moving' : 'static';
    return {
      x: Math.random() * (W - 70) + 5,
      y,
      w: 60,
      moving: kind === 'moving',
      dir: Math.random() < 0.5 ? -1 : 1,
      kind,
    };
  };

  const initPlatforms = () => {
    const s = state.current;
    s.platforms = [];
    s.springs = [];
    // Guaranteed bottom platform
    s.platforms.push({
      x: W / 2 - 40,
      y: H - 40,
      w: 80,
      moving: false,
      dir: 1,
      kind: 'static',
    });
    for (let i = 0; i < 10; i++) {
      s.platforms.push(makePlatform(H - 90 - i * 55));
    }
  };

  useEffect(() => {
    initPlatforms();

    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      if (s.over) {
        if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          resetGame();
        }
        return;
      }
      s.started = true;
      if (e.key === 'ArrowLeft') s.facing = -1;
      if (e.key === 'ArrowRight') s.facing = 1;
      if (e.key === ' ' || e.key === 'ArrowUp') {
        s.vy = JUMP_V * 1.0;
      }
    };
    window.addEventListener('keydown', onKey);

    const resetGame = () => {
      const s = state.current;
      s.px = W / 2 - PLAYER_W / 2;
      s.py = H - 60;
      s.vy = 0;
      s.facing = 1;
      s.camY = 0;
      s.maxAltitude = 0;
      s.started = false;
      s.over = false;
      s.frame = 0;
      savedRef.current = false;
      setScore(0);
      setGameOver(false);
      initPlatforms();
    };

    let animationId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const update = () => {
      const s = state.current;
      if (s.over || !s.started) return;

      s.frame++;
      // Horizontal
      s.px += s.facing * 4;
      if (s.px < 0) s.px = W;
      if (s.px > W - PLAYER_W) s.px = 0;

      // Vertical
      s.vy += GRAVITY;
      s.py += s.vy;

      // Platform collisions (falling only)
      if (s.vy > 0) {
        for (const p of s.platforms) {
          if (p.broken) continue;
          const top = p.y - s.camY;
          if (
            s.py + PLAYER_H > top &&
            s.py + PLAYER_H < top + PLATFORM_H + 12 &&
            s.px + PLAYER_W > p.x &&
            s.px < p.x + p.w
          ) {
            s.py = top - PLAYER_H;
            s.vy = 0;
            if (p.kind === 'spring') s.vy = JUMP_V * 1.5;
            if (p.kind === 'break') {
              p.broken = true;
              s.vy = 0;
              continue;
            }
          }
        }
      }

      // Moving platforms
      s.platforms.forEach((p) => {
        if (p.moving) {
          p.x += p.dir * 1.5;
          if (p.x < 0 || p.x + p.w > W) p.dir *= -1;
        }
      });

      // Camera follows upward progress
      const altitude = s.py - s.camY;
      if (altitude < H * 0.4) {
        const dy = H * 0.4 - altitude;
        s.camY += dy;
        s.py += dy;
        s.platforms.forEach((p) => (p.y += dy));
      }

      // Record max altitude for score
      const altScore = Math.floor(-s.camY / 4);
      if (altScore > s.maxAltitude) {
        s.maxAltitude = altScore;
        setScore(altScore);
      }

      // Recycle platforms
      s.platforms = s.platforms.filter((p) => p.y - s.camY < H + 40);
      while (s.platforms.length < 10) {
        const minY = Math.min(...s.platforms.map((p) => p.y - s.camY));
        s.platforms.push(makePlatform(minY - 50 - Math.random() * 30));
      }

      // Fall off bottom
      if (s.py - s.camY > H + 60) {
        s.over = true;
        setGameOver(true);
        setBest((b) => Math.max(b, s.maxAltitude));
        if (!savedRef.current && s.maxAltitude > 0) {
          submitScore({
            name: 'Player',
            score: s.maxAltitude,
            game: 'doodle',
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

      // Distant stars
      for (let i = 0; i < 30; i++) {
        const sx = (i * 97) % W;
        const sy = ((i * 53) % H + s.camY * 0.3) % H;
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Platforms
      s.platforms.forEach((p) => {
        const top = p.y - s.camY;
        if (top < -20 || top > H + 20 || p.broken) return;
        ctx.fillStyle =
          p.kind === 'spring' ? '#f43f5e' :
          p.kind === 'break' ? '#facc15' :
          p.kind === 'moving' ? '#a855f7' : '#4ade80';
        ctx.fillRect(p.x, top, p.w, PLATFORM_H);
        if (p.kind === 'spring') {
          ctx.fillStyle = '#fff';
          ctx.fillRect(p.x + p.w / 2 - 8, top - 5, 16, 5);
        }
      });

      // Player
      const topP = s.py - s.camY;
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(s.px, topP, PLAYER_W, PLAYER_H);
      ctx.fillStyle = '#0a0f1e';
      const eyeX = s.facing === 1 ? s.px + 20 : s.px + 8;
      ctx.fillRect(eyeX, topP + 8, 5, 5);
      ctx.fillRect(s.px + 8, topP + 20, 16, 3);

      if (!s.started && !s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff';
        ctx.font = '20px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press SPACE to jump', W / 2, H / 2 - 10);
        ctx.font = '14px "Courier New", monospace';
        ctx.fillText('← → to move · Spring pads bounce higher', W / 2, H / 2 + 16);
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
        ctx.fillText(`Altitude: ${s.maxAltitude}`, W / 2, H / 2 + 8);
        ctx.fillText('Press SPACE to restart', W / 2, H / 2 + 34);
      }
    };

    const loop = () => {
      update();
      draw();
      animationId = requestAnimationFrame(loop);
    };
    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center py-6">
      <h1 className="font-display text-3xl text-pink-400 mb-4">DOODLE JUMP</h1>
      <div className="relative border-4 border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <canvas ref={canvasRef} width={W} height={H} className="bg-[#0a0f1e]" />
      </div>
      <div className="flex gap-8 mt-4 font-display">
        <span className="text-xl">Altitude: <span className="text-pink-400">{score}</span></span>
        {best > 0 && <span className="text-xl">Best: <span className="text-yellow-400">{best}</span></span>}
      </div>
      <p className="text-gray-500 text-sm mt-4">
        ← → to move · Space to jump · Pink = spring · Yellow = breakable · Purple = moving
      </p>
      {gameOver && <p className="text-rose-400 text-sm mt-2 font-display">You fell — hit Space to try again</p>}
      <Link to="/" className="mt-8 text-cyan-400 hover:text-cyan-300 flex items-center gap-2">
        ← Back to Arcade
      </Link>
    </div>
  );
}

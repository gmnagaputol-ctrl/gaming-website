import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitScore } from '../lib/scores';

const W = 480;
const H = 560;
const TURN_SPEED = 0.07;
const THRUST = 0.14;
const FRICTION = 0.999;
const BULLET_LIFE = 70;
const HYPERSPACE_COOLDOWN = 240;
const MAX_BULLETS = 6;

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 1 | 2 | 3;
  radius: number;
  rot: number;
  rotSpeed: number;
  verts: number[];
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

function makeAsteroid(size: 1 | 2 | 3, x?: number, y?: number): Asteroid {
  const radii = [12, 20, 30];
  const radius = radii[size - 1];
  const speed = 1 + size * 0.6 + Math.random() * 0.8;
  const angle = Math.random() * Math.PI * 2;
  const verts = Array.from({ length: 9 }, () => 0.7 + Math.random() * 0.5);
  return {
    x: x ?? Math.random() * W,
    y: y ?? Math.random() * H,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size,
    radius,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.04,
    verts,
  };
}

function wrap(obj: { x: number; y: number }, r: number) {
  if (obj.x < -r) obj.x = W + r;
  if (obj.x > W + r) obj.x = -r;
  if (obj.y < -r) obj.y = H + r;
  if (obj.y > H + r) obj.y = -r;
}

export default function AsteroidsGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);

  const state = useRef({
    ship: { x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, cooldown: 0, hyperspace: 0, invuln: 0 },
    asteroids: [] as Asteroid[],
    bullets: [] as Bullet[],
    running: false,
    over: false,
    score: 0,
    lives: 3,
    wave: 1,
    keys: new Set<string>(),
  });

  const spawnWave = (n: number) => {
    const s = state.current;
    s.asteroids = [];
    const count = 2 + n;
    for (let i = 0; i < count; i++) {
      let a = makeAsteroid(3);
      while (Math.hypot(a.x - s.ship.x, a.y - s.ship.y) < 120) a = makeAsteroid(3);
      s.asteroids.push(a);
    }
  };

  const start = () => {
    const s = state.current;
    s.ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, cooldown: 0, hyperspace: 0, invuln: 90 };
    s.bullets = [];
    s.score = 0;
    s.lives = 3;
    s.wave = 1;
    s.running = true;
    s.over = false;
    spawnWave(1);
    setScore(0);
    setLives(3);
    setWave(1);
    setGameOver(false);
    setStarted(true);
  };

  useEffect(() => {
    const s = state.current;
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      s.keys.add(e.key);
    };
    const up = (e: KeyboardEvent) => s.keys.delete(e.key);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const s = state.current;

    const drawAsteroid = (a: Asteroid) => {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.beginPath();
      a.verts.forEach((v, i) => {
        const ang = (i / a.verts.length) * Math.PI * 2;
        const px = Math.cos(ang) * a.radius * v;
        const py = Math.sin(ang) * a.radius * v;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(0, 0, W, H);

      const ship = s.ship;

      if (s.running && !s.over) {
        // Input
        if (s.keys.has('ArrowLeft')) ship.angle -= TURN_SPEED;
        if (s.keys.has('ArrowRight')) ship.angle += TURN_SPEED;
        if (s.keys.has('ArrowUp')) {
          ship.vx += Math.cos(ship.angle) * THRUST;
          ship.vy += Math.sin(ship.angle) * THRUST;
        }
        if (s.keys.has('ArrowDown')) {
          ship.vx -= Math.cos(ship.angle) * 0.06;
          ship.vy -= Math.sin(ship.angle) * 0.06;
        }
        if (s.keys.has(' ') && s.bullets.length < MAX_BULLETS && ship.cooldown <= 0) {
          s.bullets.push({
            x: ship.x + Math.cos(ship.angle) * 14,
            y: ship.y + Math.sin(ship.angle) * 14,
            vx: ship.vx + Math.cos(ship.angle) * 7,
            vy: ship.vy + Math.sin(ship.angle) * 7,
            life: BULLET_LIFE,
          });
          ship.cooldown = 10;
        }
        if (s.keys.has('Shift') && ship.hyperspace <= 0) {
          ship.x = Math.random() * W;
          ship.y = Math.random() * H;
          ship.vx = 0;
          ship.vy = 0;
          ship.hyperspace = HYPERSPACE_COOLDOWN;
          ship.invuln = Math.max(ship.invuln, 40);
        }
        if (ship.cooldown > 0) ship.cooldown--;
        if (ship.hyperspace > 0) ship.hyperspace--;
        if (ship.invuln > 0) ship.invuln--;

        // Ship physics
        ship.vx *= FRICTION;
        ship.vy *= FRICTION;
        ship.x += ship.vx;
        ship.y += ship.vy;
        wrap(ship, 12);

        // Bullets
        s.bullets = s.bullets.filter((b) => {
          b.x += b.vx;
          b.y += b.vy;
          b.life--;
          wrap(b, 2);
          return b.life > 0;
        });

        // Asteroids
        s.asteroids.forEach((a) => {
          a.x += a.vx;
          a.y += a.vy;
          a.rot += a.rotSpeed;
          wrap(a, a.radius);
        });

        // Bullet / asteroid collisions
        const deadA = new Set<Asteroid>();
        const deadB = new Set<Bullet>();
        for (const b of s.bullets) {
          for (const a of s.asteroids) {
            if (Math.hypot(b.x - a.x, b.y - a.y) < a.radius) {
              deadA.add(a);
              deadB.add(b);
              const points = [0, 30, 20, 10][a.size];
              s.score += points;
              setScore(s.score);
              if (a.size > 1) {
                for (let k = 0; k < 2; k++) {
                  s.asteroids.push(makeAsteroid((a.size - 1) as 1 | 2, a.x, a.y));
                }
              }
              break;
            }
          }
        }
        s.bullets = s.bullets.filter((b) => !deadB.has(b));
        s.asteroids = s.asteroids.filter((a) => !deadA.has(a));

        // Ship / asteroid collision
        if (ship.invuln <= 0) {
          for (const a of s.asteroids) {
            if (Math.hypot(ship.x - a.x, ship.y - a.y) < a.radius + 8) {
              s.lives--;
              setLives(s.lives);
              if (s.lives <= 0) {
                s.over = true;
                s.running = false;
                setGameOver(true);
                setBest((prev) => {
                  const nb = Math.max(prev, s.score);
                  submitScore({
                    name: 'ASTRO',
                    score: Math.max(s.score, 50),
                    game: 'asteroids',
                    date: new Date().toISOString().slice(0, 10),
                  });
                  return nb;
                });
              } else {
                ship.x = W / 2;
                ship.y = H / 2;
                ship.vx = 0;
                ship.vy = 0;
                ship.angle = -Math.PI / 2;
                ship.invuln = 90;
              }
              break;
            }
          }
        }

        // Wave complete
        if (!s.over && s.asteroids.length === 0) {
          s.wave++;
          setWave(s.wave);
          spawnWave(s.wave);
        }
      }

      // Render ship
      if (!s.over) {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, 8);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, -8);
        ctx.closePath();
        ctx.strokeStyle = ship.invuln > 0 && Math.floor(ship.invuln / 8) % 2 === 0 ? '#f87171' : '#4ade80';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (s.keys.has('ArrowUp') && s.running && !s.over) {
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(-16, 4);
          ctx.lineTo(-14, 0);
          ctx.lineTo(-16, -4);
          ctx.closePath();
          ctx.strokeStyle = '#fbbf24';
          ctx.stroke();
        }
        ctx.restore();
      }

      s.asteroids.forEach(drawAsteroid);
      s.bullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
      });

      if (!started || s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '16px monospace';
        ctx.textAlign = 'center';
        if (s.over) ctx.fillText('GAME OVER', W / 2, H / 2 - 20);
        else ctx.fillText('ARROW KEYS: TURN & THRUST · SPACE: SHOOT · SHIFT: HYPERSPACE', W / 2, H / 2 - 20);
        ctx.fillText('Press Enter or click Start to play', W / 2, H / 2 + 12);
      }
    };

    tick();
    return () => cancelAnimationFrame(raf);
  }, [started]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !state.current.running && !started) start();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-cyan-400">Asteroids</h1>
        <Link to="/" className="text-sm text-gray-400 hover:text-white transition-colors">
          ← All games
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 mb-4 font-display text-sm">
        <div>
          <span className="text-gray-500">Score </span>
          <span className="text-white">{score}</span>
        </div>
        <div>
          <span className="text-gray-500">Lives </span>
          <span className="text-green-400">{lives}</span>
        </div>
        <div>
          <span className="text-gray-500">Wave </span>
          <span className="text-purple-400">{wave}</span>
        </div>
        <div>
          <span className="text-gray-500">Best </span>
          <span className="text-cyan-300">{best}</span>
        </div>
      </div>

      <div className="max-w-[520px] mx-auto">
        <div className="relative rounded-xl border border-gray-800 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="w-full h-auto block bg-[#0a0e1a] cursor-pointer"
            onClick={() => {
              if (gameOver) start();
            }}
            role="img"
            aria-label="Asteroids game canvas"
          />
          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 gap-3">
              <p className="font-display text-2xl text-red-400">Game Over</p>
              <button
                onClick={start}
                className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition-colors"
              >
                Play Again
              </button>
            </div>
          )}
          {!started && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 gap-3">
              <button
                onClick={start}
                className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition-colors"
              >
                Start Game
              </button>
            </div>
          )}
        </div>
        <p className="text-center text-xs text-gray-500 mt-3">
          ←/→ turn · ↑ thrust · Space shoot · Shift hyperspace
        </p>
      </div>
    </div>
  );
}

"use client";

// A playable mini Voltbot running in the hero. It plays itself (attract mode)
// until the visitor presses Space / ↑ / taps, then hands over control.
import { useEffect, useRef, useState } from "react";
import * as PX from "@/lib/pixels";

type Mode = "attract" | "play" | "over";
type Kind = "cone" | "crates" | "drone";

interface Obstacle {
  kind: Kind;
  x: number;
  bottom: number;
  w: number;
  h: number;
  speedMult: number;
}
interface Cell {
  x: number;
  bottom: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
interface Building {
  x: number;
  w: number;
  h: number;
  wins: [number, number][];
}

const BOT = { X: "#eeeaff", A: "#2ee6d6", E: "#2ee6d6", D: "#231b4a", O: "#120e24" };
const PALETTES: Record<string, Record<string, string>> = {
  bot: BOT,
  cone: { X: "#ff4f7b", A: "#ffe14f", O: "#120e24" },
  crates: { X: "#ff4f7b", A: "#ffe14f", O: "#120e24" },
  drone: { X: "#b8bfe0", A: "#ff3b5c", D: "#1b1f33", O: "#120e24" },
  cell: { X: "#ffc933", A: "#fff8d6" },
};

/** Pre-renders a sprite matrix to an offscreen canvas (drawn with drawImage each frame). */
function bake(matrix: PX.PixelMatrix, colors: Record<string, string>, p: number) {
  const c = document.createElement("canvas");
  c.width = matrix[0].length * p;
  c.height = matrix.length * p;
  const g = c.getContext("2d")!;
  matrix.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = ch === "E" ? colors.E ?? colors.A : colors[ch];
      if (ch !== "." && col) {
        g.fillStyle = col;
        g.fillRect(x * p, y * p, p, p);
      }
    })
  );
  return c;
}

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function makeCity(tile: number, minH: number, maxH: number, windows: boolean, seed: number): Building[] {
  const r = rng(seed);
  const out: Building[] = [];
  let x = 0;
  while (x < tile) {
    const w = Math.min(36 + r() * 52, tile - x);
    const h = minH + r() * (maxH - minH);
    const wins: [number, number][] = [];
    if (windows) for (let wy = 12; wy < h - 10; wy += 16) for (let wx = 7; wx < w - 10; wx += 13) if (r() < 0.32) wins.push([wx, wy]);
    out.push({ x, w, h, wins });
    x += w + 3 + r() * 8;
  }
  return out;
}

/** Paints one repeating skyline tile so a layer costs a single drawImage per frame. */
function bakeLayer(b: Building[], tile: number, height: number, color: string, win: string | null, dpr: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(tile * dpr);
  c.height = Math.ceil(height * dpr);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  for (const bd of b) {
    g.fillStyle = color;
    g.fillRect(bd.x, height - bd.h, bd.w, bd.h);
    if (win) {
      g.fillStyle = win;
      for (const [wx, wy] of bd.wins) g.fillRect(bd.x + wx, height - bd.h + wy, 5, 7);
    }
  }
  return c;
}

export function HeroGame({ children }: { children?: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const bestRef = useRef<HTMLSpanElement>(null);
  const api = useRef<{ start: () => void; press: () => void; release: () => void; duck: (on: boolean) => void }>({ start: () => {}, press: () => {}, release: () => {}, duck: () => {} });
  const [mode, setMode] = useState<Mode>("attract");
  const [final, setFinal] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1, P = 4, k = 1, groundY = 0, runnerX = 40;
    let sprites: Record<string, HTMLCanvasElement> = {};
    let far: HTMLCanvasElement, near: HTMLCanvasElement, tile = 1200, farH = 0, nearH = 0;
    let stars: { x: number; y: number; s: number; t: number }[] = [];

    const state = {
      mode: "attract" as Mode,
      speed: 0,
      dist: 0,
      score: 0,
      y: 0,
      vy: 0,
      jumps: 0,
      ducking: false,
      holdUntil: 0,
      lastFor: null as Obstacle | null,
      obstacles: [] as Obstacle[],
      cells: [] as Cell[],
      particles: [] as Particle[],
      spawn: 400,
      scroll: 0,
      t: 0,
      mx: 0,
      my: 0,
      tmx: 0,
      tmy: 0,
      dust: 0,
    };
    let best = 0;
    try {
      best = Number(localStorage.getItem("voltbot.web.best") || 0);
    } catch {}
    if (bestRef.current) bestRef.current.textContent = String(best).padStart(5, "0");

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      P = W < 640 ? 3 : 4;
      k = P / 3.2;
      groundY = Math.round(H * (W < 640 ? 0.8 : 0.78));
      runnerX = W < 640 ? 22 : Math.min(W * 0.1, 150);
      const p = P * dpr;
      sprites = {
        runA: bake(PX.VOLT.runA, BOT, p),
        runB: bake(PX.VOLT.runB, BOT, p),
        jump: bake(PX.VOLT.jump, BOT, p),
        dead: bake(PX.VOLT.dead, BOT, p),
        duckA: bake(PX.VOLT.duckA, BOT, p),
        duckB: bake(PX.VOLT.duckB, BOT, p),
        cone: bake(PX.CONE, PALETTES.cone, p),
        crates: bake(PX.CRATES, PALETTES.crates, p),
        droneA: bake(PX.DRONE_UP, PALETTES.drone, p),
        droneB: bake(PX.DRONE_DOWN, PALETTES.drone, p),
        cell: bake(PX.CELL, PALETTES.cell, p * 0.8),
      };
      tile = Math.max(W, 900) * 1.3;
      farH = groundY * 0.5;
      nearH = groundY * 0.33;
      far = bakeLayer(makeCity(tile, farH * 0.35, farH, false, 7), tile, farH, "#1f1845", null, dpr);
      near = bakeLayer(makeCity(tile, nearH * 0.3, nearH, true, 11), tile, nearH, "#2e2366", "rgba(255,216,79,0.85)", dpr);
      const r2 = rng(3);
      stars = Array.from({ length: Math.round(W / 9) }, () => ({ x: r2() * W, y: r2() * groundY * 0.7, s: r2() < 0.15 ? 2 : 1, t: r2() * 6 }));
    };

    const standW = () => PX.VOLT.runA[0].length * P;
    const standH = () => PX.VOLT.runA.length * P;

    const burst = (x: number, y: number, n: number, colors: string[], power = 260) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = power * k * (0.3 + Math.random() * 0.7);
        const life = 0.4 + Math.random() * 0.5;
        state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * k * 0.3, life, max: life, color: colors[i % colors.length], size: (2 + Math.random() * 4) * k });
      }
    };

    const jump = () => {
      if (state.y > 0 || state.vy < 0) return false;
      state.vy = -880 * k;
      state.ducking = false;
      burst(runnerX + standW() * 0.4, groundY, 5, ["#ffffff", "#2ee6d6"], 120);
      return true;
    };
    const cut = () => {
      if (state.vy < -430 * k) state.vy = -430 * k;
    };

    const reset = (m: Mode) => {
      state.mode = m;
      state.obstacles = [];
      state.cells = [];
      state.particles = state.particles.filter(() => m !== "play");
      state.dist = 0;
      state.score = 0;
      state.y = 0;
      state.vy = 0;
      state.ducking = false;
      state.spawn = W * 0.6;
      setMode(m);
    };

    const gameOver = () => {
      state.mode = "over";
      burst(runnerX + standW() / 2, groundY - state.y - standH() / 2, 30, ["#eeeaff", "#2ee6d6", "#ff4fd8", "#ffffff"], 380);
      const sc = Math.floor(state.score);
      if (sc > best) {
        best = sc;
        try {
          localStorage.setItem("voltbot.web.best", String(best));
        } catch {}
        if (bestRef.current) bestRef.current.textContent = String(best).padStart(5, "0");
      }
      setFinal(sc);
      setMode("over");
    };

    api.current = {
      start: () => {
        reset("play");
      },
      press: () => {
        if (state.mode === "play") jump();
        else reset("play");
      },
      release: () => state.mode === "play" && cut(),
      duck: (on: boolean) => {
        if (state.mode !== "play") return;
        state.ducking = on;
      },
    };

    const spawn = () => {
      const s = state;
      const r = Math.random();
      const x = W + 30;
      const mk = (kind: Kind, m: PX.PixelMatrix, bottom: number, speedMult: number, at = x): Obstacle => ({ kind, x: at, bottom, w: m[0].length * P, h: m.length * P, speedMult });
      const placed: Obstacle[] = [];
      if (s.dist > 120 && r < 0.25) {
        const bottom = [8, 48][Math.floor(Math.random() * 2)] * k;
        placed.push(mk("drone", PX.DRONE_UP, bottom, 1.15, x + 0.15 * (x - runnerX)));
      } else if (s.dist > 60 && r < 0.55) placed.push(mk("crates", PX.CRATES, 0, 1));
      else {
        const n = s.dist > 250 && Math.random() < 0.35 ? 2 : 1;
        for (let i = 0; i < n; i++) placed.push(mk("cone", PX.CONE, 0, 1, x + i * (PX.CONE[0].length * P - 4)));
      }
      s.obstacles.push(...placed);
      const first = placed[0];
      const last = placed[placed.length - 1];
      // same fairness rule as the game: never closer than a full jump plus reaction time
      const airtime = (2 * 880) / 2600;
      const minGap = Math.max(260 * k, s.speed * (airtime + 0.3));
      s.spawn = minGap + Math.random() * s.speed * 0.6 + (last.x + last.w - first.x);
      if (Math.random() < 0.6 && first.kind !== "drone") {
        const cx = (first.x + last.x + last.w) / 2;
        const top = Math.max(...placed.map((o) => o.h)) + 34 * k;
        for (let i = 0; i < 5; i++) s.cells.push({ x: cx + (i - 2) * 34 * k, bottom: 12 * k + Math.sin((Math.PI * i) / 4) * top });
      }
    };

    // attract-mode autopilot: plays like a competent human
    const autopilot = (now: number) => {
      const s = state;
      if (s.holdUntil && now > s.holdUntil) {
        s.holdUntil = 0;
        cut();
      }
      const front = runnerX + standW() - 9 * k;
      let duck = false;
      for (const o of s.obstacles.filter((o) => o.x + o.w > runnerX).sort((a, b) => a.x - b.x)) {
        const t = (o.x + 9 * k - front) / (s.speed * o.speedMult);
        if (o.kind === "drone" && o.bottom > 30 * k) {
          if (t < 0.45) duck = true;
          continue;
        }
        if (t < 0.12 && t > -0.2 && s.lastFor !== o && jump()) {
          s.lastFor = o;
          s.holdUntil = now + (o.kind === "crates" ? 260 : 120);
        }
        break;
      }
      s.ducking = duck && s.y <= 0;
    };

    let last = 0;
    let raf = 0;
    let visible = true;

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (!visible || document.hidden) {
        last = 0;
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.035) : 0;
      last = now;
      update(dt, now);
      draw();
    };

    const update = (dt: number, now: number) => {
      const s = state;
      s.t += dt;
      s.mx += (s.tmx - s.mx) * Math.min(1, dt * 4);
      s.my += (s.tmy - s.my) * Math.min(1, dt * 4);
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        p.vy += 900 * k * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (s.mode === "over") return;

      s.speed = s.mode === "attract" ? 330 * k : Math.min(720 * k, 300 * k + s.dist * 0.45 * k);
      s.dist += s.speed * dt * 0.025 / k;
      if (s.mode === "play") s.score += s.speed * dt * 0.025 / k;
      s.scroll += s.speed * dt;
      if (s.mode === "attract") autopilot(now);

      // physics
      if (s.y > 0 || s.vy < 0) {
        s.vy += 2600 * k * (s.ducking ? 3.2 : 1) * dt;
        s.y -= s.vy * dt;
        if (s.vy < 0 && Math.random() < 0.6) s.particles.push({ x: runnerX + standW() * 0.45, y: groundY - s.y, vx: -30, vy: 140 * k, life: 0.22, max: 0.22, color: Math.random() < 0.5 ? "#2ee6d6" : "#ffe14f", size: 3 * k });
        if (s.y <= 0) {
          s.y = 0;
          s.vy = 0;
        }
      } else if ((s.dust -= dt) <= 0) {
        s.dust = 0.09;
        s.particles.push({ x: runnerX + 10, y: groundY - 3, vx: -s.speed * 0.3, vy: -40 * k, life: 0.3, max: 0.3, color: "#2ee6d6", size: 3 * k });
      }

      s.spawn -= s.speed * dt;
      if (s.spawn <= 0) spawn();

      const duck = s.ducking && s.y <= 0;
      const rw = (duck ? PX.VOLT.duckA[0].length : PX.VOLT.runA[0].length) * P;
      const rh = (duck ? PX.VOLT.duckA.length : PX.VOLT.runA.length) * P;
      const pad = 9 * k;
      const rL = runnerX + pad, rR = runnerX + rw - pad, rB = groundY - s.y, rT = rB - rh + pad;

      for (let i = s.cells.length - 1; i >= 0; i--) {
        const c = s.cells[i];
        c.x -= s.speed * dt;
        const cx = c.x + 9 * k, cy = groundY - c.bottom - 9 * k;
        if (c.x < -30) s.cells.splice(i, 1);
        else if (cx > rL - 10 && cx < rR + 10 && cy > rT - 10 && cy < rB + 6) {
          s.cells.splice(i, 1);
          if (s.mode === "play") s.score += 5;
          burst(cx, cy, 5, ["#ffc933", "#ffffff"], 140);
        }
      }
      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        const o = s.obstacles[i];
        o.x -= s.speed * o.speedMult * dt;
        if (o.x + o.w < -40) {
          s.obstacles.splice(i, 1);
          continue;
        }
        const oL = o.x + pad, oR = o.x + o.w - pad, oB = groundY - o.bottom, oT = oB - o.h + pad;
        if (rR > oL && rL < oR && rB > oT && rT < oB) {
          if (s.mode === "play") return gameOver();
          s.obstacles.splice(i, 1); // the demo never dies; it just shrugs it off
          burst(o.x + o.w / 2, oB - o.h / 2, 14, ["#ff4f7b", "#ffe14f"], 260);
        }
      }
      if (scoreRef.current) scoreRef.current.textContent = String(Math.floor(s.score)).padStart(5, "0");
    };

    const draw = () => {
      const s = state;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, "#07061a");
      sky.addColorStop(0.65, "#22104a");
      sky.addColorStop(1, "#4a1d6e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, groundY);
      // stars twinkle and drift with the mouse
      for (const st of stars) {
        ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(s.t * 2 + st.t));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(((st.x - s.mx * 6 - s.scroll * 0.02) % W + W) % W, st.y - s.my * 4, st.s, st.s);
      }
      ctx.globalAlpha = 1;
      // moon
      const mxp = W * 0.78 - s.mx * 18, myp = groundY * (W < 640 ? 0.62 : 0.3) - s.my * 12, mr = Math.min(W, H) * (W < 640 ? 0.07 : 0.09);
      const glow = ctx.createRadialGradient(mxp, myp, mr * 0.6, mxp, myp, mr * 2.6);
      glow.addColorStop(0, "rgba(255,79,216,0.35)");
      glow.addColorStop(1, "rgba(255,79,216,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(mxp - mr * 3, myp - mr * 3, mr * 6, mr * 6);
      ctx.fillStyle = "#f1eaff";
      ctx.beginPath();
      ctx.arc(mxp, myp, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a1d6e";
      for (const [f, hh] of [[0.35, 3], [0.55, 4], [0.72, 5]]) ctx.fillRect(mxp - mr, myp + mr * (f - 0.1), mr * 2, hh);
      // skyline layers (parallax: scroll + mouse)
      const layer = (img: HTMLCanvasElement, speed: number, mouse: number, h: number) => {
        const off = ((s.scroll * speed + s.mx * mouse) % tile + tile) % tile;
        const top = groundY - h + s.my * mouse * 0.3;
        for (let x = -off; x < W; x += tile) ctx.drawImage(img, x, top, tile, h);
      };
      layer(far, 0.12, 14, farH);
      layer(near, 0.32, 30, nearH);
      // ground + scrolling neon grid
      ctx.fillStyle = "#120e2a";
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = "#2c2360";
      const gridStep = 48;
      const goff = s.scroll % gridStep;
      for (let x = -goff; x < W; x += gridStep) ctx.fillRect(Math.round(x), groundY, 2, H - groundY);
      for (const r of [8, 20, 38, 62, 94, 136]) if (groundY + r < H) ctx.fillRect(0, groundY + r, W, 2);
      ctx.fillStyle = "#2ee6d6";
      ctx.shadowColor = "#2ee6d6";
      ctx.shadowBlur = 12;
      ctx.fillRect(0, groundY, W, 3);
      ctx.shadowBlur = 0;
      // cells, obstacles, runner, particles
      const frame = Math.floor(s.t / 0.11) % 2;
      for (const c of s.cells) ctx.drawImage(sprites.cell, c.x, groundY - c.bottom - sprites.cell.height / dpr + Math.sin(s.t * 6 + c.x) * 2, sprites.cell.width / dpr, sprites.cell.height / dpr);
      for (const o of s.obstacles) {
        const img = o.kind === "drone" ? (frame ? sprites.droneB : sprites.droneA) : sprites[o.kind];
        ctx.drawImage(img, o.x, groundY - o.bottom - o.h, o.w, o.h);
      }
      const duck = s.ducking && s.y <= 0;
      const img = s.mode === "over" ? null : duck ? (frame ? sprites.duckB : sprites.duckA) : s.y > 0 ? sprites.jump : frame ? sprites.runB : sprites.runA;
      if (img) ctx.drawImage(img, runnerX, groundY - s.y - img.height / dpr, img.width / dpr, img.height / dpr);
      for (const p of s.particles) {
        ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.4);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.05 });
    io.observe(wrap);

    // mouse parallax
    const onMove = (e: PointerEvent) => {
      state.tmx = (e.clientX / window.innerWidth) * 2 - 1;
      state.tmy = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // keyboard: only grab Space/arrows while the hero is on screen
    const heroInView = () => {
      const r = wrap.getBoundingClientRect();
      return r.bottom > window.innerHeight * 0.5 && r.top < window.innerHeight * 0.5;
    };
    const onKey = (e: KeyboardEvent) => {
      if (!heroInView() || e.repeat || (e.target as HTMLElement)?.closest?.("input,textarea,button,a")) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        api.current.press();
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        api.current.duck(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") api.current.release();
      if (e.code === "ArrowDown" || e.code === "KeyS") api.current.duck(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);

    if (reduce) {
      // no autoplay animation; one still frame until the visitor chooses to play
      state.speed = 0;
      draw();
      const origPress = api.current.press;
      api.current.press = () => {
        if (!raf) raf = requestAnimationFrame(step);
        origPress();
      };
    } else raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 select-none"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button,a")) return;
        api.current.press();
      }}
      onPointerUp={() => api.current.release()}
      onPointerCancel={() => api.current.release()}
    >
      <canvas ref={canvasRef} className="absolute inset-0 pixelated" aria-label="Playable Voltbot demo: press Space or tap to jump" />

      {/* hero copy steps back while someone is actually playing */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${mode === "attract" ? "opacity-100" : "opacity-0"}`}>{children}</div>

      {/* HUD lives in the ground strip */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[20%] items-center justify-between gap-4 px-5 font-display text-[11px] uppercase tracking-[0.2em] text-ink/80 sm:px-10 sm:text-sm">
        <div className="flex gap-6">
          <span>
            score <span ref={scoreRef} className="text-cyan">00000</span>
          </span>
          <span className="hidden sm:inline">
            hi <span ref={bestRef} className="text-gold">00000</span>
          </span>
        </div>
        {mode === "attract" && (
          <span className="blink text-center text-ink">
            <span className="hidden sm:inline">▶ press space or click to play</span>
            <span className="sm:hidden">▶ tap to play</span>
          </span>
        )}
        {mode === "play" && <span className="hidden text-dim sm:inline">space / ↑ jump · hold = higher · ↓ duck</span>}
        {mode === "play" && (
          <button
            className="pointer-events-auto arcade bg-cyan px-4 py-2 text-[11px] text-bg sm:hidden"
            onPointerDown={(e) => {
              e.stopPropagation();
              api.current.duck(true);
            }}
            onPointerUp={() => api.current.duck(false)}
            onPointerLeave={() => api.current.duck(false)}
          >
            ▼ duck
          </button>
        )}
      </div>

      {mode === "over" && (
        <div className="absolute inset-x-0 top-[38%] z-10 flex justify-center px-5">
          <div className="border-[3px] border-black bg-bg/95 px-7 py-6 text-center shadow-[8px_8px_0_#000]">
            <p className="font-display text-xl text-pink">game over</p>
            <p className="mt-1 font-display text-5xl text-ink">{String(final).padStart(5, "0")}</p>
            <p className="mt-2 text-sm text-dim">Six worlds, four bots and missions wait in the full game.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button className="arcade bg-violet text-sm text-white" onClick={() => api.current.start()}>
                ↻ retry
              </button>
              <a href="#download" className="arcade bg-gold text-sm text-bg">
                get the game
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

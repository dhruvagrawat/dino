import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Dimensions, GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { PixelSprite } from '../components/PixelSprite';
import {
  GRID_STEP,
  GROUND_Y,
  GroundGrid,
  SkyBands,
  SkylineTiles,
  Stars,
  TILE,
  lerpColor,
  makeBuildings,
  makeStars,
} from '../components/WorldBackdrop';
import {
  CITY_DAY,
  CITY_NIGHT,
  COIN_VALUE,
  FAST_FALL_GRAVITY_MULT,
  FONT,
  GRAVITY,
  JUMP_CUT_VELOCITY,
  JUMP_VELOCITY,
  MODE_THEME,
  PIXEL,
  POWER_DURATION,
  REVIVE_COST,
  SHADOW,
  Theme,
  UI,
  glow,
  modeById,
  runnerById,
  skinById,
} from '../constants';
import { haptic, play, setMusicPlaying } from '../feedback';
import { CompletedMission } from '../missions';
import * as PX from '../pixels';
import { Hazard, Profile, RunStats } from '../types';

const { width: W, height: H } = Dimensions.get('window');
const RUNNER_X = 40;
const HIT_PAD = 9; // forgiving hitboxes (sprites include a 1px outline)
const NEAR_MISS = 16; // px of clearance that still counts as a close call
const CELL_PX = 2.6;
const CELL_SIZE = PX.CELL.length * CELL_PX;
const POWER_SIZE = 34;
const SUN = 78;
const COUNTDOWN = 1.8; // "3, 2, 1" before a run starts
const RESUME_COUNTDOWN = 1.2;
const OFFER_SECONDS = 5;
const ICE_GRAVITY = 1800;
const ICE_LEAD = 0.5; // seconds between an icicle landing and the bot reaching it
const FLAME_H = PX.FLAME_A.length * PIXEL;
const DUCK_W = 140;
const DUCK_H = 60;
const DUCK_RIGHT = 22;
const DUCK_BOTTOM = 44;
const SWIPE_DUCK = 36;
const REACTION = 0.3; // seconds of breathing room between obstacles on top of a full jump // px of downward swipe that turns a touch into a duck

type ObstacleKind = 'cone' | 'crates' | 'drone' | 'meteor' | 'geyser' | 'icicle' | 'pit';
type PowerKind = 'magnet' | 'shield' | 'double';

interface Obstacle {
  kind: ObstacleKind;
  x: number;
  bottom: number; // distance of sprite bottom above ground
  w: number;
  h: number;
  speedMult: number;
  passed: boolean;
  minGap: number;
  // hazards
  flame: number; // geyser eruption 0..1
  vy: number; // icicle fall speed
  falling: boolean;
  landed: boolean;
}

interface Cell {
  x: number;
  bottom: number;
  pulled: boolean;
}

interface Power {
  kind: PowerKind;
  x: number;
  bottom: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  color: string;
  w: number;
  h: number;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
}

const POWER_INFO: Record<PowerKind, { icon: string; label: string; color: string }> = {
  magnet: { icon: 'U', label: 'MAGNET', color: '#ff4fd8' },
  shield: { icon: '◆', label: 'SHIELD', color: '#2ee6d6' },
  double: { icon: '2×', label: '2× SCORE', color: '#ffc933' },
};

const OBSTACLE_SPRITES = { cone: PX.CONE, crates: PX.CRATES, meteor: PX.METEOR, geyser: PX.VENT };

// ---------------------------------------------------------------- helpers

function lerpTheme(a: Theme, b: Theme, t: number): Theme {
  const out = { ...a };
  for (const k of Object.keys(a) as (keyof Theme)[]) {
    if (k === 'starAlpha') out.starAlpha = a.starAlpha + (b.starAlpha - a.starAlpha) * t;
    else out[k] = lerpColor(a[k], b[k], t);
  }
  return out;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

function freshState(shields: number) {
  return {
    running: true,
    dead: false,
    paused: false,
    countdown: COUNTDOWN,
    distance: 0,
    score: 0,
    bonus: 0,
    speed: 0,
    y: 0, // runner feet height above ground (negative while dropping into a gap)
    vy: 0,
    jumpsUsed: 0,
    ducking: false,
    jumpBufferUntil: -1,
    shields,
    invulnUntil: 0,
    magnetUntil: 0,
    doubleUntil: 0,
    time: 0,
    runFrame: 0,
    obstacles: [] as Obstacle[],
    cells: [] as Cell[],
    powers: [] as Power[],
    particles: [] as Particle[],
    texts: [] as FloatText[],
    spawnCountdown: 520,
    powerCountdown: 2200,
    farOff: 0,
    nearOff: 0,
    groundOff: 0,
    nightT: 0,
    nightTarget: 0,
    lastMilestone: 0,
    milestoneFlashUntil: 0,
    shakeUntil: 0,
    shakeMag: 0,
    nearChain: 0,
    lastNearAt: -10,
    dustTimer: 0,
    revived: false,
    stats: { cells: 0, nearMisses: 0, powerups: 0, jumps: 0, hazardsCleared: 0 },
  };
}

type GameState = ReturnType<typeof freshState>;

// ---------------------------------------------------------------- the game

interface Props {
  profile: Profile;
  /** Records a finished run; returns any missions it completed. */
  onRunEnd: (run: RunStats, earned: number) => CompletedMission[];
  /** Spends points (for a revive); returns false if the player can't afford it. */
  onSpend: (cost: number) => boolean;
  onExit: () => void;
}

type Overlay = 'none' | 'paused' | 'offer' | 'over';

export function GameScreen({ profile, onRunEnd, onSpend, onExit }: Props) {
  const runner = runnerById(profile.selectedRunner);
  const skin = skinById(profile.selectedSkin);
  const mode = modeById(profile.selectedMode);
  const low = profile.settings.lowEffects;
  const maxParticles = low ? 35 : 90;
  const sprites = PX.RUNNER_SPRITES[runner.id];
  const startShields = runner.ability === 'shield' ? 1 : 0;

  const standSize = { w: sprites.runA[0].length * PIXEL, h: sprites.runA.length * PIXEL };
  const duckSize = { w: sprites.duckA[0].length * PIXEL, h: sprites.duckA.length * PIXEL };

  const scenery = useMemo(
    () => ({
      stars: makeStars(),
      far: makeBuildings(GROUND_Y * 0.18, GROUND_Y * 0.42, false),
      near: makeBuildings(GROUND_Y * 0.1, GROUND_Y * 0.28, true),
    }),
    []
  );

  const g = useRef<GameState>(freshState(startShields));
  const themeRef = useRef<Theme>(MODE_THEME[mode.id]); // latest rendered palette, read by the loop
  const [, setTick] = useState(0);
  const [overlay, setOverlayState] = useState<Overlay>('none');
  const overlayRef = useRef<Overlay>('none');
  const setOverlay = useCallback((o: Overlay) => {
    overlayRef.current = o;
    setOverlayState(o);
  }, []);
  const result = useRef({ score: 0, distancePts: 0, cellPts: 0, bonus: 0, earned: 0, newBest: false, missions: [] as CompletedMission[] });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finalized = useRef(false);
  const touches = useRef(new Map<string, { kind: 'jump' | 'duck'; y0: number }>());

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    setMusicPlaying(true);
    return () => {
      clearTimers();
      setMusicPlaying(false);
    };
  }, [clearTimers]);

  const burst = useCallback(
    (x: number, y: number, count: number, colors: string[], power = 260, gravity = 900) => {
      const s = g.current;
      for (let i = 0; i < count && s.particles.length < maxParticles; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = power * (0.35 + Math.random() * 0.65);
        const size = rand(3, 7);
        const life = rand(0.35, 0.8);
        s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3, gravity, life, maxLife: life, color: pick(colors), w: size, h: size });
      }
    },
    [maxParticles]
  );

  const addText = useCallback((text: string, x: number, y: number, color: string) => {
    g.current.texts.push({ text, x, y, life: 0.9, color });
  }, []);

  /** Ends the run for good: records it and shows the results card. */
  const finalize = useCallback(() => {
    if (finalized.current) return;
    finalized.current = true;
    const s = g.current;
    const score = Math.floor(s.score);
    const cellPts = s.stats.cells * COIN_VALUE;
    const earned = Math.floor(score * mode.pointsMult) + cellPts;
    const missions = onRunEnd({ mode: mode.id, score, revived: s.revived, ...s.stats }, earned);
    result.current = {
      score,
      distancePts: Math.floor((score - s.bonus) * mode.pointsMult),
      cellPts,
      bonus: Math.floor(s.bonus * mode.pointsMult),
      earned,
      newBest: score > profile.bestScores[mode.id],
      missions,
    };
    if (missions.length) {
      play('reward');
      haptic.success();
    }
    setOverlay('over');
  }, [mode.id, mode.pointsMult, onRunEnd, profile.bestScores, setOverlay]);

  const die = useCallback(() => {
    const s = g.current;
    s.dead = true;
    s.running = false;
    s.ducking = false;
    s.shakeUntil = s.time + 0.4;
    s.shakeMag = 12;
    const standTop = GROUND_Y - s.y - standSize.h;
    burst(RUNNER_X + standSize.w / 2, standTop + standSize.h / 2, 34, [skin.body, skin.accent, '#ffffff', UI.pink], 380);
    play('crash');
    haptic.error();
    const canRevive = !s.revived && profile.points >= REVIVE_COST && s.score > 30;
    later(() => {
      if (canRevive) {
        setOverlay('offer');
        later(() => overlayRef.current === 'offer' && finalize(), OFFER_SECONDS * 1000);
      } else finalize();
    }, 650);
  }, [burst, finalize, later, profile.points, setOverlay, skin.accent, skin.body, standSize.h, standSize.w]);

  const revive = useCallback(() => {
    if (!g.current.dead || overlayRef.current !== 'offer') return; // ignore double taps
    if (!onSpend(REVIVE_COST)) return finalize();
    clearTimers();
    const s = g.current;
    s.dead = false;
    s.running = true;
    s.revived = true;
    s.y = 0;
    s.vy = 0;
    s.jumpsUsed = 0;
    s.invulnUntil = s.time + 2; // the clock is frozen during the countdown
    s.countdown = RESUME_COUNTDOWN;
    // clear the stretch of road around the bot so the restart is fair
    s.obstacles = s.obstacles.filter((o) => o.x > RUNNER_X + W * 0.8);
    play('revive');
    haptic.success();
    setOverlay('none');
  }, [clearTimers, finalize, onSpend, setOverlay]);

  const reset = useCallback(() => {
    clearTimers();
    finalized.current = false;
    touches.current.clear();
    g.current = freshState(startShields);
    setOverlay('none');
  }, [clearTimers, setOverlay, startShields]);

  const pause = useCallback(() => {
    const s = g.current;
    if (!s.running || s.paused) return;
    s.paused = true;
    s.ducking = false;
    touches.current.clear();
    setMusicPlaying(false);
    setOverlay('paused');
  }, [setOverlay]);

  const resume = useCallback(() => {
    const s = g.current;
    s.paused = false;
    s.countdown = Math.max(s.countdown, RESUME_COUNTDOWN);
    setMusicPlaying(true);
    setOverlay('none');
  }, [setOverlay]);

  const exit = useCallback(() => {
    if (g.current.dead) finalize();
    onExit();
  }, [finalize, onExit]);

  // auto-pause when the app goes to the background; hardware back pauses / leaves
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') pause();
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (overlayRef.current === 'none' && g.current.running) pause();
      else if (overlayRef.current === 'paused') resume();
      else exit();
      return true;
    });
    return () => {
      sub.remove();
      back.remove();
    };
  }, [exit, pause, resume]);

  const doJump = useCallback(() => {
    const s = g.current;
    const maxJumps = runner.ability === 'doubleJump' ? 2 : 1;
    const grounded = s.y <= 0 && s.vy >= 0 && s.y > -2;
    if (grounded) s.jumpsUsed = 0;
    if (s.jumpsUsed >= maxJumps) return false;
    const airJump = s.jumpsUsed > 0;
    s.vy = JUMP_VELOCITY * (mode.gravityMult < 1 ? 0.78 : 1) * (airJump ? 0.88 : 1);
    s.jumpsUsed += 1;
    s.stats.jumps += 1;
    s.ducking = false;
    const feetY = GROUND_Y - s.y;
    if (airJump) {
      // jet-boot ring
      for (let i = 0; i < 14 && s.particles.length < maxParticles; i++) {
        const a = (i / 14) * Math.PI * 2;
        s.particles.push({ x: RUNNER_X + standSize.w / 2, y: feetY, vx: Math.cos(a) * 180, vy: Math.sin(a) * 60 + 80, gravity: 0, life: 0.35, maxLife: 0.35, color: skin.accent, w: 4, h: 4 });
      }
      play('double');
    } else {
      burst(RUNNER_X + standSize.w * 0.4, feetY, 6, ['#ffffff', skin.accent], 120, 300);
      play('jump');
    }
    haptic.tap();
    return true;
  }, [burst, maxParticles, mode.gravityMult, runner.ability, skin.accent, standSize.w]);

  // how long a full jump keeps the bot in the air in this world
  const airtime = (2 * Math.abs(JUMP_VELOCITY * (mode.gravityMult < 1 ? 0.78 : 1))) / (GRAVITY * mode.gravityMult);

  // main loop
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let lastBeat = -1;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!last) {
        last = now;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      const s = g.current;
      if (s.paused) return;

      // particles & floating text keep animating after a crash
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = s.texts.length - 1; i >= 0; i--) {
        const t = s.texts[i];
        t.life -= dt;
        t.y -= 46 * dt;
        if (t.life <= 0) s.texts.splice(i, 1);
      }

      if (!s.running) {
        s.time += dt;
        if (s.particles.length || s.time < s.shakeUntil) setTick((t) => t + 1);
        return;
      }

      // ready... set... go
      if (s.countdown > 0) {
        s.countdown -= dt;
        const beat = Math.ceil(s.countdown / 0.6);
        if (beat !== lastBeat) {
          lastBeat = beat;
          if (s.countdown <= 0) {
            play('go');
            addText('GO!', W / 2 - 22, GROUND_Y * 0.38, UI.cyan);
          } else play('beep');
        }
        setTick((t) => t + 1);
        return;
      }
      lastBeat = -1;

      s.time += dt;
      s.runFrame = Math.floor(s.time / 0.11) % 2;
      const doubling = s.time < s.doubleUntil;
      const theme = themeRef.current;

      // speed & score
      s.speed = Math.min(mode.speedMax, mode.speedStart + s.distance * mode.speedPerScore);
      const gained = s.speed * dt * 0.025;
      s.distance += gained;
      s.score += gained * (doubling ? 2 : 1);
      const floored = Math.floor(s.score);
      if (floored >= s.lastMilestone + 100) {
        s.lastMilestone = floored - (floored % 100);
        s.milestoneFlashUntil = s.time + 0.6;
        haptic.light();
      }

      // day -> neon night cycle
      if (mode.dayNight) s.nightTarget = Math.floor(s.distance / 500) % 2 === 1 ? 1 : 0;
      s.nightT += (s.nightTarget - s.nightT) * Math.min(1, dt * 1.6);

      // runner hitbox (computed before physics so gap checks use the current pose)
      const duckNow = s.ducking && s.y <= 0 && s.y > -2;
      const rW = duckNow ? duckSize.w : standSize.w;
      const rH = duckNow ? duckSize.h : standSize.h;
      const rCx = RUNNER_X + rW / 2;
      const pit = s.obstacles.find((o) => o.kind === 'pit' && rCx > o.x + 10 && rCx < o.x + o.w - 10);

      // runner physics: the road has gaps, so "grounded" means feet on road
      const prevY = s.y;
      const airborne = s.y > 0 || s.vy < 0 || !!pit || s.y < 0;
      const gravity = GRAVITY * mode.gravityMult * (s.ducking && airborne ? FAST_FALL_GRAVITY_MULT : 1);
      if (airborne) {
        const impact = s.vy;
        s.vy += gravity * dt;
        s.y -= s.vy * dt;
        if (s.vy < 0 && !low && Math.random() < 0.7 && s.particles.length < maxParticles) {
          // thruster sparks while rising
          s.particles.push({ x: RUNNER_X + standSize.w * rand(0.35, 0.6), y: GROUND_Y - s.y, vx: rand(-40, 20), vy: rand(80, 180), gravity: 0, life: 0.25, maxLife: 0.25, color: pick([skin.accent, '#ffffff', '#ffe14f']), w: 4, h: 4 });
        }
        if (s.y <= 0 && !pit && prevY >= -2) {
          s.y = 0;
          s.vy = 0;
          s.jumpsUsed = 0;
          if (impact > 500) burst(RUNNER_X + standSize.w / 2, GROUND_Y - 2, 7, ['#ffffff', theme.groundLine], 140, 500);
          if (s.time < s.jumpBufferUntil) {
            s.jumpBufferUntil = -1;
            doJump();
          }
        } else if (pit && prevY >= 0 && s.y < 0 && s.jumpsUsed === 0) {
          s.jumpsUsed = 1; // walked off the edge: a double-jump bot can still save it
        }
        if (s.y < -standSize.h - 30) {
          die();
          setTick((t) => t + 1);
          return;
        }
      } else if (!low) {
        s.dustTimer -= dt;
        if (s.dustTimer <= 0 && s.particles.length < maxParticles) {
          s.dustTimer = 0.09;
          s.particles.push({ x: RUNNER_X + 12, y: GROUND_Y - 3, vx: -s.speed * 0.35, vy: rand(-60, -20), gravity: 200, life: 0.3, maxLife: 0.3, color: theme.groundLine, w: 4, h: 4 });
        }
      }

      // scrolling layers
      s.groundOff = (s.groundOff + s.speed * dt) % GRID_STEP;
      s.nearOff = (s.nearOff + s.speed * 0.32 * dt) % TILE;
      s.farOff = (s.farOff + s.speed * 0.12 * dt) % TILE;

      // weather
      if (!low && s.particles.length < maxParticles) {
        if (mode.weather === 'streaks' && Math.random() < 0.25) {
          s.particles.push({ x: W + 20, y: rand(40, GROUND_Y - 30), vx: -s.speed * 2.2, vy: 0, gravity: 0, life: 0.6, maxLife: 0.6, color: '#ffffff', w: rand(30, 90), h: 2 });
        } else if (mode.weather === 'snow' && Math.random() < 0.45) {
          s.particles.push({ x: rand(0, W + 120), y: -6, vx: -s.speed * 0.25 - 20, vy: rand(50, 110), gravity: 0, life: 6, maxLife: 6, color: '#ffffff', w: 3, h: 3 });
        } else if (mode.weather === 'embers' && Math.random() < 0.3) {
          s.particles.push({ x: rand(0, W + 60), y: GROUND_Y, vx: -s.speed * 0.3, vy: rand(-140, -60), gravity: -20, life: 2, maxLife: 2, color: pick(['#ff6a1f', '#ffb43c', '#ffe14f']), w: 3, h: 3 });
        }
      }

      // spawning
      s.spawnCountdown -= s.speed * dt;
      s.powerCountdown -= s.speed * dt;
      if (s.spawnCountdown <= 0) {
        // Never closer than one full jump plus time to react, so every pattern can be cleared.
        const minGap = Math.max(250, s.speed * (airtime + REACTION));
        const maxGap = minGap + s.speed * 0.6 * mode.spawnGapMult;
        const gap = minGap + Math.random() * (maxGap - minGap);
        const placed = spawnObstacle(s.obstacles, s.distance, s.speed, mode.hazard);
        const first = placed[0];
        const lastO = placed[placed.length - 1];
        const afterX = lastO.x + lastO.w;
        s.spawnCountdown = gap + (afterX - first.x); // measured from the back of a cluster or gap
        if (s.powerCountdown <= 0 && s.distance > 150) {
          s.powerCountdown = rand(2600, 5200);
          s.powers.push({ kind: pick(['magnet', 'shield', 'double'] as const), x: afterX + gap * 0.45, bottom: 64 });
        } else if (Math.random() < 0.6) {
          if (first.bottom === 0 && first.kind !== 'icicle') {
            // arc of cells over the obstacle rewards a clean jump
            const cx = (first.x + afterX) / 2;
            const topH = (first.kind === 'geyser' ? FLAME_H : first.kind === 'pit' ? 60 : Math.max(...placed.map((o) => o.h))) + 38;
            const spread = first.kind === 'pit' ? Math.max(38, first.w / 3.2) : 38;
            for (let i = 0; i < 5; i++) {
              s.cells.push({ x: cx + (i - 2) * spread - CELL_SIZE / 2, bottom: 14 + Math.sin((Math.PI * i) / 4) * topH, pulled: false });
            }
          } else {
            for (let i = 0; i < 4; i++) {
              s.cells.push({ x: afterX + gap * 0.25 + i * 30, bottom: 12, pulled: false });
            }
          }
        }
      }

      const rLeft = RUNNER_X + HIT_PAD;
      const rRight = RUNNER_X + rW - HIT_PAD;
      const rBottomY = GROUND_Y - s.y;
      const rTopY = rBottomY - rH + HIT_PAD;
      const rCy = rBottomY - rH / 2;

      // energy cells
      const magnetR = s.time < s.magnetUntil ? 240 : runner.ability === 'magnet' ? 140 : 0;
      for (let i = s.cells.length - 1; i >= 0; i--) {
        const c = s.cells[i];
        c.x -= s.speed * dt;
        const cx = c.x + CELL_SIZE / 2;
        const cy = GROUND_Y - c.bottom - CELL_SIZE / 2;
        if (magnetR && (c.pulled || Math.hypot(cx - rCx, cy - rCy) < magnetR)) {
          c.pulled = true;
          const k = Math.min(1, dt * 9);
          c.x += (rCx - cx) * k;
          c.bottom += (cy - rCy) * k;
        }
        if (c.x < -30) {
          s.cells.splice(i, 1);
          continue;
        }
        if (cx > rLeft - 10 && cx < rRight + 10 && cy > rTopY - 10 && cy < rBottomY + 6) {
          s.cells.splice(i, 1);
          s.stats.cells += 1;
          burst(cx, cy, low ? 2 : 5, [UI.gold, '#ffffff'], 150, 200);
          play('cell');
        }
      }

      // power-ups
      for (let i = s.powers.length - 1; i >= 0; i--) {
        const p = s.powers[i];
        p.x -= s.speed * dt;
        if (p.x < -50) {
          s.powers.splice(i, 1);
          continue;
        }
        const px = p.x + POWER_SIZE / 2;
        const py = GROUND_Y - p.bottom - POWER_SIZE / 2;
        if (px > rLeft - 14 && px < rRight + 14 && py > rTopY - 14 && py < rBottomY + 10) {
          s.powers.splice(i, 1);
          s.stats.powerups += 1;
          const info = POWER_INFO[p.kind];
          if (p.kind === 'magnet') s.magnetUntil = s.time + POWER_DURATION;
          else if (p.kind === 'double') s.doubleUntil = s.time + POWER_DURATION;
          else s.shields = Math.min(2, s.shields + 1);
          addText(`${info.label}!`, rCx - 40, rTopY - 30, info.color);
          burst(px, py, 16, [info.color, '#ffffff'], 260, 300);
          play('power');
          haptic.success();
        }
      }

      // obstacles: move, animate hazards, collide, near-miss
      const invuln = s.time < s.invulnUntil;
      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        const o = s.obstacles[i];
        o.x -= s.speed * o.speedMult * dt;
        if (o.x + o.w < -40) {
          s.obstacles.splice(i, 1);
          continue;
        }

        if (o.kind === 'geyser') {
          // erupts when the bot is ~1s away: a pop-up wall of fire to jump over
          if (o.flame === 0 && o.x < RUNNER_X + s.speed * 0.95 + 60) {
            o.flame = 0.01;
            play('erupt');
            haptic.light();
          }
          if (o.flame > 0) o.flame = Math.min(1, o.flame + dt * 6);
          if (o.flame > 0 && !low && Math.random() < 0.5 && s.particles.length < maxParticles) {
            s.particles.push({ x: o.x + rand(8, o.w - 8), y: GROUND_Y - FLAME_H * o.flame * rand(0.6, 1), vx: rand(-30, 30) - s.speed * 0.2, vy: rand(-160, -80), gravity: 0, life: 0.4, maxLife: 0.4, color: pick(['#ff6a1f', '#ffe14f']), w: 4, h: 4 });
          }
        } else if (o.kind === 'icicle' && !o.landed) {
          // drops so it lands ~0.5s ahead of the bot; its shadow warns where
          const fallTime = Math.sqrt((2 * o.bottom) / ICE_GRAVITY);
          if (!o.falling && o.x - RUNNER_X < s.speed * (fallTime + ICE_LEAD)) o.falling = true;
          if (o.falling) {
            o.vy += ICE_GRAVITY * dt;
            o.bottom -= o.vy * dt;
            if (o.bottom <= 0) {
              o.bottom = 0;
              o.landed = true;
              burst(o.x + o.w / 2, GROUND_Y - 6, low ? 4 : 10, ['#ffffff', '#bfe3ff'], 200, 700);
              haptic.light();
            }
          }
        }

        if (o.kind === 'pit') {
          if (!o.passed && o.x + o.w < RUNNER_X) {
            o.passed = true;
            if (s.y >= 0) s.stats.hazardsCleared += 1;
          }
          continue;
        }

        // collision box (fire grows out of the vent; a dormant vent is safe to run over)
        let oH = o.h;
        if (o.kind === 'geyser') oH = o.flame > 0 ? FLAME_H * o.flame : 0;
        const oLeft = o.x + HIT_PAD;
        const oRight = o.x + o.w - HIT_PAD;
        const oBottomY = GROUND_Y - o.bottom;
        const oTopY = oBottomY - oH + HIT_PAD;
        const xOverlap = rRight > oLeft && rLeft < oRight;
        if (xOverlap && !invuln && oH > HIT_PAD) {
          const hit = rBottomY > oTopY && rTopY < oBottomY;
          if (hit) {
            if (s.shields > 0) {
              s.shields -= 1;
              s.invulnUntil = s.time + 1.0;
              s.shakeUntil = s.time + 0.25;
              s.shakeMag = 7;
              burst(o.x + o.w / 2, oBottomY - oH / 2, 22, [theme.obstacle, theme.obstacleAccent, '#ffffff'], 320);
              addText('SHIELD SAVE', rCx - 50, rTopY - 30, UI.cyan);
              s.obstacles.splice(i, 1);
              play('shield');
              haptic.heavy();
              continue;
            }
            die();
            break;
          }
          o.minGap = Math.min(o.minGap, Math.max(oTopY - rBottomY, rTopY - oBottomY));
        }
        if (!o.passed && o.x + o.w - HIT_PAD < rLeft) {
          o.passed = true;
          if (o.kind === 'geyser' || o.kind === 'icicle') s.stats.hazardsCleared += 1;
          if (o.minGap < NEAR_MISS) {
            s.nearChain = s.time - s.lastNearAt < 4 ? s.nearChain + 1 : 1;
            s.lastNearAt = s.time;
            s.stats.nearMisses += 1;
            const pts = 10 * s.nearChain * (doubling ? 2 : 1);
            s.score += pts;
            s.bonus += pts;
            addText(s.nearChain > 1 ? `CLOSE x${s.nearChain}  +${pts}` : `CLOSE!  +${pts}`, rCx - 30, rTopY - 26, UI.gold);
            play('near');
            haptic.light();
          }
        }
      }

      setTick((t) => t + 1);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [addText, airtime, burst, die, doJump, duckSize.h, duckSize.w, low, maxParticles, mode, runner.ability, skin.accent, standSize.h, standSize.w]);

  // ---------------------------------------------------------------- controls (multi-touch: jump and duck at once)
  const press = useCallback(() => {
    const s = g.current;
    if (!s.running || s.paused || s.countdown > 0) return;
    if (!doJump()) s.jumpBufferUntil = s.time + 0.14; // buffer an early tap until landing
  }, [doJump]);

  const release = useCallback(() => {
    const s = g.current;
    const cut = JUMP_CUT_VELOCITY * (mode.gravityMult < 1 ? 0.78 : 1);
    if (s.vy < cut) s.vy = cut; // short hop when released early
  }, [mode.gravityMult]);

  const syncDuck = useCallback(() => {
    g.current.ducking = [...touches.current.values()].some((t) => t.kind === 'duck');
  }, []);

  const onTouchStart = useCallback(
    (e: GestureResponderEvent) => {
      for (const t of e.nativeEvent.changedTouches) {
        const inDuck =
          t.pageX > W - DUCK_RIGHT - DUCK_W - 18 && t.pageX < W - DUCK_RIGHT + 18 && t.pageY > H - DUCK_BOTTOM - DUCK_H - 18 && t.pageY < H - DUCK_BOTTOM + 18;
        touches.current.set(String(t.identifier), { kind: inDuck ? 'duck' : 'jump', y0: t.pageY });
        if (!inDuck) press();
      }
      syncDuck();
    },
    [press, syncDuck]
  );

  const onTouchMove = useCallback(
    (e: GestureResponderEvent) => {
      for (const t of e.nativeEvent.changedTouches) {
        const tr = touches.current.get(String(t.identifier));
        if (tr?.kind === 'jump' && t.pageY - tr.y0 > SWIPE_DUCK) {
          tr.kind = 'duck'; // swipe down: slide on the ground or slam down from the air
          release();
        }
      }
      syncDuck();
    },
    [release, syncDuck]
  );

  const onTouchEnd = useCallback(
    (e: GestureResponderEvent) => {
      for (const t of e.nativeEvent.changedTouches) {
        const id = String(t.identifier);
        const tr = touches.current.get(id);
        touches.current.delete(id);
        if (tr?.kind === 'jump') release();
      }
      syncDuck();
    },
    [release, syncDuck]
  );

  // ---------------------------------------------------------------- render
  const s = g.current;
  const nightQ = Math.round(s.nightT * 20) / 20;
  const theme = mode.dayNight ? lerpTheme(CITY_DAY, CITY_NIGHT, nightQ) : MODE_THEME[mode.id];
  themeRef.current = theme;

  const duckNow = s.ducking && s.y <= 0 && s.y > -2;
  const runnerMatrix = s.dead
    ? sprites.dead
    : duckNow
      ? (s.runFrame ? sprites.duckB : sprites.duckA)
      : s.y !== 0 || s.countdown > 0
        ? (s.countdown > 0 ? sprites.runA : sprites.jump)
        : s.runFrame
          ? sprites.runB
          : sprites.runA;
  const rH = duckNow ? duckSize.h : standSize.h;
  const rW = duckNow ? duckSize.w : standSize.w;
  const flashScore = s.time < s.milestoneFlashUntil;
  const shaking = s.time < s.shakeUntil;
  const shakeX = shaking ? (Math.random() - 0.5) * s.shakeMag : 0;
  const shakeY = shaking ? (Math.random() - 0.5) * s.shakeMag : 0;
  const best = Math.max(profile.bestScores[mode.id], s.dead ? Math.floor(s.score) : 0);
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 8);
  const activePowers = (
    [
      ['magnet', s.magnetUntil],
      ['double', s.doubleUntil],
    ] as [PowerKind, number][]
  ).filter(([, until]) => until > s.time);
  const firstRuns = profile.totalRuns < 3;
  const counting = s.countdown > 0 && s.running;

  return (
    <View style={[styles.root, { backgroundColor: theme.ground }]}>
      <View style={[StyleSheet.absoluteFill, { transform: [{ translateX: shakeX }, { translateY: shakeY }] }]} pointerEvents="none">
        <SkyBands top={theme.skyTop} bottom={theme.skyBottom} />
        {theme.starAlpha > 0.03 && (
          <View style={[StyleSheet.absoluteFill, { opacity: theme.starAlpha * 0.85 }]}>
            <Stars stars={scenery.stars} />
          </View>
        )}
        {/* sun / moon / planet */}
        <View style={[styles.sunGlow, { backgroundColor: theme.sun }]} />
        <View style={[styles.sun, { backgroundColor: theme.sun }]}>
          {mode.sunStripes &&
            [0.55, 0.68, 0.8, 0.9].map((f, i) => (
              <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: SUN * f, height: 3 + i, backgroundColor: theme.skyBottom }} />
            ))}
          {mode.planetRing && <View style={styles.planetRing} />}
        </View>
        {/* far & near scenery */}
        <View style={[styles.layer, { top: GROUND_Y - GROUND_Y * 0.42, height: GROUND_Y * 0.42, transform: [{ translateX: -s.farOff }] }]}>
          <SkylineTiles buildings={scenery.far} color={theme.far} windowColor={theme.window} windowAlpha={0} scenery={mode.scenery} layerH={GROUND_Y * 0.42} />
        </View>
        <View style={[styles.layer, { top: GROUND_Y - GROUND_Y * 0.28, height: GROUND_Y * 0.28, transform: [{ translateX: -s.nearOff }] }]}>
          <SkylineTiles
            buildings={scenery.near}
            color={theme.near}
            windowColor={theme.window}
            windowAlpha={mode.dayNight ? nightQ * 0.9 : mode.id === 'frenzy' || mode.id === 'lava' ? 0.7 : 0}
            scenery={mode.scenery}
            layerH={GROUND_Y * 0.28}
          />
        </View>
        {/* ground */}
        <View style={[styles.ground, { backgroundColor: theme.ground }]}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: W + GRID_STEP * 2, transform: [{ translateX: -s.groundOff }] }}>
            <GroundGrid grid={theme.grid} line={theme.groundLine} />
          </View>
        </View>
        {/* gaps in the road */}
        {s.obstacles.map((o, i) =>
          o.kind === 'pit' ? (
            <View key={`pit${i}`} style={[styles.pit, { left: o.x, width: o.w, backgroundColor: theme.skyBottom }]}>
              <View style={[styles.pitCloud, { backgroundColor: '#ffffff' }]} />
              <View style={[styles.pitEdge, { left: 0, backgroundColor: theme.groundLine }]} />
              <View style={[styles.pitEdge, { right: 0, backgroundColor: theme.groundLine }]} />
            </View>
          ) : null
        )}

        {/* energy cells */}
        {s.cells.map((c, i) => (
          <View key={`c${i}`} style={{ position: 'absolute', left: c.x, top: GROUND_Y - c.bottom - CELL_SIZE + Math.sin(s.time * 6 + i) * 2 }}>
            <PixelSprite matrix={PX.CELL} pixel={CELL_PX} body={UI.gold} accent="#fff8d6" />
          </View>
        ))}
        {/* power-ups */}
        {s.powers.map((p, i) => {
          const info = POWER_INFO[p.kind];
          return (
            <View
              key={`p${i}`}
              style={[
                styles.power,
                glow(info.color),
                { left: p.x, top: GROUND_Y - p.bottom - POWER_SIZE + Math.sin(s.time * 4) * 4, borderColor: info.color, transform: [{ scale: 0.92 + pulse * 0.1 }] },
              ]}
            >
              <Text style={[FONT, styles.powerIcon, { color: info.color }]}>{info.icon}</Text>
            </View>
          );
        })}
        {/* obstacles */}
        {s.obstacles.map((o, i) => {
          if (o.kind === 'pit') return null;
          if (o.kind === 'icicle') {
            const shadowW = o.w * (0.3 + 0.7 * (1 - Math.min(1, o.bottom / (GROUND_Y * 0.8))));
            return (
              <React.Fragment key={`o${i}`}>
                {!o.landed && <View style={[styles.shadow, { left: o.x + (o.w - shadowW) / 2, width: shadowW }]} />}
                <View style={{ position: 'absolute', left: o.x, top: GROUND_Y - o.bottom - o.h }}>
                  <PixelSprite matrix={o.landed ? PX.ICE_SPIKE : PX.ICICLE} pixel={PIXEL} body="#bfe3ff" accent="#ffffff" />
                </View>
              </React.Fragment>
            );
          }
          if (o.kind === 'geyser') {
            const warm = o.flame > 0 || o.x < W * 0.9;
            return (
              <React.Fragment key={`o${i}`}>
                {o.flame > 0 && (
                  <View style={{ position: 'absolute', left: o.x + (o.w - PX.FLAME_A[0].length * PIXEL) / 2, top: GROUND_Y - FLAME_H * o.flame, height: FLAME_H * o.flame, overflow: 'hidden' }}>
                    <PixelSprite matrix={s.runFrame ? PX.FLAME_B : PX.FLAME_A} pixel={PIXEL} body="#ff6a1f" accent="#ffe14f" outline="#6e1a0c" />
                  </View>
                )}
                <View style={{ position: 'absolute', left: o.x, top: GROUND_Y - o.h * 0.55 }}>
                  <PixelSprite matrix={PX.VENT} pixel={PIXEL} body="#5b5f75" accent={warm && pulse > 0.5 ? '#ffb43c' : '#ff6a1f'} dark="#1a0d0a" />
                </View>
              </React.Fragment>
            );
          }
          const matrix = o.kind === 'drone' ? (s.runFrame ? PX.DRONE_DOWN : PX.DRONE_UP) : OBSTACLE_SPRITES[o.kind];
          const body = o.kind === 'meteor' ? '#8a5a44' : o.kind === 'drone' ? '#b8bfe0' : theme.obstacle;
          const accent = o.kind === 'meteor' ? '#ff9f43' : o.kind === 'drone' ? '#ff3b5c' : theme.obstacleAccent;
          return (
            <View key={`o${i}`} style={{ position: 'absolute', left: o.x, top: GROUND_Y - o.bottom - o.h }}>
              <PixelSprite matrix={matrix} pixel={PIXEL} body={body} accent={accent} dark="#1b1f33" />
            </View>
          );
        })}
        {/* runner */}
        <View
          style={{
            position: 'absolute',
            left: RUNNER_X,
            top: GROUND_Y - s.y - rH,
            opacity: s.time < s.invulnUntil && Math.floor(s.time * 12) % 2 === 0 ? 0.35 : 1,
          }}
        >
          {s.shields > 0 && !s.dead && (
            <View
              style={[
                styles.bubble,
                { left: rW / 2 - rH * 0.72, top: rH / 2 - rH * 0.72, width: rH * 1.44, height: rH * 1.44, borderRadius: rH, borderColor: UI.cyan, opacity: 0.55 + pulse * 0.35 },
              ]}
            />
          )}
          {(s.time < s.magnetUntil || runner.ability === 'magnet') && !s.dead && (
            <View
              style={[
                styles.bubble,
                { left: rW / 2 - 70 * (0.8 + pulse * 0.2), top: rH / 2 - 70 * (0.8 + pulse * 0.2), width: 140 * (0.8 + pulse * 0.2), height: 140 * (0.8 + pulse * 0.2), borderRadius: 100, borderColor: UI.pink, borderWidth: 1, opacity: s.time < s.magnetUntil ? 0.45 : 0.15 },
              ]}
            />
          )}
          {!s.dead && <PixelSprite matrix={runnerMatrix} pixel={PIXEL} body={skin.body} accent={skin.accent} />}
        </View>
        {/* particles */}
        {s.particles.map((p, i) => (
          <View
            key={`fx${i}`}
            style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, backgroundColor: p.color, opacity: Math.min(1, (p.life / p.maxLife) * 1.4) }}
          />
        ))}
        {s.texts.map((t, i) => (
          <Text key={`t${i}`} style={[FONT, styles.floatText, { left: t.x, top: t.y, color: t.color, opacity: Math.min(1, t.life * 2) }]}>
            {t.text}
          </Text>
        ))}
      </View>

      {/* touch surface: tap/hold anywhere to jump, swipe down or hold DUCK to duck — works with two thumbs */}
      <View
        style={StyleSheet.absoluteFill}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      />

      {/* duck button (visual only; the touch surface handles it so it works alongside a jump) */}
      <View style={[styles.duckBtn, s.ducking && styles.duckBtnOn]} pointerEvents="none">
        <Text style={[FONT, styles.duckText]}>▼ DUCK</Text>
      </View>

      {/* HUD */}
      <View style={styles.hud} pointerEvents="box-none">
        <Pressable style={styles.pill} onPress={() => (s.paused ? resume() : pause())} hitSlop={12}>
          <Text style={[styles.hudText, FONT]}>{overlay === 'paused' ? '▶' : 'II'}</Text>
        </Pressable>
        <View style={{ alignItems: 'center' }} pointerEvents="none">
          <Text style={[styles.score, FONT, { color: flashScore ? UI.gold : '#ffffff' }]}>{String(Math.floor(s.score)).padStart(5, '0')}</Text>
          <Text style={[styles.hi, FONT]}>HI {String(best).padStart(5, '0')}</Text>
        </View>
        <View style={[styles.pill, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} pointerEvents="none">
          <PixelSprite matrix={PX.CELL} pixel={2} body={UI.gold} accent="#fff8d6" />
          <Text style={[styles.hudText, FONT]}>{s.stats.cells}</Text>
        </View>
      </View>
      <Text style={[styles.modeTag, FONT]} pointerEvents="none">
        {mode.name}
        {mode.pointsMult > 1 ? `  ×${mode.pointsMult}` : ''}
      </Text>
      <View style={styles.chips} pointerEvents="none">
        {s.shields > 0 && (
          <View style={[styles.chip, { borderColor: UI.cyan }]}>
            <Text style={[FONT, styles.chipText, { color: UI.cyan }]}>◆ SHIELD{s.shields > 1 ? ` ×${s.shields}` : ''}</Text>
          </View>
        )}
        {activePowers.map(([kind, until]) => {
          const info = POWER_INFO[kind];
          return (
            <View key={kind} style={[styles.chip, { borderColor: info.color }]}>
              <Text style={[FONT, styles.chipText, { color: info.color }]}>{info.label}</Text>
              <View style={styles.chipBarTrack}>
                <View style={[styles.chipBar, { backgroundColor: info.color, width: `${((until - s.time) / POWER_DURATION) * 100}%` }]} />
              </View>
            </View>
          );
        })}
      </View>

      {counting && overlay === 'none' && (
        <View style={styles.countWrap} pointerEvents="none">
          <Text style={[FONT, styles.countNum]}>{Math.ceil(s.countdown / 0.6)}</Text>
          {!s.revived && <Text style={[FONT, styles.countWorld]}>{mode.name}</Text>}
          {!s.revived && <Text style={[FONT, styles.countHint]}>{mode.hazardHint}</Text>}
          {s.revived && <Text style={[FONT, styles.countHint]}>REBOOTED — GO GO GO!</Text>}
        </View>
      )}
      {!counting && s.time < 4 && !s.dead && firstRuns && (
        <View style={styles.hintWrap} pointerEvents="none">
          <Text style={[FONT, styles.hint]}>TAP = HOP  ·  HOLD = HIGH JUMP</Text>
          <Text style={[FONT, styles.hint]}>SWIPE DOWN or HOLD ▼ = DUCK</Text>
        </View>
      )}

      {/* overlays */}
      {overlay === 'offer' && (
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={[styles.gameOver, FONT]}>SYSTEM CRASH</Text>
            <Text style={[styles.bigScore, FONT]}>{String(Math.floor(s.score)).padStart(5, '0')}</Text>
            <Text style={[FONT, styles.offerText]}>Reboot and keep this run going?</Text>
            <OfferTimer />
            <Pressable style={({ pressed }) => [styles.btn, glow(UI.gold), { backgroundColor: UI.gold, opacity: pressed ? 0.85 : 1 }]} onPress={revive}>
              <Text style={[styles.btnText, FONT, { color: UI.bg }]}>REVIVE  ★ {REVIVE_COST}</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnGhost]}
              onPress={() => {
                clearTimers();
                finalize();
              }}
            >
              <Text style={[styles.btnText, FONT, { color: UI.dim }]}>NO THANKS</Text>
            </Pressable>
          </View>
        </View>
      )}
      {overlay === 'over' && (
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={[styles.gameOver, FONT]}>GAME OVER</Text>
            <Text style={[styles.bigScore, FONT]}>{String(result.current.score).padStart(5, '0')}</Text>
            {result.current.newBest && <Text style={[FONT, styles.newBest]}>★ NEW BEST ★</Text>}
            <View style={styles.breakdown}>
              <Row label={`DISTANCE${mode.pointsMult > 1 ? ` ×${mode.pointsMult}` : ''}`} value={result.current.distancePts} />
              {result.current.bonus > 0 && <Row label="CLOSE CALLS" value={result.current.bonus} />}
              <Row label={`CELLS ×${s.stats.cells}`} value={result.current.cellPts} />
              <View style={styles.divider} />
              <Row label="EARNED" value={result.current.earned} strong />
            </View>
            {result.current.missions.map((m) => (
              <View key={m.text} style={styles.missionDone}>
                <Text style={[FONT, styles.missionDoneText]} numberOfLines={2}>
                  ✓ {m.text}
                </Text>
                <Text style={[FONT, styles.missionDoneReward]}>+{m.reward}</Text>
              </View>
            ))}
            <Pressable style={({ pressed }) => [styles.btn, glow(UI.primary), { backgroundColor: UI.primary, opacity: pressed ? 0.85 : 1 }]} onPress={reset}>
              <Text style={[styles.btnText, FONT]}>RUN AGAIN</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnGhost]} onPress={exit}>
              <Text style={[styles.btnText, FONT, { color: UI.dim }]}>MENU</Text>
            </Pressable>
          </View>
        </View>
      )}
      {overlay === 'paused' && (
        <View style={styles.overlay}>
          <Text style={[styles.gameOver, FONT, { fontSize: 26 }]}>PAUSED</Text>
          <Text style={[FONT, styles.pausedScore]}>{String(Math.floor(s.score)).padStart(5, '0')}</Text>
          <Pressable style={[styles.btn, glow(UI.primary), { backgroundColor: UI.primary, marginTop: 20 }]} onPress={resume}>
            <Text style={[styles.btnText, FONT]}>RESUME</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnGhost, { marginTop: 10 }]} onPress={exit}>
            <Text style={[styles.btnText, FONT, { color: UI.dim }]}>QUIT TO MENU</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** Shrinking bar for the revive offer. */
function OfferTimer() {
  const [left, setLeft] = useState(1);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setLeft(Math.max(0, 1 - (Date.now() - start) / (OFFER_SECONDS * 1000))), 50);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={styles.offerTrack}>
      <View style={[styles.offerBar, { width: `${left * 100}%` }]} />
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[FONT, styles.rowLabel, strong && { color: UI.text }]}>{label}</Text>
      <Text style={[FONT, styles.rowValue, strong && { color: UI.gold, fontSize: 18 }]}>+{value}</Text>
    </View>
  );
}

function spawnObstacle(obstacles: Obstacle[], distance: number, speed: number, hazard: Hazard): Obstacle[] {
  const make = (kind: ObstacleKind, matrix: PX.PixelMatrix | null, x: number, bottom: number, speedMult: number, w?: number): Obstacle => {
    const size = matrix ? PX.matrixSize(matrix) : { w: 0, h: 0 };
    return { kind, x, bottom, w: w ?? size.w * PIXEL, h: size.h * PIXEL, speedMult, passed: false, minGap: Infinity, flame: 0, vy: 0, falling: false, landed: false };
  };
  const placed: Obstacle[] = [];
  const x = W + 40;
  const r = Math.random();
  if (hazard !== 'none' && hazard !== 'meteors' && distance > 60 && r < 0.4) {
    if (hazard === 'geysers') placed.push(make('geyser', PX.VENT, x, 0, 1));
    else if (hazard === 'icicles') {
      // start low enough that it can still land ahead of the bot at high speed
      const tAvail = Math.max(0.15, (x - RUNNER_X) / speed - ICE_LEAD);
      placed.push(make('icicle', PX.ICICLE, x, Math.min(GROUND_Y - 70, 0.5 * ICE_GRAVITY * tAvail * tAvail), 1));
    }
    else {
      const maxW = Math.min(150, 70 + distance * 0.08, speed * 0.32);
      placed.push(make('pit', null, x, 0, 1, rand(66, Math.max(70, maxW))));
    }
  } else if (distance > 150 && r < 0.62 && Math.random() < 0.5) {
    // flyers: low = jump, mid = duck, high = keep running
    const bottom = pick([8, 48, 92]);
    // faster than the road, so start further back: they reach the bot with normal spacing
    const mult = hazard === 'meteors' ? 1.35 : 1.15;
    const fx = x + (mult - 1) * (x - RUNNER_X);
    placed.push(hazard === 'meteors' ? make('meteor', PX.METEOR, fx, bottom, mult) : make('drone', PX.DRONE_UP, fx, bottom, mult));
  } else if (distance > 80 && Math.random() < 0.4) {
    placed.push(make('crates', PX.CRATES, x, 0, 1));
  } else {
    const count = distance > 500 && Math.random() < 0.2 ? 3 : distance > 250 && Math.random() < 0.35 ? 2 : 1;
    const { w } = PX.matrixSize(PX.CONE);
    for (let i = 0; i < count; i++) placed.push(make('cone', PX.CONE, x + i * (w * PIXEL - 4), 0, 1));
  }
  obstacles.push(...placed);
  return placed;
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, width: TILE * 2 },
  ground: { position: 'absolute', left: 0, right: 0, top: GROUND_Y, bottom: 0, overflow: 'hidden' },
  pit: { position: 'absolute', top: GROUND_Y, bottom: 0, overflow: 'hidden' },
  pitCloud: { position: 'absolute', left: '10%', right: '10%', top: 40, height: 22, borderRadius: 11, opacity: 0.8 },
  pitEdge: { position: 'absolute', top: 0, width: 3, height: 26 },
  shadow: { position: 'absolute', top: GROUND_Y - 4, height: 7, borderRadius: 4, backgroundColor: 'rgba(20,48,79,0.35)' },
  sun: { position: 'absolute', right: 48, top: GROUND_Y * 0.3, width: SUN, height: SUN, borderRadius: SUN / 2, overflow: 'hidden' },
  sunGlow: { position: 'absolute', right: 30, top: GROUND_Y * 0.3 - 18, width: 114, height: 114, borderRadius: 57, opacity: 0.18 },
  planetRing: { position: 'absolute', left: -20, right: -20, top: 34, height: 10, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.35)', transform: [{ rotate: '-18deg' }] },
  power: {
    position: 'absolute',
    width: POWER_SIZE,
    height: POWER_SIZE,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: 'rgba(15,12,36,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  powerIcon: { fontSize: 15, fontWeight: 'bold' },
  bubble: { position: 'absolute', borderWidth: 2 },
  floatText: { position: 'absolute', fontSize: 13, fontWeight: 'bold', letterSpacing: 1, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  hud: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pill: { backgroundColor: 'rgba(15,12,36,0.5)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9, minWidth: 44, alignItems: 'center' },
  hudText: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
  score: { fontSize: 30, fontWeight: 'bold', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6 },
  hi: { fontSize: 11, letterSpacing: 2, color: 'rgba(255,255,255,0.8)', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 4 },
  chips: { position: 'absolute', top: 108, right: 16, alignItems: 'flex-end', gap: 6 },
  modeTag: { position: 'absolute', top: 100, left: 18, fontSize: 10, letterSpacing: 2, color: '#ffffff', opacity: 0.75, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 },
  chip: { backgroundColor: 'rgba(15,12,36,0.6)', borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, minWidth: 100 },
  chipText: { fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },
  chipBarTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 2, marginTop: 4, overflow: 'hidden' },
  chipBar: { height: 3, borderRadius: 2 },
  countWrap: { position: 'absolute', top: GROUND_Y * 0.26, left: 20, right: 20, alignItems: 'center' },
  countNum: { fontSize: 72, fontWeight: 'bold', color: '#ffffff', textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 10 },
  countWorld: { fontSize: 15, fontWeight: 'bold', letterSpacing: 4, color: '#ffffff', marginTop: 4, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 5 },
  countHint: { fontSize: 12, letterSpacing: 1, color: '#ffffff', marginTop: 6, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 5 },
  hintWrap: { position: 'absolute', top: GROUND_Y * 0.36, left: 0, right: 0, alignItems: 'center', gap: 8 },
  hint: { color: '#ffffff', fontSize: 13, fontWeight: 'bold', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 5 },
  duckBtn: {
    position: 'absolute',
    right: DUCK_RIGHT,
    bottom: DUCK_BOTTOM,
    width: DUCK_W,
    height: DUCK_H,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: UI.cyan,
    borderRadius: 22,
    backgroundColor: 'rgba(15,12,36,0.55)',
  },
  duckBtnOn: { backgroundColor: 'rgba(46,230,214,0.3)', transform: [{ scale: 0.96 }] },
  duckText: { color: UI.cyan, fontSize: 17, fontWeight: 'bold', letterSpacing: 1 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8,6,20,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.line,
    borderRadius: 28,
    paddingHorizontal: 26,
    paddingVertical: 24,
    alignItems: 'center',
    minWidth: 290,
    maxWidth: W - 32,
    ...SHADOW,
  },
  gameOver: { fontSize: 20, fontWeight: 'bold', letterSpacing: 4, color: UI.pink },
  bigScore: { fontSize: 46, fontWeight: 'bold', marginVertical: 4, color: UI.text },
  pausedScore: { fontSize: 18, color: UI.text, marginTop: 6, letterSpacing: 2 },
  newBest: { color: UI.gold, fontWeight: 'bold', fontSize: 14, letterSpacing: 2, marginBottom: 4 },
  offerText: { color: UI.text, fontSize: 13, marginBottom: 10 },
  offerTrack: { alignSelf: 'stretch', height: 5, borderRadius: 3, backgroundColor: UI.bgSoft, overflow: 'hidden', marginBottom: 8 },
  offerBar: { height: 5, borderRadius: 3, backgroundColor: UI.gold },
  breakdown: { alignSelf: 'stretch', backgroundColor: UI.bgSoft, borderRadius: 16, padding: 14, marginVertical: 12, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { color: UI.dim, fontSize: 12, letterSpacing: 1 },
  rowValue: { color: UI.text, fontSize: 14, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: UI.line, marginVertical: 2 },
  missionDone: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(61,220,132,0.12)', borderWidth: 1, borderColor: 'rgba(61,220,132,0.5)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6 },
  missionDoneText: { flex: 1, color: UI.green, fontSize: 11, fontWeight: 'bold' },
  missionDoneReward: { color: UI.gold, fontSize: 13, fontWeight: 'bold' },
  btn: {
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 8,
    minWidth: 210,
    alignItems: 'center',
  },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: UI.line },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 15, letterSpacing: 2 },
});

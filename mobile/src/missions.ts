// Missions: three are active at a time; finishing one awards points and draws the next.
// The pool cycles forever with rising targets, so there is always something to chase.
import { MODES } from './constants';
import { MissionProgress, ModeId, Profile, RunStats } from './types';

type Stat = 'score' | 'cells' | 'nearMisses' | 'powerups' | 'jumps' | 'hazardsCleared' | 'runs';

interface Template {
  key: string;
  /** 'run': must be done within one run. 'total': adds up across runs. */
  scope: 'run' | 'total';
  stat: Stat;
  base: number;
  reward: number;
  mode?: ModeId;
  text: (n: number) => string;
}

const TEMPLATES: Template[] = [
  { key: 'score-run', scope: 'run', stat: 'score', base: 250, reward: 100, text: (n) => `Score ${n} in one run` },
  { key: 'cells-total', scope: 'total', stat: 'cells', base: 60, reward: 120, text: (n) => `Collect ${n} energy cells` },
  { key: 'near-run', scope: 'run', stat: 'nearMisses', base: 3, reward: 120, text: (n) => `Pull off ${n} close calls in one run` },
  { key: 'runs-total', scope: 'total', stat: 'runs', base: 5, reward: 80, text: (n) => `Play ${n} runs` },
  { key: 'power-total', scope: 'total', stat: 'powerups', base: 4, reward: 120, text: (n) => `Grab ${n} power-ups` },
  { key: 'cells-run', scope: 'run', stat: 'cells', base: 25, reward: 150, text: (n) => `Collect ${n} cells in one run` },
  { key: 'jumps-total', scope: 'total', stat: 'jumps', base: 80, reward: 80, text: (n) => `Jump ${n} times` },
  { key: 'overdrive', scope: 'run', stat: 'score', base: 300, reward: 200, mode: 'frenzy', text: (n) => `Score ${n} in OVERDRIVE` },
  { key: 'near-total', scope: 'total', stat: 'nearMisses', base: 15, reward: 150, text: (n) => `Get ${n} close calls in total` },
  { key: 'orbit', scope: 'run', stat: 'score', base: 250, reward: 200, mode: 'moon', text: (n) => `Score ${n} in ORBIT` },
  { key: 'forge', scope: 'total', stat: 'hazardsCleared', base: 10, reward: 250, mode: 'lava', text: (n) => `Clear ${n} fire vents in LAVA FORGE` },
  { key: 'frost', scope: 'total', stat: 'hazardsCleared', base: 10, reward: 250, mode: 'frost', text: (n) => `Dodge ${n} icicles on FROST PEAK` },
  { key: 'sky', scope: 'total', stat: 'hazardsCleared', base: 10, reward: 300, mode: 'sky', text: (n) => `Leap ${n} gaps on SKY BRIDGE` },
  { key: 'score-big', scope: 'run', stat: 'score', base: 600, reward: 250, text: (n) => `Score ${n} in one run` },
];

export interface Mission {
  id: string; // `${templateKey}:${tier}`
  text: string;
  target: number;
  reward: number;
  scope: 'run' | 'total';
  stat: Stat;
  mode?: ModeId;
}

export function missionById(id: string): Mission | null {
  const [key, tierStr] = id.split(':');
  const t = TEMPLATES.find((x) => x.key === key);
  if (!t) return null;
  const tier = Number(tierStr) || 0;
  const target = Math.round(t.base * (1 + tier * 0.6));
  return { id, text: t.text(target), target, reward: Math.round(t.reward * (1 + tier * 0.5)), scope: t.scope, stat: t.stat, mode: t.mode };
}

const modeName = (id: ModeId) => MODES.find((m) => m.id === id)?.name ?? id;

/** Missions for locked worlds are skipped, so every active mission is doable now. */
function nextMission(missionsDone: number, unlocked: ModeId[], taken: string[]): MissionProgress {
  for (let k = 0; k < TEMPLATES.length * 2; k++) {
    const n = missionsDone + k;
    const t = TEMPLATES[n % TEMPLATES.length];
    const tier = Math.floor(n / TEMPLATES.length);
    const id = `${t.key}:${tier}`;
    if (t.mode && !unlocked.includes(t.mode)) continue;
    if (taken.some((x) => x.startsWith(`${t.key}:`))) continue;
    return { id, progress: 0 };
  }
  return { id: `runs-total:${missionsDone}`, progress: 0 };
}

export function ensureMissions(p: Profile): Profile {
  const missions = p.missions.filter((m) => missionById(m.id));
  let done = p.missionsDone;
  while (missions.length < 3) {
    missions.push(nextMission(done, p.unlockedModes, missions.map((m) => m.id)));
    done += 1;
  }
  return missions.length === p.missions.length && done === p.missionsDone ? p : { ...p, missions, missionsDone: done };
}

export interface CompletedMission {
  text: string;
  reward: number;
}

/** Applies one run to the active missions. Returns the new profile and what got completed. */
export function applyRun(p: Profile, run: RunStats): { profile: Profile; completed: CompletedMission[] } {
  const completed: CompletedMission[] = [];
  let points = p.points;
  let done = p.missionsDone;
  const kept: MissionProgress[] = [];
  for (const mp of p.missions) {
    const m = missionById(mp.id);
    if (!m) continue;
    if (m.mode && m.mode !== run.mode) {
      kept.push(mp);
      continue;
    }
    const value = m.stat === 'runs' ? 1 : run[m.stat];
    const progress = m.scope === 'run' ? Math.max(mp.progress, value) : mp.progress + value;
    if (progress >= m.target) {
      completed.push({ text: m.text, reward: m.reward });
      points += m.reward;
    } else kept.push({ id: mp.id, progress });
  }
  let next: Profile = { ...p, points, missions: kept, missionsDone: done };
  while (next.missions.length < 3) {
    next = { ...next, missions: [...next.missions, nextMission(done, next.unlockedModes, next.missions.map((m) => m.id))] };
    done += 1;
    next.missionsDone = done;
  }
  return { profile: next, completed };
}

export function describeMission(mp: MissionProgress) {
  const m = missionById(mp.id);
  if (!m) return null;
  return { ...m, progress: Math.min(mp.progress, m.target), world: m.mode ? modeName(m.mode) : null };
}

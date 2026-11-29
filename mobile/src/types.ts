export type RunnerId = 'volt' | 'zip' | 'brick' | 'nova';
export type SkinId = 'classic' | 'neon' | 'lava' | 'ice' | 'gold';
export type ModeId = 'classic' | 'frenzy' | 'moon' | 'lava' | 'frost' | 'sky';

export interface RunnerDef {
  id: RunnerId;
  name: string;
  cost: number;
  tagline: string;
  ability: 'none' | 'doubleJump' | 'shield' | 'magnet';
}

export interface SkinDef {
  id: SkinId;
  name: string;
  cost: number;
  body: string;
  accent: string;
}

/** The world-specific danger that joins the usual cones, crates and drones. */
export type Hazard = 'none' | 'meteors' | 'geysers' | 'icicles' | 'pits';
export type Scenery = 'city' | 'hills' | 'peaks' | 'clouds';
export type Weather = 'none' | 'streaks' | 'embers' | 'snow';

export interface ModeDef {
  id: ModeId;
  name: string;
  cost: number;
  tagline: string;
  hazardHint: string;
  speedStart: number;
  speedMax: number;
  speedPerScore: number;
  gravityMult: number;
  pointsMult: number;
  spawnGapMult: number;
  hazard: Hazard;
  scenery: Scenery;
  weather: Weather;
  dayNight: boolean;
  sunStripes: boolean;
  planetRing: boolean;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
  lowEffects: boolean;
}

export interface MissionProgress {
  id: string;
  progress: number;
}

export interface Profile {
  points: number;
  totalRuns: number;
  totalScore: number;
  totalCoins: number;
  totalNearMisses: number;
  bestScores: Record<ModeId, number>;
  unlockedRunners: RunnerId[];
  unlockedSkins: SkinId[];
  unlockedModes: ModeId[];
  selectedRunner: RunnerId;
  selectedSkin: SkinId;
  selectedMode: ModeId;
  settings: Settings;
  missions: MissionProgress[];
  missionsDone: number;
  lastDaily: string; // YYYY-MM-DD of the last claimed daily reward
  dailyStreak: number;
}

/** What happened during one run; drives missions and stats. */
export interface RunStats {
  mode: ModeId;
  score: number;
  cells: number;
  nearMisses: number;
  powerups: number;
  jumps: number;
  hazardsCleared: number;
  revived: boolean;
}

export type Screen = 'splash' | 'menu' | 'game' | 'shop' | 'modes' | 'missions' | 'settings';

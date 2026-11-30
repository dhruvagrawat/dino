// The six worlds, with the same colours and hazards as the game.
export type Scenery = "city" | "hills" | "peaks" | "clouds";
export type Hazard = "cone" | "crates" | "meteor" | "geyser" | "icicle" | "gap";

export interface World {
  id: string;
  name: string;
  jp: string;
  tagline: string;
  hazard: string;
  mult: string;
  cost: string;
  skyTop: string;
  skyBottom: string;
  far: string;
  near: string;
  ground: string;
  line: string;
  ink: string;
  accent: string;
  sun: string;
  scenery: Scenery;
  hazardKind: Hazard;
  skin: { X: string; A: string };
  weather?: "snow" | "embers" | "streaks" | "stars";
}

export const WORLDS: World[] = [
  {
    id: "city", name: "Neon City", jp: "ネオンシティ", tagline: "Race the rooftops as sunset melts into a neon night.",
    hazard: "Cones, crate stacks & patrol drones", mult: "×1", cost: "Free",
    skyTop: "#07061a", skyBottom: "#3b1a63", far: "#1f1845", near: "#2e2366", ground: "#120e2a", line: "#2ee6d6",
    ink: "#ecebff", accent: "#2ee6d6", sun: "#f1eaff", scenery: "city", hazardKind: "cone", skin: { X: "#eeeaff", A: "#2ee6d6" }, weather: "stars",
  },
  {
    id: "overdrive", name: "Overdrive", jp: "オーバードライブ", tagline: "A sunset highway at blazing speed. Tighter gaps, bigger rewards.",
    hazard: "Everything — just faster", mult: "×2", cost: "★ 1000",
    skyTop: "#ff3d6e", skyBottom: "#ffc24f", far: "#d23a70", near: "#8a1f55", ground: "#2b0f2e", line: "#ffe14f",
    ink: "#ffffff", accent: "#ffe14f", sun: "#fff1b8", scenery: "city", hazardKind: "crates", skin: { X: "#6fd3ff", A: "#ffffff" }, weather: "streaks",
  },
  {
    id: "orbit", name: "Orbit", jp: "オービット", tagline: "Low gravity in deep space. Floaty jumps, flying rocks.",
    hazard: "Meteors fly in at three heights", mult: "×1.5", cost: "★ 2000",
    skyTop: "#03040d", skyBottom: "#1c2152", far: "#171b44", near: "#252b63", ground: "#1a1d45", line: "#9ab4ff",
    ink: "#dfe6ff", accent: "#9ab4ff", sun: "#ff9f6e", scenery: "hills", hazardKind: "meteor", skin: { X: "#ffc933", A: "#ff5fd2" }, weather: "stars",
  },
  {
    id: "lava", name: "Lava Forge", jp: "ラヴァフォージ", tagline: "A molten factory floor where the vents wake up as you pass.",
    hazard: "Fire vents erupt — jump the flames", mult: "×2", cost: "★ 2500",
    skyTop: "#140404", skyBottom: "#6e1a0c", far: "#2e0b0b", near: "#4a130e", ground: "#1c0b08", line: "#ff6a1f",
    ink: "#fff1e6", accent: "#ffb43c", sun: "#ff7b2e", scenery: "city", hazardKind: "geyser", skin: { X: "#ffc933", A: "#ff5fd2" }, weather: "embers",
  },
  {
    id: "frost", name: "Frost Peak", jp: "フロストピーク", tagline: "An icy summit. Watch the shadows — the sky is falling.",
    hazard: "Icicles drop, then become spikes", mult: "×2", cost: "★ 3500",
    skyTop: "#6eaef5", skyBottom: "#e3f1ff", far: "#c2d9f2", near: "#93b9e4", ground: "#dcebfb", line: "#4f9cf2",
    ink: "#0d2a57", accent: "#2f7de1", sun: "#ffffff", scenery: "peaks", hazardKind: "icicle", skin: { X: "#ff8a3d", A: "#ffe14f" }, weather: "snow",
  },
  {
    id: "sky", name: "Sky Bridge", jp: "スカイブリッジ", tagline: "A broken highway above the clouds. Mind the gaps.",
    hazard: "Gaps in the road — don't look down", mult: "×2.5", cost: "★ 5000",
    skyTop: "#3f95f5", skyBottom: "#ffe0f1", far: "#ffffff", near: "#ffd1ea", ground: "#3b3f6b", line: "#ffd84f",
    ink: "#1b1640", accent: "#ff4fd8", sun: "#fff6c2", scenery: "clouds", hazardKind: "gap", skin: { X: "#a3ff4f", A: "#ff4fd8" },
  },
];

export function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

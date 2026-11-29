// Static world layers for the game. Each is memoized and scrolled by a transform on its parent,
// so React only re-renders them when colours change, not every frame.
import React from 'react';
import { Dimensions, View } from 'react-native';
import { Scenery } from '../types';

const { width: W, height: H } = Dimensions.get('window');
export const GROUND_Y = H * 0.7; // y of the ground line
export const TILE = Math.ceil(W * 1.25); // width of one repeating skyline tile
export const GRID_STEP = 48;

export interface Building {
  x: number;
  w: number;
  h: number;
  lift: number; // clouds float above the horizon
  windows: { x: number; y: number }[];
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function makeBuildings(minH: number, maxH: number, windows: boolean): Building[] {
  const out: Building[] = [];
  let x = 0;
  while (x < TILE) {
    const w = Math.min(rand(34, 78), TILE - x);
    const h = rand(minH, maxH);
    const wins: { x: number; y: number }[] = [];
    if (windows) {
      for (let wy = 12; wy < h - 10; wy += 16) {
        for (let wx = 7; wx < w - 10; wx += 13) {
          if (Math.random() < 0.35) wins.push({ x: wx, y: wy });
        }
      }
    }
    out.push({ x, w, h, lift: rand(0, 1), windows: wins });
    x += w + rand(2, 10);
  }
  return out;
}

export function makeStars() {
  return Array.from({ length: 34 }, () => ({
    x: Math.random() * W,
    y: Math.random() * GROUND_Y * 0.75,
    size: 1 + Math.random() * 2.5,
  }));
}

function hex(n: number) {
  return Math.round(n).toString(16).padStart(2, '0');
}

export function lerpColor(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => ((pa >> shift) & 255) + (((pb >> shift) & 255) - ((pa >> shift) & 255)) * t;
  return `#${hex(ch(16))}${hex(ch(8))}${hex(ch(0))}`;
}

export const SkyBands = React.memo(function SkyBands({ top, bottom }: { top: string; bottom: string }) {
  const bands = 18;
  const bh = GROUND_Y / bands;
  return (
    <>
      {Array.from({ length: bands }, (_, i) => (
        <View
          key={i}
          style={{ position: 'absolute', left: 0, right: 0, top: i * bh, height: bh + 1, backgroundColor: lerpColor(top, bottom, i / (bands - 1)) }}
        />
      ))}
    </>
  );
});

export const Stars = React.memo(function Stars({ stars }: { stars: { x: number; y: number; size: number }[] }) {
  return (
    <>
      {stars.map((st, i) => (
        <View
          key={i}
          style={{ position: 'absolute', left: st.x, top: st.y, width: st.size, height: st.size, borderRadius: 2, backgroundColor: '#ffffff' }}
        />
      ))}
    </>
  );
});

function Piece({ b, left, color, windowColor, windowAlpha, scenery, layerH }: { b: Building; left: number; color: string; windowColor: string; windowAlpha: number; scenery: Scenery; layerH: number }) {
  if (scenery === 'peaks') {
    const size = b.h * 1.15;
    return (
      <View style={{ position: 'absolute', left: left - size * 0.2, bottom: -size / 2, width: size, height: size, backgroundColor: color, transform: [{ rotate: '45deg' }] }}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: size * 0.28, height: size * 0.28, backgroundColor: '#ffffff', opacity: 0.9 }} />
      </View>
    );
  }
  if (scenery === 'clouds') {
    const w = b.w * 1.7;
    const h = Math.max(22, b.h * 0.32);
    return (
      <View style={{ position: 'absolute', left, bottom: b.lift * (layerH - h), width: w, height: h, borderRadius: h, backgroundColor: color, opacity: 0.9 }}>
        <View style={{ position: 'absolute', left: w * 0.2, top: -h * 0.45, width: w * 0.45, height: h, borderRadius: h, backgroundColor: color }} />
      </View>
    );
  }
  const hills = scenery === 'hills';
  return (
    <View
      style={{
        position: 'absolute',
        left,
        bottom: 0,
        width: hills ? b.w * 2.2 : b.w,
        height: hills ? b.h * 0.55 : b.h,
        backgroundColor: color,
        borderTopLeftRadius: hills ? b.w * 1.1 : 3,
        borderTopRightRadius: hills ? b.w * 1.1 : 3,
      }}
    >
      {!hills &&
        windowAlpha > 0.02 &&
        b.windows.map((wn, j) => (
          <View key={j} style={{ position: 'absolute', left: wn.x, top: wn.y, width: 5, height: 7, backgroundColor: windowColor, opacity: windowAlpha }} />
        ))}
    </View>
  );
}

export const SkylineTiles = React.memo(function SkylineTiles(props: {
  buildings: Building[];
  color: string;
  windowColor: string;
  windowAlpha: number;
  scenery: Scenery;
  layerH: number;
}) {
  return (
    <>
      {[0, TILE].map((ox) => props.buildings.map((b, i) => <Piece key={`${ox}-${i}`} b={b} left={ox + b.x} {...props} />))}
    </>
  );
});

export const GroundGrid = React.memo(function GroundGrid({ grid, line }: { grid: string; line: string }) {
  const cols = Math.ceil(W / GRID_STEP) + 2;
  const depth = H - GROUND_Y;
  const rows = [8, 20, 38, 62, 94, 136, 190].filter((r) => r < depth);
  return (
    <>
      {Array.from({ length: cols }, (_, i) => (
        <View key={`v${i}`} style={{ position: 'absolute', left: i * GRID_STEP, top: 0, width: 2, height: depth, backgroundColor: grid }} />
      ))}
      {rows.map((r) => (
        <View key={`h${r}`} style={{ position: 'absolute', left: 0, width: W + GRID_STEP * 2, top: r, height: 2, backgroundColor: grid }} />
      ))}
      <View style={{ position: 'absolute', left: 0, width: W + GRID_STEP * 2, top: 0, height: 3, backgroundColor: line }} />
    </>
  );
});

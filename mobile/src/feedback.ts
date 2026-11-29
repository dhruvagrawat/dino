// Sound effects, music and haptics behind one switchboard, so settings apply everywhere.
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

const SOURCES = {
  jump: require('../assets/sfx/jump.wav'),
  double: require('../assets/sfx/double.wav'),
  cell: require('../assets/sfx/cell.wav'),
  power: require('../assets/sfx/power.wav'),
  near: require('../assets/sfx/near.wav'),
  shield: require('../assets/sfx/shield.wav'),
  crash: require('../assets/sfx/crash.wav'),
  beep: require('../assets/sfx/beep.wav'),
  go: require('../assets/sfx/go.wav'),
  click: require('../assets/sfx/click.wav'),
  revive: require('../assets/sfx/revive.wav'),
  reward: require('../assets/sfx/reward.wav'),
  erupt: require('../assets/sfx/erupt.wav'),
};

export type Sfx = keyof typeof SOURCES;

// sounds that can overlap get a small round-robin pool
const POOL_SIZE: Partial<Record<Sfx, number>> = { cell: 3, jump: 2 };

const settings = { sound: true, music: true, haptics: true };
let pools: Partial<Record<Sfx, { players: AudioPlayer[]; next: number }>> = {};
let music: AudioPlayer | null = null;
let musicWanted = false;
let ready = false;

function init() {
  if (ready) return;
  ready = true;
  try {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  } catch {
    // audio unavailable (e.g. some web previews); the game still runs silently
  }
}

function pool(name: Sfx) {
  let p = pools[name];
  if (!p) {
    p = { players: [], next: 0 };
    try {
      for (let i = 0; i < (POOL_SIZE[name] ?? 1); i++) {
        const player = createAudioPlayer(SOURCES[name]);
        player.volume = 0.8;
        p.players.push(player);
      }
    } catch {
      p.players = [];
    }
    pools[name] = p;
  }
  return p;
}

/** Create the players up front so the first jump isn't delayed by loading. */
export function preloadSounds() {
  init();
  (Object.keys(SOURCES) as Sfx[]).forEach(pool);
}

export function play(name: Sfx) {
  if (!settings.sound) return;
  init();
  const p = pool(name);
  const player = p.players[p.next];
  if (!player) return;
  p.next = (p.next + 1) % p.players.length;
  try {
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // ignore: a dropped sound effect should never break the game
  }
}

export function setMusicPlaying(on: boolean) {
  musicWanted = on;
  if (!settings.music || !settings.sound) on = false;
  try {
    if (on) {
      init();
      if (!music) {
        music = createAudioPlayer(require('../assets/sfx/music.wav'));
        music.loop = true;
        music.volume = 0.45;
      }
      music.play();
    } else music?.pause();
  } catch {
    // ignore
  }
}

export function applySettings(next: { sound: boolean; music: boolean; haptics: boolean }) {
  Object.assign(settings, next);
  setMusicPlaying(musicWanted);
}

export const haptic = {
  tap: () => settings.haptics && Haptics.selectionAsync().catch(() => {}),
  light: () => settings.haptics && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  heavy: () => settings.haptics && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}),
  success: () => settings.haptics && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  error: () => settings.haptics && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};

export function releaseAudio() {
  Object.values(pools).forEach((p) => p?.players.forEach((pl) => pl.remove()));
  pools = {};
  music?.remove();
  music = null;
}

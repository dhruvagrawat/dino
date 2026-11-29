import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { DAILY_REWARDS, MODES, RUNNERS, SKINS, UI } from './src/constants';
import { applySettings, haptic, play, preloadSounds, releaseAudio } from './src/feedback';
import { applyRun, ensureMissions } from './src/missions';
import { GameScreen } from './src/screens/GameScreen';
import { MenuScreen } from './src/screens/MenuScreen';
import { MissionsScreen } from './src/screens/MissionsScreen';
import { ModesScreen } from './src/screens/ModesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ShopScreen } from './src/screens/ShopScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { DEFAULT_PROFILE, loadProfile, saveProfile } from './src/storage';
import { ModeId, Profile, RunStats, RunnerId, Screen, Settings, SkinId } from './src/types';

// local calendar dates, so the daily reward resets at the player's midnight
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return ymd(d);
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const profileRef = useRef(profile);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    preloadSounds();
    loadProfile().then((p) => {
      const ready = ensureMissions(p);
      profileRef.current = ready;
      setProfile(ready);
      applySettings(ready.settings);
      setLoaded(true);
    });
    return releaseAudio;
  }, []);

  // all profile writes go through here so the ref (read synchronously by the game) stays current
  const commit = useCallback((next: Profile) => {
    profileRef.current = next;
    setProfile(next);
    saveProfile(next);
  }, []);
  const update = useCallback((mutator: (p: Profile) => Profile) => commit(mutator(profileRef.current)), [commit]);

  // Android back: sub-screens go back to the menu (the game screen handles its own)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'shop' || screen === 'modes' || screen === 'missions' || screen === 'settings') {
        setScreen('menu');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  const navigate = useCallback((s: Screen) => {
    play('click');
    setScreen(s);
  }, []);

  const handleRunEnd = useCallback(
    (run: RunStats, earned: number) => {
      const p = profileRef.current;
      const withRun: Profile = {
        ...p,
        points: p.points + earned,
        totalRuns: p.totalRuns + 1,
        totalScore: p.totalScore + run.score,
        totalCoins: p.totalCoins + run.cells,
        totalNearMisses: p.totalNearMisses + run.nearMisses,
        bestScores: { ...p.bestScores, [run.mode]: Math.max(p.bestScores[run.mode], run.score) },
      };
      const { profile: next, completed } = applyRun(withRun, run);
      commit(next);
      return completed;
    },
    [commit]
  );

  const spend = useCallback(
    (cost: number) => {
      const p = profileRef.current;
      if (p.points < cost) return false;
      commit({ ...p, points: p.points - cost });
      return true;
    },
    [commit]
  );

  const buy = useCallback(
    (cost: number, apply: (p: Profile) => Profile) => {
      const p = profileRef.current;
      if (p.points < cost) return;
      play('reward');
      haptic.success();
      commit(ensureMissions(apply({ ...p, points: p.points - cost })));
    },
    [commit]
  );

  // each buy re-checks ownership against the live profile, so a fast double tap can't charge twice
  const buyRunner = (id: RunnerId) => {
    if (profileRef.current.unlockedRunners.includes(id)) return;
    const def = RUNNERS.find((d) => d.id === id)!;
    buy(def.cost, (p) => ({ ...p, unlockedRunners: [...p.unlockedRunners, id], selectedRunner: id }));
  };
  const buySkin = (id: SkinId) => {
    if (profileRef.current.unlockedSkins.includes(id)) return;
    const def = SKINS.find((s) => s.id === id)!;
    buy(def.cost, (p) => ({ ...p, unlockedSkins: [...p.unlockedSkins, id], selectedSkin: id }));
  };
  const buyMode = (id: ModeId) => {
    if (profileRef.current.unlockedModes.includes(id)) return;
    const def = MODES.find((m) => m.id === id)!;
    buy(def.cost, (p) => ({ ...p, unlockedModes: [...p.unlockedModes, id], selectedMode: id }));
  };

  const select = (patch: Partial<Profile>) => {
    play('click');
    haptic.tap();
    update((p) => ({ ...p, ...patch }));
  };

  const dailyAvailable = loaded && profile.lastDaily !== today();
  const streakDay = profile.lastDaily === yesterday() ? profile.dailyStreak + 1 : 1;
  const dailyReward = DAILY_REWARDS[Math.min(streakDay, DAILY_REWARDS.length) - 1];
  const claimDaily = () => {
    if (profileRef.current.lastDaily === today()) return; // already claimed (also stops double taps)
    play('reward');
    haptic.success();
    update((p) => ({ ...p, points: p.points + dailyReward, lastDaily: today(), dailyStreak: streakDay }));
  };

  const changeSettings = (patch: Partial<Settings>) => {
    const settings = { ...profileRef.current.settings, ...patch };
    applySettings(settings);
    haptic.tap();
    update((p) => ({ ...p, settings }));
    play('click');
  };

  const resetProgress = () => {
    const fresh = ensureMissions({ ...DEFAULT_PROFILE, settings: profileRef.current.settings });
    commit(fresh);
  };

  if (screen === 'splash' || !loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: UI.bg }}>
        <StatusBar style="light" />
        <SplashScreen onDone={() => setScreen('menu')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: UI.bg }}>
      <StatusBar style="light" hidden={screen === 'game'} />
      {screen === 'menu' && (
        <MenuScreen
          profile={profile}
          onNavigate={navigate}
          daily={dailyAvailable ? { day: streakDay, reward: dailyReward } : null}
          onClaimDaily={claimDaily}
        />
      )}
      {screen === 'game' && (
        <GameScreen
          key={`${profile.selectedRunner}-${profile.selectedSkin}-${profile.selectedMode}`}
          profile={profile}
          onRunEnd={handleRunEnd}
          onSpend={spend}
          onExit={() => setScreen('menu')}
        />
      )}
      {screen === 'shop' && (
        <ShopScreen
          profile={profile}
          onBack={() => navigate('menu')}
          onBuyRunner={buyRunner}
          onSelectRunner={(id) => select({ selectedRunner: id })}
          onBuySkin={buySkin}
          onSelectSkin={(id) => select({ selectedSkin: id })}
        />
      )}
      {screen === 'modes' && (
        <ModesScreen profile={profile} onBack={() => navigate('menu')} onBuyMode={buyMode} onSelectMode={(id) => select({ selectedMode: id })} />
      )}
      {screen === 'missions' && <MissionsScreen profile={profile} onBack={() => navigate('menu')} />}
      {screen === 'settings' && (
        <SettingsScreen profile={profile} onBack={() => navigate('menu')} onChange={changeSettings} onResetProgress={resetProgress} />
      )}
    </View>
  );
}

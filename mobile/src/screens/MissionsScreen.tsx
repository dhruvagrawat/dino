import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PointsBadge } from '../components/PointsBadge';
import { DAILY_REWARDS, FONT, SHADOW_SM, UI } from '../constants';
import { describeMission } from '../missions';
import { Profile } from '../types';

interface Props {
  profile: Profile;
  onBack: () => void;
}

export function MissionsScreen({ profile, onBack }: Props) {
  const missions = profile.missions.map(describeMission).filter((m) => m !== null);
  const completed = Math.max(0, profile.missionsDone - 3);
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={14}>
          <Text style={[styles.back, FONT]}>‹ BACK</Text>
        </Pressable>
        <Text style={[styles.title, FONT]}>MISSIONS</Text>
        <PointsBadge points={profile.points} />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={[FONT, styles.intro]}>Finish a mission to earn its reward. A new one takes its place right away.</Text>
        {missions.map((m) => {
          const pct = m.progress / m.target;
          return (
            <View key={m.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={[FONT, styles.text]}>{m.text}</Text>
                <View style={styles.reward}>
                  <Text style={[FONT, styles.rewardText]}>★ {m.reward}</Text>
                </View>
              </View>
              <View style={styles.meta}>
                <Text style={[FONT, styles.metaText]}>{m.scope === 'run' ? 'IN ONE RUN' : 'ACROSS RUNS'}{m.world ? ` · ${m.world}` : ''}</Text>
                <Text style={[FONT, styles.metaText]}>
                  {m.progress}/{m.target}
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${Math.max(3, pct * 100)}%` }]} />
              </View>
            </View>
          );
        })}

        <View style={[styles.card, styles.statsCard]}>
          <Text style={[FONT, styles.section]}>YOUR RECORD</Text>
          <StatRow label="Missions completed" value={completed} />
          <StatRow label="Runs played" value={profile.totalRuns} />
          <StatRow label="Energy cells collected" value={profile.totalCoins} />
          <StatRow label="Close calls" value={profile.totalNearMisses} />
          <StatRow label="Daily streak" value={`${profile.dailyStreak} day${profile.dailyStreak === 1 ? '' : 's'}`} />
          <Text style={[FONT, styles.dailyNote]}>Daily bonus grows each day you come back: ★ {DAILY_REWARDS.join(' → ')}</Text>
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

function StatRow({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.statRow}>
      <Text style={[FONT, styles.statLabel]}>{label}</Text>
      <Text style={[FONT, styles.statValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.bg, paddingTop: 60, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  back: { fontSize: 15, letterSpacing: 1, color: UI.dim, fontWeight: 'bold' },
  title: { fontSize: 22, fontWeight: 'bold', letterSpacing: 3, color: UI.text },
  intro: { color: UI.dim, fontSize: 12, lineHeight: 17, marginBottom: 4 },
  list: { gap: 12 },
  card: { backgroundColor: UI.card, borderWidth: 1, borderColor: UI.line, borderRadius: 20, padding: 16, ...SHADOW_SM },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  text: { flex: 1, color: UI.text, fontSize: 15, fontWeight: 'bold', lineHeight: 20 },
  reward: { backgroundColor: 'rgba(255,201,51,0.14)', borderWidth: 1, borderColor: 'rgba(255,201,51,0.5)', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  rewardText: { color: UI.gold, fontSize: 12, fontWeight: 'bold' },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 6 },
  metaText: { color: UI.dim, fontSize: 10, letterSpacing: 1 },
  track: { height: 8, borderRadius: 4, backgroundColor: UI.bgSoft, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, backgroundColor: UI.cyan },
  statsCard: { marginTop: 6, gap: 8 },
  section: { color: UI.text, fontSize: 13, fontWeight: 'bold', letterSpacing: 2, marginBottom: 2 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statLabel: { color: UI.dim, fontSize: 12 },
  statValue: { color: UI.text, fontSize: 12, fontWeight: 'bold' },
  dailyNote: { color: UI.dim, fontSize: 10, lineHeight: 15, marginTop: 4 },
});

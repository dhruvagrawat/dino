import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { APP_VERSION, FONT, REVIVE_COST, SITE_URL, UI } from '../constants';
import { Profile, Settings } from '../types';

interface Props {
  profile: Profile;
  onBack: () => void;
  onChange: (patch: Partial<Settings>) => void;
  onResetProgress: () => void;
}

export function SettingsScreen({ profile, onBack, onChange, onResetProgress }: Props) {
  const st = profile.settings;
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={14}>
          <Text style={[styles.back, FONT]}>‹ BACK</Text>
        </Pressable>
        <Text style={[styles.title, FONT]}>SETTINGS</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Toggle label="Sound effects" value={st.sound} onChange={(v) => onChange({ sound: v })} />
          <Toggle label="Music" value={st.music} onChange={(v) => onChange({ music: v })} disabled={!st.sound} />
          <Toggle label="Vibration" value={st.haptics} onChange={(v) => onChange({ haptics: v })} />
          <Toggle label="Battery saver (fewer effects)" value={st.lowEffects} onChange={(v) => onChange({ lowEffects: v })} last />
        </View>

        <View style={styles.card}>
          <Text style={[FONT, styles.section]}>HOW TO PLAY</Text>
          <Text style={[FONT, styles.help]}>• Tap anywhere to hop. Hold to jump higher.</Text>
          <Text style={[FONT, styles.help]}>• Swipe down, or hold ▼ DUCK, to slide under drones. In the air it slams you down.</Text>
          <Text style={[FONT, styles.help]}>• You can hold DUCK with one thumb and jump with the other.</Text>
          <Text style={[FONT, styles.help]}>• Grab energy cells and power-ups. Skim past obstacles for close-call bonuses.</Text>
          <Text style={[FONT, styles.help]}>• Crashed? Spend ★ {REVIVE_COST} once per run to reboot and keep going.</Text>
        </View>

        <View style={styles.card}>
          <Pressable style={styles.linkRow} onPress={() => Linking.openURL(`${SITE_URL}/privacy`)}>
            <Text style={[FONT, styles.link]}>Privacy Policy</Text>
            <Text style={[FONT, styles.chev]}>›</Text>
          </Pressable>
          <Pressable style={[styles.linkRow, styles.lastRow]} onPress={() => Linking.openURL(`${SITE_URL}/terms`)}>
            <Text style={[FONT, styles.link]}>Terms & Conditions</Text>
            <Text style={[FONT, styles.chev]}>›</Text>
          </Pressable>
        </View>

        <Pressable
          style={[styles.reset, confirmReset && styles.resetConfirm]}
          onPress={() => {
            if (!confirmReset) return setConfirmReset(true);
            onResetProgress();
            setConfirmReset(false);
          }}
        >
          <Text style={[FONT, styles.resetText]}>{confirmReset ? 'TAP AGAIN TO ERASE ALL PROGRESS' : 'Reset progress'}</Text>
        </Pressable>

        <Text style={[FONT, styles.version]}>Voltbot v{APP_VERSION} · made with ♥ by quadcydle</Text>
        <Text style={[FONT, styles.version]}>Fully offline · no ads · no data collected</Text>
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

function Toggle({ label, value, onChange, disabled, last }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <View style={[styles.toggleRow, last && styles.lastRow, disabled && { opacity: 0.4 }]}>
      <Text style={[FONT, styles.toggleLabel]}>{label}</Text>
      <Switch value={value && !disabled} disabled={disabled} onValueChange={onChange} trackColor={{ false: UI.line, true: UI.primary }} thumbColor="#ffffff" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.bg, paddingTop: 60, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  back: { fontSize: 15, letterSpacing: 1, color: UI.dim, fontWeight: 'bold', minWidth: 80 },
  title: { fontSize: 22, fontWeight: 'bold', letterSpacing: 3, color: UI.text },
  list: { gap: 14 },
  card: { backgroundColor: UI.card, borderWidth: 1, borderColor: UI.line, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: UI.line },
  lastRow: { borderBottomWidth: 0 },
  toggleLabel: { color: UI.text, fontSize: 14, flex: 1, marginRight: 10 },
  section: { color: UI.text, fontSize: 13, fontWeight: 'bold', letterSpacing: 2, marginTop: 10, marginBottom: 6 },
  help: { color: UI.dim, fontSize: 12, lineHeight: 18, marginBottom: 6 },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: UI.line },
  link: { color: UI.text, fontSize: 14 },
  chev: { color: UI.dim, fontSize: 18 },
  reset: { borderWidth: 1, borderColor: 'rgba(255,79,123,0.5)', borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  resetConfirm: { backgroundColor: 'rgba(255,79,123,0.2)' },
  resetText: { color: '#ff4f7b', fontSize: 13, fontWeight: 'bold', letterSpacing: 1 },
  version: { color: UI.dim, fontSize: 10, textAlign: 'center', letterSpacing: 1, opacity: 0.8 },
});

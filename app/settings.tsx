import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedScreen } from "../components/AnimatedScreen";
import { loadPrayerPreferences, type PrayerPreferences } from "../lib/prayer-preferences";

const C = {
  page: "#0A1F1A",
  white: "#102A23",
  ink: "#F2EBDD",
  muted: "#A7B8AD",
  faint: "#71877B",
  green: "#174B37",
  green2: "#D9B77A",
  pale: "#18382D",
  line: "rgba(224,205,166,0.16)",
};

function methodLabel(method: PrayerPreferences["method"]) {
  switch (method) {
    case "mwl": return "Muslim World League";
    case "egyptian": return "Egyptian General Authority";
    case "ummAlQura": return "Umm al-Qura";
    case "karachi": return "University of Islamic Sciences, Karachi";
    case "northAmerica": return "ISNA";
    case "turkey": return "Türkiye";
  }
}

export default function SettingsScreen() {
  const [preferences, setPreferences] = useState<PrayerPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    loadPrayerPreferences()
      .then((value) => {
        if (active) setPreferences(value);
      })
      .catch(() => {
        if (active) setPreferences(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []));

  const highLatitudeLabel = preferences?.highLatitude === "middleOfTheNight"
    ? "Middle of the night"
    : preferences?.highLatitude === "seventhOfTheNight"
      ? "One seventh of the night"
      : "Twilight angle";

  return (
    <AnimatedScreen>
      <SafeAreaView style={styles.safe}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>PREFERENCES</Text>
              <Text style={styles.title}>Settings</Text>
              <Text style={styles.subtitle}>Manage how PrayerLock works on this device.</Text>
            </View>
            <View style={styles.headerIcon}><Ionicons name="settings-outline" size={21} color={C.green} /></View>
          </View>

          <Text style={styles.sectionTitle}>Prayer calculations</Text>
          <View style={styles.card}>
            {loading ? (
              <ActivityIndicator color={C.green} style={{ marginVertical: 24 }} />
            ) : preferences ? (
              <>
                <View style={styles.locationRow}>
                  <View style={styles.iconBox}><Ionicons name="location-outline" size={18} color={C.green} /></View>
                  <View style={styles.rowCopy}>
                    <Text style={styles.rowLabel}>Saved location</Text>
                    <Text style={styles.rowValue}>{preferences.area}</Text>
                  </View>
                </View>
                <View style={styles.divider} />
                <SettingRow label="Calculation method" value={methodLabel(preferences.method)} />
                <SettingRow label="Asr madhab" value={preferences.madhab === "hanafi" ? "Hanafi" : "Shafi'i"} />
                <SettingRow label="High-latitude adjustment" value={highLatitudeLabel} />
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="time-outline" size={22} color={C.green} />
                <Text style={styles.emptyTitle}>Prayer times not configured</Text>
                <Text style={styles.emptyText}>Set your location and calculation preferences to see accurate local prayer times.</Text>
              </View>
            )}
            <Link href="/prayer-times" asChild>
              <Pressable style={styles.primaryButton} accessibilityRole="button">
                <Text style={styles.primaryButtonText}>{preferences ? "Edit prayer-time settings" : "Set up prayer times"}</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </Pressable>
            </Link>
          </View>

          <Text style={styles.sectionTitle}>Your activity</Text>
          <Link href="/track-improve" asChild>
            <Pressable style={styles.linkCard} accessibilityRole="button">
              <View style={styles.iconBox}><Ionicons name="stats-chart-outline" size={18} color={C.green} /></View>
              <View style={styles.rowCopy}>
                <Text style={styles.rowValue}>Prayer tracking</Text>
                <Text style={styles.rowHint}>Review your self-reported prayer history and consistency.</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.faint} />
            </Pressable>
          </Link>

          <View style={styles.privacyCard}>
            <Ionicons name="shield-checkmark-outline" size={18} color={C.green} />
            <View style={styles.rowCopy}>
              <Text style={styles.rowValue}>Private on this device</Text>
              <Text style={styles.rowHint}>Prayer preferences and prayer records are stored locally on this device. They are not synced to an account.</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </AnimatedScreen>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValueSmall}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  content: { width: "100%", maxWidth: 900, alignSelf: "center", paddingHorizontal: 28, paddingTop: 34, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 34 },
  eyebrow: { color: C.green2, fontSize: 9, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: C.ink, fontSize: 31, fontWeight: "800", letterSpacing: -0.8, marginTop: 5 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 7 },
  headerIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  sectionTitle: { color: C.ink, fontSize: 16, fontWeight: "800", marginBottom: 12, marginTop: 5 },
  card: { backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 20, marginBottom: 28 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 16 },
  iconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  rowCopy: { flex: 1 },
  rowLabel: { color: C.muted, fontSize: 11, fontWeight: "600" },
  rowValue: { color: C.ink, fontSize: 13, fontWeight: "700", marginTop: 4 },
  divider: { height: 1, backgroundColor: C.line, marginBottom: 4 },
  settingRow: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  rowValueSmall: { color: C.ink, fontSize: 11, fontWeight: "700", textAlign: "right", flexShrink: 1 },
  emptyState: { alignItems: "center", paddingVertical: 22, gap: 8 },
  emptyTitle: { color: C.ink, fontSize: 14, fontWeight: "800" },
  emptyText: { color: C.muted, fontSize: 11, lineHeight: 17, textAlign: "center", maxWidth: 390 },
  primaryButton: { minHeight: 46, marginTop: 17, borderRadius: 12, backgroundColor: C.green, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  linkCard: { minHeight: 78, flexDirection: "row", alignItems: "center", gap: 13, padding: 16, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginBottom: 18 },
  rowHint: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  privacyCard: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 17, borderRadius: 15, backgroundColor: C.pale, marginTop: 3 },
});

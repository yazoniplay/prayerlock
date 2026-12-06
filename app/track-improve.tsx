import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated } from "react-native";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedScreen } from "../components/AnimatedScreen";
import {
  getCompletionStreak,
  getMonthCompletion,
  getPrayerHistory,
  getPrayerLog,
  localDateKey,
  PRAYER_NAMES,
  setPrayerCompleted,
  type PrayerLog,
  type PrayerName,
} from "../lib/prayer-tracking";

const C = {
  night: "#061713",
  deep: "#09251E",
  emerald: "#103D30",
  mint: "#B7E4CF",
  gold: "#E3C58A",
  ivory: "#F8F5EC",
  muted: "#A6BDB0",
  line: "rgba(224,245,232,0.13)",
};

function PrayerBead({ checked, busy }: { checked: boolean; busy: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const fill = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      fill.setValue(checked ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(scale, { toValue: checked ? 1 : 0.96, speed: 24, bounciness: checked ? 7 : 0, useNativeDriver: true }),
      Animated.timing(fill, { toValue: checked ? 1 : 0, duration: 180, useNativeDriver: false }),
    ]).start();
  }, [checked, fill, reduceMotion, scale]);
  const backgroundColor = fill.interpolate({ inputRange: [0, 1], outputRange: ["#12382D", "#D9B77A"] });
  const borderColor = fill.interpolate({ inputRange: [0, 1], outputRange: ["rgba(224,245,232,0.18)", "#D9B77A"] });
  return (
    <Animated.View style={[styles.prayerSymbol, { backgroundColor, borderColor, transform: [{ scale }] }]}>
      {busy ? <ActivityIndicator size="small" color={checked ? C.night : C.muted} /> : <Ionicons name={checked ? "checkmark" : "ellipse-outline"} size={18} color={checked ? C.night : C.muted} />}
    </Animated.View>
  );
}

function arabicPrayerName(name: string) { switch (name) { case "Fajr": return "الفجر"; case "Dhuhr": return "الظهر"; case "Asr": return "العصر"; case "Maghrib": return "المغرب"; case "Isha": return "العشاء"; default: return ""; } }

function dateAtOffset(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - offset);
  return date;
}

function formatDay(date: Date) {
  if (localDateKey(date) === localDateKey()) return "Today";
  if (localDateKey(date) === localDateKey(dateAtOffset(1))) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date);
}

function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(date);
}

export default function TrackImproveScreen() {
  const [selectedDate, setSelectedDate] = useState(() => dateAtOffset(0));
  const [selectedLog, setSelectedLog] = useState<PrayerLog>({ date: localDateKey(), completed: [] });
  const [history, setHistory] = useState<PrayerLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPrayer, setSavingPrayer] = useState<PrayerName | null>(null);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    Promise.all([getPrayerLog(selectedDate), getPrayerHistory()])
      .then(([log, entries]) => {
        if (!active) return;
        setSelectedLog(log);
        setHistory(entries);
        setError("");
      })
      .catch(() => {
        if (active) setError("Your prayer log could not be loaded on this device.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [selectedDate]));

  const streak = useMemo(() => getCompletionStreak(history), [history]);
  const monthCompletion = useMemo(() => getMonthCompletion(history), [history]);
  const completedCount = selectedLog.completed.length;

  const togglePrayer = async (prayer: PrayerName) => {
    if (savingPrayer) return;
    const nextCompleted = !selectedLog.completed.includes(prayer);
    setSavingPrayer(prayer);
    setError("");
    try {
      const updated = await setPrayerCompleted(prayer, nextCompleted, selectedDate);
      setSelectedLog(updated);
      setHistory(await getPrayerHistory());
    } catch {
      setError("That change could not be saved. Please try again.");
    } finally {
      setSavingPrayer(null);
    }
  };

  const days = Array.from({ length: 7 }, (_, index) => dateAtOffset(6 - index));

  return (
    <AnimatedScreen>
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient colors={[C.emerald, C.deep, C.night, "#04100D"]} locations={[0, 0.3, 0.75, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to home" style={styles.back}>
              <Ionicons name="chevron-back" size={20} color={C.ivory} />
            </Pressable>
          </Link>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>YOUR PERSONAL JOURNEY</Text>
            <Text style={styles.title}>Track & improve</Text>
          </View>
          <View style={styles.headerIcon}><Ionicons name="stats-chart-outline" size={19} color={C.gold} /></View>
        </View>

        <Text style={styles.intro}>Consistency grows one prayer at a time.</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}><Ionicons name="flame-outline" size={17} color={C.gold} /></View>
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel}>FULL-DAY STREAK</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIcon}><Ionicons name="calendar-outline" size={17} color={C.mint} /></View>
            <Text style={styles.statValue}>{monthCompletion}%</Text>
            <Text style={styles.statLabel}>THIS MONTH</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionKicker}>DAILY CHECK-IN</Text>
            <Text style={styles.sectionTitle}>Prayer record</Text>
          </View>
          <Text style={styles.count}>{completedCount}/5</Text>
        </View>

        <View style={styles.panel}>
          <View style={styles.weekStrip}>
            {days.map((day) => {
              const active = localDateKey(day) === localDateKey(selectedDate);
              const logged = history.find((entry) => entry.date === localDateKey(day));
              const isComplete = !!logged && PRAYER_NAMES.every((name) => logged.completed.includes(name));
              return (
                <Pressable key={localDateKey(day)} onPress={() => setSelectedDate(day)} style={[styles.dayButton, active && styles.dayButtonActive]}>
                  <Text style={[styles.dayName, active && styles.dayNameActive]}>{formatDay(day)}</Text>
                  <View style={[styles.dayDot, isComplete && styles.dayDotComplete, active && styles.dayDotActive]} />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.dateHeading}>
            <Text style={styles.dateTitle}>{formatLongDate(selectedDate)}</Text>
            <Text style={styles.dateHint}>Mark each prayer after you have prayed.</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={C.mint} style={{ marginVertical: 28 }} />
          ) : (
            PRAYER_NAMES.map((prayer, index) => {
              const checked = selectedLog.completed.includes(prayer);
              const busy = savingPrayer === prayer;
              return (
                <Pressable
                  key={prayer}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked, disabled: !!savingPrayer }}
                  disabled={!!savingPrayer}
                  onPress={() => togglePrayer(prayer)}
                  style={[styles.prayerRow, index === PRAYER_NAMES.length - 1 && styles.lastPrayerRow]}
                >
                  <PrayerBead checked={checked} busy={busy} />
                  <View style={styles.prayerNameCopy}><Text style={styles.prayerArabic}>{arabicPrayerName(prayer)}</Text><Text style={[styles.prayerName, checked && styles.prayerNameChecked]}>{prayer}</Text></View>
                  <Text style={[styles.prayerStatus, checked && styles.prayerStatusChecked]}>{checked ? "PRAYED" : "NOT LOGGED"}</Text>
                  <Ionicons name="chevron-forward" size={15} color="#789285" />
                </Pressable>
              );
            })
          )}
          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
          <View style={styles.note}>
            <Ionicons name="shield-checkmark-outline" size={15} color={C.gold} />
            <Text style={styles.noteText}>These are your private, self-reported records stored on this device. They are not independently verified.</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionKicker}>MONTHLY OVERVIEW</Text>
            <Text style={styles.sectionTitle}>Your consistency</Text>
          </View>
        </View>
        <View style={styles.panel}>
          <View style={styles.monthTop}>
            <Text style={styles.monthLabel}>Prayers logged this month</Text>
            <Text style={styles.monthValue}>{history.filter((entry) => entry.date.startsWith(localDateKey().slice(0, 7))).reduce((sum, entry) => sum + entry.completed.length, 0)}</Text>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${monthCompletion}%` }]} /></View>
          <Text style={styles.monthCaption}>{monthCompletion}% of the prayers scheduled so far this month have been logged.</Text>
          <Text style={styles.methodNote}>A full-day streak counts consecutive days with all five prayers marked as prayed. Today does not break the streak before the day is over.</Text>
        </View>

        <Link href="/" asChild>
          <Pressable accessibilityRole="button" style={styles.homeLink}>
            <Ionicons name="home-outline" size={16} color={C.mint} />
            <Text style={styles.homeLinkText}>Back to PrayerLock home</Text>
            <Ionicons name="arrow-forward" size={15} color={C.mint} />
          </Pressable>
        </Link>
      </ScrollView>
    </SafeAreaView>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.night },
  content: { width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: 22, paddingTop: 16, paddingBottom: 44 },
  header: { flexDirection: "row", alignItems: "center", gap: 13 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  headerCopy: { flex: 1 },
  eyebrow: { color: C.gold, fontSize: 8, fontWeight: "700", letterSpacing: 1.8 },
  title: { color: C.ivory, fontSize: 25, fontWeight: "700", marginTop: 3, letterSpacing: -0.5 },
  headerIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  intro: { color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 22, marginBottom: 19 },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 27 },
  statCard: { flex: 1, padding: 17, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.055)", borderWidth: 1, borderColor: C.line },
  statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.055)" },
  statValue: { color: C.ivory, fontSize: 28, fontWeight: "700", marginTop: 12, fontVariant: ["tabular-nums"] },
  statLabel: { color: C.muted, fontSize: 8, fontWeight: "800", letterSpacing: 1.05, marginTop: 4 },
  sectionHeading: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 12 },
  sectionKicker: { color: C.gold, fontSize: 8, letterSpacing: 1.7, fontWeight: "800", marginBottom: 5 },
  sectionTitle: { color: C.ivory, fontSize: 19, fontWeight: "600" },
  count: { color: C.mint, fontSize: 16, fontWeight: "700" },
  panel: { padding: 18, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.055)", borderWidth: 1, borderColor: C.line, marginBottom: 25 },
  weekStrip: { flexDirection: "row", gap: 5, justifyContent: "space-between" },
  dayButton: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 9, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.035)" },
  dayButtonActive: { backgroundColor: "rgba(183,228,207,0.13)", borderWidth: 1, borderColor: "rgba(183,228,207,0.32)" },
  dayName: { color: C.muted, fontSize: 9, fontWeight: "600" },
  dayNameActive: { color: C.ivory },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 8, backgroundColor: "rgba(166,189,176,0.35)" },
  dayDotComplete: { backgroundColor: C.mint },
  dayDotActive: { backgroundColor: C.gold },
  dateHeading: { marginTop: 22, marginBottom: 8 },
  dateTitle: { color: C.ivory, fontSize: 15, fontWeight: "700" },
  dateHint: { color: C.muted, fontSize: 10, marginTop: 4 },
  prayerRow: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  lastPrayerRow: { borderBottomWidth: 0 },
  prayerSymbol: { width: 31, height: 31, borderRadius: 11, borderWidth: 1, borderColor: "rgba(183,228,207,0.24)", alignItems: "center", justifyContent: "center" },
  prayerSymbolChecked: { backgroundColor: C.mint, borderColor: C.mint },
  prayerNameCopy: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  prayerArabic: { color: C.gold, fontSize: 16, fontFamily: "Noto Naskh Arabic" },
  prayerName: { color: C.ivory, fontSize: 13, fontWeight: "600" },
  prayerNameChecked: { color: C.mint },
  prayerStatus: { color: "#7F9789", fontSize: 7, fontWeight: "800", letterSpacing: 0.8 },
  prayerStatusChecked: { color: C.mint },
  note: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14, marginTop: 9 },
  noteText: { color: C.muted, fontSize: 9, lineHeight: 15, flex: 1 },
  error: { color: "#FFB7A8", fontSize: 11, marginTop: 10 },
  monthTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  monthLabel: { color: C.ivory, fontSize: 11, fontWeight: "600" },
  monthValue: { color: C.gold, fontSize: 21, fontWeight: "700" },
  progressTrack: { height: 7, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.09)", overflow: "hidden", marginTop: 15 },
  progressFill: { height: "100%", borderRadius: 5, backgroundColor: C.mint },
  monthCaption: { color: C.muted, fontSize: 9, lineHeight: 15, marginTop: 10 },
  methodNote: { color: "#829B8D", fontSize: 9, lineHeight: 15, marginTop: 14 },
  homeLink: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 48, borderRadius: 16, backgroundColor: "rgba(183,228,207,0.08)", borderWidth: 1, borderColor: "rgba(183,228,207,0.18)" },
  homeLinkText: { color: C.mint, fontSize: 11, fontWeight: "700" },
});

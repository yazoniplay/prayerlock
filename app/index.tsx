import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import {
  getPrayerSchedule,
  type PrayerScheduleEntry,
} from "../lib/prayer-times";
import {
  loadPrayerPreferences,
  type PrayerPreferences,
} from "../lib/prayer-preferences";
import {
  getCompletionStreak,
  getPrayerHistory,
  getPrayerLog,
  PRAYER_NAMES,
  type PrayerLog,
} from "../lib/prayer-tracking";

const C = {
  background: "#092A22",
  forest: "#0D4935",
  forestDeep: "#071E1C",
  gold: "#DDB96E",
  goldBright: "#EACB83",
  mint: "#8BD9B3",
  text: "#F5F1E6",
  muted: "#A8B9B2",
  faint: "#788F88",
  card: "rgba(30, 65, 58, 0.76)",
  cardBorder: "rgba(194, 220, 199, 0.20)",
  divider: "rgba(220, 231, 220, 0.12)",
};

const SCHEDULE_NAMES = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

function clockTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function countdownParts(target: Date, now: Date) {
  const total = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return {
    hours,
    minutes,
    seconds,
    compact: hours > 0
      ? "in " + hours + " hr " + minutes + " min"
      : "in " + Math.max(1, minutes) + " min",
    clock: String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0"),
  };
}

function dateLabels(date: Date) {
  const gregorian = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);

  let hijri = "";
  for (const calendar of ["islamic-umalqura", "islamic"]) {
    try {
      const formatter = new Intl.DateTimeFormat("en-u-ca-" + calendar + "-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      // Some browser Intl implementations silently ignore the requested calendar.
      if (!formatter.resolvedOptions().calendar.startsWith("islamic")) continue;
      const parts = formatter.formatToParts(date);
      const day = parts.find((part) => part.type === "day")?.value;
      const month = parts.find((part) => part.type === "month")?.value;
      const year = parts.find((part) => part.type === "year")?.value;
      if (day && month && year) {
        hijri = day + " " + month + " " + year;
        break;
      }
    } catch {
      // Try the next supported Islamic calendar.
    }
  }
  return { gregorian, hijri };
}

function localDateKey(date: Date) {
  return date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0");
}

function CountdownRing({ target, now }: { target: Date; now: Date }) {
  const time = countdownParts(target, now);
  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  return (
    <View style={styles.countdownRing}>
      <Svg width={92} height={92} viewBox="0 0 92 92">
        <Circle cx="46" cy="46" r={radius} stroke="rgba(210, 230, 208, 0.17)" strokeWidth="7" fill="none" />
        <Circle
          cx="46" cy="46" r={radius} stroke={C.mint} strokeWidth="7"
          strokeLinecap="round" fill="none"
          strokeDasharray={String(circumference * 0.68) + " " + String(circumference)}
          rotation="-90" origin="46, 46"
        />
        <Circle
          cx="46" cy="46" r={radius} stroke={C.goldBright} strokeWidth="7"
          strokeLinecap="round" fill="none"
          strokeDasharray={String(circumference * 0.20) + " " + String(circumference)}
          strokeDashoffset={String(-circumference * 0.68)}
          rotation="-90" origin="46, 46"
        />
      </Svg>
      <View style={styles.countdownRingCopy}>
        <Text style={styles.countdownRingLabel}>{time.compact}</Text>
        <Text style={styles.countdownRingTime}>{clockTime(target)}</Text>
      </View>
    </View>
  );
}

function HabitDots({ completed }: { completed: number }) {
  return (
    <View style={styles.habitDots}>
      {PRAYER_NAMES.map((name, index) => (
        <View
          key={name}
          style={[
            styles.habitDot,
            index < completed && styles.habitDotDone,
          ]}
        />
      ))}
    </View>
  );
}

function WeekBars({ values }: { values: number[] }) {
  return (
    <View style={styles.weekBars}>
      {values.map((value, index) => (
        <View key={index} style={styles.weekBarTrack}>
          <View
            style={[
              styles.weekBarFill,
              { height: Math.max(4, (value / 5) * 28) },
              value > 0 && styles.weekBarActive,
            ]}
          />
        </View>
      ))}
    </View>
  );
}

function VerseFrame() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 360 150" preserveAspectRatio="none">
      <Path
        d="M1 42 C28 42 45 30 55 1 M1 58 C36 58 54 43 66 8 M359 42 C332 42 315 30 305 1 M359 58 C324 58 306 43 294 8 M1 108 C28 108 45 120 55 149 M1 92 C36 92 54 107 66 142 M359 108 C332 108 315 120 305 149 M359 92 C324 92 306 107 294 142"
        stroke={C.gold}
        strokeOpacity="0.43"
        strokeWidth="1.15"
        fill="none"
      />
      <Path
        d="M1 35 Q35 35 48 1 M359 35 Q325 35 312 1"
        stroke="#B7C7A9"
        strokeOpacity="0.22"
        strokeWidth="0.8"
        fill="none"
      />
    </Svg>
  );
}

function DayCardRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  disabled = false,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  onPress?: () => void;
  right: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.dayCardRow, pressed && !disabled && styles.pressed]}
    >
      <View style={styles.dayRowIcon}>
        <Ionicons name={icon} size={25} color={C.gold} />
      </View>
      <View style={styles.dayRowCopy}>
        <Text style={styles.dayRowTitle}>{title}</Text>
        <Text style={styles.dayRowSubtitle}>{subtitle}</Text>
      </View>
      {right}
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [preferences, setPreferences] = useState<PrayerPreferences | null>(null);
  const [todayLog, setTodayLog] = useState<PrayerLog>({ date: "", completed: [] });
  const [history, setHistory] = useState<PrayerLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [verseSaved, setVerseSaved] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([loadPrayerPreferences(), getPrayerLog(), getPrayerHistory()])
        .then(([saved, log, entries]) => {
          if (!active) return;
          setPreferences(saved);
          setTodayLog(log);
          setHistory(entries);
        })
        .catch(() => {
          if (!active) return;
          setPreferences(null);
          setTodayLog({ date: "", completed: [] });
          setHistory([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => { active = false; };
    }, []),
  );

  const prayerRows = useMemo<PrayerScheduleEntry[]>(() => {
    if (!preferences) return [];
    try {
      return getPrayerSchedule(
        preferences.latitude,
        preferences.longitude,
        now,
        preferences.method,
        preferences.madhab,
        preferences.highLatitude,
      );
    } catch {
      return [];
    }
  }, [preferences, now]);

  const nextPrayer = useMemo(() => {
    const upcoming = prayerRows.find((row) => row.isPrayer && row.time.getTime() > now.getTime());
    if (upcoming) return upcoming;
    if (!preferences) return null;
    try {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      return getPrayerSchedule(
        preferences.latitude,
        preferences.longitude,
        tomorrow,
        preferences.method,
        preferences.madhab,
        preferences.highLatitude,
      ).find((row) => row.name === "Fajr") ?? null;
    } catch {
      return null;
    }
  }, [now, prayerRows, preferences]);

  const completed = todayLog.completed.length;
  const streak = useMemo(() => getCompletionStreak(history, now), [history, now]);
  const dates = useMemo(() => dateLabels(now), [now]);

  const weekValues = useMemo(() => {
    const byDate = new Map(history.map((entry) => [entry.date, entry.completed.length]));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
      return byDate.get(localDateKey(date)) ?? 0;
    });
  }, [history, now]);

  const goPrayer = () => router.push("/prayer-times");
  const goHabits = () => router.push("/track-improve");
  const goSettings = () => router.push("/settings");
  const shareVerse = () => {
    Share.share({
      message: "“So be patient. Indeed, the promise of Allah is truth.” — Surah Ar-Rum 30:60",
    }).catch(() => undefined);
  };

  const countdown = nextPrayer ? countdownParts(nextPrayer.time, now) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor="#0A382B" />
      <View style={styles.screen}>
        <LinearGradient
          colors={["#0B4935", "#103F31", "#12372F", "#102B2D", "#101E27"]}
          locations={[0, 0.24, 0.48, 0.76, 1]}
          style={styles.background}
          pointerEvents="none"
        />
        <LinearGradient
          colors={["rgba(190, 160, 91, 0.12)", "rgba(190, 160, 91, 0.035)", "rgba(190, 160, 91, 0)"]}
          locations={[0, 0.35, 1]}
          style={styles.topGlow}
          pointerEvents="none"
        />
        <LinearGradient
          colors={["rgba(15, 103, 70, 0.16)", "rgba(15, 103, 70, 0)"]}
          style={styles.sideGlow}
          pointerEvents="none"
        />

        <View style={styles.header}>
          <View style={styles.brandLockup}>
            <View style={styles.brandShield}>
              <Ionicons name="shield-outline" size={34} color={C.goldBright} />
              <View style={styles.brandLock}>
                <Ionicons name="lock-closed" size={12} color={C.goldBright} />
              </View>
            </View>
            <View>
              <Text style={styles.brandName}>PrayerLock</Text>
              <View style={styles.modePill}>
                <Ionicons name="lock-closed" size={9} color={C.goldBright} />
                <Text style={styles.modeText}>PrayerLock Mode · Coming soon</Text>
              </View>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={goSettings} style={styles.headerAction}>
              <Ionicons name="settings-outline" size={24} color={C.goldBright} />
            </Pressable>
            <View style={[styles.headerAction, styles.headerActionDisabled]}>
              <Ionicons name="notifications-outline" size={24} color={C.goldBright} />
            </View>
          </View>
        </View>
        <View style={styles.headerRule} />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.greetingBlock}>
            <Text style={styles.arabicGreeting}>السَّلَامُ عَلَيْكُمْ</Text>
            <Text style={styles.greeting}>Assalamu alaykum</Text>
            <View style={styles.datePill}>
              <Ionicons name="moon-outline" size={16} color={C.goldBright} />
              <Text numberOfLines={1} style={styles.dateText}>
                {dates.gregorian} {dates.hijri ? " · " + dates.hijri + " AH" : ""}
              </Text>
            </View>
          </View>

          <LinearGradient
            colors={["rgba(22, 111, 78, 0.94)", "rgba(17, 81, 76, 0.96)", "rgba(24, 65, 86, 0.94)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.prayerCard}
          >
            <View style={styles.prayerCardGlow} />
            <View style={styles.prayerCardMain}>
              <View style={styles.prayerHeroCopy}>
                <Text style={styles.prayerHeroTitle}>
                  {nextPrayer ? nextPrayer.name.toUpperCase() : "PRAYER"}
                </Text>
                <View style={styles.lockMessage}>
                  <Ionicons name="hourglass-outline" size={14} color={C.goldBright} />
                  <Text style={styles.lockMessageText}>
                    {countdown ? "Auto-lock setup coming soon" : "Set your prayer location"}
                  </Text>
                </View>
              </View>
              {nextPrayer ? (
                <CountdownRing target={nextPrayer.time} now={now} />
              ) : (
                <Pressable onPress={goPrayer} style={styles.setLocationButton}>
                  <Text style={styles.setLocationText}>Set up</Text>
                </Pressable>
              )}
            </View>
            <View style={styles.prayerCardDivider} />
            <View style={styles.scheduleRow}>
              {SCHEDULE_NAMES.map((name, index) => {
                const entry = prayerRows.find((row) => row.name === name);
                const active = nextPrayer?.name === name;
                const displayTime = active && nextPrayer ? nextPrayer.time : entry?.time;
                return (
                  <View key={name} style={styles.scheduleCellWrap}>
                    <View style={[styles.scheduleCell, active && styles.scheduleCellActive]}>
                      <Text style={[styles.scheduleName, active && styles.scheduleNameActive]} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text style={[styles.scheduleTime, active && styles.scheduleTimeActive]}>
                        {displayTime ? clockTime(displayTime) : "--:--"}
                      </Text>
                    </View>
                    {index < SCHEDULE_NAMES.length - 1 ? <View style={styles.scheduleDot} /> : null}
                  </View>
                );
              })}
            </View>
          </LinearGradient>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionLabel}>YOUR DAY</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.dayCards}>
            <DayCardRow
              icon="book-outline"
              title="Quran"
              subtitle="Continue your reading"
              disabled
              right={
                <View style={styles.comingSoonPill}>
                  <Text style={styles.comingSoonText}>SOON</Text>
                  <Ionicons name="chevron-forward" size={17} color={C.muted} />
                </View>
              }
            />
            <DayCardRow
              icon="checkmark"
              title={"Habits " + (loading ? "—" : completed + "/5")}
              subtitle={completed === 5 ? "All prayers completed" : "Next: Keep up with your salah"}
              onPress={goHabits}
              right={
                <View style={styles.habitRight}>
                  <HabitDots completed={completed} />
                  <Ionicons name="chevron-forward" size={17} color={C.muted} />
                </View>
              }
            />
            <DayCardRow
              icon="stats-chart-outline"
              title="Your week"
              subtitle={loading ? "Loading your progress" : streak + " day streak · " + completed + "/5 prayers today"}
              onPress={goHabits}
              right={
                <View style={styles.weekRight}>
                  <WeekBars values={weekValues} />
                  <View style={styles.viewPill}>
                    <Text style={styles.viewText}>VIEW</Text>
                    <Ionicons name="chevron-forward" size={13} color={C.goldBright} />
                  </View>
                </View>
              }
            />
          </View>

          <View style={styles.verseCard}>
            <VerseFrame />
            <View style={styles.verseContent}>
              <Text style={styles.verseEyebrow}>✦ VERSE OF THE DAY ✦</Text>
              <Text style={styles.verseArabic}>فَاصْبِرْ إِنَّ وَعْدَ اللَّهِ حَقٌّ</Text>
              <Text style={styles.verseTranslation}>
                “So be patient. Indeed, the promise of Allah is truth.”
              </Text>
              <Text style={styles.verseReference}>SURAH AR-RUM · 30:60</Text>
            </View>
            <View style={styles.verseActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Save verse" onPress={() => setVerseSaved((saved) => !saved)} hitSlop={8}>
                <Ionicons name={verseSaved ? "bookmark" : "bookmark-outline"} size={20} color={verseSaved ? C.goldBright : C.muted} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Share verse" onPress={shareVerse} hitSlop={8}>
                <Ionicons name="share-social-outline" size={20} color={C.muted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.locationFoot}>
            <Ionicons name="location-outline" size={14} color={C.muted} />
            <Text numberOfLines={1} style={styles.locationText}>
              {preferences?.area || "Current location not set"}
            </Text>
            <View style={styles.locationDot} />
            <Pressable onPress={goPrayer} hitSlop={8}>
              <Text style={styles.changeLocation}>CHANGE</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={styles.tabBar}>
          <TabItem icon="home" label="Home" active onPress={() => router.replace("/")} />
          <TabItem icon="book-outline" label="Quran" disabled onPress={() => undefined} />
          <TabItem icon="moon-outline" label="Prayer" onPress={goPrayer} />
          <TabItem icon="checkmark" label="Habits" onPress={goHabits} />
          <TabItem icon="shield-outline" label="Protect" onPress={goSettings} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function TabItem({
  icon,
  label,
  active = false,
  disabled = false,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={disabled ? label + ", coming soon" : label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tabItem, pressed && !disabled && styles.pressed]}
    >
      <Ionicons name={icon} size={24} color={active ? C.goldBright : disabled ? "#697E77" : C.muted} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive, disabled && styles.tabLabelDisabled]}>
        {label}
      </Text>
      {active ? <View style={styles.tabIndicator} /> : <View style={styles.tabIndicatorHidden} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  screen: { flex: 1, backgroundColor: C.background, width: "100%", maxWidth: 560, alignSelf: "center", overflow: "hidden" },
  background: { ...StyleSheet.absoluteFillObject },
  topGlow: { position: "absolute", top: 0, right: -40, width: "100%", height: 500, opacity: 0.9 },
  sideGlow: { position: "absolute", left: -100, top: 250, width: 280, height: 700, opacity: 0.7 },
  header: { minHeight: 56, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandShield: { width: 43, height: 48, alignItems: "center", justifyContent: "center" },
  brandLock: { position: "absolute", alignItems: "center", justifyContent: "center", top: 18, left: 15 },
  brandName: { color: C.goldBright, fontSize: 20, fontWeight: "700", letterSpacing: -0.3 },
  modePill: { alignSelf: "flex-start", marginTop: 3, borderRadius: 12, borderWidth: 1, borderColor: "rgba(220,206,153,0.18)", backgroundColor: "rgba(220,206,153,0.08)", paddingHorizontal: 8, paddingVertical: 3, flexDirection: "row", alignItems: "center", gap: 5 },
  modeText: { color: C.muted, fontSize: 9 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 15 },
  headerAction: { width: 35, height: 38, alignItems: "center", justifyContent: "center" },
  headerActionDisabled: { opacity: 0.78 },
  headerRule: { height: 1, backgroundColor: "rgba(213,226,210,0.13)" },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 5, paddingBottom: 26 },
  greetingBlock: { alignItems: "center", paddingTop: 3, paddingBottom: 15 },
  arabicGreeting: { color: C.goldBright, fontSize: 24, lineHeight: 32, fontFamily: "serif", textAlign: "center" },
  greeting: { color: C.text, fontSize: 28, lineHeight: 35, fontFamily: "Georgia", textAlign: "center", letterSpacing: -0.7 },
  datePill: { marginTop: 8, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 22, borderWidth: 1, borderColor: "rgba(223,232,218,0.17)", backgroundColor: "rgba(221,231,219,0.08)", flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "100%" },
  dateText: { color: "#DEE6DC", fontSize: 10, flexShrink: 1 },
  prayerCard: { borderRadius: 21, borderWidth: 1.4, borderColor: "rgba(120,214,177,0.45)", paddingHorizontal: 16, paddingTop: 9, paddingBottom: 8, overflow: "hidden", shadowColor: "#D6B56E", shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 5 }, elevation: 7 },
  prayerCardGlow: { position: "absolute", top: -50, right: 15, width: 180, height: 140, borderRadius: 90, backgroundColor: "rgba(220,196,124,0.08)" },
  prayerCardMain: { minHeight: 78, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 7 },
  prayerHeroCopy: { flex: 1, minWidth: 0, paddingVertical: 5 },
  prayerHeroTitle: { color: C.goldBright, fontSize: 30, lineHeight: 35, fontWeight: "800", fontFamily: "Georgia", letterSpacing: 0.3 },
  lockMessage: { alignSelf: "flex-start", marginTop: 7, borderRadius: 17, backgroundColor: "rgba(234,244,235,0.09)", borderWidth: 1, borderColor: "rgba(234,244,235,0.13)", paddingHorizontal: 9, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%" },
  lockMessageText: { color: "#E0EAE2", fontSize: 9, flexShrink: 1 },
  countdownRing: { width: 74, height: 74, alignItems: "center", justifyContent: "center" },
  countdownRingCopy: { position: "absolute", alignItems: "center", justifyContent: "center" },
  countdownRingLabel: { color: "#D8E6DA", fontSize: 9 },
  countdownRingTime: { color: C.goldBright, fontSize: 15, fontWeight: "700", marginTop: 2, fontVariant: ["tabular-nums"] },
  setLocationButton: { backgroundColor: C.goldBright, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  setLocationText: { color: C.forestDeep, fontSize: 12, fontWeight: "700" },
  prayerCardDivider: { height: 1, backgroundColor: "rgba(231,235,221,0.17)", marginTop: 3, marginBottom: 5 },
  scheduleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 1 },
  scheduleCellWrap: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" },
  scheduleCell: { flex: 1, minWidth: 0, minHeight: 37, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 1, borderWidth: 1, borderColor: "transparent" },
  scheduleCellActive: { borderColor: C.goldBright, backgroundColor: "rgba(221,185,110,0.09)" },
  scheduleName: { color: "#AFC0B9", fontSize: 9, marginBottom: 3 },
  scheduleNameActive: { color: C.goldBright, fontWeight: "700" },
  scheduleTime: { color: "#F1F4EB", fontSize: 10, fontWeight: "600", fontVariant: ["tabular-nums"] },
  scheduleTimeActive: { color: C.goldBright, fontWeight: "800" },
  scheduleDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "rgba(211,226,215,0.32)", marginHorizontal: 1 },
  sectionHeading: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 17, marginBottom: 8 },
  sectionLabel: { color: "#AFC0B8", fontSize: 11, letterSpacing: 1.5, fontWeight: "700" },
  sectionLine: { flex: 1, height: 1, backgroundColor: "rgba(221,185,110,0.42)" },
  dayCards: { gap: 6 },
  dayCardRow: { minHeight: 49, flexDirection: "row", alignItems: "center", paddingHorizontal: 11, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(220,238,225,0.075)", borderWidth: 1, borderColor: "rgba(221,237,226,0.16)", gap: 10 },
  dayRowIcon: { width: 29, alignItems: "center", justifyContent: "center" },
  dayRowCopy: { flex: 1, minWidth: 0 },
  dayRowTitle: { color: C.text, fontSize: 13, fontWeight: "700" },
  dayRowSubtitle: { color: C.muted, fontSize: 10, marginTop: 3 },
  comingSoonPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(221,185,110,0.34)", backgroundColor: "rgba(221,185,110,0.06)" },
  comingSoonText: { color: C.goldBright, fontSize: 8, letterSpacing: 0.6, fontWeight: "800" },
  habitRight: { flexDirection: "row", alignItems: "center", gap: 7 },
  habitDots: { flexDirection: "row", alignItems: "center", gap: 4, paddingRight: 2 },
  habitDot: { width: 10, height: 10, borderRadius: 6, borderWidth: 1.5, borderColor: "rgba(183,205,196,0.35)" },
  habitDotDone: { backgroundColor: C.goldBright, borderColor: C.goldBright },
  weekRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  weekBars: { height: 28, flexDirection: "row", alignItems: "center", gap: 3 },
  weekBarTrack: { width: 5, height: 28, justifyContent: "flex-end", borderRadius: 4, backgroundColor: "rgba(166,198,181,0.08)", overflow: "hidden" },
  weekBarFill: { width: "100%", borderRadius: 4, backgroundColor: "rgba(166,198,181,0.2)" },
  weekBarActive: { backgroundColor: "rgba(131,190,157,0.45)" },
  viewPill: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(221,185,110,0.48)", backgroundColor: "rgba(221,185,110,0.08)" },
  viewText: { color: C.goldBright, fontSize: 8, fontWeight: "800", letterSpacing: 0.6 },
  verseCard: { minHeight: 112, marginTop: 12, borderRadius: 19, backgroundColor: "rgba(20,46,48,0.94)", borderWidth: 1, borderColor: "rgba(174,199,177,0.22)", overflow: "hidden", justifyContent: "center", shadowColor: "#D6B56E", shadowOpacity: 0.10, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  verseContent: { alignItems: "center", paddingHorizontal: 18, paddingTop: 10, paddingBottom: 13 },
  verseEyebrow: { color: C.goldBright, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginBottom: 8 },
  verseArabic: { color: C.goldBright, fontSize: 21, lineHeight: 32, textAlign: "center", fontFamily: "serif", writingDirection: "rtl" },
  verseTranslation: { color: C.text, fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 5, fontFamily: "Georgia", fontStyle: "italic" },
  verseReference: { color: C.muted, fontSize: 8, marginTop: 5, letterSpacing: 0.5 },
  verseActions: { position: "absolute", bottom: 12, right: 14, flexDirection: "row", gap: 13 },
  locationFoot: { minHeight: 29, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 8, paddingBottom: 2 },
  locationText: { color: C.muted, fontSize: 10, maxWidth: "60%" },
  locationDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: C.faint },
  changeLocation: { color: C.goldBright, fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  tabBar: { marginHorizontal: 22, marginTop: 3, marginBottom: 5, minHeight: 57, borderRadius: 36, borderWidth: 1, borderColor: "rgba(207,227,211,0.22)", backgroundColor: "rgba(85,109,99,0.34)", flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 5, paddingTop: 5, paddingBottom: 4 },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2, minHeight: 49 },
  tabLabel: { color: C.muted, fontSize: 10, fontWeight: "600" },
  tabLabelActive: { color: C.goldBright, fontWeight: "800" },
  tabLabelDisabled: { color: "#697E77" },
  tabIndicator: { width: 28, height: 2, borderRadius: 2, backgroundColor: C.goldBright, marginTop: 1 },
  tabIndicatorHidden: { width: 28, height: 2, marginTop: 1, opacity: 0 },
  pressed: { opacity: 0.68 },
});

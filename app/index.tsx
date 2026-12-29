import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from "react-native-svg";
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
  type PrayerLog,
} from "../lib/prayer-tracking";

const C = {
  background: "#07171B",
  teal: "#0B4148",
  tealDeep: "#092D35",
  surface: "#111D26",
  surfaceRaised: "#15232D",
  gold: "#D8B66F",
  goldBright: "#E7C77F",
  text: "#F4F1E9",
  muted: "#A5B0B8",
  faint: "#77858F",
  border: "rgba(214,185,119,0.16)",
  divider: "rgba(255,255,255,0.07)",
};

function clockTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function countdownLabel(target: Date, now: Date) {
  const totalMinutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000));
  if (totalMinutes < 1) return "less than a minute";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `in ${totalMinutes} min`;
  if (minutes === 0) return `in ${hours} hr`;
  return `in ${hours} hr ${minutes} min`;
}

function dateLabels(date: Date) {
  const gregorian = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
  let hijri = "";
  try {
    hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date) + " AH";
  } catch {
    try {
      hijri = new Intl.DateTimeFormat("en-u-ca-islamic", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date) + " AH";
    } catch {
      hijri = "";
    }
  }
  return { gregorian, hijri };
}

function BackgroundArtwork() {
  return (
    <View pointerEvents="none" style={styles.backgroundArtwork}>
      <Svg width="100%" height="100%" viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <SvgLinearGradient id="prayerlockArtwork" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#D8B66F" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#D8B66F" stopOpacity="0.015" />
          </SvgLinearGradient>
        </Defs>
        <Circle cx="286" cy="122" r="68" fill="#D8B66F" opacity="0.045" />
        <Circle cx="286" cy="122" r="28" fill="#D8B66F" opacity="0.17" />
        <Circle cx="299" cy="111" r="26" fill="#0B4148" />
        <Path d="M0 421 C45 405 78 412 117 420 C158 429 184 404 226 411 C269 418 306 402 345 412 C366 417 380 421 390 424 L390 520 L0 520 Z" fill="url(#prayerlockArtwork)" />
        <Path d="M0 462 L0 444 L24 444 L24 373 L32 373 L32 444 L48 444 L48 462 M64 462 L64 433 Q95 377 126 433 L126 462 Z M84 404 Q95 386 106 404 M145 462 L145 421 L158 421 L158 462 M151.5 421 L151.5 354 L158 354 L158 421 M148 354 Q154.5 338 161 354 M179 462 L179 434 Q212 373 245 434 L245 462 Z M201 400 Q212 381 223 400 M263 462 L263 426 L278 426 L278 462 M270.5 426 L270.5 364 L278 364 L278 426 M267 364 Q274 348 281 364 M296 462 L296 441 L315 441 L315 462 M324 462 L324 432 Q350 390 376 432 L376 462" fill="url(#prayerlockArtwork)" opacity="0.82" />
      </Svg>
    </View>
  );
}

function ProgressRing({ value }: { value: number }) {
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const progress = (Math.max(0, Math.min(5, value)) / 5) * circumference;
  return (
    <View style={styles.ringWrap}>
      <Svg width={72} height={72} viewBox="0 0 94 94">
        <Circle cx="47" cy="47" r={radius} stroke="rgba(216,182,111,0.17)" strokeWidth="5" fill="none" />
        <Circle
          cx="47" cy="47" r={radius} stroke={C.gold} strokeWidth="5"
          strokeLinecap="round" fill="none"
          strokeDasharray={`${progress} ${circumference}`}
          rotation="-90" origin="47, 47"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringValue}>{value}<Text style={styles.ringTotal}>/5</Text></Text>
      </View>
    </View>
  );
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function DayRow({
  icon,
  title,
  subtitle,
  onPress,
  trailing,
  disabled = false,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  onPress?: () => void;
  trailing?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.dayRow, pressed && !disabled && styles.pressed]}
    >
      <View style={styles.dayIcon}>
        <Ionicons name={icon} size={22} color={C.gold} />
      </View>
      <View style={styles.dayCopy}>
        <Text style={styles.dayTitle}>{title}</Text>
        <Text style={styles.daySubtitle}>{subtitle}</Text>
      </View>
      {trailing ?? <Ionicons name="chevron-forward" size={19} color={C.faint} />}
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

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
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

  const goPrayer = () => router.push("/prayer-times");
  const goHabits = () => router.push("/track-improve");
  const goSettings = () => router.push("/settings");

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor={C.tealDeep} />
      <View style={styles.screen}>
        <LinearGradient
          colors={["#0E5960", "#0B4148", "#092D35", C.background]}
          locations={[0, 0.34, 0.72, 1]}
          style={styles.backdrop}
          pointerEvents="none"
        />
        <View pointerEvents="none" style={styles.glowOne} />
        <View pointerEvents="none" style={styles.glowTwo} />
        <BackgroundArtwork />

        <View style={styles.topBar}>
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}>
              <Ionicons name="shield-checkmark" size={25} color="#36BDAA" />
            </View>
            <Text style={styles.brand}>Prayerlock</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={goSettings}
            hitSlop={10}
            style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
          >
            <Ionicons name="settings-outline" size={23} color="#DCE5E5" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.greetingBlock}>
            <Text style={styles.arabicGreeting}>السَّلَامُ عَلَيْكُمْ</Text>
            <Text style={styles.greeting}>Assalamu alaykum</Text>
            <Text style={styles.gregorianDate}>{dates.gregorian}</Text>
            {!!dates.hijri && <Text style={styles.hijriDate}>{dates.hijri}</Text>}
          </View>

          <View style={styles.nextPrayerBlock}>
            {nextPrayer ? (
              <>
                <Text style={styles.nextPrayerName}>{nextPrayer.name}</Text>
                <Text style={styles.nextPrayerMeta}>
                  {countdownLabel(nextPrayer.time, now)} · {clockTime(nextPrayer.time)}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.nextPrayerName}>Prayer</Text>
                <Text style={styles.nextPrayerMeta}>Set your location to see prayer times</Text>
                <Pressable onPress={goPrayer} style={styles.setupLink}>
                  <Text style={styles.setupLinkText}>Set up prayer times</Text>
                  <Ionicons name="arrow-forward" size={14} color={C.gold} />
                </Pressable>
              </>
            )}
          </View>

          <View style={styles.heroSpacer} />

          <SectionLabel>YOUR DAY</SectionLabel>
          <View style={styles.dayCard}>
            <DayRow
              icon="book-outline"
              title="Quran"
              subtitle="Continue your reading"
              disabled
              trailing={<Text style={styles.comingSoon}>SOON</Text>}
            />
            <View style={styles.rowDivider} />
            <DayRow
              icon="checkmark"
              title={`Habits  ${loading ? "—" : completed}/5`}
              subtitle={completed === 5 ? "All prayers completed" : "Next: Keep up with your salah"}
              onPress={goHabits}
            />
            <View style={styles.rowDivider} />
            <DayRow
              icon="stats-chart-outline"
              title="Your week"
              subtitle={`${loading ? "Loading progress" : `${streak} day streak · ${completed}/5 prayers today`}`}
              onPress={goHabits}
              trailing={
                <View style={styles.weekTrailing}>
                  <Text style={styles.weekLink}>VIEW</Text>
                  <Ionicons name="chevron-forward" size={17} color={C.faint} />
                </View>
              }
            />
          </View>

          <View style={styles.verseCard}>
            <Text style={styles.verseEyebrow}>VERSE OF THE DAY</Text>
            <Text style={styles.verseArabic}>فَاصْبِرْ إِنَّ وَعْدَ اللَّهِ حَقٌّ</Text>
            <Text style={styles.verseTranslation}>
              “So be patient. Indeed, the promise of Allah is truth.”
            </Text>
            <Text style={styles.verseReference}>SURAH AR-RUM · 30:60</Text>
          </View>

          <View style={styles.locationFoot}>
            <Ionicons name="location-outline" size={13} color={C.faint} />
            <Text numberOfLines={1} style={styles.locationText}>
              {preferences?.area || "Prayer location not set"}
            </Text>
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
      accessibilityLabel={disabled ? `${label}, not available yet` : label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tabItem, pressed && !disabled && styles.pressed]}
    >
      <Ionicons name={icon} size={22} color={active ? C.gold : disabled ? "#46545D" : C.faint} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive, disabled && styles.tabLabelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  screen: { flex: 1, backgroundColor: C.background, width: "100%", maxWidth: 560, alignSelf: "center", overflow: "hidden" },
  backdrop: { ...StyleSheet.absoluteFillObject, height: 560 },
  glowOne: { position: "absolute", top: 105, left: "37%", width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(216,182,111,0.055)" },
  glowTwo: { position: "absolute", top: 250, right: -80, width: 210, height: 210, borderRadius: 105, backgroundColor: "rgba(28,139,145,0.07)" },
  backgroundArtwork: { position: "absolute", top: 185, left: 0, right: 0, height: 520, opacity: 0.8 },
  topBar: { height: 62, paddingHorizontal: 25, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 34, height: 38, alignItems: "center", justifyContent: "center" },
  brand: { color: C.text, fontSize: 22, fontFamily: "Georgia", letterSpacing: 0.1 },
  settingsButton: { width: 43, height: 43, borderRadius: 23, backgroundColor: "rgba(7,23,27,0.42)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 19, paddingTop: 7, paddingBottom: 24 },
  greetingBlock: { alignItems: "center", paddingTop: 11 },
  arabicGreeting: { color: C.gold, fontSize: 31, lineHeight: 47, fontFamily: "serif", textAlign: "center", marginBottom: 6 },
  greeting: { color: C.text, fontSize: 38, lineHeight: 48, fontFamily: "Georgia", textAlign: "center", letterSpacing: -0.7 },
  gregorianDate: { color: "#D1D8D9", fontSize: 14, marginTop: 8, lineHeight: 20 },
  hijriDate: { color: "#E3C989", fontSize: 14, marginTop: 1, lineHeight: 20 },
  nextPrayerBlock: { alignItems: "center", paddingTop: 84, paddingBottom: 35 },
  nextPrayerName: { color: C.text, fontSize: 61, lineHeight: 72, fontFamily: "Georgia", letterSpacing: -1.2 },
  nextPrayerMeta: { color: "#D2DCDD", fontSize: 17, marginTop: 5, fontVariant: ["tabular-nums"] },
  setupLink: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12, paddingVertical: 8 },
  setupLinkText: { color: C.gold, fontSize: 13, fontWeight: "700" },
  heroSpacer: { height: 128 },
  sectionLabel: { color: "#8FA1A6", fontSize: 11, letterSpacing: 1.65, fontWeight: "700", marginLeft: 5, marginBottom: 12 },
  dayCard: { backgroundColor: "rgba(17,29,38,0.94)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", borderRadius: 25, overflow: "hidden", marginBottom: 22 },
  dayRow: { minHeight: 83, flexDirection: "row", alignItems: "center", paddingHorizontal: 17, paddingVertical: 12, gap: 14 },
  dayIcon: { width: 40, alignItems: "center", justifyContent: "center" },
  dayCopy: { flex: 1, minWidth: 0 },
  dayTitle: { color: C.text, fontSize: 17, fontWeight: "600", letterSpacing: -0.2 },
  daySubtitle: { color: C.faint, fontSize: 13, marginTop: 4 },
  comingSoon: { color: C.faint, fontSize: 9, letterSpacing: 0.8, fontWeight: "800" },
  rowDivider: { height: 1, backgroundColor: C.divider, marginLeft: 17 },
  weekTrailing: { flexDirection: "row", alignItems: "center", gap: 5 },
  weekLink: { color: C.gold, fontSize: 9, letterSpacing: 0.8, fontWeight: "800" },
  verseCard: { backgroundColor: "rgba(17,29,38,0.94)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", borderRadius: 24, paddingHorizontal: 18, paddingTop: 23, paddingBottom: 22, alignItems: "center", marginBottom: 19 },
  verseEyebrow: { color: C.gold, fontSize: 11, fontWeight: "700", letterSpacing: 1.8, marginBottom: 18 },
  verseArabic: { color: C.text, fontSize: 28, lineHeight: 54, textAlign: "center", fontFamily: "serif", writingDirection: "rtl" },
  verseTranslation: { color: "#D1D8D9", fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 13, fontFamily: "Georgia", fontStyle: "italic" },
  verseReference: { color: C.gold, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 14 },
  locationFoot: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 7 },
  locationText: { color: C.faint, fontSize: 10, maxWidth: "65%" },
  changeLocation: { color: C.gold, fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  tabBar: { minHeight: 76, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.09)", backgroundColor: "rgba(8,17,23,0.98)", flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 5, paddingTop: 8, paddingBottom: 6 },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 5, minHeight: 55 },
  tabLabel: { color: C.faint, fontSize: 10, fontWeight: "600" },
  tabLabelActive: { color: C.gold, fontWeight: "700" },
  tabLabelDisabled: { color: "#46545D" },
  pressed: { opacity: 0.68 },
  ringWrap: { width: 72, height: 72, alignItems: "center", justifyContent: "center" },
  ringCenter: { position: "absolute", alignItems: "center", justifyContent: "center" },
  ringValue: { color: C.text, fontSize: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
  ringTotal: { color: C.muted, fontSize: 11, fontWeight: "600" },
});

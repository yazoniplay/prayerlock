import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, ClipPath, Defs, G, Path, Polygon } from "react-native-svg";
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

const BG = "#0A1F1A";
const CARD = "#102A23";
const GOLD = "#DDBB82";
const GOLD_BRIGHT = "#E8C589";
const TEXT = "#F2EBDD";
const MUTED = "#A7B8AD";
const FAINT = "#70877B";
const BORDER = "rgba(221,187,130,0.19)";
const ARCH_PATH = "M0 118 C0 77 44 55 100 39 C158 22 213 8 250 0 C287 8 342 22 400 39 C456 55 500 77 500 118 L500 438 Q500 460 478 460 L22 460 Q0 460 0 438 Z";

const PRAYER_ICONS = {
  Fajr: "partly-sunny-outline",
  Dhuhr: "sunny-outline",
  Asr: "partly-sunny-outline",
  Maghrib: "cloudy-night-outline",
  Isha: "moon-outline",
} as const;

function prayerArabic(name: string) {
  switch (name) {
    case "Fajr": return "الفجر";
    case "Dhuhr": return "الظهر";
    case "Asr": return "العصر";
    case "Maghrib": return "المغرب";
    case "Isha": return "العشاء";
    default: return "";
  }
}

function clockTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function countdown(target: Date, now: Date) {
  const total = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function todayLabel(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function GeometricArch() {
  const tiles = Array.from({ length: 30 }, (_, index) => ({
    x: (index % 5) * 100,
    y: Math.floor(index / 5) * 100,
  }));
  const points = "50,5 57,32 82,18 68,43 95,50 68,57 82,82 57,68 50,95 43,68 18,82 32,57 5,50 32,43 18,18 43,32";
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 500 460" preserveAspectRatio="none">
      <Defs>
        <ClipPath id="prayerlock-arch-clip">
          <Path d={ARCH_PATH} />
        </ClipPath>
      </Defs>
      <Path d={ARCH_PATH} fill={CARD} stroke={GOLD} strokeWidth={1.8} />
      <G clipPath="url(#prayerlock-arch-clip)">
        {tiles.map((tile, index) => (
          <Polygon
            key={index}
            points={points}
            transform={`translate(${tile.x} ${tile.y})`}
            fill="none"
            stroke={GOLD}
            strokeWidth={1.15}
            strokeOpacity={0.12}
          />
        ))}
        <Path d="M250 0 V460 M0 230 H500" stroke={GOLD} strokeWidth={0.7} strokeOpacity={0.045} />
      </G>
    </Svg>
  );
}

function ProgressRing({ value }: { value: number }) {
  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  const progress = (Math.max(0, Math.min(5, value)) / 5) * circumference;
  return (
    <View style={styles.ringWrap}>
      <Svg width={94} height={94} viewBox="0 0 94 94">
        <Circle cx="47" cy="47" r={radius} stroke="rgba(221,187,130,0.16)" strokeWidth="5" fill="none" />
        <Circle
          cx="47"
          cy="47"
          r={radius}
          stroke={GOLD}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${progress} ${circumference}`}
          rotation="-90"
          origin="47, 47"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringValue}>{value}<Text style={styles.ringTotal}>/5</Text></Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [preferences, setPreferences] = useState<PrayerPreferences | null>(null);
  const [todayLog, setTodayLog] = useState<PrayerLog>({ date: "", completed: [] });
  const [history, setHistory] = useState<PrayerLog[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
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
  const prayerTimeByName = useMemo(() => {
    const result = new Map<string, Date>();
    prayerRows.forEach((row) => { if (row.isPrayer) result.set(row.name, row.time); });
    return result;
  }, [prayerRows]);

  const navigate = (path: "/prayer-times" | "/track-improve" | "/settings") => {
    setMenuOpen(false);
    router.push(path);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor={BG} />
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={() => setMenuOpen(true)}
            hitSlop={12}
            style={styles.topIcon}
          >
            <Ionicons name="menu-outline" size={27} color={TEXT} />
          </Pressable>
          <Text style={styles.brand}>PrayerLock</Text>
          <View style={styles.topSpacer} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications are not available yet"
            disabled
            style={[styles.topIcon, styles.disabledIcon]}
          >
            <Ionicons name="notifications-outline" size={22} color={MUTED} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.dateLine}>
            <Text style={styles.dateText}>{todayLabel(now)}</Text>
            <View style={styles.locationPill}>
              <Ionicons name="location-outline" size={12} color={GOLD} />
              <Text numberOfLines={1} style={styles.locationText}>
                {preferences?.area || "Location not set"}
              </Text>
            </View>
          </View>

          <View style={styles.hero}>
            <GeometricArch />
            <View style={styles.heroContent}>
              <Ionicons name="moon-outline" size={27} color={GOLD_BRIGHT} />
              <Text style={styles.greeting}>Assalamu Alaikum</Text>
              <Text style={styles.greetingSub}>May Allah accept our prayers</Text>

              <View style={styles.heroRule} />
              <Text style={styles.nextLabel}>NEXT PRAYER</Text>
              {nextPrayer ? (
                <>
                  <Text style={styles.nextPrayerArabic}>{prayerArabic(nextPrayer.name)}</Text>
                  <Text style={styles.nextPrayerName}>{nextPrayer.name}</Text>
                  <Text style={styles.countdownLabel}>TIME REMAINING</Text>
                  <Text style={styles.countdownValue}>{countdown(nextPrayer.time, now)}</Text>
                  <Text style={styles.exactTime}>Prayer time · {clockTime(nextPrayer.time)}</Text>
                </>
              ) : (
                <>
                  <Text style={styles.setupHeading}>Set your prayer times</Text>
                  <Text style={styles.setupBody}>
                    Choose your location and calculation method to see your next salah and live countdown.
                  </Text>
                  <Pressable style={styles.setupButton} onPress={() => navigate("/prayer-times")}>
                    <Text style={styles.setupButtonText}>SET UP PRAYER TIMES</Text>
                    <Ionicons name="arrow-forward" size={15} color={BG} />
                  </Pressable>
                </>
              )}
            </View>
          </View>

          <View style={styles.prayerStrip}>
            {PRAYER_NAMES.map((name) => {
              const active = nextPrayer?.name === name;
              const time = nextPrayer?.name === name ? nextPrayer.time : prayerTimeByName.get(name);
              return (
                <View key={name} style={[styles.prayerMiniCard, active && styles.prayerMiniCardActive]}>
                  <Ionicons
                    name={PRAYER_ICONS[name]}
                    size={18}
                    color={active ? BG : GOLD}
                  />
                  <Text numberOfLines={1} style={[styles.prayerMiniName, active && styles.prayerMiniNameActive]}>
                    {name}
                  </Text>
                  <Text style={[styles.prayerMiniTime, active && styles.prayerMiniTimeActive]}>
                    {time ? clockTime(time) : "--:--"}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>TODAY'S PROGRESS</Text>
              <View style={styles.statContent}>
                <ProgressRing value={completed} />
                <View style={styles.statCopy}>
                  <Text style={styles.statMain}>{loading ? "—" : `${completed}/5`}</Text>
                  <Text style={styles.statCaption}>prayers logged</Text>
                </View>
              </View>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>CURRENT STREAK</Text>
              <View style={styles.streakContent}>
                <Ionicons name="flame-outline" size={28} color={GOLD} />
                <Text style={styles.streakNumber}>{loading ? "—" : streak}</Text>
                <Text style={styles.streakDays}>days</Text>
              </View>
              <Text style={styles.statCaption}>Full days with all five prayers</Text>
            </View>
          </View>

          <View style={styles.quoteCard}>
            <Ionicons name="book-outline" size={17} color={GOLD} />
            <Text style={styles.quoteText}>
              “And establish prayer and give zakah and bow with those who bow.”
            </Text>
            <Text style={styles.quoteReference}>QURAN 2:43 · SAHIH INTERNATIONAL</Text>
          </View>
        </ScrollView>

        <View style={styles.tabBar}>
          <TabItem icon="home" label="Home" active onPress={() => router.replace("/")} />
          <TabItem icon="book-outline" label="Quran" disabled onPress={() => undefined} />
          <TabItem icon="stats-chart-outline" label="Stats" onPress={() => navigate("/track-improve")} />
          <TabItem icon="time-outline" label="History" onPress={() => navigate("/track-improve")} />
          <TabItem icon="person-outline" label="Profile" onPress={() => navigate("/settings")} />
        </View>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.scrim} onPress={() => setMenuOpen(false)} />
          <View style={styles.menuSheet}>
            <View style={styles.menuHeading}>
              <View>
                <Text style={styles.menuTitle}>PrayerLock</Text>
                <Text style={styles.menuSubtitle}>YOUR SPACE FOR SALAH</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => setMenuOpen(false)} style={styles.closeButton}>
                <Ionicons name="close" size={21} color={TEXT} />
              </Pressable>
            </View>
            <MenuItem icon="time-outline" label="Prayer times" onPress={() => navigate("/prayer-times")} />
            <MenuItem icon="checkmark-circle-outline" label="Track & improve" onPress={() => navigate("/track-improve")} />
            <MenuItem icon="settings-outline" label="Settings" onPress={() => navigate("/settings")} />
            <Text style={styles.menuFootnote}>Quran and notifications will appear here when those features are available.</Text>
          </View>
        </View>
      </Modal>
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
      style={styles.tabItem}
    >
      <Ionicons name={icon} size={21} color={active ? GOLD : disabled ? "#53665C" : MUTED} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive, disabled && styles.tabLabelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

function MenuItem({ icon, label, onPress }: { icon: ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.menuItem}>
      <View style={styles.menuItemIcon}><Ionicons name={icon} size={19} color={GOLD} /></View>
      <Text style={styles.menuItemText}>{label}</Text>
      <Ionicons name="chevron-forward" size={17} color={FAINT} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  screen: { flex: 1, backgroundColor: BG, width: "100%", maxWidth: 560, alignSelf: "center" },
  topBar: { height: 48, paddingHorizontal: 19, flexDirection: "row", alignItems: "center", gap: 12 },
  topIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  disabledIcon: { opacity: 0.72 },
  brand: { color: TEXT, fontSize: 16, fontWeight: "700", letterSpacing: 0.1 },
  topSpacer: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 7, paddingBottom: 18, gap: 13 },
  dateLine: { minHeight: 25, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  dateText: { color: MUTED, fontSize: 11, fontWeight: "500" },
  locationPill: { flexDirection: "row", alignItems: "center", gap: 4, maxWidth: "48%" },
  locationText: { color: FAINT, fontSize: 10 },
  hero: { height: 460, width: "100%", position: "relative", alignItems: "center" },
  heroContent: { width: "100%", alignItems: "center", paddingHorizontal: 24, paddingTop: 32 },
  greeting: { color: TEXT, fontSize: 23, fontWeight: "700", marginTop: 9, letterSpacing: -0.4 },
  greetingSub: { color: MUTED, fontSize: 11, marginTop: 5, letterSpacing: 0.1 },
  heroRule: { width: 48, height: 1, backgroundColor: "rgba(221,187,130,0.55)", marginTop: 20, marginBottom: 14 },
  nextLabel: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 2 },
  nextPrayerArabic: { color: GOLD_BRIGHT, fontSize: 18, marginTop: 7, fontFamily: "Noto Naskh Arabic" },
  nextPrayerName: { color: TEXT, fontSize: 33, lineHeight: 39, fontWeight: "800", marginTop: 1, letterSpacing: -0.7 },
  countdownLabel: { color: MUTED, fontSize: 8, fontWeight: "800", letterSpacing: 1.8, marginTop: 14 },
  countdownValue: { color: GOLD_BRIGHT, fontSize: 37, lineHeight: 46, fontWeight: "700", fontVariant: ["tabular-nums"], letterSpacing: 1.4, marginTop: 3 },
  exactTime: { color: MUTED, fontSize: 11, marginTop: 5 },
  setupHeading: { color: TEXT, fontSize: 23, fontWeight: "700", marginTop: 21, textAlign: "center" },
  setupBody: { color: MUTED, fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 8, maxWidth: 275 },
  setupButton: { backgroundColor: GOLD, minHeight: 43, paddingHorizontal: 17, borderRadius: 22, flexDirection: "row", alignItems: "center", gap: 9, marginTop: 17 },
  setupButtonText: { color: BG, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  prayerStrip: { flexDirection: "row", gap: 6, width: "100%" },
  prayerMiniCard: { flex: 1, minWidth: 0, minHeight: 86, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: CARD, alignItems: "center", justifyContent: "center", paddingHorizontal: 2, paddingVertical: 9, gap: 5 },
  prayerMiniCardActive: { backgroundColor: GOLD, borderColor: GOLD },
  prayerMiniName: { color: TEXT, fontSize: 10, fontWeight: "700" },
  prayerMiniNameActive: { color: BG },
  prayerMiniTime: { color: MUTED, fontSize: 9, fontVariant: ["tabular-nums"] },
  prayerMiniTimeActive: { color: "#34483C", fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, minWidth: 0, minHeight: 145, borderRadius: 15, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, padding: 12 },
  statTitle: { color: MUTED, fontSize: 8, fontWeight: "800", letterSpacing: 1.05 },
  statContent: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  ringWrap: { width: 94, height: 94, alignItems: "center", justifyContent: "center" },
  ringCenter: { position: "absolute", alignItems: "center", justifyContent: "center" },
  ringValue: { color: TEXT, fontSize: 20, fontWeight: "800", fontVariant: ["tabular-nums"] },
  ringTotal: { color: MUTED, fontSize: 11, fontWeight: "600" },
  statCopy: { flex: 1, alignItems: "center" },
  statMain: { color: TEXT, fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"] },
  statCaption: { color: FAINT, fontSize: 9, lineHeight: 14, marginTop: 5 },
  streakContent: { flex: 1, justifyContent: "center", alignItems: "center", marginTop: 5 },
  streakNumber: { color: TEXT, fontSize: 40, lineHeight: 47, fontWeight: "800", fontVariant: ["tabular-nums"], marginTop: 3 },
  streakDays: { color: GOLD, fontSize: 11, fontWeight: "700", marginTop: -1 },
  quoteCard: { minHeight: 112, borderWidth: 1, borderColor: BORDER, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 15, alignItems: "center", justifyContent: "center", gap: 9, backgroundColor: "rgba(16,42,35,0.28)" },
  quoteText: { color: TEXT, fontSize: 14, lineHeight: 22, textAlign: "center", fontStyle: "italic", fontFamily: "Georgia" },
  quoteReference: { color: GOLD, fontSize: 8, fontWeight: "800", letterSpacing: 1.1, textAlign: "center" },
  tabBar: { minHeight: 65, borderTopWidth: 1, borderTopColor: BORDER, backgroundColor: "#0D241E", flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 5, paddingTop: 7, paddingBottom: 4 },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, minHeight: 49 },
  tabLabel: { color: MUTED, fontSize: 9, fontWeight: "600" },
  tabLabelActive: { color: GOLD, fontWeight: "800" },
  tabLabelDisabled: { color: "#53665C" },
  modalRoot: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.28)" },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.48)" },
  menuSheet: { backgroundColor: "#102A23", borderTopLeftRadius: 23, borderTopRightRadius: 23, borderWidth: 1, borderColor: BORDER, paddingHorizontal: 20, paddingTop: 21, paddingBottom: 35, gap: 5 },
  menuHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  menuTitle: { color: TEXT, fontSize: 19, fontWeight: "800" },
  menuSubtitle: { color: FAINT, fontSize: 8, fontWeight: "800", letterSpacing: 1.2, marginTop: 4 },
  closeButton: { width: 35, height: 35, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#18382D" },
  menuItem: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: BORDER },
  menuItemIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: "rgba(221,187,130,0.10)", alignItems: "center", justifyContent: "center" },
  menuItemText: { flex: 1, color: TEXT, fontSize: 13, fontWeight: "600" },
  menuFootnote: { color: FAINT, fontSize: 10, lineHeight: 16, marginTop: 13 },
});

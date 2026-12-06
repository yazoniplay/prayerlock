import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useFocusEffect } from "expo-router";
import { getPrayerSchedule, type PrayerScheduleEntry } from "../lib/prayer-times";
import { loadPrayerPreferences, type PrayerPreferences } from "../lib/prayer-preferences";
import { getPrayerLog, type PrayerLog } from "../lib/prayer-tracking";

const C = {
  night: "#061713",
  deep: "#09251E",
  emerald: "#103D30",
  jade: "#2D8061",
  mint: "#B7E4CF",
  paleMint: "#E2F3E9",
  gold: "#E3C58A",
  ivory: "#F8F5EC",
  muted: "#A6BDB0",
  line: "rgba(224, 245, 232, 0.14)",
};

function formatPrayerTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatPrayerCountdown(milliseconds: number) {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, "0")}m`
    : `${minutes}m`;
}

function useMotionPreference() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => subscription.remove();
  }, []);
  return reduced;
}

function useEntrance(delay: number, reduced: boolean) {
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration: 720,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, reduced]);
  return {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [22, 0],
        }),
      },
    ],
  };
}

function MotionSection({
  delay,
  reduced,
  children,
  style,
}: {
  delay: number;
  reduced: boolean;
  children: React.ReactNode;
  style?: object;
}) {
  const entrance = useEntrance(delay, reduced);
  return <Animated.View style={[entrance, style]}>{children}</Animated.View>;
}

function TactilePressable({
  children,
  style,
  disabled,
  onPress,
  accessibilityLabel,
}: PressableProps & { children: React.ReactNode; style?: object }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useMotionPreference();

  const pressIn = () => {
    if (reduced || disabled) return;
    Animated.spring(scale, {
      toValue: 0.975,
      speed: 28,
      bounciness: 5,
      useNativeDriver: true,
    }).start();
  };
  const pressOut = () => {
    if (reduced || disabled) return;
    Animated.spring(scale, {
      toValue: 1,
      speed: 22,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={style as PressableProps["style"]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

const WEB_GLASS_FILTER =
  Platform.OS === "web"
    ? ({
        backdropFilter: "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
      } as any)
    : undefined;

function GlassSurface({
  children,
  style,
  tintColor = "rgba(18,38,30,0.34)",
}: {
  children: React.ReactNode;
  style?: object;
  tintColor?: string;
}) {
  return (
    <View style={[styles.surfaceFrame, style]}>
      <BlurView
        intensity={Platform.OS === "web" ? 32 : 72}
        tint="dark"
        style={[StyleSheet.absoluteFillObject, WEB_GLASS_FILTER]}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { backgroundColor: tintColor }]}
      />
      <View pointerEvents="none" style={styles.surfaceInnerGlow} />
      {children}
    </View>
  );
}

function GlassInset({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  const radius = StyleSheet.flatten(style as any)?.borderRadius ?? 18;
  const innerRadius = typeof radius === "number" ? Math.max(0, radius - 1) : radius;
  return (
    <View style={[styles.insetFrame, { borderRadius: radius }]}>
      <View style={[styles.insetBorderClip, { borderRadius: radius }]}>
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(255,255,255,0.32)",
            "rgba(255,255,255,0.09)",
            "rgba(255,255,255,0.025)",
            "rgba(255,255,255,0.12)",
          ]}
          locations={[0, 0.35, 0.7, 1]}
          start={{ x: 0.08, y: 0 }}
          end={{ x: 0.92, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.glassInset, { borderRadius: innerRadius }, style]}>
          <BlurView
            intensity={Platform.OS === "web" ? 32 : 60}
            tint="dark"
            style={[StyleSheet.absoluteFill, WEB_GLASS_FILTER]}
          />
          <View pointerEvents="none" style={styles.insetTint} />
          <View pointerEvents="none" style={styles.insetInnerGlow} />
          {children}
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const reduced = useMotionPreference();
  const [showInfo, setShowInfo] = useState(false);
  const [prayerPreferences, setPrayerPreferences] = useState<PrayerPreferences | null>(null);
  const [todayPrayerLog, setTodayPrayerLog] = useState<PrayerLog>({ date: "", completed: [] });
  const [prayerNow, setPrayerNow] = useState(new Date());
  const ambient = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([loadPrayerPreferences(), getPrayerLog()])
        .then(([saved, log]) => {
          if (!active) return;
          setPrayerPreferences(saved);
          setTodayPrayerLog(log);
        })
        .catch(() => {
          if (!active) return;
          setPrayerPreferences(null);
          setTodayPrayerLog({ date: "", completed: [] });
        });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    const interval = setInterval(() => setPrayerNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const dashboardPrayerRows = useMemo<PrayerScheduleEntry[]>(() => {
    if (!prayerPreferences) return [];
    try {
      return getPrayerSchedule(
        prayerPreferences.latitude,
        prayerPreferences.longitude,
        prayerNow,
        prayerPreferences.method,
        prayerPreferences.madhab,
        prayerPreferences.highLatitude,
      );
    } catch {
      return [];
    }
  }, [prayerPreferences, prayerNow]);

  const dashboardNextPrayer = useMemo(() => {
    const next = dashboardPrayerRows.find(
      (row) => row.isPrayer && row.time.getTime() > prayerNow.getTime(),
    );
    if (next) return next;
    if (!prayerPreferences) return null;
    try {
      const tomorrow = new Date(
        prayerNow.getFullYear(),
        prayerNow.getMonth(),
        prayerNow.getDate() + 1,
      );
      return getPrayerSchedule(
        prayerPreferences.latitude,
        prayerPreferences.longitude,
        tomorrow,
        prayerPreferences.method,
        prayerPreferences.madhab,
        prayerPreferences.highLatitude,
      ).find((row) => row.name === "Fajr") ?? null;
    } catch {
      return null;
    }
  }, [dashboardPrayerRows, prayerNow, prayerPreferences]);

  useEffect(() => {
    if (reduced) {
      ambient.setValue(0);
      return;
    }
    const drift = Animated.loop(
      Animated.sequence([
        Animated.timing(ambient, {
          toValue: 1,
          duration: 26000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ambient, {
          toValue: 0,
          duration: 26000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    drift.start();
    return () => drift.stop();
  }, [ambient, reduced]);

  const ambientTop = {
    transform: [
      { translateX: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, 72] }) },
      { translateY: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, 36] }) },
    ],
  };
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[C.emerald, C.deep, C.night, "#04100D"]}
        locations={[0, 0.28, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View pointerEvents="none" style={[styles.ambientGlowTop, ambientTop]} />
      <Animated.View pointerEvents="none" style={[styles.ambientGlowGold, ambientTop]} />
      <View pointerEvents="none" style={styles.ambientGlowCenter} />
      <View pointerEvents="none" style={styles.ambientGlowWarmCenter} />
      <View pointerEvents="none" style={styles.ambientGlowTeal} />
      <View pointerEvents="none" style={styles.ambientNoise} />

      <View style={styles.page}>
        <MotionSection delay={40} reduced={reduced}>
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={styles.brandMark}>
                <LinearGradient
                  colors={["#E8D19C", "#A9844D"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.brandMarkGradient}
                >
                  <Ionicons name="moon" size={19} color="#17372A" />
                </LinearGradient>
              </View>
              <View>
                <Text style={styles.brandName}>PrayerLock</Text>
                <Text style={styles.brandTagline}>A MOMENT FOR WHAT MATTERS</Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <GlassInset style={styles.headerBadge}>
                <View style={styles.headerBadgeDot} />
                <Text style={styles.headerBadgeText}>BETA EXPERIENCE</Text>
              </GlassInset>
              <TactilePressable
                accessibilityLabel="About PrayerLock"
                onPress={() => setShowInfo(true)}
              >
                <GlassInset style={styles.headerInfoGlass}>
                  <Ionicons name="information-outline" size={17} color={C.ivory} />
                </GlassInset>
              </TactilePressable>
            </View>
          </View>
        </MotionSection>

        <ScrollView
          style={styles.scrollViewport}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <MotionSection delay={120} reduced={reduced}>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>YOUR SPACE FOR SALAH</Text>
              <Text style={styles.greeting}>Assalamu alaikum.</Text>
              <Text style={styles.subtitle}>
                A little more presence. A little less distraction.
              </Text>
            </View>
          </MotionSection>

          <MotionSection delay={210} reduced={reduced}>
            <Link href="/track-improve" asChild>
              <Pressable accessibilityRole="button" accessibilityLabel="Open today's prayer progress" style={styles.dailyProgressPressable}>
                <GlassSurface style={styles.dailyProgressPanel}>
                  <View style={styles.dailyProgressTop}>
                    <View>
                      <Text style={styles.dailyProgressKicker}>YOUR DAILY PRACTICE</Text>
                      <Text style={styles.dailyProgressTitle}>Today's progress</Text>
                    </View>
                    <View style={styles.dailyProgressCount}>
                      <Text style={styles.dailyProgressNumber}>{todayPrayerLog.completed.length}</Text>
                      <Text style={styles.dailyProgressTotal}>/ 5</Text>
                    </View>
                  </View>
                  <View style={styles.dailyProgressTrack}>
                    <View style={[styles.dailyProgressFill, { width: `${todayPrayerLog.completed.length * 20}%` }]} />
                  </View>
                  <View style={styles.dailyProgressBottom}>
                    <Text style={styles.dailyProgressHint}>
                      {todayPrayerLog.completed.length === 0
                        ? "Your prayer record starts with your first check-in."
                        : todayPrayerLog.completed.length === 5
                          ? "All five prayers logged for today."
                          : `${5 - todayPrayerLog.completed.length} prayers left to log today.`}
                    </Text>
                    <View style={styles.dailyProgressAction}>
                      <Text style={styles.dailyProgressActionText}>TRACK</Text>
                      <Ionicons name="arrow-forward" size={12} color={C.mint} />
                    </View>
                  </View>
                </GlassSurface>
              </Pressable>
            </Link>
          </MotionSection>

          <MotionSection delay={300} reduced={reduced}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionKicker}>STAY CONNECTED</Text>
                <Text style={styles.sectionTitle}>Your prayer times</Text>
              </View>
              <Link href="/prayer-times" asChild>
                <Pressable accessibilityRole="button" accessibilityLabel="Set up prayer times">
                  <GlassInset style={styles.locationChip}>
                    <Ionicons name="location-outline" size={14} color={C.mint} />
                    <Text style={styles.locationChipText}>{prayerPreferences ? "EDIT TIMES" : "SET UP TIMES"}</Text>
                  </GlassInset>
                </Pressable>
              </Link>
            </View>

            <GlassSurface style={styles.prayerPanel}>
              {prayerPreferences && dashboardPrayerRows.length > 0 ? (
                <>
                  <View style={styles.dashboardLocationRow}>
                    <View style={styles.dashboardLocationCopy}>
                      <Ionicons name="location-outline" size={13} color={C.mint} />
                      <Text style={styles.dashboardLocationText} numberOfLines={1}>
                        {prayerPreferences.area}
                      </Text>
                    </View>
                    <Link href="/prayer-times" asChild>
                      <Pressable accessibilityRole="button" accessibilityLabel="Manage prayer time settings" style={styles.manageTimesButton}>
                        <Ionicons name="options-outline" size={15} color={C.mint} />
                        <Text style={styles.manageTimesText}>MANAGE</Text>
                      </Pressable>
                    </Link>
                  </View>

                  {dashboardNextPrayer ? (
                    <View style={styles.dashboardNextCard}>
                      <View>
                        <Text style={styles.dashboardNextEyebrow}>UP NEXT</Text>
                        <Text style={styles.dashboardNextName}>{dashboardNextPrayer.name}</Text>
                        <Text style={styles.dashboardNextTime}>{formatPrayerTime(dashboardNextPrayer.time)}</Text>
                      </View>
                      <View style={styles.dashboardCountdownWrap}>
                        <Ionicons name="hourglass-outline" size={16} color={C.gold} />
                        <Text style={styles.dashboardCountdown}>
                          {formatPrayerCountdown(dashboardNextPrayer.time.getTime() - prayerNow.getTime())}
                        </Text>
                        <Text style={styles.dashboardCountdownCaption}>remaining</Text>
                      </View>
                    </View>
                  ) : null}

                  <View style={styles.prayerPanelDivider} />
                  <View style={styles.dashboardPrayerList}>
                    {dashboardPrayerRows.map((row) => {
                      const isNext = row.isPrayer && dashboardNextPrayer?.name === row.name &&
                        dashboardNextPrayer.time.toDateString() === prayerNow.toDateString();
                      return (
                        <View key={row.name} style={[styles.dashboardPrayerRow, isNext && styles.dashboardPrayerRowActive]}>
                          <View style={styles.dashboardPrayerNameWrap}>
                            <View style={[styles.dashboardPrayerDot, !row.isPrayer && styles.dashboardSunriseDot]} />
                            <Text style={[styles.dashboardPrayerName, isNext && styles.dashboardPrayerNameActive]}>{row.name}</Text>
                          </View>
                          <Text style={[styles.dashboardPrayerTime, isNext && styles.dashboardPrayerNameActive]}>
                            {formatPrayerTime(row.time)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                  <Text style={styles.dashboardMethodNote}>
                    {prayerPreferences.method === "mwl" ? "Muslim World League" :
                      prayerPreferences.method === "egyptian" ? "Egyptian" :
                      prayerPreferences.method === "ummAlQura" ? "Umm al-Qura" :
                      prayerPreferences.method === "karachi" ? "Karachi" :
                      prayerPreferences.method === "northAmerica" ? "North America" : "Türkiye"}
                    {" · "}{prayerPreferences.madhab === "hanafi" ? "Hanafi" : "Shafi'i"}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.prayerPanelTop}>
                    <GlassInset style={styles.prayerIconLarge}>
                      <Ionicons name="time-outline" size={23} color={C.gold} />
                    </GlassInset>
                    <View style={styles.prayerPanelCopy}>
                      <Text style={styles.prayerPanelTitle}>A schedule made for you</Text>
                      <Text style={styles.prayerPanelDescription}>
                        Connect your location and choose the calculation settings used by your local mosque.
                      </Text>
                    </View>
                  </View>
                  <View style={styles.prayerPanelDivider} />
                  <View style={styles.prayerEmptyState}>
                    <GlassInset style={styles.prayerEmptyIcon}>
                      <Ionicons name="navigate-outline" size={17} color={C.mint} />
                    </GlassInset>
                    <Text style={styles.prayerEmptyText}>
                      Accurate prayer times are not configured yet.
                    </Text>
                  </View>
                  <Link href="/prayer-times" asChild>
                    <Pressable accessibilityRole="button" style={styles.setupNotice}>
                      <Ionicons name="navigate-outline" size={14} color={C.mint} />
                      <Text style={[styles.setupNoticeText, { color: C.mint, fontWeight: "700" }]}>
                        Configure your prayer times
                      </Text>
                      <Ionicons name="arrow-forward" size={13} color={C.mint} />
                    </Pressable>
                  </Link>
                  <View style={styles.setupNotice}>
                    <Ionicons name="shield-checkmark-outline" size={14} color={C.muted} />
                    <Text style={styles.setupNoticeText}>
                      Location is requested only while the app is in use.
                    </Text>
                  </View>
                </>
              )}
            </GlassSurface>
          </MotionSection>

          {prayerPreferences ? (
            <MotionSection delay={390} reduced={reduced}>
              <View style={styles.sectionHeadingRow}>
                <View>
                  <Text style={styles.sectionKicker}>PERSONALISE YOUR SCHEDULE</Text>
                  <Text style={styles.sectionTitle}>Prayer settings</Text>
                </View>
                <Link href="/prayer-times" asChild>
                  <Pressable accessibilityRole="button" accessibilityLabel="Edit prayer settings">
                    <GlassInset style={styles.locationChip}>
                      <Ionicons name="create-outline" size={14} color={C.mint} />
                      <Text style={styles.locationChipText}>EDIT</Text>
                    </GlassInset>
                  </Pressable>
                </Link>
              </View>
              <GlassSurface style={styles.settingsSummaryPanel}>
                <View style={styles.settingsSummaryRow}>
                  <GlassInset style={styles.settingsSummaryIcon}>
                    <Ionicons name="location-outline" size={17} color={C.mint} />
                  </GlassInset>
                  <View style={styles.settingsSummaryCopy}>
                    <Text style={styles.settingsSummaryLabel}>CALCULATION LOCATION</Text>
                    <Text style={styles.settingsSummaryValue} numberOfLines={2}>{prayerPreferences.area}</Text>
                  </View>
                </View>
                <View style={styles.settingsSummaryDivider} />
                <View style={styles.settingsSummaryGrid}>
                  <View style={styles.settingsSummaryItem}>
                    <Text style={styles.settingsSummaryLabel}>METHOD</Text>
                    <Text style={styles.settingsSummaryValue}>
                      {prayerPreferences.method === "mwl" ? "Muslim World League" :
                        prayerPreferences.method === "egyptian" ? "Egyptian" :
                        prayerPreferences.method === "ummAlQura" ? "Umm al-Qura" :
                        prayerPreferences.method === "karachi" ? "Karachi" :
                        prayerPreferences.method === "northAmerica" ? "North America" : "Türkiye"}
                    </Text>
                  </View>
                  <View style={styles.settingsSummaryItem}>
                    <Text style={styles.settingsSummaryLabel}>ASR</Text>
                    <Text style={styles.settingsSummaryValue}>{prayerPreferences.madhab === "hanafi" ? "Hanafi" : "Shafi'i"}</Text>
                  </View>
                  <View style={styles.settingsSummaryItem}>
                    <Text style={styles.settingsSummaryLabel}>HIGH-LATITUDE RULE</Text>
                    <Text style={styles.settingsSummaryValue}>
                      {prayerPreferences.highLatitude === "middleOfTheNight" ? "Middle of the night" :
                        prayerPreferences.highLatitude === "seventhOfTheNight" ? "One seventh of the night" : "Twilight angle"}
                    </Text>
                  </View>
                </View>
              </GlassSurface>
            </MotionSection>
          ) : null}

          <MotionSection delay={540} reduced={reduced}>
            <View style={styles.footer}>
              <View style={styles.footerRule} />
              <Text style={styles.footerArabic}>بِسْمِ اللَّهِ</Text>
              <Text style={styles.footerCaption}>PRAYERLOCK · MADE WITH INTENTION</Text>
            </View>
          </MotionSection>
        </ScrollView>
      </View>

      {showInfo ? (
        <View style={styles.infoOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close information"
            onPress={() => setShowInfo(false)}
            style={StyleSheet.absoluteFill}
          />
          <GlassSurface style={styles.infoCard}>
            <GlassInset style={styles.infoIcon}>
              <Ionicons name="information-circle-outline" size={22} color={C.gold} />
            </GlassInset>
            <Text style={styles.infoTitle}>PrayerLock is being built.</Text>
            <Text style={styles.infoBody}>
              We are not showing estimated prayer times or sample Quran
              content. Accurate religious data and safe device controls come
              before launch.
            </Text>
            <TactilePressable
              onPress={() => setShowInfo(false)}
              style={styles.infoButton}
            >
              <GlassInset style={styles.infoButtonGlass}>
                <Text style={styles.infoButtonText}>Understood</Text>
              </GlassInset>
            </TactilePressable>
          </GlassSurface>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.night },
  page: { flex: 1, width: "100%", maxWidth: 820, alignSelf: "center" },
  scrollViewport: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 44 },
  header: {
    minHeight: 72,
    marginHorizontal: 8,
    marginTop: 8,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "rgba(18,38,30,0.30)",
    borderWidth: 1,
    borderColor: "rgba(230,246,235,0.10)",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: {
    width: 42, height: 42, borderRadius: 15, padding: 1,
    backgroundColor: "rgba(227,197,138,0.45)",
  },
  brandMarkGradient: { flex: 1, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  brandName: { color: C.ivory, fontSize: 18, fontWeight: "700", letterSpacing: 0.1 },
  brandTagline: { color: "#A6BDAF", fontSize: 8, letterSpacing: 1.65, marginTop: 4, fontWeight: "600" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 9 },
  headerInfoGlass: {
    width: 40, height: 40, borderRadius: 9999,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  headerBadge: {
    flexDirection: "row", alignItems: "center", gap: 7,
    backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 9999,
    paddingHorizontal: 10, paddingVertical: 7,
  },
  headerBadgeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  headerBadgeText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  intro: { marginTop: 12, marginBottom: 23 },
  eyebrow: { color: C.gold, fontSize: 9, fontWeight: "700", letterSpacing: 2.2, marginBottom: 9 },
  greeting: { color: C.ivory, fontSize: 31, fontWeight: "600", letterSpacing: -1.05 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 8, lineHeight: 20 },
  surfaceFrame: {
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  surfaceInnerGlow: {
    position: "absolute", top: 0, left: 1, right: 1, height: 1,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  insetFrame: {
    shadowColor: "#000000", shadowOpacity: 0.24, shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 }, elevation: 5,
  },
  insetBorderClip: {
    overflow: "hidden", padding: 1,
  },
  glassInset: {
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  insetTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  insetInnerGlow: {
    position: "absolute", top: 0, left: 1, right: 1, height: 1,
    backgroundColor: "rgba(255,255,255,0.19)",
  },
  ambientNoise: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.02,
    ...(Platform.OS === "web" ? {
      backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")",
      backgroundSize: "180px 180px",
      mixBlendMode: "soft-light",
    } as any : {}),
  },
  hero: { minHeight: 340, padding: 23, marginBottom: 31, borderRadius: 28 },

  heroTopline: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroEyebrow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroEyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.mint },
  heroEyebrowText: { color: C.mint, fontSize: 8, letterSpacing: 1.55, fontWeight: "700" },
  heroCopy: { marginTop: 43, maxWidth: 470 },
  heroArabic: { color: C.gold, fontSize: 31, lineHeight: 48, textAlign: "left", marginBottom: 11 },
  heroTitle: { color: C.ivory, fontSize: 27, lineHeight: 34, fontWeight: "600", letterSpacing: -0.75, maxWidth: 330 },
  heroDescription: { color: "#C0D4C8", fontSize: 12, lineHeight: 20, marginTop: 10, maxWidth: 390 },
  heroFoot: {
    marginTop: 25, paddingTop: 15, borderTopWidth: 1, borderTopColor: "rgba(222,244,230,0.19)",
    flexDirection: "row", alignItems: "center", gap: 10,
  },
  heroFootIcon: { width: 30, height: 30, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.06)" },
  heroFootText: { color: "#B7CBBE", fontSize: 10 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 13 },
  sectionKicker: { color: C.gold, fontSize: 8, letterSpacing: 1.8, fontWeight: "700", marginBottom: 5 },
  sectionTitle: { color: C.ivory, fontSize: 19, fontWeight: "600", letterSpacing: -0.35 },
  locationChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 9999, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: "rgba(255,255,255,0.06)" },
  locationChipText: { color: C.mint, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  dailyProgressPressable: { marginBottom: 25 },
  dailyProgressPanel: { padding: 17, borderRadius: 23 },
  dailyProgressTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dailyProgressKicker: { color: C.gold, fontSize: 8, letterSpacing: 1.55, fontWeight: "800" },
  dailyProgressTitle: { color: C.ivory, fontSize: 16, fontWeight: "600", marginTop: 5 },
  dailyProgressCount: { flexDirection: "row", alignItems: "baseline" },
  dailyProgressNumber: { color: C.ivory, fontSize: 25, fontWeight: "700", fontVariant: ["tabular-nums"] },
  dailyProgressTotal: { color: C.muted, fontSize: 11, marginLeft: 2 },
  dailyProgressTrack: { height: 6, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.09)", overflow: "hidden", marginTop: 15 },
  dailyProgressFill: { height: "100%", borderRadius: 4, backgroundColor: C.mint },
  dailyProgressBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 11 },
  dailyProgressHint: { color: C.muted, fontSize: 9, lineHeight: 14, flex: 1 },
  dailyProgressAction: { flexDirection: "row", alignItems: "center", gap: 5 },
  dailyProgressActionText: { color: C.mint, fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  prayerPanel: { padding: 18, marginBottom: 30 },
  dashboardLocationRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  dashboardLocationCopy: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7 },
  dashboardLocationText: { color: C.muted, fontSize: 10, flex: 1 },
  manageTimesButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 9999, backgroundColor: "rgba(183,228,207,0.07)" },
  manageTimesText: { color: C.mint, fontSize: 8, fontWeight: "800", letterSpacing: 0.8 },
  settingsSummaryPanel: { padding: 18, borderRadius: 22 },
  settingsSummaryRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingsSummaryIcon: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  settingsSummaryCopy: { flex: 1, gap: 4 },
  settingsSummaryLabel: { color: C.muted, fontSize: 8, fontWeight: "800", letterSpacing: 1.15 },
  settingsSummaryValue: { color: C.ivory, fontSize: 11, fontWeight: "600", lineHeight: 16 },
  settingsSummaryDivider: { height: 1, backgroundColor: C.line, marginVertical: 15 },
  settingsSummaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  settingsSummaryItem: { flexGrow: 1, flexBasis: "28%", gap: 5, minWidth: 90 },
  dashboardNextCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, padding: 15, borderRadius: 19, backgroundColor: "rgba(33,101,73,0.34)", borderWidth: 1, borderColor: "rgba(183,228,207,0.16)" },
  dashboardNextEyebrow: { color: C.mint, fontSize: 8, fontWeight: "800", letterSpacing: 1.4 },
  dashboardNextName: { color: C.ivory, fontSize: 22, fontWeight: "700", marginTop: 5 },
  dashboardNextTime: { color: C.gold, fontSize: 13, fontWeight: "600", marginTop: 2 },
  dashboardCountdownWrap: { alignItems: "flex-end", gap: 3 },
  dashboardCountdown: { color: C.ivory, fontSize: 18, fontWeight: "700", fontVariant: ["tabular-nums"] },
  dashboardCountdownCaption: { color: C.muted, fontSize: 9 },
  dashboardPrayerList: { gap: 3 },
  dashboardPrayerRow: { minHeight: 37, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 9, borderRadius: 10 },
  dashboardPrayerRowActive: { backgroundColor: "rgba(183,228,207,0.075)" },
  dashboardPrayerNameWrap: { flexDirection: "row", alignItems: "center", gap: 9 },
  dashboardPrayerDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.mint },
  dashboardSunriseDot: { backgroundColor: C.gold },
  dashboardPrayerName: { color: "#D2E2D8", fontSize: 10, fontWeight: "600" },
  dashboardPrayerNameActive: { color: C.mint },
  dashboardPrayerTime: { color: C.ivory, fontSize: 11, fontWeight: "600", fontVariant: ["tabular-nums"] },
  dashboardMethodNote: { color: "#829B8D", fontSize: 8, marginTop: 10, letterSpacing: 0.2 },
  prayerPanelTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  prayerIconLarge: { width: 48, height: 48, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  prayerPanelCopy: { flex: 1 },
  prayerPanelTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  prayerPanelDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 5 },
  prayerPanelDivider: { height: 1, backgroundColor: C.line, marginVertical: 17 },
  prayerEmptyState: { flexDirection: "row", alignItems: "center", gap: 10 },
  prayerEmptyIcon: { width: 30, height: 30, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  prayerEmptyText: { color: "#D2E2D8", fontSize: 11, flex: 1 },
  setupNotice: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 15 },
  setupNoticeText: { color: "#91A99A", fontSize: 9, flex: 1, lineHeight: 14 },
  comingBadge: { borderRadius: 9999, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.06)" },
  comingBadgeText: { color: C.gold, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  lockPanel: { padding: 19, flexDirection: "row", alignItems: "center", gap: 17, marginBottom: 25 },
  lockArtwork: { width: 86, height: 96, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  lockRingOuter: { position: "absolute", width: 72, height: 72, borderRadius: 36, borderWidth: 1, borderColor: "rgba(227,197,138,0.24)" },
  lockRingInner: { position: "absolute", width: 53, height: 53, borderRadius: 27, borderWidth: 1, borderColor: "rgba(183,228,207,0.18)" },
  lockContent: { flex: 1 },
  lockTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  lockDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 6 },
  lockStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 11 },
  lockStatusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  lockStatusText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  promisePanel: { padding: 17, flexDirection: "row", alignItems: "center", gap: 13 },
  promiseIcon: { width: 42, height: 42, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  promiseCopy: { flex: 1 },
  promiseTitle: { color: C.ivory, fontSize: 12, fontWeight: "600" },
  promiseText: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  footer: { alignItems: "center", paddingTop: 27, paddingBottom: 10 },
  footerRule: { width: 46, height: 1, backgroundColor: "rgba(227,197,138,0.40)", marginBottom: 17 },
  footerArabic: { color: C.gold, fontSize: 19, lineHeight: 30 },
  footerCaption: { color: "#718C7D", fontSize: 8, letterSpacing: 1.8, marginTop: 10 },
  infoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(1,10,7,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  infoCard: { width: "100%", maxWidth: 390, padding: 22, borderRadius: 24 },
  infoIcon: { width: 42, height: 42, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginBottom: 15 },
  infoTitle: { color: C.ivory, fontSize: 19, fontWeight: "600" },
  infoBody: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 9 },
  infoButton: {
    alignItems: "center", justifyContent: "center", paddingVertical: 13,
    marginTop: 20,
  },
  infoButtonGlass: {
    minWidth: 132, borderRadius: 9999, paddingHorizontal: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center", justifyContent: "center",
  },
  infoButtonText: { color: C.ivory, fontSize: 12, fontWeight: "700" },
  ambientGlowTop: { position: "absolute", top: -110, right: -130, width: 390, height: 390, borderRadius: 195, backgroundColor: "rgba(23,190,119,0.34)", shadowColor: "#35F0A5", shadowOpacity: 0.56, shadowRadius: 125 },
  ambientGlowGold: { position: "absolute", top: "30%", right: -155, width: 300, height: 300, borderRadius: 150, backgroundColor: "rgba(199,151,73,0.18)", shadowColor: "#E3B76B", shadowOpacity: 0.40, shadowRadius: 95 },
  ambientGlowCenter: { position: "absolute", top: "42%", left: "18%", width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(19,111,85,0.23)", shadowColor: "#45CFA0", shadowOpacity: 0.36, shadowRadius: 100 },
  ambientGlowWarmCenter: { position: "absolute", top: "46%", left: "43%", width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(190,145,78,0.085)", shadowColor: "#DDB875", shadowOpacity: 0.24, shadowRadius: 92 },
  ambientGlowTeal: { position: "absolute", top: "67%", right: "12%", width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(28,173,159,0.14)", shadowColor: "#42E5D2", shadowOpacity: 0.30, shadowRadius: 80 },
});

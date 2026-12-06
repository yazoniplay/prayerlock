import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path, Polygon } from "react-native-svg";
import { Animated, AccessibilityInfo } from "react-native";
import { AnimatedScreen } from "../components/AnimatedScreen";
import { getPrayerSchedule, type PrayerScheduleEntry } from "../lib/prayer-times";
import { loadPrayerPreferences, type PrayerPreferences } from "../lib/prayer-preferences";
import {
  getCompletionStreak,
  getMonthCompletion,
  getPrayerHistory,
  getPrayerLog,
  localDateKey,
  PRAYER_NAMES,
  type PrayerLog,
} from "../lib/prayer-tracking";

const DARK = { page: "#0A1F1A", white: "#102A23", ink: "#F2EBDD", muted: "#A7B8AD", faint: "#71877B", green: "#123B2F", green2: "#D9B77A", pale: "#18382D", gold: "#E2C18A", line: "rgba(224,205,166,0.16)", soft: "#18362C" };
const LIGHT = { page: "#F1EBDD", white: "#E7DDC9", ink: "#18352A", muted: "#65796D", faint: "#87978B", green: "#174B37", green2: "#9B733E", pale: "#E6D9C1", gold: "#9B733E", line: "rgba(70,83,67,0.17)", soft: "#E9E0D0" };
const THEME_KEY = "@prayerlock/theme/v1";
function arabicPrayerName(name: string) {
  switch (name) { case "Fajr": return "الفجر"; case "Dhuhr": return "الظهر"; case "Asr": return "العصر"; case "Maghrib": return "المغرب"; case "Isha": return "العشاء"; default: return ""; }
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(date);
}

function formatCountdown(milliseconds: number) {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const clock = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  return hours ? hours + "h " + clock : clock;
}

function formatToday(date: Date) {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(date);
}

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

function SectionTitle({ title, detail, rowStyle, titleStyle, detailStyle }: { title: string; detail?: string; rowStyle: any; titleStyle: any; detailStyle: any }) {
  return <View style={rowStyle}><Text style={titleStyle}>{title}</Text>{detail ? <Text style={detailStyle}>{detail}</Text> : null}</View>;
}

function CountUp({ value, suffix = "", style }: { value: number; suffix?: string; style: any }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const listener = progress.addListener(({ value: current }) => setShown(Math.round(current)));
    if (reduceMotion) {
      progress.setValue(value);
    } else {
      Animated.spring(progress, { toValue: value, speed: 16, bounciness: 1, useNativeDriver: false }).start();
    }
    return () => progress.removeListener(listener);
  }, [progress, reduceMotion, value]);
  return <Text style={style}>{shown}{suffix}</Text>;
}

function MotionText({ value, style }: { value: string; style: any }) {
  const progress = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(reduceMotion ? 1 : 0);
    Animated.spring(progress, { toValue: 1, speed: 20, bounciness: reduceMotion ? 0 : 4, useNativeDriver: true }).start();
  }, [value, progress, reduceMotion]);
  return <Animated.Text style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }] }]}>{value}</Animated.Text>;
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const [isDark, setIsDark] = useState(true);
  const C = isDark ? DARK : LIGHT;
  const styles = useMemo(() => createStyles(C), [isDark]);
  useEffect(() => { let active = true; AsyncStorage.getItem(THEME_KEY).then((value) => { if (active && value === "light") setIsDark(false); }).catch(() => undefined); return () => { active = false; }; }, []);
  const toggleTheme = async () => { const next = !isDark; setIsDark(next); try { await AsyncStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch { /* local preference is optional */ } };
  const [now, setNow] = useState(() => new Date());
  const [preferences, setPreferences] = useState<PrayerPreferences | null>(null);
  const [todayLog, setTodayLog] = useState<PrayerLog>({ date: "", completed: [] });
  const [history, setHistory] = useState<PrayerLog[]>([]);
  const [loading, setLoading] = useState(true);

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

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => setNow(new Date()), 1_000);
      return () => clearInterval(timer);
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
    const next = prayerRows.find((row) => row.isPrayer && row.time.getTime() > now.getTime());
    if (next) return next;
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

  const streak = useMemo(() => getCompletionStreak(history, now), [history, now]);
  const monthCompletion = useMemo(() => getMonthCompletion(history, now), [history, now]);
  const loggedCount = todayLog.completed.length;
  const currentPrayer = prayerRows.find((row) => row.isPrayer && row.time.getTime() <= now.getTime());
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    const key = localDateKey(date);
    const record = key === todayLog.date ? todayLog : history.find((entry) => entry.date === key);
    return {
      key,
      label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date).slice(0, 2),
      count: record?.completed.length ?? 0,
      isToday: index === 6,
    };
  }), [history, now, todayLog]);
  const weekLogged = weekDays.reduce((total, day) => total + day.count, 0);
  const weekPercentage = Math.round((weekLogged / 35) * 100);
  const highLatitudeLabel = preferences?.highLatitude === "middleOfTheNight"
    ? "Middle of the night"
    : preferences?.highLatitude === "seventhOfTheNight"
      ? "One seventh of the night"
      : "Twilight angle";

  return (
    <AnimatedScreen>
    <SafeAreaView style={styles.safe}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={isDark ? "Switch to light theme" : "Switch to dark theme"} onPress={toggleTheme} style={styles.themeButton}><Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={17} color={C.gold} /><Text style={styles.themeButtonText}>{isDark ? "LIGHT" : "DARK"}</Text></Pressable>
          
        </View>

        <View style={styles.welcomeRow}>
          <View>
            <Text style={styles.dateText}>{formatToday(now)}</Text>
            <Text style={styles.welcomeTitle}>Assalamu alaikum.</Text>
            <Text style={styles.welcomeSubtitle}>Make space for what matters today.</Text>
          </View>
          <View style={styles.welcomeIcon}><Ionicons name="moon" size={23} color={C.gold} /></View>
        </View>

        <View style={styles.hero}>
          <Svg pointerEvents="none" style={styles.heroArch} viewBox="0 -50 1000 430" preserveAspectRatio="none">
            <Path d="M0 42 C190 42 330 26 415 0 Q500 -42 585 0 C670 26 810 42 1000 42 L1000 360 Q1000 380 980 380 L20 380 Q0 380 0 360 Z" fill={C.green} stroke="rgba(226,193,138,0.42)" strokeWidth="2" />
          </Svg>
          <Svg pointerEvents="none" style={styles.heroPattern} viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice">
            {[0,100,200].map((x) => [0,100].map((y) => <Polygon key={String(x)+String(y)} points="95,50 66.6,56.9 81.8,81.8 56.9,66.6 50,95 43.1,66.6 18.2,81.8 33.4,56.9 5,50 33.4,43.1 18.2,18.2 43.1,33.4 50,5 56.9,33.4 81.8,18.2 66.6,43.1" transform={"translate("+x+" "+y+")"} fill="none" stroke="#d4af7a" strokeWidth="1.2" strokeOpacity="0.1" />))}
          </Svg>
          <View style={styles.heroTop}>
            <View style={styles.heroLabelWrap}>
              <View style={styles.liveDot} />
              <Text style={styles.heroLabel}>YOUR NEXT PRAYER</Text>
            </View>
            <Text numberOfLines={2} style={styles.heroDate}>{preferences?.area || "PRAYER TIMES NOT SET"}</Text>
          </View>
          {preferences && nextPrayer ? (
            <>
              <View style={styles.heroMain}>
                <View style={styles.heroPrayerCopy}>
                  <Text style={styles.heroPrayerArabic}>{arabicPrayerName(nextPrayer.name)}</Text>
                  <Text style={styles.heroPrayerName}>{nextPrayer.name}</Text>
                  <Text style={styles.heroPrayerTime}>{formatTime(nextPrayer.time)}</Text>
                  <View style={styles.heroIllustration}><Ionicons name="moon-stars-outline" size={23} color="rgba(226,193,138,0.88)" /><Text style={styles.heroIllustrationText}>الصلاة نور</Text></View>
                </View>
                <View style={styles.countdownBox}>
                  <Text style={styles.countdownLabel}>TIME REMAINING</Text>
                  <MotionText value={formatCountdown(nextPrayer.time.getTime() - now.getTime())} style={styles.countdownValue} />
                </View>
                <View style={styles.heroIllustration}>
                  <Ionicons name="moon-stars-outline" size={29} color="rgba(226,193,138,0.88)" />
                  <Text style={styles.heroIllustrationText}>الصلاة نور</Text>
                </View>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroBottom}>
                <Ionicons name="information-circle-outline" size={15} color="#C4D8CC" />
                <Text style={styles.heroFootnote}>
                  {currentPrayer ? `${currentPrayer.name} is the most recent prayer time today.` : "Your next prayer is coming up."}
                </Text>
                <Link href="/prayer-times" asChild>
                  <Pressable accessibilityRole="button" style={styles.heroManage}>
                    <Text style={styles.heroManageText}>VIEW TIMES</Text>
                    <Ionicons name="arrow-forward" size={13} color={C.gold} />
                  </Pressable>
                </Link>
              </View>
            </>
          ) : (
            <View style={styles.setupHeroBody}>
              <View style={styles.setupCopy}>
                <Text style={styles.setupTitle}>Set your local prayer schedule</Text>
                <Text style={styles.setupDescription}>Choose your location and calculation method to see accurate daily prayer times.</Text>
              </View>
              <Link href="/prayer-times" asChild>
                <Pressable accessibilityRole="button" style={styles.setupButton}>
                  <Text style={styles.setupButtonText}>SET UP PRAYER TIMES</Text>
                  <Ionicons name="arrow-forward" size={15} color={C.green} />
                </Pressable>
              </Link>
            </View>
          )}
        </View>

        <View style={[styles.columns, wide && styles.columnsWide]}>
          <View style={[styles.primaryColumn, wide && styles.columnWide]}>
            <View style={styles.sectionBlock}>
              <SectionTitle title="Today's prayers" detail={loading ? "Loading…" : `${loggedCount} of 5 logged`} rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
              <View style={styles.progressCard}>
                <View style={styles.progressTop}>
                  <View>
                    <Text style={styles.progressHeading}>Daily prayer record</Text>
                    <Text style={styles.progressSub}>Mark each salah after you have prayed.</Text>
                  </View>
                  <Text style={styles.progressFraction}>{loggedCount}<Text style={styles.progressDenominator}> / 5</Text></Text>
                </View>
                <View style={styles.prayerProgressRow}>
                  {PRAYER_NAMES.map((name, index) => {
                    const done = todayLog.completed.includes(name);
                    return (
                      <View key={name} style={styles.prayerProgressItem}>
                        <View style={styles.beadTrack}>
                          {index > 0 ? <View style={[styles.beadConnector, todayLog.completed.includes(PRAYER_NAMES[index - 1]) && done && styles.beadConnectorDone]} /> : null}
                          <View style={[styles.prayerProgressIcon, done && styles.prayerProgressIconDone]}>
                            <Ionicons name={done ? "checkmark" : "ellipse-outline"} size={15} color={done ? "#102A23" : C.faint} />
                          </View>
                        </View>
                        <Text style={[styles.prayerProgressArabic, done && styles.prayerProgressNameDone]}>{arabicPrayerName(name)}</Text>
                        <Text style={[styles.prayerProgressName, done && styles.prayerProgressNameDone]}>{name}</Text>
                      </View>
                    );
                  })}
                </View>
                <Link href="/track-improve" asChild>
                  <Pressable accessibilityRole="button" style={styles.textAction}>
                    <Text style={styles.textActionLabel}>UPDATE PRAYER RECORD</Text>
                    <Ionicons name="arrow-forward" size={14} color={C.green2} />
                  </Pressable>
                </Link>
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <SectionTitle title="Prayer schedule" detail={preferences?.area || "Location required"} rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
              <View style={styles.scheduleCard}>
                {preferences && prayerRows.length > 0 ? prayerRows.map((row) => {
                  const isNext = row.isPrayer && nextPrayer?.name === row.name &&
                    nextPrayer.time.toDateString() === now.toDateString() && row.time.getTime() > now.getTime();
                  const isPassed = row.isPrayer && row.time.getTime() <= now.getTime();
                  return (
                    <View key={row.name} style={[styles.scheduleRow, isNext && styles.scheduleRowNext]}>
                      <View style={styles.scheduleNameWrap}>
                        <View style={[styles.scheduleDot, isNext && styles.scheduleDotNext, !row.isPrayer && styles.scheduleDotSunrise]} />
                        <View style={styles.scheduleNameCopy}><Text style={styles.scheduleArabic}>{arabicPrayerName(row.name)}</Text><Text style={[styles.scheduleName, isNext && styles.scheduleNameNext, !row.isPrayer && styles.scheduleNameSunrise]}>{row.name}</Text></View>
                        {isNext ? <Text style={styles.nextTag}>NEXT</Text> : null}
                        {isPassed ? <Text style={styles.passedTag}>PASSED</Text> : null}
                      </View>
                      <Text style={[styles.scheduleTime, isNext && styles.scheduleNameNext]}>{formatTime(row.time)}</Text>
                    </View>
                  );
                }) : (
                  <View style={styles.emptySchedule}>
                    <Ionicons name="calendar-outline" size={23} color={C.green2} />
                    <Text style={styles.emptyTitle}>Your schedule will appear here</Text>
                    <Text style={styles.emptyText}>Add a location to calculate today's prayer times.</Text>
                    <Link href="/prayer-times" asChild>
                      <Pressable accessibilityRole="button" style={styles.emptyAction}>
                        <Text style={styles.emptyActionText}>Configure prayer times</Text>
                      </Pressable>
                    </Link>
                  </View>
                )}
                {preferences ? (
                  <View style={styles.scheduleFoot}>
                    <Text style={styles.scheduleMethod}>{methodLabel(preferences.method)} · {preferences.madhab === "hanafi" ? "Hanafi" : "Shafi'i"}</Text>
                    <Link href="/prayer-times" asChild>
                      <Pressable accessibilityRole="button"><Text style={styles.scheduleEdit}>EDIT</Text></Pressable>
                    </Link>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View style={[styles.secondaryColumn, wide && styles.columnWide]}>
            <View style={styles.sectionBlock}>
              <SectionTitle title="Your consistency" detail="From your prayer log" rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <View style={styles.statIcon}><Ionicons name="moon-outline" size={18} color="#B98743" /></View>
                  {loading ? <Text style={styles.statValue}>—</Text> : <CountUp value={streak} style={styles.statValue} />}
                  <Text style={styles.statLabel}>FULL-DAY STREAK</Text>
                  <Text style={styles.statHint}>Days with all five logged</Text>
                </View>
                <View style={styles.statCard}>
                  <View style={styles.statIcon}><Ionicons name="calendar-outline" size={18} color={C.green2} /></View>
                  {loading ? <Text style={styles.statValue}>—</Text> : <CountUp value={monthCompletion} suffix="%" style={styles.statValue} />}
                  <Text style={styles.statLabel}>THIS MONTH</Text>
                  <Text style={styles.statHint}>Prayers logged so far</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <SectionTitle title="This week" detail="Prayer log · last 7 days" rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
              <View style={styles.weekCard}>
                <View style={styles.weekSummary}>
                  <View>
                    <View style={{ flexDirection: "row", alignItems: "baseline" }}><CountUp value={weekLogged} style={styles.weekCount} /><Text style={styles.weekOutOf}> / 35</Text></View>
                    <Text style={styles.weekCaption}>prayers logged this week</Text>
                  </View>
                  <View style={styles.weekRateWrap}>
                    <CountUp value={weekPercentage} suffix="%" style={styles.weekRate} />
                    <Text style={styles.weekRateLabel}>OF THE WEEK</Text>
                  </View>
                </View>
                <View style={styles.weekBars}>
                  {weekDays.map((day) => (
                    <View key={day.key} style={styles.weekDay}>
                      <View style={styles.weekBarTrack}>
                        <View style={[styles.weekBarFill, { height: `${(day.count / 5) * 100}%` }, day.isToday && styles.weekBarToday]} />
                      </View>
                      <Text style={[styles.weekDayLabel, day.isToday && styles.weekDayLabelToday]}>{day.label}</Text>
                      <Text style={styles.weekDayCount}>{day.count}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.weekFootnote}>Each bar represents the number of prayers you marked on that day.</Text>
                <Link href="/track-improve" asChild>
                  <Pressable accessibilityRole="button" style={styles.textAction}>
                    <Text style={styles.textActionLabel}>VIEW FULL HISTORY</Text>
                    <Ionicons name="arrow-forward" size={14} color={C.green2} />
                  </Pressable>
                </Link>
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <SectionTitle title="Quick access" detail="Go straight to a tool" rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
              <View style={styles.quickCard}>
                <Link href="/prayer-times" asChild>
                  <Pressable accessibilityRole="button" style={styles.quickRow}>
                    <View style={styles.quickIcon}><Ionicons name="time-outline" size={19} color={C.green} /></View>
                    <View style={styles.quickCopy}>
                      <Text style={styles.quickTitle}>Prayer times</Text>
                      <Text style={styles.quickDescription}>Location and calculation settings</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={C.faint} />
                  </Pressable>
                </Link>
                <View style={styles.quickDivider} />
                <Link href="/track-improve" asChild>
                  <Pressable accessibilityRole="button" style={styles.quickRow}>
                    <View style={styles.quickIcon}><Ionicons name="footsteps-outline" size={19} color={C.green} /></View>
                    <View style={styles.quickCopy}>
                      <Text style={styles.quickTitle}>Track & improve</Text>
                      <Text style={styles.quickDescription}>Review your daily and monthly records</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={C.faint} />
                  </Pressable>
                </Link>
              </View>
            </View>

            {preferences ? (
              <View style={styles.sectionBlock}>
                <SectionTitle title="Prayer calculation" detail="Your current settings" rowStyle={styles.sectionTitleRow} titleStyle={styles.sectionTitle} detailStyle={styles.sectionDetail} />
                <View style={styles.calculationCard}>
                  <View style={styles.calculationHeading}>
                    <View style={styles.calculationIcon}><Ionicons name="options-outline" size={18} color={C.green} /></View>
                    <View style={styles.calculationHeadingCopy}>
                      <Text style={styles.calculationTitle}>{preferences.area}</Text>
                      <Text style={styles.calculationSubtitle}>Saved prayer-time configuration</Text>
                    </View>
                  </View>
                  <View style={styles.calculationDivider} />
                  <View style={styles.calculationRow}>
                    <Text style={styles.calculationLabel}>Calculation method</Text>
                    <Text style={styles.calculationValue}>{methodLabel(preferences.method)}</Text>
                  </View>
                  <View style={styles.calculationRow}>
                    <Text style={styles.calculationLabel}>Asr madhab</Text>
                    <Text style={styles.calculationValue}>{preferences.madhab === "hanafi" ? "Hanafi" : "Shafi'i"}</Text>
                  </View>
                  <View style={styles.calculationRow}>
                    <Text style={styles.calculationLabel}>High-latitude rule</Text>
                    <Text style={styles.calculationValue}>{highLatitudeLabel}</Text>
                  </View>
                  <Link href="/prayer-times" asChild>
                    <Pressable accessibilityRole="button" style={styles.calculationAction}>
                      <Text style={styles.textActionLabel}>CHANGE SETTINGS</Text>
                      <Ionicons name="arrow-forward" size={14} color={C.green2} />
                    </Pressable>
                  </Link>
                </View>
              </View>
            ) : null}

            <View style={styles.privacyNote}>
              <Ionicons name="lock-closed-outline" size={15} color={C.green2} />
              <Text style={styles.privacyText}>Your prayer records are stored privately on this device. They are self-reported, not independently verified.</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerArabic}>الصلاة نور</Text>
          <Text style={styles.footerText}>PRAYERLOCK · A MOMENT FOR WHAT MATTERS</Text>
        </View>
      </ScrollView>
      {loading ? <View pointerEvents="none" style={styles.loadingIndicator}><ActivityIndicator size="small" color={C.green2} /></View> : null}
    </SafeAreaView>
    </AnimatedScreen>
  );
}

const createStyles = (C: typeof DARK | typeof LIGHT) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  page: { width: "100%", maxWidth: 1120, alignSelf: "center", paddingHorizontal: 26, paddingTop: 18, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 25, borderBottomWidth: 1, borderBottomColor: C.line },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  brandName: { color: C.ink, fontSize: 17, fontWeight: "800", letterSpacing: -0.5 },
  brandSub: { color: C.muted, fontSize: 8, fontWeight: "700", letterSpacing: 1.35, marginTop: 3 },
  themeButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 11, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  themeButtonText: { color: C.gold, fontSize: 8, fontWeight: "800", letterSpacing: 0.8 },
  settingsButton: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 11, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  settingsText: { color: C.ink, fontSize: 12, fontWeight: "600" },
  welcomeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 27, paddingBottom: 22 },
  dateText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  welcomeTitle: { color: C.ink, fontSize: 29, fontWeight: "800", letterSpacing: -1, marginTop: 5 },
  welcomeSubtitle: { color: C.muted, fontSize: 13, marginTop: 5 },
  welcomeIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: C.pale, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  hero: { backgroundColor: "transparent", padding: 25, paddingTop: 58, marginBottom: 26, overflow: "hidden", borderRadius: 18, minHeight: 260 },
  heroArch: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, width: "100%", height: "100%" },
  heroPattern: { position: "absolute", right: 8, top: 58, width: 290, height: 190 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  heroLabelWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#A9D9B9" },
  heroLabel: { color: "#D7E8DC", fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  heroDate: { color: "#B8D0C0", fontSize: 8, lineHeight: 12, fontWeight: "700", letterSpacing: 0.45, flexShrink: 1, maxWidth: 150, textAlign: "right" },
  heroMain: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12, paddingTop: 24, paddingBottom: 22 },
  heroPrayerCopy: { flex: 1 },
  heroPrayerArabic: { color: C.gold, fontSize: 29, fontFamily: "Noto Naskh Arabic", marginBottom: 2 },
  heroPrayerName: { color: "#F5EBDD", fontSize: 29, fontWeight: "800", letterSpacing: -0.8 },
  heroPrayerTime: { color: "#D6E6DA", fontSize: 15, marginTop: 5, fontWeight: "500" },
  countdownBox: { minWidth: 126, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12 },
  countdownLabel: { color: "#C2D9CA", fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  countdownValue: { color: "#F5EBDD", fontSize: 23, fontWeight: "800", marginTop: 4, fontVariant: ["tabular-nums"] },
  heroIllustration: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10, opacity: 0.9 },
  heroIllustrationText: { color: "rgba(226,193,138,0.75)", fontSize: 8, fontFamily: "serif" },
  heroDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.16)" },
  heroBottom: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 14 },
  heroFootnote: { color: "#C7D9CC", fontSize: 10, flex: 1 },
  heroManage: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 5 },
  heroManageText: { color: C.gold, fontSize: 8, fontWeight: "800", letterSpacing: 0.8 },
  setupHeroBody: { paddingTop: 22, gap: 17 },
  setupCopy: { maxWidth: 580 },
  setupTitle: { color: "#F0EDE4", fontSize: 22, fontWeight: "800" },
  setupDescription: { color: "#D0E0D5", fontSize: 12, lineHeight: 19, marginTop: 7 },
  setupButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#F3E9D4", paddingHorizontal: 15, paddingVertical: 12, borderRadius: 10 },
  setupButtonText: { color: C.green, fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  columns: { gap: 0 },
  columnsWide: { flexDirection: "row", alignItems: "flex-start", gap: 22 },
  primaryColumn: { minWidth: 0 },
  secondaryColumn: { minWidth: 0 },
  columnWide: { flex: 1 },
  sectionBlock: { marginBottom: 24 },
  sectionTitleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 12 },
  sectionTitle: { color: C.ink, fontSize: 17, fontWeight: "800", letterSpacing: -0.35 },
  sectionDetail: { color: C.muted, fontSize: 10, fontWeight: "600", flexShrink: 1 },
  progressCard: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 17 },
  progressTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  progressHeading: { color: C.ink, fontSize: 13, fontWeight: "700" },
  progressSub: { color: C.muted, fontSize: 10, marginTop: 4 },
  progressFraction: { color: C.gold, fontSize: 26, fontWeight: "800", fontVariant: ["tabular-nums"] },
  progressDenominator: { color: C.faint, fontSize: 15, fontWeight: "600" },
  prayerProgressRow: { flexDirection: "row", justifyContent: "space-between", gap: 5, marginTop: 19, marginBottom: 17 },
  beadTrack: { width: "100%", alignItems: "center", justifyContent: "center" },
  beadConnector: { position: "absolute", width: "100%", height: 2, backgroundColor: C.line, left: "-50%" },
  beadConnectorDone: { backgroundColor: C.gold },
  beadTrack: { width: "100%", alignItems: "center", justifyContent: "center" },
  beadConnector: { position: "absolute", width: "100%", height: 2, backgroundColor: C.line, left: "-50%" },
  beadConnectorDone: { backgroundColor: C.gold },
  prayerProgressItem: { alignItems: "center", gap: 7, flex: 1 },
  prayerProgressIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", zIndex: 1 },
  prayerProgressIconDone: { backgroundColor: C.green2, borderColor: C.green2 },
  prayerProgressArabic: { color: C.gold, fontSize: 14, fontFamily: "serif" },
  prayerProgressName: { color: C.muted, fontSize: 9, fontWeight: "600" },
  prayerProgressNameDone: { color: C.gold, fontWeight: "800" },
  textAction: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 13, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  textActionLabel: { color: C.green2, fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  scheduleCard: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingTop: 7, paddingBottom: 13 },
  scheduleRow: { minHeight: 47, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 5 },
  scheduleRowNext: { backgroundColor: "rgba(212,175,122,0.10)", marginHorizontal: -8, paddingHorizontal: 13, borderRadius: 10, borderBottomColor: "transparent" },
  scheduleNameWrap: { flexDirection: "row", alignItems: "center", gap: 9 },
  scheduleNameCopy: { flexDirection: "row", alignItems: "center", gap: 8 },
  scheduleArabic: { color: C.gold, fontSize: 15, fontFamily: "serif" },
  scheduleDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#B5C4B9" },
  scheduleDotNext: { backgroundColor: C.green2 },
  scheduleDotSunrise: { backgroundColor: "#D4C6A7" },
  scheduleName: { color: C.ink, fontSize: 12, fontWeight: "700" },
  scheduleNameNext: { color: C.gold, fontWeight: "800" },
  scheduleNameSunrise: { color: C.faint, fontWeight: "500" },
  scheduleTime: { color: C.ink, fontSize: 12, fontWeight: "600", fontVariant: ["tabular-nums"] },
  nextTag: { color: C.gold, backgroundColor: "rgba(212,175,122,0.15)", fontSize: 7, fontWeight: "800", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, overflow: "hidden" },
  passedTag: { color: "#929D95", fontSize: 7, fontWeight: "700", letterSpacing: 0.5 },
  scheduleFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 13 },
  scheduleMethod: { color: C.faint, fontSize: 8, flex: 1 },
  scheduleEdit: { color: C.green2, fontSize: 8, fontWeight: "800", letterSpacing: 0.7 },
  emptySchedule: { alignItems: "center", paddingVertical: 24, paddingHorizontal: 15 },
  emptyTitle: { color: C.ink, fontSize: 13, fontWeight: "700", marginTop: 10 },
  emptyText: { color: C.muted, fontSize: 10, textAlign: "center", lineHeight: 16, marginTop: 5, maxWidth: 260 },
  emptyAction: { marginTop: 13, backgroundColor: C.pale, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 9 },
  emptyActionText: { color: C.green2, fontSize: 10, fontWeight: "700" },
  statsGrid: { flexDirection: "row", gap: 11 },
  statCard: { flex: 1, backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 14, minWidth: 0 },
  statIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  statValue: { color: C.ink, fontSize: 25, fontWeight: "800", marginTop: 12, fontVariant: ["tabular-nums"] },
  statLabel: { color: C.muted, fontSize: 7, fontWeight: "800", letterSpacing: 0.8, marginTop: 4 },
  statHint: { color: C.faint, fontSize: 8, marginTop: 5, lineHeight: 12 },
  weekCard: { backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 16 },
  weekSummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  weekCount: { color: C.ink, fontSize: 26, fontWeight: "800", fontVariant: ["tabular-nums"] },
  weekOutOf: { color: C.faint, fontSize: 15, fontWeight: "600" },
  weekCaption: { color: C.muted, fontSize: 9, marginTop: 2 },
  weekRateWrap: { alignItems: "flex-end" },
  weekRate: { color: C.green2, fontSize: 20, fontWeight: "800", fontVariant: ["tabular-nums"] },
  weekRateLabel: { color: C.faint, fontSize: 7, fontWeight: "800", letterSpacing: 0.8, marginTop: 2 },
  weekBars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8, height: 104, marginTop: 17 },
  weekDay: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%", gap: 5 },
  weekBarTrack: { width: "100%", maxWidth: 25, height: 70, justifyContent: "flex-end", backgroundColor: C.soft, borderRadius: 6, overflow: "hidden" },
  weekBarFill: { width: "100%", backgroundColor: C.gold, borderRadius: 6 },
  weekBarToday: { backgroundColor: C.green2 },
  weekDayLabel: { color: C.muted, fontSize: 8, fontWeight: "600" },
  weekDayLabelToday: { color: C.gold, fontWeight: "800" },
  weekDayCount: { color: C.faint, fontSize: 8, fontVariant: ["tabular-nums"] },
  weekFootnote: { color: C.faint, fontSize: 8, lineHeight: 13, marginTop: 12, marginBottom: 13 },
  calculationCard: { backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 15 },
  calculationHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  calculationIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  calculationHeadingCopy: { flex: 1 },
  calculationTitle: { color: C.ink, fontSize: 12, fontWeight: "700" },
  calculationSubtitle: { color: C.muted, fontSize: 9, marginTop: 3 },
  calculationDivider: { height: 1, backgroundColor: C.line, marginVertical: 13 },
  calculationRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingVertical: 6 },
  calculationLabel: { color: C.muted, fontSize: 9, flex: 0.9 },
  calculationValue: { color: C.ink, fontSize: 9, fontWeight: "600", flex: 1.1, textAlign: "right" },
  calculationAction: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 10, paddingTop: 13, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  quickCard: { backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  quickRow: { flexDirection: "row", alignItems: "center", gap: 11, minHeight: 67 },
  quickIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  quickCopy: { flex: 1 },
  quickTitle: { color: C.ink, fontSize: 12, fontWeight: "700" },
  quickDescription: { color: C.muted, fontSize: 9, marginTop: 4 },
  quickDivider: { height: 1, backgroundColor: C.line, marginLeft: 46 },
  privacyNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: C.pale, borderRadius: 12, padding: 12 },
  privacyText: { color: C.muted, fontSize: 9, lineHeight: 14, flex: 1 },
  footer: { alignItems: "center", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 22, marginTop: 8 },
  footerArabic: { color: C.green2, fontSize: 20, fontWeight: "600" },
  footerText: { color: C.faint, fontSize: 7, fontWeight: "700", letterSpacing: 1.5, marginTop: 7 },
  loadingIndicator: { position: "absolute", top: 10, right: 12, opacity: 0.7 },
});

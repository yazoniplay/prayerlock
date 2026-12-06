import { Ionicons } from "@expo/vector-icons";
import { Coordinates } from "adhan";
import { getPrayerSchedule, type PrayerCalculationMethod, type AsrMadhab, type HighLatitudeAdjustment } from "../lib/prayer-times";
import { loadPrayerPreferences, savePrayerPreferences } from "../lib/prayer-preferences";
import * as Location from "expo-location";
import { Link } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedScreen } from "../components/AnimatedScreen";

type MethodKey = PrayerCalculationMethod;
type MadhabKey = AsrMadhab;
type HighLatitudeKey = HighLatitudeAdjustment;
type PrayerName = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

type PrayerRow = {
  name: PrayerName;
  time: Date;
  isPrayer: boolean;
};

const COLORS = {
  background: "#061713",
  panel: "rgba(18,38,30,0.68)",
  panelSoft: "rgba(255,255,255,0.055)",
  ivory: "#F8F5EC",
  muted: "#A6BDB0",
  mint: "#B7E4CF",
  gold: "#E3C58A",
  line: "rgba(224,245,232,0.13)",
  jade: "#2D8061",
};

const METHODS: { key: MethodKey; label: string; detail: string }[] = [
  { key: "mwl", label: "Muslim World League", detail: "Fajr 18°, Isha 17°" },
  { key: "egyptian", label: "Egyptian", detail: "Fajr 19.5°, Isha 17.5°" },
  { key: "ummAlQura", label: "Umm al-Qura", detail: "Fajr 18.5°, Isha 90 min" },
  { key: "karachi", label: "Karachi", detail: "Fajr 18°, Isha 18°" },
  { key: "northAmerica", label: "North America", detail: "Fajr 15°, Isha 15°" },
  { key: "turkey", label: "Türkiye", detail: "Diyanet-style angles" },
];

function formatTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatCountdown(milliseconds: number) {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m`;
}

function getPrayerRows(coordinates: Coordinates, date: Date, method: MethodKey, madhab: MadhabKey, highLatitude: HighLatitudeKey): PrayerRow[] {
  return getPrayerSchedule(
    coordinates.latitude,
    coordinates.longitude,
    date,
    method,
    madhab,
    highLatitude,
  );
}

function arabicPrayerName(name: string) { switch (name) { case "Fajr": return "الفجر"; case "Dhuhr": return "الظهر"; case "Asr": return "العصر"; case "Maghrib": return "المغرب"; case "Isha": return "العشاء"; default: return ""; } }

export default function PrayerTimesScreen() {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [area, setArea] = useState("Location not connected");
  const [method, setMethod] = useState<MethodKey>("mwl");
  const [madhab, setMadhab] = useState<MadhabKey>("shafi");
  const [highLatitude, setHighLatitude] = useState<HighLatitudeKey>("middleOfTheNight");
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    let active = true;
    loadPrayerPreferences()
      .then((saved) => {
        if (!active || !saved) return;
        setCoordinates(new Coordinates(saved.latitude, saved.longitude));
        setArea(saved.area);
        setMethod(saved.method);
        setMadhab(saved.madhab);
        setHighLatitude(saved.highLatitude);
      })
      .catch(() => {
        if (active) setError("Saved prayer settings could not be loaded.");
      })
      .finally(() => {
        if (active) setPreferencesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded || !coordinates) return;
    savePrayerPreferences({
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      area,
      method,
      madhab,
      highLatitude,
    }).catch(() => {
      setError("Your settings changed, but could not be saved on this device.");
    });
  }, [preferencesLoaded, coordinates, area, method, madhab, highLatitude]);
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const connectLocation = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      if (Platform.OS === "web" && !globalThis.isSecureContext) {
        throw new Error("Location access requires a secure HTTPS connection.");
      }
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Location permission was not granted. You can enable it in your device or browser settings.");
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const nextCoordinates = new Coordinates(
        position.coords.latitude,
        position.coords.longitude,
      );
      setCoordinates(nextCoordinates);

      try {
        const places = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        const place = places[0];
        const label = [place?.city || place?.district, place?.region, place?.country]
          .filter(Boolean)
          .join(", ");
        setArea(label || "Current location connected");
      } catch {
        setArea("Current location connected");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not retrieve your location.");
    } finally {
      setBusy(false);
    }
  }, []);

  const todayRows = useMemo(() => {
    if (!coordinates) return [];
    return getPrayerRows(coordinates, now, method, madhab, highLatitude);
  }, [coordinates, now, method, madhab, highLatitude]);

  const nextPrayer = useMemo(() => {
    const next = todayRows.find((row) => row.isPrayer && row.time.getTime() > now.getTime());
    if (next) return next;
    if (!coordinates) return null;
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrowRows = getPrayerRows(coordinates, tomorrow, method, madhab, highLatitude);
    return tomorrowRows.find((row) => row.name === "Fajr") ?? null;
  }, [coordinates, todayRows, now, method, madhab, highLatitude]);

  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <AnimatedScreen>
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.glow} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to home" style={styles.backButton}>
              <Ionicons name="chevron-back" size={20} color={COLORS.ivory} />
            </Pressable>
          </Link>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>YOUR DAILY RHYTHM</Text>
            <Text style={styles.title}>Prayer times</Text>
          </View>
          <View style={styles.headerMark}>
            <Ionicons name="time-outline" size={19} color={COLORS.gold} />
          </View>
        </View>

        <View style={styles.dateBlock}>
          <Text style={styles.date}>{dateLabel}</Text>
          <Text style={styles.caption}>Calculated locally from your coordinates and selected method.</Text>
        </View>

        {!coordinates ? (
          <View style={styles.locationCard}>
            <View style={styles.locationIcon}>
              <Ionicons name="location-outline" size={23} color={COLORS.gold} />
            </View>
            <Text style={styles.cardTitle}>Connect your location</Text>
            <Text style={styles.body}>
              Prayer times depend on where you are. PrayerLock requests location only while you use the app, then calculates the schedule on your device.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={connectLocation}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, busy && styles.disabled]}
            >
              {busy ? <ActivityIndicator color={COLORS.background} /> : <Ionicons name="navigate" size={17} color={COLORS.background} />}
              <Text style={styles.primaryButtonText}>{busy ? "Connecting…" : "Use my location"}</Text>
            </Pressable>
            {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
            <View style={styles.privacyLine}>
              <Ionicons name="shield-checkmark-outline" size={14} color={COLORS.mint} />
              <Text style={styles.privacyText}>No background location access is requested.</Text>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.locationSummary}>
              <View style={styles.locationSummaryIcon}>
                <Ionicons name="location" size={15} color={COLORS.mint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.locationName}>{area}</Text>
                <Text style={styles.locationSub}>Location is used for prayer-time calculation</Text>
              </View>
              <Pressable onPress={connectLocation} accessibilityRole="button" accessibilityLabel="Refresh location" style={styles.refreshButton}>
                <Ionicons name="refresh-outline" size={17} color={COLORS.mint} />
              </Pressable>
            </View>

            {nextPrayer ? (
              <View style={styles.nextCard}>
                <Text style={styles.nextEyebrow}>UP NEXT</Text>
                <View style={styles.nextRow}>
                  <View>
                    <Text style={styles.nextName}>{nextPrayer.name}</Text>
                    <Text style={styles.nextTime}>{formatTime(nextPrayer.time)}</Text>
                  </View>
                  <View style={styles.countdownBlock}>
                    <Text style={styles.countdown}>{formatCountdown(nextPrayer.time.getTime() - now.getTime())}</Text>
                    <Text style={styles.countdownCaption}>remaining</Text>
                  </View>
                </View>
              </View>
            ) : null}

            <View style={styles.scheduleCard}>
              <Text style={styles.cardTitle}>Today’s schedule</Text>
              {todayRows.map((row) => {
                const isNext = row.isPrayer && nextPrayer?.name === row.name && nextPrayer.time.toDateString() === now.toDateString();
                return (
                  <View key={row.name} style={[styles.prayerRow, isNext && styles.prayerRowActive]}>
                    <View style={styles.prayerNameWrap}>
                      <View style={[styles.prayerDot, !row.isPrayer && styles.sunriseDot]} />
                      <Text style={styles.prayerArabic}>{arabicPrayerName(row.name)}</Text>
                      <Text style={[styles.prayerName, isNext && styles.prayerNameActive]}>{row.name}</Text>
                      {!row.isPrayer ? <Text style={styles.sunriseLabel}>SUNRISE</Text> : null}
                    </View>
                    <Text style={[styles.prayerTime, isNext && styles.prayerTimeActive]}>{formatTime(row.time)}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.settingsCard}>
          <Text style={styles.cardTitle}>Calculation method</Text>
          <Text style={styles.bodySmall}>Choose the method followed by your local mosque or trusted authority. Different methods can produce different times.</Text>
          {METHODS.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: method === item.key }}
              onPress={() => setMethod(item.key)}
              style={styles.optionRow}
            >
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>{item.label}</Text>
                <Text style={styles.optionDetail}>{item.detail}</Text>
              </View>
              <View style={[styles.radio, method === item.key && styles.radioSelected]}>
                {method === item.key ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          ))}

          <View style={styles.settingsDivider} />
          <Text style={styles.cardTitle}>High-latitude adjustment</Text>
          <Text style={styles.bodySmall}>Important in places with very long summer days or short nights. Follow the rule used by your local mosque.</Text>
          {([
            ["middleOfTheNight", "Middle of the night"],
            ["seventhOfTheNight", "One seventh of the night"],
            ["twilightAngle", "Twilight angle"],
          ] as [HighLatitudeKey, string][]).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: highLatitude === value }}
              onPress={() => setHighLatitude(value)}
              style={styles.optionRow}
            >
              <Text style={styles.optionTitle}>{label}</Text>
              <View style={[styles.radio, highLatitude === value && styles.radioSelected]}>
                {highLatitude === value ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          ))}
          <View style={styles.settingsDivider} />
          <Text style={styles.cardTitle}>Asr calculation</Text>
          <Text style={styles.bodySmall}>Select the madhab setting used for the Asr time.</Text>
          <View style={styles.segmentRow}>
            {(["shafi", "hanafi"] as MadhabKey[]).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected: madhab === value }}
                onPress={() => setMadhab(value)}
                style={[styles.segment, madhab === value && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, madhab === value && styles.segmentTextActive]}>
                  {value === "shafi" ? "Shafi'i / Maliki / Hanbali" : "Hanafi"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.disclaimer}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.gold} />
          <Text style={styles.disclaimerText}>
            These are calculated times, not a religious ruling. Confirm the method and local adjustments with a trusted mosque, especially at high latitudes.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  glow: { position: "absolute", top: -150, right: -120, width: 360, height: 360, borderRadius: 180, backgroundColor: "rgba(34,139,99,0.20)" },
  content: { width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: 22, paddingTop: 16, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", gap: 13 },
  backButton: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.panelSoft, borderWidth: 1, borderColor: COLORS.line },
  headerCopy: { flex: 1 },
  eyebrow: { color: COLORS.gold, fontSize: 8, fontWeight: "700", letterSpacing: 1.8 },
  title: { color: COLORS.ivory, fontSize: 25, fontWeight: "700", marginTop: 3, letterSpacing: -0.5 },
  headerMark: { width: 42, height: 42, borderRadius: 15, backgroundColor: COLORS.panelSoft, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.line },
  dateBlock: { marginTop: 26, marginBottom: 18 },
  date: { color: COLORS.ivory, fontSize: 15, fontWeight: "600" },
  caption: { color: COLORS.muted, fontSize: 11, marginTop: 5, lineHeight: 17 },
  locationCard: { padding: 21, borderRadius: 24, backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.line, alignItems: "flex-start" },
  locationIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: "rgba(227,197,138,0.10)", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  cardTitle: { color: COLORS.ivory, fontSize: 16, fontWeight: "700" },
  body: { color: COLORS.muted, fontSize: 12, lineHeight: 19, marginTop: 8 },
  primaryButton: { minHeight: 48, paddingHorizontal: 18, borderRadius: 15, backgroundColor: COLORS.mint, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 19, alignSelf: "stretch" },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.65 },
  primaryButtonText: { color: COLORS.background, fontSize: 12, fontWeight: "800" },
  error: { color: "#FFB7A8", fontSize: 11, lineHeight: 17, marginTop: 12 },
  privacyLine: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 17 },
  privacyText: { color: COLORS.muted, fontSize: 10 },
  locationSummary: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 17, backgroundColor: COLORS.panelSoft, borderWidth: 1, borderColor: COLORS.line },
  locationSummaryIcon: { width: 32, height: 32, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(183,228,207,0.09)" },
  locationName: { color: COLORS.ivory, fontSize: 12, fontWeight: "700" },
  locationSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 },
  refreshButton: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  nextCard: { padding: 21, borderRadius: 24, marginTop: 15, backgroundColor: "rgba(27,83,61,0.65)", borderWidth: 1, borderColor: "rgba(183,228,207,0.20)" },
  nextEyebrow: { color: COLORS.mint, fontSize: 8, letterSpacing: 1.8, fontWeight: "800" },
  nextRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 12 },
  nextName: { color: COLORS.ivory, fontSize: 25, fontWeight: "700" },
  nextTime: { color: COLORS.gold, fontSize: 16, fontWeight: "600", marginTop: 3 },
  countdownBlock: { alignItems: "flex-end" },
  countdown: { color: COLORS.ivory, fontSize: 21, fontWeight: "700", fontVariant: ["tabular-nums"] },
  countdownCaption: { color: COLORS.muted, fontSize: 9, marginTop: 2 },
  scheduleCard: { padding: 19, borderRadius: 23, marginTop: 16, backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.line },
  prayerRow: { minHeight: 49, borderBottomWidth: 1, borderBottomColor: COLORS.line, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 9 },
  prayerRowActive: { backgroundColor: "rgba(183,228,207,0.07)", borderRadius: 12, borderBottomColor: "transparent" },
  prayerNameWrap: { flexDirection: "row", alignItems: "center", gap: 10 },
  prayerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.mint },
  sunriseDot: { backgroundColor: COLORS.gold },
  prayerArabic: { color: COLORS.gold, fontSize: 15, fontFamily: "Noto Naskh Arabic" },
  prayerName: { color: "#D5E4DA", fontSize: 12, fontWeight: "600" },
  prayerNameActive: { color: COLORS.mint },
  sunriseLabel: { color: COLORS.muted, fontSize: 7, letterSpacing: 1.2, marginLeft: 2 },
  prayerTime: { color: COLORS.ivory, fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] },
  prayerTimeActive: { color: COLORS.gold },
  settingsCard: { padding: 19, borderRadius: 23, marginTop: 17, backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.line },
  bodySmall: { color: COLORS.muted, fontSize: 10, lineHeight: 16, marginTop: 6, marginBottom: 11 },
  optionRow: { minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: COLORS.line, paddingHorizontal: 3 },
  optionCopy: { flex: 1 },
  optionTitle: { color: COLORS.ivory, fontSize: 11, fontWeight: "600" },
  optionDetail: { color: COLORS.muted, fontSize: 9, marginTop: 3 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.3, borderColor: "rgba(183,228,207,0.42)", alignItems: "center", justifyContent: "center" },
  radioSelected: { borderColor: COLORS.mint },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.mint },
  settingsDivider: { height: 1, backgroundColor: COLORS.line, marginVertical: 18 },
  segmentRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  segment: { flex: 1, minHeight: 42, paddingHorizontal: 8, borderRadius: 12, backgroundColor: COLORS.panelSoft, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.line },
  segmentActive: { backgroundColor: "rgba(183,228,207,0.12)", borderColor: "rgba(183,228,207,0.45)" },
  segmentText: { color: COLORS.muted, fontSize: 9, fontWeight: "600", textAlign: "center" },
  segmentTextActive: { color: COLORS.mint },
  disclaimer: { flexDirection: "row", gap: 9, marginTop: 16, paddingHorizontal: 3 },
  disclaimerText: { color: COLORS.muted, fontSize: 10, lineHeight: 16, flex: 1 },
});

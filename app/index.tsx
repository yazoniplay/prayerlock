import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, G, Path, Polygon } from "react-native-svg";
import { useEffect, useRef, useState } from "react";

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

function starPoints(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points = 8,
) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    return `${(cx + Math.cos(angle) * radius).toFixed(2)},${(
      cy + Math.sin(angle) * radius
    ).toFixed(2)}`;
  }).join(" ");
}

function GeometricMotif() {
  return (
    <View pointerEvents="none" style={styles.motif}>
      <Svg width="190" height="190" viewBox="0 0 190 190">
        <G fill="none" stroke="#E3C58A" strokeWidth="1.15" opacity={0.72}>
          <Circle cx="95" cy="95" r="82" opacity={0.42} />
          <Circle cx="95" cy="95" r="68" opacity={0.55} />
          <Polygon points={starPoints(95, 95, 77, 58)} />
          <Polygon points={starPoints(95, 95, 54, 42)} stroke="#B7E4CF" />
          <Polygon points={starPoints(95, 95, 33, 25, 12)} />
          <Polygon points={starPoints(95, 95, 17, 13, 8)} stroke="#B7E4CF" />
          <Path d="M95 13 L95 177 M13 95 L177 95 M37 37 L153 153 M153 37 L37 153" opacity={0.42} />
          <Circle cx="95" cy="95" r="7" fill="#E3C58A" fillOpacity={0.18} />
        </G>
        <G fill="none" stroke="#B7E4CF" strokeWidth="0.8" opacity={0.55}>
          <Path d="M95 20 C118 37 135 54 152 77 C135 72 119 78 112 95 C129 112 135 128 152 113 C135 136 118 153 95 170 C72 153 55 136 38 113 C55 128 61 112 78 95 C71 78 55 72 38 77 C55 54 72 37 95 20Z" />
        </G>
      </Svg>
    </View>
  );
}

function IslamicPatternBackground() {
  const rosettes = [
    [0, 0], [180, 0], [360, 0],
    [90, 155], [270, 155],
    [0, 310], [180, 310], [360, 310],
    [90, 465], [270, 465],
    [0, 620], [180, 620], [360, 620],
    [90, 775], [270, 775],
  ] as const;

  const stars = [
    [90, 77], [270, 77],
    [0, 232], [180, 232], [360, 232],
    [90, 387], [270, 387],
    [0, 542], [180, 542], [360, 542],
    [90, 697], [270, 697],
  ] as const;

  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      viewBox="0 0 360 824"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill}
    >
      <G fill="none" stroke="#D8BD83" strokeWidth="0.9" opacity={0.24}>
        <Path d="M-90 77 L0 0 L90 77 L180 0 L270 77 L360 0 L450 77" />
        <Path d="M-90 232 L0 310 L90 232 L180 310 L270 232 L360 310 L450 232" />
        <Path d="M-90 387 L0 310 L90 387 L180 310 L270 387 L360 310 L450 387" />
        <Path d="M-90 542 L0 620 L90 542 L180 620 L270 542 L360 620 L450 542" />
        <Path d="M-90 697 L0 620 L90 697 L180 620 L270 697 L360 620 L450 697" />
        <Path d="M0 -78 L90 0 L180 -78 L270 0 L360 -78 M0 78 L90 155 L180 78 L270 155 L360 78" />
        <Path d="M0 388 L90 465 L180 388 L270 465 L360 388 M0 698 L90 775 L180 698 L270 775 L360 698" />
      </G>

      <G fill="none" stroke="#D8BD83" strokeWidth="1" opacity={0.34}>
        {rosettes.map(([x, y], index) => (
          <G key={`rosette-${x}-${y}`} opacity={index % 2 === 0 ? 1 : 0.7}>
            <Circle cx={x} cy={y} r="43" opacity={0.42} />
            <Polygon points={starPoints(x, y, 42, 31, 8)} />
            <Polygon points={starPoints(x, y, 31, 25, 8)} stroke="#B7E4CF" />
            <Polygon points={starPoints(x, y, 20, 15, 16)} />
            <Circle cx={x} cy={y} r="5" stroke="#B7E4CF" />
          </G>
        ))}
      </G>

      <G fill="none" stroke="#B7E4CF" strokeWidth="0.85" opacity={0.26}>
        {stars.map(([x, y], index) => (
          <G key={`star-${x}-${y}`} opacity={index % 3 === 0 ? 1 : 0.72}>
            <Polygon points={starPoints(x, y, 54, 42, 8)} />
            <Polygon points={starPoints(x, y, 37, 29, 8)} stroke="#D8BD83" />
            <Polygon points={starPoints(x, y, 22, 17, 12)} />
            <Path d={`M${x - 54} ${y} L${x + 54} ${y} M${x} ${y - 54} L${x} ${y + 54}`} opacity={0.5} />
          </G>
        ))}
      </G>

      <G fill="none" stroke="#6EAA88" strokeWidth="1.05" opacity={0.26}>
        <Path d="M0 0 C34 18 42 45 90 77 C126 101 143 130 120 155 C97 180 65 193 45 232 C26 270 34 292 0 310" />
        <Path d="M360 0 C326 18 318 45 270 77 C234 101 217 130 240 155 C263 180 295 193 315 232 C334 270 326 292 360 310" />
        <Path d="M0 310 C34 328 42 355 90 387 C126 411 143 440 120 465 C97 490 65 503 45 542 C26 580 34 602 0 620" />
        <Path d="M360 310 C326 328 318 355 270 387 C234 411 217 440 240 465 C263 490 295 503 315 542 C334 580 326 602 360 620" />
        <Path d="M0 620 C34 638 42 665 90 697 C126 721 143 750 120 775 C97 800 65 813 45 852" />
        <Path d="M360 620 C326 638 318 665 270 697 C234 721 217 750 240 775 C263 800 295 813 315 852" />
      </G>

      <G fill="none" stroke="#E3C58A" strokeWidth="0.7" opacity={0.18}>
        <Path d="M45 0 C90 28 90 52 45 77 C0 102 0 130 45 155 C90 180 90 207 45 232 C0 257 0 285 45 310" />
        <Path d="M315 0 C270 28 270 52 315 77 C360 102 360 130 315 155 C270 180 270 207 315 232 C360 257 360 285 315 310" />
        <Path d="M45 310 C90 338 90 362 45 387 C0 412 0 440 45 465 C90 490 90 517 45 542 C0 567 0 595 45 620" />
        <Path d="M315 310 C270 338 270 362 315 387 C360 412 360 440 315 465 C270 490 270 517 315 542 C360 567 360 595 315 620" />
      </G>
    </Svg>
  );
}

function ContentSurface({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[styles.surfacePanel, style]}>
      <LinearGradient
        colors={[
          "rgba(27, 75, 54, 0.92)",
          "rgba(13, 47, 35, 0.96)",
          "rgba(7, 31, 24, 0.98)",
        ]}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

export default function HomeScreen() {
  const reduced = useMotionPreference();
  const [showInfo, setShowInfo] = useState(false);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[C.emerald, C.deep, C.night, "#04100D"]}
        locations={[0, 0.28, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.ambientGlowTop} />
      <View pointerEvents="none" style={styles.ambientGlowBottom} />
      <IslamicPatternBackground />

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
              <View style={styles.headerBadge}>
                <View style={styles.headerBadgeDot} />
                <Text style={styles.headerBadgeText}>BETA EXPERIENCE</Text>
              </View>
              <TactilePressable
                accessibilityLabel="About PrayerLock"
                onPress={() => setShowInfo(true)}
                style={styles.headerInfoButton}
              >
                <BlurView intensity={48} tint="dark" style={StyleSheet.absoluteFill} />
                <LinearGradient
                  colors={[
                    "rgba(255,255,255,0.28)",
                    "rgba(177,223,199,0.10)",
                    "rgba(15,57,42,0.18)",
                  ]}
                  start={{ x: 0.05, y: 0 }}
                  end={{ x: 0.95, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View pointerEvents="none" style={styles.headerGlassHighlight} />
                <View pointerEvents="none" style={styles.headerGlassRefraction} />
                <View pointerEvents="none" style={styles.headerGlassLowerEdge} />
                <Ionicons name="information-outline" size={17} color={C.ivory} />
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
            <ContentSurface style={styles.hero}>
              <View style={styles.heroLight} />
              <GeometricMotif />
              <View style={styles.heroTopline}>
                <View style={styles.heroEyebrow}>
                  <View style={styles.heroEyebrowDot} />
                  <Text style={styles.heroEyebrowText}>THE HEART OF PRAYERLOCK</Text>
                </View>
                <Ionicons name="sparkles-outline" size={19} color={C.gold} />
              </View>

              <View style={styles.heroCopy}>
                <Text style={styles.heroArabic}>الصَّلَاة</Text>
                <Text style={styles.heroTitle}>Make room for what matters.</Text>
                <Text style={styles.heroDescription}>
                  Build a calmer rhythm around your daily prayers, with tools
                  designed to help you stay present.
                </Text>
              </View>

              <View style={styles.heroFoot}>
                <View style={styles.heroFootIcon}>
                  <Ionicons name="heart-outline" size={17} color={C.gold} />
                </View>
                <Text style={styles.heroFootText}>Designed around intention, not pressure.</Text>
              </View>
            </ContentSurface>
          </MotionSection>

          <MotionSection delay={300} reduced={reduced}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionKicker}>STAY CONNECTED</Text>
                <Text style={styles.sectionTitle}>Your prayer times</Text>
              </View>
              <View style={styles.locationChip}>
                <Ionicons name="location-outline" size={14} color={C.mint} />
                <Text style={styles.locationChipText}>LOCATION NEEDED</Text>
              </View>
            </View>

            <ContentSurface style={styles.prayerPanel}>
              <View style={styles.prayerPanelTop}>
                <View style={styles.prayerIconLarge}>
                  <Ionicons name="time-outline" size={23} color={C.gold} />
                </View>
                <View style={styles.prayerPanelCopy}>
                  <Text style={styles.prayerPanelTitle}>A schedule made for you</Text>
                  <Text style={styles.prayerPanelDescription}>
                    Prayer times depend on your location and calculation
                    method. Connect these before we show a schedule.
                  </Text>
                </View>
              </View>
              <View style={styles.prayerPanelDivider} />
              <View style={styles.prayerEmptyState}>
                <View style={styles.prayerEmptyIcon}>
                  <Ionicons name="navigate-outline" size={17} color={C.mint} />
                </View>
                <Text style={styles.prayerEmptyText}>
                  Accurate prayer times are not configured yet.
                </Text>
              </View>
              <View style={styles.setupNotice}>
                <Ionicons name="shield-checkmark-outline" size={14} color={C.muted} />
                <Text style={styles.setupNoticeText}>
                  Your location will only be used to calculate prayer times.
                </Text>
              </View>
            </ContentSurface>
          </MotionSection>

          <MotionSection delay={390} reduced={reduced}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionKicker}>THE MAIN COMMITMENT</Text>
                <Text style={styles.sectionTitle}>PrayerLock mode</Text>
              </View>
              <View style={styles.comingBadge}>
                <Text style={styles.comingBadgeText}>IN DEVELOPMENT</Text>
              </View>
            </View>

            <ContentSurface style={styles.lockPanel}>
              <View style={styles.lockArtwork}>
                <LinearGradient
                  colors={["rgba(227,197,138,0.25)", "rgba(227,197,138,0.035)"]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.lockRingOuter} />
                <View style={styles.lockRingInner} />
                <Ionicons name="lock-closed" size={25} color={C.gold} />
              </View>
              <View style={styles.lockContent}>
                <Text style={styles.lockTitle}>Protect your prayer time.</Text>
                <Text style={styles.lockDescription}>
                  An intentional pause from distractions when it is time to
                  pray. Android device controls and a safe exit flow are being
                  engineered before this can be enabled.
                </Text>
                <View style={styles.lockStatus}>
                  <View style={styles.lockStatusDot} />
                  <Text style={styles.lockStatusText}>NOT AVAILABLE YET</Text>
                </View>
              </View>
            </ContentSurface>
          </MotionSection>

          <MotionSection delay={470} reduced={reduced}>
            <ContentSurface style={styles.promisePanel}>
              <View style={styles.promiseIcon}>
                <Ionicons name="flower-outline" size={20} color={C.mint} />
              </View>
              <View style={styles.promiseCopy}>
                <Text style={styles.promiseTitle}>Built with care.</Text>
                <Text style={styles.promiseText}>
                  Quran text, prayer calculations and religious references
                  will be sourced and checked before they appear here.
                </Text>
              </View>
            </ContentSurface>
          </MotionSection>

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
          <ContentSurface style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Ionicons name="information-circle-outline" size={22} color={C.gold} />
            </View>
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
              <Text style={styles.infoButtonText}>Understood</Text>
            </TactilePressable>
          </ContentSurface>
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
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(230,246,235,0.08)",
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
  headerInfoButton: {
    width: 38, height: 38, borderRadius: 14, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(235,249,239,0.46)",
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(211,238,222,0.12)",
    shadowColor: "#B7E4CF", shadowOpacity: 0.18, shadowRadius: 13,
    shadowOffset: { width: 0, height: 3 }, elevation: 8,
  },
  headerGlassHighlight: {
    position: "absolute", top: 1, left: 5, right: 5, height: 10,
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.68)",
    borderRadius: 12, opacity: 0.95,
  },
  headerGlassRefraction: {
    position: "absolute", top: -12, left: -18, width: 35, height: 62,
    borderRadius: 30, backgroundColor: "rgba(255,255,255,0.075)",
    transform: [{ rotate: "28deg" }],
  },
  headerGlassLowerEdge: {
    position: "absolute", left: 5, right: 5, bottom: 1, height: 1,
    backgroundColor: "rgba(5,20,15,0.52)",
  },
  headerBadge: {
    flexDirection: "row", alignItems: "center", gap: 7,
    borderWidth: 1, borderColor: "rgba(227,197,138,0.24)",
    backgroundColor: "rgba(227,197,138,0.07)", borderRadius: 30,
    paddingHorizontal: 10, paddingVertical: 7,
  },
  headerBadgeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  headerBadgeText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  intro: { marginTop: 12, marginBottom: 23 },
  eyebrow: { color: C.gold, fontSize: 9, fontWeight: "700", letterSpacing: 2.2, marginBottom: 9 },
  greeting: { color: C.ivory, fontSize: 31, fontWeight: "600", letterSpacing: -1.05 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 8, lineHeight: 20 },
  surfacePanel: {
    overflow: "hidden", borderRadius: 26, borderWidth: 1,
    borderColor: "rgba(218,244,227,0.16)",
    backgroundColor: "#0D3024",
    shadowColor: "#000000", shadowOpacity: 0.24, shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 }, elevation: 7,
  },
  hero: { minHeight: 340, padding: 23, marginBottom: 31 },
  heroLight: {
    position: "absolute", top: -135, right: -100, width: 310, height: 310,
    borderRadius: 155, backgroundColor: "rgba(106,185,139,0.12)",
  },
  motif: { position: "absolute", width: 190, height: 190, right: -32, top: -38, alignItems: "center", justifyContent: "center" },
  motifOuter: { position: "absolute", width: 174, height: 174, borderRadius: 87, borderWidth: 1, borderColor: "rgba(227,197,138,0.19)" },
  motifInner: { position: "absolute", width: 126, height: 126, borderRadius: 63, borderWidth: 1, borderColor: "rgba(183,228,207,0.15)" },
  motifDiamond: { position: "absolute", width: 94, height: 94, borderWidth: 1, borderColor: "rgba(227,197,138,0.20)", transform: [{ rotate: "45deg" }] },
  motifCore: { position: "absolute", width: 52, height: 52, borderWidth: 1, borderColor: "rgba(183,228,207,0.18)", transform: [{ rotate: "45deg" }] },
  motifRay: { position: "absolute", width: 1, height: 176, backgroundColor: "rgba(227,197,138,0.12)" },
  heroTopline: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroEyebrow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroEyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.mint },
  heroEyebrowText: { color: C.mint, fontSize: 8, letterSpacing: 1.55, fontWeight: "700" },
  heroCopy: { marginTop: 43, maxWidth: 470 },
  heroArabic: { color: C.gold, fontSize: 31, lineHeight: 48, textAlign: "left", marginBottom: 11 },
  heroTitle: { color: C.ivory, fontSize: 27, lineHeight: 34, fontWeight: "600", letterSpacing: -0.75, maxWidth: 330 },
  heroDescription: { color: "#C0D4C8", fontSize: 12, lineHeight: 20, marginTop: 10, maxWidth: 390 },
  heroFoot: {
    marginTop: 25, paddingTop: 15, borderTopWidth: 1, borderTopColor: "rgba(222,244,230,0.13)",
    flexDirection: "row", alignItems: "center", gap: 10,
  },
  heroFootIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(227,197,138,0.11)" },
  heroFootText: { color: "#B7CBBE", fontSize: 10 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 13 },
  sectionKicker: { color: C.gold, fontSize: 8, letterSpacing: 1.8, fontWeight: "700", marginBottom: 5 },
  sectionTitle: { color: C.ivory, fontSize: 19, fontWeight: "600", letterSpacing: -0.35 },
  locationChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: "rgba(183,228,207,0.08)", borderWidth: 1, borderColor: "rgba(183,228,207,0.13)" },
  locationChipText: { color: C.mint, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  prayerPanel: { padding: 18, marginBottom: 30 },
  prayerPanelTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  prayerIconLarge: { width: 48, height: 48, borderRadius: 16, borderWidth: 1, borderColor: "rgba(227,197,138,0.22)", backgroundColor: "rgba(227,197,138,0.10)", alignItems: "center", justifyContent: "center" },
  prayerPanelCopy: { flex: 1 },
  prayerPanelTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  prayerPanelDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 5 },
  prayerPanelDivider: { height: 1, backgroundColor: C.line, marginVertical: 17 },
  prayerEmptyState: { flexDirection: "row", alignItems: "center", gap: 10 },
  prayerEmptyIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: "rgba(183,228,207,0.09)", alignItems: "center", justifyContent: "center" },
  prayerEmptyText: { color: "#D2E2D8", fontSize: 11, flex: 1 },
  setupNotice: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 15 },
  setupNoticeText: { color: "#91A99A", fontSize: 9, flex: 1, lineHeight: 14 },
  comingBadge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: "rgba(227,197,138,0.08)", borderWidth: 1, borderColor: "rgba(227,197,138,0.17)" },
  comingBadgeText: { color: C.gold, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  lockPanel: { padding: 19, flexDirection: "row", alignItems: "center", gap: 17, marginBottom: 25 },
  lockArtwork: { width: 86, height: 96, borderRadius: 23, borderWidth: 1, borderColor: "rgba(227,197,138,0.22)", backgroundColor: "rgba(227,197,138,0.07)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  lockRingOuter: { position: "absolute", width: 72, height: 72, borderRadius: 36, borderWidth: 1, borderColor: "rgba(227,197,138,0.24)" },
  lockRingInner: { position: "absolute", width: 53, height: 53, borderRadius: 27, borderWidth: 1, borderColor: "rgba(183,228,207,0.18)" },
  lockContent: { flex: 1 },
  lockTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  lockDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 6 },
  lockStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 11 },
  lockStatusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  lockStatusText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  promisePanel: { padding: 17, flexDirection: "row", alignItems: "center", gap: 13 },
  promiseIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "rgba(183,228,207,0.09)", alignItems: "center", justifyContent: "center" },
  promiseCopy: { flex: 1 },
  promiseTitle: { color: C.ivory, fontSize: 12, fontWeight: "600" },
  promiseText: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  footer: { alignItems: "center", paddingTop: 27, paddingBottom: 10 },
  footerRule: { width: 46, height: 1, backgroundColor: "rgba(227,197,138,0.40)", marginBottom: 17 },
  footerArabic: { color: C.gold, fontSize: 19, lineHeight: 30 },
  footerCaption: { color: "#718C7D", fontSize: 8, letterSpacing: 1.8, marginTop: 10 },
  infoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(1,10,7,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  infoCard: { width: "100%", maxWidth: 390, padding: 22, borderRadius: 24 },
  infoIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "rgba(227,197,138,0.10)", alignItems: "center", justifyContent: "center", marginBottom: 15 },
  infoTitle: { color: C.ivory, fontSize: 19, fontWeight: "600" },
  infoBody: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 9 },
  infoButton: { backgroundColor: "#DCC18A", borderRadius: 13, alignItems: "center", paddingVertical: 13, marginTop: 20 },
  infoButtonText: { color: "#17372A", fontSize: 12, fontWeight: "700" },
  ambientGlowTop: { position: "absolute", top: 40, right: -150, width: 340, height: 340, borderRadius: 170, backgroundColor: "rgba(67,154,111,0.10)" },
  ambientGlowBottom: { position: "absolute", bottom: 40, left: -180, width: 360, height: 360, borderRadius: 180, backgroundColor: "rgba(42,112,81,0.10)" },
  backgroundOrnament: { position: "absolute", top: 110, right: -40, opacity: 0.24 },
});

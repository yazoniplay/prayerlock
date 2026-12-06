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

const WEB_GLASS_FILTER =
  Platform.OS === "web"
    ? ({
        backdropFilter: "blur(30px) saturate(195%) contrast(108%)",
        WebkitBackdropFilter: "blur(30px) saturate(195%) contrast(108%)",
      } as any)
    : undefined;

function GlassSurface({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={styles.surfaceFrame}>
      <View style={styles.surfaceBorderClip}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(255,255,255,0.48)",
          "rgba(227,197,138,0.24)",
          "rgba(105,219,169,0.10)",
          "rgba(255,255,255,0.035)",
        ]}
        locations={[0, 0.18, 0.52, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.surfacePanel, style]}>
        <BlurView
          intensity={Platform.OS === "web" ? 30 : 62}
          tint="dark"
          style={[StyleSheet.absoluteFill, WEB_GLASS_FILTER]}
        />
        <LinearGradient
          colors={[
            "rgba(24,104,75,0.12)",
            "rgba(10,48,37,0.055)",
            "rgba(3,18,14,0.12)",
          ]}
          locations={[0, 0.48, 1]}
          start={{ x: 0.04, y: 0 }}
          end={{ x: 0.96, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(236,255,245,0.075)",
            "rgba(100,211,159,0.018)",
            "rgba(74,184,137,0)",
          ]}
          locations={[0, 0.22, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.82, y: 0.9 }}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.surfaceTopHighlight} />
        <View pointerEvents="none" style={styles.surfaceBottomHighlight} />
        <View pointerEvents="none" style={styles.glassNoise} />
        {children}
      </View>
      </View>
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
  return (
    <View style={styles.insetFrame}>
      <View style={styles.insetBorderClip}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(255,255,255,0.40)",
          "rgba(227,197,138,0.17)",
          "rgba(105,219,169,0.09)",
          "rgba(255,255,255,0.025)",
        ]}
        locations={[0, 0.2, 0.58, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.glassInset, style]}>
        <BlurView
          intensity={Platform.OS === "web" ? 24 : 46}
          tint="dark"
          style={[StyleSheet.absoluteFill, WEB_GLASS_FILTER]}
        />
        <LinearGradient
          colors={[
            "rgba(40,132,94,0.09)",
            "rgba(8,42,31,0.045)",
            "rgba(3,18,14,0.10)",
          ]}
          start={{ x: 0.06, y: 0 }}
          end={{ x: 0.94, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.glassInsetTop} />
        <View pointerEvents="none" style={styles.glassInsetBottom} />
        <View pointerEvents="none" style={styles.glassNoise} />
        {children}
      </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const reduced = useMotionPreference();
  const [showInfo, setShowInfo] = useState(false);
  const ambient = useRef(new Animated.Value(0)).current;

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
  const ambientBottom = {
    transform: [
      { translateX: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, -58] }) },
      { translateY: ambient.interpolate({ inputRange: [0, 1], outputRange: [0, -42] }) },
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
      <Animated.View pointerEvents="none" style={[styles.ambientGlowBottom, ambientBottom]} />
      <Animated.View pointerEvents="none" style={[styles.ambientGlowGold, ambientBottom]} />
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
                style={styles.headerInfoButton}
              >
                <BlurView intensity={Platform.OS === "web" ? 28 : 78} tint="dark" style={[StyleSheet.absoluteFill, WEB_GLASS_FILTER]} />
                <LinearGradient
                  colors={[
                    "rgba(38,132,96,0.16)",
                    "rgba(8,43,32,0.08)",
                    "rgba(3,18,14,0.12)",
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
            <GlassSurface style={styles.hero}>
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
                <GlassInset style={styles.heroFootIcon}>
                  <Ionicons name="heart-outline" size={17} color={C.gold} />
                </GlassInset>
                <Text style={styles.heroFootText}>Designed around intention, not pressure.</Text>
              </View>
            </GlassSurface>
          </MotionSection>

          <MotionSection delay={300} reduced={reduced}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionKicker}>STAY CONNECTED</Text>
                <Text style={styles.sectionTitle}>Your prayer times</Text>
              </View>
              <GlassInset style={styles.locationChip}>
                <Ionicons name="location-outline" size={14} color={C.mint} />
                <Text style={styles.locationChipText}>LOCATION NEEDED</Text>
              </GlassInset>
            </View>

            <GlassSurface style={styles.prayerPanel}>
              <View style={styles.prayerPanelTop}>
                <GlassInset style={styles.prayerIconLarge}>
                  <Ionicons name="time-outline" size={23} color={C.gold} />
                </GlassInset>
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
                <GlassInset style={styles.prayerEmptyIcon}>
                  <Ionicons name="navigate-outline" size={17} color={C.mint} />
                </GlassInset>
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
            </GlassSurface>
          </MotionSection>

          <MotionSection delay={390} reduced={reduced}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionKicker}>THE MAIN COMMITMENT</Text>
                <Text style={styles.sectionTitle}>PrayerLock mode</Text>
              </View>
              <GlassInset style={styles.comingBadge}>
                <Text style={styles.comingBadgeText}>IN DEVELOPMENT</Text>
              </GlassInset>
            </View>

            <GlassSurface style={styles.lockPanel}>
              <GlassInset style={styles.lockArtwork}>
                <LinearGradient
                  colors={["rgba(46,145,103,0.16)", "rgba(4,24,18,0.035)"]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.lockRingOuter} />
                <View style={styles.lockRingInner} />
                <Ionicons name="lock-closed" size={25} color={C.gold} />
              </GlassInset>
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
            </GlassSurface>
          </MotionSection>

          <MotionSection delay={470} reduced={reduced}>
            <GlassSurface style={styles.promisePanel}>
              <GlassInset style={styles.promiseIcon}>
                <Ionicons name="flower-outline" size={20} color={C.mint} />
              </GlassInset>
              <View style={styles.promiseCopy}>
                <Text style={styles.promiseTitle}>Built with care.</Text>
                <Text style={styles.promiseText}>
                  Quran text, prayer calculations and religious references
                  will be sourced and checked before they appear here.
                </Text>
              </View>
            </GlassSurface>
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
              <BlurView
                intensity={Platform.OS === "web" ? 28 : 78}
                tint="dark"
                style={[StyleSheet.absoluteFill, WEB_GLASS_FILTER]}
              />
              <LinearGradient
                colors={[
                  "rgba(32,118,84,0.17)",
                  "rgba(174,142,82,0.035)",
                  "rgba(3,18,14,0.13)",
                ]}
                start={{ x: 0.05, y: 0 }}
                end={{ x: 0.95, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.infoButtonHighlight} />
              <Text style={styles.infoButtonText}>Understood</Text>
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
    width: 40, height: 40, borderRadius: 15, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(178,255,218,0.18)",
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(5,28,21,0.12)",
    shadowColor: "#000000", shadowOpacity: 0.22, shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 }, elevation: 8,
  },
  headerGlassHighlight: {
    position: "absolute", top: 1, left: 8, right: 8, height: 7,
    borderTopWidth: 1, borderTopColor: "rgba(205,255,231,0.30)",
    borderRadius: 12, opacity: 0.9,
  },
  headerGlassRefraction: {
    position: "absolute", top: -14, left: -17, width: 25, height: 64,
    borderRadius: 30, backgroundColor: "rgba(83,198,144,0.07)",
    transform: [{ rotate: "28deg" }],
  },
  headerGlassLowerEdge: {
    position: "absolute", left: 7, right: 7, bottom: 1, height: 1,
    backgroundColor: "rgba(2,14,10,0.45)",
  },
  headerBadge: {
    flexDirection: "row", alignItems: "center", gap: 7,
    borderWidth: 1, borderColor: "rgba(178,255,218,0.14)",
    backgroundColor: "rgba(5,28,21,0.12)", borderRadius: 30,
    paddingHorizontal: 10, paddingVertical: 7,
  },
  headerBadgeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  headerBadgeText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  intro: { marginTop: 12, marginBottom: 23 },
  eyebrow: { color: C.gold, fontSize: 9, fontWeight: "700", letterSpacing: 2.2, marginBottom: 9 },
  greeting: { color: C.ivory, fontSize: 31, fontWeight: "600", letterSpacing: -1.05 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 8, lineHeight: 20 },
  surfaceFrame: {
    borderRadius: 27,
    shadowColor: "#000000", shadowOpacity: 0.32, shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 }, elevation: 10,
  },
  surfaceBorderClip: {
    borderRadius: 27, overflow: "hidden", padding: 1,
  },
  surfacePanel: {
    overflow: "hidden", borderRadius: 26,
    backgroundColor: "rgba(4,20,15,0.10)",
  },
  surfaceTopHighlight: {
    position: "absolute", top: 1, left: 18, right: 18, height: 1,
    backgroundColor: "rgba(255,255,255,0.36)",
    shadowColor: "#FFFFFF", shadowOpacity: 0.42, shadowRadius: 5,
  },
  surfaceBottomHighlight: {
    position: "absolute", left: 20, right: 20, bottom: 0, height: 1,
    backgroundColor: "rgba(117,229,177,0.20)",
  },
  insetFrame: {
    borderRadius: 17,
    shadowColor: "#000000", shadowOpacity: 0.32, shadowRadius: 18,
    shadowOffset: { width: 0, height: 9 }, elevation: 7,
  },
  insetBorderClip: {
    borderRadius: 17, overflow: "hidden", padding: 1,
  },
  glassInset: {
    overflow: "hidden", borderRadius: 16,
    backgroundColor: "rgba(4,20,15,0.09)",
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.15)",
  },
  glassInsetTop: {
    position: "absolute", top: 1, left: 8, right: 8, height: 1,
    backgroundColor: "rgba(255,255,255,0.38)",
    shadowColor: "#FFFFFF", shadowOpacity: 0.40, shadowRadius: 4,
  },
  glassInsetBottom: {
    position: "absolute", left: 9, right: 9, bottom: 0, height: 1,
    backgroundColor: "rgba(117,229,177,0.16)",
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
  glassNoise: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.025,
    ...(Platform.OS === "web" ? {
      backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")",
      backgroundSize: "180px 180px",
      mixBlendMode: "soft-light",
    } as any : {}),
  },
  hero: { minHeight: 340, padding: 23, marginBottom: 31 },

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
  heroFootIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,34,25,0.16)" },
  heroFootText: { color: "#B7CBBE", fontSize: 10 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 13 },
  sectionKicker: { color: C.gold, fontSize: 8, letterSpacing: 1.8, fontWeight: "700", marginBottom: 5 },
  sectionTitle: { color: C.ivory, fontSize: 19, fontWeight: "600", letterSpacing: -0.35 },
  locationChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: "rgba(6,23,19,0.10)", borderWidth: 1, borderColor: "rgba(224,245,232,0.15)" },
  locationChipText: { color: C.mint, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  prayerPanel: { padding: 18, marginBottom: 30 },
  prayerPanelTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  prayerIconLarge: { width: 48, height: 48, borderRadius: 16, borderWidth: 1, borderColor: "rgba(178,255,218,0.14)", backgroundColor: "rgba(6,23,19,0.12)", alignItems: "center", justifyContent: "center" },
  prayerPanelCopy: { flex: 1 },
  prayerPanelTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  prayerPanelDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 5 },
  prayerPanelDivider: { height: 1, backgroundColor: C.line, marginVertical: 17 },
  prayerEmptyState: { flexDirection: "row", alignItems: "center", gap: 10 },
  prayerEmptyIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: "rgba(6,23,19,0.10)", alignItems: "center", justifyContent: "center" },
  prayerEmptyText: { color: "#D2E2D8", fontSize: 11, flex: 1 },
  setupNotice: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 15 },
  setupNoticeText: { color: "#91A99A", fontSize: 9, flex: 1, lineHeight: 14 },
  comingBadge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: "rgba(6,23,19,0.10)", borderWidth: 1, borderColor: "rgba(224,245,232,0.15)" },
  comingBadgeText: { color: C.gold, fontSize: 7, fontWeight: "700", letterSpacing: 0.9 },
  lockPanel: { padding: 19, flexDirection: "row", alignItems: "center", gap: 17, marginBottom: 25 },
  lockArtwork: { width: 86, height: 96, borderRadius: 23, borderWidth: 1, borderColor: "rgba(178,255,218,0.16)", backgroundColor: "rgba(5,34,25,0.14)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  lockRingOuter: { position: "absolute", width: 72, height: 72, borderRadius: 36, borderWidth: 1, borderColor: "rgba(227,197,138,0.24)" },
  lockRingInner: { position: "absolute", width: 53, height: 53, borderRadius: 27, borderWidth: 1, borderColor: "rgba(183,228,207,0.18)" },
  lockContent: { flex: 1 },
  lockTitle: { color: C.ivory, fontSize: 14, fontWeight: "600" },
  lockDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 6 },
  lockStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 11 },
  lockStatusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold },
  lockStatusText: { color: C.gold, fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  promisePanel: { padding: 17, flexDirection: "row", alignItems: "center", gap: 13 },
  promiseIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "rgba(45,128,97,0.10)", alignItems: "center", justifyContent: "center" },
  promiseCopy: { flex: 1 },
  promiseTitle: { color: C.ivory, fontSize: 12, fontWeight: "600" },
  promiseText: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  footer: { alignItems: "center", paddingTop: 27, paddingBottom: 10 },
  footerRule: { width: 46, height: 1, backgroundColor: "rgba(227,197,138,0.40)", marginBottom: 17 },
  footerArabic: { color: C.gold, fontSize: 19, lineHeight: 30 },
  footerCaption: { color: "#718C7D", fontSize: 8, letterSpacing: 1.8, marginTop: 10 },
  infoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(1,10,7,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  infoCard: { width: "100%", maxWidth: 390, padding: 22, borderRadius: 24 },
  infoIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "rgba(6,23,19,0.12)", alignItems: "center", justifyContent: "center", marginBottom: 15 },
  infoTitle: { color: C.ivory, fontSize: 19, fontWeight: "600" },
  infoBody: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 9 },
  infoButton: {
    overflow: "hidden", borderRadius: 16, borderWidth: 1,
    borderColor: "rgba(178,255,218,0.18)",
    backgroundColor: "rgba(5,28,21,0.14)",
    alignItems: "center", justifyContent: "center", paddingVertical: 13,
    marginTop: 20, shadowColor: "#000", shadowOpacity: 0.22,
    shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5,
  },
  infoButtonHighlight: {
    position: "absolute", top: 0, left: 18, right: 18, height: 1,
    backgroundColor: "rgba(205,255,231,0.24)",
  },
  infoButtonText: { color: C.ivory, fontSize: 12, fontWeight: "700" },
  ambientGlowTop: { position: "absolute", top: -110, right: -130, width: 390, height: 390, borderRadius: 195, backgroundColor: "rgba(23,190,119,0.34)", shadowColor: "#35F0A5", shadowOpacity: 0.56, shadowRadius: 125 },
  ambientGlowBottom: { position: "absolute", bottom: -100, left: -150, width: 390, height: 390, borderRadius: 195, backgroundColor: "rgba(18,155,181,0.28)", shadowColor: "#38DDF0", shadowOpacity: 0.48, shadowRadius: 115 },
  ambientGlowGold: { position: "absolute", top: "30%", right: -155, width: 300, height: 300, borderRadius: 150, backgroundColor: "rgba(199,151,73,0.18)", shadowColor: "#E3B76B", shadowOpacity: 0.40, shadowRadius: 95 },
  ambientGlowCenter: { position: "absolute", top: "42%", left: "18%", width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(19,111,85,0.23)", shadowColor: "#45CFA0", shadowOpacity: 0.36, shadowRadius: 100 },
  ambientGlowWarmCenter: { position: "absolute", top: "46%", left: "43%", width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(190,145,78,0.085)", shadowColor: "#DDB875", shadowOpacity: 0.24, shadowRadius: 92 },
  ambientGlowTeal: { position: "absolute", top: "67%", right: "12%", width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(28,173,159,0.14)", shadowColor: "#42E5D2", shadowOpacity: 0.30, shadowRadius: 80 },
});

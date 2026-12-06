import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const C = {
  bg: "#071B17",
  panel: "#102A23",
  panel2: "#15362C",
  mint: "#A8D8C2",
  green: "#55B88A",
  gold: "#D8B978",
  ivory: "#F5F1E7",
  muted: "#9AAFA4",
  line: "rgba(218, 239, 226, 0.12)",
};

const prayers = [
  { name: "Fajr", time: "05:18", icon: "moon-outline" as const },
  { name: "Dhuhr", time: "12:07", icon: "sunny-outline" as const },
  { name: "Asr", time: "14:36", icon: "partly-sunny-outline" as const },
  { name: "Maghrib", time: "16:12", icon: "sunny-outline" as const },
  { name: "Isha", time: "18:03", icon: "moon" as const },
];

function GlassCard({ children, style }: { children: ReactNode; style?: object }) {
  return (
    <View style={[styles.glassShell, style]}>
      {Platform.OS !== "web" ? (
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
      ) : null}
      <View style={styles.glassTint}>{children}</View>
    </View>
  );
}

function SectionTitle({ title, action }: { title: string; action?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {action ? <Text style={styles.sectionAction}>{action}</Text> : null}
    </View>
  );
}

export default function HomeScreen() {
  const [selected, setSelected] = useState("Today");

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#102D25", C.bg, "#061410"]}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.ambientOne} />
      <View pointerEvents="none" style={styles.ambientTwo} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}>
              <Ionicons name="moon" size={17} color={C.gold} />
              <View style={styles.brandDot} />
            </View>
            <View>
              <Text style={styles.brandName}>prayerlock</Text>
              <Text style={styles.brandCaption}>A MOMENT FOR WHAT MATTERS</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={20} color={C.ivory} />
            <View style={styles.notificationDot} />
          </Pressable>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>SUNDAY · 6 DECEMBER</Text>
          <Text style={styles.greetingTitle}>Assalamu alaikum.</Text>
          <Text style={styles.greetingSub}>Make space for what matters most.</Text>
        </View>

        <GlassCard style={styles.heroCard}>
          <LinearGradient
            colors={["rgba(75, 157, 117, 0.25)", "rgba(14, 43, 34, 0.08)", "rgba(7, 27, 23, 0.12)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroTop}>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>YOUR DAILY RESET</Text>
            </View>
            <Ionicons name="sparkles-outline" size={19} color={C.gold} />
          </View>
          <Text style={styles.arabic} numberOfLines={2}>فَإِنَّ مَعَ الْعُسْرِ يُسْرًا</Text>
          <Text style={styles.translation}>“For indeed, with hardship comes ease.”</Text>
          <Text style={styles.reference}>ASH-SHARH · 94:5</Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroFooter}>
            <View style={styles.heroFooterIcon}>
              <Ionicons name="book-outline" size={16} color={C.mint} />
            </View>
            <Text style={styles.heroFooterText}>A verse to carry with you today</Text>
            <Ionicons name="arrow-up-right" size={17} color={C.muted} />
          </View>
        </GlassCard>

        <SectionTitle title="Prayer times" action="Set location  ↗" />
        <GlassCard style={styles.prayerCard}>
          <View style={styles.nextPrayerRow}>
            <View>
              <Text style={styles.nextLabel}>NEXT PRAYER · PREVIEW TIMES</Text>
              <Text style={styles.nextName}>Maghrib</Text>
              <Text style={styles.nextHint}>Set your location to get accurate times</Text>
            </View>
            <View style={styles.countdown}>
              <Text style={styles.countdownValue}>—:—</Text>
              <Text style={styles.countdownLabel}>REMAINING</Text>
            </View>
          </View>
          <View style={styles.prayerDivider} />
          <View style={styles.prayerList}>
            {prayers.map((prayer, index) => (
              <View key={prayer.name} style={[styles.prayerItem, index === 3 && styles.prayerItemActive]}>
                <Ionicons name={prayer.icon} size={17} color={index === 3 ? C.gold : C.muted} />
                <Text style={[styles.prayerName, index === 3 && styles.prayerNameActive]}>{prayer.name}</Text>
                <Text style={[styles.prayerTime, index === 3 && styles.prayerTimeActive]}>{prayer.time}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.previewNotice}>Illustrative schedule · local prayer calculation is not connected yet.</Text>
        </GlassCard>

        <SectionTitle title="Your practice" action="View all  ↗" />
        <View style={styles.practiceGrid}>
          <Pressable style={styles.practiceCard} accessibilityRole="button">
            <View style={[styles.practiceIcon, { backgroundColor: "rgba(85,184,138,0.14)" }]}>
              <Ionicons name="book-outline" size={21} color={C.mint} />
            </View>
            <Text style={styles.practiceTitle}>Al-Quran</Text>
            <Text style={styles.practiceSubtitle}>Read & reflect</Text>
            <Ionicons name="arrow-up-right" size={16} color={C.muted} style={styles.practiceArrow} />
          </Pressable>
          <Pressable style={styles.practiceCard} accessibilityRole="button">
            <View style={[styles.practiceIcon, { backgroundColor: "rgba(216,185,120,0.13)" }]}>
              <Ionicons name="compass-outline" size={21} color={C.gold} />
            </View>
            <Text style={styles.practiceTitle}>Qibla</Text>
            <Text style={styles.practiceSubtitle}>Find your direction</Text>
            <Ionicons name="arrow-up-right" size={16} color={C.muted} style={styles.practiceArrow} />
          </Pressable>
          <Pressable style={styles.practiceCard} accessibilityRole="button">
            <View style={[styles.practiceIcon, { backgroundColor: "rgba(168,216,194,0.12)" }]}>
              <Ionicons name="flower-outline" size={21} color={C.mint} />
            </View>
            <Text style={styles.practiceTitle}>Adhkar</Text>
            <Text style={styles.practiceSubtitle}>Daily remembrance</Text>
            <Ionicons name="arrow-up-right" size={16} color={C.muted} style={styles.practiceArrow} />
          </Pressable>
          <Pressable style={styles.practiceCard} accessibilityRole="button">
            <View style={[styles.practiceIcon, { backgroundColor: "rgba(216,185,120,0.11)" }]}>
              <Ionicons name="calendar-outline" size={21} color={C.gold} />
            </View>
            <Text style={styles.practiceTitle}>My prayers</Text>
            <Text style={styles.practiceSubtitle}>Build consistency</Text>
            <Ionicons name="arrow-up-right" size={16} color={C.muted} style={styles.practiceArrow} />
          </Pressable>
        </View>

        <SectionTitle title="Make room for prayer" />
        <GlassCard style={styles.lockCard}>
          <View style={styles.lockIconWrap}>
            <Ionicons name="lock-closed-outline" size={23} color={C.gold} />
          </View>
          <View style={styles.lockCopy}>
            <Text style={styles.lockTitle}>PrayerLock mode</Text>
            <Text style={styles.lockDescription}>A gentle commitment to step away from distractions when it's time to pray.</Text>
          </View>
          <View style={styles.comingSoon}><Text style={styles.comingSoonText}>SET UP</Text></View>
        </GlassCard>

        <View style={styles.bottomNote}>
          <Text style={styles.bottomArabic}>اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ</Text>
          <Text style={styles.bottomTranslation}>“O Allah, help me remember You, thank You, and worship You beautifully.”</Text>
        </View>
        <Text style={styles.footer}>PRAYERLOCK · MADE WITH INTENTION</Text>
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { key: "Today", icon: "home" as const },
          { key: "Quran", icon: "book-outline" as const },
          { key: "Qibla", icon: "compass-outline" as const },
          { key: "You", icon: "person-outline" as const },
        ].map((tab) => (
          <Pressable key={tab.key} onPress={() => setSelected(tab.key)} style={styles.tab} accessibilityRole="button">
            <Ionicons name={tab.icon} size={19} color={selected === tab.key ? C.mint : C.muted} />
            <Text style={[styles.tabLabel, selected === tab.key && styles.tabLabelActive]}>{tab.key}</Text>
            {selected === tab.key ? <View style={styles.tabIndicator} /> : null}
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 116, maxWidth: 760, width: "100%", alignSelf: "center" },
  ambientOne: { position: "absolute", top: 190, right: -120, width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(53, 133, 99, 0.10)" },
  ambientTwo: { position: "absolute", top: 560, left: -150, width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(42, 105, 80, 0.08)" },
  topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 34 },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, borderColor: "rgba(216,185,120,0.35)", backgroundColor: "rgba(216,185,120,0.08)", alignItems: "center", justifyContent: "center" },
  brandDot: { position: "absolute", width: 5, height: 5, borderRadius: 3, backgroundColor: C.mint, top: 7, right: 7 },
  brandName: { color: C.ivory, fontSize: 17, fontWeight: "700", letterSpacing: 0.3 },
  brandCaption: { color: C.muted, fontSize: 8, letterSpacing: 1.5, marginTop: 3 },
  iconButton: { width: 42, height: 42, borderRadius: 15, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(255,255,255,0.045)", alignItems: "center", justifyContent: "center" },
  notificationDot: { position: "absolute", top: 9, right: 10, width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold },
  greeting: { marginBottom: 24 },
  eyebrow: { color: C.gold, fontSize: 10, letterSpacing: 2, fontWeight: "700", marginBottom: 10 },
  greetingTitle: { color: C.ivory, fontSize: 29, fontWeight: "600", letterSpacing: -0.8 },
  greetingSub: { color: C.muted, fontSize: 13, marginTop: 7 },
  glassShell: { overflow: "hidden", borderRadius: 24, borderWidth: 1, borderColor: "rgba(214,239,222,0.15)", backgroundColor: "rgba(18,48,38,0.70)" },
  glassTint: { backgroundColor: "rgba(9,29,23,0.30)" },
  heroCard: { padding: 21, marginBottom: 30, minHeight: 235 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  livePill: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 30, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(168,216,194,0.09)", borderWidth: 1, borderColor: "rgba(168,216,194,0.15)" },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.mint },
  liveText: { color: C.mint, fontSize: 8, letterSpacing: 1.4, fontWeight: "700" },
  arabic: { color: C.ivory, fontSize: 30, textAlign: "right", lineHeight: 53, marginTop: 17, fontWeight: "500" },
  translation: { color: "#D7E5DC", fontSize: 13, marginTop: 5, lineHeight: 20 },
  reference: { color: C.gold, fontSize: 9, letterSpacing: 1.7, fontWeight: "700", marginTop: 8 },
  heroDivider: { height: 1, backgroundColor: C.line, marginTop: 18, marginBottom: 12 },
  heroFooter: { flexDirection: "row", alignItems: "center", gap: 9 },
  heroFooterIcon: { width: 27, height: 27, borderRadius: 9, backgroundColor: "rgba(168,216,194,0.10)", alignItems: "center", justifyContent: "center" },
  heroFooterText: { color: C.muted, fontSize: 11, flex: 1 },
  sectionTitle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  sectionHeading: { color: C.ivory, fontSize: 17, fontWeight: "600", letterSpacing: -0.2 },
  sectionAction: { color: C.mint, fontSize: 11, fontWeight: "600" },
  prayerCard: { padding: 17, marginBottom: 29 },
  nextPrayerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nextLabel: { color: C.gold, fontSize: 8, letterSpacing: 1.35, fontWeight: "700" },
  nextName: { color: C.ivory, fontSize: 24, fontWeight: "600", marginTop: 5 },
  nextHint: { color: C.muted, fontSize: 10, marginTop: 4 },
  countdown: { alignItems: "flex-end" },
  countdownValue: { color: C.mint, fontSize: 23, fontWeight: "600", fontVariant: ["tabular-nums"] },
  countdownLabel: { color: C.muted, fontSize: 8, letterSpacing: 1.3, marginTop: 4 },
  prayerDivider: { height: 1, backgroundColor: C.line, marginVertical: 16 },
  prayerList: { flexDirection: "row", justifyContent: "space-between", gap: 3 },
  prayerItem: { alignItems: "center", flex: 1, paddingVertical: 10, borderRadius: 14, gap: 6 },
  prayerItemActive: { backgroundColor: "rgba(216,185,120,0.09)", borderWidth: 1, borderColor: "rgba(216,185,120,0.20)" },
  prayerName: { color: C.muted, fontSize: 10, fontWeight: "500" },
  prayerNameActive: { color: C.gold, fontWeight: "700" },
  prayerTime: { color: C.ivory, fontSize: 11, fontWeight: "600", fontVariant: ["tabular-nums"] },
  prayerTimeActive: { color: C.gold },
  previewNotice: { color: "#71877B", fontSize: 9, textAlign: "center", marginTop: 12 },
  practiceGrid: { flexDirection: "row", flexWrap: "wrap", gap: 11, marginBottom: 29 },
  practiceCard: { width: "48.2%", minHeight: 133, borderRadius: 21, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(18,48,38,0.58)", padding: 14, overflow: "hidden" },
  practiceIcon: { width: 37, height: 37, borderRadius: 13, alignItems: "center", justifyContent: "center", marginBottom: 13 },
  practiceTitle: { color: C.ivory, fontSize: 13, fontWeight: "600" },
  practiceSubtitle: { color: C.muted, fontSize: 10, marginTop: 4 },
  practiceArrow: { position: "absolute", top: 15, right: 14 },
  lockCard: { padding: 15, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 28 },
  lockIconWrap: { width: 43, height: 43, borderRadius: 15, borderWidth: 1, borderColor: "rgba(216,185,120,0.25)", backgroundColor: "rgba(216,185,120,0.09)", alignItems: "center", justifyContent: "center" },
  lockCopy: { flex: 1 },
  lockTitle: { color: C.ivory, fontSize: 13, fontWeight: "600" },
  lockDescription: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  comingSoon: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, backgroundColor: "rgba(168,216,194,0.10)" },
  comingSoonText: { color: C.mint, fontSize: 8, letterSpacing: 1, fontWeight: "700" },
  bottomNote: { alignItems: "center", paddingHorizontal: 10, paddingVertical: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  bottomArabic: { color: C.mint, fontSize: 17, textAlign: "center", lineHeight: 34 },
  bottomTranslation: { color: C.muted, fontSize: 10, textAlign: "center", lineHeight: 17, marginTop: 9 },
  footer: { color: "#60776B", textAlign: "center", fontSize: 8, letterSpacing: 2, marginTop: 20 },
  tabBar: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-around", paddingTop: 12, paddingBottom: Platform.OS === "ios" ? 22 : 14, paddingHorizontal: 16, backgroundColor: "rgba(6,20,16,0.94)", borderTopWidth: 1, borderColor: C.line },
  tab: { alignItems: "center", gap: 5, minWidth: 54 },
  tabLabel: { color: C.muted, fontSize: 9 },
  tabLabelActive: { color: C.mint, fontWeight: "700" },
  tabIndicator: { width: 14, height: 2, borderRadius: 2, backgroundColor: C.mint, marginTop: 1 },
});

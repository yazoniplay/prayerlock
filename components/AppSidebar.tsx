import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

const C = {
  page: "#F5F6F1",
  white: "#FFFFFF",
  ink: "#172B22",
  muted: "#718078",
  faint: "#A0AAA3",
  green: "#174B37",
  green2: "#236447",
  pale: "#E8F1EA",
  line: "#E7EBE6",
};

const NAVIGATION = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", path: "/", icon: "grid-outline" as const },
      { label: "Prayer times", path: "/prayer-times", icon: "time-outline" as const },
      { label: "Track & improve", path: "/track-improve", icon: "stats-chart-outline" as const },
    ],
  },
];

function SidebarContents({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <>
      <View style={styles.brand}>
        <View style={styles.brandMark}>
          <Ionicons name="moon" size={19} color="#D8B978" />
        </View>
        <View>
          <Text style={styles.brandName}>PrayerLock</Text>
          <Text style={styles.brandCaption}>A MOMENT FOR WHAT MATTERS</Text>
        </View>
      </View>

      <ScrollView style={styles.navigation} contentContainerStyle={styles.navigationContent} showsVerticalScrollIndicator={false}>
        {NAVIGATION.map((group) => (
          <View key={group.label} style={styles.group}>
            <Text style={styles.groupLabel}>{group.label}</Text>
            {group.items.map((item) => {
              const active = item.path === "/"
                ? pathname === "/"
                : pathname === item.path || pathname.startsWith(item.path + "/");
              return (
                <Pressable
                  key={item.path}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    router.push(item.path as never);
                    onNavigate();
                  }}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && styles.navItemActive,
                    pressed && styles.navItemPressed,
                  ]}
                >
                  <Ionicons name={item.icon} size={18} color={active ? C.green : C.muted} />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
                  {active ? <View style={styles.activeIndicator} /> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={styles.sidebarBottom}>
        <View style={styles.bottomRule} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            router.push("/prayer-times" as never);
            onNavigate();
          }}
          style={({ pressed }) => [styles.settingsItem, pressed && styles.navItemPressed]}
        >
          <View style={styles.settingsIcon}>
            <Ionicons name="settings-outline" size={17} color={C.green2} />
          </View>
          <View style={styles.settingsCopy}>
            <Text style={styles.settingsTitle}>Prayer settings</Text>
            <Text style={styles.settingsCaption}>Location & calculation</Text>
          </View>
          <Ionicons name="chevron-forward" size={15} color={C.faint} />
        </Pressable>
        <View style={styles.versionRow}>
          <View style={styles.statusDot} />
          <Text style={styles.versionText}>PRAYERLOCK</Text>
          <Text style={styles.versionText}>·</Text>
          <Text style={styles.versionText}>YOUR PRIVATE SPACE</Text>
        </View>
      </View>
    </>
  );
}

export function AppSidebar() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [open, setOpen] = useState(false);
  const drawerX = useRef(new Animated.Value(-300)).current;
  const scrimOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!open) return;
    Animated.parallel([
      Animated.spring(drawerX, { toValue: 0, speed: 22, bounciness: 5, useNativeDriver: true }),
      Animated.timing(scrimOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [open, drawerX, scrimOpacity]);

  if (isDesktop) {
    return (
      <View style={styles.desktopSidebar}>
        <SidebarContents onNavigate={() => setOpen(false)} />
      </View>
    );
  }

  return (
    <>
      <View style={styles.mobileBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open navigation"
          onPress={() => setOpen(true)}
          style={styles.menuButton}
        >
          <Ionicons name="menu-outline" size={22} color={C.ink} />
        </Pressable>
        <View style={styles.mobileBrandMark}>
          <Ionicons name="moon" size={14} color="#D8B978" />
        </View>
        <Text style={styles.mobileBrandName}>PrayerLock</Text>
        <View style={{ flex: 1 }} />
        <Text style={styles.mobileSection}>{usePathname() === "/prayer-times" ? "PRAYER TIMES" : usePathname() === "/track-improve" ? "TRACK & IMPROVE" : "OVERVIEW"}</Text>
      </View>
      {open ? (
        <View style={styles.mobileOverlay}>
          <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]}><Pressable accessibilityRole="button" accessibilityLabel="Close navigation" style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} /></Animated.View>
          <Animated.View style={[styles.mobileDrawer, { transform: [{ translateX: drawerX }] }]}>
            <View style={styles.drawerTop}>
              <Text style={styles.drawerEyebrow}>NAVIGATION</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close navigation" onPress={() => setOpen(false)} style={styles.closeButton}>
                <Ionicons name="close" size={20} color={C.ink} />
              </Pressable>
            </View>
            <SidebarContents onNavigate={() => setOpen(false)} />
          </Animated.View>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  desktopSidebar: {
    width: 252,
    flexShrink: 0,
    height: "100%",
    backgroundColor: C.white,
    borderRightWidth: 1,
    borderRightColor: C.line,
    paddingHorizontal: 19,
    paddingTop: 25,
    paddingBottom: 17,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 5, paddingBottom: 27 },
  brandMark: { width: 39, height: 39, borderRadius: 12, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  brandName: { color: C.ink, fontSize: 16, fontWeight: "800", letterSpacing: -0.5 },
  brandCaption: { color: C.faint, fontSize: 7, fontWeight: "800", letterSpacing: 0.8, marginTop: 4 },
  navigation: { flex: 1 },
  navigationContent: { paddingBottom: 20 },
  group: { marginBottom: 24 },
  groupLabel: { color: C.faint, fontSize: 8, fontWeight: "800", letterSpacing: 1.4, marginHorizontal: 10, marginBottom: 9 },
  navItem: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 11, borderRadius: 10, marginBottom: 3, position: "relative" },
  navItemActive: { backgroundColor: C.pale },
  navItemPressed: { opacity: 0.72 },
  navLabel: { color: C.muted, fontSize: 12, fontWeight: "600", flex: 1 },
  navLabelActive: { color: C.green, fontWeight: "800" },
  activeIndicator: { width: 4, height: 19, borderRadius: 3, backgroundColor: C.green2, position: "absolute", right: 0 },
  sidebarBottom: { marginTop: "auto" },
  bottomRule: { height: 1, backgroundColor: C.line, marginBottom: 13 },
  settingsItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 5 },
  settingsIcon: { width: 33, height: 33, borderRadius: 10, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  settingsCopy: { flex: 1 },
  settingsTitle: { color: C.ink, fontSize: 11, fontWeight: "700" },
  settingsCaption: { color: C.faint, fontSize: 8, marginTop: 3 },
  versionRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 6, paddingTop: 14 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.green2 },
  versionText: { color: C.faint, fontSize: 6, fontWeight: "800", letterSpacing: 0.65 },
  mobileBar: { height: 58, flexDirection: "row", alignItems: "center", paddingHorizontal: 17, gap: 9, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line },
  menuButton: { width: 34, height: 34, borderRadius: 9, alignItems: "center", justifyContent: "center", marginLeft: -5 },
  mobileBrandMark: { width: 27, height: 27, borderRadius: 8, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  mobileBrandName: { color: C.ink, fontSize: 14, fontWeight: "800" },
  mobileSection: { color: C.muted, fontSize: 8, fontWeight: "800", letterSpacing: 0.8 },
  mobileOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 100, flexDirection: "row" },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(12, 27, 20, 0.38)" },
  mobileDrawer: { width: 285, maxWidth: "86%", height: "100%", backgroundColor: C.white, paddingHorizontal: 19, paddingTop: 19, paddingBottom: 17, elevation: 18, shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 5, height: 0 } },
  drawerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 5, paddingBottom: 14 },
  drawerEyebrow: { color: C.faint, fontSize: 8, fontWeight: "800", letterSpacing: 1.4 },
  closeButton: { width: 32, height: 32, borderRadius: 9, backgroundColor: C.page, alignItems: "center", justifyContent: "center" },
});

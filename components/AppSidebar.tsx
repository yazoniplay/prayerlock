import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

const C = {
  page: "#0A1F1A",
  white: "#0D261F",
  ink: "#F2EBDD",
  muted: "#A7B8AD",
  faint: "#70877B",
  green: "#123B2F",
  green2: "#DDBB82",
  pale: "rgba(221,187,130,0.12)",
  line: "rgba(224,205,166,0.15)",
};

const NAVIGATION = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", path: "/", icon: "grid-outline" as const },
      { label: "Prayer times", path: "/prayer-times", icon: "time-outline" as const },
      { label: "Track & improve", path: "/track-improve", icon: "footsteps-outline" as const },
    ],
  },
];

function SidebarContents({
  onNavigate,
  collapsed = false,
}: {
  onNavigate: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const go = (path: string) => {
    router.push(path as never);
    onNavigate();
  };

  return (
    <>
      <View style={[styles.brand, collapsed && styles.brandCollapsed]}>
        <View style={styles.brandMark}>
          <Ionicons name="moon" size={19} color="#D8B978" />
        </View>
        {!collapsed ? (
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>PrayerLock</Text>
            <Text style={styles.brandCaption}>A MOMENT FOR WHAT MATTERS</Text>
          </View>
        ) : null}
      </View>

      <ScrollView style={styles.navigation} contentContainerStyle={styles.navigationContent} showsVerticalScrollIndicator={false}>
        {NAVIGATION.map((group) => (
          <View key={group.label} style={styles.group}>
            {!collapsed ? <Text style={styles.groupLabel}>{group.label}</Text> : null}
            {group.items.map((item) => {
              const active = item.path === "/"
                ? pathname === "/"
                : pathname === item.path || pathname.startsWith(item.path + "/");
              return (
                <Pressable
                  key={item.path}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => go(item.path)}
                  style={({ pressed }) => [
                    styles.navItem,
                    collapsed && styles.navItemCollapsed,
                    active && styles.navItemActive,
                    pressed && styles.navItemPressed,
                  ]}
                >
                  <Ionicons name={item.icon} size={18} color={active ? C.green2 : C.muted} />
                  {!collapsed ? <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text> : null}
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
          accessibilityLabel="Settings"
          accessibilityState={{ selected: pathname === "/settings" }}
          onPress={() => go("/settings")}
          style={({ pressed }) => [
            styles.settingsItem,
            collapsed && styles.settingsItemCollapsed,
            pathname === "/settings" && styles.settingsItemActive,
            pressed && styles.navItemPressed,
          ]}
        >
          <View style={styles.settingsIcon}>
            <Ionicons name="settings-outline" size={17} color={C.green2} />
          </View>
          {!collapsed ? (
            <View style={styles.settingsCopy}>
              <Text style={styles.settingsTitle}>Settings</Text>
              <Text style={styles.settingsCaption}>App & prayer preferences</Text>
            </View>
          ) : null}
          {!collapsed ? <Ionicons name="chevron-forward" size={15} color={C.faint} /> : null}
        </Pressable>
        {!collapsed ? (
          <View style={styles.versionRow}>
            <View style={styles.statusDot} />
            <Text style={styles.versionText}>PRAYERLOCK</Text>
            <Text style={styles.versionText}>·</Text>
            <Text style={styles.versionText}>YOUR PRIVATE SPACE</Text>
          </View>
        ) : null}
      </View>
    </>
  );
}

export function AppSidebar() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const drawerX = useRef(new Animated.Value(-300)).current;
  const sidebarWidth = useRef(new Animated.Value(252)).current;
  const scrimOpacity = useRef(new Animated.Value(0)).current;
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    drawerX.setValue(-300);
    scrimOpacity.setValue(0);
    if (reduceMotion) {
      drawerX.setValue(0);
      scrimOpacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(drawerX, { toValue: 0, speed: 25, bounciness: 3, useNativeDriver: true }),
      Animated.spring(scrimOpacity, { toValue: 1, speed: 24, bounciness: 0, useNativeDriver: true }),
    ]).start();
  }, [open, drawerX, scrimOpacity, reduceMotion]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const target = collapsed ? 76 : 252;
    if (reduceMotion) {
      sidebarWidth.setValue(target);
      return;
    }
    Animated.spring(sidebarWidth, { toValue: target, speed: 18, bounciness: 2, useNativeDriver: false }).start();
  }, [collapsed, isDesktop, reduceMotion, sidebarWidth]);

  if (isDesktop) {
    return (
      <Animated.View style={[styles.desktopSidebar, { width: sidebarWidth }]}>
        <View style={[styles.desktopTop, collapsed && styles.desktopTopCollapsed]}>
          {collapsed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Expand sidebar"
              onPress={() => setCollapsed(false)}
              style={styles.collapseButton}
            >
              <Ionicons name="chevron-forward" size={17} color={C.muted} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Collapse sidebar"
              onPress={() => setCollapsed(true)}
              style={styles.collapseButton}
            >
              <Ionicons name="chevron-back" size={17} color={C.muted} />
            </Pressable>
          )}
        </View>
        <SidebarContents onNavigate={() => setOpen(false)} collapsed={collapsed} />
      </Animated.View>
    );
  }

  const sectionName = pathname === "/prayer-times"
    ? "PRAYER TIMES"
    : pathname === "/track-improve"
      ? "TRACK & IMPROVE"
      : pathname === "/settings"
        ? "SETTINGS"
        : "OVERVIEW";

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
        <Text style={styles.mobileSection}>{sectionName}</Text>
      </View>
      {open ? (
        <View style={styles.mobileOverlay}>
          <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close navigation"
              style={StyleSheet.absoluteFill}
              onPress={() => setOpen(false)}
            />
          </Animated.View>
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
    paddingTop: 12,
    paddingBottom: 17,
  },
  desktopSidebarCollapsed: { paddingHorizontal: 10 },
  desktopTop: { height: 27, alignItems: "flex-end", justifyContent: "center", marginBottom: 4 },
  desktopTopCollapsed: { alignItems: "center" },
  collapseButton: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: "#17352B" },
  brand: { flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 5, paddingBottom: 27 },
  brandCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  brandCopy: { flex: 1 },
  brandMark: { width: 39, height: 39, borderRadius: 12, backgroundColor: "#153B2F", borderWidth: 1, borderColor: "rgba(221,187,130,0.35)", alignItems: "center", justifyContent: "center" },
  brandName: { color: C.ink, fontSize: 16, fontWeight: "800", letterSpacing: -0.5 },
  brandCaption: { color: C.faint, fontSize: 7, fontWeight: "800", letterSpacing: 0.8, marginTop: 4 },
  navigation: { flex: 1 },
  navigationContent: { paddingBottom: 20 },
  group: { marginBottom: 24 },
  groupLabel: { color: C.faint, fontSize: 8, fontWeight: "800", letterSpacing: 1.4, marginHorizontal: 10, marginBottom: 9 },
  navItem: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 11, borderRadius: 10, marginBottom: 3, position: "relative" },
  navItemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  navItemActive: { backgroundColor: C.pale },
  navItemPressed: { opacity: 0.72 },
  navLabel: { color: C.muted, fontSize: 12, fontWeight: "600", flex: 1 },
  navLabelActive: { color: C.green2, fontWeight: "800" },
  activeIndicator: { width: 3, height: 19, borderRadius: 3, backgroundColor: C.green2, position: "absolute", right: 0 },
  sidebarBottom: { marginTop: "auto" },
  bottomRule: { height: 1, backgroundColor: C.line, marginBottom: 13 },
  settingsItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 5, borderRadius: 10 },
  settingsItemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  settingsItemActive: { backgroundColor: C.pale },
  settingsIcon: { width: 33, height: 33, borderRadius: 10, backgroundColor: "rgba(221,187,130,0.12)", alignItems: "center", justifyContent: "center" },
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
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(2, 10, 7, 0.66)" },
  mobileDrawer: { width: 285, maxWidth: "86%", height: "100%", backgroundColor: C.white, paddingHorizontal: 19, paddingTop: 19, paddingBottom: 17, elevation: 18, shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 5, height: 0 } },
  drawerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 5, paddingBottom: 14 },
  drawerEyebrow: { color: C.faint, fontSize: 8, fontWeight: "800", letterSpacing: 1.4 },
  closeButton: { width: 32, height: 32, borderRadius: 9, backgroundColor: C.page, alignItems: "center", justifyContent: "center" },
});

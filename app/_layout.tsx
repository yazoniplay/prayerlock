import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, useWindowDimensions } from "react-native";
import { AppSidebar } from "../components/AppSidebar";

export default function RootLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={{ flex: 1, flexDirection: isDesktop ? "row" : "column", backgroundColor: "#F5F6F1" }}>
      <StatusBar style="dark" />
      <AppSidebar />
      <View style={{ flex: 1, minWidth: 0, backgroundColor: "#F5F6F1" }}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "fade",
            animationDuration: 120,
            contentStyle: { backgroundColor: "#F5F6F1" },
          }}
        />
      </View>
    </View>
  );
}

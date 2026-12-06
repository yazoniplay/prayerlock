import { Stack } from "expo-router";
import { View } from "react-native";

export default function RootLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: "#0A1F1A" }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          animationDuration: 140,
          contentStyle: { backgroundColor: "#0A1F1A" },
        }}
      />
    </View>
  );
}

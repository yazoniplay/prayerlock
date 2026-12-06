import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, View, useReducedMotion } from "react-native";

export function AnimatedScreen({ children }: { children: ReactNode }) {
  const progress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, reduceMotion]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.992, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function AnimatedPressable({
  children,
  onPress,
  style,
  disabled,
  accessibilityRole,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: object;
  disabled?: boolean;
  accessibilityRole?: "button" | "checkbox";
  accessibilityLabel?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();

  const pressIn = () => {
    if (reduceMotion || disabled) return;
    Animated.spring(scale, { toValue: 0.975, speed: 28, bounciness: 4, useNativeDriver: true }).start();
  };
  const pressOut = () => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 7, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <View>
        {children}
      </View>
    </Animated.View>
  );
}

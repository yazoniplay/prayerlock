import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useFocusEffect } from "expo-router";
import { AccessibilityInfo, Animated } from "react-native";

export function AnimatedScreen({ children }: { children: ReactNode }) {
  const progress = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (reduceMotion) {
        progress.setValue(0);
        const fade = Animated.timing(progress, { toValue: 1, duration: 120, useNativeDriver: true });
        fade.start();
        return () => fade.stop();
      }

      progress.stopAnimation();
      progress.setValue(0);
      const animation = Animated.spring(progress, {
        toValue: 1,
        speed: 22,
        bounciness: 3,
        useNativeDriver: true,
      });
      animation.start();
      return () => {
        animation.stop();
      };
    }, [progress, reduceMotion]),
  );

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

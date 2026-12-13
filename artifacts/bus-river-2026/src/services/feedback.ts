import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
export function feedback(kind: "tap" | "error" | "win") {
  if (Platform.OS === "web") return;
  const effect =
    kind === "tap"
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(
          kind === "win"
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Error,
        );
  void effect.catch(() => {});
}

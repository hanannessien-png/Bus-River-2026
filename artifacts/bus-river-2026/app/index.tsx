import React from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../hooks/useColors";
import { ink } from "../constants/colors";
import Park from "../src/ui/Park";
import Traffic from "../src/ui/Traffic";
import { Hud, Tray, Overlay } from "../src/ui/Controls";
import { layout } from "../src/ui/geometry";
import { usePlay } from "../src/ui/usePlay";
export default function Game() {
  const colors = useColors(),
    p = usePlay(),
    screen = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const top = Platform.OS === "web" ? Math.max(67, insets.top) : insets.top,
    bottom =
      Platform.OS === "web" ? Math.max(34, insets.bottom) : insets.bottom;
  // During static rendering the browser has not measured its viewport yet.
  const height = screen.height > top + bottom + 150 ? screen.height : 844;
  const g = layout(
    screen.width || 390,
    height,
    top,
    bottom,
    p.run.session.level,
    p.run.index === 0,
  );
  return (
    <View style={[s.root, { backgroundColor: colors.secondary }]}>
      <StatusBar style="light" />
      <View
        style={{
          width: g.w,
          height,
          backgroundColor: ink.deep,
          overflow: "hidden",
        }}
      >
        <View style={{ height: g.park, backgroundColor: colors.background }}>
          <Park key={p.run.index + ":" + p.run.session.restarts} g={g} p={p} />
        </View>
        <Traffic g={g} p={p} />
        <Tray g={g} p={p} />
        <Hud g={g} p={p} />
        <Overlay p={p} />
      </View>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, alignItems: "center" } });

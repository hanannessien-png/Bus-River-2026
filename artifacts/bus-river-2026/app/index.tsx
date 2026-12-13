import React from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../hooks/useColors";
import { ink } from "../constants/colors";
import Park from "../src/ui/Park";
import Traffic from "../src/ui/Traffic";
import { useLocalSearchParams } from "expo-router";
import { Home } from "../src/ui/Home";
import { Overlay } from "../src/ui/Panels";
import { BannerSlot } from "../src/services/ads";
import { Pressable, Text } from "react-native";
import { en } from "../src/i18n/en";
import { Hud, Tray } from "../src/ui/Controls";
import { layout } from "../src/ui/geometry";
import { usePlay } from "../src/ui/usePlay";
export default function Game() {
  const colors = useColors(),
    p = usePlay(useLocalSearchParams().play === "1"),
    screen = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const top = Platform.OS === "web" ? Math.max(67, insets.top) : insets.top,
    bottom =
      Platform.OS === "web" ? Math.max(34, insets.bottom) : insets.bottom;
  // During static rendering the browser has not measured its viewport yet.
  const height = screen.height > top + bottom + 150 ? screen.height : 844;
  const [banner, setBanner] = React.useState(0);
  const g = React.useMemo(
    () =>
      layout(
        screen.width || 390,
        height,
        top,
        bottom,
        p.run.session.level,
        p.run.index === 0,
        banner,
      ),
    [
      screen.width,
      height,
      top,
      bottom,
      p.run.session.level,
      p.run.index,
      banner,
    ],
  );
  return (
    <View style={[s.root, { backgroundColor: colors.secondary }]}>
      <StatusBar style="light" />
      <View
        style={{
          width: g.w,
          height,
          backgroundColor: p.error ? ink.deep : ink.floorEnd,
          overflow: "hidden",
        }}
      >
        {p.error ? (
          <Pressable
            testID="retry"
            onPress={p.boot}
            style={{ marginTop: height / 2 }}
          >
            <Text style={{ color: ink.white, textAlign: "center" }}>
              {en.loadError}
            </Text>
          </Pressable>
        ) : (
          <>
            <View
              pointerEvents={p.ready ? "auto" : "none"}
              style={{ height: g.h, backgroundColor: ink.floorEnd }}
            >
              {["game", "hint", "power", "extra"].includes(p.run.page) ? (
                <>
                  <Park
                    key={p.run.index + ":" + p.run.session.restarts}
                    g={g}
                    p={p}
                  />
                  <Traffic g={g} p={p} />
                  <Tray g={g} p={p} />
                  <Hud g={g} p={p} />
                </>
              ) : (
                <Home g={g} p={p} />
              )}
            </View>
            <BannerSlot onHeight={setBanner} />
            {p.ready && <Overlay p={p} g={g} />}
          </>
        )}
      </View>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, alignItems: "center" } });

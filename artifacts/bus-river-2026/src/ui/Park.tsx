import React, { useMemo, useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Layout } from "./geometry";
import type { Play } from "./usePlay";
import { en } from "../i18n/en";
import { rules } from "../config/levels.config";
import { ink } from "../../constants/colors";
import { Parade } from "./Parade";
export const parks = [
  require("../../assets/game/park.png"),
  require("../../assets/game/night.png"),
  require("../../assets/game/spring.png"),
  require("../../assets/game/summer.png"),
  require("../../assets/game/autumn.png"),
  require("../../assets/game/winter.png"),
];
export default function Park({ g, p }: { g: Layout; p: Play }) {
  const { head } = p.current,
    queue = p.current.queue,
    total = queue.length - head;
  const [browse, setBrowse] = useState({ head: 0, n: 0 }),
    initial = useRef(0);
  const offset =
      head === browse.head
        ? Math.min(browse.n, Math.max(0, total - rules.visible))
        : 0,
    max = Math.max(0, total - rules.visible);
  const startOffset = useRef(0);
  React.useLayoutEffect(() => {
    startOffset.current = offset;
  }, [offset]);
  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) =>
          max > 0 && Math.max(Math.abs(s.dx), Math.abs(s.dy)) > 5,
        onPanResponderGrant: () => {
          initial.current = startOffset.current;
        },
        onPanResponderMove: (_, s) => {
          let d = Math.abs(s.dx) > Math.abs(s.dy) ? s.dx : s.dy;
          setBrowse({
            head,
            n: Math.max(
              0,
              Math.min(max, initial.current - Math.round(d / (5 * g.k))),
            ),
          });
        },
      }),
    [max, head, g.k],
  );
  const browsing = !p.active ? offset : 0;
  return (
    <>
      <View style={{ height: g.park, overflow: "hidden" }}>
        <Image
          source={parks[p.run.theme]}
          resizeMode="stretch"
          style={{
            width: g.w,
            height: g.roadH,
            bottom: 0,
            position: "absolute",
          }}
        />
        <View
          testID="queue"
          accessibilityLabel={en.queue}
          style={styles.drag}
          {...drag.panHandlers}
        />
      </View>
      <Parade
        g={g}
        queue={queue}
        head={head + browsing}
        step={p.active}
        progress={p.progress}
        symbols={p.run.settings.symbols}
        motion={p.run.motion}
        low={p.low}
      />
      {max > 0 && (
        <Pressable
          accessibilityLabel={en.front}
          testID="queue-front"
          style={[styles.front, { top: g.park - g.roadH * 0.405 }]}
          onPress={() => setBrowse({ head, n: 0 })}
        >
          <Text style={styles.label}>
            {browsing ? en.front : en.swipe(1, rules.visible, total)}
          </Text>
        </Pressable>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  drag: { ...StyleSheet.absoluteFill, touchAction: "none" } as any,
  front: {
    position: "absolute",
    zIndex: 7,
    alignSelf: "center",
    backgroundColor: ink.navy,
    borderWidth: 2,
    borderColor: ink.white,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  label: { fontFamily: "Fredoka", color: ink.white, fontSize: 13 },
});

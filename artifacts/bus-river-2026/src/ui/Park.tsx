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
import { rules, paint } from "../config/levels.config";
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
        ? Math.min(browse.n, Math.max(0, total - rules.visible + 18))
        : 0,
    max = Math.max(0, total - rules.visible + 18);
  const startOffset = useRef(0);
  React.useLayoutEffect(() => {
    startOffset.current = offset;
  }, [offset]);
  const lastBrowse = useRef(0);
  const disabled = !!p.active || p.paused;
  const drag = useMemo(() => {
    function inspect({ dx, dy }: { dx: number; dy: number }) {
      const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      const n = Math.max(
        0,
        Math.min(max, initial.current - Math.round(d / (1.3 * g.k))),
      );
      if (n !== startOffset.current) setBrowse({ head, n });
    }
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, s) =>
        !disabled && max > 0 && Math.max(Math.abs(s.dx), Math.abs(s.dy)) > 5,
      onPanResponderGrant: () => {
        initial.current = startOffset.current;
        lastBrowse.current = -Infinity;
      },
      onPanResponderMove: (_, s) => {
        const now = performance.now();
        if (now - lastBrowse.current < (p.low ? 100 : 64)) return;
        lastBrowse.current = now;
        inspect(s);
      },
      onPanResponderRelease: (_, s) => inspect(s),
    });
  }, [max, head, g.k, p.low, disabled]);
  const browsing = !p.active ? offset : 0;
  return (
    <>
      <View style={{ height: g.park, zIndex: 1 }}>
        <Image
          pointerEvents="none"
          source={parks[p.run.theme]}
          resizeMode="stretch"
          style={{
            width: g.w,
            height: (g.park * 312) / 264,
            top: 0,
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
        orbit={p.run.orbit}
        browsing={!!browsing}
        paused={p.paused || (p.current.status !== "playing" && !p.active)}
        symbols={p.run.settings.symbols}
        motion={p.run.motion}
        low={p.low}
      />
      {!browsing && !p.active && queue[head] && (
        <View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: g.k * 28,
              height: g.k * 10,
              top: g.park * 0.956,
              backgroundColor: paint[queue[head]],
            },
          ]}
        />
      )}
      {browsing > 0 && (
        <Pressable
          accessibilityLabel={en.front}
          testID="queue-front"
          style={[styles.front, { top: g.park * 0.5 }]}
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
  indicator: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 8,
    borderRadius: 7,
    borderColor: ink.white,
    borderWidth: 1.6,
  },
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

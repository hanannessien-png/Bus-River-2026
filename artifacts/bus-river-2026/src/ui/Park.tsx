import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Layout } from "./geometry";
import type { Play } from "./usePlay";
import { sprites } from "./sprites";
import { en } from "../i18n/en";
import { rules } from "../config/levels.config";
import { ink } from "../../constants/colors";
// Sample both lanes at approximately uniform arc length, not uniform angle.
const positions = Array.from({ length: rules.visible + 1 }, (_, i) => {
  const a = ((Math.floor(i / 2) + 0.5) * Math.PI) / 12;
  const t = a - 0.126 * Math.sin(2 * a),
    lane = i % 2 ? 12 : -12;
  return {
    x: 200 - (132 + lane) * Math.sin(t),
    y: 223 + (76 + lane) * Math.cos(t),
  };
});
export function rider(i: number, g: Layout) {
  const { x, y } = positions[i];
  return { x: x * g.k, y: g.park - g.roadH * (1 - y / 360) };
}
export default function Park({ g, p }: { g: Layout; p: Play }) {
  const { head } = p.current,
    queue = p.run.session.level.queue,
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
  const size = Math.min(g.k * 23, g.roadH * 0.068),
    moving = p.active?.kind === "board" && !offset;
  return (
    <View style={{ height: g.park, overflow: "hidden" }}>
      <Image
        source={require("../../assets/game/park.png")}
        resizeMode="stretch"
        style={{ width: g.w, height: g.roadH, bottom: 0, position: "absolute" }}
      />
      <View
        testID="queue"
        accessibilityLabel={en.queue}
        style={styles.drag}
        {...drag.panHandlers}
      >
        {queue
          .slice(head + offset, head + offset + rules.visible)
          .map((c, i) => {
            const pos = rider(i, g),
              to = rider(Math.max(0, i - 1), g);
            if (moving && !i) return null;
            const animate = moving && i <= 12;
            return (
              <Animated.Image
                key={head + i + offset}
                source={sprites[c].person}
                fadeDuration={0}
                style={{
                  position: "absolute",
                  width: size,
                  height: size * 1.25,
                  left: pos.x - size / 2,
                  top: pos.y - size * 0.65,
                  zIndex: Math.round(pos.y),
                  transform: animate
                    ? [
                        {
                          translateX: p.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, to.x - pos.x],
                          }),
                        },
                        {
                          translateY: p.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, to.y - pos.y],
                          }),
                        },
                      ]
                    : [],
                }}
              />
            );
          })}
      </View>
      {max > 0 && (
        <Pressable
          accessibilityLabel={en.front}
          testID="queue-front"
          style={[styles.front, { top: g.park - g.roadH * 0.38 }]}
          onPress={() => setBrowse({ head, n: 0 })}
        >
          <Text style={styles.label}>
            {offset
              ? en.front
              : en.swipe(offset + 1, offset + rules.visible, total)}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  drag: { ...StyleSheet.absoluteFill, touchAction: "none" } as any,
  front: {
    position: "absolute",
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

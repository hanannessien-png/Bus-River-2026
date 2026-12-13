import { bends } from "./geometry";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import M from "@expo/vector-icons/MaterialCommunityIcons";
import { ink } from "../../constants/colors";
import type { Play } from "./usePlay";
import type { Layout } from "./geometry";
import type { Vehicle } from "../engine/game";
import { paint } from "../config/levels.config";
import { sprites } from "./sprites";
import { en } from "../i18n/en";
import { Mark } from "./Parade";
import { door } from "./path";
import { playSound } from "../services/audio";
import { LinearGradient } from "expo-linear-gradient";
const native = Platform.OS !== "web";
function Glove({ size }: { size: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(pulse, {
            toValue,
            duration: 530,
            useNativeDriver: native,
          }),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View
      pointerEvents="none"
      style={[styles.glove, { width: size, height: size }]}
    >
      <Animated.View
        style={[
          styles.wave,
          {
            opacity: pulse,
            transform: [
              {
                scale: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1.4, 0.7],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            {
              translateY: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 0],
              }),
            },
            {
              scale: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1.08, 0.94],
              }),
            },
          ],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 60 60">
          <Path
            d="M23 51Q12 44 9 31Q7 23 14 25L20 31V8C20 1 29 1 29 8V20Q34 15 38 21Q45 18 47 25Q54 24 54 32L51 43L46 52Z"
            fill={ink.white}
            stroke={ink.navy}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <Path
            d="M29 19v8 M38 21v7 M47 25v6"
            stroke={ink.navy}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <Rect
            x={20}
            y={47}
            width={29}
            height={10}
            rx={4}
            stroke={ink.navy}
            strokeWidth={2.5}
            fill={ink.frost}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
function Toy({
  v,
  thick,
  long,
  p,
}: {
  p: Play;
  v: Vehicle;
  thick: number;
  long: number;
}) {
  return (
    <View style={{ width: thick, height: long }}>
      <View style={[styles.shadow, { borderRadius: thick * 0.24 }]} />
      <Image
        source={sprites[v.color][v.kind]}
        resizeMode="stretch"
        fadeDuration={0}
        style={styles.fill}
      />
      {p.run.skin > 0 &&
        [0.12, 0.79].map((x) => (
          <View
            key={x}
            style={{
              position: "absolute",
              width: thick * 0.084,
              height: long * 0.64,
              top: "18%",
              left: thick * x,
              borderRadius: 6,
              backgroundColor: [ink.white, ink.gold, ink.mint, ink.white][
                p.run.skin
              ],
              borderStyle: p.run.skin === 3 ? "dotted" : "solid",
              borderWidth: p.run.skin === 3 ? 2 : 0,
              borderColor: ink.red,
            }}
          />
        ))}
      {p.run.settings.symbols && <Mark size={thick * 0.3} color={v.color} />}
    </View>
  );
}
function Piece({
  g,
  p,
  v,
  guide,
}: {
  g: Layout;
  p: Play;
  v: Vehicle;
  guide: boolean;
}) {
  const pos = g.vehicle(v),
    shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (p.bump.id === v.id)
      Animated.sequence(
        [-5, 5, -4, 3, 0].map((toValue) =>
          Animated.timing(shake, {
            toValue,
            duration: 44,
            useNativeDriver: native,
          }),
        ),
      ).start();
  }, [p.bump, v.id, shake]);
  const pending = p.pending.includes(v.id);
  return (
    <Animated.View
      style={[
        styles.center,
        {
          left: pos.x - pos.width / 2,
          top: pos.y - pos.height / 2,
          width: pos.width,
          height: pos.height,
          zIndex: guide ? 3 : 1,
          opacity: pending ? 0.48 : 1,
          transform: [{ translateX: shake }],
        },
      ]}
    >
      <Pressable
        testID={"vehicle-" + v.id}
        accessibilityRole="button"
        accessibilityLabel={en.bus(v.color, en.directions[v.dir])}
        disabled={pending}
        onPress={() => p.tap(v.id)}
        style={({ pressed }) => [
          styles.center,
          styles.fill,
          { transform: [{ scale: pressed ? 0.91 : 1 }] },
        ]}
      >
        <View
          pointerEvents="none"
          style={{ transform: [{ rotate: pos.angle + "deg" }], flexShrink: 0 }}
        >
          <Toy p={p} v={v} thick={pos.thick * 0.97} long={pos.long * 0.97} />
        </View>
      </Pressable>
      {guide && <Glove size={Math.min(62 * g.k, pos.thick * 1.25)} />}
    </Animated.View>
  );
}
function Moving({ g, p }: { g: Layout; p: Play }) {
  const step = p.active;
  if (!step) return null;
  const { v, slot } = step.target,
    end = g.bay(slot),
    from = g.vehicle(v);
  const track = (values: number[]) =>
    p.progress.interpolate({
      inputRange: values.map((_, i) => i / (values.length - 1)),
      outputRange: values,
    });
  if (step.kind === "board") return null;
  const leaving = step.kind === "leave",
    base = leaving ? end : from;
  const x = v.dir === "L" ? 0 : v.dir === "R" ? g.w : from.x,
    y = v.dir === "D" ? g.y + g.board : v.dir === "U" ? g.y : from.y;
  const side = x < g.w / 2 ? 8 * g.k : g.w - 8 * g.k;
  const routeX = leaving
    ? [end.x, end.x + 10 * g.k, g.w * 0.8, g.w + 60]
    : [
        from.x,
        x,
        v.dir === "U" ? x : side,
        v.dir === "U" ? (end.x + x) / 2 : side,
        end.x,
        end.x,
      ];
  const routeY = leaving
    ? [end.y, g.park + 12 * g.k, g.park + 12 * g.k, g.park + 12 * g.k]
    : [
        from.y,
        y,
        v.dir === "U" ? g.y - 10 * g.k : y,
        g.y - 6 * g.k,
        end.y - 3,
        end.y,
      ];
  const scale = (s: number) =>
    leaving ? 1 : track([0.97, 0.7, 0.43, s * 0.9, s * 1.12, s]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        zIndex: 7,
        left: -base.thick / 2,
        top: -base.long / 2,
        transform: [
          { translateX: track(bends(routeX)) },
          { translateY: track(bends(routeY)) },
          {
            rotate: p.progress.interpolate({
              inputRange: [0, 0.23, 0.76, 1],
              outputRange: leaving
                ? ["10deg", "35deg", "90deg", "90deg"]
                : [from.angle + "deg", from.angle + "deg", "0deg", "10deg"],
            }),
          },
          { scaleX: scale(end.thick / base.thick) },
          { scaleY: scale(end.long / base.long) },
        ],
      }}
    >
      <Toy p={p} v={v} thick={base.thick} long={base.long} />
    </Animated.View>
  );
}
export default function Traffic({ g, p }: { g: Layout; p: Play }) {
  const { current, active } = p,
    first = p.run.index === 0,
    guide = first && current.head === 0 && !active;
  const help = active?.kind === "board" ? 1 : active?.kind === "leave" ? 2 : 0;
  return (
    <>
      <View
        style={[styles.parking, { height: g.strip, top: g.park, width: g.w }]}
      >
        {Array.from({ length: 8 }, (_, i) => {
          const vip = i === 0,
            extra = i > 4 && !current.extras.includes(i);
          return (
            <Pressable
              key={i}
              disabled={!extra && !vip}
              accessibilityLabel={vip ? en.vip : en.extra}
              testID={"slot-" + i}
              onPress={() => (vip ? p.boost(2) : p.offer("extra", i))}
              style={[
                styles.slot,
                {
                  width: g.w * 0.098,
                  height: g.strip * 0.77,
                  borderColor: vip ? ink.gold : extra ? ink.mint : ink.line,
                  borderStyle: extra ? "dashed" : "solid",
                  backgroundColor: vip
                    ? ink.honey
                    : extra
                      ? ink.emerald
                      : ink.parking,
                },
              ]}
            >
              {vip ? (
                <>
                  <M name="crown" size={21 * g.k} color={ink.gold} />
                  <Text style={[styles.vip, { fontSize: 13 * g.k }]}>
                    {en.vip}
                  </Text>
                </>
              ) : extra ? (
                <M name="plus-thick" color={ink.mint} size={23 * g.k} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.floor, { height: g.board, top: g.y, width: g.w }]}>
        <LinearGradient
          colors={["#a8b3d3", "#e1e6f9", "#c8d2ee"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.inner} />
        {[0, 1].map((i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              top: "43%",
              left: i ? "94%" : "2%",
              opacity: 0.5,
            }}
          >
            <M
              name={i ? "chevron-double-right" : "chevron-double-left"}
              size={g.k * 18}
              color={ink.white}
            />
          </View>
        ))}
        {[true, false].map((left) => (
          <View
            key={String(left)}
            style={[styles.curb, left ? { left: 0 } : { right: 0 }]}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: i % 2 ? ink.curb : ink.white,
                }}
              />
            ))}
          </View>
        ))}
        {first && (
          <View
            style={[
              styles.bubble,
              { height: g.help, bottom: g.k * 8, paddingHorizontal: 16 * g.k },
            ]}
          >
            <Text
              style={[
                styles.tip,
                { fontSize: Math.min(17 * g.k, g.help * 0.52) },
              ]}
            >
              {en.guide[help]}
            </Text>
          </View>
        )}
      </View>
      {current.board.map((v) =>
        active?.kind === "park" && v.id === active.target.v.id ? null : (
          <Piece
            key={v.id}
            g={g}
            p={p}
            v={v}
            guide={p.hint === v.id || (guide && v.id === 0)}
          />
        ),
      )}
      {current.parked.map(({ v, slot, left }) => {
        if (!left) return null;
        const pos = g.bay(slot);
        return (
          <View
            key={slot}
            pointerEvents="none"
            style={[
              styles.center,
              { left: pos.x - pos.thick / 2, top: pos.y - pos.long / 2 },
            ]}
          >
            <View style={{ transform: [{ rotate: "10deg" }] }}>
              <Toy p={p} v={v} thick={pos.thick} long={pos.long} />
            </View>
            <View style={[styles.seats, { backgroundColor: paint[v.color] }]}>
              <Seats p={p} slot={slot} left={left} />
            </View>
          </View>
        );
      })}
      {active?.times && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: door(active.target.slot, g).x - 6,
            top: door(active.target.slot, g).y - 6,
            zIndex: 4,
            width: 12,
            height: 15,
            borderRadius: 3,
            borderWidth: 2,
            borderColor: ink.yellow,
            backgroundColor: ink.navy,
            transform: [{ rotate: "10deg" }],
          }}
        />
      )}
      <Moving p={p} g={g} />
    </>
  );
}
function Seats({ p, slot, left }: { p: Play; slot: number; left: number }) {
  const active = p.active,
    times = active?.times,
    [n, setN] = React.useState(0);
  useEffect(() => {
    setN(0);
    if (!times || !active || active.target.slot !== slot) return;
    let prev = 0;
    const id = p.progress.addListener(({ value }) => {
      const count = times.filter(
        (t) =>
          t + active.ms - times[times.length - 1] - 36 <= value * active.ms,
      ).length;
      if (count !== prev) {
        prev = count;
        setN(count);
        playSound("board");
      }
    });
    return () => p.progress.removeListener(id);
  }, [active, slot, p.progress, times]);
  return <Text style={styles.count}>{Math.max(0, left - n)}</Text>;
}
const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%" },
  center: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  shadow: {
    position: "absolute",
    top: 5,
    left: "7%",
    right: "1%",
    bottom: -4,
    backgroundColor: ink.shadow,
  },
  glove: {
    position: "absolute",
    left: "-28%",
    top: "52%",
    transform: [{ rotate: "28deg" }],
  },
  wave: {
    position: "absolute",
    width: "86%",
    height: "86%",
    borderWidth: 3,
    borderRadius: 80,
    top: "-31%",
    borderColor: ink.white,
  },
  parking: {
    position: "absolute",
    backgroundColor: ink.asphalt,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: "4.8%",
    borderColor: ink.parking,
    borderTopWidth: 4,
    borderBottomWidth: 4,
  },
  slot: {
    borderRadius: 7,
    borderWidth: 2.4,
    transform: [{ skewX: "-10deg" }],
    alignItems: "center",
    justifyContent: "center",
  },
  vip: { color: ink.gold, fontFamily: "Fredoka" },
  seats: {
    position: "absolute",
    bottom: -12,
    minWidth: 24,
    height: 21,
    paddingHorizontal: 4,
    alignItems: "center",
    borderColor: ink.white,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  count: {
    color: ink.white,
    fontFamily: "Fredoka",
    fontSize: 13,
    textShadowColor: ink.navy,
    textShadowRadius: 2,
    textShadowOffset: { width: 1, height: 1 },
  },
  floor: {
    position: "absolute",
    backgroundColor: ink.lot,
    alignItems: "center",
    borderTopWidth: 4,
    borderColor: ink.curb,
  },
  inner: {
    position: "absolute",
    inset: 10,
    borderWidth: 2,
    borderRadius: 18,
    borderColor: ink.paint,
    borderStyle: "dashed",
  },
  curb: { position: "absolute", height: "100%", width: 6 },
  bubble: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ink.white,
    borderColor: ink.curb,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 24,
  },
  tip: { color: ink.navy, fontFamily: "Fredoka" },
});

import React, { useEffect, useRef } from "react";
import {
  Animated,
  Platform,
  Easing,
  View,
  StyleSheet,
  Pressable,
  Text,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import M from "@expo/vector-icons/MaterialCommunityIcons";
import { Button } from "./Controls";

import { en } from "../i18n/en";
import type { Play } from "./usePlay";
import type { Layout } from "./geometry";

import { hp } from "./homePalette";

const nav = [
  ["shop", "storefront", hp.tangerine],
  ["daily", "gift", hp.coral],
  ["wheel", "ferris-wheel", hp.lagoon],
  ["tasks", "clipboard-check", hp.teal],
  ["medals", "trophy", hp.sun],
] as const;

const native = Platform.OS !== "web";
function loop(v: Animated.Value, ms: number, delay = 0) {
  return Animated.loop(
    Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, {
        toValue: 1,
        duration: ms,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: native,
      }),
      Animated.timing(v, {
        toValue: 0,
        duration: ms,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: native,
      }),
    ]),
  );
}
function useWave(ms: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = loop(v, ms, delay);
    a.start();
    return () => a.stop();
  }, [v, ms, delay]);
  return v;
}
function useLinear(ms: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration: ms,
        easing: Easing.linear,
        useNativeDriver: native,
      }),
    );
    a.start();
    return () => a.stop();
  }, [v, ms]);
  return v;
}

export function Coins({ n }: { n: number }) {
  return (
    <View style={s.money}>
      <M name="circle-multiple" size={26} color={hp.sun} style={s.shadow} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[s.text, { fontSize: 20, maxWidth: 100 }]}
      >
        {n}
      </Text>
    </View>
  );
}

function Letters({
  line,
  size,
  color,
  edge,
}: {
  line: string;
  size: number;
  color: string;
  edge: string;
}) {
  const text = {
    fontSize: size,
    lineHeight: size * 1.3,
    letterSpacing: -size * 0.014,
  };
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      {Array.from({ length: 12 }, (_, i) => (
        <Text
          key={i}
          allowFontScaling={false}
          style={[
            s.text,
            text,
            {
              position: "absolute",
              color: edge,
              transform: [
                { translateX: Math.sin((i * Math.PI) / 6) * size * 0.08 },
                {
                  translateY:
                    (Math.cos((i * Math.PI) / 6) * 0.08 + 0.05) * size,
                },
              ],
            },
          ]}
        >
          {line}
        </Text>
      ))}
      <Text
        allowFontScaling={false}
        style={[s.text, s.shadow, text, { color }]}
      >
        {line}
      </Text>
    </View>
  );
}

function Title({ k }: { k: number }) {
  const bob = useWave(1800);
  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * k] });
  const rot = bob.interpolate({
    inputRange: [0, 1],
    outputRange: ["-5deg", "-3deg"],
  });
  const yr = useWave(900, 300);
  const ys = yr.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  return (
    <Animated.View
      style={{
        alignItems: "center",
        transform: [{ translateY: ty }, { rotate: rot }],
      }}
    >
      <Letters line={en.title} size={63 * k} color={hp.cream} edge={hp.plum} />
      <Animated.View style={{ marginTop: -20 * k, transform: [{ scale: ys }] }}>
        <View
          style={[
            s.yearChip,
            { paddingHorizontal: 16 * k, borderRadius: 20 * k },
          ]}
        >
          <Letters line={en.year} size={32 * k} color={hp.sun} edge={hp.plum} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function Birds({ w, y, k }: { w: number; y: number; k: number }) {
  const v = useLinear(16600);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: y,
        left: 0,
        flexDirection: "row",
        opacity: 0.63,
        transform: [
          {
            translateX: v.interpolate({
              inputRange: [0, 1],
              outputRange: [-80 * k, w + 50 * k],
            }),
          },
          {
            translateY: v.interpolate({
              inputRange: [0, 0.4, 0.8, 1],
              outputRange: [-24 * k, 10 * k, 0, -18 * k],
            }),
          },
        ],
      }}
    >
      {[11, 15, 11].map((n, i) => (
        <M
          key={i}
          name="bird"
          size={n * k}
          color={hp.plum}
          style={{ marginTop: i === 1 ? 0 : 9 * k, marginRight: 4 * k }}
        />
      ))}
    </Animated.View>
  );
}
function Sparkle({
  x,
  y,
  k,
  d,
}: {
  x: number;
  y: number;
  k: number;
  d: number;
}) {
  const v = useWave(700, d);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: v,
        transform: [
          {
            scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
          },
          { rotate: "45deg" },
        ],
      }}
    >
      <View
        style={{
          width: 8 * k,
          height: 8 * k,
          backgroundColor: hp.glint,
          borderRadius: 2,
        }}
      />
    </Animated.View>
  );
}

function PlayButton({ p, k, top }: { p: Play; k: number; top: number }) {
  const press = useRef(new Animated.Value(1)).current;
  const pulse = useWave(1100);
  const shine = useLinear(2600);
  const halo = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const haloO = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0],
  });
  const sx = shine.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [-160 * k, 300 * k, 300 * k],
  });
  const to = (v: number) =>
    Animated.spring(press, {
      toValue: v,
      useNativeDriver: native,
      speed: 40,
      bounciness: 12,
    }).start();
  const W = 258 * k,
    H = 92 * k;
  return (
    <View
      style={{
        position: "absolute",
        top,
        width: W,
        height: H,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 60,
            borderWidth: 4,
            borderColor: hp.sun,
            opacity: haloO,
            transform: [{ scale: halo }],
          },
        ]}
      />
      <Animated.View
        style={{ width: W, height: H, transform: [{ scale: press }] }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={p.run.started ? en.continue : en.play}
          testID="play"
          onPressIn={() => to(0.92)}
          onPressOut={() => to(1)}
          onPress={() => p.show("game")}
          style={s.play}
        >
          <LinearGradient
            colors={[hp.sunLight, hp.sun, hp.tangerine]}
            style={s.playFace}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                s.shine,
                { transform: [{ translateX: sx }, { rotate: "20deg" }] },
              ]}
            />
            <View
              style={[
                s.playDisc,
                { width: 54 * k, height: 54 * k, borderRadius: 27 * k },
              ]}
            >
              <M name="play" size={40 * k} color={hp.cream} />
            </View>
            <View>
              <Text
                style={[
                  s.text,
                  s.shadow,
                  { fontSize: 33 * k, lineHeight: 37 * k },
                ]}
              >
                {p.run.started ? en.continue : en.play}
              </Text>
              <Text style={[s.text, { color: hp.plum, fontSize: 16 * k }]}>
                {en.level(p.run.index + 1)}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function NavItem({
  page,
  icon,
  color,
  k,
  dot,
  onPress,
  i,
}: {
  page: (typeof nav)[number][0];
  icon: (typeof nav)[number][1];
  color: string;
  k: number;
  dot: boolean;
  onPress: () => void;
  i: number;
}) {
  const press = useRef(new Animated.Value(1)).current;
  const nudge = useWave(1500, i * 260);
  const ty = nudge.interpolate({
    inputRange: [0, 1],
    outputRange: [0, dot ? -5 * k : -2 * k],
  });
  const to = (v: number) =>
    Animated.spring(press, {
      toValue: v,
      useNativeDriver: native,
      speed: 40,
      bounciness: 14,
    }).start();
  return (
    <Pressable
      accessibilityRole="button"
      testID={page}
      onPressIn={() => to(0.86)}
      onPressOut={() => to(1)}
      onPress={onPress}
      style={s.link}
    >
      <Animated.View
        style={{
          alignItems: "center",
          gap: 5,
          transform: [{ translateY: ty }, { scale: press }],
        }}
      >
        <LinearGradient
          colors={[color, hp.plumSoft]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1.4 }}
          style={[
            s.navIcon,
            { width: 56 * k, height: 56 * k, borderRadius: 19 * k },
          ]}
        >
          <M name={icon} color={hp.cream} style={s.shadow} size={33 * k} />
          {dot && <View style={s.dot} />}
        </LinearGradient>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[s.text, s.shadow, { fontSize: 13 * k }]}
        >
          {en[page]}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function Home({ p, g }: { p: Play; g: Layout }) {
  const { w, h, top } = g,
    play = h - top,
    k = Math.min(w / 400, play / 635);
  const drift = useWave(7000);
  const heroScale = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [1.035, 1.065],
  });
  const heroX = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [-4 * k, 4 * k],
  });
  const artHeight = Math.max(h, Math.min(w * 2.01, h * 1.11));
  return (
    <View
      style={{
        width: w,
        height: h + g.bottom,
        alignItems: "center",
        backgroundColor: hp.plum,
        overflow: "hidden",
      }}
    >
      <Animated.Image
        source={require("../../assets/images/home-hero.jpg")}
        resizeMode="stretch"
        style={{
          position: "absolute",
          top: (h - artHeight) * 0.52,
          left: 0,
          width: w,
          height: artHeight,
          transform: [{ scale: heroScale }, { translateX: heroX }],
        }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[
          hp.skyVeil,
          "transparent",
          "transparent",
          hp.plumVeil,
          hp.plum,
        ]}
        locations={[0, 0.28, 0.56, 0.706, 0.925]}
        style={StyleSheet.absoluteFill}
      />
      <Birds w={w} y={top + play * 0.247} k={k} />
      {[
        [0.59, 0.45, 0],
        [0.91, 0.542, 520],
        [0.728, 0.55, 1170],
        [0.248, 0.413, 118],
        [0.96, 0.506, 900],
      ].map(([x, y, d], i) => (
        <Sparkle key={i} x={w * x} y={h * y} k={k} d={d} />
      ))}
      <View style={{ position: "absolute", top: top + play * 0.078 }}>
        <Title k={k} />
      </View>
      <View style={[s.top, { top: top + 6 }]}>
        <Coins n={p.run.coins} />
        <Button
          name="cog"
          label={en.settings}
          onPress={() => p.show("settings")}
          size={50 * k}
        />
      </View>
      <PlayButton p={p} k={k} top={top + play * 0.665} />
      <View style={[s.nav, { top: top + play * 0.84 }]}>
        {nav.map(([page, icon, color], i) => (
          <NavItem
            key={page}
            i={i}
            page={page}
            icon={icon}
            color={color}
            k={k}
            dot={
              (page === "daily" && !p.run.daily.claimed) ||
              (page === "wheel" && !p.run.daily.spun)
            }
            onPress={() => p.show(page)}
          />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  top: {
    position: "absolute",
    width: "91%",
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
  },
  text: { fontFamily: "Fredoka", color: hp.cream, textAlign: "center" },
  money: {
    paddingRight: 15,
    paddingLeft: 6,
    gap: 8,
    backgroundColor: hp.plumGlass,
    borderColor: hp.sun,
    borderWidth: 2,
    height: 39,
    alignItems: "center",
    flexDirection: "row",
    borderRadius: 24,
  },
  shadow: {
    textShadowRadius: 1,
    textShadowColor: hp.shade,
    textShadowOffset: { width: 0, height: 3 },
  },
  yearChip: {
    backgroundColor: hp.coral,
    borderWidth: 3,
    borderColor: hp.cream,
    paddingBottom: 2,
  },
  play: {
    flex: 1,
    backgroundColor: hp.ember,
    borderWidth: 4,
    borderColor: hp.plum,
    borderRadius: 60,
    paddingBottom: 6,
  },
  playFace: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderRadius: 60,
    borderColor: hp.sunLight,
    borderWidth: 3,
    overflow: "hidden",
    paddingRight: 10,
  },
  shine: {
    position: "absolute",
    left: 0,
    top: -30,
    bottom: -30,
    width: 36,
    backgroundColor: hp.glintSoft,
  },
  playDisc: {
    backgroundColor: hp.coral,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: hp.cream,
    paddingLeft: 3,
  },
  nav: {
    position: "absolute",
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  link: { alignItems: "center", width: "20%" },
  navIcon: {
    borderColor: hp.cream,
    borderWidth: 2.5,
    borderBottomColor: hp.plum,
    borderBottomWidth: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    right: -6,
    top: -6,
    width: 16,
    height: 16,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: hp.cream,
    backgroundColor: hp.ruby,
  },
});

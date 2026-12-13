import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import M from "@expo/vector-icons/MaterialCommunityIcons";
import { ink } from "../../constants/colors";
import { en } from "../i18n/en";
import { economy } from "../config/economy.config";

import { sprites } from "./sprites";
import type { Play } from "./usePlay";
import type { Layout } from "./geometry";
type Icon = React.ComponentProps<typeof M>["name"];
export function Button({
  name,
  label,
  onPress,
  size,
  badge,
}: {
  name: Icon;
  label: string;
  onPress: () => void;
  size: number;
  badge?: number;
}) {
  return (
    <Pressable
      testID={label}
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={3}
      onPress={onPress}
      style={({ pressed }) => [
        s.round,
        s.raised,
        {
          height: size,
          width: size,
          transform: [{ scale: pressed ? 0.9 : 1 }],
        },
      ]}
    >
      <LinearGradient colors={ink.blue} style={[s.center, s.round, s.gloss]}>
        <M
          name={name}
          color={name === "lightbulb-on" ? ink.yellow : ink.white}
          size={size * 0.61}
          style={s.depth}
        />
      </LinearGradient>
      {badge != null && (
        <View style={[s.badge, { width: size * 0.44, height: size * 0.44 }]}>
          <Text style={[s.text, { fontSize: size * 0.27 }]}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}
export function Hud({ g, p }: { g: Layout; p: Play }) {
  const size = Math.min(51 * g.k, (g.park - g.top) * 0.214);
  return (
    <View style={[s.hud, { top: g.top + 3 }]} pointerEvents="box-none">
      <View style={{ gap: size * 0.18, alignItems: "center" }}>
        <Button
          name="undo-variant"
          label={en.undo}
          badge={p.free}
          size={size}
          onPress={p.rewind}
        />
        <Button
          name="lightbulb-on"
          label={en.hint}
          size={size * 0.79}
          onPress={() => p.offer("hint")}
        />
      </View>
      <View style={[s.sign, { height: size * 1.03, minWidth: 156 * g.k }]}>
        <LinearGradient colors={ink.blue} style={[s.signFace, s.gloss]}>
          <View style={s.bolt} />
          <Text
            style={[
              s.text,
              s.depth,
              { fontSize: size * 0.58, lineHeight: size * 0.73 },
            ]}
          >
            {en.level(p.run.index + 1)}
          </Text>
          <View style={s.bolt} />
        </LinearGradient>
      </View>
      <Button
        name="pause"
        label={en.pause}
        size={size}
        onPress={() => p.pause(true)}
      />
    </View>
  );
}
export function Power({ index, size }: { index: number; size: number }) {
  if (index === 1)
    return (
      <View style={s.row}>
        {[sprites.red.person, sprites.yellow.person, sprites.green.person].map(
          (src, i) => (
            <Image
              key={i}
              source={src}
              style={{
                height: size * (i === 1 ? 0.8 : 0.64),
                width: size * (i === 1 ? 0.64 : 0.51),
                marginHorizontal: -size * 0.073,
                marginTop: i === 1 ? -4 : 4,
                zIndex: i === 1 ? 1 : 0,
              }}
            />
          ),
        )}
      </View>
    );
  return (
    <View style={s.center}>
      <M
        name={index ? "crown" : "shuffle-variant"}
        color={index ? ink.gold : ink.white}
        size={size}
        style={[s.depth, { transform: [{ rotate: index ? "-9deg" : "0deg" }] }]}
      />
      {index === 2 && (
        <M
          name="diamond-stone"
          size={size * 0.26}
          color={ink.red}
          style={{ position: "absolute", top: size * 0.48 }}
        />
      )}
    </View>
  );
}
export function Tray({ g, p }: { g: Layout; p: Play }) {
  const h = g.tray * 0.74;
  return (
    <View style={[s.tray, { top: g.y + g.board, height: g.tray }]}>
      {economy.boosters.map((level, i) => {
        const locked = level > p.run.index + 1;
        return (
          <Pressable
            key={level}
            accessibilityLabel={en.gates[i]}
            accessibilityRole="button"
            testID={"power-" + i}
            onPress={() => p.boost(i)}
            style={({ pressed }) => [
              s.tile,
              s.raised,
              {
                width: h * 1.12,
                height: h,
                transform: [{ scale: pressed ? 0.93 : 1 }],
              },
            ]}
          >
            <LinearGradient style={[s.tileFace, s.gloss]} colors={ink.blue}>
              <Power index={i} size={h * 0.55} />
              <Text
                style={[
                  s.text,
                  s.depth,
                  { fontSize: h * 0.19, lineHeight: h * 0.23 },
                ]}
              >
                {locked ? en.level(level) : en.gates[i]}
              </Text>
            </LinearGradient>
            <View style={[s.lock, { width: h * 0.36, height: h * 0.36 }]}>
              {locked ? (
                <M name="lock" size={h * 0.239} color={ink.gold} />
              ) : (
                <Text style={s.text}>{p.current.charges[i]}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
const s = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  hud: {
    position: "absolute",
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: "4%",
    zIndex: 9,
  },
  round: { borderRadius: 99 },
  raised: {
    backgroundColor: ink.button,
    borderWidth: 2.4,
    borderColor: ink.navy,
    paddingBottom: 3,
  },
  gloss: {
    flex: 1,
    width: "100%",
    borderWidth: 1.8,
    borderColor: ink.pale,
    borderTopWidth: 3,
    borderTopColor: ink.frost,
  },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    borderRadius: 40,
    backgroundColor: ink.red,
    borderWidth: 1.6,
    borderColor: ink.white,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontFamily: "Fredoka",
    color: ink.white,
    fontSize: 16,
    textAlign: "center",
  },
  depth: {
    textShadowColor: ink.darkBlue,
    textShadowRadius: 1,
    textShadowOffset: { width: 0, height: 2 },
  },
  sign: {
    borderRadius: 21,
    backgroundColor: ink.button,
    borderWidth: 2.6,
    borderColor: ink.navy,
    paddingBottom: 4,
  },
  signFace: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    gap: 9,
    borderRadius: 18,
  },
  bolt: {
    width: 8,
    height: 8,
    borderRadius: 6,
    backgroundColor: ink.gold,
    borderBottomColor: ink.copper,
    borderBottomWidth: 2,
  },
  tray: {
    width: "100%",
    position: "absolute",
    backgroundColor: ink.tray,
    borderTopWidth: 4,
    borderColor: ink.navyFade,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  tile: { borderRadius: 19, borderWidth: 3, paddingBottom: 4 },
  tileFace: {
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  lock: {
    position: "absolute",
    right: -7,
    top: -7,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    borderWidth: 2,
    borderColor: ink.pale,
    backgroundColor: ink.navy,
  },
});

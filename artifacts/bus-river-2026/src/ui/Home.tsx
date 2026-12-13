import React from "react";
import { Image, View, StyleSheet, Pressable, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import M from "@expo/vector-icons/MaterialCommunityIcons";
import { Button } from "./Controls";
import { ink } from "../../constants/colors";
import { en } from "../i18n/en";
import type { Play } from "./usePlay";
import type { Layout } from "./geometry";
import { sprites } from "./sprites";
const nav = [
  ["shop", "storefront", "#ff9923"],
  ["daily", "gift", "#ee4882"],
  ["wheel", "ferris-wheel", "#9e4cfb"],
  ["tasks", "clipboard-check", "#179fee"],
  ["medals", "trophy", "#f5ad17"],
] as const;
export function Coins({ n }: { n: number }) {
  return (
    <View style={s.money}>
      <M name="circle-multiple" size={26} color={ink.gold} style={s.shadow} />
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
}: {
  line: string;
  size: number;
  color: string;
}) {
  const text = {
    fontSize: size,
    lineHeight: size * 1.3,
    letterSpacing: -size * 0.035,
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
              color: ink.navy,
              transform: [
                { translateX: Math.sin((i * Math.PI) / 6) * size * 0.074 },
                {
                  translateY:
                    (Math.cos((i * Math.PI) / 6) * 0.081 + 0.036) * size,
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
export function Home({ p, g }: { p: Play; g: Layout }) {
  const { w, h, top } = g,
    play = h - top,
    k = Math.min(w / 400, play / 635),
    hero = play * 0.735;
  return (
    <LinearGradient
      colors={["#168ffc", "#137cc6", "#70cd34", "#5fbe35"]}
      style={{ width: w, height: h, alignItems: "center" }}
    >
      <Image
        source={require("../../assets/images/title.png")}
        resizeMode="stretch"
        style={{
          position: "absolute",
          top: top + 27 * k,
          height: hero,
          width: w,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: top + 52 * k,
          alignItems: "center",
          transform: [{ rotate: "-5deg" }],
        }}
      >
        <Letters line={en.title} size={62 * k} color={ink.white} />
        <View style={{ marginTop: -18 * k }}>
          <Letters line={en.year} size={38 * k} color={ink.gold} />
        </View>
      </View>
      <View style={[s.top, { top: top + 4 }]}>
        <Coins n={p.run.coins} />
        <Button
          name="cog"
          label={en.settings}
          onPress={() => p.show("settings")}
          size={50 * k}
        />
      </View>
      <View
        style={{
          position: "absolute",
          top: top + 27 * k + hero * 0.702,
          flexDirection: "row",
          alignItems: "flex-end",
        }}
      >
        {[
          sprites.purple,
          sprites.yellow,
          sprites.green,
          sprites.blue,
          sprites.red,
        ].map((v, i) => (
          <Image
            key={i}
            source={v.person}
            style={{
              width: (31 + i) * k,
              height: (43 + i) * k,
              marginHorizontal: 1,
              transform: [{ translateY: (i % 2) * 4 }],
            }}
          />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        testID="play"
        onPress={() => p.show("game")}
        style={({ pressed }) => [
          s.play,
          {
            height: 89 * k,
            width: 252 * k,
            top: top + play * 0.654,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={["#cfff54", "#81e722", "#31be39"]}
          style={s.playFace}
        >
          <M name="play" size={52 * k} color={ink.white} style={s.shadow} />
          <View>
            <Text
              style={[
                s.text,
                s.shadow,
                { fontSize: 32 * k, lineHeight: 36 * k },
              ]}
            >
              {p.run.started ? en.continue : en.play}
            </Text>
            <Text style={[s.text, { color: "#16652d", fontSize: 17 * k }]}>
              {en.level(p.run.index + 1)}
            </Text>
          </View>
        </LinearGradient>
      </Pressable>
      <View style={[s.nav, { height: play * 0.183 }]}>
        {nav.map(([page, icon, color]) => (
          <Pressable
            key={page}
            accessibilityRole="button"
            testID={page}
            onPress={() => p.show(page)}
            style={({ pressed }) => [
              s.link,
              { transform: [{ scale: pressed ? 0.9 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={[color, "#ffffff15"]}
              style={[
                s.navIcon,
                {
                  backgroundColor: color,
                  width: k * 56,
                  height: k * 56,
                  borderRadius: 18 * k,
                },
              ]}
            >
              <M name={icon} color={ink.white} style={s.shadow} size={35 * k} />
              {((page === "daily" && !p.run.daily.claimed) ||
                (page === "wheel" && !p.run.daily.spun)) && (
                <View style={s.dot} />
              )}
            </LinearGradient>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[s.text, { fontSize: 13 * k }]}
            >
              {en[page]}
            </Text>
          </Pressable>
        ))}
      </View>
    </LinearGradient>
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
  text: { fontFamily: "Fredoka", color: ink.white, textAlign: "center" },
  money: {
    paddingRight: 15,
    paddingLeft: 6,
    gap: 8,
    backgroundColor: ink.navy,
    borderColor: ink.pale,
    borderWidth: 2,
    height: 39,
    alignItems: "center",
    flexDirection: "row",
    borderRadius: 24,
  },
  shadow: {
    textShadowRadius: 1,
    textShadowColor: ink.shadow,
    textShadowOffset: { width: 0, height: 3 },
  },
  play: {
    position: "absolute",
    backgroundColor: "#18722b",
    borderWidth: 4,
    borderColor: "#124c38",
    borderRadius: 50,
    paddingBottom: 5,
  },
  playFace: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 50,
    borderColor: "#dcff7d",
    borderWidth: 3,
    paddingRight: 12,
  },
  nav: {
    position: "absolute",
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    width: "100%",
    backgroundColor: ink.tray,
    borderTopWidth: 4,
    borderColor: ink.navyFade,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  link: { alignItems: "center", gap: 6, width: "20%" },
  navIcon: {
    borderColor: "#ffffff99",
    borderWidth: 2.5,
    borderBottomColor: ink.navy,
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
    borderColor: ink.white,
    backgroundColor: ink.red,
  },
});

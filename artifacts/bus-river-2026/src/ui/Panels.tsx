import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Animated,
  Easing,
  Platform,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import M from "@expo/vector-icons/MaterialCommunityIcons";
import Svg, { Path } from "react-native-svg";
import { ink } from "../../constants/colors";
import { en } from "../i18n/en";
import type { Play } from "./usePlay";
import type { Layout } from "./geometry";
import { economy, prices, rewards } from "../config/economy.config";
import { Power } from "./Controls";
import { noFreeBay } from "../engine/game";
import { parks } from "./Park";
import { Coins } from "./Home";
import { sprites } from "./sprites";
import { playSound } from "../services/audio";
const native = Platform.OS !== "web";
type Icon = React.ComponentProps<typeof M>["name"];
function Label({
  children,
  big = false,
}: {
  children: React.ReactNode;
  big?: boolean;
}) {
  return <Text style={[s.text, big && s.title]}>{children}</Text>;
}
function Action({
  title,
  act,
  disabled,
  ad = false,
  mini = false,
  red = false,
  icon,
}: {
  title: string;
  act: () => void;
  disabled?: boolean;
  ad?: boolean;
  mini?: boolean;
  red?: boolean;
  icon?: Icon;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={title}
      disabled={disabled}
      onPress={act}
      style={({ pressed }) => [
        s.action,
        {
          opacity: disabled ? 0.52 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
          backgroundColor: disabled
            ? ink.curb
            : red
              ? ink.red
              : ad
                ? ink.grape
                : mini
                  ? ink.sky
                  : ink.green,
        },
        mini && s.small,
      ]}
    >
      {(icon || ad) && (
        <M
          name={icon ?? "movie-play"}
          color={icon === "circle-multiple" ? ink.yellow : ink.white}
          size={mini ? 18 : 23}
        />
      )}
      <Text style={[s.text, s.btn, { fontSize: mini ? 15 : 19 }]}>{title}</Text>
    </Pressable>
  );
}
function Toggles({ p, full = false }: { p: Play; full?: boolean }) {
  return (
    <>
      {(Object.keys(en.settingsLabels) as (keyof typeof en.settingsLabels)[])
        .slice(0, full ? 4 : 3)
        .map((key) => (
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: p.run.settings[key] }}
            testID={key}
            key={key}
            onPress={() => p.toggle(key)}
            style={s.row}
          >
            <Label>{en.settingsLabels[key]}</Label>
            <M
              name={p.run.settings[key] ? "toggle-switch" : "toggle-switch-off"}
              color={p.run.settings[key] ? ink.green : ink.curb}
              size={38}
            />
          </Pressable>
        ))}
    </>
  );
}
function Shop({ p }: { p: Play }) {
  const r = p.run;
  return (
    <>
      <Action title={`${en.free}  +${rewards.free}`} ad act={p.freeCoins} />
      <Label big>{en.packs}</Label>
      {en.gates.map((name, i) => (
        <View key={name} style={s.row}>
          <View style={s.pic}>
            <Power index={i} size={33} />
          </View>
          <Label>{`${name} ×${prices.packSize}`}</Label>
          <Action
            title={String(prices.pack[i])}
            act={() => p.shop("pack", i)}
            icon="circle-multiple"
            mini
          />
        </View>
      ))}
      {(["skins", "themes"] as const).map((key) => (
        <React.Fragment key={key}>
          <Label big>{key === "skins" ? en.looks : en.parks}</Label>
          {en[key].map((name, i) => {
            const type = key === "skins" ? "skin" : "theme",
              owned = r[key].includes(i),
              selected = r[type] === i;
            return (
              <View key={name} style={s.row}>
                {type === "theme" ? (
                  <Image source={parks[i]} style={s.pic} />
                ) : (
                  <View style={s.pic}>
                    <Image
                      source={sprites.red.bus}
                      resizeMode="stretch"
                      style={{
                        width: 19,
                        height: 43,
                        transform: [{ rotate: "90deg" }],
                      }}
                    />
                    {i > 0 && (
                      <View
                        style={[
                          s.stripe,
                          {
                            backgroundColor: [
                              ink.white,
                              ink.gold,
                              ink.mint,
                              ink.white,
                            ][i],
                          },
                        ]}
                      />
                    )}
                  </View>
                )}
                <Label>{name}</Label>
                <Action
                  title={
                    selected
                      ? en.equipped
                      : owned
                        ? en.equip
                        : String(prices[key][i])
                  }
                  disabled={selected}
                  mini
                  icon={owned ? undefined : "circle-multiple"}
                  act={() => p.shop(type, i)}
                />
              </View>
            );
          })}
        </React.Fragment>
      ))}
    </>
  );
}
function Goals({ p, medal }: { p: Play; medal: boolean }) {
  const r = p.run;
  return (
    <>
      {(medal ? Array.from({ length: 20 }, (_, i) => i) : r.daily.missions).map(
        (i) => {
          const key = medal ? Math.floor(i / 5) : i,
            target = medal
              ? rewards.achievements[key][i % 5]
              : rewards.missions[i],
            score = (medal ? r.stats : r.daily.stats)[key],
            done = (medal ? r.medals : r.daily.taken).includes(i);
          return (
            <View key={i} style={s.row}>
              <View style={{ flex: 1, alignItems: "flex-start", gap: 5 }}>
                <Text style={[s.text, { textAlign: "left" }]}>
                  {en.goals[key]}
                </Text>
                <View style={s.track}>
                  <View
                    style={{
                      backgroundColor: ink.green,
                      width: `${Math.min(100, (100 * score) / target)}%`,
                      height: "100%",
                    }}
                  />
                </View>
                <Label>{`${Math.min(target, score)} / ${target}`}</Label>
              </View>
              <Action
                mini
                title={
                  done
                    ? en.claimed
                    : en.reward(
                        medal ? rewards.achievementCoins : rewards.missionCoins,
                      )
                }
                icon={done ? "check" : "circle-multiple"}
                act={() => p.award(medal, i)}
                disabled={done || score < target}
              />
            </View>
          );
        },
      )}
    </>
  );
}
function Daily({ p }: { p: Play }) {
  const r = p.run;
  return (
    <>
      <View style={s.days}>
        {rewards.daily.map((n, i) => {
          const today = r.daily.claimed ? (r.cycle + 6) % 7 : r.cycle;
          return (
            <View
              key={i}
              style={[
                s.day,
                {
                  borderColor: today === i ? ink.sun : ink.frost,
                  backgroundColor: today === i ? "#fff7c8" : ink.white,
                },
              ]}
            >
              <Label>{en.day(i + 1)}</Label>
              <M
                name={
                  i < r.cycle || (r.daily.claimed && r.cycle === 0)
                    ? "check-circle"
                    : "circle-multiple"
                }
                size={28}
                color={ink.gold}
              />
              <Label>{`${n}${i === 6 ? " + " + en.gates[1] : ""}`}</Label>
            </View>
          );
        })}
      </View>
      {r.daily.claimed ? (
        <Label>{en.tomorrow}</Label>
      ) : (
        <>
          <Action title={en.claim} act={() => p.gift(false)} />
          <Action ad title={en.dailyDouble} act={() => p.gift(true)} />
        </>
      )}
    </>
  );
}
const prize = (n: number) => (n < 0 ? en.gates[-n - 1] : en.reward(n));
function Wheel({ p }: { p: Play }) {
  const rot = useRef(new Animated.Value(0)).current,
    [rolling, set] = useState(false);
  const { spinIndex, turns, daily } = p.run;
  const completed = useRef(-1);
  useEffect(() => {
    if (spinIndex < 0 || p.busy || completed.current === turns) return;
    set(true);
    rot.setValue(0);
    const m = Animated.timing(rot, {
      toValue: 1800 - spinIndex * 45,
      duration: 2700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    });
    m.start(({ finished }) => {
      if (finished) {
        completed.current = turns;
        set(false);
        playSound("coin");
      }
    });
    return () => m.stop();
  }, [turns, spinIndex, rot, p.busy]);
  return (
    <>
      <View style={{ alignItems: "center" }}>
        <Animated.View
          style={[
            s.wheel,
            {
              transform: [
                {
                  rotate: rot.interpolate({
                    inputRange: [0, 360],
                    outputRange: ["0deg", "360deg"],
                  }),
                },
              ],
            },
          ]}
        >
          <Svg width={220} height={220}>
            {rewards.wheel.map((n, i) => (
              <Path
                key={i}
                d="M110 110L68 8A110 110 0 0 1 152 8Z"
                fill={[ink.red, ink.sky, ink.grape, ink.green][i % 4]}
                transform={`rotate(${45 * i} 110 110)`}
              />
            ))}
          </Svg>
          {rewards.wheel.map((n, i) => (
            <View
              key={i}
              style={[
                StyleSheet.absoluteFill,
                s.sector,
                { transform: [{ rotate: 45 * i + "deg" }] },
              ]}
            >
              <Text style={[s.text, s.btn, { fontSize: 14, marginTop: 19 }]}>
                {prize(n)}
              </Text>
            </View>
          ))}
          <View style={s.hub}>
            <M name="star" size={28} color={ink.yellow} />
          </View>
        </Animated.View>
        <M
          name="menu-down"
          color={ink.navy}
          size={48}
          style={{ position: "absolute", top: -24 }}
        />
      </View>
      {spinIndex >= 0 && !p.busy && !rolling && (
        <Label
          big
        >{`${en.rewarded}: ${prize(rewards.wheel[spinIndex])}`}</Label>
      )}
      <Action
        title={daily.spun ? en.again : en.spin}
        ad={daily.spun}
        disabled={rolling}
        act={p.wheel}
      />
    </>
  );
}
function Content({ p }: { p: Play }) {
  const r = p.run,
    page = r.page,
    i = r.choice;
  if (r.frozen && ["daily", "wheel", "tasks"].includes(page))
    return <Label>{en.frozen}</Label>;
  switch (page) {
    case "settings":
      return (
        <>
          <Toggles p={p} full />
          {p.privacy && <Action title={en.privacy} act={p.options} />}
          <Action title={en.policy} mini act={() => p.link(true)} />
          <Action title={en.support} mini act={() => p.link(false)} />
          <Action red title={en.reset} act={() => p.show("reset")} />
          <Label>{en.version}</Label>
        </>
      );
    case "reset":
      return (
        <>
          <Label>{en.resetText}</Label>
          <Action title={en.confirm} red act={p.reset} />
          <Action title={en.cancel} act={p.close} />
        </>
      );
    case "policy":
      return <Label>{en.policyText}</Label>;
    case "shop":
      return <Shop p={p} />;
    case "daily":
      return <Daily p={p} />;
    case "wheel":
      return <Wheel p={p} />;
    case "tasks":
    case "medals":
      return <Goals p={p} medal={page === "medals"} />;
    case "power":
    case "extra":
    case "hint":
      return (
        <>
          {page === "power" && (
            <View style={s.pic}>
              <Power index={i} size={36} />
            </View>
          )}
          <Label>
            {page === "power"
              ? en.powerText[i]
              : page === "extra"
                ? en.slotText
                : en.hintText}
          </Label>
          <Action
            title={`${en.buy}  ${page === "extra" ? prices.extra[i - 5] : page === "hint" ? prices.hint : prices.power[i]}`}
            icon="circle-multiple"
            act={() => p.purchase(false)}
          />
          <Action ad title={en.watch} act={() => p.purchase(true)} />
        </>
      );
    default:
      return <Result p={p} />;
  }
}
function Result({ p }: { p: Play }) {
  const r = p.run,
    won = p.current.status === "won",
    ad = r.session.restarts >= economy.restarts;
  return (
    <>
      {won ? (
        <>
          <View style={s.reward}>
            <M name="trophy" size={75} color={ink.sun} />
            <Label big>{en.reward(economy.reward * (r.doubled ? 2 : 1))}</Label>
          </View>
          <Action title={en.next} act={p.next} />
          {!r.doubled && <Action title={en.double} ad act={p.double} />}
        </>
      ) : (
        <>
          {r.paused ? (
            <>
              <Toggles p={p} />
              <Action title={en.resume} act={() => p.pause(false)} />
            </>
          ) : (
            <>
              <Label>{noFreeBay(p.current) ? en.noSpace : en.stuck}</Label>
              <Action title={en.revive} ad act={p.rescue} />
            </>
          )}
          {r.session.now.status !== "won" && (
            <Action
              title={ad ? en.retryAd : en.restart}
              act={p.retry}
              ad={ad}
            />
          )}
          {!r.paused && r.fails >= rewards.skip && (
            <Action title={en.skip} ad act={p.skip} />
          )}
        </>
      )}
      <Action mini icon="home" title={en.home} act={() => p.show("home")} />
    </>
  );
}
function Celebration({ g }: { g: Layout }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(v, {
      toValue: 1,
      duration: 1700,
      useNativeDriver: native,
    });
    anim.start();
    return () => anim.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: v.interpolate({
            inputRange: [0, 0.76, 1],
            outputRange: [1, 1, 0],
          }),
        },
      ]}
    >
      {Array.from({ length: 29 }, (_, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: (i * 71) % g.w,
            transform: [
              {
                translateY: v.interpolate({
                  inputRange: [0, 1],
                  outputRange:
                    i % 5 ? [0, g.h * (1 + (i % 4) * 0.2)] : [g.h * 0.55, 0],
                }),
              },
              {
                rotate: v.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "570deg"],
                }),
              },
            ],
          }}
        >
          {i % 5 ? (
            <View
              style={{
                height: 14,
                width: 7,
                backgroundColor: [ink.gold, ink.lime, ink.red, ink.river][
                  i % 4
                ],
              }}
            />
          ) : (
            <M name="circle-multiple" color={ink.gold} size={32} />
          )}
        </Animated.View>
      ))}
    </Animated.View>
  );
}
export function Overlay({ p, g }: { p: Play; g: Layout }) {
  const { page, paused, choice } = p.run,
    status = p.current.status;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (page !== "game" || status !== "lost" || p.low) return;
    const anim = Animated.sequence(
      [-8, 8, -5, 4, 0].map((toValue) =>
        Animated.timing(shake, {
          toValue,
          duration: 47,
          useNativeDriver: native,
        }),
      ),
    );
    anim.start();
    return () => {
      anim.stop();
      shake.setValue(0);
    };
  }, [page, status, shake, p.low]);
  const dialog =
    page !== "home" && (page !== "game" || paused || status !== "playing");
  const title =
    page === "game"
      ? paused
        ? en.paused
        : status === "won"
          ? en.complete
          : en.lost
      : page === "power"
        ? en.gates[choice]
        : en[page];
  return (
    <>
      {dialog && (
        <View
          style={[
            s.overlay,
            { height: g.h, paddingTop: g.top + 8, paddingBottom: 10 },
          ]}
        >
          <Animated.View
            style={[s.panel, { transform: [{ translateX: shake }] }]}
            key={page}
          >
            <LinearGradient colors={ink.blue} style={s.bar}>
              <Text style={[s.text, s.btn, { fontSize: 24 }]}>{title}</Text>
              {page !== "game" && (
                <Pressable
                  accessibilityLabel={en.close}
                  testID="close"
                  hitSlop={10}
                  onPress={p.close}
                  style={s.close}
                >
                  <M name="close-thick" size={20} color={ink.white} />
                </Pressable>
              )}
            </LinearGradient>
            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={s.content}
              showsVerticalScrollIndicator={false}
            >
              <Coins n={p.run.coins} />
              <Content p={p} />
            </ScrollView>
          </Animated.View>
          {status === "won" && page === "game" && !p.low && (
            <Celebration g={g} />
          )}
        </View>
      )}
      {(!!p.notice || p.run.vip) && (
        <Pressable
          onPress={() => p.run.vip && p.boost(2)}
          testID="notice"
          style={[s.toast, { bottom: p.run.vip ? g.tray + 70 : "17%" }]}
        >
          <Text style={[s.text, s.btn]}>{p.notice || `${en.pick}  ×`}</Text>
        </Pressable>
      )}
      {p.busy && <View style={[StyleSheet.absoluteFill, { zIndex: 90 }]} />}
    </>
  );
}
const s = StyleSheet.create({
  text: {
    color: ink.navy,
    fontFamily: "Fredoka",
    fontSize: 16,
    textAlign: "center",
  },
  title: { fontSize: 22 },
  btn: {
    color: ink.white,
    textShadowColor: ink.shadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  action: {
    borderRadius: 19,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 4,
    borderColor: ink.shadow,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    gap: 6,
  },
  small: { paddingVertical: 8, width: undefined, minWidth: 82 },
  row: {
    width: "100%",
    paddingHorizontal: 9,
    paddingVertical: 5,
    gap: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: ink.paint,
    borderRadius: 13,
  },
  pic: {
    backgroundColor: ink.sky,
    borderRadius: 12,
    width: 51,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
  },
  stripe: { position: "absolute", top: 15, width: 34, height: 2 },
  track: {
    width: "92%",
    backgroundColor: ink.curb,
    borderRadius: 8,
    height: 8,
    overflow: "hidden",
  },
  days: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 7,
  },
  day: {
    minWidth: "29%",
    padding: 8,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
  },
  wheel: {
    width: 232,
    height: 232,
    overflow: "hidden",
    borderRadius: 124,
    borderWidth: 6,
    borderColor: ink.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  sector: { alignItems: "center" },
  hub: {
    position: "absolute",
    padding: 9,
    borderRadius: 50,
    backgroundColor: ink.navy,
  },
  reward: { flexDirection: "row", alignItems: "center", gap: 16 },
  overlay: {
    position: "absolute",
    width: "100%",
    backgroundColor: ink.blackout,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 50,
  },
  panel: {
    width: "91%",
    maxWidth: 380,
    maxHeight: "97%",
    backgroundColor: ink.white,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: ink.navy,
    overflow: "hidden",
  },
  bar: { height: 57, alignItems: "center", justifyContent: "center" },
  content: { padding: 15, gap: 11, alignItems: "center" },
  close: {
    position: "absolute",
    right: 12,
    backgroundColor: ink.red,
    borderColor: ink.white,
    borderWidth: 2,
    borderRadius: 22,
    padding: 6,
  },
  toast: {
    position: "absolute",
    backgroundColor: ink.navy,
    borderRadius: 18,
    padding: 12,
    alignSelf: "center",
    zIndex: 80,
  },
});

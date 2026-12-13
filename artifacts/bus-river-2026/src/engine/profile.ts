import { packSession, unpackSession } from "./snapshots";
import levels from "../levels/levels.json";
import { generate, random } from "../generator";
import { economy, prices, rewards } from "../config/economy.config";
import {
  start,
  grant,
  restart,
  type Level,
  type Session,
  type Step,
} from "./game";
export const levelAt = (i: number) => (levels[i] as Level) ?? generate(i + 1);
function day(date: Date) {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}
function daily(now: number) {
  const stamp = day(new Date(now)),
    rng = random(stamp);
  const pool = rewards.missions.map((_, i) => i);
  return {
    stamp,
    claimed: false,
    spun: false,
    missions: Array.from(
      { length: 3 },
      () => pool.splice(Math.floor(rng() * pool.length), 1)[0],
    ),
    taken: [] as number[],
    stats: pool.map(() => 0).concat(0, 0, 0),
  };
}
export function fresh(now = Date.now()) {
  return {
    version: 1,
    index: 0,
    session: start(levelAt(0)),
    coins: 0,
    skin: 0,
    theme: 0,
    skins: [0],
    themes: [0],
    stats: Array(10).fill(0) as number[],
    medals: [] as number[],
    daily: daily(now),
    cycle: 0,
    maxSeen: now,
    frozen: false,
    started: false,
    doubled: false,
    fails: 0,
    winsSinceAd: 0,
    lastAd: 0,
    settings: { sound: true, music: true, vibrate: true, symbols: false },
  };
}
export type Profile = ReturnType<typeof fresh>;
export function tick<T extends Profile>(p: T, now = Date.now()): T {
  const frozen = now < p.maxSeen - (p.frozen ? 0 : rewards.rollback);
  return {
    ...p,
    frozen,
    maxSeen: Math.max(now, p.maxSeen),
    daily:
      !frozen && day(new Date(now)) !== p.daily.stamp ? daily(now) : p.daily,
  };
}
export function stats<T extends Profile>(p: T, delta: number[]): T {
  const add = (values: number[]) => values.map((x, i) => x + (delta[i] || 0));
  return {
    ...p,
    stats: add(p.stats),
    daily: p.frozen ? p.daily : { ...p.daily, stats: add(p.daily.stats) },
  };
}
export function afterMove(
  p: Profile,
  session: Session,
  steps: Step[],
  power = -1,
) {
  const win = session.now.status === "won",
    lose = session.now.status === "lost";
  const parked = steps.filter((t) => t.kind === "park");
  return stats(
    {
      ...p,
      session,
      started: true,
      coins: p.coins + (win ? economy.reward : 0),
      winsSinceAd: p.winsSinceAd + Number(win),
      fails: p.fails + Number(lose),
    },
    [
      +win,
      Math.max(0, session.now.head - p.session.now.head),
      steps.filter((t) => t.kind === "leave").length,
      +(power >= 0),
      +(power === 2),
      parked.filter((t) => t.target.v.kind === "bus").length,
      parked.length,
      +(win && session.undos === 0),
      +(power === 1),
      +(power === 0),
    ],
  );
}
// Only a fresh launch after losing grants a new board. Don't give extra
// charges, clear quotas, reset the ad cadence or advance the level.
export function onColdLaunch(p: Profile): Profile {
  if (p.session.now.status !== "lost") return p;
  return {
    ...p,
    session: { ...restart(p.session, true), restarts: p.session.restarts },
  };
}
export function nextLevel(p: Profile) {
  const index = p.index + 1,
    session = start(levelAt(index));
  session.now.charges = p.session.now.charges.map(
    (x, i) => x + Number(economy.boosters[i] === index + 1),
  );
  return { ...p, index, session, started: true, doubled: false, fails: 0 };
}
export function claim(p: Profile, double = false) {
  if (p.frozen || p.daily.claimed) return p;
  const factor = double ? 2 : 1;
  return {
    ...p,
    cycle: (p.cycle + 1) % 7,
    coins: p.coins + factor * rewards.daily[p.cycle],
    session: p.cycle === 6 ? grant(p.session, 1, factor) : p.session,
    daily: { ...p.daily, claimed: true },
  };
}
export function spin(p: Profile, index: number, paid = false) {
  if (p.frozen || (p.daily.spun && !paid)) return p;
  const n = rewards.wheel[index];
  return {
    ...p,
    coins: p.coins + Math.max(0, n),
    session: n < 0 ? grant(p.session, -1 - n) : p.session,
    daily: { ...p.daily, spun: true },
  };
}
export function collect(p: Profile, medal: boolean, i: number) {
  if (medal) {
    const n = Math.floor(i / 5);
    if (p.medals.includes(i) || p.stats[n] < rewards.achievements[n][i % 5])
      return p;
    return {
      ...p,
      coins: p.coins + rewards.achievementCoins,
      medals: [...p.medals, i],
    };
  }
  if (
    p.frozen ||
    !p.daily.missions.includes(i) ||
    p.daily.taken.includes(i) ||
    p.daily.stats[i] < rewards.missions[i]
  )
    return p;
  return {
    ...p,
    coins: p.coins + rewards.missionCoins,
    daily: { ...p.daily, taken: [...p.daily.taken, i] },
  };
}
export function buy(p: Profile, kind: "pack" | "skin" | "theme", i: number) {
  if (kind === "pack") {
    const price = prices.pack[i];
    if (p.coins < price) return p;
    return {
      ...p,
      coins: p.coins - price,
      session: grant(p.session, i, prices.packSize),
    };
  }
  const group = kind === "skin" ? "skins" : "themes";
  const owned = p[group].includes(i);
  const cost = owned ? 0 : prices[group][i];
  if (p.coins < cost) return p;
  return {
    ...p,
    coins: p.coins - cost,
    [kind]: i,
    [group]: owned ? p[group] : [...p[group], i],
  };
}
export function encode(p: Profile) {
  return JSON.stringify({ ...p, version: 2, session: packSession(p.session) });
}
export function decode(text: string | null, strict = false): Profile {
  const base = fresh();
  if (text === null) return base;
  const invalid = () => {
    if (strict) throw new Error("Unreadable save");
    return base;
  };
  try {
    let value = JSON.parse(text);
    if (value.version === 2)
      value = { ...value, version: 1, session: unpackSession(value.session) };
    if (value.version === 0) value = { ...base, ...value, version: 1 };
    if (
      value.version !== 1 ||
      !Number.isInteger(value.index) ||
      value.index < 0 ||
      !Number.isFinite(value.coins) ||
      !Number.isFinite(value.maxSeen)
    )
      return invalid();
    const p: Profile = {
      ...base,
      ...value,
      settings: { ...base.settings, ...value.settings },
    };
    // Legacy adCount also included losses; never carry it into the new cadence.
    if (!Number.isSafeInteger(value.winsSinceAd) || value.winsSinceAd < 0)
      p.winsSinceAd = Number(p.session.now.status === "won");
    const s = p.session;
    if (
      !s.level.cols ||
      !Array.isArray(s.history) ||
      ![s.now, ...s.history].every(
        (x) =>
          Array.isArray(x.board) &&
          Array.isArray(x.parked) &&
          Array.isArray(x.queue) &&
          Array.isArray(x.extras) &&
          x.charges.length === 3 &&
          Number.isInteger(x.head) &&
          x.head >= 0 &&
          x.head <= x.queue.length &&
          ["won", "lost", "playing"].includes(x.status),
      ) ||
      !p.daily.missions.length ||
      !p.stats.length
    )
      return invalid();
    // Retain any in-progress puzzle verbatim; upgrade untouched old layouts in place.
    if (
      p.index > 0 &&
      s.level.vehicles.length < 40 &&
      !s.history.length &&
      s.now.status === "playing" &&
      !s.now.head &&
      !s.now.parked.length
    ) {
      const dense = start(levelAt(p.index));
      p.session = {
        ...s,
        level: dense.level,
        now: { ...dense.now, charges: s.now.charges, extras: s.now.extras },
      };
    }
    return tick(p);
  } catch {
    return invalid();
  }
}

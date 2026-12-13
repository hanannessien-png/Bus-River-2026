import { paint, types, rules } from "../config/levels.config";
import { economy } from "../config/economy.config";
export type Color = keyof typeof paint;
export type Direction = "U" | "D" | "L" | "R";
export type Vehicle = {
  id: number;
  x: number;
  y: number;
  dir: Direction;
  kind: keyof typeof types;
  length: number;
  seats: number;
  color: Color;
};
export type Level = {
  cols: number;
  rows: number;
  vehicles: Vehicle[];
  queue: Color[];
};
export type Parked = { v: Vehicle; slot: number; left: number };
export type Position = {
  extras: number[];
  queue: Color[];
  board: Vehicle[];
  parked: Parked[];
  head: number;
  status: "playing" | "won" | "lost";
  charges: number[];
};
export type Session = {
  level: Level;
  now: Position;
  history: Position[];
  undos: number;
  restarts: number;
};
export type Step = {
  times?: number[];
  slots?: number[];
  kind: "park" | "board" | "leave";
  before: Position;
  target: Parked;
  ms: number;
};
export const horizontal = (v: Vehicle) => v.dir === "L" || v.dir === "R";
export function start(level: Level): Session {
  return {
    level,
    history: [],
    undos: 0,
    restarts: 0,
    now: {
      extras: [],
      queue: level.queue,
      board: level.vehicles,
      parked: [],
      head: 0,
      status: "playing",
      charges: [0, 0, 0],
    },
  };
}
export function clear(v: Vehicle, board: Vehicle[]) {
  return !board.some((b) => {
    if (b.id === v.id) return false;
    const right = b.x + (horizontal(b) ? b.length : 1),
      bottom = b.y + (horizontal(b) ? 1 : b.length);
    if (horizontal(v))
      return (
        b.y <= v.y &&
        bottom > v.y &&
        (v.dir === "L" ? right <= v.x : b.x >= v.x + v.length)
      );
    return (
      b.x <= v.x &&
      right > v.x &&
      (v.dir === "U" ? bottom <= v.y : b.y >= v.y + v.length)
    );
  });
}
function empty(p: Position) {
  for (let slot = 1; slot <= rules.bays; slot++)
    if (!p.parked.some((b) => b.slot === slot)) return slot;
  return (
    p.extras.find((slot) => !p.parked.some((b) => b.slot === slot)) ?? null
  );
}
export const noFreeBay = (p: Position) => empty(p) === null;
export function move(
  s: Session,
  id: number,
  vip = false,
): { game: Session; steps: Step[]; error?: "blocked" | "full" | "inactive" } {
  const v = s.now.board.find((b) => b.id === id),
    steps: Step[] = [];
  if (!v || s.now.status !== "playing")
    return { game: s, steps, error: "inactive" };
  if (!vip && !clear(v, s.now.board))
    return { game: s, steps, error: "blocked" };
  const slot = vip
    ? s.now.parked.some((b) => !b.slot) || !s.now.charges[2]
      ? null
      : 0
    : empty(s.now);
  if (slot === null) return { game: s, steps, error: "full" };
  const arrival = { v, slot, left: v.seats };
  steps.push({ kind: "park", before: s.now, target: arrival, ms: rules.enter });
  let p: Position = {
    ...s.now,
    board: s.now.board.filter((b) => b.id !== id),
    parked: [...s.now.parked, arrival],
  };
  if (vip) p = consume(p, 2);
  return resolve(s, p, steps);
}
function consume(p: Position, i: number) {
  return { ...p, charges: p.charges.map((x, k) => (k === i ? x - 1 : x)) };
}
export function rearrange(s: Session, board?: Vehicle[]) {
  const i = board ? 0 : 1,
    p = s.now;
  if (!p.charges[i] || p.status !== "playing") return null;
  if (board) return resolve(s, consume({ ...p, board }, 0), []);
  const counts = new Map<Color, number>();
  for (const c of p.queue.slice(p.head))
    counts.set(c, (counts.get(c) ?? 0) + 1);
  const order = new Set([
    ...p.parked.map((b) => b.v.color),
    ...[...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!),
  ]);
  const queue = [
    ...p.queue.slice(0, p.head),
    ...[...order].flatMap((c) => Array<Color>(counts.get(c) ?? 0).fill(c)),
  ];
  if (queue.every((c, j) => c === p.queue[j])) return null;
  return resolve(s, consume({ ...p, queue }, 1), []);
}
function resolve(s: Session, initial: Position, steps: Step[]) {
  let p = initial;
  // Insertion order is arrival order, independent of which bay was reused.
  let count = 0;
  while (true) {
    const match = p.parked.find((b) => b.v.color === p.queue[p.head]);
    if (!match) break;
    steps.push({
      kind: "board",
      target: match,
      before: p,
      ms: count++ < rules.accelerateAfter ? rules.boarding : rules.fast,
    });
    const boarded = { ...match, left: match.left - 1 };
    p = {
      ...p,
      head: p.head + 1,
      parked: p.parked.map((b) => (b === match ? boarded : b)),
    };
    if (!boarded.left) {
      steps.push({
        kind: "leave",
        target: boarded,
        before: p,
        ms: rules.leave,
      });
      p = { ...p, parked: p.parked.filter((b) => b !== boarded) };
    }
  }
  if (!p.board.length && !p.parked.length) p = { ...p, status: "won" };
  else if (noFreeBay(p) || !p.board.some((b) => clear(b, p.board)))
    p = { ...p, status: "lost" };
  return {
    game: {
      ...s,
      now: p,
      history: [...s.history, s.now],
      restarts: p.status === "won" ? 0 : s.restarts,
    },
    steps,
  };
}
export function undo(s: Session, paid = false): Session {
  if (
    !s.history.length ||
    (!paid && s.undos >= economy.undos) ||
    s.now.status !== "playing"
  )
    return s;
  return {
    ...s,
    undos: s.undos + 1,
    now: s.history[s.history.length - 1],
    history: s.history.slice(0, -1),
  };
}
export function restart(s: Session, paid = false): Session {
  if ((!paid && s.restarts >= economy.restarts) || s.now.status === "won")
    return s;
  const fresh = start(s.level);
  fresh.now.charges = s.now.charges;
  return { ...fresh, restarts: s.restarts + 1, undos: s.undos };
}
// Purchases survive undo, but in-level booster spending is part of the snapshot.
export function grant(s: Session, i: number, n = 1): Session {
  const add = (p: Position) => ({
    ...p,
    charges: p.charges.map((x, k) => (k === i ? x + n : x)),
  });
  return { ...s, now: add(s.now), history: s.history.map(add) };
}
export function unlock(s: Session, slot: number) {
  const add = (p: Position) => ({
    ...p,
    extras: [...new Set([...p.extras, slot])].sort(),
  });
  return { ...s, now: add(s.now), history: s.history.map(add) };
}
export function revive(s: Session) {
  const len = Math.max(0, s.history.length - 3);
  const slot = [5, 6, 7].find((i) => !s.now.extras.includes(i));
  const game = {
    ...s,
    now: s.history[len] ?? s.now,
    history: s.history.slice(0, len),
  };
  return slot ? unlock(game, slot) : game;
}

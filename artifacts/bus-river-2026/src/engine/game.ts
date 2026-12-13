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
  return null;
}
export function move(
  s: Session,
  id: number,
): { game: Session; steps: Step[]; error?: "blocked" | "full" | "inactive" } {
  const v = s.now.board.find((b) => b.id === id),
    steps: Step[] = [];
  if (!v || s.now.status !== "playing")
    return { game: s, steps, error: "inactive" };
  if (!clear(v, s.now.board)) return { game: s, steps, error: "blocked" };
  const slot = empty(s.now);
  if (!slot) return { game: s, steps, error: "full" };
  const arrival = { v, slot, left: v.seats };
  steps.push({ kind: "park", before: s.now, target: arrival, ms: rules.enter });
  let p: Position = {
    ...s.now,
    board: s.now.board.filter((b) => b.id !== id),
    parked: [...s.now.parked, arrival],
  };
  // Insertion order is arrival order, independent of which bay was reused.
  let count = 0;
  while (true) {
    const match = p.parked.find((b) => b.v.color === s.level.queue[p.head]);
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
  else if (empty(p) === null || !p.board.some((b) => clear(b, p.board)))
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
export function undo(s: Session): Session {
  if (
    !s.history.length ||
    s.undos >= economy.undos ||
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
export function restart(s: Session): Session {
  if (s.restarts >= economy.restarts || s.now.status === "won") return s;
  return { ...start(s.level), restarts: s.restarts + 1, undos: s.undos };
}

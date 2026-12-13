import { types, paint } from "../config/levels.config";
import {
  type Vehicle,
  type Direction,
  type Session,
  type Level,
  type Color,
  horizontal,
  clear,
  start,
  move,
} from "../engine/game";
import { solve, finish, sliced } from "../solver";
export function random(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(items: T[], r: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
const dirs: Direction[] = ["U", "D", "L", "R"];
function* place(
  vehicles: Vehicle[],
  cols: number,
  rows: number,
  r: () => number,
  until: number,
) {
  const occupied = new Uint8Array(cols * rows),
    board: Vehicle[] = [];
  for (const v of [...vehicles].reverse()) {
    yield;
    if (Date.now() >= until) return null;
    let best: Vehicle | undefined,
      score = -Infinity;
    // Insert from the inside outward. Every new vehicle can leave before the existing ones.
    for (let d = 0; d < 4; d++) {
      const dir = dirs[d],
        vert = d < 2,
        back = d % 2 === 1;
      for (let line = 0; line < (vert ? cols : rows); line++) {
        const limit = vert ? rows : cols;
        let run = 0;
        for (let a = 0; a < limit; a++) {
          const q = back ? limit - a - 1 : a,
            x = vert ? line : q,
            y = vert ? q : line;
          if (occupied[y * cols + x]) break;
          if (++run < v.length) continue;
          const rank =
            r() * 3.7 -
            Math.abs(limit * 0.5 - (run - v.length * 0.5)) * 0.28 -
            Math.abs(line - ((vert ? cols : rows) - 1) * 0.5) * 0.25;
          if (rank > score) {
            score = rank;
            best = {
              ...v,
              x: x - (!vert && !back ? v.length - 1 : 0),
              y: y - (vert && !back ? v.length - 1 : 0),
              dir,
            };
          }
        }
      }
    }
    if (!best) return null;
    for (let k = 0; k < v.length; k++)
      occupied[best.y * cols + best.x + k * (horizontal(best) ? 1 : cols)] = 1;
    board.unshift(best);
  }
  return board;
}
function params(n: number) {
  const stage = Math.min(1, Math.max(0, (n - 2) / 198));
  const count =
    n > 200
      ? 50 - (n % 5)
      : n === 2
        ? 44
        : n === 200
          ? 50
          : 40 + Math.floor(stage * 7) + ((n * 7) % 4);
  return { cols: 15, rows: 11, count, colors: n < 9 ? 6 : n < 32 ? 7 : 8 };
}
export function generate(n: number, budget = 400): Level {
  const until = Date.now() + budget,
    r = random(n),
    { cols, rows, count, colors } = params(n);
  for (let attempt = 0; attempt < 100 && Date.now() < until; attempt++) {
    let slack = Math.floor(0.62 * rows * cols) - count * 2;
    const palette = shuffle(Object.keys(paint) as Color[], r).slice(0, colors);
    const cars = Array.from({ length: count }, (_, id): Vehicle => {
      const kind =
        slack > 1 && r() < 0.14
          ? "coach"
          : slack && r() < 0.42
            ? "bus"
            : r() < 0.58
              ? "mini"
              : "car";
      const [length, seats] = types[kind];
      slack -= length - 2;
      return {
        id,
        x: 0,
        y: 0,
        dir: "U",
        kind,
        length,
        seats,
        color: palette[id < colors ? id : Math.floor(r() * colors)],
      };
    });
    const vehicles = finish(place(cars, cols, rows, r, until));
    if (!vehicles) continue;
    const queue: Color[] = [];
    for (let j = 0; j < count;) {
      // Early puzzles teach leaving space for a second colour, then require 3–4 buses.
      const group = n < 7 ? (j % 7 === 0 ? 3 : 2) : n < 32 ? 3 : 4;
      const set = shuffle(cars.slice(j, j + group), r);
      j += group;
      const split =
        set.length > 1 && (j === group || r() < Math.min(0.88, 0.23 + n / 140));
      for (const v of set)
        queue.push(
          ...Array<Color>(split ? v.seats / 2 : v.seats).fill(v.color),
        );
      if (split)
        for (const v of shuffle(set, r))
          queue.push(...Array<Color>(v.seats / 2).fill(v.color));
    }
    const level = { cols, rows, vehicles, queue };
    if (solve(start(level), until - Date.now()).solvable) return level;
  }
  // Constant-time fallback: outward-facing paired lanes, still a dense puzzle.
  const vehicles = Array.from({ length: count }, (_, id): Vehicle => {
    const band = Math.floor(id / 20),
      left = id % 2 === 0;
    return {
      id,
      dir: left ? "L" : "R",
      x: left ? band * 2 : 13 - band * 2,
      y: Math.floor((id % 20) / 2),
      color: (Object.keys(paint) as Color[])[(n + id * 3) % colors],
      kind: "mini",
      length: 2,
      seats: 6,
    };
  });
  const queue: Color[] = [];
  for (let j = 0; j < count; j += 3)
    for (const v of vehicles.slice(j, j + 3).reverse())
      queue.push(...Array<Color>(6).fill(v.color));
  return { cols, rows, vehicles, queue };
}
function* jumbleSteps(s: Session) {
  const until = Date.now() + 400,
    r = random(Date.now());
  for (let i = 0; i < 25 && Date.now() < until; i++) {
    const board =
      i < 24
        ? yield* place(
            i % 2 ? shuffle([...s.now.board], r) : s.now.board,
            s.level.cols,
            s.level.rows,
            r,
            until,
          )
        : s.now.board.map((v) =>
            clear(v, s.now.board)
              ? v
              : ({
                  ...v,
                  dir: horizontal(v)
                    ? v.dir === "R"
                      ? "L"
                      : "R"
                    : v.dir === "U"
                      ? "D"
                      : "U",
                } as Vehicle),
          );
    yield;
    if (!board || JSON.stringify(board) === JSON.stringify(s.now.board))
      continue;
    if (
      solve(
        { ...s, now: { ...s.now, board } },
        Math.min(12, until - Date.now()),
        240,
      ).solvable
    )
      return board;
  }
  return null;
}

export const jumble = (session: Session) => finish(jumbleSteps(session));
export const jumbleForPlay = (session: Session) => sliced(jumbleSteps(session));

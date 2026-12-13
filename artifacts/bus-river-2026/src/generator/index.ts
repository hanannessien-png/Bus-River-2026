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
import { solve } from "../solver";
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
function place(
  vehicles: Vehicle[],
  cols: number,
  rows: number,
  r: () => number,
  until: number,
) {
  const occupied = new Uint8Array(cols * rows),
    board: Vehicle[] = [];
  for (const v of [...vehicles].reverse()) {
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
            r() * 3.7 - Math.abs(limit * 0.5 - (run - v.length * 0.5)) * 0.9;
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
  const bands = [
    [2, 10, 5, 5, 6, 3, 7, 7, 12, 4],
    [11, 40, 7, 7, 12, 4, 9, 9, 22, 5],
    [41, 100, 9, 9, 22, 5, 12, 10, 34, 7],
    [101, 200, 12, 10, 34, 7, 15, 11, 50, 8],
  ];
  const a = bands.find((b) => n <= b[1]) ?? bands[3];
  const f = Math.min(1, (n - a[0]) / (a[1] - a[0]));
  const [cols, rows, count, colors] = a
    .slice(2, 6)
    .map((v, i) => Math.round(v + (a[i + 6] - v) * f));
  return {
    cols,
    rows,
    count: Math.min(
      count - (n > 200 ? n % 5 : 0),
      Math.floor(0.31 * cols * rows),
    ),
    colors,
  };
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
    const vehicles = place(cars, cols, rows, r, until);
    if (!vehicles) continue;
    const queue: Color[] = [];
    for (let j = 0; j < count;) {
      const group = n < 6 ? 1 : n < 22 ? 2 : n < 62 ? 3 : 4;
      const set = shuffle(cars.slice(j, j + group), r);
      j += group;
      const split = n > 14 && r() < Math.min(0.9, n / 110);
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
  // Guaranteed small, unblocked layout for a slow phone, also seeded.
  const simple = Array.from({ length: 6 }, (_, id): Vehicle => ({
    id,
    dir: id % 2 ? "R" : "L",
    x: id % 2 ? 3 : 0,
    y: Math.floor(id / 2) * 2,
    color: (Object.keys(paint) as Color[])[(n + id) % 8],
    kind: "mini",
    seats: 6,
    length: 2,
  }));
  return {
    cols: 5,
    rows: 5,
    vehicles: simple,
    queue: simple.flatMap((v) => Array<Color>(6).fill(v.color)),
  };
}
export function jumble(s: Session) {
  const until = Date.now() + 400,
    r = random(Date.now());
  for (let i = 0; i < 36 && Date.now() < until; i++) {
    const board =
      i < 24
        ? place(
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

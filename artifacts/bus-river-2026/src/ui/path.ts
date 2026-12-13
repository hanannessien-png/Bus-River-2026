import type { Layout } from "./geometry";
import { rules } from "../config/levels.config";
import type { Step } from "../engine/game";

// For each door maintain an independent line. Preserve the engine's FIFO assignment;
// the next group can start walking while the previous group is still boarding.
export function launches(n: number, slots: number[] = []) {
  let next = 0;
  const clocks = new Map<number, number>(),
    counts = new Map<number, number>();
  return Array.from({ length: n }, (_, i) => {
    const slot = slots[i] ?? 0,
      count = counts.get(slot) ?? 0;
    const t = clocks.get(slot) ?? next;
    if (!count) next += 175;
    clocks.set(
      slot,
      t + (count < rules.accelerateAfter ? rules.boarding : rules.fast),
    );
    counts.set(slot, count + 1);
    return t;
  });
}
function batch(s: Step, slots: number[]): Step {
  const times = launches(slots.length, slots);
  return { ...s, slots, times, ms: Math.max(...times) + rules.walk };
}
export function group(steps: Step[]) {
  const out: Step[] = [];
  for (let i = 0; i < steps.length;) {
    if (steps[i].kind === "park") {
      out.push(steps[i++]);
      continue;
    }
    const start = steps[i],
      slots: number[] = [],
      leaves: Step[] = [];
    while (i < steps.length && steps[i].kind !== "park") {
      const s = steps[i++];
      if (s.kind === "leave") leaves.push(s);
      else slots.push(s.target.slot);
      if (slots.length >= 24 && steps[i]?.kind !== "leave") break;
    }
    if (slots.length) out.push(batch(start, slots));
    // All seats in this wave have now been filled, even on later buses.
    const final = steps[i - 1];
    let parked = start.before.parked.map((b) => ({
      ...b,
      left: b.left - slots.filter((n) => n === b.slot).length,
    }));
    for (const leave of leaves) {
      out.push({
        ...leave,
        before: {
          ...final.before,
          head: start.before.head + slots.length,
          parked,
        },
      });
      parked = parked.filter((b) => b.slot !== leave.target.slot);
    }
  }
  return out;
}
// Allow a second, quickly selected bus to park before a pending boarding wave.
// Never replace the playing frame, reorder a departure or reuse a reserved bay.
export function enqueue(current: Step[], next: Step[]) {
  const last = current[current.length - 1],
    [arrival, boarding, ...rest] = next;
  if (
    current.length > 1 &&
    last?.times &&
    last.slots &&
    arrival?.kind === "park" &&
    boarding?.slots &&
    last.slots.length + boarding.slots.length <= 24 &&
    !last.before.parked.some((b) => b.slot === arrival.target.slot)
  ) {
    const waiting = last.before,
      before = {
        ...waiting,
        board: boarding.before.board,
        parked: [...waiting.parked, arrival.target],
      };
    return [
      ...current.slice(0, -1),
      { ...arrival, before: waiting },
      batch({ ...last, before }, [...last.slots, ...boarding.slots]),
      ...rest,
    ];
  }
  return current.concat(next);
}
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Each arm has three lanes. Alternate blocks, not individual passengers, so whole
// colour groups progress around the island without jumping between the paths.
export const sideOf = (id: number) => Math.floor(id / 12) % 2;
export const rank = (id: number, side: number) =>
  Math.floor(id / 24) * 12 + Math.min(12, Math.max(0, (id % 24) - side * 12));
const main = [
  [191, 223],
  [174, 222],
  [157, 220],
  [141, 215],
  [127, 208],
  [120, 198],
  [119, 185],
  [122, 173],
  [131, 161],
  [144, 151],
  [158, 144],
  [175, 140],
  [192, 139],
  [209, 139],
  [226, 140],
  [243, 144],
  [260, 149],
  [277, 152],
  [294, 151],
  [310, 147],
  [324, 139],
  [335, 128],
  [343, 114],
  [349, 99],
  [352, 82],
  [355, 65],
  [358, 48],
  [360, 31],
  [362, 14],
  [364, -3],
  [366, -20],
];
const inner = [
  [209, 223],
  [226, 222],
  [243, 220],
  [259, 215],
  [273, 208],
  [280, 198],
  [281, 185],
  [278, 176],
  [267, 168],
  [253, 162],
  [238, 159],
  [221, 157],
  [204, 157],
  [187, 157],
  [170, 157],
  [153, 157],
  [136, 157],
  [119, 157],
  [102, 153],
  [86, 147],
  [72, 138],
  [62, 126],
  [55, 112],
  [51, 97],
  [48, 81],
  [45, 65],
  [42, 49],
  [40, 33],
  [38, 17],
  [36, 1],
  [34, -15],
];
export function road(row: number, side: number, lane: number, g: Layout) {
  const track = side ? inner : main;
  const idx = Math.min(29, Math.max(0, Math.floor(row))),
    u = clamp(row - idx),
    lo = track[idx],
    hi = track[idx + 1];
  const a = track[Math.max(0, idx - 1)],
    b = track[Math.min(30, idx + 2)];
  const dx = (hi[0] - a[0]) * (1 - u) + (b[0] - lo[0]) * u,
    dy = (hi[1] - a[1]) * (1 - u) + (b[1] - lo[1]) * u;
  const gap =
    ((lane - 1) * (16 - 7 * ease((row - 6) / 4) * (1 - ease((row - 17) / 5)))) /
    Math.hypot(dx, dy);
  return {
    x: (lo[0] + u * (hi[0] - lo[0]) - dy * gap) * g.k,
    y: ((lo[1] + u * (hi[1] - lo[1]) + dx * gap) * g.park) / 264,
    face: dx < 0 ? 1 : -1,
    facing: Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : -1) : 0,
  };
}
export function door(slot: number, g: Layout) {
  const b = g.bay(slot);
  return { x: b.x + b.thick * 0.31, y: b.y - b.long * 0.32 };
}
export function walk(
  t: number,
  slot: number,
  g: Layout,
  start: { x: number; y: number },
  lane = 1,
) {
  const end = door(slot, g),
    gate = g.w / 2 + (lane - 1) * 11 * g.k,
    dx = end.x - gate;
  const through = ease(t / 0.34),
    along = ease((t - 0.2) / 0.6),
    into = ease((t - 0.65) / 0.28),
    curb = g.park + g.strip * (0.025 + lane * 0.029);
  return {
    x: start.x + (gate - start.x) * through + dx * along,
    y: start.y + (curb - start.y) * through + (end.y - curb) * into,
    face: dx > 0 ? 1 : -1,
    facing: t < 0.25 || t > 0.74 ? 1 : 0,
  };
}
export function timeline(head: number, step?: Step) {
  const times = step?.times ?? [],
    slots = step?.slots ?? [];
  const flow = [[], []] as number[][];
  times.forEach((t, i) => flow[sideOf(head + i)].push(t));
  const origins = flow.map((_, s) => rank(head, s));
  function progress(side: number, ms: number) {
    if (ms <= 0) return 0;
    return flow[side].reduce((n, t) => n + ease((ms - t) / 340), 0);
  }
  return (id: number, ms: number, g: Layout) => {
    const i = id - head,
      s = sideOf(id),
      lane = id % 3,
      own = times[i],
      walking = own !== undefined && ms >= own;
    const row = Math.max(
      0,
      (rank(id, s) - lane - origins[s] - progress(s, walking ? own : ms)) / 3,
    );
    const start = road(row, s, lane, g);
    if (!walking)
      return { ...start, scale: 1, opacity: clamp(30 - row), lift: 0 };
    const t = clamp((ms - own) / rules.walk);
    return {
      ...walk(t, slots[i], g, start, lane),
      scale: 1 + 0.21 * Math.sin(t * Math.PI) - 0.78 * ease((t - 0.78) / 0.22),
      opacity: clamp((1 - t) * 10),
      lift: Math.sin(t * Math.PI * 5) ** 2 * 2,
    };
  };
}

import type { Layout } from "./geometry";
import { rules } from "../config/levels.config";
import type { Step } from "../engine/game";

// Launch through a single gate in queue order; walkers for different doors overlap.
export function launches(n: number, slots: number[] = []) {
  let time = 0;
  return Array.from({ length: n }, (_, i) => {
    const t = time;
    time +=
      slots[i + 1] !== slots[i]
        ? 48
        : i < rules.accelerateAfter
          ? rules.boarding
          : rules.fast;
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
    gate = g.w / 2 + (lane - 1.5) * 9 * g.k,
    dx = end.x - gate;
  const through = ease(t / 0.34),
    along = ease((t - 0.27) / 0.56),
    into = ease((t - 0.65) / 0.28),
    curb = g.park + g.strip * (0.025 + lane * 0.029);
  return {
    x: start.x + (gate - start.x) * through + dx * along,
    y: start.y + (curb - start.y) * through + (end.y - curb) * into,
    face: dx > 0 ? 1 : -1,
    facing: t < 0.25 || t > 0.74 ? 1 : 0,
  };
}

// One clockwise belt. Distance is measured in rows, zero is the gate.
// A departing rider leaves an empty spot which the next rider in that lane
// takes only when it reaches their inlet. The other inlet stays put.
export const lanes = 4,
  lap = 28,
  capacity = lanes * lap,
  lapMs = 4800;
const speed = lap / lapMs;
export type Orbit = { origin: number; phase: number };
export const freshOrbit = (head: number): Orbit => ({ origin: head, phase: 0 });
const mod = (x: number, n: number) => ((x % n) + n) % n;
export function coast(orbit: Orbit, head: number, elapsed: number): Orbit {
  const phase = orbit.phase + elapsed * speed;
  const relative = phase - (head - orbit.origin) / lanes;
  // Once a full turn has elapsed every vacancy has reached both inlets.
  return relative >= lap
    ? { origin: head, phase: relative % lap }
    : { origin: orbit.origin, phase };
}
export function align(step: Step, orbit: Orbit): Step {
  if (!step.slots) return step;
  const gap = mod((step.before.head - orbit.origin) / lanes - orbit.phase, lap);
  const lead = gap < 0.001 ? 0 : Math.ceil(gap * 60);
  const times = launches(step.slots.length, step.slots).map((t) => t + lead);
  return { ...step, times, ms: times[times.length - 1] + rules.walk };
}
export function finishOrbit(orbit: Orbit, step: Step): Orbit {
  if (!step.times) return coast(orbit, step.before.head, step.ms);
  return {
    origin: step.before.head,
    phase: (step.times.length - 1) / lanes + rules.walk * speed,
  };
}
function orbitAt(orbit: Orbit, head: number, times: number[], ms: number) {
  if (!times.length)
    return { origin: orbit.origin, phase: orbit.phase + ms * speed };
  if (ms < times[0]) {
    const gap = mod((head - orbit.origin) / lanes - orbit.phase, lap);
    return { origin: orbit.origin, phase: orbit.phase + (gap * ms) / times[0] };
  }
  // A full turn between waves means the previous wave's gaps are filled.
  let i = 0;
  while (i + 1 < times.length && times[i + 1] <= ms) i++;
  const extra =
    i + 1 < times.length
      ? (ms - times[i]) / (times[i + 1] - times[i]) / lanes
      : (ms - times[i]) * speed;
  return { origin: head, phase: i / lanes + extra };
}
function ring(distance: number, lane: number, g: Layout) {
  const a = (distance + (lane - 1.5) * 0.215) * ((Math.PI * 2) / lap),
    sn = Math.sin(a),
    cs = Math.cos(a);
  const rx = 54 + lane * 13.8,
    ry = 24 + lane * 11;
  const dx = -rx * cs,
    dy = -ry * sn;
  return {
    x: (200 - rx * sn) * g.k,
    y: ((186 + ry * cs) * g.park) / 264,
    face: dx > 0 ? 1 : -1,
    facing: Math.abs(dy) > Math.abs(dx) * 0.72 ? (dy > 0 ? 1 : -1) : 0,
  };
}
const approach = [
  [92, 152],
  [78, 146],
  [67, 137],
  [59, 126],
  [53, 113],
  [49, 99],
  [46, 84],
  [44, 69],
  [42, 54],
  [40, 39],
  [38, 24],
  [36, 9],
  [34, -6],
  [32, -21],
];
const arm = (id: number) => Math.floor(id / 12) % 2;
const junction = (id: number) => (arm(id) ? lap * 0.75 : lap * 0.25);
function feeder(row: number, id: number, g: Layout) {
  const lane = id % lanes,
    side = arm(id),
    index = Math.min(12, Math.max(0, Math.floor(row))),
    t = clamp(row - index);
  const p = approach[index],
    q = approach[index + 1],
    shift = (lane - 1.5) * 14;
  const x = p[0] + (q[0] - p[0]) * t - shift * (0.4 + 0.6 * ease(row / 4)),
    y = p[1] + (q[1] - p[1]) * t + shift * 0.9 * (1 - ease(row / 5));
  return {
    x: (side ? 400 - x : x) * g.k,
    y: (y * g.park) / 264,
    face: side ? -1 : 1,
    facing: row > 1 ? 1 : 0,
  };
}
const rank = (id: number, side: number) =>
  Math.floor(id / 24) * 12 + Math.max(0, Math.min(12, (id % 24) - side * 12));
function onBelt(id: number, head: number, orbit: Orbit, g: Layout) {
  const { origin, phase } = orbit,
    lane = id % lanes,
    i = id - origin;
  const distance = phase - i / lanes;
  if (
    i < capacity ||
    (id < head + capacity && distance + lap >= junction(id))
  ) {
    return {
      ...ring(distance, lane, g),
      opacity: 1,
      scale: 1,
      lift: Math.sin(distance * Math.PI + lane) ** 2 * 0.86,
    };
  }
  const side = arm(id),
    first = origin + capacity;
  let advanced = 0;
  for (let j = first; j < Math.min(head + capacity, id); j++) {
    if (arm(j) === side && j % lanes === lane)
      advanced += ease((phase - (j - first) / lanes - junction(j) + 2) / 2);
  }
  const row = Math.max(
    0,
    Math.floor(rank(id, side) / lanes) -
      Math.ceil((rank(first, side) - lane) / lanes) -
      advanced,
  );
  const p = feeder(row, id, g);
  let lift = 0;
  if (id < head + capacity) {
    const t = ease((distance + lap - junction(id) + 2) / 2);
    const end = ring(junction(id), lane, g);
    p.x += (end.x - p.x) * t;
    p.y += (end.y - p.y) * t;
    if (t > 0.65) {
      p.facing = end.facing;
      p.face = end.face;
    }
    lift = Math.sin(Math.PI * t) * 1.5;
  }
  return { ...p, opacity: clamp(13 - row), scale: 1, lift };
}
export function timeline(head: number, step?: Step, orbit = freshOrbit(head)) {
  const times = step?.times ?? [],
    slots = step?.slots ?? [];
  return (id: number, ms: number, g: Layout) => {
    const i = id - head,
      own = times[i],
      lane = id % lanes;
    if (own !== undefined && ms >= own) {
      const t = clamp((ms - own) / rules.walk),
        start = ring(0, lane, g);
      return {
        ...walk(t, slots[i], g, start, lane),
        scale:
          1 + 0.21 * Math.sin(t * Math.PI) - 0.78 * ease((t - 0.78) / 0.22),
        opacity: clamp((1 - t) * 10),
        lift: Math.sin(t * Math.PI * 5) ** 2 * 2,
      };
    }
    const current = orbitAt(orbit, head, times, ms);
    return onBelt(
      id,
      head + (times.length && ms >= times[0] ? times.length : 0),
      current,
      g,
    );
  };
}

import type { Layout } from "./geometry";
import { rules } from "../config/levels.config";
import type { Step } from "../engine/game";
// The launch clock is independent of the walk time. A whole group can walk at once.
export function launches(n: number, fastStart = 0) {
  let t = 0;
  return Array.from({ length: n }, (_, i) => {
    const at = t;
    t += i + fastStart < rules.accelerateAfter ? rules.boarding : rules.fast;
    return at;
  });
}
export function group(steps: Step[]) {
  const out: Step[] = [];
  let streak = 0;
  for (let i = 0; i < steps.length;) {
    const first = steps[i++];
    if (first.kind !== "board") {
      out.push(first);
      if (first.kind === "park") streak = 0;
      continue;
    }
    let count = 1;
    while (
      steps[i]?.kind === "board" &&
      steps[i].target.slot === first.target.slot
    ) {
      count++;
      i++;
    }
    const times = launches(count, streak);
    streak += count;
    out.push({ ...first, times, ms: times[count - 1] + rules.walk });
  }
  return out;
}
export function ring(index: number, g: Layout) {
  const a = (index * Math.PI * 2) / rules.visible,
    t = a - 0.124 * Math.sin(a * 2);
  return {
    x: (200 - 132 * Math.sin(t)) * g.k,
    y: g.park - g.roadH * (1 - (222 + 76 * Math.cos(t)) / 360),
    face: Math.cos(t) > 0 ? 1 : -1,
    facing:
      index < 0.5 || Math.sin(t) > 0.94 ? 1 : Math.sin(t) < -0.94 ? -1 : 0,
  };
}
// Smooth the two corners: merge at the gate, walk along the sidewalk, turn into the door.
export function door(slot: number, g: Layout) {
  const b = g.bay(slot);
  return { x: b.x + b.thick * 0.46, y: b.y - b.long * 0.25 };
}
export function walk(t: number, slot: number, g: Layout) {
  const start = ring(0, g),
    end = door(slot, g),
    x = start.x,
    kerb = g.park - 7 * g.k,
    dx = end.x - x;
  // Head south through the narrow gate first. Only turn when clear of the hedges.
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const through = clamp(t / 0.36),
    along = clamp((t - 0.2) / 0.59),
    into = clamp((t - 0.68) / 0.25);
  const ease = (v: number) => v * v * (3 - 2 * v);
  const rightEdge = dx > 0 ? 0 : Math.min(9 * g.k, Math.abs(dx) * 0.23);
  return {
    x: x + (dx + rightEdge) * ease(along) - rightEdge * ease(into),
    y: start.y + (kerb - start.y) * ease(through) + (end.y - kerb) * ease(into),
    face: dx > 0 ? 1 : -1,
    facing: t < 0.26 || t > 0.73 ? 1 : 0,
  };
}
export function location(
  i: number,
  ms: number,
  times: number[],
  slot: number,
  g: Layout,
) {
  const own = times[i],
    elapsed = ms - own;
  if (own !== undefined && elapsed >= 0) {
    const t = Math.min(1, elapsed / rules.walk);
    return {
      ...walk(t, slot, g),
      scale: 1 - 0.79 * Math.max(0, (t - 0.78) / 0.22),
      opacity: Math.min(1, (1 - t) * 10),
      lift:
        Math.sin(Math.PI * t * 2) ** 2 * 2 +
        (t > 0.77 ? Math.sin(((t - 0.77) * Math.PI) / 0.23) * 4 : 0),
    };
  }
  let advance = 0;
  for (let j = 0; j < times.length; j++)
    advance += Math.max(
      0,
      Math.min(
        1,
        (ms - times[j]) /
          ((times[j + 1] ?? times[j] + rules.boarding) - times[j]),
      ),
    );
  const n = i - advance;
  return {
    ...ring(Math.max(0, n), g),
    scale: 1,
    opacity: Math.min(1, Math.max(0, rules.visible - n)),
    lift: Math.abs(Math.sin(advance * Math.PI)) * 2,
  };
}

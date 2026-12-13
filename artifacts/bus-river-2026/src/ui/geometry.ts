import { horizontal, type Vehicle, type Level } from "../engine/game";

export const angles = { U: 0, R: 90, D: 180, L: -90 };
export function layout(
  width: number,
  height: number,
  top: number,
  bottom: number,
  level: Level,
  tutorial: boolean,
  banner = 0,
) {
  const w = Math.min(width, 610, (height - bottom - banner) * 0.69),
    k = w / 400;
  const h = height - bottom - banner;
  const park = Math.min(h * 0.317, 307 * k),
    strip = Math.min(h * 0.133, 118 * k),
    tray = Math.min(103 * k, h * 0.127);
  const y = park + strip,
    board = h - y - tray,
    help = tutorial ? Math.min(40 * k, board * 0.16) : 0;
  const cell = Math.min(
      (board - 22 * k - help) / level.rows,
      ((w - 22 * k) / level.cols) * 1.18,
    ),
    cw = Math.min((w - 22 * k) / level.cols, cell * 1.18);
  const x0 = (w - cw * level.cols) / 2,
    y0 = y + (board - help - cell * level.rows) / 2;
  function vehicle(v: Vehicle) {
    const flat = horizontal(v);
    const width = (flat ? v.length : 1) * cw,
      height = (flat ? 1 : v.length) * cell;
    return {
      x: x0 + v.x * cw + width / 2,
      y: y0 + v.y * cell + height / 2,
      width,
      height,
      thick: flat ? height : width,
      long: flat ? width : height,
      angle: angles[v.dir],
    };
  }
  const bay = (slot: number) => ({
    x: w * (0.073 + 0.10675 * (slot + 0.5)),
    y: park + strip * 0.475,
    thick: Math.min(29 * k, strip * 0.38),
    long: Math.min(60 * k, strip * 0.57),
    angle: -19,
  });
  return {
    h,
    w,
    k,
    park,
    strip,
    tray,
    board,
    y,
    vehicle,
    bay,
    help,
    top,
    bottom,
  };
}
export type Layout = ReturnType<typeof layout>;

// Sample short quadratic bends around road corners for native interpolation.
export function bends(points: number[]) {
  const path = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const pivot = points[i],
      a = 0.3 * points[i - 1] + 0.7 * pivot,
      b = 0.3 * points[i + 1] + 0.7 * pivot;
    for (let j = 0; j <= 4; j++) {
      const t = j / 4;
      path.push(a * (1 - t) ** 2 + 2 * t * (1 - t) * pivot + b * t * t);
    }
  }
  return [...path, points[points.length - 1]];
}

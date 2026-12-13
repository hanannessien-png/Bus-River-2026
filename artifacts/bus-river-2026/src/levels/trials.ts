import type { Color, Direction, Level } from "../engine/game";
import { types } from "../config/levels.config";
type Car = [number, number, Direction, Color, keyof typeof types];
function puzzle(
  cols: number,
  rows: number,
  cars: Car[],
  order?: number[],
): Level {
  const vehicles = cars.map(([x, y, dir, color, kind], id) => ({
    x,
    y,
    dir,
    color,
    kind,
    id,
    length: types[kind][0],
    seats: types[kind][1],
  }));
  const queue = (order ?? vehicles.map((v) => v.id)).flatMap((id) =>
    Array<Color>(vehicles[id].seats).fill(vehicles[id].color),
  );
  return { cols, rows, vehicles, queue };
}
// Cars are listed in a legal clearing order. Passenger runs may require holding vehicles.
export const trials = [
  puzzle(5, 5, [
    [4, 0, "U", "red", "bus"],
    [0, 1, "R", "blue", "bus"],
    [0, 2, "D", "yellow", "bus"],
    [2, 3, "L", "purple", "bus"],
  ]),
  puzzle(
    5,
    5,
    [
      [0, 0, "L", "green", "car"],
      [2, 0, "L", "blue", "bus"],
      [4, 1, "U", "yellow", "mini"],
      [1, 1, "U", "red", "bus"],
      [2, 2, "L", "green", "mini"],
      [0, 4, "R", "blue", "bus"],
    ],
    [1, 2, 3, 0, 5, 4],
  ),
  puzzle(
    6,
    6,
    [
      [0, 0, "U", "purple", "mini"],
      [5, 0, "U", "cyan", "bus"],
      [1, 1, "R", "red", "coach"],
      [2, 2, "U", "green", "mini"],
      [0, 3, "L", "yellow", "car"],
      [3, 2, "D", "red", "mini"],
      [4, 4, "R", "purple", "car"],
      [0, 5, "L", "cyan", "bus"],
    ],
    [2, 3, 1, 0, 5, 4, 7, 6],
  ),
  puzzle(
    7,
    6,
    [
      [0, 0, "L", "orange", "bus"],
      [3, 0, "L", "pink", "car"],
      [6, 0, "U", "green", "bus"],
      [0, 1, "U", "blue", "mini"],
      [1, 2, "L", "purple", "bus"],
      [4, 1, "U", "yellow", "car"],
      [2, 3, "U", "orange", "mini"],
      [0, 5, "L", "green", "car"],
      [3, 4, "R", "pink", "coach"],
      [4, 5, "R", "blue", "car"],
    ],
    [3, 0, 5, 2, 1, 7, 6, 4, 8, 9],
  ),
  puzzle(
    8,
    7,
    [
      [0, 0, "L", "blue", "bus"],
      [7, 0, "U", "orange", "mini"],
      [4, 1, "R", "purple", "bus"],
      [3, 0, "L", "green", "mini"],
      [0, 1, "U", "pink", "mini"],
      [1, 2, "L", "red", "bus"],
      [5, 2, "U", "cyan", "bus"],
      [6, 3, "R", "yellow", "mini"],
      [2, 3, "U", "blue", "bus"],
      [3, 4, "R", "orange", "car"],
      [0, 6, "L", "green", "car"],
      [4, 6, "R", "red", "bus"],
      [0, 4, "L", "purple", "mini"],
      [6, 5, "R", "pink", "car"],
    ],
    [3, 1, 4, 0, 7, 5, 2, 6, 10, 9, 8, 12, 13, 11],
  ),
];

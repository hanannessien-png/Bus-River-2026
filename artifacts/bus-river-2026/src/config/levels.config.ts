export const rules = {
  bays: 4,
  enter: 720,
  leave: 360,
  boarding: 148,
  fast: 94,
  accelerateAfter: 6,
  visible: 180,
  walk: 940,
  banner: 50,
} as const;
export const types = {
  car: [2, 4],
  mini: [2, 6],
  bus: [3, 12],
  coach: [4, 20],
} as const;
export const paint = {
  red: "#E53935",
  orange: "#FB8C00",
  yellow: "#FDD835",
  green: "#43A047",
  cyan: "#26C6DA",
  blue: "#1E88E5",
  purple: "#8E24AA",
  pink: "#EC407A",
} as const;

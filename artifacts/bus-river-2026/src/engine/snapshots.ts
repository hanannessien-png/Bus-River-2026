import type { Position, Session, Vehicle } from "./game";

// The immutable snapshots share most vehicles and queues. Store each object
// once, including distinct versions made by Jumble or Arrange. A vehicle id
// alone isn't enough because its coordinates can change on a later move.
function table<T>() {
  const values: T[] = [],
    index = new Map<T, number>();
  return {
    values,
    ref(value: T) {
      const known = index.get(value);
      if (known !== undefined) return known;
      const i = values.push(value) - 1;
      index.set(value, i);
      return i;
    },
  };
}
export function packSession(s: Session) {
  const vehicles = table<Vehicle>(),
    queues = table<Position["queue"]>();
  function pack(p: Position) {
    return {
      ...p,
      board: p.board.map(vehicles.ref),
      queue: queues.ref(p.queue),
      parked: p.parked.map((b) => ({ ...b, v: vehicles.ref(b.v) })),
    };
  }
  return {
    ...s,
    now: pack(s.now),
    history: s.history.map(pack),
    vehicles: vehicles.values,
    queues: queues.values,
  };
}
export function unpackSession(s: ReturnType<typeof packSession>): Session {
  const { vehicles, queues, history, now, ...session } = s;
  function vehicle(i: number) {
    if (!Number.isInteger(i) || !vehicles[i])
      throw new Error("Missing vehicle in save");
    return vehicles[i];
  }
  function unpack(p: typeof now): Position {
    return {
      ...p,
      board: p.board.map(vehicle),
      queue: queues[p.queue],
      parked: p.parked.map((b) => ({ ...b, v: vehicle(b.v) })),
    };
  }
  return { ...session, now: unpack(now), history: history.map(unpack) };
}

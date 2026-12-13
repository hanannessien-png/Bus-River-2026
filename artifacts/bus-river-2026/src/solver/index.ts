import { clear, move, type Session } from "../engine/game";
function* search(start: Session, budget = 300, cap = 8000) {
  const end = Date.now() + budget,
    seen = new Set<string>();
  let dead = 0,
    branches = 0;
  function* dfs(s: Session): Generator<void, number[] | null> {
    const p = s.now;
    if (p.status === "won") return [];
    if (p.status === "lost") {
      dead++;
      return null;
    }
    const key =
      p.board.map((v) => v.id).join(".") +
      "|" +
      p.parked.map((b) => `${b.v.id}:${b.left}`).join(".") +
      "|" +
      p.head;
    if (seen.has(key) || seen.size >= cap || Date.now() >= end) return null;
    seen.add(key);
    yield;
    const can = p.board.filter((v) => clear(v, p.board));
    branches += can.length;
    for (const v of can) {
      if (Date.now() >= end || seen.size >= cap) break;
      const result = move(s, v.id);
      if (result.error) continue;
      const line = yield* dfs({ ...result.game, history: [] });
      if (line) return [v.id, ...line];
    }
    dead++;
    return null;
  }
  const line = yield* dfs(start);
  return {
    line,
    solvable: line !== null,
    nodes: seen.size,
    dead,
    difficulty: Math.round(
      (branches / Math.max(1, seen.size)) * 10 + dead + start.now.board.length,
    ),
  };
}

export function finish<T>(work: Generator<void, T>): T {
  let result = work.next();
  while (!result.done) result = work.next();
  return result.value;
}
export async function sliced<T>(work: Generator<void, T>): Promise<T> {
  let slice = performance.now();
  for (;;) {
    const result = work.next();
    if (result.done) return result.value;
    if (performance.now() - slice >= 5) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      slice = performance.now();
    }
  }
}
export const solve = (session: Session, budget = 300, cap = 8000) =>
  finish(search(session, budget, cap));
export const hintFor = async (session: Session) =>
  (await sliced(search(session))).line?.[0];

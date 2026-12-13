import { clear, move, type Session } from "../engine/game";
export function solve(start: Session, budget = 300, cap = 8000) {
  const end = Date.now() + budget,
    seen = new Set<string>();
  let dead = 0,
    branches = 0;
  function dfs(s: Session): number[] | null {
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
    const can = p.board.filter((v) => clear(v, p.board));
    branches += can.length;
    for (const v of can) {
      if (Date.now() >= end || seen.size >= cap) break;
      const result = move(s, v.id);
      if (result.error) continue;
      const line = dfs({ ...result.game, history: [] });
      if (line) return [v.id, ...line];
    }
    dead++;
    return null;
  }
  const line = dfs(start);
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

import { available, type Action, type Move, type State } from "./game.ts";

function choose(s: State, slot: number): Action {
  if (s.phase === "night") return "guard";
  if (slot === 0) {
    if (available(s, "build")) return "build";
    if (s.shelter < 3 && s.stone < 2) return "stone";
    return "wood";
  }
  if (s.food < 4) return "food";
  if (s.fire < 2 && available(s, "fire") && (!available(s, "build") || s.wood >= 5)) return "fire";
  return "wood";
}

export const bots = [0, 1].map((slot) => (s: State): Move | null => {
  if (s.choices[slot] !== null || s.outcome) return null;
  return { turn: s.turn, action: choose(s, slot) };
});

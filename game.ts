import type { Game } from "simwren";

export type Action = "wood" | "stone" | "food" | "build" | "guard" | "fire" | "restart";
export type Move = { turn: number; action: Action };
export type State = {
  turn: number;
  day: 1 | 2 | 3;
  phase: "day" | "night";
  step: number;
  wood: number;
  stone: number;
  food: number;
  fire: number;
  shelter: number;
  hp: number;
  attack: number;
  choices: (Action | null)[];
  outcome: "won" | "lost" | null;
  log: string;
  wins: number[];
};

export const descriptions: Record<Action, string> = {
  wood: "+3 wood",
  stone: "+2 stone",
  food: "+3 food",
  build: "3 wood + 2 stone for +1 shelter",
  guard: "Block 3 damage this turn",
  fire: "2 wood for +2 fire (max 4)",
  restart: "Both players must agree",
};

export function available(s: State, action: Action): boolean {
  if (s.outcome) return action === "restart";
  switch (action) {
    case "build":
      return s.wood >= 3 && s.stone >= 2 && s.shelter < 3;
    case "fire":
      return s.wood >= 2 && s.fire <= 2;
    case "guard":
      return s.phase === "night";
    case "restart":
      return false;
    default:
      return action === "wood" || action === "stone" || action === "food";
  }
}

export function scent(s: State) {
  return s.fire === 0 && s.food > 4 ? 2 : 0;
}

function advance(s: State) {
  if (s.phase === "day" && s.step === 4) {
    s.phase = "night";
    s.step = 1;
  } else if (s.phase === "night" && s.step === 2) {
    s.day = s.day === 1 ? 2 : 3;
    s.phase = "day";
    s.step = 1;
  } else {
    s.step++;
  }
  // Wolves follow the scent of unprotected stores. Lock their strength
  // before players choose, so the forecast always matches the attack.
  s.attack = s.phase === "night" ? 3 + s.day * 2 + s.step - 1 + scent(s) : 0;
}

// Spend only the stock at the start of the turn. Resolve by action, independent of arrival or slot.
function resolve(s: State) {
  const count = (action: Action) => s.choices.filter((choice) => choice === action).length;
  const events: string[] = [];
  let spare = 0;
  for (const action of ["build", "fire"] as const) {
    for (let i = 0; i < count(action); i++) {
      if (!available(s, action)) {
        spare++;
      } else if (action === "build") {
        s.wood -= 3;
        s.stone -= 2;
        s.shelter++;
        events.push("+1 shelter");
      } else {
        s.wood -= 2;
        s.fire += 2;
        events.push("+2 fire");
      }
    }
  }
  if (spare) events.push("Shared cost conflict → wood");
  for (const resource of ["wood", "stone", "food"] as const) {
    const units = count(resource) + (resource === "wood" ? spare : 0);
    const amount = units * (resource === "stone" ? 2 : 3);
    s[resource] += amount;
    if (amount) events.push(`+${amount} ${resource}`);
  }

  if (s.phase === "night") {
    const defense = s.shelter + (s.fire ? 2 : 0) + count("guard") * 3;
    const damage = Math.max(0, s.attack - defense);
    const hunger = Math.max(0, 2 - s.food) * 2;
    s.food = Math.max(0, s.food - 2);
    s.fire = Math.max(0, s.fire - 1);
    s.hp = Math.max(0, s.hp - damage - hunger);
    events.push(damage ? `Wolves −${damage} HP` : "Wolves repelled");
    if (hunger) events.push(`Hunger −${hunger} HP`);
  }
  s.log = events.join(" · ");
  s.turn++;
  s.choices = [null, null];
  if (!s.hp) {
    s.outcome = "lost";
  } else if (s.day === 3 && s.phase === "night" && s.step === 2) {
    s.outcome = "won";
    s.wins = s.wins.map((wins) => wins + 1);
  } else {
    advance(s);
  }
  if (s.outcome) s.attack = 0;
}

export const game: Game<State, Move> = {
  slots: 2,
  tickMs: 100,
  inputPolicy: "first",
  requireFullRoom: true,
  initial: () => ({
    turn: 1,
    day: 1,
    phase: "day",
    step: 1,
    wood: 2,
    stone: 0,
    food: 2,
    fire: 0,
    shelter: 0,
    hp: 10,
    attack: 0,
    choices: [null, null],
    outcome: null,
    log: "Prepare for the first night.",
    wins: [0, 0],
  }),
  accepts(value): value is Move {
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2)
      return false;
    const { turn, action } = value as Partial<Move>;
    return (
      typeof turn === "number" &&
      Number.isSafeInteger(turn) &&
      turn > 0 &&
      typeof action === "string" &&
      Object.hasOwn(descriptions, action)
    );
  },
  legal(s, slot, move) {
    return s.turn === move.turn && s.choices[slot] === null && available(s, move.action);
  },
  step(state, inputs) {
    const s = { ...state, choices: [...state.choices], wins: [...state.wins] };
    for (let slot = 0; slot < 2; slot++) {
      const move = inputs[slot];
      if (game.accepts(move) && game.legal!(state, slot, move)) s.choices[slot] = move.action;
    }
    if (s.choices.includes(null)) return s;
    if (s.outcome) return { ...game.initial(), turn: s.turn + 1, wins: s.wins };
    resolve(s);
    return s;
  },
};

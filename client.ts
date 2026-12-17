import { connect } from "simwren/client";
import { available, descriptions, game, scent, type Action, type Move, type State } from "./game.ts";
import { draw } from "./scene.ts";
const el = (id: string) => document.getElementById(id)!;
const ctx = document.querySelector("canvas")!.getContext("2d")!;
const nav = document.querySelector("nav")!;
el("help").onclick = () => document.querySelector("dialog")!.showModal();
const labels: Record<Action, string> = {
  wood: "Chop wood",
  stone: "Mine stone",
  food: "Forage",
  build: "Build shelter",
  fire: "Feed fire",
  guard: "Stand guard",
  restart: "New camp",
};
const icons: Record<Action, string> = {
  wood: "M12 2 6 9h3l-5 6h5l-4 4h14l-4-4h5l-5-6h3z M12 19v3",
  stone: "M2 18 6 9l8-5 6 5 2 9-5 2H5z M6 9l6 2 2-7 M12 11l-2 9 M12 11l5 3 3-5",
  food: "M12 10Q3 6 3 16Q4 23 12 20Q21 23 21 13Q20 7 12 10 M12 10 10 4 M12 8Q12 2 19 3Q18 8 12 8",
  build: "M2 12 12 3l10 9 M5 10v11h14V10 M10 21v-7h4v7",
  fire: "M12 2Q20 10 19 16Q18 22 12 22Q1 21 6 9L9 13Q13 9 12 2M12 22Q7 18 13 13Q17 20 12 22",
  guard: "M3 5 12 2l9 3v6q0 7-9 11Q3 18 3 11z M8 11l3 3 5-6",
  restart: "M5 8a8 8 0 1 1-1 7 M5 3v6h6",
};
let state = game.initial();
const buttons = new Map<Action, HTMLButtonElement>();
for (const action of Object.keys(labels) as Action[]) {
  const b = document.createElement("button");
  b.dataset.action = action;
  b.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    icons[action] +
    '"/></svg><div><strong>' +
    labels[action] +
    "</strong><span>" +
    descriptions[action] +
    "</span></div>";
  b.onclick = () => room.send({ turn: state.turn, action });
  nav.append(b);
  buttons.set(action, b);
}
const stocks = ["Health", "Wood", "Stone", "Food", "Shelter", "Fire"].map((name) => {
  const item = document.createElement("div");
  item.className = "stat";
  item.textContent = name;
  const value = document.createElement("b");
  item.append(value);
  el("stock").append(item);
  return value;
});
function render(s: State, slot: number, ready: boolean) {
  state = s;
  const mine = s.choices[slot],
    other = s.choices[1 - slot];
  const message = s.outcome
    ? s.outcome === "won"
      ? "You survived all three nights!"
      : "The camp fell."
    : !ready
      ? "Open a second tab to play"
      : mine
        ? "Wait for your partner"
        : "Choose your action";
  if (el("status").textContent !== message) el("status").textContent = message;
  el("log").textContent = s.log;
  el("day").textContent = s.phase + " " + s.day + " / 3";
  el("phase").textContent = "Turn " + s.step + " of " + (s.phase === "day" ? 4 : 2);
  el("risk").textContent = s.outcome
    ? ""
    : s.attack
      ? "Wolf attack " + s.attack + (scent(s) ? " (scent)" : "") + "  ·  −2 food"
      : "Dusk forecast " + (3 + 2 * s.day + scent(s)) + "  ·  Stock 4 food";
  el("you").style.color = slot ? "#9cdbd3" : "#ffbc84";
  el("partner").style.color = slot ? "#ffbc84" : "#9cdbd3";
  el("you").textContent = (slot ? "Sage" : "Rowan") + " (you) · " + (mine ? labels[mine] : "Ready");
  el("partner").textContent =
    (slot ? "Rowan" : "Sage") + " · " + (!ready ? "Away" : other ? labels[other] : "Deciding");
  el("wins").textContent = "Wins · " + (s.wins[slot] ?? 0);
  const counts = [s.hp + "/10", s.wood, s.stone, s.food, s.shelter + "/3", s.fire + "/4"];
  stocks.forEach((node, i) => (node.textContent = String(counts[i])));
  for (const [a, b] of buttons) {
    b.hidden = (a === "restart") !== !!s.outcome;
    b.disabled = !ready || !!mine || !available(s, a);
    b.classList.toggle("chosen", mine === a);
  }
  draw(ctx, s, frame);
}
let frame = 0;
render(state, 0, false);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  setInterval(() => draw(ctx, state, ++frame), 320);
const room = connect<State, Move>(
  ({ state, slot, connected }) => render(state, slot, connected.every(Boolean)),
  (reason) => {
    el("status").textContent = reason === "full" ? "Camp full" : "Connection lost. Reload to reconnect.";
    buttons.forEach((b) => (b.disabled = true));
  },
);

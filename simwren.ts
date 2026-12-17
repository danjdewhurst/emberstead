import { defineProject, type Project } from "simwren/project";
import { createHost, createRoomHost, createLocalSaveStore } from "simwren/server";
import { game, type State, type Move } from "./game.ts";
import { bots } from "./bot.ts";

const gameId = "emberstead";
const project = defineProject(game, {
  gameId,
  rulesRevision: "1",
  bots,
  maxTicks: 40,
  done: (state) => state.outcome !== null,
  report: (s) => ({ outcome: s.outcome, health: s.hp, shelter: s.shelter, day: s.day }),
});

// The CLI supplies the entry script. List its application imports explicitly.
const scripts = {
  "/game.js": ["text/javascript", "dist/game.js"],
  "/scene.js": ["text/javascript", "dist/scene.js"],
} satisfies Parameters<typeof createHost>[1];

export default {
  ...project,
  createHost: (files) => createHost(game, { ...files, ...scripts }),
  createRoomHost: (files, options) =>
    createRoomHost(
      game,
      { ...files, ...scripts },
      {
        ...options,
        verifyScore: (before, after) => after.shelter > before.shelter,
        saves: {
          gameId,
          store: createLocalSaveStore(process.env.EMBERSTEAD_SAVES || ".emberstead"),
          progress: (state, slot) => state.wins[slot] ?? 0,
          accepts: (value): value is number =>
            typeof value === "number" && Number.isSafeInteger(value) && value >= 0,
          restore: (state, slot, wins) => ({
            ...state,
            wins: state.wins.map((n, i) => (i === slot ? wins : n)),
          }),
        },
      },
    ),
} satisfies Project<State, Move>;

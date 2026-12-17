import assert from "node:assert/strict";
import test from "node:test";
import { acceptsCommand } from "simwren";
import { createTraceRecorder, replayTrace, runBots } from "simwren/testing";
import { bots } from "./bot.ts";
import { type Action, available, game, type Move, type State } from "./game.ts";

function play(s: State, a: Action | null, b: Action | null) {
  return game.step(
    s,
    [a, b].map((action) => action && { turn: s.turn, action }),
  );
}

test("only a valid current command can lock an open slot", () => {
  const s = game.initial();
  for (const input of [
    null,
    [],
    {},
    { turn: 1, action: "wood", slot: 0 },
    ...[0, -1, 1.1, "1", 2 ** 53].map((turn) => ({ turn, action: "wood" })),
    ...["toString", "__proto__", "mine", null, ["wood"]].map((action) => ({ turn: 1, action })),
  ])
    assert.equal(game.accepts(input), false);
  for (const action of ["guard", "build", "restart"]) {
    assert.equal(acceptsCommand(game, s, 0, { turn: 1, action }), false);
  }
  assert.equal(acceptsCommand(game, s, 2, { turn: 1, action: "wood" }), false);
  assert.deepEqual(game.step(s, [{ turn: 2, action: "wood" }, null]), s);
  const first = play(s, "stone", null);
  assert.deepEqual(first, { ...s, choices: ["stone", null] });
  assert.deepEqual(play(first, "fire", null), first);
  assert.deepEqual(play(first, null, null), first);
  const next = play(first, "fire", "wood");
  assert.deepEqual(next, play(s, "stone", "wood"));
  assert.deepEqual([next.turn, next.wood, next.stone], [2, 5, 2]);
  assert.deepEqual(s, game.initial());
  assert.deepEqual(first.choices, ["stone", null]);
});

test("build takes priority over fire regardless of slot and arrival order", () => {
  const s = { ...game.initial(), wood: 4, stone: 2 };
  const next = play(s, "build", "fire");
  assert.deepEqual(play(play(s, "fire", null), null, "build"), next);
  assert.deepEqual([next.wood, next.stone, next.shelter, next.fire], [4, 0, 1, 0]);
  assert.match(next.log, /conflict/);
  const both = play({ ...s, wood: 5 }, "fire", "build");
  assert.deepEqual([both.wood, both.stone, both.shelter, both.fire], [0, 0, 1, 2]);
});

test("double spends respect shelter and fuel limits and refund spare work as wood", () => {
  const s = { ...game.initial(), wood: 6, stone: 4 };
  const built = play(s, "build", "build");
  assert.deepEqual([built.shelter, built.wood, built.stone], [2, 0, 0]);
  const capped = play({ ...s, shelter: 2 }, "build", "build");
  assert.deepEqual([capped.shelter, capped.wood, capped.stone], [3, 6, 2]);
  assert.equal(available(capped, "build"), false);
  const fire = play({ ...s, fire: 2 }, "fire", "fire");
  assert.deepEqual([fire.fire, fire.wood], [4, 7]);
  assert.equal(available(fire, "fire"), false);
});

test("night actions take effect before attacks and meals", () => {
  let s = game.initial();
  for (let i = 0; i < 4; i++) s = play(s, "wood", "stone");
  assert.deepEqual([s.attack, s.food, s.phase, s.step], [5, 2, "night", 1]);
  const first = play(s, "build", "fire");
  assert.deepEqual([first.hp, first.food, first.fire, first.attack], [8, 0, 1, 6]);
  const dawn = play(first, "guard", "food");
  assert.deepEqual([dawn.day, dawn.step, dawn.attack, dawn.hp, dawn.food, dawn.fire], [2, 1, 0, 8, 1, 0]);
  assert.equal(play({ ...first, food: 1 }, "guard", "guard").hp, 6);
  assert.equal(play(first, "stone", "wood").hp, 1);
  const loss = play(play(s, "stone", "wood"), "stone", "wood");
  assert.equal(loss.outcome, "lost");
  assert.deepEqual(loss.wins, [0, 0]);
  assert.equal(loss.hp, 0);
  assert.match(loss.log, /Hunger/);
});

test("bots survive the six waves and replay all 18 turns", () => {
  const recorder = createTraceRecorder<State, Move>("emberstead", "1", game.initial());
  const result = runBots(game, {
    bots,
    maxTicks: 18,
    done: (s) => s.outcome !== null,
    onStep: recorder.record,
  });
  assert.equal(result.ok, true);
  const trace = recorder.snapshot();
  assert.equal(trace.steps.length, 18);
  assert.deepEqual(trace.steps.map((step) => step.expectedState.attack).filter(Boolean), [5, 6, 7, 8, 9, 10]);
  assert.equal(replayTrace(game, JSON.parse(JSON.stringify(trace)), "1").ok, true);
  assert.equal(result.state.outcome, "won");
  assert.deepEqual(result.state.wins, [1, 1]);
  const last = trace.steps.at(-2)!.expectedState;
  assert.equal(play({ ...last, hp: 1 }, "wood", "wood").outcome, "lost");
});

test("both votes start a fresh camp with the same scores and a new turn", () => {
  let end = game.initial();
  for (let i = 0; i < 18; i++)
    end = game.step(
      end,
      bots.map((bot) => bot(end)),
    );
  assert.deepEqual(play(end, "wood", "food"), end);
  const vote = play(end, null, "restart");
  assert.deepEqual(play(vote, null, "restart"), vote);
  const fresh = play(vote, "restart", null);
  assert.deepEqual(fresh, { ...game.initial(), turn: 20, wins: [1, 1] });
  assert.deepEqual(game.step(fresh, [{ turn: 1, action: "wood" }, null]), fresh);
});

test("wolves target excess food without a fire and lock their attack before orders", () => {
  const dusk = { ...game.initial(), step: 4, food: 5 };
  const exposed = play(dusk, "wood", "wood");
  assert.equal(exposed.attack, 7);
  assert.equal(play({ ...dusk, food: 4 }, "wood", "wood").attack, 5);
  assert.equal(play(dusk, "fire", "wood").attack, 5);
  const late = play(exposed, "fire", "guard");
  assert.equal(late.hp, 8);
  assert.equal(late.attack, 6);
});

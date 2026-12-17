# Emberstead

Two scouts, one camp, three nights. Gather supplies, turn a tent into a fortified cabin and protect the camp from six wolf attacks. Each player picks one action per turn. There is no timer.

Emberstead uses [Simwren](https://github.com/danjdewhurst/simwren) for private rooms, seat recovery and saved wins. Two bots play a full match. Simwren replays each turn to check the result.

![The camp on the first night](docs/night.png)

## Play

Use Node.js 24 or 26 and npm. From a fresh clone, run:

```sh
npm ci
npm start
```

Open the page on port 3177 in two **separate browser profiles**, such as a regular and a private window. Select **Create room** in the first window and enter its code in the second. For a quick two-tab game with no profiles, use `npm run dev` instead. Both modes use Simwren's local host policy.

Each player locks one choice. The other player can see it before they commit. The server resolves both actions together.

- **Day** gives you four turns. Chop wood, mine stone and forage. A shelter level costs three wood and two stone. Two wood buys two fire charges. If orders exceed the stock at the start of a turn, construction takes priority over fire. A spare worker chops wood.
- **Night** brings two attacks. Wolves gain two attack if they smell more than four food without a fire. The forecast locks at the start of each attack. Each shelter level blocks one damage, a fire charge blocks two and each guard blocks three. You can still gather or build at night.
- **Supplies** feed both scouts after each attack. Each missing ration costs two health. Survive with at least one health to win. Both players must choose New camp to start again.

A private room reserves your seat after a brief disconnect. Reload in the same tab to resume. Each browser profile keeps its own win total across rooms and host restarts. The host writes those totals to `.emberstead/` or the directory in `EMBERSTEAD_SAVES`. A host restart ends active matches. Keep profile keys, room codes and saves private.

[Desktop at dawn](docs/after.png) · [Phone layout](docs/mobile.png) · [SDK starter before development](docs/before.png)

## Development

The only runtime dependency is the published [Simwren SDK](https://www.npmjs.com/package/simwren). The lockfile pins 0.1.0. No engine checkout or local package link is required.

- [game.ts](game.ts) owns input validation, simultaneous orders, supplies, damage and win conditions.
- [simwren.ts](simwren.ts) exposes the project to the CLI. It registers the browser modules and connects private rooms to the local save store.
- [client.ts](client.ts) displays server snapshots. [scene.ts](scene.ts) draws the original pixel landscape, scouts, wolves and shelter with Canvas.
- [bot.ts](bot.ts) splits construction and food duties between two scouts.

Run `npm test` for the rules, command boundaries and replay. Run `npm run check` for strict compilation and Simwren's deterministic bot check. Use `npm run --silent playtest` for a JSON result.

Run `npm run test:browser` with Playwright Chromium installed or set `CHROME` to the path of a Chrome executable. The test uses a temporary save directory. Two browser profiles create and join a private room, survive all 18 turns, resume after a reload and recover their scores after a host restart. Set `CAPTURE=1` to refresh the game screenshots.

## SDK notes

The generated host serves the client entry point. Additional game modules need explicit paths in both host factories. The private lobby uses one persistent profile per browser storage area. Two ordinary tabs share that identity, so use separate profiles for private play. The SDK saves per-player progress. A shared world checkpoint would need its own restore policy.

## Licence

[MIT](LICENSE) © 2026 Daniel Dewhurst. The original Simwren starter notice remains in [SIMWREN-NOTICE](SIMWREN-NOTICE).

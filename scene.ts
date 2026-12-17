import type { State } from "./game.ts";

// Native resolution is half the desktop display size. Draw in whole pixels.
export function draw(c: CanvasRenderingContext2D, s: State, frame: number) {
  let seed = 913;
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  const night = s.phase === "night" && s.outcome !== "won";
  const sky = c.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, night ? "#11182e" : "#7586ad");
  sky.addColorStop(0.48, night ? "#27335d" : "#fbab83");
  sky.addColorStop(1, night ? "#56648a" : "#ffe29a");
  c.fillStyle = sky;
  c.fillRect(0, 0, 490, 144);
  for (let i = 0; i < 55; i++) {
    const x = rand(490),
      y = rand(50);
    if (night) rect(x, y, 1, 1, "#fffdd6");
    else if (i % 3 === 0) {
      rect(x, y, 26, 2, "#ffd2ae77");
      rect(x + 7, y - 2, 12, 2, "#ffd2ae66");
    }
  }
  const sun = night ? 32 : 18 + 6 * s.step;
  for (let y = -13; y <= 13; y++) {
    const w = Math.round(Math.sqrt(169 - y * y));
    rect(313 - w, sun + y, 2 * w, 1, night ? "#e1edff" : "#fff4c1");
  }
  for (let layer = 0; layer < 2; layer++) {
    let drift = 0;
    for (let x = 0; x < 490; x++) {
      drift = 0.89 * drift + rand(3) - 1;
      const y = 49 + layer * 15 + Math.sin(x / 21 + layer * 3) * 9 + Math.cos(x / 44) * 12 + drift;
      rect(x, y, 1, 99 - y, night ? ["#38406a", "#293453"][layer]! : ["#bd7c7d", "#805b70"][layer]!);
    }
  }
  function pine(x: number, y: number, h: number, dark: string, light: string) {
    rect(x - h * 0.035, y - h, h * 0.07, h, "#352631");
    for (let t = 0; t < 4; t++) {
      const top = y - h + t * h * 0.155;
      for (let j = 0; j < h * 0.35; j += 2) {
        const w = j * (0.33 + t * 0.09) + 1;
        rect(x - w, top + j, 2 * w, 2, dark);
        rect(x - w, top + j, w * 0.75, 2, light);
      }
    }
  }
  for (let i = 0; i < 95; i++)
    pine(i * 6, 88 + rand(5), 13 + rand(28), night ? "#182842" : "#364758", night ? "#233554" : "#4b5362");
  rect(0, 86, 490, 36, night ? "#263e57" : "#778f92");
  for (let i = 0; i < 160; i++)
    rect(rand(490), 86 + rand(26), rand(16) + 2, 1, night ? "#526182" : "#e6b399");
  for (let i = 0; i < 18; i++)
    rect(295 + rand(32), 86 + rand(15), 5 + rand(22), 1, night ? "#9bacce" : "#ffdd9d");
  const grass = night ? "#213136" : "#646843";
  for (let x = 0; x < 490; x++) {
    const edge = 101 + Math.sin(x / 27) * 3 + rand(3);
    rect(x, edge, 1, 50, grass);
    rect(x, edge, 1, 3, night ? "#324641" : "#a6a158");
  }
  for (let i = 0; i < 700; i++)
    rect(
      rand(490),
      104 + rand(40),
      2 + rand(4),
      rand(2) + 1,
      night ? "#314243" : i % 2 ? "#848449" : "#4d603f",
    );
  for (const side of [0, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = side ? 493 - i * 14 : i * 14 - 3;
      pine(
        x,
        107 + rand(9),
        118 - i * 8 + rand(17),
        night ? "#101f29" : "#1f4140",
        night ? "#1d3138" : "#375844",
      );
    }
  }
  for (let j = 0; j < 12; j++) rect(208 - j * 5, 111 + j * 2, 78 + j * 10, 2, night ? "#423739" : "#a57a4a");
  for (let i = 0; i < 120; i++) rect(180 + rand(128), 114 + rand(21), 3, 1, night ? "#58403c" : "#bb905d");
  function log(x: number, y: number, w: number) {
    rect(x, y, w, 5, "#482b29");
    rect(x + 1, y, w - 2, 3, "#9d5532");
    rect(x + 1, y, 4, 4, "#edad61");
  }
  for (let j = 0; j < Math.min(6, s.wood); j++) log(136 + (j % 3) * 10, 116 - Math.floor(j / 3) * 5, 17);
  if (s.shelter) {
    for (let j = 0; j < 6; j++) log(165, 109 - j * 5, 53);
    rect(197, 92, 12, 22, "#301e25");
    rect(175, 92, 12, 12, "#45232a");
    rect(176, 93, 10, 10, "#ffbe57");
    rect(180, 93, 2, 10, "#804128");
    rect(176, 97, 10, 2, "#804128");
    if (s.shelter > 1) rect(206, 61, 8, 20, "#443b43");
    for (let j = 0; j < 24; j++) {
      rect(187 - j * 1.25, 62 + j, 8 + 2.5 * j, 1, j % 6 ? "#8e3925" : "#62292a");
      rect(187 - j * 1.25, 62 + j, 5, 1, "#f39b4c");
    }
    if (s.shelter === 3) for (let j = 0; j < 9; j++) rect(157 + 7 * j, 107 + rand(3), 5, 16, "#644032");
  } else {
    for (let j = 0; j < 30; j++) {
      rect(191 - j, 82 + j, 2 * j + 1, 1, "#be6733");
      rect(191 - j, 82 + j, j, 1, "#ffba56");
      rect(191 - j * 0.4, 82 + j, j * 0.75, 1, "#4b3029");
    }
    rect(190, 74, 2, 10, "#472931");
  }
  const colors: Record<string, string> = {
    k: "#261f29",
    r: "#ce4d28",
    o: "#ffad49",
    p: "#ffcc8d",
    t: "#309486",
    a: "#91e3bc",
    w: "#ffefcc",
    g: "#53516a",
    b: "#805137",
  };
  function sprite(rows: string[], x: number, y: number, flip = false) {
    rows.forEach((line, j) =>
      [...line].forEach((key, i) => {
        const color = colors[key];
        if (color) rect(x + 2 * (flip ? line.length - 1 - i : i), y + 2 * j, 2, 2, color);
      }),
    );
  }
  for (const i of [0, 1]) {
    const x = i ? 281 : 223;
    const bob = (frame + i) % 2;
    rect(x - 3, 125, 24, 3, "#33262b88");
    const coat = i ? "t" : "r",
      trim = i ? "a" : "o";
    const rows = [
      "..kkkk...",
      ".koorrk..",
      ".korrrok.",
      "krrrrrrrk",
      ".kbbpppk.",
      ".kbppkpk.",
      "..kppppk.",
      ".kooook..",
      "kprrrrpk",
      "kkrbbrkk",
      ".krrrrk..",
      ".kk..kk..",
    ].map((line) => line.replaceAll("r", coat).replaceAll("o", trim));
    sprite(rows, x, 102 - bob, !!i);
    if (s.choices[i]) {
      rect(x + 7, 95, 5, 4, "#fff0a1");
      rect(x + 8, 99, 3, 2, "#fff0a1");
    }
  }
  for (let i = 0; i < 8; i++)
    rect(259 + Math.cos(i * 0.785) * 11, 125 + Math.sin(i * 0.785) * 4, 5, 3, "#504749");
  log(253, 123, 17);
  if (s.fire) {
    const glow = c.createRadialGradient(261, 119, 0, 261, 119, 45);
    glow.addColorStop(0, "#ffbe32ac");
    glow.addColorStop(1, "#ff881100");
    c.fillStyle = glow;
    c.fillRect(216, 74, 90, 70);
    for (let j = 0; j < 16; j++) {
      const w = (16 - j) * 0.55;
      rect(261 - w + Math.sin(j * 0.4 + frame) * 2, 124 - j, 2 * w, 1, j < 6 ? "#fff579" : "#ff7a23");
    }
    for (let i = 0; i < 6; i++) rect(252 + rand(16), 108 - ((i * 7 + frame * 2) % 18), 1, 2, "#ffe297");
  }
  if (night)
    for (let i = 0; i < s.day; i++) {
      sprite(
        [
          "k...k.........",
          ".gkgk........k",
          "kggrgkkkk...kk",
          ".ggggggggkkkg.",
          "..kkggggggkk..",
          "...kgkkkgk....",
          "...k....k.....",
        ],
        348 + i * 36,
        107 + (i % 2) * 11 + (frame % 2),
      );
    }
  for (let i = 0; i < 50; i++) {
    const x = rand(490);
    if (x < 110 || x > 374) {
      rect(x, 119 + rand(24), 5, 6, "#172f30");
      rect(x, 117 + rand(24), 2, 2, "#f89945");
    }
  }
}

// The park and sprites are drawn here once, not reconstructed on each frame.
import { Resvg } from "@resvg/resvg-js";
import { writeFileSync } from "node:fs";
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const gradient = (id, colors, axis = 'x1="0" x2="0" y1="0" y2="1"') =>
  `<linearGradient id="${id}" ${axis}>${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const circle = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const oval = (x, y, w, h, c, s = "none", b = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke="${s}" stroke-width="${b}"/>`;
const rect = (x, y, w, h, r, c, s = "none", b = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${b}"/>`;
const path = (d, c, s = "none", b = 0) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`;
const place = (x, y, k, art, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${art}</g>`;
function save(name, w, h, content, k = 3) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
  writeFileSync(
    `assets/${name}.png`,
    new Resvg(svg, { fitTo: { mode: "zoom", value: k } }).render().asPng(),
  );
}
const leaf = (x, y, k, dark = false) =>
  place(
    x,
    y,
    k,
    oval(3, 6, 15, 10, "#308346") +
      circle(0, 0, 15, dark ? "#16864d" : "#43ad35") +
      circle(-1, -4, 13, dark ? "#23b659" : "#7bdc36") +
      circle(-3, -8, 9, dark ? "#54d74b" : "#aeed47") +
      circle(5, -10, 4, dark ? "#76e94a" : "#d3f76c") +
      oval(-9, -6, 3, 2, "#ddff8b"),
  );
const tree = (x, y, k, d = false) =>
  place(
    x,
    y,
    k,
    oval(5, 7, 24, 10, "#479430") +
      rect(-4, -15, 9, 22, 3, "#8c4933") +
      rect(-4, -12, 4, 17, 2, "#e28643") +
      leaf(-10, -16, 1, d) +
      leaf(10, -18, 1.13, d) +
      leaf(0, -33, 1.2, d) +
      leaf(-3, -18, 0.78, d),
  );
const flower = (x, y, k, c = "#fffdf1") =>
  place(
    x,
    y,
    k,
    many(5, (i) =>
      circle(Math.cos(i * 1.257) * 2.7, Math.sin(i * 1.257) * 2.7, 2.25, c),
    ) + circle(0, 0, 2.1, "#ffb220"),
  );
const paint = {
  red: ["#e53935", "#ff7767", "#c01632", "#891e38"],
  blue: ["#1e88e5", "#58ccff", "#1356d4", "#173890"],
  yellow: ["#fdd835", "#fff87b", "#ff9f0a", "#bb671c"],
  purple: ["#8e24aa", "#cd78ff", "#8224da", "#571778"],
  green: ["#43a047", "#87ef50", "#179944", "#146039"],
  orange: ["#fb8c00", "#ffcc55", "#f27512", "#b44815"],
  pink: ["#ec407a", "#ff8eb6", "#ee2777", "#a01557"],
  cyan: ["#26c6da", "#78fcfa", "#00a8c4", "#007692"],
};
for (const [name, [c, hi, mid, lo]] of Object.entries(paint)) {
  const defs =
    gradient("shell", [hi, c, mid]) +
    gradient("face", [hi, c, c]) +
    gradient("glass", ["#152448", "#27548e", "#64cff3"]) +
    gradient("shine", ["#fffffc", "#fff4af"]);
  const jacket =
    rect(4, 16, 16, 11, 4, "url(#shell)", lo, 0.85) +
    rect(6, 24, 12, 2, 1, "#fff1ca") +
    rect(12, 17, 1, 6, 0.5, hi);
  const backpack =
    rect(1, 15, 7.5, 11, 2.8, "#213057", lo, 0.65) +
    rect(2, 18, 5.4, 5, 1.5, "#ffb639") +
    rect(3, 19, 3.5, 1, 0.4, "#fffaf1");
  const bean =
    defs +
    `<radialGradient id="toy" cx=".33" cy=".19" r=".85"><stop stop-color="${hi}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${mid}"/></radialGradient>` +
    rect(6, 24, 6, 6, 3, "#2a385b") +
    rect(14, 24, 6, 6, 3, "#2a385b") +
    rect(5, 14, 14, 13, 6, "url(#toy)", lo, 1) +
    jacket +
    backpack +
    rect(8, 17, 6, 8, 3, "url(#toy)", lo, 0.8) +
    circle(13, 11, 9, lo) +
    circle(13, 10, 8.6, "url(#toy)") +
    path("M4 10Q5 0 13 1Q20 1 22 9L18 10Z", "url(#toy)", lo, 0.75) +
    path("M12 9Q20 7 24 10Q24 13 14 12Z", hi, lo, 0.6) +
    oval(10, 4, 3.3, 1.4, "#ffffff8a") +
    circle(7, 8, 1, "white");
  save("game/" + name, 24, 30, bean, 2);
  let atlas =
    bean +
    `<g transform="translate(48 0) scale(-1 1)">${bean.slice(bean.indexOf("<rect"))}</g>`;
  for (const back of [false, true]) {
    const facing =
      defs +
      bean.slice(defs.length, bean.indexOf("<rect")) +
      rect(5.4, 24, 6, 6, 3, lo) +
      rect(13, 24, 6, 6, 3, lo) +
      rect(5, 14, 14, 13, 6, "url(#toy)", lo, 1) +
      jacket +
      rect(6, 17, 2, 7, 1, "#354365") +
      rect(16, 17, 2, 7, 1, "#354365") +
      [2, 16.5]
        .map((x) => rect(x, 16, 5.5, 9, 3, "url(#toy)", lo, 0.9))
        .join("") +
      (back
        ? rect(6, 16, 12, 11, 3, "#213057", lo, 1) +
          rect(7, 21, 10, 4, 1, "#ffb639")
        : "") +
      circle(12, 10.6, 9.6, lo) +
      circle(12, 10, 9, "url(#toy)") +
      (back
        ? path("M4 10Q5 1 12 1Q20 1 21 10L12 9Z", "url(#toy)", lo, 0.6) +
          rect(8, 8, 8, 2, 1, lo)
        : oval(12, 10, 9, 2.5, hi, lo, 0.7)) +
      oval(9, 4, 3.3, 1.4, "#ffffff92");
    save("game/" + name + (back ? "back" : "front"), 24, 30, facing, 2);
    atlas += place(back ? 72 : 48, 0, 1, facing.slice(facing.indexOf("<rect")));
  }
  save("game/" + name + "poses", 96, 30, atlas, 2);
  for (const [kind, n] of [
    ["car", 2],
    ["mini", 2],
    ["bus", 3],
    ["coach", 4],
  ]) {
    const h = n * 60,
      sedan = kind === "car",
      ww = sedan ? 42 : 50,
      left = (60 - ww) / 2;
    const bus =
      defs +
      rect(left, 7, ww, h - 8, 13, lo) +
      [0, 1]
        .map(
          (i) =>
            `<g transform="${i ? "translate(60 0) scale(-1 1)" : ""}">` +
            rect(left - 3, 20, 7, 19, 3, "#202748") +
            rect(left - 3, h - 38, 7, 19, 3, "#202748") +
            rect(left - 4, 23, 9, 7, 3, lo) +
            rect(left - 4, 22, 8, 5, 2, hi) +
            "</g>",
        )
        .join("") +
      rect(left, 2, ww, h - 9, sedan ? 16 : 10, "url(#shell)", lo, 1.6) +
      rect(left + 2, 3, ww - 4, h - 16, 10, "url(#face)") +
      rect(
        left + 2,
        sedan ? 20 : 13,
        ww - 4,
        h - (sedan ? 40 : 26),
        7,
        "#192d52",
      ) +
      many(n * 2 - 2, (i) =>
        rect(
          left + 3,
          35 + (i * (h - 63)) / (n * 2 - 2),
          ww - 6,
          (h - 63) / (n * 2 - 2) - 3,
          2,
          "url(#glass)",
        ),
      ) +
      path(
        `M${left + 4} 28 L${left + 4} 18 Q${left + 6} 12 30 13 Q${56 - left} 12 ${56 - left} 18 L${56 - left} 28 Q30 24 ${left + 4} 28`,
        "url(#glass)",
      ) +
      path(
        "M15 16 L24 16 17 25 12 25Z M27 16 L30 16 23 25 20 25Z",
        "#ffffff55",
      ) +
      rect(left + 5, 27, ww - 10, h - 55, 6, lo) +
      rect(left + 5, 25, ww - 10, h - 56, 6, "url(#shell)") +
      rect(left + 6, 26, ww - 12, h - 62, 5, hi) +
      rect(left + 7, 28, ww - 14, h - 65, 4, "url(#face)") +
      rect(16, h - 26, 28, 8, 3, "url(#glass)") +
      [0, 1]
        .map(
          (i) =>
            rect(i ? 40 : 11, 5, 9, 5, 2, "url(#shine)") +
            rect(i ? 42 : 10, h - 15, 8, 5, 1, "#ff4044", "#ac2139", 1),
        )
        .join("") +
      rect(22, h - 12, 16, 4, 1, "#fff8db") +
      rect(21, 5, 18, 3, 1, hi) +
      place(
        30,
        h / 2,
        sedan ? 0.82 : 1,
        path(
          "M0 -19 L16 -3 Q18 0 14 2 H7 V16 Q7 19 4 19 H-4 Q-7 19 -7 16 V2 H-14 Q-18 0 -16 -3Z",
          "white",
          lo,
          2.4,
        ),
      );
    const trim =
      rect(left + 2, 9, ww - 4, 2, 1, hi) +
      [0, 1]
        .map(
          (i) =>
            rect(i ? 60 - left - 4 : left + 1, 31, 3, h - 63, 1, "#a4eaff88") +
            rect(i ? 60 - left - 10 : left + 8, 32, 2, h - 72, 1, "#ffffff45"),
        )
        .join("") +
      (n >= 3
        ? [37, h - 57]
            .map(
              (y) =>
                rect(18, y, 24, 14, 4, lo) +
                rect(18, y - 2, 24, 14, 4, hi) +
                many(3, (j) => rect(21, y + j * 3, 18, 1.7, 1, mid)),
            )
            .join("")
        : "");
    save("game/" + name + kind, 60, h, bus + trim, 2);
  }
}
// Metro requires static asset paths.
writeFileSync(
  "src/ui/sprites.ts",
  `// Generated by scripts/art.mjs\nexport const sprites={\n${Object.keys(paint)
    .map(
      (c) =>
        `${c}:{${["person", "poses", "mini", "car", "coach", "bus"].map((kind) => `${kind}:require('../../assets/game/${c}${kind === "person" ? "" : kind}.png')`).join(",")}}`,
    )
    .join(",\n")}\n};\n`,
);
import { scenery } from "./scenery.mjs";
scenery({
  save,
  gradient,
  rect,
  oval,
  circle,
  path,
  place,
  many,
  tree,
  leaf,
});

import { station } from "./station.mjs";
station({
  save,
  gradient,
  rect,
  oval,
  circle,
  path,
  place,
  many,
  tree,
  flower,
});

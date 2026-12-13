// Illustrated ground shares the 400 x 264 coordinates used by the crowd paths.
export function station({
  save,
  gradient: G,
  rect: R,
  oval: O,
  circle: C,
  path: P,
  place: T,
  many: N,
  tree,
  flower,
}) {
  const colors = [
    ["park", "#bde57b", "#91ca67", "#669951"],
    ["night", "#406f91", "#28567c", "#1b3953"],
    ["spring", "#caf28f", "#81cf8c", "#489754"],
    ["summer", "#ffdb77", "#89ce6b", "#53985c"],
    ["autumn", "#ffcb69", "#e29746", "#af633c"],
    ["winter", "#f1faff", "#adddff", "#679ecf"],
  ];
  for (const [i, [key, c1, c2, shade]] of colors.entries()) {
    const rim =
      "M2 -10 L13 95 Q19 164 94 181 C92 224 129 250 164 253 L164 264 H32 C11 264 15 306 -10 308 M398 -10 L387 95 Q381 164 306 181 C308 224 271 250 236 253 L236 264 H368 C389 264 385 306 410 308";
    const lawn =
      "M68 -10 L79 90 Q84 122 128 128 C155 106 245 106 272 128 Q316 122 321 90 L332 -10Z";
    const turf = "url(#lawn)",
      base = "#737889";
    const shoulder =
      "M-10 -10H2 L13 95 Q19 164 94 181 C92 224 129 250 164 253 L164 264 H32 C11 264 15 306 -10 308Z";
    const grounds =
      P(shoulder, turf) +
      `<g transform="translate(400 0) scale(-1 1)">${P(shoulder, turf)}</g>` +
      P(lawn, turf) +
      O(200, 186, 45, 14, turf);
    const trim = (stroke, w) =>
      P(rim, "none", stroke, w) +
      P(lawn, "none", stroke, w) +
      O(200, 186, 45, 14, "none", stroke, w);
    const detail = N(46, (j) => {
      const side = j % 2,
        x = side ? 382 - ((j * 17) % 54) : 18 + ((j * 17) % 54),
        y = 188 + ((j * 23) % 68);
      return T(
        x,
        y,
        0.52,
        `<path d="M-4 0L-6 -5L0 -2 L4 -7 L2 1Z" fill="${shade}" opacity=".48"/>`,
      );
    });
    const islands = N(2, (j) =>
      T(
        j ? 362 : 38,
        245,
        0.84,
        O(0, 2, 24, 6, shade) +
          N(7, (q) =>
            flower(
              -18 + q * 6,
              -(q % 3) * 5,
              0.64,
              q % 2 ? "#ffe881" : "#fff7f5",
            ),
          ),
      ),
    );
    let trees =
      T(-6, 238, 0.91, tree(0, 0, 1)) +
      T(400, 229, 0.82, tree(0, 0, 1)) +
      T(382, 207, 0.46, tree(0, 0, 1)) +
      T(20, 212, 0.46, tree(0, 0, 1));
    if (i === 1 || i === 2 || i >= 4)
      trees = trees
        .replaceAll(
          "#7bdc36",
          [0, "#295988", "#ff8ab1", 0, "#f7753c", "#e4f6ff"][i],
        )
        .replaceAll(
          "#aeed47",
          [0, "#4a84ae", "#ffc8de", 0, "#ffc451", "#fff"][i],
        );
    const lake =
      O(200, 186, 42, 11, "#48a3b7") +
      O(200, 188, 39, 9, "#66dee4") +
      O(200, 187, 24, 5, "none", "#a7f6f0", 1.5) +
      O(187, 189, 6, 1, "white") +
      O(218, 184, 4, 1, "white");
    const scene =
      G("lawn", [c1, c2]) +
      R(0, 0, 400, 312, 0, base) +
      grounds +
      `<g transform="translate(0 3)">${trim("#535a6b", 6)}</g>` +
      trim("#fffef2", 4.8) +
      trim("#d7d9e4", 1) +
      detail +
      trees +
      islands +
      lake +
      N(19, (j) =>
        C(95 + ((j * 37) % 210), 12 + ((j * 57) % 92), 1.25, "#ffffff66"),
      ) +
      (i === 5
        ? N(70, (j) => C((j * 97) % 400, (j * 23) % 260, 1.6, "white"))
        : "");
    save("game/" + key, 400, 312, scene, 2.4);
  }
}

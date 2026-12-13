// Original vector title illustration. Render off-device at build time.
export function scenery({
  save,
  gradient: G,
  rect: R,
  oval: O,
  circle: C,
  path: P,
  place: T,
  many: N,
  tree,
  park,
  icon,
  leaf,
  flower,
}) {
  const shine =
    '<radialGradient id="light" cx="32%" cy="20%" r="80%"><stop stop-color="white" stop-opacity=".45"/><stop offset=".55" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#0a1d5e" stop-opacity=".22"/></radialGradient>';
  const lighting = `<defs><filter id="blur"><feGaussianBlur stdDeviation="2"/></filter></defs>`;
  const details =
    lighting +
    shine +
    N(14, (i) =>
      T(
        33 + ((i * 97) % 335),
        312 + ((i * 43) % 38),
        0.55,
        flower(0, 0, 1, i % 2 ? "#ff89a0" : "#fffab6"),
      ),
    ) +
    [0, 1]
      .map((i) =>
        T(
          i ? 356 : 44,
          275,
          0.72,
          R(-2, -47, 4, 50, 2, "#164774") +
            O(0, 3, 6, 3, "#446846") +
            R(-4, -8, 8, 11, 3, "#1b5189") +
            R(-9, -59, 18, 17, 5, "#153762") +
            R(-6, -57, 12, 12, 3, "#ffe189") +
            C(0, -53, 5, "#fffabc") +
            P("M-12 -59L0 -69 12 -59Z", "#355f92") +
            C(0, -68, 3, "#ffd960"),
        ),
      )
      .join("") +
    N(5, (i) => O(112 + i * 21, 35 + (i % 2) * 11, 8, 1.2, "#f9ffff"));
  const parks = [
    ["park", "#96e443", "#48c959", "#71d23d", "#96df42", "#ffffff", 0],
    ["night", "#638cb1", "#235478", "#286988", "#49789e", "#182055", 0.55],
    ["spring", "#a9ec79", "#39c78c", "#ff8ab1", "#ffc8de", "#ff91d5", 0.08],
    ["summer", "#ffec86", "#4cc598", "#1acf83", "#ade238", "#fff08d", 0.11],
    ["autumn", "#f7c952", "#df8835", "#fc6838", "#ffba3b", "#ff7334", 0.12],
    ["winter", "#f5fdff", "#afdeff", "#8dcaff", "#f2faff", "#67a4e7", 0.11],
  ];
  for (const [i, [key, a, b, c, d, t, o]] of parks.entries()) {
    const scene =
      park
        .replaceAll("#a6ed51", a)
        .replaceAll("#80dd35", b)
        .replaceAll("#5bc844", b)
        .replaceAll("#7bdc36", c)
        .replaceAll("#aeed47", d)
        .replaceAll("#23b659", c)
        .replaceAll("#54d74b", d) +
      details +
      `<rect width="400" height="360" fill="${t}" opacity="${o}"/>` +
      (i === 5 || i === 1
        ? N(60, (j) =>
            C(
              (j * 67) % 398,
              (j * 93) % 350,
              (j % 2) + 1,
              i === 1 ? "#ffe59a" : "white",
            ),
          )
        : "");
    save("game/" + key, 400, 360, scene, 2.4);
  }
  const cloud = (x, y, k) =>
    T(
      x,
      y,
      k,
      C(-33, 0, 22, "#fff") +
        C(0, -14, 34, "white") +
        C(32, -4, 25, "white") +
        R(-69, -7, 137, 30, 15, "#fff"),
    );
  const tire = (x, y, k) =>
    T(
      x,
      y,
      k,
      O(6, 3, 15, 21, "#101d40") +
        O(0, 0, 15, 21, "#233462") +
        O(-1, 0, 10, 15, "#0d1c37") +
        O(0, -1, 9, 12, "url(#rim)") +
        O(0, -1, 5, 7, "#748ba7") +
        O(0, -2, 3, 5, "white"),
    );
  const bus =
    G("metal", ["#ffa56b", "#ff6042", "#ee2828", "#cb1832", "#921437"]) +
    G("side", ["#ff7e48", "#d63528", "#9b183c"]) +
    G("window", ["#1b2661", "#22519e", "#54dbff"]) +
    G("rim", ["#fff", "#b6d4ec", "#6485b8"]) +
    G("badge", ["#fff887", "#ffbe16", "#ff6d19"]) +
    lighting +
    `<g filter="url(#blur)">${O(198, 347, 143, 25, "#12235387")}</g>` +
    tire(126, 331, 0.97) +
    tire(302, 314, 0.93) +
    P(
      "M68 316L63 223Q63 195 82 191L166 167Q192 161 213 164L319 176Q337 178 337 198L337 305Q337 317 322 318L224 349L85 340Q67 337 68 316Z",
      "url(#metal)",
      "#802340",
      3,
    ) +
    P(
      "M206 206L329 185Q339 181 338 209L338 306Q338 315 325 317L211 349Z",
      "url(#side)",
    ) +
    P(
      "M67 205Q68 193 84 191L166 166Q186 159 215 163L323 175Q334 177 335 184L219 208Z",
      "#ff9e74",
    ) +
    P("M77 199L173 169Q190 165 215 168L310 177L212 197Z", "#ffc290") +
    P("M132 190L171 178L250 183L213 195Z", "#e8574c") +
    P("M133 186L170 174L250 179L212 191Z", "#fff2d6") +
    N(5, (i) =>
      P(`M${160 + i * 11} ${185 + i * 0.6}l21 -7`, "none", "#b77460", 3),
    ) +
    P(
      "M80 204Q70 203 70 220L69 265Q70 278 83 280L202 289Q216 290 215 274L215 230Q215 214 204 213Z",
      "url(#window)",
      "#722138",
      5,
    ) +
    P("M77 210L205 219 M80 276L206 284", "none", "#84e6ff", 3) +
    P(
      "M98 208L129 210L92 278L76 275Z M137 212L146 212L109 280L99 279Z M193 216L206 217L171 284L157 283Z",
      "#ffffff45",
    ) +
    P("M88 269L124 265 M154 273L191 269", "none", "#1b3665", 3) +
    R(107, 208, 65, 18, 6, "#1f254f", "#f67351", 2) +
    N(6, (i) => R(115 + i * 9, 215, 6, 5, 2, "#ffd858")) +
    N(4, (i) =>
      T(
        226 + 27 * i,
        214 - 5 * i,
        1,
        P("M0 0L23 -4L23 46L0 51Z", "url(#window)", "#42213b", 3) +
          P("M3 2L17 0L4 34Z", "#ffffff42") +
          P("M1 37L21 33", "none", "#1c3055", 2),
      ),
    ) +
    P("M221 277L336 251L336 266L221 294Z", "url(#badge)") +
    P("M223 298L337 270", "none", "white", 3) +
    P("M228 270L253 264L253 331L228 339Z", "#42284b") +
    P("M231 272L250 268L250 319L231 325Z", "url(#window)") +
    P("M240 270L240 326", "none", "#17315d", 3) +
    P("M55 231Q44 224 76 224M205 231Q246 222 239 243", "none", "#322546", 7) +
    R(44, 228, 16, 28, 6, "url(#metal)", "#a31932", 2) +
    R(231, 231, 17, 30, 6, "url(#metal)", "#a31932", 2) +
    R(234, 234, 11, 3, 1, "#ffb194") +
    P(
      "M66 319Q64 329 84 332L203 342Q218 343 219 334L219 341Q220 355 206 356L79 346Q63 344 66 319Z",
      "url(#rim)",
      "#34305a",
      2,
    ) +
    P("M113 304L169 308Q169 326 141 325Q113 324 113 304Z", "#321d39") +
    P("M122 306L161 309", "none", "#a0404d", 3) +
    R(123, 332, 36, 12, 3, "url(#badge)") +
    [90, 191]
      .map((x, i) =>
        T(
          x,
          303 + 8 * i,
          1,
          R(-16, -10, 32, 20, 8, "#b61834") +
            R(-14, -9, 28, 15, 6, "#ffc65c") +
            R(-12, -8, 24, 12, 5, "#ffffde") +
            R(-10, 9, 19, 4, 2, "#ffd02b"),
        ),
      )
      .join("") +
    tire(274, 331, 1.12) +
    tire(318, 316, 0.84) +
    N(4, (i) => C(236 + i * 27, 204 - i * 5, 2.5, "#fff6b9"));
  const background =
    G("blue", ["#198ffd", "#55dcff", "#d1fff7"]) +
    G("lake", ["#00a3d9", "#53f3ff"]) +
    G("road", ["#7a8fba", "#536897", "#3d4e86"]) +
    R(0, 0, 400, 280, 0, "url(#blue)") +
    cloud(32, 105, 0.68) +
    cloud(380, 148, 0.91) +
    cloud(97, 183, 0.55) +
    N(16, (i) => {
      let y = 151 + ((i * 83) % 68);
      return T(
        i * 29 - 9,
        y,
        1,
        R(0, 0, 34, 110, 4, i % 2 ? "#6bbedc" : "#9bdae8") +
          R(0, 0, 9, 110, 2, "#64b5de") +
          N(9, (j) =>
            R(12 + (j % 3) * 7, 7 + Math.floor(j / 3) * 11, 4, 6, 1, "#cbfbff"),
          ),
      );
    }) +
    R(0, 240, 400, 160, 0, "url(#lake)") +
    N(28, (i) =>
      R((i * 87) % 400, 244 + ((i * 19) % 47), 16, 3, 2, "#b3ffff"),
    ) +
    N(19, (i) => leaf(i * 23, 235, 0.9, i % 2)) +
    tree(38, 278, 1.48) +
    tree(360, 259, 1.62, true) +
    tree(6, 270, 1.27, true) +
    tree(390, 286, 1.3) +
    P("M-4 304L410 270V540H-4Z", "url(#road)", "white", 7) +
    N(9, (i) => P(`M${i * 55 - 30} 430l29 -7 -25 18 -30 6Z`, "#aec6e9")) +
    N(16, (i) => leaf(i * 28 - 20, 508 + Math.sin(i * 0.7) * 17, 1.7, i % 2));
  save("images/title", 400, 520, background + T(-8, 0, 1.04, bus), 2.5);
  save("images/adaptive", 400, 400, T(20, -44, 0.92, bus), 2.56);
  save(
    "images/icon",
    400,
    400,
    R(0, 0, 400, 400, 0, "url(#blue)") + background + T(-30, -98, 1.17, bus),
    2.56,
  );
  save(
    "images/splash",
    400,
    400,
    R(0, 0, 400, 400, 0, "#22bcf4") + T(0, -55, 1, bus),
    2,
  );
}

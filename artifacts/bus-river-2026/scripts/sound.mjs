import { writeFileSync } from "node:fs";
const rate = 22050;
function wav(name, len, fn) {
  const n = Math.ceil(rate * len);
  const b = Buffer.alloc(n * 2 + 44);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  [1, 1, rate, 0, rate * 2, 0, 2, 16].forEach((v, i) =>
    b.writeUInt16LE(v, 20 + i * 2),
  );
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    b.writeInt16LE(Math.floor(25000 * fn(i / rate)), 44 + i * 2);
  writeFileSync(`assets/audio/${name}.wav`, b);
}
const tone = (hz, t, d) =>
  Math.sin(Math.PI * 2 * hz * t) *
  Math.min(1, t * 260) *
  Math.exp((-6 * t) / d);
for (const [key, notes] of Object.entries({
  tap: [600],
  blocked: [152, 98],
  move: [220, 277, 330],
  board: [820, 1160],
  full: [523, 784, 988],
  win: [523, 659, 784, 1046, 1318],
  lose: [370, 311, 247, 146],
  coin: [1318, 1976],
  button: [440, 660],
})) {
  const d =
    key === "board" ? 0.049 : ["lose", "win"].includes(key) ? 0.14 : 0.083;
  wav(
    key,
    d * notes.length,
    (t) =>
      tone(notes[Math.min(notes.length - 1, Math.floor(t / d))], t % d, d) *
      0.55,
  );
}
const tune = [
  0, 4, 7, 12, 9, 7, 4, 2, 5, 9, 12, 14, 12, 9, 5, 4, 2, 5, 9, 12, 11, 9, 7, 4,
  7, 9, 11, 14, 12, 11, 7, 2,
];
wav("music", 16, (t) => {
  const i = Math.floor(t * 4),
    pitch = (v) => 261.6256 * 2 ** (v / 12);
  return (
    tone(pitch(tune[i % 32] + (i > 31 ? 12 : 0)), t % 0.25, 0.45) * 0.24 +
    tone(pitch([-12, -7, -10, -5][Math.floor(i / 8) % 4]), t % 1, 1) * 0.27 +
    tone(pitch(tune[i % 32] + 7), t % 0.25, 0.32) * 0.06
  );
});

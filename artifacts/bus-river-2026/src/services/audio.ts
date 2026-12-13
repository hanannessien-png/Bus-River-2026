import { createAudioPlayer, type AudioPlayer } from "expo-audio";
const sources = {
  tap: require("../../assets/audio/tap.wav"),
  blocked: require("../../assets/audio/blocked.wav"),
  move: require("../../assets/audio/move.wav"),
  board: require("../../assets/audio/board.wav"),
  full: require("../../assets/audio/full.wav"),
  win: require("../../assets/audio/win.wav"),
  lose: require("../../assets/audio/lose.wav"),
  coin: require("../../assets/audio/coin.wav"),
  button: require("../../assets/audio/button.wav"),
  music: require("../../assets/audio/music.wav"),
};
type Key = keyof typeof sources;
const players: Partial<Record<Key, AudioPlayer>> = {};
let enabled = true,
  lastBoard = -Infinity;
function player(k: Key) {
  return (players[k] ??= createAudioPlayer(sources[k]));
}
export function playSound(k: Key) {
  if (!enabled) return;
  if (k === "board") {
    const now = performance.now();
    if (now - lastBoard < 95) return;
    lastBoard = now;
  }
  try {
    const p = player(k);
    p.volume = k === "board" ? 0.32 : 0.6;
    void p
      .seekTo(0)
      .then(() => {
        if (enabled) p.play();
      })
      .catch(() => {});
  } catch {}
}
export function audio(sound: boolean, music: boolean) {
  enabled = sound;
  try {
    if (!sound) for (const p of Object.values(players)) p.pause();
    if (music) {
      const m = player("music");
      m.loop = true;
      m.volume = 0.24;
      m.play();
    } else players.music?.pause();
  } catch {}
}

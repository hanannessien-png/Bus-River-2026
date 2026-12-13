import storage from "@react-native-async-storage/async-storage";
import { encode, decode, type Profile } from "../engine/profile";
const key = "bus-river:progress";
let writes = Promise.resolve();
let requested = 0;
export async function load() {
  try {
    await writes;
    return decode(await storage.getItem(key), true);
  } catch {
    throw new Error("storage");
  }
}
export function save(p: Profile, onError: () => void) {
  // Only the newest pending snapshot needs a write when taps arrive faster
  // than disk. An in-flight transaction always finishes first.
  const revision = ++requested;
  writes = writes
    .then(async () => {
      if (revision === requested) await storage.setItem(key, encode(p));
    })
    .catch(onError);
  return writes;
}

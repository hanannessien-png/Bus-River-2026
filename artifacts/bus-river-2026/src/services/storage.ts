import storage from "@react-native-async-storage/async-storage";
import { decode, type Profile } from "../engine/profile";
const key = "bus-river:progress";
let writes = Promise.resolve();
export async function load() {
  try {
    return decode(await storage.getItem(key));
  } catch {
    throw new Error("storage");
  }
}
export function save(p: Profile, onError: () => void) {
  const data = JSON.stringify(p);
  writes = writes.then(() => storage.setItem(key, data)).catch(onError);
  return writes;
}

// Average frame time, not a fixed frame count. Ignore a single delayed
// callback and require a sustained recovery before restoring effects.
export function frameBudget(initial = false) {
  let low = initial,
    total = 0,
    samples = 0,
    stable = 0;
  return (ms: number) => {
    if (ms <= 0 || !Number.isFinite(ms)) return low;
    total += Math.min(100, ms);
    samples++;
    if (total >= 600) {
      const mean = total / samples;
      if (mean > 29) low = true;
      stable = mean < 21 ? stable + total : 0;
      if (stable >= 4800) low = false;
      samples = total = 0;
    }
    return low;
  };
}

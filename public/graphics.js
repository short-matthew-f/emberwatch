// Evaluate whole seconds of play so isolated slow frames don't change resolution.
// Decrease quickly during a sustained slowdown and require more headroom to recover.
export function graphicsBudget(mode, nativePixels) {
  const floor = Math.min(nativePixels, 720000);
  const ceiling = Math.min(nativePixels, 3200000);
  const fixed = mode === 1 || mode === 2;
  let pixels =
    mode === 1 ? floor : mode === 2 ? Math.min(nativePixels, 5800000) : ceiling;
  let elapsed = 0,
    frames = 0,
    slow = 0,
    fast = 0;
  return {
    get pixels() {
      return pixels;
    },
    sample(ms) {
      if (fixed || ceiling === floor || ms <= 0) return false;
      // Discard interruptions such as resuming a background tab.
      if (ms >= 1000) {
        elapsed = frames = slow = fast = 0;
        return false;
      }
      elapsed += ms;
      frames++;
      if (elapsed < 1000) return false;
      const average = elapsed / frames;
      elapsed = frames = 0;
      slow = average > 35 ? slow + 1 : 0;
      fast = average < 20 ? fast + 1 : 0;
      if (slow >= 2 && pixels > floor) {
        pixels = Math.max(floor, Math.floor(pixels * 0.7));
      } else if (fast >= 5 && pixels < ceiling) {
        pixels = Math.min(ceiling, Math.ceil(pixels * 1.25));
      } else return false;
      slow = fast = 0;
      return true;
    },
  };
}

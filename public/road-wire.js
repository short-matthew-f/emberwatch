// WebSocket is ordered. A slow viewer skips deltas and receives a full
// replacement on the next writable tick. Only the server constructs patches.
export function changes(a, b) {
  if (a === b) return;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    a.id !== b.id ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return [b];
  const patch = {};
  let dirty = false;
  for (const k in b) {
    const entry = changes(a[k], b[k]);
    if (entry !== undefined) {
      patch[k] = entry;
      dirty = true;
    }
  }
  if (Array.isArray(a)) {
    if (a.length !== b.length) {
      patch.length = [b.length];
      dirty = true;
    }
  } else
    for (const k in a)
      if (!Object.hasOwn(b, k)) {
        patch[k] = null;
        dirty = true;
      }
  return dirty ? patch : undefined;
}
export function patchFrame(a, patch) {
  if (Array.isArray(patch)) return patch[0];
  for (const k in patch) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (patch[k] === null) delete a[k];
    else a[k] = patchFrame(a[k], patch[k]);
  }
  return a;
}

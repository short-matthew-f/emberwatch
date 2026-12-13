// Compact protocol v1. A snapshot contains only arrays, numbers, strings,
// booleans and nulls. Keep the same precision and null semantics as JSON.
// Each packet starts with the tick and the required base tick (0 = full).
const ARRAY = 192,
  LONG_ARRAY = 240,
  SHORT = 241,
  INT = 242,
  DOUBLE = 243,
  TEXT = 244,
  NIL = 245,
  YES = 246,
  NO = 247;
const utf8 = new TextEncoder();
const text = new TextDecoder();

// Encoding is synchronous. Reuse scratch space, but own the returned bytes
// until all WebSocket writes complete.
export function compactEncoder() {
  let buf = new Uint8Array(4096),
    view = new DataView(buf.buffer),
    at;
  function reserve(n) {
    if (at + n <= buf.length) return;
    const larger = new Uint8Array(Math.max(buf.length * 2, at + n));
    larger.set(buf);
    buf = larger;
    view = new DataView(buf.buffer);
  }
  function write(value, prev) {
    if (value === prev) return;
    reserve(9);
    if (Array.isArray(value)) {
      const start = at,
        n = value.length;
      if (n < LONG_ARRAY - ARRAY) buf[at++] = ARRAY + n;
      else {
        buf[at++] = LONG_ARRAY;
        view.setUint32(at, n);
        at += 4;
      }
      if (!Array.isArray(prev)) {
        for (let i = 0; i < n; i++) write(value[i] ?? null, undefined);
        return;
      }
      // One bit per field. Changing e.g. a two-digit HP to a one-digit HP
      // doesn't change the encoding of any subsequent rows.
      const mask = at,
        bytes = (n + 7) >> 3;
      reserve(bytes);
      at += bytes;
      buf.fill(0, mask, at);
      const body = at;
      for (let i = 0; i < n; i++) {
        const pos = at;
        write(
          value[i] ?? null,
          i < prev.length ? (prev[i] ?? null) : undefined,
        );
        if (at !== pos) buf[mask + (i >> 3)] |= 1 << (i & 7);
      }
      if (at === body && n === prev.length) at = start;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      const d = value - (typeof prev === "number" ? prev : 0);
      if (
        !Number.isSafeInteger(value) ||
        !Number.isInteger(d) ||
        (d | 0) !== d
      ) {
        buf[at++] = DOUBLE;
        view.setFloat64(at, value);
        at += 8;
      } else if (d >= -96 && d < 96) {
        buf[at++] = d + 96;
      } else if (d >= -32768 && d < 32768) {
        buf[at++] = SHORT;
        view.setInt16(at, d);
        at += 2;
      } else {
        buf[at++] = INT;
        view.setInt32(at, d);
        at += 4;
      }
    } else if (typeof value === "string") {
      const bytes = utf8.encode(value);
      reserve(bytes.length + 5);
      buf[at++] = TEXT;
      view.setUint32(at, bytes.length);
      at += 4;
      buf.set(bytes, at);
      at += bytes.length;
    } else buf[at++] = value === true ? YES : value === false ? NO : NIL;
  }
  return (tick, frame, baseTick = 0, base) => {
    at = 8;
    write(frame, base);
    if (at === 8) return null;
    view.setUint32(0, tick);
    view.setUint32(4, base ? baseTick : 0);
    return buf.slice(0, at);
  };
}

export function compactDecoder() {
  let last, seq;
  return (buffer) => {
    const view = new DataView(buffer),
      data = new Uint8Array(buffer);
    const tick = view.getUint32(0),
      base = view.getUint32(4);
    if (base && base !== seq) return null;
    let at = 8;
    function read(prev) {
      const tag = data[at++];
      if (tag < ARRAY)
        return (typeof prev === "number" ? prev : 0) + (tag - 96);
      if (tag <= LONG_ARRAY) {
        let n = tag - ARRAY;
        if (tag === LONG_ARRAY) {
          n = view.getUint32(at);
          at += 4;
        }
        if (!Array.isArray(prev)) {
          const row = new Array(n);
          for (let i = 0; i < n; i++) row[i] = read();
          return row;
        }
        const mask = at;
        at += (n + 7) >> 3;
        const row = prev.slice(0, n);
        for (let i = 0; i < n; i++)
          if (data[mask + (i >> 3)] & (1 << (i & 7))) row[i] = read(prev[i]);
        return row;
      }
      if (tag === SHORT || tag === INT) {
        const delta = tag === SHORT ? view.getInt16(at) : view.getInt32(at);
        at += tag === SHORT ? 2 : 4;
        return (typeof prev === "number" ? prev : 0) + delta;
      }
      if (tag === DOUBLE) {
        at += 8;
        return view.getFloat64(at - 8);
      }
      if (tag === TEXT) {
        const n = view.getUint32(at);
        at += 4 + n;
        return text.decode(data.subarray(at - n, at));
      }
      if (tag === NIL) return null;
      if (tag === YES || tag === NO) return tag === YES;
      throw Error("Invalid snapshot tag");
    }
    last = read(base ? last : undefined);
    seq = tick;
    return { tick, frame: last };
  };
}

// Preserve the same hundredth-unit precision as controls(). No client sends
// positions or elapsed times. Manual aim alone needs two extra coordinates.
export function inputPacket(i) {
  const aim = i.fire && !i.auto;
  const v = new DataView(new ArrayBuffer(aim ? 11 : 7));
  v.setUint32(0, i.seq);
  v.setInt8(4, Math.round(i.x * 100));
  v.setInt8(5, Math.round(i.z * 100));
  v.setUint8(6, +i.fire | (+i.auto << 1));
  if (aim) {
    v.setInt16(7, Math.round(i.ax * 100));
    v.setInt16(9, Math.round(i.az * 100));
  }
  return v.buffer;
}
export function readInput(bytes) {
  if (bytes.length !== 7 && bytes.length !== 11) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const flags = v.getUint8(6);
  if (flags > 3 || (flags === 1) !== (bytes.length === 11)) return null;
  return {
    op: "input",
    seq: v.getUint32(0),
    x: v.getInt8(4) / 100,
    z: v.getInt8(5) / 100,
    fire: !!(flags & 1),
    auto: !!(flags & 2),
    ...(flags === 1
      ? { ax: v.getInt16(7) / 100, az: v.getInt16(9) / 100 }
      : {}),
  };
}

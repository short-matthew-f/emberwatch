import { snapshot, binaryFrame } from "./public/net.js";
import { compactEncoder } from "./public/wire.js";

const encode = compactEncoder();

// Encode once per room and format. A socket which skipped a frame gets its
// own full recovery packet without breaking anyone else's delta chain.
export function publish(room, tick) {
  const frame = snapshot(room.state, room.inputs);
  const previous = room.frame,
    baseTick = room.sent;
  const key = !previous || tick - room.key >= 20;
  const delta = key ? null : encode(tick, frame, baseTick, previous);
  const changed = key || delta || room.state.fx.length;
  let full, json, bytes, legacyFull, legacyDelta, packet;
  if (!changed) tick = baseTick;
  for (const c of room.clients.values()) {
    if (c.readyState !== 1 || c.bufferedAmount > 8192) continue;
    if (!changed && c.sent === baseTick) continue;
    const reset = !delta || c.sent !== baseTick;
    if (c.compact) {
      c.send(reset ? (full ??= encode(tick, frame)) : delta);
    } else {
      json ??= JSON.stringify(frame);
      if (c.binary) {
        bytes ??= Buffer.from(json);
        if (reset) c.send((legacyFull ??= binaryFrame(tick, bytes)));
        else
          c.send(
            (legacyDelta ??= binaryFrame(
              tick,
              bytes,
              baseTick,
              room.bytes ?? Buffer.from(JSON.stringify(previous)),
            )),
          );
      } else c.send((packet ??= '{"tick":' + tick + ',"frame":' + json + "}"));
    }
    c.sent = tick;
  }
  if (key) room.key = tick;
  if (changed) {
    room.frame = frame;
    room.sent = tick;
    room.bytes = bytes;
  }
}

// Camera state is local to a browser. Coordinates below are on the ground plane.
export const closeZoom = 1.7;
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
export function cameraFrame(width, height, zoom, map) {
  const aspect = width / height;
  const x = map?.halfX ?? 19,
    z = map?.halfZ ?? 13;
  const wide = map?.jumps;
  const horizontal = x + (wide ? 4 : 3),
    vertical = wide ? (z + 7) * 0.8 : 14.7;
  const halfHeight = Math.max(vertical, horizontal / aspect) / zoom;
  // The camera is at (0,52,39), so one unit along z projects to 0.8 units.
  return {
    halfHeight,
    halfWidth: halfHeight * aspect,
    halfDepth: halfHeight / 0.8,
    limitX: Math.min(
      x - 1,
      Math.max(0, horizontal - halfHeight * aspect + 3),
      (x + 5) * (1 - 1 / zoom),
    ),
    limitZ: Math.min(
      z - 2,
      Math.max(0, vertical / 0.8 - halfHeight / 0.8 + 2),
      (z + 6) * (1 - 1 / zoom),
    ),
  };
}
export function clampCamera(frame, x, z) {
  return { x: clamp(x, frame.limitX), z: clamp(z, frame.limitZ) };
}
export function dragPosition(frame, dx, dy, width, height) {
  return clampCamera(
    frame,
    frame.x - (2 * frame.halfWidth * dx) / width,
    frame.z - (2 * frame.halfDepth * dy) / height,
  );
}

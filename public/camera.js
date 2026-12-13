// Camera state is local to a browser. Coordinates below are on the ground plane.
export const closeZoom = 1.7;
// Keep roughly the same span of road in view when following a hero on
// different-sized battlefields. Overview always fits the whole island.
export function battleZoom(map) {
  return Math.max(closeZoom, Math.round(((map.halfX + 4) / 19) * 10) / 10);
}
export const maxZoom = (map) => Math.max(2.1, battleZoom(map) + 0.6);
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
export function cameraFrame(width, height, zoom, map) {
  const aspect = width / height;
  const x = map?.halfX ?? 19,
    z = map?.halfZ ?? 13;
  const wide = map?.jumps;
  const horizontal = x + (wide ? 4 : 3),
    vertical = wide ? (z + 7) * 0.8 : Math.max(14.7, (z + 5) * 0.8);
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

// Follow the displayed online hero without moving the pointer's projection or
// the actual hero. Smoothing is time-based. Warps and respawns snap immediately.
export function followTarget(prior, hero, seconds, smooth) {
  const d = prior ? Math.hypot(prior.x - hero.x, prior.z - hero.z) : Infinity;
  if (
    !smooth ||
    d < 0.001 ||
    d >= 1.8 ||
    !!prior.dead !== !!hero.dead ||
    prior.id !== hero.id
  )
    return hero;
  const residual = Math.exp(-seconds / 0.048);
  return {
    id: hero.id,
    dead: hero.dead,
    x: hero.x + (prior.x - hero.x) * residual,
    z: hero.z + (prior.z - hero.z) * residual,
  };
}

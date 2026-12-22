// Camera state is local to a browser. Coordinates below are on the ground plane.
// Ground-plane displacement per unit of height in the camera projection.
export const tableSlope = 0.75;
export const adventureSlope = 1.12;

export function zoomAt(from, to, elapsedMs) {
  const t = Math.min(1, Math.max(0, elapsedMs / 290));
  // Interpolate apparent magnification on a logarithmic scale.
  return t === 1 ? to : from * (to / from) ** (t * t * (3 - 2 * t));
}

export const closeZoom = 1.7;
// Keep roughly the same span of road in view when following a hero on
// different-sized battlefields. Overview always fits the whole island.
export function battleZoom(map) {
  return Math.max(closeZoom, Math.round(((map.halfX + 4) / 19) * 10) / 10);
}
export const maxZoom = (map) => Math.max(2.1, battleZoom(map) + 0.6);
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
export function cameraFrame(
  width,
  height,
  zoom,
  map,
  hud = !!map,
  changingBoard = false,
) {
  const aspect = width / height;
  const x = map?.halfX ?? 19,
    z = map?.halfZ ?? 13;
  const wide = map?.jumps;
  const horizontal = x + (wide ? 4 : 3),
    vertical = wide ? (z + 7) * 0.8 : Math.max(14.7, (z + 5) * 0.8);
  // Protect the outermost gate and the bottom skill row in overview.
  // Fade this padding out as we zoom so the hero view keeps its usual reach.
  const trayWidth = Math.round(Math.min(104, Math.max(54, width * 0.067)));
  const marginX = trayWidth + width * 0.014 + 10;
  // Use spare space on the right in portrait, where equal margins would
  // make the island needlessly small.
  const right = width <= 560 ? 12 : marginX;
  // Leave space for the hero, cooldowns and bottom inset, including at 16:9.
  const dockFont =
    width <= 850 || height <= 520
      ? 10
      : width <= 1150 || height <= 560
        ? 11
        : Math.min(18, Math.max(12, width * 0.0108));
  const marginY = (changingBoard ? 4.2 : 5.6) * dockFont + height * 0.017 + 4;
  const base = Math.max(vertical, horizontal / aspect);
  const safe = Math.max(
    base,
    (x + 1.5) / aspect / Math.max(0.5, 1 - (marginX + right) / width),
    ((z + 0.75) * 0.8) / Math.max(0.5, 1 - (2 * marginY) / height),
  );
  const overview = hud ? Math.max(0, (closeZoom - zoom) / (closeZoom - 1)) : 0;
  const halfHeight = (base + (safe - base) * overview) / zoom;
  // Lower the eye as we approach the pieces. Preserve the overview exactly.
  const t = Math.max(
    0,
    Math.min(1, (zoom - 1) / ((map ? battleZoom(map) : closeZoom) - 1)),
  );
  const slope =
    tableSlope + (adventureSlope - tableSlope) * t * t * (3 - 2 * t);
  const rise = 1 / Math.hypot(1, slope);
  const halfDepth = halfHeight / rise;
  return {
    trayWidth,
    offsetX: (((right - marginX) * halfHeight) / height) * overview,
    halfHeight,
    halfWidth: halfHeight * aspect,
    zoom,
    slope,
    eyeY: 65 * rise,
    eyeZ: 65 * rise * slope,
    halfDepth,
    limitX: Math.min(
      x - 1,
      Math.max(0, horizontal - halfHeight * aspect + 3),
      (x + 5) * (1 - 1 / zoom),
    ),
    limitZ: Math.min(
      z - 2,
      Math.max(0, vertical / 0.8 - halfDepth + 2),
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
    frame.x - frame.offsetX - (2 * frame.halfWidth * dx) / width,
    frame.z - (2 * frame.halfDepth * dy) / height,
  );
}

// Follow the displayed hero with time-based smoothing. Warps and respawns snap.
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

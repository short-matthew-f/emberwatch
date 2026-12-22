import test from "node:test";
import assert from "node:assert/strict";
import { battleZoom, cameraFrame, zoomAt } from "../public/camera.js";
import { maps } from "../public/campaign.js";
import { floorHeight, pickBuildSite } from "../public/elevation.js";
import { startMarket } from "../public/market.js";
import { blocks } from "../public/market-layout.js";

test("Adventure zoom eases continuously, keeps eye distance and restores the exact overview", () => {
  for (const map of maps) {
    const far = cameraFrame(1280, 800, 1, map),
      to = battleZoom(map);
    assert.equal(far.slope, 0.75);
    assert.equal(far.eyeZ, 39);
    let previous = far;
    for (let elapsed = 10; elapsed <= 300; elapsed += 10) {
      const frame = cameraFrame(1280, 800, zoomAt(1, to, elapsed), map);
      assert.ok(Math.abs(Math.hypot(frame.eyeY, frame.eyeZ) - 65) < 1e-8);
      assert.ok(
        frame.slope >= previous.slope && frame.halfWidth <= previous.halfWidth,
      );
      previous = frame;
    }
    assert.ok(previous.eyeY < far.eyeY);
    assert.equal(previous.zoom, to);
    assert.deepEqual(cameraFrame(1280, 800, zoomAt(to, 1, 300), map), far);
  }
});
test("Terraces, bridge pads, trenches and rooftops can be picked while zooming", () => {
  const market = startMarket().board;
  for (const slope of [0.75, 0.84, 0.98, 1.06, 1.12]) {
    for (const map of maps) {
      for (const [x, z] of map.perches) {
        const picked = pickBuildSite(
          map,
          { x, z: z - slope * floorHeight(map, x, z) },
          slope,
        );
        assert.ok(Math.abs(picked.z - z) < 0.001);
      }
      if (map.bridge) {
        const { pad, z, height } = map.bridge;
        const picked = pickBuildSite(
          map,
          { x: pad, z: z - slope * height },
          slope,
        );
        assert.equal(picked.z, z);
        assert.equal(picked.y, height);
      }
      if (map.trench) {
        const { x, north, south } = map.trench,
          z = (north + south) / 2;
        assert.ok(
          Math.abs(
            pickBuildSite(
              map,
              { x, z: z - slope * floorHeight(map, x, z) },
              slope,
            ).z - z,
          ) < 0.001,
        );
      }
    }
    for (const b of blocks.filter((b) => b.roof)) {
      const pt = pickBuildSite(
        market,
        { x: b.x, z: b.z - slope * b.top },
        slope,
      );
      assert.deepEqual([pt.x, pt.z, pt.y], [b.x, b.z, b.top]);
    }
  }
});

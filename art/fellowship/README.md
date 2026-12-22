# The Carved Kingdom

[Workshop drawing](workshop.png) · [Art direction](reference.md) · [Opening wave](Emberfall.jpg) · [Gameplay film](Carved-Kingdom.mp4) · [Model kit](Emberfall.blend)

Four stones sit in each brass corner clasp. One for each seat at the table. They stay in place even when someone plays solo.

## Visual rules

- Treat the board as one carved object. Use a warm wood base, an enamel band drawn from the local buildings, thin brass rails and a four-stone clasp. Keep the jewel on a low radial setting to preserve sightlines.
- Use repeating silhouettes for related functions. Keep lanterns on the sides of a gate, tower roofs outside the road and low chevrons in the grain of the path. Use distinct stone, foliage, light and skyline colors for each stronghold.
- Keep the fighting ground quiet. Place tall forms in the recessed border or on existing obstacles. Use decorative groups marked with the ignored surface type where a relief mesh might affect the atlas ground sampler. Parent details to their moving bridge, basket, boat, ice or pavilion.
- Keep the near entrance open at the gameplay camera angle. The high canopy on the drawing worked on the north and side approaches, but covered units on the south approach. The single-row desktop heading leaves room for the northern flags. The vent slots, rack of dyed cloth and ropeway lanterns help explain the functions of those pieces.

## Making another piece

The shared source is in [marquetry.js](../../public/marquetry.js) and [strongholds.js](../../public/strongholds.js). The game instantiates these parts directly. Static geometry is grouped into cached terrain tiles. The two flag pivots are animated in the moving scenery batch. [carved.js](../../public/carved.js) applies grain and felt in board space. The later changing maps use their own light and water pass in [atlas-light.js](../../public/atlas-light.js).

To rebuild the Blender study from the repository root, use the installed Three.js dependency and Blender 5.2. Save any manual modeling studies separately first.

```sh
mkdir -p scratch/fellowship
node art/fellowship/export.mjs > scratch/fellowship/parts.json
blender -b --factory-startup --python-exit-code 1 --python art/fellowship/workshop.py
```

The exporter reads the same gate, cabin, lamp, clasp and rosette constructors as the renderer. Each mesh uses game units and its local pivot. The root changes Y up to Z up. Choose one collection at a time for clay, exploded and painted views. The painted gate has two keyed pennant hinges. Preview material colors in solid shading. Changes travel from the JS constructors into the study. Changes made inside Blender need to be transferred back by hand.

## Desktop review

The 19-second silent clip uses the actual game renderer at fixed 50 ms simulation steps. It shows mouse placement at the Keep, the Mill Pond breach and the Shipyard launch. It is a timing reference. Use real hardware to measure frame rate.

The 1280 × 800 browser review covered all 26 openings and the 35 changes. The longer Dyeworks burn and Shipyard launch were captured at 22 seconds. The four-browser check covered a local lobby, reload and wave start. Recheck with `npm run test:realm`, `npm run test:desktop` and `npm run test:performance` against a local server. The camera benchmark covers Emberfall Keep and Moonrift Bastion, including zoom, panning, cache reuse and refresh. The art directory and review files are excluded from the Fly image.

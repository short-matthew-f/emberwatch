# Emberwatch map atlas

[Watch the changes with sound](Transitions.mp4) · [Before and after](Revision.jpg) · [Maps 4–8](boards-4.jpg) · [Maps 9–13](boards-9.jpg) · [Maps 14–18](boards-14.jpg) · [Landmark studies](reference.png)

The atlas covers pages 10–39 of *Emberwatch Eighteen Maps*. It contains 15 three-dimensional boards, 44 settled layouts and 29 changes. The clip plays the deterministic board animation at four times normal speed with short holds on each layout. Impact cues are retimed for the reel. The middle image for the Dyeworks shows the fire in progress.

## Explore a board

Run `npm start` and choose **Solo → Free Play → Map atlas**. The earlier [Ferry Landing](../ferry/README.md), [Kiln Yard](../kiln/README.md) and [Mill Pond](../pond/README.md) solo tests remain separate. Use the play link on boards 4–18 for the solo versions of [Market Cross](../market/README.md), [Twin Hearths](../hearths/README.md), [The Dyeworks](../dye/README.md), [Harvest Road through The Dead Lighthouse](../road-to-light/README.md) and [The Roundhouse through The Lantern Fair](../final-six/README.md). The atlas starts paused. Choose **Play**, scrub the timeline, or select a wave range to jump to a settled board. Switch maps with the arrows. Zoom with the wheel or **+** and **−**, drag to pan and use **Fit** to return to the whole board. **Routes** or **R** toggles the markings.

### Try a defense

Choose **Build space** or press **B** to pause at the nearest settled layout. Mint shows where a whole sample base fits. Click or tap to add a test tower and tap it again to remove it. Drag to pan while zoomed. Right-click, **Escape** or a second press of **B** closes the overlay. Test pieces clear on exit, playback, scrubbing or a layout change.

- Try the [open square and flat roofs](Trading-square.jpg) at Market Cross, then [compare tower positions](Market-defenses.jpg).
- At [high tide](High-tide.jpg), look for [the two heaps that stay dry](Salt-defenses.jpg) along the southern shipping channels.
- On [Old Man Hill](Sleeping-hill.jpg), follow the grassy ridges when the giant wakes.

The preview samples the scenery at tabletop scale. It checks support under the base, spacing between pieces and the visible surface under the pointer. Open roads can take a defense too. This is a visual planning aid. The playable maps use the game's placement rules and show the reason a spot is blocked.

Letters mark entrances and numbers identify crystals. Pale tracks show the roads and orange tracks show new cuts. Dashed blue follows water, pink marks flight and green marks a tunnel. The open front on Harvest Road has no single gate. A link such as `/atlas.html?map=11&stage=2` opens the exposed seabed at Beacon Shore.

| Map | First change | Second change |
| --- | --- | --- |
| 04 Market Cross | The northeast block falls toward the gilded tower | A second shortcut opens from the southwest |
| 05 Twin Hearths | A rockfall moves the fork up the ravine | The stream backs up against a rubble crossing |
| 06 The Dyeworks | Twenty seconds of fire clear the hanging cloth after wave four | The roads stay fixed for all eight waves |
| 07 Harvest Road | A track cuts through the wheat | A continuous front replaces the lanes |
| 08 The Glasshouse | Vines close the gallery and A reaches the western crystal by tunnel | The glass roof falls and D opens in the east |
| 09 Salt Pans | A high tide covers the southern pans | The crust gives A and B direct crossings |
| 10 The Shipyard | The launched hull jams across the harbor | An ironclad breaks the western quay |
| 11 Beacon Shore | The retreating sea exposes a southern approach | The surge drowns the two outer villages |
| 12 The Dead Lighthouse | The harbor sinks and its light moves up | The courtyard sinks, leaving the lamp and wrecks |
| 13 The Roundhouse | The table changes the destination of B | A runaway engine opens the northeast shed |
| 14 Old Man Hill | A rolling shoulder uncovers the north pass | The giant sits up, closing A and B and opening D and E |
| 15 The Thaw | Four ice floes split the market | The floes collide, taking their stalls and sample towers with them |
| 16 The Long Bridge | The western span falls and A switches to boats | A logjam makes a crossing upstream |
| 17 The Buried Palace | A moving dune reveals the courts | The pool opens over a stair from D |
| 18 The Lantern Fair | Two flickers precede five seconds of darkness and a new arrangement of tents | The great wheel breaks loose and opens E |

## Art direction

The [original studies](reference.png) guide the shapes and paint. The comparison sheet pairs the same camera and playhead position on both passes. The revised boards use modeled pieces, with the colored rails and brass inlay framing the playing surface. The same camera projection and paths drive both passes.

- **Inland towns** use rooftop gardens, bell towers, baskets on rope lines and patterned cloth to show what people do here. Wheat heads move in bands across Harvest Road. A glazed arcade frames the Glasshouse until its roof breaks.
- **The coast** moves from sunlit salt terraces to a twilight fishing fleet and a dark lighthouse. The light sweeps across the terraces as they sink. The Shipyard's sails fold against the hull as it grounds.
- **The other kingdoms** use the moving scenery to tell the story. Pines travel with the giant's arms. Market lanterns drift with the ice. Brass ribs outline the palace domes as the dune moves, and the fairground goes from bright strings of lanterns to darkness.

The light palettes and surface shaders live in `public/atlas-light.js`. The shared building parts and fixtures live in `public/atlas-kit.js`. Each map keeps its own moving parts in the country, coast or wonders module. The warm and cool lights are soft instanced planes, so each lantern avoids adding another dynamic light.

### Rendering cost

At a 1280 × 850 browser viewport, the renderer reported at most 35 draw calls among the sampled frames on the revised boards. The previous pass peaked at 27. Harvest Road was the most geometry-heavy scene. Replacing twelve-sided wheat stems with narrow boxes took the sampled peak from 135,772 triangles to 96,892. The previous board without the moving wheat peaked at 38,128. Measurements use the Three.js renderer counters at 0, 3.9, 12.5 and 16 seconds on each board. Frame rates on physical phones remain unmeasured.

## Scope and checks

This is an enemy-free inspection mode. It uses staged examples for decisions such as closing four dikes, selecting the gilded towers and launching the ship. It does not run the campaign, spawn units, spend gold, simulate combat, record telemetry or grant progress. The cinematic timings are preview timings. The map book specifies the Dyeworks burn and the fairground blackout.

`public/atlas-maps.js` stores the approaches, destinations and wave ranges independently of WebGL. Each layout also exposes `paths` in battlefield units, with the destination appended. The data stays outside campaign and network map indices. The atlas renders the same routes and uses the same seeded scenery when replaying or seeking.

- `node --test test/atlas.test.js` checks wave ranges, entrances, targets, path lengths and the important topology changes.
- With a local game server running, `node scripts/atlas-browser.js` checks entry from Free Play, each layout and midpoint, space near active crystals and ground or water approaches, test tower placement and removal, rendered frames before and after rewinding, blackout timing, controls, narrow screens and audio. Set `CHROME` to the Chromium executable and `URL` to the server address when using different defaults.

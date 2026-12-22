# Tactical opportunities on the changing maps

The [two forward-defense trials](forward.md) cover Mill Pond and Old Man Hill. These tests cover the other sixteen maps. The game shows the relevant move during build and in Pause. A burst and a short message mark a successful play. No new keys or account progression are required.

## What changed

Each column shows wins out of 24 solo games per map, with six level-one heroes and four seeds. **Before** uses the same active strategy on the local build with the two forward-defense trials, before adding these sixteen rewards. **Hold** plays the new build without using the map controls. **Play** uses the map controls on the new build.

| Map | Tactical opportunity | Before | Hold | Play |
|---|---|---:|---:|---:|
| Ferry Landing | Cut the rope so the next skiffs pass through an 11-second wake that slows and exposes them. | 24 | 24 | 24 |
| Kiln Yard | Stoke the eastern kiln and move towers onto the cooled glass to set targets alight. | 24 | 24 | 24 |
| Market Cross | Intercept the collector and redeploy the stolen tower in combat for 16 seconds of double firing speed and half incoming damage. | 24 | 24 | 24 |
| Twin Hearths | Take the rope within three seconds of a fork commitment to restore your dash, skill and 25 mana. | 24 | 24 | 24 |
| The Dyeworks | Cut a rack where traffic will cross the stain. Marked enemies take 25% more damage. | 24 | 24 | 24 |
| Harvest Road | Roll one bale through three enemies to ignite a wider strip. | 24 | 24 | 24 |
| The Glasshouse | Prune early to delay the breach and catch the first pack in the root tunnel. | 24 | 23 | 24 |
| Salt Pans | Keep a group on broken crust for two seconds to corrode armor and stun ordinary troops. | 20 | 24 | 20 |
| The Shipyard | Launch through six enemies to arm three salvos against gate E. The automatic launch cannot earn them. | 20 | 20 | 20 |
| Beacon Shore | Guide villagers to safety. Each rescue can cancel one reef shell per wave. | 18 | 16 | 24 |
| The Dead Lighthouse | Sweep the beam across ordinary enemies to leave them exposed for four seconds. | 18 | 0 | 20 |
| The Roundhouse | Divert B and score kills on the siding for six gold each, up to 36 per wave. | 21 | 21 | 24 |
| The Thaw | Steer a floe carrying defenses. Its towers slow and expose enemies for 35 seconds. | 24 | 8 | 24 |
| The Long Bridge | Sink three boats in one swing to get the rope back six seconds sooner. | 20 | 20 | 20 |
| The Buried Palace | Seal a door to concentrate the stair attackers. The ceiling collapses when five gather. | 20 | 20 | 20 |
| The Lantern Fair | Light one gate in the blackout. Fireworks stun and damage the first group of four. | 24 | 24 | 24 |

## Reading the results

The cleanest gains over the old active strategy were at Beacon Shore and The Roundhouse. Much of the difference between holding and playing on The Thaw and The Dead Lighthouse was already there before this pass. Early maps remain forgiving. Ferry Landing, Kiln Yard and Market Cross all cleared without crystal damage in these runs.

On Salt Pans the Alchemist lost all four active runs with its first tower alone, yet won all four with the hold strategy. Chasing enemies to crack the crust takes the hero away from the crystals. This comparison changes both movement and ability use, so it cannot isolate the effect of the crack. Keep an eye on that trade in human playtests.

The 72 additional mixed runs repeated slots 1, 2, 1, 5 on Salt Pans, The Shipyard, The Dead Lighthouse, The Thaw, The Long Bridge and The Buried Palace. The Warden and Alchemist each won 24 of 24. The Mystic won 8 of 24. Its first-tower strategy cleared those same 24 games. A fixed mixed rotation can spend too many slots on support.

## Method

[All 1,224 games](opportunities.csv) include combat seconds, gross crystal damage before healing, the last wave reached, and play triggers. A play counts a reward event. A single launch can generate several events. Prior builds did not track these rewards.

The main comparison stacks the first tower, upgrades, fires, casts and recovers displaced towers. The active script also walks to interaction points, steers ice, aims the beam and makes map-specific tower moves. Its placement is instantaneous and it can see every enemy. The four seeds are 1867, 3734, 5601 and 7468. Deterministic outcomes often repeat. Treat the results as regression checks, not player win-rate estimates.

Run the two strategies on the current checkout with the commands below. The before column is a saved baseline.

```sh
BOARD=ferry,kiln,market,hearths,dye,harvest,glass,pans,yard,shore,light,roundhouse,thaw,bridge,palace,fair POLICIES=hold,tactics node scripts/coast-balance.mjs
HERO=1,3,5 BOARD=pans,yard,light,thaw,bridge,palace POLICIES=combined node scripts/coast-balance.mjs
```

## In-game views

[Mill Pond](../art/tabletop/pond-0.jpg) shows the future crossing and interrupt point. [Harvest Road](../art/tabletop/harvest-14.jpg) shows the new shortcut during the free move window. [The Dead Lighthouse](../art/tabletop/light-0.jpg) and [The Lantern Fair](../art/tabletop/fair-0.jpg) show the two night palettes and the build-phase tips.

## Replaying the Roundhouse check

Start a local server, set `CHROME` to a Chromium executable and run `node scripts/roundhouse-browser.js`. Set `URL` to a running game with a trailing slash to check a deployment. The test uses the regular browser clock, diverts the column at B, places four towers, dashes, checks for salvage and a stage change, zooms, pauses and resumes. It reports browser frame timing over 17.5 seconds. Results depend on the renderer and hardware.

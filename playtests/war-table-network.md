# Four-player network measurements

Tested on 22 December 2026 from one machine against emberwatch.fly.dev and a local server. The live road client matched commit 3db0885. The local server used the working tree with the desktop and lobby changes. No deployment or gameplay changes were made for this measurement.

## Findings

Four live players used an average of 21.61 kB/s down and 2.23 kB/s up each in battle. That is about 0.19 Mbit/s combined per player, or 85.8 MB for an hour of continuous fighting. Server outbound traffic for the room averaged 86.4 kB/s, equivalent to 311 MB per combat hour. These figures count decimal WebSocket application bytes and exclude headers, control frames, retransmissions, asset downloads and music. The hourly estimates extrapolate the observed waves.

The first health request returned in 3.50 seconds. That single observation cannot establish the usual cold-start time. On the warmed server the four clients received their first room state 151–201 ms after starting the WebSocket connection. Nine initial placements took a median 93 ms to appear in the builder's game state. Build traffic averaged 3.08 kB/s down and 2.27 kB/s up per player during that short placement sample.

## Combat

| Measurement | Fly wave 1 | Fly wave 4 | Local wave 1 | Local wave 4 |
|---|---:|---:|---:|---:|
| Seconds observed | 82.79 | 89.04 | 82.60 | 90.95 |
| Ping median / p95, ms | 22.6 / 30.5 | 23.1 / 30.1 | 0.4 / 4.5 | 0.4 / 2.6 |
| Movement median / p95, ms | 76.8 / 119.6 | 73.3 / 121.8 | 49.0 / 98.7 | 51.1 / 96.0 |
| Movement responses / attempts | 304 / 304 | 328 / 328 | 304 / 304 | 336 / 336 |
| State update gap p95 / worst, ms | 106.7 / 292.6 | 106.1 / 330.7 | 103.5 / 108.5 | 103.9 / 110.6 |
| Gaps over 200 ms | 11 | 4 | 0 | 0 |
| Per-player down / up, kB/s | 20.70 / 2.23 | 22.46 / 2.23 | 20.81 / 2.23 | 22.48 / 2.23 |
| Highest complete second down, kB/s | 34.52 | 39.10 | 34.66 | 43.30 |
| Peak enemies | 22 | 25 | 22 | 26 |

The server simulated at 20 Hz and sent about 10 state updates per second. A command can wait nearly 100 ms for its updated position even on localhost. The live run had 15 gaps over 200 ms among 6,871 client update intervals. Several clients can experience the same delay. No extra full snapshots or disconnections were observed. The two waves produced similar local and live bandwidth. No conclusion about geographical variation or high room counts follows from this sample.

## Browser check

Four seats played the opening of a separate Ferry Landing battle with no towers placed. Playwright alternated A and D in headless Chromium at 960 × 600. The measurement starts at the browser keydown event and ends at the first animation frame callback following a matching position update. Display scanout and hardware input lag are outside this measurement.

| Seats sharing this test machine | Presses observed | Average FPS per browser | Median | p95 |
|---|---:|---:|---:|---:|
| One browser and three socket clients | 18/18 | 27.4 | 117 ms | 316 ms |
| Four browser contexts | 72/72 | 6.9–7.0 | 273 ms | 608 ms |

Rendering four copies on one host heavily affected the timings. The four-browser result is a stress case. Test on separate gaming PCs before drawing conclusions about normal desktop frame rates. The one-browser p95 is the worst of just 18 samples.

## Method and next steps

The socket benchmark opens a private Long Night room on Ferry Landing, seed 305. Ranger, Arcanist, Summoner and Mystic place nine towers, auto-attack, and alternate short horizontal movements with stops. Each client sends 20 control samples per second. Ping times WebSocket ping/pong. Movement times the first sent movement sample to the first server update showing displacement in that direction. Counts pool four seats. Other browser checks overlapped part of this run. The local and live simulations use the same setup but random combat outcomes can differ.

Classic uses a separate compact protocol. The existing Classic benchmark on Fly reported a 23 ms median ping, a 55 ms p95 update gap, and 1.41 kB/s down and 0.035 kB/s up per player during 15.5 seconds of opening combat. The scenarios, inputs and durations differ. Those rates cannot isolate the savings from changing formats.

The first responsiveness experiment should let the browser move its own hero immediately, then reconcile with the server. Measure corrections at walls, rope landings and moving terrain. For bandwidth, test sending changed controls plus a heartbeat and compacting frequent state updates. Compare the same two waves before changing the server update rate.

Run from the project root with dependencies installed. The local command expects a running game server. The Fly commands open temporary rooms on the live app.

```sh
node scripts/bench-road.mjs ws://127.0.0.1:3000/road 2
node scripts/bench-road.mjs wss://emberwatch.fly.dev/road 2
npm run bench:fly
```

[Phase results and browser summaries](war-table-network.json)

# Emberwatch map gallery

These are wave four views from the game renderer with one hero and the HUD hidden. The gate report uses a four-player wave. Party size, map and wave change the forecast.

## Follow an entrance

Hover over a gate badge during Build to isolate its route. Click or tap the badge to inspect the queue. You can also press **N** and select a gate. Choose **Trace route** to zoom out and keep that gate highlighted. **L** cycles through active gates, hides the guides, then returns to all gates. Use **All routes** in the forecast to restore the overview at any time during Build.

- Coral arrows start at the left gate, gold at the center and cyan at the right. Shared stretches may show just one line. Isolate a gate to follow it through a junction.
- Lilac diamonds mark direct flights. Check the gate report for totals when a flight follows the same line as a road.
- The report marks possible detours in mint. How many troops turn depends on when the drawbridge or floodgate opens. Guides show scheduled approaches. Fights, knockback and summons can change what reaches your defenses.

![Four-player forecast with ground and flying enemies and a Trace route button](gate.jpg)

### One gate, two destinations

On Moonrift, the center gate feeds both the Ward and the Crystal. This wave sends its center flyers to the Ward. The right gate's approach to the Spire is still there, but its guides are hidden in this view.

![Only the center gate highlighted on Moonrift Bastion](focus.jpg)

## Emberfall Keep

The three roads meet before the Crystal. Watch the left gate's flyers cut across the bend.

![Emberfall Keep](0.jpg)

## Hollow Mines

The cyan arrows turn north through the rail trench. The center road takes a much shorter route.

![Hollow Mines](1.jpg)

## Frostspire Pass

The drawbridge can send part of the center column west around the ice shelf.

![Frostspire Pass](2.jpg)

## Sunken Citadel

The Ward stands west of the throne hall. The floodgate can delay the center column along the eastern wall.

![Sunken Citadel](3.jpg)

## Skyreach Temple

The side columns cross in opposite directions above the center approach. The two teal plus signs mark bridge building sites.

![Skyreach Temple](4.jpg)

![Close view of the bridge and underpass](bridge.jpg)

## Sunfall Vale

The center road forks above the village. The narrow crossing over the pond gives heroes a shortcut between fronts.

![Sunfall Vale](6.jpg)

## Moonrift Bastion

Compare all three gates with the isolated center route above. The right gate has the only road to the Spire.

![Moonrift Bastion](7.jpg)

## The Ashen Crown

The right gate starts inside the walls and sends its column north around the lava before it returns to the Crystal.

![The Ashen Crown](5.jpg)

---

To reproduce the map views, start the server with `npm start` and run `npm run test:roadbook` in a second terminal. Set `CHROME` to the Chromium executable and `URL` to the server address if needed. The script checks route visibility and writes the map captures to `/tmp/ew49-*.jpg`.

# The Carved Kingdom

Playable art review for Emberwatch. Run `npm start`, open the local game and start a solo Adventure at Emberfall Keep. Choose the Warden, place the Iron Barricade with key 3 across a road, place the Warhammer with key 2 just behind it and start a wave with G. Look for Chargers from wave two onward. The six heroes, 30 defenses, 11 ordinary enemy types and eight boss encounters share their new models across all eight boards. Each board has its own palette and scenery.

[Full board](review/Emberfall.png) · [Warhammer](review/Warhammer.png) · [Impact clip](review/Charge.mp4) · [Portrait viewport](review/Mobile.png) · [Studio comparison](review/painted.png)

[Portraits](review/Heroes.png) · [Hero and tower catalog](review/kits.png) · [Invaders](review/army.png) · [All boards](review/maps.png) · [Combat](review/Combat.jpg) · [Slow movement study](review/Movement.mp4)

## How a hero becomes a portrait

The first prototype used the approved ram and hammer concept. The wider roster began with provisional game models based on gameplay roles. For the six heroes, the [gesture sheet](references/hero-gestures.png) and [front and rear study](references/hero-construction.png) informed a second modeling pass. The new portraits come from the game figures. The illustrations stay in the reference folder.

| Hero | Gesture | What to recognize in a fight |
| --- | --- | --- |
| Ranger | Sights along a drawn arrow | White brush tip, red scarf and bow limbs flexing under tension |
| Warden | Plants his shield with the hammer held back | Broad blue shoulder plates and a shield leading the swing |
| Arcanist | Opens her mantle to lift a crystal | White feather fan extending either side of a violet robe |
| Mystic | Bows to a shoot cradled in one palm | Forked antlers and the flower at the staff tip |
| Summoner | Directs the ranks with an open hand | Long ears, gold crescent and skull charm |
| Alchemist | Rears back with a flask | Turquoise goggles, striped tail and a green projectile |

The first studio poses exposed gaps at the cuffs and a hidden Mystic face. The revised sleeve reaches its hand, the fox draws at the nock and the Mystic has more clearance above the collar. Compare [desktop](review/Choice-1360.png), [phone](review/Choice-390.png) and [36-pixel faces](review/Faces.png). The desktop cards use the full gesture, small icons crop closer and the short phone cards keep faces above the gradient.

The complete [model collection](models/Kingdom.blend) contains 57 assemblies, including the Brute with and without armor and both Twins. The [GLB](models/Kingdom.glb) contains static poses and pivots. The game rigs live in `public/figures.js`, `public/invaders.js`, `public/toy-shop.js`, `public/carved.js` and `public/view.js`. Each formation shares the painted geometry built by `public/woodcuts.js`. Each figure has independent joints driven by its rig and `public/motion.js`.

The 19.5-second movement study shows the six heroes, six defenses and two groups of field units at one third speed, then nine boss figures at half speed. The studio stages the warnings and compresses the casting cycles so each gesture fits in its panel. For combat timing and sound, use the impact clip.

The [posed studio](models/Portraits.blend) and [posed export](models/Portraits.glb) use those same six hero constructors. The portrait pass adds a very small edge bevel, grain and studio lighting. Full-size transparent PNG renders are in [review/portraits](review/portraits). The game loads 448-pixel WebP files. The background and cropping come from CSS. No live model export, extra network events or Blender installation is needed during play.

To regenerate from the repository root, set CHROME to the path to Chromium. The catalog and studio export run locally. The card check expects the game server on localhost port 3000 or the URL environment variable. The Blender scripts preserve existing blend files by default. Back up any edits before adding `-- --replace` to rebuild those files.

```sh
node art/carved/catalog.mjs
blender -b -t 8 -noaudio --python-exit-code 1 -P art/carved/collection.py
node art/carved/catalog.mjs --motion
node art/carved/catalog.mjs --portraits
blender -b -t 8 -noaudio --python-exit-code 1 -P art/carved/portraits.py
for i in 0 1 2 3 4 5
do
  ffmpeg -y -i art/carved/review/portraits/$i.png -vf scale=448:448:flags=lanczos -c:v libwebp -compression_level 6 -quality 91 public/carved-hero-$i.webp
done
node art/carved/cards.mjs
```

## Defense and enemy cues

The [field designs](references/invaders.png), [construction study](references/invader-construction.png) and [boss designs](references/rulers.png) guided the new figures. Compare the small overhead views on the [army sheet](review/army.png) to judge the silhouette from play distance. The Runner's ears sweep back with speed. The Invoker lifts a crystal in both hands and lowers it when interrupted. The Hexer draws a ring of six stones around its head.

Boss attacks start the downswing in the final 164 ms of the warning. The King's blade follows the wrist, and the sleeves of the King, Twins and Tyrant follow the rotated fists through contact. Reduced motion clears the release pose.

A red plate sits between the open snare jaws. The bell swings against its clapper. The ballista limbs bend as the bolt travels down the rails. A trebuchet counterweight and a meteor charge follow the existing impact warning. A cannon drives backward with a shallow shot while the acid mortar fires high. The five Summoner buildings remain at their rally points while their soldiers move and attack.

Read threats from the object that changes play. A lit fuse warns of a Saboteur, the Herald carries a waving pennant and the Brute sheds its bright blue plates. When the Winter Maw raises its muzzle the jaw opens. The Drowned Crown draws in its tentacles. The Tyrant lifts its boulder fists, while the Sovereign raises glowing basalt vents. Watch for the opposing crescent and sun around the Twins.

## Art direction

Carved edges, a few broad paint shapes and warm wood should convey the feel of a well-used board game. Teal identifies the Warden’s mallet. Maple end caps and a cream diamond show which way it swings. The Charger has a low scarlet body and two oversized ochre curls. Keep the brightest cyan for the crystal and the fastest flashes for hits. Use warm walnut around the board, honey-colored roads, a quieter green felt interior and teal interface panels with brass edges. Avoid fine detail on roads, which have to carry troop silhouettes, targeting and hit indicators at once.

The [original camera](references/before.jpg), [design sheet](references/concept.png), [orthographic guide](references/turnaround.png), [environment study](references/keep.png) and [ImageGen prompts](references/prompts.md) document the design process. The drawings guide proportions. The model uses one consistent axle and head pivot across views. The environment keeps all six existing gates and path coordinates, even where the concept painting suggests a different arrangement. Camera travel uses actual depth and instanced scenery. The painting is not a backdrop.

## Sources and scale

- [Blank](models/blank.blend), [exploded](models/exploded.blend) and [painted](models/painted.blend) are editable Blender 5.2.2 scenes. The final scene includes key poses on frames 1–23. [Blank render](review/blank.png) and [painted render](review/painted.png) use studio lighting.
- One Blender unit equals one game unit. Game coordinates (X, height, forward) map to Blender (X, −forward, height). The token radius is 1.025. The mallet pivot is (0, 1.02, −0.27). The head pivot is (0, 0.94, 0.345). Rigid parts share pivots with the engine. The four hooves reuse one mesh.
- [Workshop](workshop.py) exports five local triangle meshes with RGB paint and signed 16-bit positions in 1/4096 units. The resulting JS is about 22 KB gzipped. The project uses its own Three.js instance batches, so the runtime reads this compact module directly. No Blender runtime or external model loader is needed.
- To export from an edited painted file, run `blender -b art/carved/models/painted.blend -P art/carved/workshop.py -- --export` from the repo root. Edit the material viewport color for export and match the shader base color for studio renders. The saved painted model was reopened and its export matched the running geometry byte for byte. The generator refuses to rebuild over existing stages without `--replace`. Back up hand edits before using that option.
- For a studio render use `blender -b art/carved/models/painted.blend -P art/carved/proof.py`. The script adds the camera, floor and lights in memory only.
- Runtime files are in `public/`. The generated data is in `carved-pieces.js`. Geometry decoding, animation and grain shaders live in `carved.js`. The scene, batching and HUD use `view.js`, `instances.js`, `scenery.js` and `interface.css`. Travel and damage remain simulation-owned.

## Gameplay review

The first camera check hid the handle behind the mallet. The revised resting angle exposes the axle and shaft. The hammer turns as it loads, pauses, drops over the last 135 ms of a 450 ms warning and rebounds. Its contact and sound now follow the resolved slam event. A cancelled swing stays silent. Runtime poses are tuned independently of the Blender pose keys.

The ram paws the ground, lowers its horns and raises chips as it runs. Hoof sounds follow distance travelled. A blocked charge rocks the barricade and throws the ram back visually. A direct hit sounds different and produces a shorter recoil. A slow, root or stun that stops the rush early skips the collision. The effects use the existing network event row, animation clock and particle batches. The short pitched wooden knock is synthesized once and shared across voices. Reduced motion disables the new kicks and camera shake.

The 1280×800 clip stages an isolated wave-five Charger on the left approach. A local Playwright page positions the Charger, delays other spawns and keeps the Warden clear of melee range. The game handles movement, targeting, damage, effects and the interface. The 114 frames play at 20 Hz for 5.7 seconds. The game’s audio mixer renders the recorded cues offline in stereo at 80% effects level without music. At 2.75 seconds the ram rebounds off a full-health barricade. At 3.15 seconds the Warhammer deals 185 damage. The first frame corresponds to 50 ms on the simulation clock.

The 390×844 image is a Chromium viewport. Frame budgets and audio on physical phones and four-player hardware remain unmeasured.

With a local server running, use Chromium and FFmpeg to reproduce the captures from the repo root.

```sh
export URL=http://localhost:3000/ CHROME=/path/to/chrome
node art/carved/review.mjs
node scripts/audio-browser.js scratch/carved
ffmpeg -framerate 20 -i scratch/carved/frames/%03d.jpg -ss 0.05 -i scratch/carved/combat.wav -t 5.7 -c:a aac -b:a 192k -c:v libx264 -pix_fmt yuv420p -movflags +faststart -crf 17 art/carved/review/Charge.mp4
```

The archive includes the art sources, selected runtime files, recordings and balance study. Use it with the Emberwatch repository. The local combat benchmark averaged 53 draw calls and 27,031 triangles over 180 frames, up from 44 calls and 18,380 triangles before this pass. The check requires an average below 55 calls. This measures scene complexity. Physical device frame times and online latency require separate testing.

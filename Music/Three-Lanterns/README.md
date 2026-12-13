# Three Lanterns

Emberwatch • Emberfall Keep • Build music • Draft 1

**[Download the Suno MP3 · 1:40](https://github.com/short-matthew-f/emberwatch/raw/refs/heads/music/Music/Three-Lanterns/Three-Lanterns.mp3)** · [Build loop · 1:24](https://github.com/short-matthew-f/emberwatch/raw/refs/heads/music/Music/Three-Lanterns/Three-Lanterns-Loop.mp3)

[Full MIDI](https://github.com/short-matthew-f/emberwatch/raw/refs/heads/music/Music/Three-Lanterns/Three-Lanterns.mid) · [Loop MIDI](https://github.com/short-matthew-f/emberwatch/raw/refs/heads/music/Music/Three-Lanterns/Three-Lanterns-Loop.mid) · [Lossless master, scores and Python sources · ZIP](https://github.com/short-matthew-f/emberwatch/raw/refs/heads/music/Music/Three-Lanterns/Three-Lanterns-Sources.zip)

[Jump to the Suno prompt](#suno-cover-prompt)

The party has three roads to watch and time to plan. A guitar starts a tune at the Crystal. Three voices take it down different roads, then return together. The intended feeling is the pleasure of working on a plan with friends, with a hint of what waits outside the gates.

## How to try it

Upload **Three-Lanterns.mp3** to Suno for a cover. The 1:40 arrangement gives the melody a closing answer and room to decay.

For the game, use **Three-Lanterns-Loop.mp3**. Choose Settings → Sound & music → Soundtrack → Build → Choose music. The file stays in that browser tab. The game currently uses one Build slot across all eight maps. When all players are ready, the game switches to Battle. When the party returns to building, the local track resumes. The game can interrupt the tune at any point.

## Music reference

D major, 6/8, 80 dotted-quarter beats per minute. A MIDI sequencer displays 120 quarter notes per minute. The opening call is F♯4 A4 B4 A4 | E5 D5 A4, in eighth-note units 1 1 3 1 | 2 1 2 and a breath. The response rises from G4 through B4 to D5 and curls down to E4. A future Battle arrangement could let violas play the first two notes beneath a longer horn reply. Keep the ready horn and warnings distinct from that reply.

| Time | Detail |
| --- | --- |
| 0:00 | Nylon guitar and harp introduce the call. Clarinet enters at 0:06. |
| 0:12 | Flute takes the call. Cello answers from below. |
| 0:24 | The melody reaches higher over pizzicato and soft drum taps. |
| 0:36 | The pulse thins. Cello leads in B minor. |
| 0:48 | Clarinet and flute trade the rising phrase. A borrowed G minor chord darkens the approach. |
| 1:00 | Flute and violins bring back the tune over a horn counterline. |
| 1:12 | The texture clears for the return to the courtyard. |
| 1:24 | The game loop returns to bar one. The cover arrangement continues into an eight-bar ending. |

## Suno cover prompt

Instrumental folk fantasy for friends preparing a castle defense at dusk. Keep the original guitar hook and its breathing spaces, D major, lilting 6/8 at 80 dotted beats per minute. Pass the tune between wooden flute, mellow clarinet and warm cello. Add fingerpicked harp, a few celesta glints, plucked strings and a soft frame drum. Let the cello carry a quieter B minor passage. Bring the voices together once with singing violins and a gentle horn counterline, then settle back to guitar and a ringing D major chord. Intimate acoustic room, clear melody, plenty of space for conversation. No vocals, choir, trailer drums or battle horns.

## Sources and checks

Keep this draft outside the game's public assets. The source files are score.py, produce.py, verify.py and two Type 1 MIDI scores. Three-Lanterns.flac is the full lossless stereo master. Rendered with TimGM6mb, FluidSynth and FFmpeg. The Python dependencies are in requirements.txt. Run python produce.py and python verify.py here. Set GAME_SF2 to a local GM SoundFont if needed.

Both exports are 44.1 kHz stereo MP3 at 320 kbps. Full decoded lengths are 100 and 84 seconds. The full track measures −15.5 LUFS integrated and −4.0 dBTP. The loop measures −15.4 LUFS and −3.8 dBTP. Loop points are samples 0 to 3,704,400 exclusive, 56 bars. The room tail folds into bar one. The MIDI checks cover note pairing, overlaps, lengths and markers. Chromium crossed the boundary three times by seeking near the end, and the Build track faded out on ready. Those checks were automated. Review by ear with friends and remeasure the timing of any generated cover before looping it.

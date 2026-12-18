# Ocean Drive · The film

[Download the film with sound](https://github.com/bhavani2-c/GTA-6-Lite/raw/refs/heads/main/previews/Ocean-Drive-1080p.mp4) · [Back to the game](../README.md)

The 40-second film contains 22 shots and 1,200 frames at 1920 × 1080. [The director](../tools/director.js) moves a virtual camera through the running Three.js scene at a fixed 30 steps per second. Recording the WebGL canvas keeps the interface out of the frame.

The [Mirage marquee](../src/mirage.js), [patrol sedan](../src/cruiser.js), [yachts](../src/boats.js), [pier](../src/marina.js) and [helicopter](../src/helicopter.js) all come from the playable game. For the film, the director stages extra pedestrians and passing traffic, adds [twilight lighting and gulls](../tools/film-light.js) and adjusts [camera focus](../tools/lens.cjs).

| Time | Sequence |
| --- | --- |
| 0–5 s | Along the hotels in the turquoise convertible, then into the driver’s seat |
| 5–11.5 s | Stepping out of the car, a walk past the café, a greeting and a skater on the promenade |
| 11.5–19 s | Twilight over the Colony Hotel and a red coupe passing the Mirage Cinema and neon hotel signs |
| 19–24.5 s | A jump over the seawall, a foot pursuit and a close pass by the police cruiser |
| 24.5–29.5 s | A walk past Vela and Solara at Sunset Marina, then a run past the lifeguard tower |
| 29.5–33.5 s | A swim at sunset from two water-level angles |
| 33.5–35.5 s | The Bayside Air helicopter lifts off from the beach helipad |
| 35.5–37.5 s | The view from the pilot’s seat tilts up from the controls to the coastline |
| 37.5–38.5 s | A side view over the palms and hotels |
| 38.5–40 s | The camera pulls back as the helicopter flies into the sunset |

## Soundtrack

[**Southbound**](../tools/music/Southbound.flac) opens with a guitar pickup over the engine. The bass and drums push the night drive forward, the melody gives way to the police siren, and the opening phrase returns over the helicopter flight. The 120 BPM score combines original synth parts with instruments from the [GarageBand sound library](https://support.apple.com/en-us/102034).

The [effects track](../tools/music/Ocean-Drive-FX.flac) follows the same 1,200 frames. An offline render of the game's [Web Audio engine](../src/audio.js) and [helicopter](../src/aviation.js) supplied the car, door, footsteps, siren, water and rotor sounds. Extra layers bring out passing tires, skate wheels, spray and the individual blade pulses. The short animated preview is silent.

## Render locally

Use a GPU with WebGL 2, a recent Node.js, Playwright Chromium, and FFmpeg with libx264 and AAC. These tools were tested on macOS with Metal. From the repository root, run the following commands.

```sh
npm ci
npm run build
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/capture.cjs proof
node tools/capture.cjs film
node tools/export.mjs
```

The proof creates three stills per shot. The full capture renders at 2560 × 1440 and uses Lanczos filtering to scale the takes to 1080p in `.capture/`. Export mixes the two 48 kHz stereo FLAC tracks, then encodes the picture in two passes. It checks the frame count, resolution, duration and codecs of `previews/Ocean-Drive-1080p.mp4`.

To hear just the finished mix, run `node tools/score.mjs` and play `.capture/score.wav`. The [mixer](../tools/score.mjs) sums both tracks at their recorded levels. All the instruments and effects are already rendered.

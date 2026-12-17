# Ocean Drive · The film

[Download the film with sound](https://github.com/bhavani2-c/GTA-6-Lite/raw/refs/heads/main/previews/Ocean-Drive-1080p.mp4) · [Back to the game](../README.md)

The trailer runs for 40 seconds, with 1,200 frames at 1920 × 1080. [The director](../tools/director.js) moves a virtual camera through the running Three.js scene, stages encounters and advances the simulation at a fixed 30 steps per second. The canvas contains only the world. The interface lives in the surrounding HTML.

| Time | Sequence |
| --- | --- |
| 0–5 s | Along the hotels in the turquoise convertible, then into the driver’s seat |
| 5–11.5 s | Opening the door, walking past the café, waving, skating and taking a seat in the park |
| 11.5–19 s | The red coupe, Kirana Market, Tide Athletic, Sol Hotel, Bay House and Mirage Cinema |
| 19–24.5 s | Jumping toward the beach, a foot pursuit and the police car chase |
| 24.5–29.5 s | The marina, beach umbrellas and a cast at sunset |
| 29.5–33.5 s | A front crawl and a pause to tread water |
| 33.5–40 s | Lift-off, a flight over the palms and the Atlantic horizon |

The [score](../tools/score.mjs) is a stereo instrumental at 120 beats per minute. Synthesized engines, door latches, footsteps, waves, splashes, sirens and helicopter blades follow the shots. The short animated preview on GitHub is silent.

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

The proof creates three stills for each camera move. The full capture writes the individual takes to `.capture/`. Export runs the music generator and two encoding passes, writing `previews/Ocean-Drive-1080p.mp4`. It checks the frame count, resolution, duration and codecs. The camera tools are separate from the offline game.

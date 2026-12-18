# Ocean Drive · Player guide

[Back to the project](../README.md) · [Watch the film](../previews/Ocean-Drive-1080p.mp4)

Open [index.html](../index.html) directly in a recent desktop browser with hardware acceleration and WebGL 2. The complete scene runs offline. Click in the scene or press a control key to start the audio. Reload to return to the starting position.

The turquoise convertible starts outside the Colony. Press **C** to look over the dash or **E** while parked to talk to Milo on the sidewalk. Press **F** to open the door, step out and close it. To get back in, walk up to the convertible or the red coupe near the Carlyle and press **F**.

On foot the camera starts behind the driver. Walk with **WASD** or the arrow keys, hold **Shift** to run, and press **Space** to jump. The camera follows through turns. Drag to orbit him, click inside the scene for mouse look or scroll to zoom. Tap **C** to switch between third and first person. The two camera preferences for driving and walking are independent.

Press **N** for the map. Click a pin or **scroll down the destination list** for shops, homes and activities. Keys **1–8** choose the first eight places. **9** selects your parked car on foot or the helipad when driving. Follow the arrow and distance. To clear a route, reopen the map and choose **Clear route**.

## Pursuits and swimming

**Beach Police** respond if a punch connects with someone or you hit a pedestrian or patrol car while driving. A missed punch or scolding alone won't start a pursuit. Hold **B** to look back. The stars show the alert level, and a second cruiser can respond to additional incidents. Officers will follow on foot across the park, down ramps and onto the beach. If they lose sight of you, the search bar counts down. A police stop briefly holds you in place and ends with a warning. You can also clear the alert at the police desk on Washington Avenue.

**Swimming** starts automatically as the water deepens off Lummus Beach. Walk past the fishing prompt and keep going into the waves. Steer with **WASD**, hold **Shift** to swim faster or let go to float and tread water. Press **C** for the waterline view. Swim toward the hotels to return to shore. The character stands and wades as the water gets shallower.

## Places to visit

- **Lummus Beach.** Cross the park toward the ocean and follow the boardwalk through the seawall. You can walk up the lifeguard stairs, climb the low platform beside it, sit on park benches, walk among the beach umbrellas and swim out to the buoy line.
- **Fishing beach and Bayside piers.** Walk right to the surf or the end of either pier. Press **X** to cast. When the float dips and *Reel in!* appears, press **X** again within two seconds. A catch earns $6. Press **Esc** to cancel.
- **Beach Helipad.** Walk up to the helicopter and press **F** to board. It lifts off automatically. Fly with **W/S**, turn with **A/D**, climb with **Space** and descend with **Q**. Press **C** to switch between the chase camera and the pilot’s seat. Drag to orbit the aircraft or look around the cockpit. Press **Esc** to recenter. Press **F** again to return to the pad, land and get out.
- **Collins Avenue.** Walk through the open entrances. Look for the **X** prompt near the Kirana Market checkout, Tide Athletic training area or Sol Hotel desk. Mango juice ($3), a set of three squats and hotel rest ($8) give 60, 75 and 90 seconds of faster running respectively. You can also explore the stalls of Collins Market.
- **Washington Avenue.** Visit the Beach Police front desk to clear a patrol alert. Change shirts or rest at Palm House. At Mirage Cinema, follow either red carpet past the box office into the screening room. An animated sunset plays on the big screen.
- **Bayside Drive.** At Reef Supply, $2 buys bait for three faster bites. Bay House has a wardrobe and bed. Walk to Sunset Marina or Bayside Pier. Press **X** beside a free bench to sit or walk to the end of the pier and cast a line. The boats sway at their moorings and the distant skyline is scenery.

You begin with $32. Purchases, catches, clothing, vehicle damage and alerts last for the current session only. The seven new venues have furnished interiors. Other buildings such as the Colony are landmarks with exterior detail.

Open [the comparison page](../previews/compare.html) locally and drag the divider to compare earlier cars and buildings with the current ones.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Drive, walk or swim |
| S or down arrow | Brake, then reverse |
| Space | Jump, climb a low platform, use the handbrake in a car or climb in flight |
| C | Toggle first and third person on foot, or chase and cockpit while driving or flying |
| F | Enter or exit a stopped car, board the helicopter or return to its pad |
| Q | Descend in flight |
| X | Use the nearby seat, counter, gym, bed, wardrobe or fishing spot. Press again to stand or reel in |
| V / L | Wave or laugh |
| G / J | Scold or punch a nearby character |
| N | Open or close the map and route list |
| Drag | Look around or orbit the character, car or helicopter |
| Scroll | Zoom the third-person walking camera |
| Click on foot | Lock mouse look where supported |
| Shift | Hold to run or swim faster |
| B | Hold to look behind you |
| E | Talk within 3 metres on foot or at low speed by the curb |
| Arrows and E, number keys or click | Choose a reply |
| Escape | Cancel an activity, end a conversation, release the pointer or reset the driving view |
| R | Cycle synthwave, funk, coastal instrumental and off |
| M | Toggle audio |
| H | Pause and show controls |
| U | Hide or show the interface |

## About the scene

This fictional interpretation of South Beach has four avenues, six cross streets and 18 blocks. North and south connect in a 624-metre loop. The two shorelines form the east and west limits. The sunset faces the ocean to match the reference composition. Surface swimming extends about 94 metres offshore to the Atlantic buoy line. The helicopter returns to its pad for landing. Its panel shows speed in knots, altitude above the pad in metres, heading, pitch and bank. The engine gauges are illustrative.

Both player vehicles use bicycle steering, weight transfer, side slip and a handbrake. Each tire follows curb height independently. Sidewalks are accessible, while buildings, the seawall and solid fixtures limit travel. At a stop the driver opens the available door, steps down and reaches back to pull it shut. The cockpit shows only hands and forearms. The traffic fleet includes three moving patrol cars and one parked cruiser. The two player cars and the helicopter are controllable.

Impacts can cause a rebound, debris and a camera kick. Damage reduces top speed. Pedestrians step back after lighter hits and fall, brace and get up after harder impacts. These motions use the character rig. Responding patrol cars steer around traffic and brake for turns. Officers can leave a cruiser to approach a stopped car.

The swimmer follows the same wave surface as the water shader. Depth, speed and drag control the transition from wading into a front crawl. Arm recovery, breathing, shoulder roll and kicks are animated on the skeleton. Wet clothes gradually dry back on land.

The lighting combines a half-float environment probe captured from the boulevard, screen-space bounce and occlusion, shadow maps, and a film pass. Software WebGL uses a reduced lighting path.

Over 100 residents share four clothed base models with different outfits, heights, routes and roles. Some rest on towels, sit by the shore or staff the new shops. Facial movement uses speech level, procedural blinks and head motion. The player’s [hair](../src/wisps.js) follows the shape of the head, flattens in the water and dries on land. [See the swimmer up close](images/swimmer.jpg).

Walking uses distance-based steps, heel lift, toe roll and ankle placement on uneven surfaces. Acceleration, turning and landings affect the shoulders, pelvis, knees and gaze. A damped camera follows turns and retracts around obstacles. The hands use inverse kinematics for the steering wheel, moving doors and helicopter controls. Limbs and clothing may still clip near doors and furniture.

## Development

The standalone file already contains the models, textures, voices and code. For changes, edit the modules under `src` and run these commands from this directory.

```sh
npm ci
npm test
npm run build
npm start
```

The optional local server listens at [127.0.0.1 on port 4177](http://127.0.0.1:4177/). Rebuild and reload after edits. The tests verify shared near and far skeletons, connected limbs, planted steps, the transition from walking to running, curb height, seated foot height, jumps, climbing, interaction poses, door reaches and hand contact across the steering range. They also check swimming and recovery poses, buoyancy, shore transitions, patrol traffic avoidance and routing across the map seam.

For optional browser checks, make Playwright and Chromium available and run `node check.cjs play` or `node check.cjs movement`. Both use the built file. Modes `follow`, `journey`, `collision`, `town`, `beach`, `review`, `swimming`, `chase`, `patrol`, `harbor`, `escape`, `recovery`, `seaclip` and `newclip` use an in-memory test version with the same modules and additional controls for setting up specific shots. These helpers are excluded from the distributed page. The checks use Metal on macOS and write captures to the system temporary directory by default.

## Asset pipeline

- Three.js 0.187.0 is bundled under the MIT license included in the HTML.
- The buildings, vehicles, roadway, vegetation, sky, ocean, accessories and floral print are generated in code. Two reference images guided composition and color. [Rockstar’s GTA VI screenshots](https://www.rockstargames.com/VI/media/screenshots) served as a visual reference for beach activity, light and street details. No game assets were imported from those screenshots.
- The clothed meshes and textures use MakeHuman's CC0 system assets via MPFB in Blender. The packed assets are included in `assets`. For regeneration, install MPFB and its system pack, set `MPFB_DATA` to the data directory and make `cwebp` available. Run `blender -b --python tools/characters.py -- 0` for each index from 0 through 3, then `blender -b --python tools/occlusion.py` to bake contact shading.
- Web Audio synthesizes music, engine, tire, footstep and environmental layers. The 35 spoken lines are local synthetic voices. To change them on macOS, edit `src/dialogue.js` and regenerate `src/voices.json` with `node voices.mjs` using the listed system voices and FFmpeg.

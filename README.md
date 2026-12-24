# Sailpost Isles: Ride Shifting Winds to 18 Landmarks Across 6 Regions

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/Gyokuen01/sailpost-isles-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/Gyokuen01/sailpost-isles-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world courier game in the browser. You are the post courier of the
Sailpost Isles: twelve parcels wait across the Golden Steppe, Verdant Vale,
Mistmarsh, Pinefrost Heights, Ember Dunes and Coral Coast. Walk anywhere —
or ride a **sailcart**, a land yacht whose great sail flies when it runs
downwind and crawls into the wind. The wind slowly veers around the compass,
so the fastest route is often the road that bends with the breeze, not the
straight line.

## What is in the world

- **6 regions** with their own terrain, trees and driving feel: marsh and
  dunes slow you down, roads speed you up.
- **18 named landmarks** — a lighthouse with a sweeping beam, a three-sailed
  windmill that refills your gust charge, an observatory, an oasis, ruins,
  a harbor, a bridge, markets, villages and more.
- **12 chained deliveries**: pick a parcel up, carry it across the isles,
  earn coins, and the next letter is already waiting.
- **4 sailcarts** parked at settlements; any of them can be driven, with
  steering, braking, handbrake drifts and a gust burst.
- A road-graph **route line** on the world, minimap and full map, plus a
  wind compass that tells you when you are running downwind.
- Townsfolk, gulls, drifting cloud shadows, wind streaks, 36 wind motes,
  12 hidden stamps, a day–night cycle with lanterns, and fully procedural
  WebAudio sound. No libraries, no network, canvas 2D only.

## Controls

- **WASD / arrow keys** — walk, or sail and steer
- **E** — ride / hop off a sailcart
- **Shift** — sprint on foot, drift in the cart
- **Space** — gust burst while sailing
- **M** — full map · **P** — pause · **N** — mute · **R** — restart

## Run it

Serve the `game/` folder with any static HTTP server and open `index.html`
in desktop Chrome. The hand-in program is `main.ts` (Node 22, standard
library only): it copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(default `/output`) and writes `dossier.json` with the kit's `buildDossier`.

## Source layout

- `game/src/world-data.js` — regions, landmarks, roads, delivery chain
- `game/src/world-generation.js` — seeded procedural terrain and collision
- `game/src/player-on-foot.js` — the courier character
- `game/src/vehicle-driving.js` — sailcart physics and the shifting wind
- `game/src/quest-tasks.js` — the 12-delivery chain
- `game/src/route-and-map.js` — road routing, minimap, full map
- `game/src/landmark-rendering.js` — landmark buildings and ambient life
- `game/src/procedural-audio.js` — synthesized sound
- `game/src/hud-and-screens.js` — task panel, compass, screens
- `game/src/main-game.js` — input, camera, frame loop

Entered in the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).
MIT licensed.

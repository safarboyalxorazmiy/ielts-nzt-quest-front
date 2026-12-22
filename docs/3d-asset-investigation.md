# 3D asset investigation

## What was asked

Study the reference site (https://korzinka.visage.my/) and the two supplied photographs, then reuse assets only where licensing or explicit authorisation permits, never hotlink, and otherwise build original or properly licensed assets.

## What was found

* **The reference site could not be inspected.** From the build environment `korzinka.visage.my` (and `nzt48.uk`) are refused by the network proxy. A text fetch of the site returned only its title ("Korzinka 3D"), with no readable page content, controls, scripts or asset list. Its controls and look were therefore **not studied**, and **no file, texture, model or code was taken from it**. If NZT48 has the right to use those assets, send the files or a screen recording and they can be added; until then nothing from that site is in this project.
* **The two reference photographs were not attached** to the request. The room was built from the written description only: white partitions with large red numbers, black monitors and keyboards, wooden desks, black chairs, headphones, white tiles, glass partitions, curtains, ceiling light panels and a central aisle.

## What the room is made of

| Part | Source | Licence |
|---|---|---|
| Desks, partitions, monitors, keyboards, mice, headphones, chairs | **Original models**, written in code and built in Blender: `scripts/build_furniture.py` | Original work for NZT48 |
| 9 people (`characters/avatar-0…7.glb` for everyone else, `avatar-8.glb` only for the player) and the seated motion capture (`animations/sit-f.glb`, `sit-m.glb`) | **Microsoft Rocketbox Avatar Library**, https://github.com/microsoft/Microsoft-Rocketbox (`Female_Adult_01/02/08/12`, `Male_Adult_01/08/12/16`, and `*_sit_table_breathe_01`, `*_idle_neutral_01`, `*_idle_look_around`). Converted by `scripts/build_avatars.py`: textures resized to WebP, face bones removed from the animation, one skeleton per sex | MIT, Copyright (c) 2020 Microsoft. Text in `LICENSES/Microsoft-Rocketbox.txt` |
| The garden's cat (`characters/cat.glb`) | "Cat" by J-Toastie, https://poly.pizza/m/DJ9rpAhrh3, smoothed, recoloured and animated in code | CC BY 3.0 (credited in the controls guide), see `LICENSES/Cat-CC-BY.txt` |
| Garden brick, boards, snow and fir trees (`environment/{brick,planks,snow}-*.webp`, `environment/firs.webp`) | **Poly Haven**, https://polyhaven.com (factory_brick, weathered_brown_planks, snow_02, fir_sapling_medium), the firs rendered from eight sides by `scripts/build_firs.py` | CC0 1.0, see `LICENSES/PolyHaven-CC0.txt` |
| Hall armchairs, potted plants, wall clocks, covered cars and street lamps outside (`props/*.glb`) | **Poly Haven**, https://polyhaven.com (modern_arm_chair_01, potted_plant_02, wall_clock, covered_car, street_lamp_01), glTF 1k, textures to WebP with @gltf-transform/cli | CC0 1.0, see `LICENSES/PolyHaven-CC0.txt` |
| The street over the fence, after Tashkent City: road, crossing, shops, kiosk, towers, sky | **Original**, built in code (`src/three/City.tsx`, `Shops.tsx`, `Towers.tsx`, `Winter.tsx`); the shop signs are drawn in code (`shopSigns.ts`). Starbucks, McDonald's and KFC are their owners' trademarks and are used here without permission | Original work for NZT48, except the brand names |
| Bare street trees, snow banks, air conditioners, number plates, knitted wool, slush and wet reflections, breath | **Original**, built in code (`src/three/StreetTrees.tsx`, `City.tsx`, `Traffic.tsx`, `Citizens.tsx`, `roadLook.ts`, `Vapour.tsx`) | Original work for NZT48 |
| Road and paving (`environment/{asphalt,paving}-*.webp`) | **Poly Haven** (clean_asphalt, concrete_pavement) | CC0 1.0 |
| Cars driving by and in the car parks (`props/car-*.glb`) and the city bus (`props/bus.glb`) | Mercedes-Benz S-Class W222 by Ryan.Qin; BMW 7 Series F01 by Savelliy 07; Tesla Model 3 by wintrez; Kia Optima K5 by Savelliy 07; Range Rover Evoque by minghauLoh; Volkswagen Golf R32 by Nick Broad; Lexus SC 300 by Lexyc16; Porsche 911 Turbo by Lexyc16; Rolls-Royce Ghost by kurojishi; Ford Mustang 1967 by Nick Broad; Nissan Skyline R34 GT-R by Lexyc16; "Generic Town Bus" by own.guest. All from Sketchfab by way of the Objaverse dataset (links in the licence file), made web-sized by `scripts/build_traffic.mjs` and `scripts/build_bus.mjs`. The makers' names, badges and designs are their trademarks, used here without permission | CC BY 4.0 (credited in the controls guide), see `LICENSES/Traffic-CC-BY.txt` |
| Supercars parked by the gate (`props/supercar-lamborghini.glb`, `supercar-ferrari.glb`) | "Lamborghini Aventador with Interior" by BlackCube, https://sketchfab.com/3d-models/lamborghini-aventador-with-interior-36eb1fa54a0d4be695d4cd90c30f4ff1 (file from the Objaverse dataset), and "Ferrari 458 Italia" by vicent091036, https://sketchfab.com/3d-models/57bf6cc56931426e87494f554df1dab6 (file from the three.js examples); made web-sized by `scripts/build_supercars.mjs`. The names, badges and designs are Lamborghini's and Ferrari's trademarks, used here without permission | CC BY 4.0 (credited in the controls guide), see `LICENSES/Supercars-CC-BY.txt` |
| People outside (`characters/walker-0…7.glb`) | **Microsoft Rocketbox** (`Female_Adult_04/07/15/06`, `Male_Adult_03/07/17/05`), hats and scarves added in code | MIT, see `LICENSES/Microsoft-Rocketbox.txt` |
| Floor tiles, wall number plates, monitor screens, sign | Painted on canvas at runtime (`src/three/textures.ts`) | Original |
| Reflections | three.js built-in `RoomEnvironment` | MIT (three.js) |

The Rocketbox people are stock avatars; they are not modelled on anyone in the reference photographs, and nobody's name appears next to a seat.

`public/assets/exam-center/manifest.json` lists every shipped file (path, size, SHA-256, source, licence). `npm run assets:manifest` regenerates it, and CI fails if it is stale. Total about 7.2 MB, most of it the eight avatars (about 0.55–0.75 MB each) and two animation files.

**The street people's clothes, and what loads when.** The people are Rocketbox figures; their winter coats, gloves and skirts are cut in code from each figure's own surface (`src/three/coats.ts`), and their hats, scarves, bags, phones and cups are drawn in code. The cigarette packets (`src/three/packs.ts`) are drawn by hand after real American brands and carry a health warning; the names and designs belong to their owners, like those of the snacks and the shops. The bus stop, benches and pigeons, and the inside of the bus, are drawn in code too. `scripts/optimize.mjs` packs the models (run it once, on the models as built). Only the exam room is loaded before the visitor goes in; the rest follows in stages (`src/three/stages.ts`). Every file's address carries a checksum (`src/three/assetVersions.json`, written by `scripts/manifest.mjs`), so browsers keep it for good: run `npm run assets:manifest` after changing any asset.

**The city.** Five avenues and four streets, 260 m and more apart (`layout.ts`, `roadPlan.ts`), with six exam centers. The five others (`Branches.tsx`) are buildings of their own (tower, academy, campus, madrasa, library), each with its own lobby, door and side of the street. Behind the lobby all six share one set of rooms, and so the same 15 seats: `Site.tsx` moves those rooms to whichever center the visitor is at. Inside another center `pose` is in the rooms' own metres; use `abroad` for the visitor in city metres and `indoor` for them in the rooms' (`pose.ts`).

**Businesses, map, water.** `places.ts` lists the businesses and everything on the map; `Businesses.tsx` draws one design for each kind; `services.ts` says what each offers. Prices are only labels: there is no wallet. `journey.ts` holds the map's choice, the way there and the taxi. `Harbour.tsx` draws the sea, lake, beach, boats (`helm.ts`) and both bridges; `rise()` in `layout.ts` is the one place that says how high a bridge is. The land has no edge: beyond the city `Beyond.tsx` repeats 2,040 m stretches of country (`wild.ts`) round the visitor. All of it is made in code (`kit.tsx`), so there are no more files to load.

**No stutter at doors.** three.js makes every material anew when the number of lights changes, and draws the scene twice while anything uses `transmission`. So rooms use `<Lamp>` (`Lamps.tsx`), which borrows from a fixed few real lights, never `<pointLight>`; nothing uses `transmission`; and `Warm.tsx` compiles what is still hidden in the background.

## What is not there, and why

* **Animation beyond sitting.** The avatars sit, breathe, look about, type (finger movement in bursts) and turn the head a little, and wear the headphones. The Rocketbox set also has facial animation; it was left out to keep the files small, so eyes do not blink.
* **Folders from the brief.** `environment/`, `textures/`, `audio/` hold nothing: the environment and textures are drawn in code, and the room has no sound.
* **Compression.** Textures are WebP inside the GLBs. Draco/meshopt geometry compression was not applied: the models are small (7k triangles per person) and decoders add weight and a failure mode.
* **Licence caveats.** Check the Rocketbox repository's current terms before shipping; this project relies on the MIT licence in its `LICENSE.md` as of the commit used (`0943055`, 2022-10-02).

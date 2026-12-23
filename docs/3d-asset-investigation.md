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

## Models for the city (December 2026)

Downloaded from Sketchfab (through the Objaverse mirror) and Poly Haven, converted by `scripts/build_props.mjs` with the settings in `scripts/props.json`, drawn by `src/three/props.tsx` and `Blocks.tsx`.

| File | Model | Author | Licence |
|---|---|---|---|
| `models/atm.glb` | [ATM Machine](https://sketchfab.com/3d-models/22ca75eb5e0d4ee0a02c5b5100a55006) | oscarherry3d | CC BY 4.0 |
| `models/bench.glb` | [Incline Bench](https://sketchfab.com/3d-models/bdc274649c234c188d2d4f4c732acb1c) | sousinho | CC BY 4.0 |
| `models/bookcase.glb` | [Antique wooden bookcase - Game model](https://sketchfab.com/3d-models/75aa9519195647d99cf1e2d4863dbe87) | LorenzoDrago | CC BY 4.0 |
| `models/bookwall.glb` | [Bookshelf](https://sketchfab.com/3d-models/8df6adc634bd4004894a5e70565dc52a) | idmental.id | CC BY 4.0 |
| `models/booths.glb` | [Low poly bar table and booths set](https://sketchfab.com/3d-models/c2509f5213f84197ae00ab058877e5fc) | anDDDres | CC BY 4.0 |
| `models/cakes.glb` | [Canarian Cafe - cake display](https://sketchfab.com/3d-models/867570f94d654385bb9750248849892b) | lanzaboy | CC BY 4.0 |
| `models/checkout.glb` | [Cash Register](https://sketchfab.com/3d-models/1efcbed7fd124a89a9265c693d91b655) | bretzel44 | CC BY 4.0 |
| `models/coffee_table_round_01.glb` | [coffee_table_round_01](https://polyhaven.com/a/coffee_table_round_01) | Poly Haven | CC0 1.0 |
| `models/deckchair.glb` | [Deck Chair & Parasol FBX Low Poly FREE](https://sketchfab.com/3d-models/b396d4de963e49f68692d53d236bfe57) | LadyLionStudios | CC BY 4.0 |
| `models/desk.glb` | [Reception Desk 01](https://sketchfab.com/3d-models/c1e6580ddcb74d26927470ac59d40787) | koksky | CC BY 4.0 |
| `models/dining_chair_02.glb` | [dining_chair_02](https://polyhaven.com/a/dining_chair_02) | Poly Haven | CC0 1.0 |
| `models/dumbbells.glb` | [Weight Room Set 2](https://sketchfab.com/3d-models/fa481412927e43dfbeab9f6da464c15b) | tylerhalterman | CC BY 4.0 |
| `models/espresso.glb` | [Commercial Coffee Machine](https://sketchfab.com/3d-models/bab05bc7805d4b0dbc2cdcbb48441956) | mreslan | CC BY 4.0 |
| `models/fridge.glb` | [Canarian Cafe - refrigerated display](https://sketchfab.com/3d-models/25f3fef4f0aa4e1a9fc64e360eba418a) | lanzaboy | CC BY 4.0 |
| `models/hotel.glb` | [Hotel ★★★★ Krasnodar, Russia](https://sketchfab.com/3d-models/83a9faf8f71045aaa5f928f694f37cfb) | furious93rus | CC BY 4.0 |
| `models/lifebuoy.glb` | [lifebuoy](https://polyhaven.com/a/lifebuoy) | Poly Haven | CC0 1.0 |
| `models/magazines.glb` | [Books Magazines](https://sketchfab.com/3d-models/081bbc6af697476da7f057ad89697f62) | 3dwalkabout | CC BY 4.0 |
| `models/mcd.glb` | [McDonalds (Krasnodar, Russia)](https://sketchfab.com/3d-models/085d758e4a804c53ba60d3b3050e1a85) | furious93rus | CC BY 4.0 |
| `models/mcset.glb` | [Fsatfood Store Mcdonlad's KFC](https://sketchfab.com/3d-models/f1f33602ab2347aa9be2717fa2275d42) | nick2046 | CC BY 4.0 |
| `models/medicines.glb` | [Pharmacy medicines](https://sketchfab.com/3d-models/1c9c9d66258a4ee9a0ec0cb2f4a164fa) | AntonStepanov | CC BY 4.0 |
| `models/mid_century_lounge_chair.glb` | [mid_century_lounge_chair](https://polyhaven.com/a/mid_century_lounge_chair) | Poly Haven | CC0 1.0 |
| `models/modern_ceiling_lamp_01.glb` | [modern_ceiling_lamp_01](https://polyhaven.com/a/modern_ceiling_lamp_01) | Poly Haven | CC0 1.0 |
| `models/motorboat.glb` | [Small Motorboat](https://sketchfab.com/3d-models/b488d632a4804cd783e9ef009976bcd4) | tijmenmatthys | CC BY 4.0 |
| `models/nine.glb` | [9 storey residential building (updated)](https://sketchfab.com/3d-models/4407c6bd0d944a9c8ad0b9c08e65a1da) | alwayshasbean | CC BY 4.0 |
| `models/officea.glb` | [Low rise wall to wall office building](https://sketchfab.com/3d-models/1f341f8261af4fb6a0dc910c2aae37a6) | aitortilla01 | CC BY 4.0 |
| `models/officeb.glb` | [Mid rise wall to wall office building](https://sketchfab.com/3d-models/4d2c3f3450ef4e849056b88b49873ce2) | aitortilla01 | CC BY 4.0 |
| `models/potted_plant_01.glb` | [potted_plant_01](https://polyhaven.com/a/potted_plant_01) | Poly Haven | CC0 1.0 |
| `models/potted_plant_04.glb` | [potted_plant_04](https://polyhaven.com/a/potted_plant_04) | Poly Haven | CC0 1.0 |
| `models/pumps.glb` | [Gas station](https://sketchfab.com/3d-models/57a9862778bd4a5c95f4d2cd2819763d) | suvorovtim | CC BY 4.0 |
| `models/sailboat.glb` | [Sailboat](https://sketchfab.com/3d-models/76d0b1e24be14d2f9a524bfce3001aeb) | sergeif | CC BY 4.0 |
| `models/showcase.glb` | [Display Case for Groceries](https://sketchfab.com/3d-models/2b777f898a3d4ee9bf124390f0440b31) | k.che4in | CC BY 4.0 |
| `models/sofa_02.glb` | [sofa_02](https://polyhaven.com/a/sofa_02) | Poly Haven | CC0 1.0 |
| `models/sofa_03.glb` | [sofa_03](https://polyhaven.com/a/sofa_03) | Poly Haven | CC0 1.0 |
| `models/soviet.glb` | [LOW POLY - SOVIET  APARTMENT BUILDING 8K](https://sketchfab.com/3d-models/05229ac1d1f94e6c8cacaad91110c602) | Colin.Greenall | CC BY 4.0 |
| `models/speedboat.glb` | [Small Yacht](https://sketchfab.com/3d-models/09a9fc4a0061464fba1bc3ba76848869) | miguelangelo2k | CC BY 4.0 |
| `models/tables.glb` | [Table Chair Restaurant Pack Low poly models](https://sketchfab.com/3d-models/8b0a984f0d9f47b48aff07c232960653) | chris_models | CC BY 4.0 |
| `models/till.glb` | [Canarian Cafe -cash register](https://sketchfab.com/3d-models/a785cf24aa624c30a69b59c60c473d8d) | lanzaboy | CC BY 4.0 |
| `models/trainer.glb` | [Gym Trainer](https://sketchfab.com/3d-models/9cb04641558e40dbbee9f61ac55fdcb5) | Gerhald | CC BY 4.0 |
| `models/tray.glb` | [Auzrea Mcdonald's](https://sketchfab.com/3d-models/12477139f10c4f6fb6232295670b5c80) | MML0385 | CC BY 4.0 |
| `models/treadmill.glb` | [Treadmill Machine](https://sketchfab.com/3d-models/faed3a2a275b4fd68089e1d8bdfb7f89) | sousinho | CC BY 4.0 |
| `models/trolley.glb` | [Shopping Cart](https://sketchfab.com/3d-models/b96f896453b240ae804d0399f1faf027) | adrianxy | CC BY 4.0 |
| `models/wallshelf.glb` | [Store Wall Shelving](https://sketchfab.com/3d-models/4aeb9d62cde942a9804172af11321d2c) | jimbogies | CC BY 4.0 |
| `models/wooden_display_shelves_01.glb` | [wooden_display_shelves_01](https://polyhaven.com/a/wooden_display_shelves_01) | Poly Haven | CC0 1.0 |
| `models/yacht.glb` | [Yacht](https://sketchfab.com/3d-models/0dd451f295d049cea20c17d3ffa87ee3) | sergeif | CC BY 4.0 |

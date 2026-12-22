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
| The winter town seen through the big window (`environment/winter-town.jpg`) | **Poly Haven** HDRI "Blaubeuren Church Square", tone-mapped JPG resized to 4096 × 2048, on an inside-out sphere | CC0 1.0 |
| Floor tiles, wall number plates, monitor screens, sign | Painted on canvas at runtime (`src/three/textures.ts`) | Original |
| Reflections | three.js built-in `RoomEnvironment` | MIT (three.js) |

The Rocketbox people are stock avatars; they are not modelled on anyone in the reference photographs, and nobody's name appears next to a seat.

`public/assets/exam-center/manifest.json` lists every shipped file (path, size, SHA-256, source, licence). `npm run assets:manifest` regenerates it, and CI fails if it is stale. Total about 7.2 MB, most of it the eight avatars (about 0.55–0.75 MB each) and two animation files.

## What is not there, and why

* **Animation beyond sitting.** The avatars sit, breathe, look about, type (finger movement in bursts) and turn the head a little, and wear the headphones. The Rocketbox set also has facial animation; it was left out to keep the files small, so eyes do not blink.
* **Folders from the brief.** `environment/`, `textures/`, `audio/` hold nothing: the environment and textures are drawn in code, and the room has no sound.
* **Compression.** Textures are WebP inside the GLBs. Draco/meshopt geometry compression was not applied: the models are small (7k triangles per person) and decoders add weight and a failure mode.
* **Licence caveats.** Check the Rocketbox repository's current terms before shipping; this project relies on the MIT licence in its `LICENSE.md` as of the commit used (`0943055`, 2022-10-02).

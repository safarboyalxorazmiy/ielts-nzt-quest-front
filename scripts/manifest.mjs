// Lists every file under public/assets/exam-center with its size, checksum, source and licence.
//   node scripts/manifest.mjs          writes public/assets/exam-center/manifest.json
//   node scripts/manifest.mjs --check  fails if the file on disk is out of date (run by `npm test`-style CI)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../public/assets/exam-center/', import.meta.url).pathname;
const OUT = join(ROOT, 'manifest.json');

const ROCKETBOX = 'https://github.com/microsoft/Microsoft-Rocketbox';
const AVATARS = ['Female_Adult_01', 'Female_Adult_02', 'Female_Adult_08', 'Female_Adult_12', 'Male_Adult_01', 'Male_Adult_08', 'Male_Adult_12', 'Male_Adult_16', 'Male_Adult_10'];
const WALKERS = ['Female_Adult_04', 'Female_Adult_07', 'Female_Adult_15', 'Female_Adult_06', 'Male_Adult_03', 'Male_Adult_07', 'Male_Adult_17', 'Male_Adult_05'];
const ORIGINAL = { source: 'Original model for NZT48, built in Blender by scripts/build_furniture.py', license: 'Original work, same terms as this repository', author: 'NZT48' };
const rocketbox = (what) => ({ source: `${ROCKETBOX}: ${what}`, license: 'MIT (Copyright (c) 2020 Microsoft), see LICENSES/Microsoft-Rocketbox.txt', author: 'Microsoft Rocketbox library' });

const TRAFFIC = { mercedes: ['148c7b6bf06e44c9ae2bb923ff8b4846', 'Ryan.Qin'], bmw: ['6d4ca2cabcee4c6f9980a5b019b01448', 'Savelliy 07'], tesla: ['3a602469d7874d1397efa67182198705', 'wintrez'], kia: ['a50e6423aa49488bb1e6936979884748', 'Savelliy 07'], evoque: ['e0bb09118ab84fe0a0530bd0df2fd74a', 'minghauLoh'], golf: ['8171332b39be45e896a7fdf3c3e66354', 'Nick Broad'], lexus: ['2070ca6185464d8f9dd44a59e674392b', 'Lexyc16'], porsche: ['de1ffd344c41481892511f7fd332c136', 'Lexyc16'], ghost: ['1f614e803fc24946b83bdc2dd9926d62', 'kurojishi'], mustang: ['4223fcc87baa4ac58be2910a5367d7d0', 'Nick Broad'], skyline: ['ff8fb2251dfa4bb9979e7022c5a6666c', 'Lexyc16'] };

const PROPS = JSON.parse(readFileSync(new URL('./props.json', import.meta.url), 'utf8'));

function describe(path) {
  let m;
  if ((m = path.match(/^models\/(\w+)\.glb$/)) && PROPS[m[1]]) { const p = PROPS[m[1]], free = p.licence.startsWith('CC0'); return { source: p.source, license: free ? 'CC0 1.0 (public domain), see LICENSES/PolyHaven-CC0.txt' : 'CC BY 4.0, see LICENSES/Props-CC-BY.txt', author: p.by, note: `“${p.title}”, resized, simplified and recompressed by scripts/build_props.mjs` }; }
  if ((m = path.match(/^characters\/avatar-(\d)\.glb$/))) return { ...rocketbox(`Avatars/Adults/${AVATARS[+m[1]]}, converted by scripts/build_avatars.py`), note: 'Stylised stock avatar, not a likeness of any real person' };
  if ((m = path.match(/^characters\/walker-(\d)\.glb$/))) return { ...rocketbox(`Avatars/Adults/${WALKERS[+m[1]]}, converted by scripts/build_avatars.py (STREET=1)`), note: 'Stylised stock avatar, not a likeness of any real person' };
  if ((m = path.match(/^props\/car-(\w+)\.glb$/)) && TRAFFIC[m[1]]) return { source: `https://sketchfab.com/3d-models/${TRAFFIC[m[1]][0]}`, license: 'CC BY 4.0, see LICENSES/Traffic-CC-BY.txt', author: TRAFFIC[m[1]][1], note: 'Simplified and refinished by scripts/build_traffic.mjs' };
  if ((m = path.match(/^props\/cabin-(\w+)\.glb$/)) && TRAFFIC[m[1]]) return { source: `https://sketchfab.com/3d-models/${TRAFFIC[m[1]][0]}`, license: 'CC BY 4.0, see LICENSES/Traffic-CC-BY.txt', author: TRAFFIC[m[1]][1], note: 'The inside of the same car, simplified by scripts/build_cabins.mjs' };
  if (path === 'characters/korzinka-clerk.glb') return { source: 'Korzinka 3D demo, https://korzinka.visage.my', license: 'From a demo by the same team, reused with permission', author: 'Korzinka 3D demo', note: 'Taken as it is' };
  if (path === 'props/bus.glb') return { source: 'https://sketchfab.com/3d-models/14fe03d792914d51b6c6250b393c44fd', license: 'CC BY 4.0, see LICENSES/Traffic-CC-BY.txt', author: 'own.guest', note: 'Refinished, wheels simplified by scripts/build_bus.mjs' };
  if (path === 'props/supercar-ferrari.glb') return { source: 'https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6 (web version from the three.js examples)', license: 'CC BY 4.0, see LICENSES/Supercars-CC-BY.txt', author: 'vicent091036', note: 'Finishes redone and simplified by scripts/build_supercars.mjs' };
  if (path === 'props/supercar-lamborghini.glb') return { source: 'https://sketchfab.com/3d-models/lamborghini-aventador-with-interior-36eb1fa54a0d4be695d4cd90c30f4ff1', license: 'CC BY 4.0, see LICENSES/Supercars-CC-BY.txt', author: 'BlackCube', note: 'Simplified by scripts/build_supercars.mjs' };
  if ((m = path.match(/^animations\/sit-([mf])\.glb$/))) return { ...rocketbox(`Animations, ${m[1]}_sit_table_breathe_01, _idle_neutral_01, _idle_look_around, converted by scripts/build_avatars.py`), note: 'Seated motion capture, skeleton only' };
  if (path === 'characters/cat.glb') return { source: 'https://poly.pizza/m/DJ9rpAhrh3', license: 'CC BY 3.0, see LICENSES/Cat-CC-BY.txt', author: 'J-Toastie', note: 'Smoothed and reshaped by scripts/build_cat.py; its fur is drawn in code' };
  if (path === 'environment/nzt.webp') return { source: 'NZT’s own logo (ielts-nzt-front, src/public/email/nzt-logo.png), enlarged', license: 'Original work, same terms as this repository', author: 'NZT48' };
  if (path === 'environment/logos.webp') return { source: 'The brands’ own app icons (Apple App Store: Starbucks, McDonald’s, KFC, Korzinka, Ipak Yo‘li, OXYmed, Hilton) and site icons (kapitalbank.uz, asaxiy.uz, ung.uz)', license: 'Trademarks of their owners, used without a licence to show the places on the map', author: 'Each brand' };
  if (/^audio\/kz-/.test(path)) return { source: 'Korzinka 3D open-source demo, https://korzinka.visage.my', license: 'Open-source demo by the same team, reused with permission', author: 'Korzinka 3D demo' };
  const ph = { 'props/armchair.glb': 'modern_arm_chair_01', 'props/plant.glb': 'potted_plant_02', 'props/wall-clock.glb': 'wall_clock', 'props/covered-car.glb': 'covered_car', 'props/street-lamp.glb': 'street_lamp_01' }[path];
  if (ph) return { source: `https://polyhaven.com/a/${ph}`, license: 'CC0 1.0 (public domain), see LICENSES/PolyHaven-CC0.txt', author: 'Poly Haven', note: 'glTF 1k, textures to WebP with @gltf-transform/cli (plant and lamp simplified)' };
  const scan = path.match(/^environment\/(brick|planks|snow|asphalt|paving)-(color|normal)\.webp$/);
  if (scan) return { source: `https://polyhaven.com/a/${{ brick: 'factory_brick', planks: 'weathered_brown_planks', snow: 'snow_02', asphalt: 'clean_asphalt', paving: 'concrete_pavement' }[scan[1]]}`, license: 'CC0 1.0 (public domain), see LICENSES/PolyHaven-CC0.txt', author: 'Poly Haven', note: '1k, converted to WebP' };
  if (path === 'environment/firs.webp') return { source: 'https://polyhaven.com/a/fir_sapling_medium', license: 'CC0 1.0 (public domain), see LICENSES/PolyHaven-CC0.txt', author: 'Poly Haven', note: 'Three trees, snowed on and rendered from eight sides by scripts/build_firs.py' };
  if (/^audio\//.test(path)) return path === 'audio/KENNEY_CC0_LICENSE.txt'
    ? { source: 'https://kenney.nl/assets/interface-sounds', license: 'CC0 1.0 (public domain, see this file)', author: 'Kenney' }
    : { source: 'Kenney.nl Interface / Impact Sounds packs', license: 'CC0 1.0 (public domain, http://creativecommons.org/publicdomain/zero/1.0/)', author: 'Kenney', note: 'Re-used directly without modification; CC0 permits commercial use with no attribution.' };
  if (/^(furniture|computers|headphones)\//.test(path)) return ORIGINAL;
  return { source: 'unknown', license: 'unknown' };
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (full !== OUT) files.push(full);
  }
})(ROOT);

const manifest = {
  note: 'Generated by scripts/manifest.mjs. Room textures, screens, number plates and the environment light are drawn in code at runtime (src/three/textures.ts) and so have no files. Nothing is loaded from any other website.',
  files: files.map((full) => {
    const path = relative(ROOT, full);
    const bytes = readFileSync(full);
    return { path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), ...describe(path) };
  }),
};
manifest.totalBytes = manifest.files.reduce((sum, f) => sum + f.bytes, 0);
const text = JSON.stringify(manifest, null, 2) + '\n';
/** The start of each file's checksum, asked for along with it (?v=), so that browsers can keep files for good and still get new ones. */
const VERSIONS = new URL('../src/three/assetVersions.json', import.meta.url).pathname;
const versions = JSON.stringify(Object.fromEntries(manifest.files.map((f) => [f.path, f.sha256.slice(0, 8)])), null, 1) + '\n';

if (process.argv.includes('--check')) {
  let now = '';
  try { now = readFileSync(OUT, 'utf8'); if (readFileSync(VERSIONS, 'utf8') !== versions) now = ''; } catch { /* missing */ }
  if (now !== text) { console.error('manifest.json is out of date: run `npm run assets:manifest`'); process.exit(1); }
  console.log('manifest.json is up to date');
} else {
  writeFileSync(VERSIONS, versions); writeFileSync(OUT, text);
  console.log(`wrote ${manifest.files.length} files, ${(manifest.totalBytes / 1048576).toFixed(1)} MB`);
}

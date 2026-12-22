/** Makes the two parked supercars web-sized: `TOOLS=<folder> node scripts/build_supercars.mjs <ferrari.glb> <lamborghini.glb> <out folder>`.
 *  Sources (both CC BY 4.0, see LICENSES/Supercars-CC-BY.txt): three.js' own web version of vicent091036's Ferrari 458 Italia, and
 *  BlackCube's Lamborghini Aventador with Interior. Each comes out in metres, standing on y = 0 with its nose towards +z, one mesh for
 *  each finish, with fewer triangles, WebP textures and meshopt compression.
 *  Needs, installed in TOOLS: @gltf-transform/core, extensions, functions, meshoptimizer, draco3dgltf, sharp. */
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(resolve(process.env.TOOLS ?? process.cwd()), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression, KHRDracoMeshCompression, KHRMaterialsClearcoat, KHRMaterialsTransmission } = await get('@gltf-transform/extensions');
const { dedup, flatten, getBounds, join: merge, prune, quantize, reorder, simplify, textureCompress, weld } = await get('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await get('meshoptimizer'), draco = (await get('draco3dgltf')).default, sharp = (await get('sharp')).default;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco.createDecoderModule() });

/** [metalness, roughness, opacity?] for finishes that come without proper ones. */
const FERRARI = {
  Body_Color: [0.1, 0.36], Taillight_Glass: [0, 0.12], Projector_Glass: [0, 0.05, 0.35], Glass_Gray: [0.2, 0.04, 0.38], metal_gray: [0.9, 0.3], metal_chrome: [1, 0.12], Tires: [0, 0.92],
  Ferrari_Yellow: [0, 0.35], Turn_Signal_LED: [0, 0.3], plastic_gray: [0, 0.6], Leather: [0, 0.6], Leather_red: [0, 0.6], Carbon_Fiber: [0.3, 0.35], Carpet: [0, 0.95], Interior_dark: [0, 0.85], Interior_light: [0, 0.85],
};
const DARK = { Glass_Gray: [0.03, 0.04, 0.05], Projector_Glass: [0.8, 0.85, 0.9], Carbon_Fiber: [0.03, 0.03, 0.035], Carpet: [0.05, 0.05, 0.05], metal_gray: [0.55, 0.56, 0.58], Interior_light: [0.035, 0.035, 0.04], Interior_dark: [0.02, 0.02, 0.022], Leather: [0.03, 0.03, 0.033], plastic_gray: [0.05, 0.05, 0.055] };
const LAMBO = { Window_Glass: [0.2, 0.04, 0.5], Glass_Lights: [0, 0.05, 0.22], Front_Light_Lens: [0, 0.05, 0.3], Body: [0.45, 0.34] };
const CARS = [
  { name: 'supercar-ferrari', turn: true, long: 4.527, keep: 0.34, finish: FERRARI, coat: 'Body_Color' },
  { name: 'supercar-lamborghini', turn: false, long: 4.943, keep: 0.17, finish: LAMBO, coat: 'Body' },
];
const count = (d) => Math.round(d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0));
const [ferrari, lambo, to] = process.argv.slice(2).map((p) => resolve(p));
for (const [i, file] of [ferrari, lambo].entries()) {
  const car = CARS[i], d = await io.read(file), scene = d.getRoot().getDefaultScene() ?? d.getRoot().listScenes()[0], before = count(d);
  // glass that bends light needs the whole street drawn again: plain see-through glass does here
  for (const e of d.getRoot().listExtensionsUsed()) if ([KHRMaterialsTransmission.EXTENSION_NAME, KHRDracoMeshCompression.EXTENSION_NAME].includes(e.extensionName)) e.dispose();
  for (const m of d.getRoot().listMaterials()) {
    const f = car.finish[m.getName()], c = m.getBaseColorFactor();
    if (i === 0 && DARK[m.getName()]) c.splice(0, 3, ...DARK[m.getName()]);
    if (f) { m.setMetallicFactor(f[0]).setRoughnessFactor(f[1]); c[3] = f[2] ?? 1; m.setAlphaMode(f[2] ? 'BLEND' : 'OPAQUE'); }
    m.setBaseColorFactor(c);
    if (m.getName() === car.coat) m.setExtension('KHR_materials_clearcoat', d.createExtension(KHRMaterialsClearcoat).createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.04));
  }
  if (i === 0) d.getRoot().getAsset().extras = { author: 'vicent091036 (https://sketchfab.com/vicent091036)', license: 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', source: 'https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6', title: 'Ferrari 458 Italia' };
  for (const a of d.getRoot().listAnimations()) a.dispose();
  const box = getBounds(scene), k = car.long / (box.max[2] - box.min[2]), s = car.turn ? -1 : 1;
  const root = d.createNode('car').setScale([k, k, k]).setRotation(car.turn ? [0, 1, 0, 0] : [0, 0, 0, 1]).setTranslation([(-s * k * (box.min[0] + box.max[0])) / 2, -k * box.min[1], (-s * k * (box.min[2] + box.max[2])) / 2]);
  for (const n of scene.listChildren()) root.addChild(n);
  scene.addChild(root);
  await d.transform(dedup(), flatten(), merge({ keepNamed: false }), prune(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: car.keep, error: 0.0025 }), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 84 }), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13 }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = join(to, `${car.name}.glb`), b = getBounds(scene);
  await io.write(out, d);
  console.log(car.name, before, '->', count(d), 'triangles,', d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).length, 'draws,', Math.round(statSync(out).size / 1024), 'KB, box', b.min.map((v) => v.toFixed(2)).join(), b.max.map((v) => v.toFixed(2)).join());
}

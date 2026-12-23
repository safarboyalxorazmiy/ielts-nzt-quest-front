/** The insides of three of the cars that drive by, for whoever takes one from a car park: `TOOLS=<folder> node scripts/build_cabins.mjs <folder of
 *  <name>.glb> <out folder>`. The same files and the same frame as build_traffic.mjs (metres, the nose towards +z), which leaves all this out.
 *  Needs, installed in TOOLS: @gltf-transform/core, extensions, functions, meshoptimizer, sharp. */
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(resolve(process.env.TOOLS ?? process.cwd()), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { NodeIO, Logger } = await get('@gltf-transform/core'), { ALL_EXTENSIONS } = await get('@gltf-transform/extensions'), { dedup, flatten, getBounds, join: merge, meshopt, prune, simplify, textureCompress, weld } = await get('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await get('meshoptimizer'), sharp = (await get('sharp')).default;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
/** `keep`: what the cabin is made of; `most`: how many triangles it may have. */
const CARS = {
  tesla: { long: 4.69, keep: /Interior|interiorGray|Suade|^Wood$|BlackWash/, most: 16000 },
  ghost: { long: 5.4, keep: /int_blocking/, most: 14000 }, mustang: { long: 4.65, keep: /^Interior$/, most: 16000 },
};
const [from, to] = process.argv.slice(2);
for (const [name, car] of Object.entries(CARS)) {
  const d = await io.read(join(from, `${name}.glb`)), root = d.getRoot(), scene = root.getDefaultScene() ?? root.listScenes()[0], b = getBounds(scene), k = car.long / (b.max[2] - b.min[2]); d.setLogger(new Logger(Logger.Verbosity.ERROR));
  const top = d.createNode('cabin').setScale([k, k, k]).setTranslation([(-(b.min[0] + b.max[0]) / 2) * k, -b.min[1] * k, (-(b.min[2] + b.max[2]) / 2) * k]);
  for (const n of scene.listChildren()) top.addChild(n);
  scene.addChild(top);
  for (const m of root.listMeshes()) { for (const p of m.listPrimitives()) if (!car.keep.test(p.getMaterial()?.getName() ?? '')) p.dispose(); if (!m.listPrimitives().length) m.dispose(); }
  for (const m of root.listMaterials()) m.setDoubleSided(true).setAlphaMode('OPAQUE').setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.7);
  await d.transform(dedup(), flatten(), merge({ keepNamed: false }), weld(), prune());
  const count = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0), was = count();
  if (was > car.most) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: car.most / was, error: 0.01 }));
  await d.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const out = join(to, `cabin-${name}.glb`); await io.write(out, d); const e = getBounds(scene);
  console.log(name, was, '->', count(), Math.round(statSync(out).size / 1024), 'KB', e.min.map((v) => v.toFixed(2)).join(), '..', e.max.map((v) => v.toFixed(2)).join());
}

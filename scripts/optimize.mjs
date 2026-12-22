/** Makes the models small to download: `node scripts/optimize.mjs <from> <to>` (both folders laid out like public/assets/exam-center).
 *  Fewer triangles where nobody can tell, tidier numbers, and EXT_meshopt_compression, which the loader unpacks by itself.
 *  Positions stay plain numbers in metres, because some of the code measures and merges them.
 *  Needs, installed anywhere: @gltf-transform/core, extensions, functions and meshoptimizer. Run it on the models as built, not twice. */
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(process.env.TOOLS ?? process.cwd(), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await get('@gltf-transform/extensions');
const { dedup, prune, weld, simplify, quantize, reorder, resample } = await get('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await get('meshoptimizer');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
/** What share of the triangles to keep. */
const KEEP = { 'props/plant.glb': 0.14, 'props/street-lamp.glb': 0.3, 'props/covered-car.glb': 0.6, 'headphones/headphones.glb': 0.4, 'props/armchair.glb': 0.6 };
const [from, to] = process.argv.slice(2).map((p) => resolve(p));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(join(d, e.name)) : e.name.endsWith('.glb') ? [join(d, e.name)] : []));
const f = new Float32Array(1), u = new Uint32Array(f.buffer);
for (const file of all(from)) {
  const name = relative(from, file), doc = await io.read(file), keep = KEEP[name];
  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }), weld());
  if (keep) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: keep, error: 0.004 }));
  if (doc.getRoot().listAnimations().length) await doc.transform(resample({ tolerance: 0.0004 }));
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(?!POSITION)/, quantizeNormal: 10, quantizeTexcoord: 13 }));
  // positions: rounded to a hundredth of a millimetre or so, which leaves whole bytes empty for the packing to squeeze out
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION').getArray(); if (a instanceof Float32Array) for (let i = 0; i < a.length; i++) { f[0] = a[i]; u[0] = (u[0] + 0x80) & 0xffffff00; a[i] = f[0]; } }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = join(to, name); mkdirSync(dirname(out), { recursive: true }); await io.write(out, doc);
  console.log(name, Math.round(statSync(file).size / 1024), '->', Math.round(statSync(out).size / 1024), 'KB');
}

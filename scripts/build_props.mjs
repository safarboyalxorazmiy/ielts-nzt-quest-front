/** Makes the downloaded furniture, buildings and boats web-sized: `TOOLS=<folder> node scripts/build_props.mjs <folder of raw models> <out folder> [name…]`.
 *  Where each is from: PROPS in scripts/props.json (CC BY 4.0, see LICENSES/Props-CC-BY.txt, and CC0). Each comes out in metres, standing on
 *  y = 0 in the middle of its own floor with its front towards +z: one mesh for each finish, fewer triangles, WebP textures, meshopt.
 *  Needs, installed in TOOLS: @gltf-transform/core, extensions, functions, meshoptimizer, draco3dgltf, sharp. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(resolve(process.env.TOOLS ?? process.cwd()), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await get('@gltf-transform/extensions');
const { dedup, flatten, getBounds, join: merge, metalRough, normals, prune, quantize, reorder, simplify, textureCompress, unpartition, unweld, weld } = await get('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await get('meshoptimizer'), draco = (await get('draco3dgltf')).default, sharp = (await get('sharp')).default;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const { Logger, Verbosity } = await get('@gltf-transform/core');
const io = new NodeIO().setLogger(new Logger(Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco.createDecoderModule() });

const [, , from, to, ...only] = process.argv, PROPS = JSON.parse(readFileSync(new URL('./props.json', import.meta.url)));
const count = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
for (const [name, o] of Object.entries(PROPS)) {
  if (only.length && !only.includes(name)) continue;
  const raw = [join(from, `${o.raw ?? name}.glb`), join(from, o.raw ?? name, `${o.raw ?? name}.gltf`)].find(existsSync); if (!raw) { console.log(name, 'is not there'); continue; }
  const d = await io.read(raw), root = d.getRoot(), scene = root.getDefaultScene() ?? root.listScenes()[0];
  root.listAnimations().forEach((a) => a.dispose()); root.listSkins().forEach((s) => s.dispose()); root.listCameras().forEach((c) => c.dispose());
  if (o.drop || o.keep) for (const n of root.listNodes()) { const m = n.getMesh(); if (!m) continue; for (const p of m.listPrimitives()) { const id = `${n.getName()}:${p.getMaterial()?.getName()}`; if ((o.drop && new RegExp(o.drop).test(id)) || (o.keep && !new RegExp(o.keep).test(id))) m.removePrimitive(p); } if (!m.listPrimitives().length) n.setMesh(null); }
  for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) for (const s of p.listSemantics()) if ((o.bare && s === 'NORMAL') || !['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s) && !(s === 'COLOR_0' && o.colours)) p.setAttribute(s, null);
  for (const m of root.listMaterials()) { m.setExtension('KHR_materials_transmission', null); m.setExtension('KHR_materials_volume', null); if (!o.normals) m.setNormalTexture(null); m.setOcclusionTexture(null); if (o.rough !== undefined) { m.setMetallicRoughnessTexture(null); m.setRoughnessFactor(o.rough); m.setMetallicFactor(o.metal ?? 0); } }
  await d.transform(metalRough(), flatten(), dedup(), merge({ keepNamed: false }), weld(), prune());
  const had = count(d); if (o.tris && had > o.tris) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: o.tris / had, error: o.error ?? 0.004 }));
  // what still has far too many, being made of thousands of loose bits, is thinned without regard to how it hangs together
  if (o.sloppy && count(d) > o.tris) { const k = o.tris / count(d); for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) { const i = p.getIndices(), at = p.getAttribute('POSITION'); if (!i || i.getCount() < 3000) continue; const q = new Float32Array(at.getCount() * 3), v = []; for (let n = 0; n < at.getCount(); n++) q.set(at.getElement(n, v), n * 3); const [less] = MeshoptSimplifier.simplifySloppy(new Uint32Array(i.getArray()), q, 3, null, Math.floor((i.getCount() * k) / 3) * 3, 0.02); p.setIndices(d.createAccessor().setType('SCALAR').setArray(less)); } }
  // metres, on the ground, the front towards +z
  const top = d.createNode('prop'); for (const c of scene.listChildren()) top.addChild(c); scene.addChild(top);
  const a = ((o.turn ?? 0) * Math.PI) / 360; top.setRotation([0, Math.sin(a), 0, Math.cos(a)]);
  let b = getBounds(scene), size = b.max.map((v, i) => v - b.min[i]); const s = o.high ? o.high / size[1] : o.wide ? o.wide / size[0] : o.deep ? o.deep / size[2] : 1; top.setScale([s, s, s]); b = getBounds(scene);
  top.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1] - (o.sink ?? 0), -(b.min[2] + b.max[2]) / 2]);
  await d.transform(flatten(), merge({ keepNamed: false }), ...(o.bare ? [unweld(), normals({ overwrite: true }), weld()] : []), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [o.px ?? 512, o.px ?? 512], quality: o.quality ?? 82 }), prune(), dedup(), weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }), unpartition());
  root.getAsset().extras = { source: o.source, author: o.by, license: o.licence }; d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = join(to, `${name}.glb`); await io.write(out, d); b = getBounds(scene);
  console.log(name.padEnd(12), b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join(' x ').padEnd(24), `${Math.round(had)} -> ${Math.round(count(d))} triangles, ${root.listMeshes().flatMap((m) => m.listPrimitives()).length} parts, ${(statSync(out).size / 1e3).toFixed(0)} kB`);
}

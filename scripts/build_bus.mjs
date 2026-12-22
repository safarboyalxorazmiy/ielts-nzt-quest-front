/** Makes the city bus: `TOOLS=<folder> node scripts/build_bus.mjs <town bus.glb> <out.glb>`. Source: "Generic Town Bus" (CC BY 4.0, see
 *  LICENSES/Traffic-CC-BY.txt). One node for each finish, named after it, in metres, on y = 0, nose towards +z and doors towards -x, and
 *  the rims of a front and a back wheel about their own middles. Buses.tsx gives each its material. Needs the same tools as build_traffic.mjs. */
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(resolve(process.env.TOOLS ?? process.cwd()), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { Document, NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await get('@gltf-transform/extensions'), { getBounds, quantize } = await get('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await get('meshoptimizer');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const LONG = 12, FINISH = { standard: 'white', standard21: 'green', standard2: 'dark', standard1: 'inner', black: 'trim', rezina: 'trim', metall: 'trim', chrome: 'metal', material_7: 'metal', standard11: 'metal', wood: 'floor', seat: 'seat', glass: 'glass', light: 'lamp', standard111: 'amber', standard1111: 'tail', standard11111: 'white', material: 'wheel-front', material_4: 'wheel-back' };

const [from, to] = process.argv.slice(2), src = await io.read(from), scene = src.getRoot().getDefaultScene() ?? src.getRoot().listScenes()[0], b = getBounds(scene), k = LONG / (b.max[0] - b.min[0]), mid = [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2);
const sets = {};
scene.traverse((node) => {
  const mesh = node.getMesh(); if (!mesh) return;
  const W = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const name = FINISH[p.getMaterial()?.getName()]; if (!name || p.getMode() !== 4) continue;
    const at = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), index = p.getIndices(), n = index ? index.getCount() : at.getCount(), v = [], w = [];
    for (let i = 0; i + 2 < n; i += 3) {
      const ps = [], ns = [];
      for (let j = 0; j < 3; j++) {
        const id = index ? index.getScalar(i + j) : i + j; at.getElement(id, v); nor.getElement(id, w);
        const q = [0, 1, 2].map((r) => W[r] * v[0] + W[4 + r] * v[1] + W[8 + r] * v[2] + W[12 + r]), m = [0, 1, 2].map((r) => W[r] * w[0] + W[4 + r] * w[1] + W[8 + r] * w[2]), l = Math.hypot(...m) || 1;
        ps.push([-(q[2] - mid[2]) * k, (q[1] - b.min[1]) * k, (q[0] - mid[0]) * k]); ns.push([-m[2] / l, m[1] / l, m[0] / l]);
      }
      (sets[name] ??= []).push({ ps, ns });
    }
  }
});
const doc = new Document(), buffer = doc.createBuffer(), sc = doc.createScene('bus'), mat = doc.createMaterial('bus'), report = [];
Object.assign(doc.getRoot().getAsset(), { generator: 'scripts/build_bus.mjs', extras: src.getRoot().getAsset().extras });
const span = (list, i) => { let a = 1e9, z = -1e9; for (const t of list) for (const p of t.ps) { a = Math.min(a, p[i]); z = Math.max(z, p[i]); } return [a, z]; };
const put = (label, list, most, error, extras) => {
  const seen = new Map(), pos = [], nor = [], idx = [];
  for (const t of list) t.ps.forEach((p, i) => { const key = [...p.map((q) => Math.round(q * 2000)), ...t.ns[i].map((q) => Math.round(q * 8))].join(); let id = seen.get(key); if (id === undefined) { seen.set(key, (id = pos.length / 3)); pos.push(...p); nor.push(...t.ns[i]); } idx.push(id); });
  const P = new Float32Array(pos), N = new Float32Array(nor);
  let [thin] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), P, 3, N, 3, [0.4, 0.4, 0.4], null, Math.min(idx.length, most * 3), error, ['Prune']);
  if (thin.length > most * 6) [thin] = MeshoptSimplifier.simplifySloppy(new Uint32Array(idx), P, 3, null, most * 3, 0.1);
  const index = new Uint32Array(thin), [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true), pick = (a) => { const o = new Float32Array(unique * 3); remap.forEach((to2, i) => { if (to2 !== 0xffffffff) o.set(a.subarray(i * 3, i * 3 + 3), to2 * 3); }); return o; };
  const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(index))).setAttribute('POSITION', acc('VEC3', pick(P))).setAttribute('NORMAL', acc('VEC3', pick(N)));
  sc.addChild(doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim)).setExtras(extras ?? {})); report.push(`${label} ${list.length}>${index.length / 3}`);
};
for (const [name, list] of Object.entries(sets)) {
  if (!name.startsWith('wheel')) { put(name, list, 9000, 0.002); continue; }
  // tyre and rim are one mesh in the file: the rim, all that is kept, is what lies within the tyre's inner edge
  const one = list.filter((t) => t.ps[0][0] > 0), [x, y, z] = [0, 1, 2].map((i) => span(one, i)), c = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], r = (y[1] - y[0]) / 2;
  const own = one.map((t) => ({ ...t, ps: t.ps.map((p) => p.map((q, i) => q - c[i])) })), hub = (t) => t.ps.every((p) => Math.hypot(p[1], p[2]) < r * 0.6), extras = { at: c.map((q) => +q.toFixed(3)), radius: +r.toFixed(3), wide: +(x[1] - x[0]).toFixed(3) };
  put(name, own.filter(hub), 1500, 0.02, extras);
  console.log(name, c, 'r', (y[1] - y[0]) / 2);
}
for (const n of ['white', 'green', 'floor', 'inner', 'glass']) console.log(n, [0, 1, 2].map((i) => span(sets[n], i).map((q) => +q.toFixed(2)).join('..')).join('  '));
await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(to, doc); console.log(report.join(', '), Math.round(statSync(to).size / 1024), 'KB');

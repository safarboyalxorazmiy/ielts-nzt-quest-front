/** Makes the cars that drive by: `TOOLS=<folder> node scripts/build_traffic.mjs <folder of <name>.glb> <out folder> [name…]`.
 *  Sources (all CC BY 4.0, see LICENSES/Traffic-CC-BY.txt). There are dozens of them on the road at once, so each comes out as very little:
 *  a body and one wheel, each near and far (`body`, `wheel`, `body-far`, `wheel-far`), one mesh apiece, in metres, standing on y = 0 with
 *  the nose towards +z. The cabin is left out behind dark glass. Every corner has a colour and, in `_KIND`, what it is made of (KIND
 *  below), which Traffic.tsx's one material reads. The body's extras say how long it is and where its wheels and number plates go.
 *  Needs, installed in TOOLS: @gltf-transform/core, extensions, functions, meshoptimizer, sharp. */
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = createRequire(join(resolve(process.env.TOOLS ?? process.cwd()), 'x.js')), get = (n) => import(pathToFileURL(need.resolve(n)).href);
const { Document, NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await get('@gltf-transform/extensions'), { getBounds, quantize, reorder } = await get('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await get('meshoptimizer'), sharp = (await get('sharp')).default;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const KIND = { trim: 0, metal: 1, glass: 2, paint: 3, head: 4, tail: 5 };
const COLOUR = { trim: [0.018, 0.018, 0.02], metal: [0.62, 0.63, 0.65], glass: [0.008, 0.012, 0.015], paint: [1, 1, 1], head: [0.75, 0.78, 0.8], tail: [0.28, 0.008, 0.012], tyre: [0.012, 0.012, 0.013], rim: [0.5, 0.51, 0.53] };
/** `long`: the real car's length in metres; `turn`: degrees to bring its nose round to +z; the rest: which materials are what. What no
 *  pattern names is dark trim. `lamps` are head lamps at the front and tail lamps at the back; `art`: told apart by its texture. */
const CARS = {
  bmw: { long: 5.1, turn: 90, paint: /^Body_Color$/, glass: /^Translucent_Glass_Gray$/, tyre: /^Mold-Tech/, metal: /Chrome|Silver|LightGray|Gainsboro|AliceBlue|Gar_alu|Steel/, lamps: /Angel|Headlights/, tail: /Taillight|Rear_Fog/, drop: /Leather|Interior|Wood|Carpet|LCD|BM7L/ },
  kia: { long: 4.85, paint: /^(Color_B05|FrontColor)$/, glass: /^(Color_B06|Material\.003)$/, tyre: /^gum/, metal: /B06_3|A08_4|A08_5|^Material(\.00[4-8])?$|Color_A07/, lamps: /B06_1/, tail: /C01/, drop: /B05\.002|FrontColor\.002|B08/ },
  tesla: { long: 4.69, paint: /^carpaint$/, glass: /^glass/, tyre: /TireRubber/, metal: /Silver|Mirror|carBrand|Tire_Rims|innerLightMetals/, lamps: /innerLights/, tail: /RedLight/, drop: /Interior|Suade|Wood|LicensePlate|^White$|Orange|Breaks/ },
  mercedes: { long: 5.25, art: /^material$/, glass: /^glass$/, tyre: /^tie1$/, metal: /^(metal|mirror1)$/, lamps: /^light/, drop: /chair|inner|screen/ },
  evoque: { long: 4.36, art: /^Car_Body$/, glass: /^Glass$/, tyre: /^Tire$/, metal: /Default/, lamps: /^Ligths$/ },
  ghost: { long: 5.4, paint: /primary_paint/, glass: /windshield/, tyre: /wheel_rubber/, metal: /chrome|secondary_paint|rim_shad|mirror/, lamps: /^(extra_light_glass|light_glass|brake_light_glass)/, drop: /int_blocking|inner|int_chrome|ext_light|strip|beam|small_light|brake_shad/ },
  golf: { long: 4.15, paint: /^Paint/, glass: /^Glass(Tinted|Heater|Black)?$/, tyre: /^Tyre/, metal: /Chrome|Wheel|Mirror/, lamps: /GlassHeadlight/, tail: /Taillight/, drop: /Seat|Caliber|License|Disc|RedStripes/ },
  mustang: { long: 4.65, paint: /^Paint$/, glass: /^Glass$/, tyre: /SideWall|Tread/, metal: /Chrome|Wheel|Mirror/, lamps: /GlassHeadlight|GlassYellow|GlassBlue|Emissive01/, tail: /TailLight|EmissiveRed/, drop: /Interior|Caliber|NumberPlate|Disc/ },
  porsche: { long: 4.29, paint: /001$/, glass: /014$/, tyre: /008$/, metal: /00[57]$/, lamps: /01[03]$/, tail: /(006|011)$/, drop: /(003|012)$/ },
  lexus: { long: 4.86, paint: /002$/, glass: /005$/, tyre: /013$/, metal: /01[0-26]$/, lamps: /008$/, tail: /006$/, drop: /(009|001)$/ },
  skyline: { long: 4.6, paint: /001$/, glass: /006$/, tyre: /010$/, metal: /(004|005|012|032)$/, lamps: /^Material$/, tail: /009$/, drop: /(008|011)$/ },
};
const NEAR = 9000, FAR = 1500, WHEEL = 900, WHEEL_FAR = 90;

const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const [from, to, ...only] = process.argv.slice(2);
for (const [name, car] of Object.entries(CARS)) {
  if (only.length && !only.includes(name)) continue;
  const src = await io.read(join(from, `${name}.glb`)), scene = src.getRoot().getDefaultScene() ?? src.getRoot().listScenes()[0], asset = src.getRoot().getAsset().extras ?? {}, pictures = new Map();
  for (const m of src.getRoot().listMaterials()) {
    const t = m.getBaseColorTexture();
    if (t && (car.art?.test(m.getName()) || car.tyre.test(m.getName()))) { const { data, info } = await sharp(t.getImage()).resize(512, 512, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); pictures.set(m, { data, info }); }
  }
  // every triangle that is kept, in the car's own frame
  const a = ((car.turn ?? 0) * Math.PI) / 180, box = getBounds(scene), turned = (x, y, z) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
  const ends = [turned(...box.min), turned(...box.max)], lo = [0, 1, 2].map((i) => Math.min(ends[0][i], ends[1][i])), hi = [0, 1, 2].map((i) => Math.max(ends[0][i], ends[1][i])), k = car.long / (hi[2] - lo[2]), high = (hi[1] - lo[1]) * k;
  const tris = [];
  scene.traverse((node) => {
    const mesh = node.getMesh(); if (!mesh) return;
    const W = node.getWorldMatrix(), flip = W[0] * (W[5] * W[10] - W[6] * W[9]) - W[4] * (W[1] * W[10] - W[2] * W[9]) + W[8] * (W[1] * W[6] - W[2] * W[5]) < 0;
    for (const p of mesh.listPrimitives()) {
      const m = p.getMaterial(), mat = m?.getName() ?? '';
      if (p.getMode() !== 4 || car.drop?.test(mat)) continue;
      const at = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), index = p.getIndices(), n = index ? index.getCount() : at.getCount(), pic = pictures.get(m), v = [], w = [], t = [];
      const P = new Array(at.getCount()), N = new Array(at.getCount());
      for (let i = 0; i < at.getCount(); i++) {
        at.getElement(i, v); const q = turned(W[0] * v[0] + W[4] * v[1] + W[8] * v[2] + W[12], W[1] * v[0] + W[5] * v[1] + W[9] * v[2] + W[13], W[2] * v[0] + W[6] * v[1] + W[10] * v[2] + W[14]);
        P[i] = [(q[0] - (lo[0] + hi[0]) / 2) * k, (q[1] - lo[1]) * k, (q[2] - (lo[2] + hi[2]) / 2) * k];
        if (nor) { nor.getElement(i, w); const r = turned(W[0] * w[0] + W[4] * w[1] + W[8] * w[2], W[1] * w[0] + W[5] * w[1] + W[9] * w[2], W[2] * w[0] + W[6] * w[1] + W[10] * w[2]), l = Math.hypot(...r) || 1; N[i] = r.map((c) => c / l); }
      }
      for (let i = 0; i + 2 < n; i += 3) {
        const id = [0, 1, 2].map((j) => (index ? index.getScalar(i + j) : i + j)); if (flip) id.reverse();
        const ps = id.map((q) => P[q]), mid = [0, 1, 2].map((c) => (ps[0][c] + ps[1][c] + ps[2][c]) / 3), e = [0, 1, 2].map((c) => ps[1][c] - ps[0][c]), f = [0, 1, 2].map((c) => ps[2][c] - ps[0][c]);
        const face = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], size = Math.hypot(...face); if (size < 1e-10) continue;
        let kind = car.paint?.test(mat) ? 'paint' : car.glass.test(mat) ? 'glass' : car.lamps?.test(mat) ? 'lamps' : car.tail?.test(mat) ? 'tail' : car.metal?.test(mat) ? 'metal' : 'trim', tyre = car.tyre.test(mat), c = null;
        if (pic && uv) {
          let u = 0, s = 0; for (const q of id) { uv.getElement(q, t); u += t[0] / 3; s += t[1] / 3; }
          const x = Math.floor((u - Math.floor(u)) * 511.9), y = Math.floor((s - Math.floor(s)) * 511.9), o = (y * 512 + x) * 3; c = [pic.data[o], pic.data[o + 1], pic.data[o + 2]].map(lin);
          const l = (c[0] + c[1] + c[2]) / 3, sat = Math.max(...c) - Math.min(...c);
          if (!tyre) { kind = l > 0.3 && sat < 0.12 ? 'metal' : l < 0.008 ? 'trim' : 'paint'; c = null; }
          else if (l > 0.12) { kind = 'metal'; c = COLOUR.rim; } else c = COLOUR.tyre;
        } else if (tyre) c = COLOUR.tyre;
        // a pane low down at either end is a lamp's
        if (kind === 'glass' && mid[1] < high * 0.6 && Math.abs(mid[2]) > car.long * 0.34) kind = 'lamps';
        if (kind === 'lamps') kind = mid[2] > 0 ? 'head' : 'tail';
        tris.push({ ps, ns: id.map((q) => N[q] ?? face.map((q2) => q2 / size)), mid, kind, tyre, c: c ?? COLOUR[kind] });
      }
    }
  });
  // the wheels: where the tyres are, and everything within them
  const wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
    const own = tris.filter((t) => t.tyre && t.mid[0] * sx > 0 && t.mid[2] * sz > 0).flatMap((t) => t.ps), r = (i, f) => own.reduce((m, p) => f(m, p[i]), f === Math.min ? 9 : -9);
    const [x0, x1, y0, y1, z0, z1] = [r(0, Math.min), r(0, Math.max), r(1, Math.min), r(1, Math.max), r(2, Math.min), r(2, Math.max)];
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: (y1 - y0) / 2, w: (x1 - x0) / 2 };
  });
  const within = (t, w) => t.tyre ? Math.sign(t.mid[0]) === Math.sign(w.x) && Math.sign(t.mid[2]) === Math.sign(w.z) : t.kind !== 'paint' && Math.abs(t.mid[0] - w.x) < w.w * 1.25 && t.ps.every((p) => Math.hypot(p[1] - w.y, p[2] - w.z) < w.r * 0.96);
  const body = tris.filter((t) => !wheels.some((w) => within(t, w))), wheel = tris.filter((t) => within(t, wheels[0])).map((t) => ({ ...t, ps: t.ps.map((p) => [p[0] - wheels[0].x, p[1] - wheels[0].y, p[2] - wheels[0].z]), c: t.kind === 'metal' ? COLOUR.rim : t.c }));
  /** Where a number plate lies flat against the front (1) or the back (-1), `up` metres from the ground. */
  const plate = (s, up) => { let z = 0; for (const t of body) for (const p of [...t.ps, t.mid]) if (Math.abs(p[0]) < 0.24 && Math.abs(p[1] - up) < 0.07) z = Math.max(z, p[2] * s); return [up, +(z * s).toFixed(3)]; };

  const doc = new Document(), buffer = doc.createBuffer(), sc = doc.createScene(name), one = doc.createMaterial('car');
  Object.assign(doc.getRoot().getAsset(), { generator: 'scripts/build_traffic.mjs', extras: asset });
  const report = [];
  const put = (label, list, most, error, extras) => {
    // corners that are alike are shared, then the shape is thinned out; small loose pieces go altogether when it is far off
    const seen = new Map(), pos = [], nor = [], col = [], idx = [];
    for (const t of list) t.ps.forEach((p, i) => {
      const key = [...p.map((q) => Math.round(q * 2000)), ...t.ns[i].map((q) => Math.round(q * 6)), t.kind, t.c[0]].join();
      let id = seen.get(key);
      if (id === undefined) { seen.set(key, (id = pos.length / 3)); pos.push(...p); nor.push(...t.ns[i]); col.push(...t.c, KIND[t.kind]); }
      idx.push(id);
    });
    const P = new Float32Array(pos), att = new Float32Array((pos.length / 3) * 7);
    for (let i = 0; i < pos.length / 3; i++) { att.set(nor.slice(i * 3, i * 3 + 3), i * 7); att.set(col.slice(i * 4, i * 4 + 4), i * 7 + 3); }
    let [thin] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), P, 3, att, 7, [0.35, 0.35, 0.35, 0.4, 0.4, 0.4, 0.4], null, Math.min(idx.length, most * 3), error, ['Prune']);
    if (thin.length > most * 3 * 1.7) [thin] = MeshoptSimplifier.simplifySloppy(new Uint32Array(idx), P, 3, null, most * 3, 0.2);   // knobbly tyres and the like
    const [remap, unique] = MeshoptEncoder.reorderMesh(new Uint32Array(thin), true, true), pick = (src, n, Type, f = (v) => v) => { const o = new Type(unique * n); for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) for (let j = 0; j < n; j++) o[remap[i] * n + j] = f(src(i, j)); return o; };
    const index = new Uint32Array(thin.length); { const again = new Uint32Array(thin); for (let i = 0; i < again.length; i++) index[i] = remap[again[i]]; }
    const prim = doc.createPrimitive().setMaterial(one).setIndices(doc.createAccessor().setType('SCALAR').setArray(unique < 65536 ? new Uint16Array(index) : index).setBuffer(buffer));
    const acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer);
    prim.setAttribute('POSITION', acc('VEC3', pick((i, j) => pos[i * 3 + j], 3, Float32Array))).setAttribute('NORMAL', acc('VEC3', pick((i, j) => nor[i * 3 + j], 3, Float32Array)));
    prim.setAttribute('COLOR_0', acc('VEC4', pick((i, j) => (j < 3 ? col[i * 4 + j] : 1), 4, Uint8Array, (v) => Math.round(v * 255)), true)).setAttribute('_KIND', acc('SCALAR', pick((i) => col[i * 4 + 3], 1, Float32Array)));
    sc.addChild(doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim)).setExtras(extras ?? {}));
    report.push(`${label} ${thin.length / 3}`);
  };
  const front = Math.min(0.42, high * 0.3), extras = { long: car.long, high: +high.toFixed(3), radius: +wheels[0].r.toFixed(3), wheels: wheels.map((w) => [w.x, w.y, w.z].map((q) => +q.toFixed(3))), plates: [plate(1, front), plate(-1, high * 0.44)] };
  put('body', body, NEAR, 0.02, extras); put('wheel', wheel, WHEEL, 0.05); put('body-far', body, FAR, 0.12); put('wheel-far', wheel, WHEEL_FAR, 0.4);
  await doc.transform(quantize({ quantizePosition: 13, quantizeNormal: 8, pattern: /^(POSITION|NORMAL)$/ }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = join(to, `car-${name}.glb`);
  await io.write(out, doc);
  console.log(name, `${tris.length} ->`, report.join(', '), Math.round(statSync(out).size / 1024), 'KB', JSON.stringify(extras));
}

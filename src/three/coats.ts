/** Winter coats for the people on the street, cut to each figure: the upper body's own surface, smoothed and let out, with a skirt below it
 *  for the longer ones, moving with the same bones. What a coat covers is taken off the figure, so a coated person costs about as much to draw. */
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, type Material, MeshStandardMaterial, RepeatWrapping, SkinnedMesh, SRGBColorSpace, Uint16BufferAttribute, Vector3 } from 'three';
import { under } from './cityLook';

/** `hem`: metres below the hips. `quilt`: a padded coat, stitched across; otherwise wool, with a belt at the waist if it says so. */
export interface Coat { colour: string; quilt: boolean; hem: number; belt?: boolean; gloves: string }
const STITCH = 0.085;

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; return t;
};
let cloth: { quilt: CanvasTexture; quiltShade: CanvasTexture; wool: CanvasTexture } | null = null;
function cloths() {
  if (cloth) return cloth;
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  /** Rolls of down between the seams, with the small creases that pull away from the stitching. */
  const rolls = (low: number, high: number) => canvas(256, 64, (g) => {
    for (let y = 0; y < 64; y++) { const k = Math.sin((Math.PI * (y + 0.5)) / 64) ** 0.55, v = Math.round(low + (high - low) * k); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 256, 1); }
    for (let i = 0; i < 70; i++) { const x = r() * 256, top = r() < 0.5, l = 6 + r() * 16; g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, top ? 0 : 64); g.lineTo(x + (r() - 0.5) * 8, top ? l : 64 - l); g.stroke(); }
  });
  const wool = canvas(128, 128, (g) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 5200; i++) { const v = 170 + r() * 85; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 0.7; const x = r() * 128, y = r() * 128, a = r() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); g.stroke(); } });
  cloth = { quilt: rolls(20, 255), quiltShade: rolls(150, 255), wool };
  cloth.quiltShade.colorSpace = cloth.wool.colorSpace = SRGBColorSpace;
  return cloth;
}
const made = new Map<string, MeshStandardMaterial>();
const stuff = (key: string, make: () => MeshStandardMaterial) => { let m = made.get(key); if (!m) made.set(key, (m = make())); return m; };
const coatStuff = (c: Coat) => stuff(`${c.colour}:${c.quilt}`, () => { const t = cloths(); return under(new MeshStandardMaterial(c.quilt ? { color: c.colour, roughness: 0.5, map: t.quiltShade, bumpMap: t.quilt, bumpScale: 5 } : { color: c.colour, roughness: 0.95, map: t.wool, bumpMap: t.wool, bumpScale: 1.2 }), c.colour, 1.1); });
const leather = (c: string) => stuff(`leather:${c}`, () => new MeshStandardMaterial({ color: c, roughness: 0.55 }));

interface Cut { coat: BufferGeometry; trim: BufferGeometry; gloves: BufferGeometry; left: BufferGeometry }
const cuts = new WeakMap<BufferGeometry, Map<string, Cut>>();

const V = (a: ArrayLike<number>, i: number) => new Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);

function cut(m: SkinnedMesh, c: Coat): Cut {
  const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, idx = g.index!, bones = m.skeleton.bones;
  const unbind = m.bindMatrix.clone().invert();   // not m.bindMatrixInverse, which follows the figure about
  const nameOf = bones.map((b) => b.name);
  const jointAt = (n: string) => { const i = nameOf.indexOf(`Bip01_${n}`); return new Vector3().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()).applyMatrix4(unbind); };
  // vertices in the same place count as one
  const ids = new Map<string, number>(), one = new Int32Array(P.count), first: number[] = [];
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`; let w = ids.get(k); if (w === undefined) { w = first.length; ids.set(k, w); first.push(i); } one[i] = w; }
  const n = first.length, pos = new Float32Array(n * 3), kind = new Uint8Array(n), side = new Int8Array(n);   // kind: 0 the rest, 1 trunk, 2 arm, 3 hand, 4 thigh
  for (let w = 0; w < n; w++) {
    const i = first[w]; pos[w * 3] = P.getX(i); pos[w * 3 + 1] = P.getY(i); pos[w * 3 + 2] = P.getZ(i);
    let arm = 0, hand = 0, trunk = 0, thigh = 0, left = 0;
    for (let k = 0; k < 4; k++) { const b = nameOf[SI.getComponent(i, k)] ?? '', x = SW.getComponent(i, k); if (/_L_/.test(b)) left += x; if (/UpperArm|Forearm/.test(b)) arm += x; else if (/Hand|Finger/.test(b)) hand += x; else if (/Spine|Pelvis|Clavicle|Neck/.test(b)) trunk += x; else if (/Thigh/.test(b)) thigh += x; }
    kind[w] = Math.max(arm, hand, trunk, thigh) < 0.3 ? 0 : hand > arm && hand > trunk ? 3 : arm > trunk ? 2 : trunk > thigh ? 1 : 4; side[w] = left > 0.4 ? 1 : -1;
  }
  /** Where the skirt of a long coat begins; the coat's upper part goes on a little way under it, so that no bend opens a gap. */
  const hips = jointAt('L_Thigh').y, neck = jointAt('Neck'), top = neck.y + 0.035, waist = hips + 0.17, cutAt = c.hem > 0.05 ? waist - 0.03 : hips - 0.085, end = c.hem > 0.05 ? cutAt - 0.13 : cutAt;
  const arms = ([['L', 1], ['R', -1]] as const).map(([s, d]) => { const a = jointAt(`${s}_UpperArm`), h = jointAt(`${s}_Hand`), dir = h.clone().sub(a); const l = dir.length(); return { d, a, h, dir: dir.divideScalar(l), l }; });
  const along = (w: number) => { const q = arms[side[w] === 1 ? 0 : 1]; return V(pos, w).sub(q.a).dot(q.dir); };
  const armLong = arms[0].l;

  // which triangles are under the coat, and which in the gloves
  const tris: number[] = [], handTris: number[] = [], stay: number[] = [];
  const inside = (w: number) => (kind[w] === 2 ? along(w) < armLong - 0.012 : (kind[w] === 1 || kind[w] === 4) && pos[w * 3 + 1] > end && pos[w * 3 + 1] < top);
  const bottom = hips - c.hem;
  for (let t = 0; t < idx.count; t += 3) {
    const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)], w = v.map((i) => one[i]);
    if (w.some(inside) && !w.some((q) => kind[q] === 0) && w.every((q) => kind[q] !== 3 || w.some((o) => kind[o] === 2))) tris.push(...w);
    if (w.every((q) => kind[q] === 3 || (kind[q] === 2 && along(q) > armLong - 0.05))) handTris.push(...w);
    const deep = (q: number) => kind[q] === 3 || (kind[q] === 2 ? true : kind[q] === 1 || kind[q] === 4 ? pos[q * 3 + 1] < top + 0.005 && pos[q * 3 + 1] > (c.hem > 0.05 ? bottom + 0.1 : cutAt + 0.004) : false);
    if (!w.every(deep)) stay.push(...v);
  }

  /** The surface through these triangles, smoothed `times` and let out by `out`. */
  const surface = (list: number[], times: number, out: (w: number) => number) => {
    const near = new Map<number, Set<number>>(), edge = new Map<string, number>();
    for (let t = 0; t < list.length; t += 3) for (let k = 0; k < 3; k++) { const a = list[t + k], b = list[t + ((k + 1) % 3)]; for (const [p, q] of [[a, b], [b, a]]) { if (!near.has(p)) near.set(p, new Set()); near.get(p)!.add(q); } const e = a < b ? `${a},${b}` : `${b},${a}`; edge.set(e, (edge.get(e) ?? 0) + 1); }
    let q = new Float32Array(pos);
    for (let s = 0; s < times; s++) { const next = new Float32Array(q); near.forEach((set, a) => { for (let k = 0; k < 3; k++) { let sum = 0; set.forEach((b) => { sum += q[b * 3 + k]; }); next[a * 3 + k] = q[a * 3 + k] * 0.4 + (sum / set.size) * 0.6; } }); q = next; }
    const nor = new Float32Array(n * 3), A = new Vector3(), B = new Vector3();
    for (let t = 0; t < list.length; t += 3) { const [a, b, d] = [list[t], list[t + 1], list[t + 2]], o = V(q, a); A.copy(V(q, b)).sub(o); B.copy(V(q, d)).sub(o); A.cross(B); for (const w of [a, b, d]) { nor[w * 3] += A.x; nor[w * 3 + 1] += A.y; nor[w * 3 + 2] += A.z; } }
    near.forEach((_, w) => { const v = V(nor, w).normalize(), o = out(w); for (let k = 0; k < 3; k++) { nor[w * 3 + k] = v.getComponent(k); q[w * 3 + k] += v.getComponent(k) * o; } });
    return { q, nor, near };
  };
  const build = () => { const p: number[] = [], nn: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], ix: number[] = []; return {
    add(at: ArrayLike<number>, nor: ArrayLike<number>, u: number, v: number, skin: number | [number, number][]) { p.push(at[0], at[1], at[2]); nn.push(nor[0], nor[1], nor[2]); uv.push(u, v); if (typeof skin === 'number') for (let k = 0; k < 4; k++) { si.push(SI.getComponent(skin, k)); sw.push(SW.getComponent(skin, k)); } else for (let k = 0; k < 4; k++) { si.push(skin[k]?.[0] ?? 0); sw.push(skin[k]?.[1] ?? 0); } return p.length / 3 - 1; },
    ix, done() { const o = new BufferGeometry(); o.setAttribute('position', new Float32BufferAttribute(p, 3)); o.setAttribute('normal', new Float32BufferAttribute(nn, 3)); o.setAttribute('uv', new Float32BufferAttribute(uv, 2)); o.setAttribute('skinIndex', new Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new Float32BufferAttribute(sw, 4)); o.setIndex(ix); o.computeBoundingSphere(); return o; } }; };

  const fat = c.quilt ? 0.03 : 0.022;
  const body = surface(tris, 5, (w) => (kind[w] === 2 ? fat * 0.85 : kind[w] === 3 ? 0.008 : fat));
  // clean edges: at the neck, at the bottom and at the wrists
  body.near.forEach((_, w) => {
    if (kind[w] === 2 || kind[w] === 3) { const q = arms[side[w] === 1 ? 0 : 1], p = V(body.q, w), far = p.clone().sub(q.a).dot(q.dir) - (armLong - 0.012); if (far > 0) { p.addScaledVector(q.dir, -far); body.q.set([p.x, p.y, p.z], w * 3); } }
    else body.q[w * 3 + 1] = Math.min(top, Math.max(end, body.q[w * 3 + 1]));
  });
  if (c.hem > 0.05) body.near.forEach((_, w) => { const under = cutAt - body.q[w * 3 + 1]; if (under > 0 && kind[w] !== 2 && kind[w] !== 3) { const k = 1 - Math.min(0.16, under * 1.6); body.q[w * 3] *= k; body.q[w * 3 + 2] *= k; } });
  const coat = build(), seen = new Map<string, number>();
  for (let t = 0; t < tris.length; t += 3) {
    const three = [tris[t], tris[t + 1], tris[t + 2]], sleeve = three.filter((w) => kind[w] === 2 || kind[w] === 3).length > 1;
    for (const w of three) {
      const k = `${w}:${sleeve}`; let id = seen.get(k);
      if (id === undefined) { const p = V(body.q, w), v = sleeve ? along(w) : p.y, u = sleeve ? p.z : p.x + p.z; id = coat.add(p.toArray(), V(body.nor, w).toArray(), u / 0.34, v / STITCH, first[w]); seen.set(k, id); }
      coat.ix.push(id);
    }
  }

  const trim = build(), bone = (s: string) => nameOf.indexOf(`Bip01_${s}`);
  const trunk = [...body.near.keys()].filter((w) => kind[w] === 1 || kind[w] === 4);
  const AROUND = 36, middle = new Vector3(); let cn = 0;
  trunk.forEach((w) => { if (Math.abs(body.q[w * 3 + 1] - cutAt) < 0.05) { middle.add(V(body.q, w)); cn++; } }); middle.divideScalar(cn || 1);
  /** How far out the coat is at a height, in each direction. */
  const reach = (y: number, tall: number) => {
    const r = new Array<number>(AROUND).fill(0);
    trunk.forEach((w) => { if (Math.abs(body.q[w * 3 + 1] - y) > tall) return; const x = body.q[w * 3] - middle.x, z = body.q[w * 3 + 2] - middle.z, k = Math.round((Math.atan2(x, z) / (2 * Math.PI)) * AROUND + AROUND) % AROUND; r[k] = Math.max(r[k], Math.hypot(x, z)); });
    for (let i = 0; i < AROUND; i++) if (!r[i]) { let a = 1; while (a < AROUND && !r[(i + a) % AROUND]) a++; let b = 1; while (b < AROUND && !r[(i - b + AROUND) % AROUND]) b++; r[i] = (r[(i + a) % AROUND] * b + r[(i - b + AROUND) % AROUND] * a) / (a + b) || 0.17; }
    return r.map((_, i) => (r[(i + 1) % AROUND] + r[(i + AROUND - 1) % AROUND] + 2 * r[i]) / 4);
  };
  const ring = (into: typeof coat, rows: { y: number; r: number[]; w: (a: number) => [number, number][] }[], vAt: (y: number) => number) => {
    let last: number[] | null = null;
    rows.forEach(({ y, r, w }) => {
      const now = Array.from({ length: AROUND + 1 }, (_, i) => { const a = (i / AROUND) * 2 * Math.PI, d = r[i % AROUND]; return into.add([middle.x + Math.sin(a) * d, y, middle.z + Math.cos(a) * d], [Math.sin(a), 0.1, Math.cos(a)], (a * 0.17) / 0.34, vAt(y), w(a)); });
      if (last) for (let i = 0; i < AROUND; i++) into.ix.push(last[i], now[i], last[i + 1], last[i + 1], now[i], now[i + 1]);
      last = now;
    });
  };
  if (c.hem > 0.05) {
    // the skirt of the coat: from the waist over the hips, then hanging, each half going with its own leg
    const hipR = trunkReach(P, one, kind, middle, hips - 0.02, AROUND), start = reach(cutAt, 0.035), rows = Math.max(5, Math.round((cutAt - bottom) / 0.06)), L = bone('L_Thigh'), R = bone('R_Thigh'), pel = bone('Pelvis');
    ring(coat, Array.from({ length: rows + 1 }, (_, i) => {
      const y = i === 0 ? cutAt + 0.05 : cutAt + 0.012 - ((cutAt + 0.012 - bottom) * (i - 1)) / (rows - 1), k = Math.min(1, (cutAt - y) / Math.max(0.05, cutAt - hips)), low = Math.max(0, (hips - y) / Math.max(0.1, c.hem)), e = k * k * (3 - 2 * k);
      return { y, r: start.map((s, j) => { const a = (j / AROUND) * 2 * Math.PI; return (s + (i === 0 ? -0.012 : 0.003)) * (1 - e) + (Math.max(hipR[j], s * 0.88) + fat * 0.75) * e + low * (0.035 + (c.quilt ? 0 : 0.012 * Math.sin(a * 7))); }),
        w: (a: number): [number, number][] => { const leg = 0.8 * Math.min(1, Math.max(0, (hips + 0.03 - y) / 0.2)), left = 0.5 + 0.5 * Math.max(-1, Math.min(1, Math.sin(a) * 1.7)) * Math.sign(jointAtX); const back = i < 3 ? (3 - i) / 3 : 0; return [[pel, (1 - leg) * (1 - back)], [L, leg * left * (1 - back)], [R, leg * (1 - left) * (1 - back)], [bone('Spine'), back]]; } };
    }), (y) => y / STITCH);
  }
  if (c.belt || c.hem <= 0.05) { const y = c.belt ? cutAt + 0.008 : cutAt + 0.018, h = c.belt ? 0.024 : 0.022, r = reach(y, 0.035).map((q) => q + 0.007), w = (): [number, number][] => [[bone('Pelvis'), c.belt ? 0.5 : 0.8], [bone('Spine'), c.belt ? 0.5 : 0.2]]; ring(trim, [{ y: y + h, r: r.map((q) => q - 0.012), w }, { y: y + h, r, w }, { y: y - h, r, w }, { y: y - h, r: r.map((q) => q - 0.015), w }], (v) => v / STITCH); }
  // the front edge, from the collar down, with its buttons or zip
  const front: { p: Vector3; w: number }[] = [];
  for (let y = top - 0.03; y > cutAt; y -= 0.03) { let best = -1, z = -9; trunk.forEach((w) => { if (Math.abs(body.q[w * 3 + 1] - y) < 0.03 && Math.abs(body.q[w * 3]) < 0.035 && body.q[w * 3 + 2] > z) { z = body.q[w * 3 + 2]; best = w; } }); if (best >= 0) front.push({ p: new Vector3(0, y, z), w: best }); }
  front.forEach((f, i) => { const a = front[Math.max(0, i - 1)].p.z, b = front[Math.min(front.length - 1, i + 1)].p.z; f.p.z = Math.max(f.p.z, (a + b) / 2); });
  front.forEach((f, i) => {
    const half = c.quilt ? 0.012 : 0.007, z = f.p.z + 0.005, a = trim.add([-half, f.p.y, z], [-0.3, 0, 1], 0, f.p.y / STITCH, first[f.w]), b = trim.add([half, f.p.y, z], [0.3, 0, 1], 0.1, f.p.y / STITCH, first[f.w]);
    if (i) trim.ix.push(a - 2, a, b - 2, b - 2, a, b);
    if (!c.quilt && i % 4 === 2) { const o = trim.add([0.03, f.p.y, z + 0.004], [0, 0, 1], 0, 0, first[f.w]), rim = Array.from({ length: 10 }, (_, k) => trim.add([0.03 + Math.cos(k * 0.6283) * 0.012, f.p.y + Math.sin(k * 0.6283) * 0.012, z + 0.002], [Math.cos(k * 0.6283), Math.sin(k * 0.6283), 1], 0, 0, first[f.w])); rim.forEach((q, k) => trim.ix.push(o, q, rim[(k + 1) % 10])); }
  });

  const hand = surface(handTris, 0, () => 0.0035), gloves = build(), g2 = new Map<number, number>();
  handTris.forEach((w) => { let id = g2.get(w); if (id === undefined) { id = gloves.add(V(hand.q, w).toArray(), V(hand.nor, w).toArray(), 0, 0, first[w]); g2.set(w, id); } gloves.ix.push(id); });
  const left = g.clone(); left.setIndex(stay); left.clearGroups();
  return { coat: coat.done(), trim: trim.done(), gloves: gloves.done(), left };
}
/** +1: the figures face +z with their left at +x. */
const jointAtX = 1;
/** The hips and the tops of the thighs, as wide as they are in each direction. */
function trunkReach(P: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }, one: Int32Array, kind: Uint8Array, mid: Vector3, y: number, around: number) {
  const r = new Array<number>(around).fill(0.12);
  for (let i = 0; i < P.count; i++) { const k = kind[one[i]]; if ((k !== 1 && k !== 4) || Math.abs(P.getY(i) - y) > 0.1) continue; const x = P.getX(i) - mid.x, z = P.getZ(i) - mid.z, j = Math.round((Math.atan2(x, z) / (2 * Math.PI)) * around + around) % around; r[j] = Math.max(r[j], Math.hypot(x, z)); }
  for (let s = 0; s < 3; s++) { const q = [...r]; for (let i = 0; i < around; i++) r[i] = Math.max(q[i], (q[(i + 1) % around] + q[(i + around - 1) % around]) / 2); }
  return r;
}

/** Puts a coat and gloves on a figure. */
export function putOn(body: { traverse(f: (o: never) => void): void }, c: Coat) {
  let skin: SkinnedMesh | null = null;
  body.traverse(((o: SkinnedMesh) => { if (o.isSkinnedMesh && /_body/i.test((o.material as Material).name)) skin = o; }) as never);
  const m = skin as SkinnedMesh | null; if (!m || !m.geometry.index) return;
  const by = cuts.get(m.geometry) ?? new Map<string, Cut>(); cuts.set(m.geometry, by);
  const key = `${c.quilt}:${c.hem}:${c.belt}`, made2 = by.get(key) ?? cut(m, c); by.set(key, made2);
  const wear = (g: BufferGeometry, mat: Material) => { const s = new SkinnedMesh(g, mat); s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale); m.parent!.add(s); s.bind(m.skeleton, m.bindMatrix); };
  wear(made2.coat, coatStuff(c)); wear(made2.trim, leather(c.belt ? '#2a211c' : c.quilt ? '#17181a' : '#241f1d')); wear(made2.gloves, leather(c.gloves));
  m.geometry = made2.left;
}

/** The city's businesses (places.ts), each kind a building of its own: a coffee pavilion, a burger house with its arches on the roof, a
 *  chicken shop under a striped tower, a vaulted supermarket, a small pharmacy, a bank with columns, a gym in a sawtooth hall, a hotel, a
 *  bookshop in a gabled house, and petrol stations. All but the last can be walked into, up to a counter with somebody behind it. */
import { CylinderGeometry, type Material, MeshStandardMaterial, Shape, SphereGeometry, Vector2 } from 'three';
import { Attendant } from './Citizens';
import { street, under } from './cityLook';
import { M } from './finishes';
import { SlidingDoor, snowMat } from './Garden';
import { Built, glazing, type Hole, type Kit, Nearby, pattern, shown, windows } from './kit';
import { Lamp } from './Lamps';
import { GROUND, into, outOf } from './layout';
import { BRICK, brick, planks } from './photo';
import { FITTINGS, FORMS, ISLANDS, type Kind, type Place, PLACES, WALL } from './places';
import { abroad } from './pose';
import { arches, coffeeDisc, kfcSign, menuBoard, stripes } from './shopSigns';

const G = GROUND, std = (color: string, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const white = street('#efede8', 0.8), stone = street('#cfc4ae', 0.9), char = street('#2b2d30', 0.6, 0.2), grey = street('#5b5e62', 0.8), red = street('#b1121f', 0.5), green = street('#0d5f3f', 0.6), yellow = street('#e0a81c', 0.5), teal = street('#0f6f66', 0.5), bronze = street('#7d5a34', 0.4, 0.6), roofRed = street('#7a2f22', 0.8);
const ribbed = under(new MeshStandardMaterial({ color: '#33363a', roughness: 0.55, metalness: 0.4, map: pattern(64, 16, (g) => { const l = g.createLinearGradient(0, 0, 64, 0); [0, 0.45, 0.5, 0.95].forEach((v, i) => l.addColorStop(v, i % 2 ? '#fff' : i ? '#8a8a8a' : '#fff')); g.fillStyle = l; g.fillRect(0, 0, 64, 16); }) }), '#6a6e74');
const rooms = windows(8, 7, '#d8cfbf', '#3f5563', [0.14, 0.12, 0.72, 0.7]);
const goods = ['#b9322c', '#d9992b', '#2f7a4d', '#2b5f9e', '#e7e2d6', '#7b4a86'].map((c) => std(c, 0.6)), cream = std('#e9e3d7', 0.9), warmWall = std('#7c6550', 0.9), tan = std('#b98d5c', 0.7), pads = std('#22262b', 0.8), belt = std('#101113', 0.9);

interface Look { wall: Material; u?: number; inner: Material; floor: Material; counter: Material; holes: Hole[]; sides?: Hole[]; back?: Material }
/** Walls, floor, ceiling, glass and the counter, by the kind's own measure. */
function shell(k: Kit, kind: Kind, o: Look) {
  const { w, d, h, door, at, counter: c } = FORMS[kind], high = Math.min(h - 0.4, 4.6), way: Hole = { at, width: door, height: 2.5 }, u = o.u ?? 0;
  const lift = (q: Hole): Hole => ({ ...q, height: q.height + 0.05, sill: q.sill === undefined ? undefined : q.sill + 0.05 });
  k.wall(0.03, -w / 2, w / 2, G - 0.05, h, 0.06, o.wall, [way, ...o.holes].map(lift), false, u, false);
  for (const s of [-1, 1]) k.wall(s * (w / 2 - 0.03), 0, d, G - 0.05, h, 0.06, o.wall, (o.sides ?? []).map(lift), true, u, false);
  k.box([0, G + h / 2, d - 0.03], [w, h, 0.06], o.wall, u);
  k.inside(() => {
    k.box([0, G - 0.01, d / 2], [w - 0.1, 0.05, d - 0.1], o.floor, 1.4); k.box([0, G + high + 0.03, d / 2], [w - 0.1, 0.06, d - 0.1], M.ceiling);
    k.wall(WALL / 2 + 0.03, -w / 2 + 0.06, w / 2 - 0.06, G, high, WALL - 0.06, o.inner, [way, ...o.holes]); for (const s of [-1, 1]) k.wall(s * (w / 2 - WALL / 2 - 0.03), 0.1, d - 0.1, G, high, WALL - 0.06, o.inner, o.sides ?? [], true);
    k.box([0, G + high / 2, d - 0.15], [w - 0.2, high, 0.12], o.back ?? o.inner, 1.2);
    k.box([0, G + 0.52, c + 0.32], [w - WALL * 2, 1.04, 0.6], o.counter, 1); k.box([0, G + 1.06, c + 0.32], [w - WALL * 2, 0.05, 0.7], M.paleStone, 1.2);
    k.box([at + 0.9, G + 1.3, c + 0.36], [0.36, 0.27, 0.03], M.black, 0, [-0.2, 0, 0]); k.box([at + 0.9, G + 1.13, c + 0.4], [0.05, 0.14, 0.05], M.black);
    for (let x = -w / 2 + 1.8; x < w / 2 - 1; x += 2.6) k.box([x, G + high - 0.01, d / 2 - 0.3], [0.12, 0.03, d - 2.4], M.soft);
  });
  k.box([at, G + 0.01, -0.6], [door, 0.02, 1], M.black);
}
const slab = (k: Kit, w: number, d: number, y: number, over: number, mat: Material, thick = 0.3) => { k.box([0, y + thick / 2, d / 2], [w + over * 2, thick, d + over * 2], mat); k.box([0, y + thick + 0.07, d / 2], [w + over * 2 - 0.16, 0.14, d + over * 2 - 0.16], snowMat); };
const table = (k: Kit, x: number, z: number, top: Material, seat: Material, across = false) => {
  k.rod([x, G + 0.37, z], 0.03, 0.74, M.black); k.rod([x, G + 0.02, z], 0.22, 0.02, M.black); if (across) k.box([x, G + 0.75, z], [0.75, 0.04, 1.5], top); else k.rod([x, G + 0.75, z], 0.38, 0.03, top, 0.38, 32);
  for (const s of [-1, 1]) if (across) { k.box([x, G + 0.45, z + s * 0.62], [0.5, 0.06, 0.4], seat); } else { k.rod([x + s * 0.62, G + 0.46, z], 0.18, 0.05, seat); k.rod([x + s * 0.62, G + 0.22, z], 0.02, 0.45, M.black); }
};
const booth = (k: Kit, x: number, z: number, seat: Material) => { k.box([x, G + 0.74, z], [1.1, 0.05, 0.72], M.oak, 1); k.box([x, G + 0.37, z], [0.08, 0.74, 0.3], M.black); for (const s of [-1, 1]) { k.box([x + s * 0.8, G + 0.23, z], [0.42, 0.46, 0.78], seat); k.box([x + s * 0.98, G + 0.66, z], [0.1, 0.5, 0.78], seat); } };
/** Shelves on both sides, `long` along z, full of small coloured things. */
const shelves = (k: Kit, x: number, z: number, w: number, d: number, h: number, seed: number, small = 0.22) => {
  k.box([x, G + h / 2, z], [0.06, h, d], M.steel); let r = seed * 7919 + 13; const next = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let y = 0.12; y < h - 0.1; y += 0.42) { k.box([x, G + y, z], [w, 0.03, d], cream); for (const s of [-1, 1]) for (let a = -d / 2 + 0.05; a < d / 2 - 0.1;) { const l = small * (2 + next() * 3), t = 0.18 + next() * 0.17; k.box([x + s * w * 0.27, G + y + 0.02 + t / 2, z + a + l / 2], [w * 0.36, t, Math.min(l, d / 2 - a) - 0.03], goods[Math.floor(next() * 6)]); a += l; } }
};
const wide = (at: number, width: number, height: number, sill = 0.35): Hole => ({ at, width, height, sill });

const DRAW: Record<Kind, (k: Kit, p: Place) => void> = {
  coffee(k) {
    const { w, d, h } = FORMS.coffee;
    shell(k, 'coffee', { wall: planks, u: 1.3, inner: warmWall, floor: M.oak, counter: M.walnut, back: M.slats, holes: [wide(2.2, 7.4, 3.5, 0.3)], sides: [wide(3, 4.6, 3.5, 0.3)] });
    slab(k, w, d, h - 0.05, 1.7, char); for (const x of [-7.4, -2.5, 2.5, 7.4]) k.box([x, G + h / 2, -1.45], [0.14, h, 0.14], planks, 1, [0.05, 0, 0]);
    k.box([0, G + h - 0.3, -1.5], [w + 3, 0.4, 0.1], green); k.text('STARBUCKS', '#ffffff', [0, G + h + 1.05, 1.2], 1.2, Math.PI, 14); k.box([0, G + h + 0.45, 1.3], [6.8, 0.08, 0.1], M.black);
    // the round sign on its own post
    k.box([w / 2 + 1, G + 3, -1.6], [0.3, 6, 0.3], char); k.add(new CylinderGeometry(1.15, 1.15, 0.3, 48), green, [w / 2 + 1, G + 6.4, -1.6], [Math.PI / 2, 0, 0]);
    for (const s of [0, 1]) k.sheet([w / 2 + 1, G + 6.4, -1.6 + (s ? 0.16 : -0.16)], [2.2, 2.2], shown(coffeeDisc()), [0, s ? 0 : Math.PI, 0]);
    k.inside(() => { for (const [x, z] of FITTINGS.coffee) table(k, x, z, M.paleStone, green); k.sheet([0, G + 2.9, d - 0.24], [6.4, 1.2], shown(menuBoard(0), false), [0, Math.PI, 0]); k.box([1.8, G + 1.35, d - 0.7], [0.7, 0.5, 0.45], M.steel); k.box([3, G + 1.35, d - 0.7], [0.7, 0.5, 0.45], M.black); k.box([1.6, G + 0.55, d - 0.65], [7, 1.1, 0.6], M.walnut, 1); });
  },
  burger(k) {
    const { w, d, h, at } = FORMS.burger;
    shell(k, 'burger', { wall: grey, inner: cream, floor: M.paleStone, counter: std('#8f1d1d', 0.5), holes: [wide(-3.6, 9, 3, 0.4)], sides: [wide(3.4, 4.6, 3, 0.4)] });
    slab(k, w, d, h - 0.05, 0.5, char, 0.5); k.box([-3.6, G + 4, -0.12], [w - 7.6, 1.2, 0.3], red); k.text('McDonald’s', '#ffffff', [-3.6, G + 4.03, -0.29], 0.95, Math.PI, 0);
    k.box([at, G + 3.1, -0.9], [4.2, 6.2, 0.5], yellow); k.box([at, G + 1.4, -0.9], [2.7, 2.9, 0.54], M.black); k.box([at, G + 1.4, -0.35], [2.7, 2.9, 0.75], grey);
    for (let i = 0; i < 6; i++) k.sheet([-3.6, G + h + 1.9, 2 + i * 0.05], [4.2, 3.7], shown(arches()), [0, i % 2 ? 0 : Math.PI, 0]);
    // the window to drive past, under its own roof
    k.box([w / 2 + 2, G + 3.3, 5], [4.2, 0.3, 5.4], red); k.box([w / 2 + 2, G + 3.52, 5], [4, 0.14, 5.2], snowMat); k.box([w / 2 + 3.9, G + 1.6, 7.4], [0.2, 3.3, 0.2], char); k.box([w / 2 + 3.9, G + 1.6, 2.6], [0.2, 3.3, 0.2], char); k.box([w / 2 + 0.05, G + 1.7, 5], [0.1, 1.1, 1.5], M.black);
    k.inside(() => { for (const [x, z] of FITTINGS.burger) booth(k, x, z, goods[1]); k.sheet([0, G + 3.1, d - 0.24], [7.4, 1.4], shown(menuBoard(1), false), [0, Math.PI, 0]); k.box([0, G + 0.7, d - 0.7], [w - 2, 1.4, 0.7], M.steel); });
  },
  chicken(k) {
    const { w, d, h } = FORMS.chicken;
    shell(k, 'chicken', { wall: white, inner: cream, floor: M.darkStone, counter: std('#a30d24', 0.5), holes: [wide(-3.9, 4, 3.2, 0.4), wide(3.9, 4, 3.2, 0.4)], sides: [wide(3, 4, 3.2, 0.4)] });
    slab(k, w, d, h - 0.05, 0.3, red); k.box([0, G + 4.1, -0.5], [w + 0.4, 0.24, 1.2], red); k.box([0, G + 4.27, -0.5], [w + 0.3, 0.12, 1.1], snowMat);
    // the striped tower on the corner, with a bucket on top
    const x = -w / 2 - 0.6; k.box([x, G + 4.6, 1.2], [2.6, 9.2, 2.6], white); for (const s of [-0.9, 0, 0.9]) for (const z of [-0.12, 2.52]) k.box([x + s, G + 4.6, z], [0.45, 9.2, 0.03], red); for (const s of [-1, 1]) for (const z of [0.3, 1.2, 2.1]) k.box([x + s * 1.32, G + 4.6, z], [0.03, 9.2, 0.45], red);
    const pail = new CylinderGeometry(1.75, 1.3, 2.6, 40); k.add(pail, shown(stripes(), false), [x, G + 10.7, 1.2]); k.rod([x, G + 12.05, 1.2], 1.85, 0.16, white, 1.85, 40); for (let i = 0; i < 9; i++) k.add(new SphereGeometry(0.55, 14, 10), tan, [x + Math.cos(i * 2.4) * (i ? 1 : 0), G + 12.35 + (i % 3) * 0.1, 1.2 + Math.sin(i * 2.4) * (i ? 1 : 0)]);
    k.box([1, G + 5.4, -0.06], [4.9, 1.75, 0.1], M.black); k.sheet([1, G + 5.4, -0.13], [4.4, 1.6], shown(kfcSign(), false), [0, Math.PI, 0]);
    k.inside(() => { for (const [a, z] of FITTINGS.chicken) table(k, a, z, M.paleStone, goods[0], true); k.sheet([0, G + 3.1, d - 0.24], [7, 1.3], shown(menuBoard(2), false), [0, Math.PI, 0]); k.box([0, G + 0.7, d - 0.7], [w - 2, 1.4, 0.7], M.steel); });
  },
  market(k) {
    const { w, d, h, at } = FORMS.market;
    shell(k, 'market', { wall: white, inner: cream, floor: M.floor, counter: goods[4], holes: [wide(3.4, 16.4, 3.8, 0.3)], sides: [] });
    // a vault from end to end
    const lid = new Shape(); lid.moveTo(-d / 2 - 0.6, 0); lid.quadraticCurveTo(0, 7, d / 2 + 0.6, 0); lid.lineTo(-d / 2 - 0.6, 0); k.cut(lid, w + 1, teal, [-w / 2 - 0.5, G + h - 0.1, d / 2], [0, Math.PI / 2, 0]);
    const cover = new Shape(); cover.moveTo(-d / 2 - 0.2, 0.25); cover.quadraticCurveTo(0, 7.3, d / 2 + 0.2, 0.25); cover.lineTo(d / 2 - 0.4, 0.2); cover.quadraticCurveTo(0, 6.9, -d / 2 + 0.4, 0.2); k.cut(cover, w + 0.7, snowMat, [-w / 2 - 0.35, G + h - 0.1, d / 2], [0, Math.PI / 2, 0]);
    k.box([0, G + 5.3, -0.4], [w + 0.6, 1.9, 0.6], red); k.text('KORZINKA', '#ffffff', [2.4, G + 5.32, -0.72], 1.6, Math.PI, 10); k.box([at, G + 4.1, -1.6], [6, 0.2, 3], red); k.box([at, G + 4.26, -1.6], [5.9, 0.12, 2.9], snowMat); for (const s of [-1, 1]) k.box([at + s * 2.8, G + 2, -2.9], [0.16, 4, 0.16], white);
    for (let i = 0; i < 5; i++) { const x = 6 + i * 0.32; k.box([x, G + 0.72, -1.1], [0.5, 0.5, 0.86], M.steel); k.box([x, G + 1.02, -1.56], [0.56, 0.05, 0.05], red); }
    k.inside(() => { FITTINGS.market.forEach(([x, z, a, b], i) => shelves(k, x, z, a, b, 2, i + 1)); for (let i = 0; i < 7; i++) { const x = -5 + i * 2.6; k.box([x, G + 1.1, d - 0.7], [2.4, 2.2, 0.8], M.black); k.box([x, G + 1.15, d - 1.12], [2.2, 1.9, 0.02], M.frosted); } k.box([-9.6, G + 0.5, 9.5], [1.2, 1, 3], M.oak, 1); for (let i = 0; i < 22; i++) k.add(new SphereGeometry(0.11, 10, 8), goods[[0, 1, 2][i % 3]], [-9.9 + (i % 4) * 0.22, G + 1.06, 8.2 + Math.floor(i / 4) * 0.45]); });
  },
  pharmacy(k, p) {
    const { w, d, h } = FORMS.pharmacy;
    shell(k, 'pharmacy', { wall: white, inner: white, floor: M.paleStone, counter: goods[4], holes: [wide(-1.9, 3.8, 2.7, 0.5)] });
    const gable = new Shape([new Vector2(-w / 2 - 0.5, 0), new Vector2(w / 2 + 0.5, 0), new Vector2(0, 2.7)]); k.cut(gable, d + 0.8, white, [0, G + h - 0.05, -0.4]);
    for (const s of [-1, 1]) k.box([s * (w / 4 + 0.27), G + h + 1.42, d / 2], [Math.hypot(w / 2 + 0.5, 2.7) + 0.2, 0.16, d + 1.2], snowMat, 0, [0, 0, -s * Math.atan2(2.7, w / 2 + 0.5)]);
    k.box([0, G + 3.45, -0.12], [w, 0.85, 0.24], green); k.text(p.name.toUpperCase(), '#ffffff', [0, G + 3.47, -0.26], 0.72);
    for (const [a, b] of [[1.5, 0.5], [0.5, 1.5]]) { k.box([0, G + h + 1.05, -0.5], [a, b, 0.2], M.free); k.box([w / 2 + 0.75, G + 3.2, -0.5], [0.14, b * 0.8, a * 0.8], M.free); } k.box([w / 2 + 0.35, G + 3.2, -0.5], [0.7, 0.06, 0.06], M.black);
    k.inside(() => { shelves(k, -2.4, 2.4, 0.5, 1.6, 1.5, 3, 0.12); for (const x of [-3, -1, 1, 3]) shelves(k, x, d - 0.55, 1.8, 0.5, 2.6, 5 + x, 0.12); });
  },
  bank(k, p) {
    const { w, d } = FORMS.bank;
    shell(k, 'bank', { wall: stone, inner: cream, floor: M.floor, counter: M.darkStone, back: M.walnut, holes: [wide(-5.2, 2, 4.2, 0.9), wide(5.2, 2, 4.2, 0.9)], sides: [wide(3.4, 2, 4.2, 0.9)] });
    for (let i = 0; i < 6; i++) { const x = -6.9 + i * 2.76; k.rod([x, G + 3.3, -1.5], 0.42, 6.2, stone, 0.35, 28); k.box([x, G + 0.16, -1.5], [1.1, 0.34, 1.1], stone); k.box([x, G + 6.5, -1.5], [1.05, 0.26, 1.05], stone); }
    k.box([0, G + 7.3, -0.8], [w + 0.6, 1.4, 2.6], stone); k.box([0, G + 8.1, d / 2 - 0.9], [w + 1.2, 0.26, d + 2.6], stone); k.box([0, G + 8.75, d / 2], [w - 2, 1.1, d - 2], stone); k.box([0, G + 9.4, d / 2], [w - 1.6, 0.2, d - 1.6], stone); k.box([0, G + 9.55, d / 2], [w - 1.8, 0.12, d - 1.8], snowMat); k.box([0, G + 8.3, d / 2 - 0.9], [w + 1, 0.12, d + 2.4], snowMat);
    k.text(p.name.toUpperCase(), '#4a3418', [0, G + 7.3, -2.12], 1.05); k.box([0, G + 1.35, -0.02], [3, 2.75, 0.1], bronze); 
    // cash machines by the door
    for (const s of [-1, 1]) { k.box([s * 2.6, G + 1.15, -0.2], [0.9, 2.1, 0.5], char); k.box([s * 2.6, G + 1.5, -0.46], [0.5, 0.36, 0.03], M.soft); k.box([s * 2.6, G + 1.1, -0.48], [0.5, 0.14, 0.1], M.steel); }
    k.inside(() => { for (const [x, z] of FITTINGS.bank) { k.box([x, G + 0.24, z], [2.4, 0.42, 0.8], pads); k.box([x, G + 0.62, z + 0.32], [2.4, 0.5, 0.16], pads); } for (let x = -7; x < 8; x += 2) k.sheet([x, G + 1.6, FORMS.bank.counter + 0.32], [1.9, 1], glazing, [0, 0, 0]); k.text(p.name, '#d9b06a', [0, G + 3.5, d - 0.24], 0.7); });
  },
  gym(k) {
    const { w, d, h } = FORMS.gym;
    shell(k, 'gym', { wall: ribbed, u: 1, inner: std('#3a3d41', 0.9), floor: belt, counter: goods[1], holes: [wide(-3, 13, 4, 0.2)] });
    // a sawtooth roof, glass on its steep sides
    for (let i = 0; i < 4; i++) { const a = w / 4, x = -w / 2 + i * a, tooth = new Shape([new Vector2(0, 0), new Vector2(a, 0), new Vector2(0, 2.4)]); k.cut(tooth, d, ribbed, [x, G + h - 0.06, 0]); k.box([x + a / 2, G + h + 1.2, d / 2], [Math.hypot(a, 2.4), 0.14, d + 0.1], snowMat, 0, [0, 0, -Math.atan2(2.4, a)]); k.box([x - 0.03, G + h + 1.1, d / 2], [0.05, 2, d - 0.6], M.frosted); }
    k.box([0, G + 5.4, -0.08], [w, 0.3, 0.12], yellow); k.text('IRON GYM', '#f0b92a', [-3, G + 6.2, -0.05], 1.3, Math.PI, 12); k.box([6.6, G + 1.5, -0.5], [2.9, 3.1, 0.14], yellow); k.box([6.6, G + 1.3, -0.52], [2.2, 2.7, 0.2], M.black);
    k.inside(() => {
      FITTINGS.gym.slice(0, 4).forEach(([x, z]) => { k.box([x, G + 0.12, z], [0.8, 0.16, 1.9], belt); for (const s of [-1, 1]) k.box([x + s * 0.38, G + 0.65, z - 0.75], [0.06, 1.1, 0.06], M.steel); k.box([x, G + 1.22, z - 0.78], [0.8, 0.3, 0.08], M.black, 0, [0.3, 0, 0]); k.box([x, G + 1.24, z - 0.72], [0.5, 0.18, 0.02], M.soft, 0, [0.3, 0, 0]); });
      FITTINGS.gym.slice(4, 6).forEach(([x, z]) => { k.box([x, G + 0.42, z], [0.36, 0.12, 1.5], pads); k.box([x, G + 0.2, z], [0.1, 0.4, 1.2], M.steel); for (const s of [-1, 1]) k.box([x + s * 0.5, G + 0.6, z + 0.5], [0.06, 1.2, 0.06], M.steel); k.add(new CylinderGeometry(0.018, 0.018, 1.9, 10), M.steel, [x, G + 1.2, z + 0.44], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) k.add(new CylinderGeometry(0.23, 0.23, 0.09, 24), M.black, [x + s * 0.8, G + 1.2, z + 0.44], [0, 0, Math.PI / 2]); });
      const [x, z] = FITTINGS.gym[6]; k.box([x, G + 0.7, z], [0.7, 0.06, 1.8], M.steel); k.box([x, G + 0.35, z], [0.7, 0.06, 1.8], M.steel); for (let i = 0; i < 6; i++) for (const y of [0.45, 0.8]) for (const s of [-0.12, 0.12]) k.add(new SphereGeometry(0.075, 10, 8), M.black, [x + s, G + y, z - 0.75 + i * 0.3]);
      k.sheet([-2, G + 2.2, d - 0.23], [12, 2.6], M.steel, [0, Math.PI, 0]);
    });
  },
  hotel(k, p) {
    const { w, d, h, at } = FORMS.hotel;
    // the ground floor, and the rooms over it
    const base = 5.2;
    shell(k, 'hotel', { wall: stone, inner: warmWall, floor: M.floor, counter: M.walnut, back: M.slats, holes: [wide(-7.2, 7.6, 3.8, 0.3), wide(7.2, 7.6, 3.8, 0.3)] });
    k.box([0, G + (base + h) / 2, d / 2], [w + 0.5, h - base, d + 0.5], rooms, 25.6);
    for (let y = base + 1.4; y < h - 1; y += 3.2) for (let i = 0; i < 8; i++) { const x = -w / 2 + (i + 0.5) * (w / 8); if ((i + Math.round(y)) % 2) continue; k.box([x, G + y - 0.9, -0.75], [2.6, 0.14, 1.1], stone); k.box([x, G + y - 0.4, -1.25], [2.6, 0.9, 0.04], glazing); k.box([x, G + y + 0.06, -1.25], [2.6, 0.05, 0.07], M.steel); }
    k.box([0, G + base - 0.1, d / 2], [w + 1.2, 0.4, d + 1.2], stone); k.box([0, G + h + 0.2, d / 2], [w + 1, 0.4, d + 1], stone); k.box([0, G + h + 0.46, d / 2], [w + 0.8, 0.14, d + 0.8], snowMat); k.box([3, G + h + 1.6, d / 2], [8, 2.4, 6], stone);
    k.text(p.name.toUpperCase(), '#ffe9c4', [0, G + h + 1.7, 0.4], 2.1); k.box([at, G + 4.1, -2.6], [8, 0.3, 5], char); k.box([at, G + 4.32, -2.6], [7.8, 0.14, 4.8], snowMat); k.box([at, G + 3.93, -2.6], [7, 0.02, 0.1], M.warm); k.box([at, G + 3.93, -4.2], [7, 0.02, 0.1], M.warm); for (const s of [-1, 1]) k.rod([at + s * 3.6, G + 2, -4.6], 0.16, 4, bronze); k.text(p.name, '#ffe9c4', [at, G + 4.62, -5.05], 0.6);
    k.box([at, G + 0.012, -2.8], [2.4, 0.02, 4.4], std('#7c1a22', 0.95));
    k.inside(() => { for (const [x, z] of FITTINGS.hotel) { k.box([x, G + 0.26, z], [2.4, 0.4, 0.86], tan); k.box([x, G + 0.66, z + (z > 4 ? 0.34 : -0.34)], [2.4, 0.5, 0.16], tan); } for (const s of [-1, 1]) { k.box([s * 6.4, G + 0.012, 4.4], [4.4, 0.014, 3.4], M.fabric); k.rod([s * 6.4, G + 0.4, 4.4], 0.42, 0.04, M.walnut); k.rod([s * 6.4, G + 0.2, 4.4], 0.04, 0.4, M.black); } for (let i = 0; i < 28; i++) k.add(new SphereGeometry(0.05, 8, 6), M.warm, [Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.22), G + 3.4 + (i % 5) * 0.16, 4 + Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.22)]); for (let i = 0; i < 5; i++) k.box([-6 + i * 3, G + 2.4, d - 0.22], [1.2, 1.6, 0.04], M.warm); });
  },
  books(k) {
    const { w, d, h } = FORMS.books;
    shell(k, 'books', { wall: brick, u: BRICK, inner: cream, floor: M.oak, counter: M.oak, holes: [wide(2, 5, 2.9, 0.6)] });
    const gable = new Shape(); const s = [-w / 2, -w / 2, -w / 2 + 1.4, -w / 2 + 1.4, -w / 2 + 2.9, -w / 2 + 2.9, -1.1, -1.1], y = [0, 1.1, 1.1, 2.2, 2.2, 3.3, 3.3, 4.4]; gable.moveTo(s[0], y[0]); for (let i = 1; i < 8; i++) gable.lineTo(s[i], y[i]); for (let i = 7; i >= 0; i--) gable.lineTo(-s[i], y[i]); gable.closePath();
    for (const z of [0, d - 0.4]) k.cut(gable, 0.4, brick, [0, G + h - 0.06, z], undefined, BRICK); s.slice(1).forEach((x, i) => { if (i % 2 === 0) for (const m of [-1, 1]) k.box([m * (x + 0.7), G + h + y[i + 1], 0.2], [1.5, 0.14, 0.56], snowMat); });
    for (const m of [-1, 1]) k.box([m * w / 4, G + h + 1.9, d / 2], [Math.hypot(w / 2, 4) + 0.1, 0.2, d - 0.8], roofRed, 0, [0, 0, -m * Math.atan2(4, w / 2)]); for (const m of [-1, 1]) k.box([m * w / 4, G + h + 2.06, d / 2], [Math.hypot(w / 2, 4), 0.12, d - 0.9], snowMat, 0, [0, 0, -m * Math.atan2(4, w / 2)]);
    for (const x of [-3.4, 0, 3.4]) { k.box([x, G + 5.6, -0.04], [1.5, 2.1, 0.12], white); k.box([x, G + 5.6, -0.07], [1.24, 1.84, 0.12], M.black); k.box([x, G + 5.6, -0.1], [0.06, 1.84, 0.1], white); k.box([x, G + 5.6, -0.1], [1.24, 0.06, 0.1], white); }
    k.box([0, G + 3.75, -0.1], [w - 0.4, 0.8, 0.2], std('#14323a', 0.6)); k.text('ASAXIY BOOKS', '#f1dfb8', [0, G + 3.77, -0.21], 0.72); k.box([2, G + 3.12, -0.7], [5.4, 0.08, 1.5], std('#8a2a26', 0.8), 0, [0.35, 0, 0]);
    k.inside(() => { FITTINGS.books.forEach(([x, z, a, b], i) => { k.box([x, G + 0.75, z], [a, 0.06, b], M.oak, 1); k.box([x, G + 0.37, z], [a - 0.2, 0.74, b - 0.2], M.oak, 1); for (let n = 0; n < 9; n++) k.box([x - a / 2 + 0.2 + n * 0.25, G + 0.82 + (n % 3) * 0.02, z], [0.2, 0.08 + (n % 3) * 0.05, 0.3], goods[(n + i) % 6], 0, [0, (n % 4) * 0.1, 0]); }); for (const x of [-3.6, -1.2, 1.2, 3.6]) shelves(k, x, d - 0.45, 2.2, 0.4, 3.4, 9 + Math.round(x), 0.05); });
  },
  fuel(k, p) {
    const { w, d, h } = FORMS.fuel;
    k.box([0, G + h / 2, d / 2], [w, h, d], white); k.box([0, G + 1.5, -0.03], [w - 1, 2.6, 0.08], M.black); k.box([0, G + 1.5, -0.06], [w - 1.2, 2.4, 0.06], glazing); k.box([0, G + 1.5, -0.02], [w - 1.2, 2.3, 0.08], M.warm); slab(k, w, d, h, 0.3, red); k.text(p.name.toUpperCase(), '#c4141d', [0, G + 3.4, -0.05], 0.8);
    // the roof over the pumps
    k.box([0, G + 5.6, -7.4], [19, 0.9, 10], white); k.box([0, G + 5.6, -7.4], [19.1, 0.3, 10.1], red); k.box([0, G + 6.12, -7.4], [18.8, 0.16, 9.8], snowMat); for (const x of [-6, -2, 2, 6]) k.box([x, G + 5.13, -7.4], [0.9, 0.04, 6.5], M.soft); k.text(p.name.toUpperCase(), '#c4141d', [0, G + 5.88, -12.47], 0.5);
    k.box([0, G + 0.012, -7.4], [21, 0.03, 12.4], grey);
    for (const [x, z, a, b] of ISLANDS) { k.box([x, G + 0.1, z], [a, 0.2, b], white); k.box([x, G + 2.7, z], [0.4, 5.2, 0.4], char); for (const m of [-1.4, 1.4]) { k.box([x, G + 1.05, z + m], [0.62, 1.8, 0.9], red); k.box([x, G + 1.6, z + m], [0.66, 0.4, 0.6], M.soft); k.box([x, G + 1.02, z + m], [0.7, 0.4, 0.5], M.black); } }
    // the prices
    k.box([-10.2, G + 2.8, -12], [2.2, 5.6, 0.4], white); k.box([-10.2, G + 5, -12], [2.24, 1.2, 0.44], red); for (const [i, t] of ['UNG', 'AI-95', '9 600', 'AI-92', '8 900'].entries()) for (const m of [0, Math.PI]) k.text(t, i ? '#1b1e22' : '#ffffff', [-10.2, G + 5 - i * 0.95, -12 + (m ? -0.24 : 0.24)], 0.62, m);
  },
};
const MAKE = PLACES.map((p) => (k: Kit) => DRAW[p.kind](k, p));
function Business({ of: p, n }: { of: Place; n: number }) {
  const f = FORMS[p.kind], who = outOf(p, { x: f.at, z: f.counter + 1.05 });
  return (
    <>
      <group position={[p.dx, 0, p.dz]} rotation-y={(p.turn * Math.PI) / 2}>
        <Built make={MAKE[n]} />
        {f.door > 0 && <SlidingDoor door={{ x: f.at, z: 0, width: f.door, height: 2.5 }} inside={0.2} who={() => into(p, abroad)} />}
        {f.door > 0 && <Lamp position={[0, 3, f.d / 2]} color="#fff0da" intensity={8} distance={12} />}
      </group>
      {f.door > 0 && <Nearby away={() => Math.hypot(abroad.x - who.x, abroad.z - who.z)} make={30} show={30}><Attendant who={n * 3 + 1} at={[who.x, who.z]} yaw={Math.PI + (p.turn * Math.PI) / 2} /></Nearby>}
    </>
  );
}
export const Businesses = () => <>{PLACES.map((p, n) => <Nearby key={p.id} away={() => Math.hypot(abroad.x - p.dx, abroad.z - p.dz)} make={280} show={p.kind === 'hotel' ? 330 : 260}><Business of={p} n={n} /></Nearby>)}</>;

/** The city's businesses (places.ts), each kind a building of its own: a coffee pavilion, a McDonald's and a hotel after real ones, a chicken
 *  shop under a striped tower, a supermarket, a pharmacy, a bank with columns, a gym in a sawtooth hall, a bookshop in a gabled house, and
 *  petrol stations. The walls are put up here; everything that stands in them is real (THINGS, drawn by props.tsx). All but the last can be
 *  walked into, up to a counter with somebody behind it. */
import { CylinderGeometry, type Material, MeshStandardMaterial, Shape, SphereGeometry, Vector2 } from 'three';
import { ASSETS } from './assets';
import { Attendant } from './Citizens';
import { street, under } from './cityLook';
import { M } from './finishes';
import { SlidingDoor, snowMat } from './Garden';
import { Built, glazing, type Hole, type Kit, Nearby, pattern, shown } from './kit';
import { Lamp } from './Lamps';
import { GROUND, into, outOf } from './layout';
import { BRICK, brick, planks } from './photo';
import { FORMS, isClosed, ISLANDS, type Kind, type Place, PLACES, type Thing, THINGS, WALL } from './places';
import { abroad } from './pose';
import { Things } from './props';
import { KorzinkaInterior } from './KorzinkaInterior';
import { closedSign, coffeeDisc, kfcSign, menuBoard, stripes } from './shopSigns';

const G = GROUND, std = (color: string, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const white = street('#efede8', 0.8), stone = street('#cfc4ae', 0.9), char = street('#2b2d30', 0.6, 0.2), grey = street('#5b5e62', 0.8), red = street('#b1121f', 0.5), green = street('#0d5f3f', 0.6), yellow = street('#e0a81c', 0.5), bronze = street('#7d5a34', 0.4, 0.6), roofRed = street('#7a2f22', 0.8);
const ribbed = under(new MeshStandardMaterial({ color: '#33363a', roughness: 0.55, metalness: 0.4, map: pattern(64, 16, (g) => { const l = g.createLinearGradient(0, 0, 64, 0); [0, 0.45, 0.5, 0.95].forEach((v, i) => l.addColorStop(v, i % 2 ? '#fff' : i ? '#8a8a8a' : '#fff')); g.fillStyle = l; g.fillRect(0, 0, 64, 16); }) }), '#6a6e74');
const cream = std('#e9e3d7', 0.9), warmWall = std('#7c6550', 0.9), tan = std('#b98d5c', 0.7), belt = std('#101113', 0.9), pale = std('#e7e2d6', 0.6), wine = std('#a30d24', 0.5), paper = street('#b99a6b', 0.95);

interface Look { wall: Material; u?: number; inner: Material; floor: Material; counter: Material | null; holes: Hole[]; sides?: Hole[]; back?: Material }
/** Walls, floor, ceiling, glass and the counter (unless something real is one), by the kind's own measure. */
function shell(k: Kit, kind: Kind, o: Look) {
  const { w, d, h, door, at, counter: c, room = d } = FORMS[kind], high = Math.min(h - 0.4, 4.6), way: Hole = { at, width: door, height: 2.5 }, u = o.u ?? 0;
  const lift = (q: Hole): Hole => ({ ...q, height: q.height + 0.05, sill: q.sill === undefined ? undefined : q.sill + 0.05 });
  k.wall(0.03, -w / 2, w / 2, G - 0.05, h, 0.06, o.wall, [way, ...o.holes].map(lift), false, u, false);
  for (const s of [-1, 1]) k.wall(s * (w / 2 - 0.03), 0, room, G - 0.05, h, 0.06, o.wall, (o.sides ?? []).map(lift), true, u, false);
  k.box([0, G + h / 2, room - 0.03], [w, h, 0.06], o.wall, u);
  // the frames of the big panes
  for (const q of o.holes) { const n = Math.max(1, Math.round(q.width / 2.2)), y = q.sill ?? 0; for (let i = 0; i <= n; i++) k.box([q.at - q.width / 2 + (i * q.width) / n, G + y + q.height / 2, 0.06], [0.07, q.height, 0.14], M.black); for (const e of [y, y + q.height]) k.box([q.at, G + e, 0.06], [q.width + 0.07, 0.07, 0.16], M.black); }
  k.inside(() => {
    k.box([0, G - 0.01, room / 2], [w - 0.1, 0.05, room - 0.1], o.floor, 1.4); k.box([0, G + high + 0.03, room / 2], [w - 0.1, 0.06, room - 0.1], M.ceiling);
    k.wall(WALL / 2 + 0.03, -w / 2 + 0.06, w / 2 - 0.06, G, high, WALL - 0.06, o.inner, [way, ...o.holes]); for (const s of [-1, 1]) k.wall(s * (w / 2 - WALL / 2 - 0.03), 0.1, room - 0.1, G, high, WALL - 0.06, o.inner, o.sides ?? [], true);
    k.box([0, G + high / 2, room - 0.15], [w - 0.2, high, 0.12], o.back ?? o.inner, 1.2);
    if (o.counter) {
      k.box([0, G + 0.52, c + 0.32], [w - WALL * 2, 1.04, 0.6], o.counter, 1); k.box([0, G + 1.06, c + 0.32], [w - WALL * 2, 0.05, 0.7], M.paleStone, 1.2);
      k.box([0, G + 0.06, c - 0.005], [w - WALL * 2, 0.12, 0.02], M.black);
    }
    for (let x = -w / 2 + 1.8; x < w / 2 - 1; x += 3.1) k.box([x, G + high - 0.01, Math.min(room, c + 4) / 2 - 0.3], [0.12, 0.03, Math.min(room, c + 4) - 2.4], M.soft);
  });
  k.box([at, G + 0.01, -0.6], [door, 0.02, 1], M.black);
}
/** A long low cupboard behind the counter, for the machines. */
const sideboard = (k: Kit, x0: number, x1: number, d: number, mat: Material) => { k.box([(x0 + x1) / 2, G + 0.5, d - 0.6], [x1 - x0, 1, 0.75], mat, 1); k.box([(x0 + x1) / 2, G + 1.03, d - 0.6], [x1 - x0 + 0.04, 0.05, 0.8], M.steel); };
const slab = (k: Kit, w: number, d: number, y: number, over: number, mat: Material, thick = 0.3) => { k.box([0, y + thick / 2, d / 2], [w + over * 2, thick, d + over * 2], mat); k.box([0, y + thick + 0.07, d / 2], [w + over * 2 - 0.16, 0.14, d + over * 2 - 0.16], snowMat); };
const wide = (at: number, width: number, height: number, sill = 0.35): Hole => ({ at, width, height, sill });

const DRAW: Record<Kind, (k: Kit, p: Place) => void> = {
  coffee(k) {
    const { w, d, h } = FORMS.coffee;
    shell(k, 'coffee', { wall: planks, u: 1.3, inner: warmWall, floor: M.oak, counter: M.walnut, back: M.slats, holes: [wide(3.2, 11.4, 3.9, 0.2), wide(-7.4, 3.2, 3.9, 0.2)], sides: [wide(4.4, 6.6, 3.9, 0.2)] });
    slab(k, w, d, h - 0.05, 1.7, char); for (const x of [-w / 2 - 1, -w / 6, w / 6 + 1, w / 2 + 1]) k.box([x, G + h / 2, -1.45], [0.16, h, 0.16], planks, 1, [0.05, 0, 0]);
    k.box([0, G + h - 0.3, -1.5], [w + 3, 0.4, 0.1], green); k.text('STARBUCKS', '#ffffff', [0, G + h + 1.1, 1.2], 1.6, Math.PI, 14); k.box([0, G + h + 0.4, 1.3], [9, 0.08, 0.1], M.black);
    // the round sign on its own post
    k.box([w / 2 + 1.4, G + 3, -1.6], [0.3, 6, 0.3], char); k.add(new CylinderGeometry(1.35, 1.35, 0.3, 48), green, [w / 2 + 1.4, G + 6.6, -1.6], [Math.PI / 2, 0, 0]);
    for (const s of [0, 1]) k.sheet([w / 2 + 1.4, G + 6.6, -1.6 + (s ? 0.16 : -0.16)], [2.6, 2.6], shown(coffeeDisc()), [0, s ? 0 : Math.PI, 0]);
    k.inside(() => { sideboard(k, -6, 6.4, d, M.walnut); k.box([0, G + 3.1, d - 0.26], [8.2, 1.6, 0.08], M.black); k.sheet([0, G + 3.1, d - 0.31], [8, 1.5], shown(menuBoard(0), false), [0, Math.PI, 0]); });
  },
  /** The house itself is the real one in Krasnodar; its ground floor to the street is opened up, and this stands behind. */
  burger(k) {
    const { w, counter: c, h } = FORMS.burger, high = h - 0.4;
    shell(k, 'burger', { wall: char, inner: cream, floor: M.paleStone, counter: null, holes: [wide(-5.2, 6.6, 3.1, 0.15), wide(5.2, 6.6, 3.1, 0.15)] });
    k.inside(() => { for (const s of [-1, 1]) { const x0 = 4.75, x1 = w / 2 - 0.3; k.box([(s * (x0 + x1)) / 2, G + high / 2, c + 0.6], [x1 - x0, high, 0.2], M.slats, 1.2); k.box([(s * (x0 + x1)) / 2, G + 2.1, c + 0.47], [2.1, 1.5, 0.06], M.black); k.sheet([(s * (x0 + x1)) / 2, G + 2.1, c + 0.43], [2, 1.4], shown(menuBoard(1), false), [0, Math.PI, 0]); } });
  },
  chicken(k) {
    const { w, d, h } = FORMS.chicken;
    shell(k, 'chicken', { wall: white, inner: cream, floor: M.darkStone, counter: wine, holes: [wide(-5.4, 7, 3.4, 0.2), wide(5.4, 7, 3.4, 0.2)], sides: [wide(4.6, 6.6, 3.4, 0.2)] });
    slab(k, w, d, h - 0.05, 0.3, red); k.box([0, G + 4.3, -0.6], [w + 0.4, 0.24, 1.5], red); k.box([0, G + 4.47, -0.6], [w + 0.3, 0.12, 1.4], snowMat);
    // the striped tower on the corner, with a bucket on top
    const x = -w / 2 - 0.6; k.box([x, G + 5, 1.2], [3, 10, 3], white); for (const s of [-1, 0, 1]) for (const z of [-0.32, 2.72]) k.box([x + s, G + 5, z], [0.5, 10, 0.03], red); for (const s of [-1, 1]) for (const z of [0.2, 1.2, 2.2]) k.box([x + s * 1.52, G + 5, z], [0.03, 10, 0.5], red);
    k.add(new CylinderGeometry(2, 1.5, 2.9, 40), shown(stripes(), false), [x, G + 11.6, 1.2]); k.rod([x, G + 13.1, 1.2], 2.1, 0.16, white, 2.1, 40); for (let i = 0; i < 12; i++) k.add(new SphereGeometry(0.62, 14, 10), tan, [x + Math.cos(i * 2.4) * (i ? 1.15 : 0), G + 13.4 + (i % 3) * 0.12, 1.2 + Math.sin(i * 2.4) * (i ? 1.15 : 0)]);
    k.box([1.5, G + 5.4, -0.1], [6, 1.6, 0.2], M.black); k.sheet([1.5, G + 5.4, -0.21], [4.4, 1.6], shown(kfcSign(), false), [0, Math.PI, 0]);
    k.inside(() => { sideboard(k, -5.8, 5.8, d, M.steel); k.box([0, G + 3.2, d - 0.26], [9.2, 1.75, 0.08], M.black); k.sheet([0, G + 3.2, d - 0.31], [9, 1.65], shown(menuBoard(2), false), [0, Math.PI, 0]); });
  },
  market(k, p) {
    const { w, d, h, at } = FORMS.market;
    shell(k, 'market', { wall: ribbed, u: 1, inner: cream, floor: M.floor, counter: null, holes: [wide(5.2, 26, 4.2, 0.15), wide(-16.4, 5.6, 4.2, 0.15)] });
    slab(k, w, d, h - 0.05, 0.25, char, 0.4); k.box([0, G + 6, -0.35], [w + 0.7, 2.3, 0.7], red); k.text('KORZINKA', '#ffffff', [2, G + 6, -0.73], 2.2, Math.PI, 10);
    k.box([at, G + 4.5, -2], [8, 0.24, 4], red); k.box([at, G + 4.7, -2], [7.9, 0.14, 3.9], snowMat); k.box([at, G + 4.37, -2], [6.4, 0.02, 0.12], M.warm); for (const s of [-1, 1]) k.box([at + s * 3.7, G + 2.2, -3.7], [0.18, 4.4, 0.18], M.steel);
    for (const [x, z] of [[-8, 9], [6, 12], [13, 18]]) { k.box([x, G + h + 1, z], [3.4, 1.4, 2.2], grey); k.box([x, G + h + 1.75, z], [3.3, 0.12, 2.1], snowMat); }
    if (isClosed(p)) {   // paper over the windows, boards over the door and the notice on them
      for (const [x, wide] of [[5.2, 25.9], [-16.4, 5.5]]) k.box([x, G + 2.25, 0.16], [wide, 4.15, 0.02], paper);
      k.box([at, G + 1.26, -0.05], [3.6, 2.52, 0.05], planks, 1);
      k.sheet([at, G + 1.45, -0.085], [2.9, 1.45], under(new MeshStandardMaterial({ map: closedSign(), roughness: 0.7 })), [0, Math.PI, 0]);
    }
  },
  pharmacy(k, p) {
    const { w, d, h } = FORMS.pharmacy;
    shell(k, 'pharmacy', { wall: white, inner: white, floor: M.paleStone, counter: pale, holes: [wide(-2.8, 7.4, 3, 0.2), wide(5.5, 2, 3, 0.2)] });
    const gable = new Shape([new Vector2(-w / 2 - 0.5, 0), new Vector2(w / 2 + 0.5, 0), new Vector2(0, 3.2)]); k.cut(gable, d + 0.8, white, [0, G + h - 0.05, -0.4]);
    for (const s of [-1, 1]) k.box([s * (w / 4 + 0.27), G + h + 1.68, d / 2], [Math.hypot(w / 2 + 0.5, 3.2) + 0.2, 0.16, d + 1.2], snowMat, 0, [0, 0, -s * Math.atan2(3.2, w / 2 + 0.5)]);
    k.box([0, G + 4, -0.14], [w, 1, 0.28], green); k.text(p.name.toUpperCase(), '#ffffff', [0, G + 4.02, -0.3], 0.9);
    for (const [a, b] of [[1.7, 0.56], [0.56, 1.7]]) { k.box([0, G + h + 1.3, -0.5], [a, b, 0.2], M.free); k.box([w / 2 + 0.8, G + 3.6, -0.5], [0.14, b * 0.8, a * 0.8], M.free); } k.box([w / 2 + 0.35, G + 3.6, -0.5], [0.8, 0.06, 0.06], M.black);
  },
  bank(k, p) {
    const { w, d, counter: c } = FORMS.bank;
    shell(k, 'bank', { wall: stone, inner: cream, floor: M.floor, counter: M.darkStone, back: M.walnut, holes: [wide(-7.6, 5, 4.2, 0.5), wide(7.6, 5, 4.2, 0.5)], sides: [wide(4.4, 4, 4.2, 0.5)] });
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 4.4 + (i > 2 ? 0.5 : -0.5); k.rod([x, G + 3.4, -2], 0.48, 6.4, stone, 0.4, 32); k.box([x, G + 0.16, -2], [1.25, 0.34, 1.25], stone); k.box([x, G + 6.7, -2], [1.2, 0.28, 1.2], stone); }
    k.box([0, G + 7.6, -1.1], [w + 0.6, 1.5, 3.4], stone); k.box([0, G + 8.45, d / 2 - 1.2], [w + 1.4, 0.28, d + 3.4], stone); k.box([0, G + 8.66, d / 2 - 1.2], [w + 1.2, 0.14, d + 3.2], snowMat); k.box([0, G + 9.3, d / 2], [w - 3, 1.3, d - 3], stone); k.box([0, G + 10.05, d / 2], [w - 2.6, 0.22, d - 2.6], stone); k.box([0, G + 10.22, d / 2], [w - 2.8, 0.14, d - 2.8], snowMat);
    k.text(p.name.toUpperCase(), '#4a3418', [0, G + 7.62, -2.82], 1.35); k.box([0, G + 1.4, -0.02], [3.4, 2.85, 0.1], bronze);
    k.inside(() => { for (let x = -11; x < 12; x += 2.2) k.sheet([x, G + 1.65, c + 0.32], [2.1, 1.1], glazing, [0, 0, 0]); k.text(p.name, '#d9b06a', [0, G + 3.5, d - 0.24], 0.9); });
  },
  gym(k) {
    const { w, d, h, at } = FORMS.gym;
    shell(k, 'gym', { wall: brick, u: BRICK, inner: std('#3a3d41', 0.9), floor: belt, counter: M.darkStone, holes: [wide(-4.6, 19, 4, 0.2), wide(13, 3, 4, 0.2)] });
    // a sawtooth roof, glass on its steep sides
    for (let i = 0; i < 5; i++) { const a = w / 5, x = -w / 2 + i * a, tooth = new Shape([new Vector2(0, 0), new Vector2(a, 0), new Vector2(0, 2.6)]); k.cut(tooth, d, ribbed, [x, G + h - 0.06, 0]); k.box([x + a / 2, G + h + 1.3, d / 2], [Math.hypot(a, 2.6), 0.14, d + 0.1], snowMat, 0, [0, 0, -Math.atan2(2.6, a)]); k.box([x - 0.03, G + h + 1.2, d / 2], [0.05, 2.2, d - 0.6], M.frosted); }
    k.box([0, G + 5.2, -0.08], [w, 0.3, 0.12], yellow); k.text('IRON GYM', '#f0b92a', [-4, G + 6.4, -0.06], 1.7, Math.PI, 12); k.box([at, G + 1.6, -0.02], [3.2, 3.2, 0.12], yellow);
    k.inside(() => { k.sheet([-4, G + 1.7, d - 0.23], [20, 2.6], M.steel, [0, Math.PI, 0]); k.box([-7, G + 0.025, 9], [15, 0.02, 2.6], M.darkStone, 1); });
  },
  /** The lobby stands before and under a real hotel, whose own ground floor is hidden by it. */
  hotel(k, p) {
    const { w, d, h, at } = FORMS.hotel;
    shell(k, 'hotel', { wall: stone, inner: warmWall, floor: M.floor, counter: M.walnut, back: M.slats, holes: [wide(-10.8, 16.4, 4, 0.2), wide(10.8, 16.4, 4, 0.2)], sides: [wide(6, 7, 4, 0.2)] });
    slab(k, w, d, h - 0.05, 0.5, stone, 0.4); k.box([0, G + h - 0.6, -0.12], [w + 0.2, 1, 0.24], char); k.text(p.name.toUpperCase(), '#ffe9c4', [0, G + h - 0.58, -0.26], 0.9);
    k.box([at, G + 4.3, -3], [10, 0.3, 6], char); k.box([at, G + 4.53, -3], [9.8, 0.16, 5.8], snowMat); for (const z of [-1.4, -3, -4.6]) k.box([at, G + 4.14, z], [8.6, 0.02, 0.1], M.warm); for (const s of [-1, 1]) k.rod([at + s * 4.5, G + 2.1, -5.5], 0.18, 4.2, bronze);
    k.box([at, G + 0.012, -3], [2.8, 0.02, 5.4], std('#7c1a22', 0.95));
    k.inside(() => { for (const s of [-1, 1]) k.box([s * 11, G + 0.022, 5.5], [5.4, 0.014, 5.4], M.fabric); for (let i = 0; i < 9; i++) k.box([-8 + i * 2, G + 2.5, d - 0.22], [1.2, 1.7, 0.04], M.warm); });
  },
  books(k) {
    const { w, d, h, at } = FORMS.books;
    shell(k, 'books', { wall: brick, u: BRICK, inner: cream, floor: M.oak, counter: M.oak, holes: [wide(3, 10.6, 3, 0.3), wide(-7.6, 2.8, 3, 0.3)] });
    const gable = new Shape(), s = [-w / 2, -w / 2, -w / 2 + 2.6, -w / 2 + 2.6, -w / 2 + 5.4, -w / 2 + 5.4, -1.8, -1.8], y = [0, 1.2, 1.2, 2.5, 2.5, 3.8, 3.8, 5]; gable.moveTo(s[0], y[0]); for (let i = 1; i < 8; i++) gable.lineTo(s[i], y[i]); for (let i = 7; i >= 0; i--) gable.lineTo(-s[i], y[i]); gable.closePath();
    for (const z of [0, d - 0.4]) k.cut(gable, 0.4, brick, [0, G + h - 0.06, z], undefined, BRICK); s.slice(1).forEach((x, i) => { if (i % 2 === 0 && i < 6) for (const m of [-1, 1]) k.box([m * (x + 1.35), G + h + y[i + 1], 0.2], [2.7, 0.14, 0.56], snowMat); }); k.box([0, G + h + 5, 0.2], [3.7, 0.14, 0.56], snowMat);
    for (const m of [-1, 1]) { k.box([m * w / 4, G + h + 2.1, d / 2], [Math.hypot(w / 2, 4.4) + 0.1, 0.2, d - 0.8], roofRed, 0, [0, 0, -m * Math.atan2(4.4, w / 2)]); k.box([m * w / 4, G + h + 2.26, d / 2], [Math.hypot(w / 2, 4.4), 0.12, d - 0.9], snowMat, 0, [0, 0, -m * Math.atan2(4.4, w / 2)]); }
    for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) { k.box([x, G + 6, -0.04], [1.6, 2.1, 0.12], white); k.box([x, G + 6, -0.07], [1.34, 1.84, 0.12], M.black); k.box([x, G + 6, -0.1], [0.06, 1.84, 0.1], white); k.box([x, G + 6, -0.1], [1.34, 0.06, 0.1], white); }
    k.box([0, G + 4.1, -0.12], [w - 0.4, 0.95, 0.24], std('#14323a', 0.6)); k.text('ASAXIY BOOKS', '#f1dfb8', [0, G + 4.12, -0.25], 0.88); k.box([at, G + 3.4, -0.8], [3.4, 0.08, 1.6], std('#8a2a26', 0.8), 0, [0.3, 0, 0]);
  },
  fuel(k, p) {
    const { w, d, h } = FORMS.fuel;
    k.box([0, G + h / 2, d / 2], [w, h, d], white); k.box([0, G + 1.6, -0.03], [w - 1, 2.9, 0.08], M.black); k.box([0, G + 1.6, -0.02], [w - 1.2, 2.6, 0.08], M.warm); k.box([0, G + 1.6, -0.08], [w - 1.2, 2.7, 0.04], glazing); for (let x = -w / 2 + 0.6; x < w / 2; x += 2.25) k.box([x, G + 1.6, -0.1], [0.08, 2.8, 0.08], M.black);
    slab(k, w, d, h, 0.3, red); k.text(p.name.toUpperCase(), '#c4141d', [0, G + 3.75, -0.05], 1);
    // the roof over the pumps, whose own posts carry it
    k.box([0, G + 5.6, -7.4], [21, 0.9, 11], white); k.box([0, G + 5.6, -7.4], [21.1, 0.3, 11.1], red); k.box([0, G + 6.12, -7.4], [20.8, 0.16, 10.8], snowMat); for (const x of [-8, 0, 8]) k.box([x, G + 5.13, -7.4], [0.9, 0.04, 7], M.soft); k.text(p.name.toUpperCase(), '#c4141d', [0, G + 5.88, -12.97], 0.5);
    k.box([0, G + 0.012, -7.4], [23, 0.03, 12.4], grey); for (const [x, z, a, b] of ISLANDS) k.box([x, G + 0.06, z], [a, 0.1, b], white);
    // the prices
    k.box([-11.2, G + 2.8, -12], [2.2, 5.6, 0.4], white); k.box([-11.2, G + 5, -12], [2.24, 1.2, 0.44], red); for (const [i, t] of ['UNG', 'AI-95', '9 600', 'AI-92', '8 900'].entries()) for (const m of [0, Math.PI]) k.text(t, i ? '#1b1e22' : '#ffffff', [-11.2, G + 5 - i * 0.95, -12 + (m ? -0.24 : 0.24)], 0.62, m);
  },
};
const MAKE = PLACES.map((p) => (k: Kit) => DRAW[p.kind](k, p)), REAL = Object.fromEntries(Object.entries(THINGS).map(([k, list]) => [k, list.filter((t) => t.n)])) as Record<Kind, Thing[]>;
/** The real houses round what is built here. The burger house's ground floor is cut away at the front, where its door and windows are. */
const HOUSE: Partial<Record<Kind, { list: Thing[]; hide?(m: Material): Material }>> = {
  burger: { list: [{ n: 'mcd', x: 0, z: FORMS.burger.d / 2 - 0.2, turn: Math.PI }], hide: (m) => {
    const c = m.clone(); under(c as MeshStandardMaterial);
    c.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere;').replace('#include <project_vertex>', '#include <project_vertex>\nvHere = (instanceMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere;').replace('void main() {', 'void main() {\n if (vHere.z < 1.6 && vHere.y < 3.5 && abs(vHere.x) < 8.9) discard;');
    };
    return c;
  } },
  hotel: { list: [{ n: 'hotel', x: 0, z: FORMS.hotel.d / 2, y: FORMS.hotel.h - 1.1, turn: Math.PI }] },
};
function Business({ of: p, n }: { of: Place; n: number }) {
  const f = FORMS[p.kind], who = outOf(p, { x: f.at, z: f.counter + 1.05 }), house = HOUSE[p.kind], isMarket = p.kind === 'market', shut = isClosed(p);
  return (
    <>
      <group position={[p.dx, 0, p.dz]} rotation-y={(p.turn * Math.PI) / 2}>
        <Built make={MAKE[n]} />
        {house && <Things list={house.list} hide={house.hide} y={G} />}
        {shut ? null : isMarket ? <KorzinkaInterior place={p} /> : <Nearby away={() => Math.hypot(abroad.x - p.dx, abroad.z - p.dz)} make={90} show={95}><group userData={{ lit: p.kind !== 'fuel' }}><Things list={REAL[p.kind]} y={G} /></group></Nearby>}
        {f.door > 0 && <SlidingDoor door={{ x: f.at, z: 0, width: f.door, height: 2.5 }} inside={0.2} who={() => (shut ? null : into(p, abroad))} />}
        {f.door > 0 && !shut && <Lamp position={[0, 3.2, f.counter / 2]} color="#fff0da" intensity={10} distance={16} />}
        {f.w > 22 && !shut && <Lamp position={[f.w / 3.2, 3.2, f.counter / 2]} color="#fff0da" intensity={10} distance={16} />}
      </group>
      {f.door > 0 && !shut && <Nearby away={() => Math.hypot(abroad.x - who.x, abroad.z - who.z)} make={40} show={40}><Attendant url={isMarket ? ASSETS.clerk : undefined} who={n * 3 + 1} at={[who.x, who.z]} yaw={Math.PI + (p.turn * Math.PI) / 2} /></Nearby>}
    </>
  );
}
export const Businesses = () => <>{PLACES.map((p, n) => <Nearby key={p.id} away={() => Math.hypot(abroad.x - p.dx, abroad.z - p.dz)} make={300} show={p.kind === 'hotel' ? 380 : 290}><Business of={p} n={n} /></Nearby>)}</>;

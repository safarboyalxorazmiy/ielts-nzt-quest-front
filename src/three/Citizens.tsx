/** The people on the street (crowd.ts walks them), the staff in the shops and the kiosk, and somebody at each counter. Each walk
 *  is worked out once, as a cycle of poses, and then only played, so a dozen of them cost little. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { type Bone, BoxGeometry, CanvasTexture, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, Quaternion, RepeatWrapping, SphereGeometry, SplineCurve, SRGBColorSpace, TorusGeometry, Vector2, Vector3 } from 'three';
import { ASSETS } from './assets';
import { type Coat, putOn } from './coats';
import { type Party, parties, places, stroll } from './crowd';
import { under } from './cityLook';
import { findFace, live } from './faces';
import { M } from './finishes';
import { buildPerson, type Person, posePerson, swing } from './Invigilator';
import { CITY, COUNTER_Z, GROUND, HALL, inStreet, KIOSK, onRoad, outdoors, SHOP_DOORS, shopAt } from './layout';
import { pose } from './pose';
import { FLAT, Sheet } from './shapes';

/** The street can only be seen from the exam room, the lobby, the garden, the roof and itself: elsewhere it stands still, undrawn. */
export const cityShown = () => pose.level === 1 || pose.z < HALL.z0 || outdoors(pose.x, pose.z);
/** Everybody on the crossing, or waiting at the kerb for it. */
export const onTheRoad = () => parties.filter((p) => onRoad(p.z) || p.route[p.i].kerb).flatMap(places);

const PHASES = 24, MOVING = ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Foot', 'R_Foot', 'Pelvis', 'Spine1', 'Head'];
const AX = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
/** One moment of a real step: the heel comes down with the knee straight, the foot rolls over, pushes off and lifts, the knee bent as it
 *  swings through; the hips and shoulders turn against each other and the elbows give a little. */
function stride(g: Group, person: Person, rest: Quaternion[], t: number) {
  posePerson(g, person, t, 0);
  const turn = (n: string, axis: Vector3, by: number) => { const b = person.bones[n]; swing(b, b.quaternion.clone(), axis, by, person.body); b.updateMatrixWorld(true); };
  ['L_Foot', 'R_Foot', 'Pelvis', 'Spine1', 'Head'].forEach((n) => { person.bones[n].quaternion.copy(rest[MOVING.indexOf(n)]); });
  person.body.updateMatrixWorld(true);
  turn('Pelvis', AX.y, 0.09 * Math.sin(t)); turn('Pelvis', AX.z, 0.028 * Math.cos(t));
  turn('Spine1', AX.y, -0.17 * Math.sin(t)); turn('Spine1', AX.z, -0.034 * Math.cos(t)); turn('Spine1', AX.x, 0.035); turn('Head', AX.y, 0.075 * Math.sin(t)); turn('Head', AX.x, -0.03);
  for (const [s, p] of [['L', 0], ['R', Math.PI]] as const) {
    const a = t + p, back = Math.sin(a), swinging = Math.max(0, -Math.cos(a));   // back: the leg behind the body; swinging: on its way forward
    turn(`${s}_Thigh`, AX.x, 0.4 * back - 0.05 - 0.16 * swinging);
    turn(`${s}_Calf`, AX.x, 0.1 + 0.88 * swinging ** 1.4 * (0.6 + 0.4 * Math.max(0, back + 0.4)) + 0.16 * Math.max(0, back) ** 2);
    turn(`${s}_Foot`, AX.x, -0.2 * Math.max(0, -back) * (1 - swinging) + 0.42 * Math.max(0, back) ** 3 + 0.16 * swinging);
    turn(`${s}_UpperArm`, AX.x, -0.34 * back + 0.04); turn(`${s}_Forearm`, AX.x, -0.2 - 0.2 * Math.max(0, back));
  }
}
interface Gait { walk: Quaternion[][]; stand: Quaternion[] }
function bake(person: Person): Gait {
  const g = new Group(); g.add(person.body);
  ['L_Foot', 'R_Foot', 'Pelvis', 'Spine1', 'Head'].forEach((n) => { person.bones[n] = person.body.getObjectByName(`Bip01_${n}`) as Bone; });
  const rest = MOVING.map((n) => person.bones[n].quaternion.clone());
  const read = () => MOVING.map((n) => person.bones[n].quaternion.clone());
  const walk = Array.from({ length: PHASES }, (_, i) => { stride(g, person, rest, (i / PHASES) * Math.PI * 2); return read(); });
  ['L_Foot', 'R_Foot', 'Pelvis', 'Spine1', 'Head'].forEach((n) => { person.bones[n].quaternion.copy(rest[MOVING.indexOf(n)]); });
  posePerson(g, person, 0, 0);   // the hands stay as they are here: loosely curled
  g.remove(person.body);
  return { walk, stand: read() };
}
const q = new Quaternion();
/** `hold`: the arm that holds a partner's hand, which does not swing. */
function play(person: Person, gait: Gait, step: number, amp: number, hold?: 'L' | 'R', held: Partial<Record<string, Quaternion>> = {}, right = 1) {
  const at = ((((step / (Math.PI * 2)) % 1) + 1) % 1) * PHASES, i = Math.floor(at) % PHASES, j = (i + 1) % PHASES;
  MOVING.forEach((n, k) => {
    if (held[n]) { person.bones[n].quaternion.copy(held[n]!); return; }
    const isArm = /arm/i.test(n), arm = hold && n.startsWith(hold) && isArm;
    q.copy(gait.walk[i][k]).slerp(gait.walk[j][k], at - Math.floor(at));
    person.bones[n].quaternion.copy(gait.stand[k]).slerp(q, arm ? 0 : isArm && n[0] === 'R' ? amp * right : amp);
  });
}

/** Ribbed knitting: rows of stitches shaped like Vs, light on top and dark between. */
let knitted: CanvasTexture | null = null;
function knit() {
  if (knitted) return knitted;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 128, 128); g.lineCap = 'round';
  for (let i = 0; i < 8; i++) for (let j = -1; j < 9; j++) for (const s of [-1, 1]) for (const [w, tone] of [[8, '#767676'], [6, '#d2d2d2'], [2.5, '#f6f6f6']] as const) { g.strokeStyle = tone; g.lineWidth = w; g.beginPath(); g.moveTo(i * 16 + 8 + s * 5.5, j * 16); g.lineTo(i * 16 + 8 + s * 1.5, j * 16 + 11); g.stroke(); }
  knitted = new CanvasTexture(c); knitted.wrapS = knitted.wrapT = RepeatWrapping; knitted.repeat.set(7, 3); knitted.anisotropy = 4; knitted.colorSpace = SRGBColorSpace;
  return knitted;
}
const wool = (c: string) => under(new MeshStandardMaterial({ color: c, roughness: 1, map: knit(), bumpMap: knit(), bumpScale: 3.5 }), c, 1.25);
const WOOLS = ['#8c1f28', '#2d3f63', '#c9b48e', '#3a3d42', '#4d6b52', '#d8d3c8'].map(wool);
/** One turn of a scarf: a ring of cloth with folds in it, lower at the front. */
function wound(r: number, thick: number, up: number) {
  const g = new TorusGeometry(r, thick, 14, 44).rotateX(Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 5 + up * 90 + y * 60) + 0.04 * Math.sin(a * 11 + y * 140);
    p.setXYZ(i, x * k, y * 1.15 + up - z * 0.28 + 0.006 * Math.sin(a * 4 + up * 50), z * k * 1.06);
  }
  g.computeVertexNormals();
  return g;
}
const turned = (...p: [number, number][]) => new LatheGeometry(new SplineCurve(p.map(([r, y]) => new Vector2(r, y))).getPoints(30).map((v) => new Vector2(Math.max(v.x, 0.0001), v.y)), 32);
const beanie = turned([0.098, -0.03], [0.108, -0.028], [0.11, 0.004], [0.104, 0.008], [0.103, 0.03], [0.09, 0.075], [0.06, 0.105], [0.02, 0.118], [0.0001, 0.119]), bobble = new SphereGeometry(0.03, 14, 10);
const loop = wound(0.066, 0.027, 0), over = wound(0.07, 0.022, 0.028), tail = new CylinderGeometry(0.03, 0.034, 0.3, 12, 6).scale(1.25, 1, 0.42);
const capTop = turned([0.1, -0.01], [0.103, 0.02], [0.096, 0.06], [0.06, 0.09], [0.0001, 0.096]), peak = new CylinderGeometry(0.085, 0.085, 0.01, 24, 1, false, -Math.PI / 2, Math.PI).scale(1, 1.2, 1.25).rotateX(0.24);

/** Dresses a figure in a hat and a scarf, fixed to its head and neck so that they turn with it. */
function dress(person: Person, hat: number | null, scarf: number | null, cap?: string) {
  const body = person.body; body.updateMatrixWorld(true);
  const head = body.getObjectByName('Bip01_Head') as Bone | undefined, neck = body.getObjectByName('Bip01_Neck') as Bone | undefined;
  if (!head || !neck) return;
  const wear = (bone: Bone, at: Vector3, parts: [typeof beanie, MeshStandardMaterial, Vector3?][], tilt = 0, size?: Vector3) => {
    const g = new Object3D(); g.position.copy(at); if (size) g.scale.copy(size); g.rotation.x = tilt;
    parts.forEach(([geometry, m, off]) => { const x = new Mesh(geometry as never, m); if (off) x.position.copy(off); g.add(x); });
    body.add(g); g.updateMatrixWorld(true); bone.attach(g);
  };
  const h = body.worldToLocal(head.getWorldPosition(new Vector3())), n = body.worldToLocal(neck.getWorldPosition(new Vector3()));
  // measured on this very head: how high it goes, and how wide and deep it is where a hat sits
  const skull = { top: -9, x: 0, z0: 9, z1: -9 };
  body.traverse((o) => {
    const m = o as Mesh; if (!m.isMesh || !/head/i.test((m.material as MeshStandardMaterial).name)) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) skull.top = Math.max(skull.top, p.getY(i));
    for (let i = 0; i < p.count; i++) if (p.getY(i) > skull.top - 0.09) { skull.x = Math.max(skull.x, Math.abs(p.getX(i))); skull.z0 = Math.min(skull.z0, p.getZ(i)); skull.z1 = Math.max(skull.z1, p.getZ(i)); }
  });
  if (skull.top < 0) Object.assign(skull, { top: h.y + 0.2, x: 0.08, z0: h.z - 0.09, z1: h.z + 0.09 });
  const crown = new Vector3(0, skull.top - 0.066, (skull.z0 + skull.z1) / 2 - 0.004), fit = new Vector3((skull.x + 0.017) / 0.1, 1.04, ((skull.z1 - skull.z0) / 2 + 0.018) / 0.1);
  if (hat !== null) wear(head, crown, [[beanie, WOOLS[hat]], [bobble as never, WOOLS[(hat + 2) % WOOLS.length], new Vector3(0, 0.135, 0)]], -0.13, fit);
  if (cap) { const m = new MeshStandardMaterial({ color: cap, roughness: 0.8 }); wear(head, crown, [[capTop, m], [peak as never, m, new Vector3(0, 0.002, 0.068)]], -0.04, fit); }
  if (scarf !== null) wear(neck, new Vector3(0, n.y + 0.03, n.z + 0.016), [[loop as never, WOOLS[scarf]], [over as never, WOOLS[scarf]], [tail as never, WOOLS[scarf], new Vector3(0.045, -0.155, 0.088)]], 0);
}

/** What somebody has in their right hand. */
type Carry = 'cup' | 'phone' | 'bag';
const cupShape = new LatheGeometry([[0.0001, 0], [0.028, 0], [0.038, 0.1], [0.041, 0.1], [0.041, 0.112], [0.034, 0.12], [0.0001, 0.12]].map(([x, y]) => new Vector2(x, y)), 18), sleeve = new CylinderGeometry(0.0375, 0.033, 0.05, 18, 1, true);
const phoneShape = new BoxGeometry(0.072, 0.15, 0.008), glass = new BoxGeometry(0.066, 0.142, 0.001), bagShape = new BoxGeometry(0.27, 0.31, 0.11), handle = new TorusGeometry(0.055, 0.0035, 6, 16, Math.PI).scale(1, 1.6, 1);
const paper = new MeshStandardMaterial({ color: '#f1ede4', roughness: 0.8 }), card = new MeshStandardMaterial({ color: '#a77b4f', roughness: 0.95 }), kraft = under(new MeshStandardMaterial({ color: '#b98f5e', roughness: 0.95 }), '#b98f5e', 1), dark = new MeshStandardMaterial({ color: '#141518', roughness: 0.35 }), screen = new MeshStandardMaterial({ color: '#0c0f14', emissive: '#a9c4e6', emissiveIntensity: 0.55, roughness: 0.2 });
/** Puts something in the right hand, and works out how that arm is then held. */
function give(person: Person, carry: Carry): Partial<Record<string, Quaternion>> {
  const { body, bones } = person, held: Partial<Record<string, Quaternion>> = {}, bend = (n: string, axis: Vector3, by: number) => { const b = bones[n]; swing(b, b.quaternion.clone(), axis, by, body); b.updateMatrixWorld(true); };
  body.updateMatrixWorld(true);
  if (carry !== 'bag') { bend('R_UpperArm', AX.x, carry === 'phone' ? -0.42 : -0.12); bend('R_UpperArm', AX.z, -0.04); bend('R_Forearm', AX.x, carry === 'phone' ? -1.35 : -1.3); bend('R_Forearm', AX.y, 0.32); for (const n of ['R_UpperArm', 'R_Forearm']) held[n] = bones[n].quaternion.clone(); }
  const hand = bones.R_Hand, mid = bones.R_Finger2 ?? hand, at = body.worldToLocal(mid.getWorldPosition(new Vector3())), palm = body.worldToLocal(hand.getWorldPosition(new Vector3())).lerp(at, 0.75);
  const g = new Object3D(), put = (geometry: unknown, m: MeshStandardMaterial, x = 0, y = 0, z = 0) => { const o = new Mesh(geometry as never, m); o.position.set(x, y, z); g.add(o); return o; };
  if (carry === 'cup') { put(cupShape, paper); put(sleeve, card, 0, 0.052); g.position.copy(palm).add(new Vector3(0.036, -0.045, 0.012)); }
  else if (carry === 'phone') { put(phoneShape, dark); put(glass, screen, 0, 0, 0.0042).rotation.y = 0; g.position.copy(palm).add(new Vector3(0.025, 0.055, 0.015)); g.rotation.set(-0.75, Math.PI, 0, 'YXZ'); }
  else { put(bagShape, kraft, 0, -0.24); for (const z of [-0.045, 0.045]) put(handle, card, 0, -0.085, z); g.position.copy(palm).add(new Vector3(0, -0.015, 0)); g.rotation.y = Math.PI / 2; }
  body.add(g); g.updateMatrixWorld(true); hand.attach(g);
  return held;
}
interface Look { hat: number | null; scarf: number | null; cap?: string; coat?: Coat; carry?: Carry; seed?: number }
function usePerson(url: string, { hat, scarf, cap, coat, carry, seed = 0 }: Look) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const person = buildPerson(scene);
    dress(person, hat, scarf, cap);
    if (coat) putOn(person.body as never, coat);
    person.body.traverse((o) => { o.frustumCulled = true; });
    const gait = bake(person), face = findFace(person.body, seed);
    play(person, gait, 0, 0);
    const held = carry ? give(person, carry) : {};
    return { person, gait, face, held };
  }, [scene, hat, scarf, cap, coat, carry, seed]);
}
/** Which way to turn to look the visitor in the eye, for somebody at (x, z) facing `yaw`; null if they are too far off, or behind. */
function towards(x: number, z: number, yaw: number, far: number) {
  if (pose.level !== 0) return null;
  const dx = pose.x - x, dz = pose.z - z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - yaw, turn = Math.atan2(Math.sin(a), Math.cos(a));
  return d < far && d > 0.3 && Math.abs(turn) < 1.35 ? { yaw: turn, pitch: 0 } : null;
}

function Walker({ party, nth, look, tall }: { party: Party; nth: number; look: Look; tall: number }) {
  const root = useRef<Group>(null), { person, gait, face, held } = usePerson(ASSETS.walker(party.who[nth]), look), late = useRef(0);
  useFrame(({ clock }, delta) => {
    const g = root.current; if (!g) return;
    const { x, z, yaw } = places(party)[nth], step = party.step, away = Math.hypot(pose.x - x, pose.z - z), t = clock.elapsedTime;
    const shown = cityShown() && away < 75; g.visible = shown;
    if (!shown) return;
    const low = onRoad(z) ? CITY.road : GROUND;
    g.position.set(x, g.position.y + (low + (Math.abs(Math.cos(step)) - 1) * 0.026 * party.amp - g.position.y) * 0.3, z);
    g.rotation.set(0, yaw + (1 - party.amp) * 0.05 * Math.sin(t * 0.5 + nth * 2), 0);
    late.current += delta;
    if (away > 26 && late.current < (away > 45 ? 0.09 : 0.045)) return;   // far off, fewer poses a second are enough
    const dt = Math.min(late.current, 0.1); late.current = 0;
    const two = party.who.length > 1, still = 1 - party.amp;
    play(person, gait, step, party.amp, two ? (nth ? 'R' : 'L') : undefined, held, look.carry === 'bag' ? 0.35 : 1);
    if (away > 16) return;
    g.updateMatrixWorld(true);
    // a couple standing talk by turns, and look at each other; anybody may glance at the visitor as they pass
    const turnOf = Math.sin(t * 0.33 + party.who[0]) > 0 ? 0 : 1, talking = two && still > 0.6 && turnOf === nth ? Math.min(1, Math.max(0, Math.sin(t * 0.9 + nth) + 0.75)) : 0;
    const phone = look.carry === 'phone' && Math.sin(t * 0.21 + nth) > -0.75, glance = away < 5.5 && Math.sin(t * 0.8 + party.who[nth] * 2) > (away < 2.4 ? -1 : -0.2);
    const to = phone && away > 1.6 ? { yaw: -0.12, pitch: 0.3 } : (glance ? towards(x, z, yaw, 5.5) : null) ?? (two && still > 0.6 ? { yaw: (nth ? -1 : 1) * -0.3, pitch: 0 } : null);
    if (talking && !look.carry) for (const s of ['L', 'R'] as const) { const k = talking * (0.5 + 0.5 * Math.sin(t * 1.7 + (s === 'L' ? 0 : 1.9))), f = person.bones[`${s}_Forearm`]; swing(f, f.quaternion.clone(), AX.x, -0.95 * k, person.body); }
    breathe(person, t + nth * 2 + party.who[0]);
    live(face, person.body, t, dt, to, talking);
  }, -1);
  return <group ref={root} scale={tall}><primitive object={person.body} /><Sheet at={[0, 0.014, 0]} size={[0.9, 0.9]} mat={M.contact} turn={FLAT} /></group>;
}
/** The chest rising a little. */
const breathe = (person: Person, t: number) => { const b = person.bones.Spine1; if (b) swing(b, b.quaternion.clone(), AX.x, -0.012 * Math.sin(t * 1.6), person.body); };

/** Somebody who stays where they are: they shift their weight, and turn to whoever comes up to them. */
function Standing({ url, at, yaw, look, talks = false }: { url: string; at: [number, number]; yaw: number; look: Look; talks?: boolean }) {
  const root = useRef<Group>(null), { person, gait, face, held } = usePerson(url, look), turn = useRef(yaw);
  useFrame(({ clock }, delta) => {
    const g = root.current; if (!g) return;
    const dx = pose.x - at[0], dz = pose.z - at[1], d = Math.hypot(dx, dz);
    g.visible = pose.level === 0 && d < 34 && (inStreet(pose.x, pose.z) || shopAt(pose.x, pose.z) >= 0 || pose.z < -14);
    if (!g.visible) return;
    const want = d < 3.2 ? yaw + Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)))) : yaw;
    turn.current += (want - turn.current) * Math.min(1, delta * 3);
    const t = clock.elapsedTime + at[0];
    g.rotation.set(0, turn.current, Math.sin(t * 0.7) * 0.008);
    if (d > 14) return;
    play(person, gait, 0, 0, undefined, held); g.updateMatrixWorld(true); breathe(person, t);
    live(face, person.body, t, Math.min(delta, 0.05), towards(at[0], at[1], turn.current, 4) ?? (look.carry === 'phone' ? { yaw: -0.12, pitch: 0.3 } : null), talks && d < 2.6 ? Math.max(0, Math.sin(t * 0.8)) : 0);
  });
  return <group ref={root} position={[at[0], GROUND, at[1]]}><primitive object={person.body} /><Sheet at={[0, 0.014, 0]} size={[0.8, 0.8]} mat={M.contact} turn={FLAT} /></group>;
}

/** The headscarf (3), the hood-collared jacket (6) and long hair go without a hat. */
const HATS: (number | null)[] = [1, 0, null, null, 3, 1, null, 4], SCARVES: (number | null)[] = [0, 2, 5, null, 1, 3, null, null];

/** Coats: a padded one and a wool one for each figure, for the two people it is used for. The headscarf's long dress and the hooded
 *  jacket are warm enough as they are. */
const padded = (colour: string, hem: number, gloves = '#1d1d20'): Coat => ({ colour, quilt: true, hem, gloves }), wool2 = (colour: string, hem: number, belt = false, gloves = '#2b2320'): Coat => ({ colour, quilt: false, hem, belt, gloves });
const COATS: (Coat | undefined)[][] = [
  [wool2('#a88458', 0.42, true), padded('#7c8a99', 0.02)], [padded('#5a2230', 0.4), wool2('#8f9196', 0.4, true)], [padded('#b9ad98', 0.36), wool2('#6d2f36', 0.4, true)], [undefined, undefined],
  [wool2('#34373d', 0.38), padded('#26282b', 0.02)], [padded('#24324a', 0.02), wool2('#4a3d33', 0.36)], [undefined, undefined], [padded('#3d4a3a', 0.02), wool2('#22252b', 0.38)],
];
const CARRY: Partial<Record<string, Carry>> = { '1:0': 'bag', '4:0': 'phone', '5:0': 'bag', '6:0': 'cup', '7:0': 'phone', '9:0': 'cup' };
/** Not everybody is the same height. */
const TALL = [0.985, 1.02, 0.97, 1.01, 1.03, 0.99, 1.0, 1.035];

interface Someone { key: string; el: () => ReactNode }
export function Citizens({ touch }: { touch: boolean }) {
  const crowd = useMemo(() => (touch ? parties.slice(0, 5) : parties), [touch]);
  useFrame((_, delta) => {
    if (!cityShown()) return;
    const you = pose.level === 0 ? pose : null;
    crowd.forEach((p) => stroll(p, Math.min(delta, 0.05), you));
  }, -2);
  const everybody = useMemo(() => {
    const staff = ['#0a5a3c', '#1f1f21', '#a30d24'], out: Someone[] = [];
    crowd.forEach((p, i) => p.who.forEach((w, n) => {
      const again = i > 3;   // the same figure a second time, dressed differently
      const look: Look = { hat: HATS[w] === null ? null : again ? (HATS[w]! + 2) % 6 : HATS[w], scarf: SCARVES[w] === null ? null : again ? (SCARVES[w]! + 3) % 6 : SCARVES[w], coat: COATS[w][again ? 1 : 0], carry: CARRY[`${i}:${n}`], seed: i * 3 + n };
      out.push({ key: `${i}:${n}`, el: () => <Walker party={p} nth={n} look={look} tall={TALL[w] * (again ? 0.975 : 1)} /> });
    }));
    const stand = (key: string, url: string, at: [number, number], yaw: number, look: Look, talks = false) => out.push({ key, el: () => <Standing url={url} at={at} yaw={yaw} look={look} talks={talks} /> });
    if (!touch) {
      stand('stop0', ASSETS.walker(3), [23.6, CITY.kerb + 0.95], Math.PI - 0.5, { hat: null, scarf: 4, coat: COATS[3][0], carry: 'bag', seed: 41 });
      stand('stop1', ASSETS.walker(4), [24.5, CITY.kerb + 0.98], Math.PI - 0.9, { hat: 2, scarf: 0, coat: COATS[4][1], seed: 42 });
    }
    stand('kiosk', ASSETS.avatar(6), [KIOSK.minX + 1, (KIOSK.minZ + KIOSK.maxZ) / 2], Math.PI / 2, { hat: 3, scarf: 1, seed: 43 }, true);
    SHOP_DOORS.forEach((d, i) => {
      stand(`staff${i}`, ASSETS.avatar([2, 5, 0][i]), [d.x + 0.2, COUNTER_Z - 1.15], 0, { hat: null, scarf: null, cap: staff[i], seed: 50 + i }, true);
      if (!touch) stand(`guest${i}`, ASSETS.walker([5, 1, 7][i]), [d.x + [-2.4, 2.5, -2.3][i], COUNTER_Z + 0.75], Math.PI, { hat: null, scarf: SCARVES[[5, 1, 7][i]], coat: COATS[[5, 1, 7][i]][1], seed: 60 + i });
    });
    return out;
  }, [crowd, touch]);
  // they come one after another, so that no single moment is spent on dressing them all
  const [here, more] = useState(0);
  useEffect(() => { if (here < everybody.length) { const id = setTimeout(() => more(here + 1), 70); return () => clearTimeout(id); } }, [here, everybody]);
  return <>{everybody.slice(0, here).map((e) => <Suspense key={e.key} fallback={null}>{e.el()}</Suspense>)}</>;
}

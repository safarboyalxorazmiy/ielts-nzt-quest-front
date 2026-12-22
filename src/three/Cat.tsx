/** The ginger cat that lives in the garden. It potters about, sits down for a while, comes over when the visitor is near, and
 *  purrs when it is stroked. The model ("Cat" by J-Toastie, CC BY 3.0) has bones but no walk, so its legs are moved here. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type Bone, BufferAttribute, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, QuadraticBezierCurve3, type Quaternion, SkinnedMesh, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
import { CAT_HOUSE, GROUND, inGarden, walk } from './layout';
import { coatLayer, dusk, markPink } from './catCoat';
import { cat } from './catState';
import { sky, useDay } from './day';
import { planks } from './photo';
import { swing } from './Invigilator';
import { M } from './finishes';
import { snowMat } from './Garden';
import { abroad, pose } from './pose';
import { Box, FLAT, Sheet } from './shapes';
import { sfx } from './sound';

const HEIGHT = 0.46;   // to the tip of its tail
const SPOTS = [[-7.2, 4.4], [-10.4, 3.9], [-8, 0.6], [-11, -2.6], [-6.4, -3.6], [-7.9, 5.4], [-9.6, -5]];
const SIDE = new Vector3(0, 0, 1);
const LEGS = ['L_Leg', 'R_BLeg', 'R_Leg', 'L_BLeg'];   // in the order they step

/** How many times over the coat is drawn. */
const LAYERS = 18;
/** Eyes, nose and whiskers, in the coat's own units. */
const EYE = new Vector3(1.085, 3.5, 0.24), LOOK = new Vector3(0.88, 0.2, 0.4).normalize();
const irisMap = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!; g.fillStyle = '#1a0f08'; g.fillRect(0, 0, 256, 256);
  const f = g.createRadialGradient(128, 128, 14, 128, 128, 104);
  f.addColorStop(0, '#d9c25a'); f.addColorStop(0.45, '#b9b04a'); f.addColorStop(0.85, '#6f8a35'); f.addColorStop(1, '#2c3414');
  g.fillStyle = f; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
  for (let i = 0; i < 150; i++) { const a = i * 2.399, r = 40 + ((i * 37) % 60); g.strokeStyle = i % 2 ? 'rgba(250,236,150,.22)' : 'rgba(50,60,20,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 24, 128 + Math.sin(a) * 24); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.stroke(); }
  g.fillStyle = '#050505'; g.beginPath(); g.ellipse(128, 128, 30, 78, 0, 0, 7); g.fill();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
};
function face(): Group {
  const f = new Group(), iris = new MeshStandardMaterial({ map: irisMap(), roughness: 0.04, metalness: 0.05 });
  const eye = new SphereGeometry(0.15, 40, 30), p = eye.attributes.position, uv = eye.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) > 0 ? 0.5 - p.getZ(i) / 0.27 : 0, p.getX(i) > 0 ? 0.5 + p.getY(i) / 0.27 : 0);
  const glint = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  for (const s of [-1, 1]) {
    const n = LOOK.clone().multiply(new Vector3(1, 1, s)), e = new Mesh(eye, iris);
    e.position.set(EYE.x, EYE.y, EYE.z * s).addScaledVector(n, -0.062); e.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), n); f.add(e);
    const w = new Mesh(new SphereGeometry(0.012, 10, 8), glint); w.position.copy(e.position).addScaledVector(new Vector3(0.86, 0.42, s * 0.2).normalize(), 0.147); f.add(w);
  }
  const nose = new Mesh(new SphereGeometry(1, 24, 18), new MeshStandardMaterial({ color: '#b5655c', roughness: 0.45 }));
  const np = nose.geometry.attributes.position;
  for (let i = 0; i < np.count; i++) np.setZ(i, np.getZ(i) * (0.62 + 0.38 * np.getY(i)));   // wider at the top
  nose.geometry.computeVertexNormals(); nose.position.set(1.315, 3.285, 0); nose.scale.set(0.05, 0.055, 0.085); f.add(nose);
  const hair = new MeshStandardMaterial({ color: '#f4efe6', roughness: 0.4 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const y = 3.2 - (i % 3) * 0.04, a = new Vector3(1.27 - (i > 2 ? 0.04 : 0), y, s * 0.17), up = 0.16 - (i % 3) * 0.15, out = 0.62 + (i % 2) * 0.14;
    f.add(new Mesh(new TubeGeometry(new QuadraticBezierCurve3(a, new Vector3(a.x + 0.08, y + up * 0.7, s * (0.17 + out * 0.5)), new Vector3(a.x - 0.18, y + up - 0.05, s * (0.17 + out))), 10, 0.0042, 5), hair));
  }
  return f;
}

function build(scene: Group) {
  const body = clone(scene) as Group, coats: SkinnedMesh[] = [];
  body.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) coats.push(o as SkinnedMesh); });
  for (const m of coats) {
    m.geometry = m.geometry.clone();
    m.geometry.setAttribute('pink', new BufferAttribute(markPink(m.geometry), 1));
    m.material = coatLayer(0); m.frustumCulled = false;
    for (let i = 1; i <= LAYERS; i++) { const l = new SkinnedMesh(m.geometry, coatLayer(i / LAYERS)); l.bind(m.skeleton, m.bindMatrix); l.frustumCulled = false; m.parent!.add(l); l.userData.layer = i; l.position.copy(m.position); l.quaternion.copy(m.quaternion); l.scale.copy(m.scale); }
    const i = m.skeleton.bones.findIndex((b) => b.name === 'Head'); if (i < 0) continue;
    const f = face(); f.matrixAutoUpdate = false; f.matrix.multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix);
    m.skeleton.bones[i].add(f);
  }
  const names = [...LEGS.flatMap((l) => [`${l}_Upper`, `${l}_Lower`]), 'tail1', 'tail2', 'tail3', 'Neck', 'Head'];
  const bones: Record<string, Bone> = {}, rest: Record<string, Quaternion> = {};
  for (const n of names) { const b = body.getObjectByName(n) as Bone | undefined; if (b) { bones[n] = b; rest[n] = b.quaternion.clone(); } }
  return { body, bones, rest };
}

export function Cat() {
  const { scene } = useGLTF(ASSETS.cat);
  const model = useMemo(() => build(scene as Group), [scene]);
  const outer = useRef<Group>(null), tilt = useRef<Group>(null);
  const me = useRef({ goal: 0, wait: 3, step: 0, amp: 0, sit: 0, still: 0, met: -99, every: 1 });
  useEffect(() => { cat.stroked = -99; }, []);
  const h = useDay((d) => d.h);
  useEffect(() => { dusk.value.set('#ffffff').lerp(new Color('#7f8bb0'), sky(h).dark); }, [h]);

  useFrame(({ clock }, delta) => {
    const g = outer.current, body = tilt.current; if (!g || !body) return;
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime, s = me.current;
    const dx = abroad.x - cat.x, dz = abroad.z - cat.z, d = Math.hypot(dx, dz);
    // its fur is layers: fewer are drawn from further off, and none of the cat from very far
    const every = d < 5 ? 1 : d < 9 ? 2 : d < 16 ? 3 : 6; g.visible = d < 45;
    if (every !== s.every) { s.every = every; model.body.traverse((o) => { const l = o.userData.layer as number | undefined; if (l) o.visible = l % every === 0; }); }
    const company = pose.level === 0 && inGarden(abroad.x, abroad.z) && d < 4.5;
    if (company && t - s.met > 25) sfx.meow();
    if (company) s.met = t;
    let to: { x: number; z: number } | null = null;
    if (company) { if (d > 1.15) to = pose; } else if (s.wait > 0) s.wait -= dt; else to = { x: SPOTS[s.goal][0], z: SPOTS[s.goal][1] };
    let speed = 0;
    if (to) {
      const ex = to.x - cat.x, ez = to.z - cat.z, e = Math.hypot(ex, ez);
      const turn = Math.atan2(Math.sin(Math.atan2(-ez, ex) - cat.yaw), Math.cos(Math.atan2(-ez, ex) - cat.yaw));
      cat.yaw += turn * Math.min(1, dt * 5);
      speed = (company && d > 2.4 ? 1.5 : 0.65) * Math.max(0.15, 1 - Math.abs(turn));
      const n = walk(cat, Math.cos(cat.yaw) * speed * dt, -Math.sin(cat.yaw) * speed * dt);
      const moved = Math.hypot(n.x - cat.x, n.z - cat.z);
      s.still = moved < speed * dt * 0.3 ? s.still + dt : 0;
      if (inGarden(n.x, n.z)) { cat.x = n.x; cat.z = n.z; }
      if (!company && (e < 0.3 || s.still > 1.2)) { s.goal = (s.goal + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length; s.wait = 5 + Math.random() * 9; s.still = 0; }
      if (company && s.still > 0.3) speed = 0;
    } else if (company) { const a = Math.atan2(-dz, dx); cat.yaw += Math.atan2(Math.sin(a - cat.yaw), Math.cos(a - cat.yaw)) * Math.min(1, dt * 3); }

    s.step += dt * (speed > 1 ? 13 : 9) * (speed ? 1 : 0);
    s.amp += ((speed ? 1 : 0) - s.amp) * Math.min(1, dt * 7);
    s.sit += ((speed ? 0 : 1) - s.sit) * Math.min(1, dt * (speed ? 7 : 2.2));
    const purr = Math.max(0, 1 - (t - cat.stroked) / 2.4), sit = s.sit;
    g.position.set(cat.x, GROUND, cat.z); g.rotation.y = cat.yaw;
    body.rotation.z = sit * 0.62; body.position.set(sit * 0.03, -sit * 0.035 + Math.abs(Math.sin(s.step)) * 0.006 * s.amp, 0);
    g.updateMatrixWorld(true);
    const { bones, rest } = model;
    for (const n of Object.keys(rest)) bones[n].quaternion.copy(rest[n]);
    const bend = (n: string, a: number) => { if (bones[n]) { bones[n].updateWorldMatrix(true, false); swing(bones[n], bones[n].quaternion.clone(), SIDE, a, g); bones[n].updateMatrixWorld(true); } };
    LEGS.forEach((l, i) => {
      const w = Math.sin(s.step + (i * Math.PI) / 2), back = l.includes('B');
      bend(`${l}_Upper`, w * 0.42 * s.amp + sit * (back ? 0.62 : -0.6));
      bend(`${l}_Lower`, (back ? 1 : -1) * Math.max(0, Math.cos(s.step + (i * Math.PI) / 2)) * 0.5 * s.amp + sit * (back ? -1.35 : 0));
    });
    bend('Neck', -sit * 0.3 - purr * 0.18);
    bend('Head', -sit * 0.28 + Math.sin(t * 0.7) * 0.05 + purr * Math.sin(t * 5) * 0.06);
    bend('tail1', sit * 0.9 + Math.sin(t * 1.3) * 0.12); bend('tail2', Math.sin(t * 1.3 - 0.7) * 0.16); bend('tail3', Math.sin(t * 1.3 - 1.4) * 0.2);
  });

  // stand it on the ground at its own height
  const { scale, drop } = useMemo(() => { const k = HEIGHT / 3.86; return { scale: k, drop: -0.19 * k }; }, []);
  const [hx, hz] = [CAT_HOUSE.x, CAT_HOUSE.z];
  return (
    <group>
      <group ref={outer}>
        <Sheet at={[0, 0.014, 0]} size={[0.6, 0.36]} mat={M.contact} turn={FLAT} />
        <group ref={tilt}><group scale={scale} position={[0, drop, 0]}><primitive object={model.body} /></group></group>
      </group>
      {/* its house: a wooden box with a round door and snow on the roof, and a bowl */}
      <group position={[hx, GROUND, hz]} rotation-y={CAT_HOUSE.turn}>
        <Box at={[0, 0.27, 0]} size={[0.6, 0.5, 0.62]} mat={planks} u={1.1} />
        <mesh position={[0, 0.23, 0.312]}><circleGeometry args={[0.15, 28]} /><meshBasicMaterial color="#120d0a" /></mesh>
        <mesh position={[0, 0.23, 0.313]}><ringGeometry args={[0.15, 0.175, 32]} /><meshStandardMaterial color="#b3202a" roughness={0.8} /></mesh>
        {[-1, 1].map((k) => <group key={k} position={[k * 0.19, 0.62, 0]} rotation-z={k * -0.62}><Box at={[0, 0, 0]} size={[0.5, 0.03, 0.76]} mat={planks} u={1.1} /><Box at={[0, 0.045, 0]} size={[0.49, 0.07, 0.75]} mat={snowMat} /></group>)}
        <mesh position={[0.45, 0.03, 0.4]}><cylinderGeometry args={[0.11, 0.09, 0.06, 28]} /><meshStandardMaterial color="#b3202a" roughness={0.4} /></mesh>
        <mesh position={[0.45, 0.062, 0.4]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.095, 28]} /><meshStandardMaterial color="#6b4226" roughness={1} /></mesh>
      </group>
    </group>
  );
}

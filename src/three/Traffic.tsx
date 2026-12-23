/** The cars going by, drawn from roadRules.ts: eleven makes, many of each, with their lamps and brake lights. Each is a body and four turning
 *  wheels, in one of two degrees of detail (scripts/build_traffic.mjs). */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, type Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { ASSETS } from './assets';
import { reflecting } from './cityAir';
import { under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { cityShown, onTheRoad } from './Citizens';
import { CITY, loose, rise, roadAt, SUPERCARS } from './layout';
import { PARKED } from './parking';
import { abroad, pose } from './pose';
import { sfx } from './sound';
import { riding } from './ride';
import { about, drive, everyCar, MODELS, placeOf } from './roadRules';
import { outline, useWheel } from './wheel';

interface Extras { long: number; high: number; radius: number; wheels: [number, number, number][]; plates: [number, number][] }
/** One of the file's shapes with its packed numbers unpacked, and room for `n` cars' paint and brakes. */
function shape(scene: Object3D, name: string, n: number): BufferGeometry {
  const m = scene.getObjectByName(name) as Mesh, g = new BufferGeometry();
  scene.updateMatrixWorld(true);
  for (const k of ['position', 'normal', 'color', '_kind']) {
    const a = m.geometry.getAttribute(k), size = k === 'color' ? 3 : a.itemSize, out = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < size; j++) out[i * size + j] = a.getComponent(i, j);
    g.setAttribute(k, new BufferAttribute(out, size));
  }
  g.setIndex(m.geometry.index!.clone()); g.applyMatrix4(m.matrixWorld);
  g.setAttribute('aPaint', new InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage));
  return g;
}

/** One finish for the whole of every car. `_kind`: 0 trim, 1 metal, 2 glass, 3 paint, 4 head lamps, 5 tail lamps; `aPaint`: this car's colour, and whether it
 *  brakes; 2 more if the visitor sits in it, who sees out through its glass. */
const dark = { value: 0 };
function finish() {
  const m = reflecting(under(new MeshPhysicalMaterial({ vertexColors: true, side: DoubleSide, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06 })), 1);
  m.onBeforeCompile = (s) => {
    s.uniforms.dark = dark;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _kind; attribute vec4 aPaint; varying float vKind; varying vec4 vPaint; varying vec3 vOwn;').replace('#include <color_vertex>', '#include <color_vertex>\nvKind = _kind; vPaint = aPaint; vOwn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float dark; varying float vKind; varying vec4 vPaint; varying vec3 vOwn;
        float is(float k) { return 1.0 - step(0.5, abs(vKind - k)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vPaint.a > 1.5 && (is(2.0) > 0.5 || (abs(vOwn.x) < 0.66 && vOwn.y > 0.35 && ((vOwn.y < 1.3 && vOwn.z > -1.6 && vOwn.z < 0.7) || (vOwn.y > 1.15 && vOwn.z > -1.6 && vOwn.z < 0.9) || (vOwn.y < 0.9 && vOwn.z > 0.0 && vOwn.z < 1.0))))) discard;   // and scraps of the cabin and the roof lining it had\n\ndiffuseColor.rgb *= mix(vec3(1.0), vPaint.rgb, is(3.0));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 0.8 - 0.56 * is(1.0) - 0.76 * is(2.0) - 0.4 * is(3.0) - 0.66 * (is(4.0) + is(5.0));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.9 * is(1.0) + 0.55 * is(2.0) + 0.12 * is(3.0);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= is(3.0);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += is(4.0) * dark * vec3(1.7, 1.5, 1.15) + is(5.0) * mix(0.03 + 0.5 * dark, 1.5, mod(vPaint.a + 0.01, 2.0)) * vec3(1.0, 0.02, 0.03);');
  };
  return m;
}

/** Uzbek number plates, eight of them one under another; each car shows one. */
function plateMat() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 110 * 8; const g = c.getContext('2d')!;
  ['777 AAA', '482 KBA', '915 OCA', '036 TEA', '208 MNA', '651 PXA', '340 ZDA', '129 HLA'].forEach((n, i) => {
    const y = i * 110; g.fillStyle = '#f4f4f1'; g.fillRect(0, y, 512, 110); g.strokeStyle = '#17181a'; g.lineWidth = 5; g.strokeRect(5, y + 5, 502, 100); g.beginPath(); g.moveTo(112, y + 5); g.lineTo(112, y + 105); g.stroke();
    g.fillStyle = '#17181a'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '700 74px "Helvetica Neue", Arial, sans-serif'; g.fillText('01', 60, y + 59); g.fillText(n, 282, y + 59);
    g.font = '700 26px Arial, sans-serif'; g.fillStyle = '#1b7fc4'; g.fillRect(452, y + 26, 44, 9); g.fillStyle = '#2e9d4f'; g.fillRect(452, y + 45, 44, 9); g.fillStyle = '#17181a'; g.fillText('UZ', 474, y + 80);
  });
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const m = under(new MeshStandardMaterial({ map, roughness: 0.5 }));
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.y = (vMapUv.y + float((gl_InstanceID / 2) % 8)) / 8.0;'); };
  return m;
}

/** How far its nose is down, on the bridge. */
export const slope = (x: number, z: number, yaw: number) => { const s = Math.sin(yaw); return rise(x, z) ? Math.atan(rise(x - s, z) - rise(x + s, z)) / 2 : 0; };
const tilt = new Euler();
/** From here on a car is drawn with less detail; and beyond `GONE` not at all. */
const NEAR = 32, GONE = 260;
export function Traffic() {
  const files = useGLTF(MODELS.map((m) => ASSETS.car(m.name))), camera = useThree((s) => s.camera);
  const parts = useMemo(() => {
    const body = finish(), beam = M.halo.clone(); beam.color.set('#ffeccb'); beam.blending = AdditiveBlending;
    const makes = files.map(({ scene }, k) => {
      const n = Math.max(1, everyCar.filter((c) => c.kind === 0 && c.model === k).length + PARKED.filter((c) => c.model === k).length), mesh = (name: string, many: number) => new InstancedMesh(shape(scene, name, many), body, many);
      const far = [mesh('body-far', n), mesh('wheel-far', n * 4)]; far.forEach((m) => { m.userData.flat = true; });
      return { extras: scene.getObjectByName('body')!.userData as Extras, sets: [[mesh('body', n), mesh('wheel', n * 4)], far] };
    });
    const all = {
      makes, beam, paints: new Map([...everyCar, ...PARKED].map((c) => [c as object, new Color(c.paint)])),
      beams: new InstancedMesh(new PlaneGeometry(3.4, 8).rotateX(-Math.PI / 2), beam, everyCar.length + 1),
      plates: new InstancedMesh(new PlaneGeometry(0.52, 0.112), plateMat(), (everyCar.length + PARKED.length) * 2),
      shade: new InstancedMesh(new PlaneGeometry(2.7, 5.6).rotateX(-Math.PI / 2), M.contact, everyCar.length + PARKED.length),
    };
    const each = [...makes.flatMap((m) => m.sets.flat()), all.plates, all.shade, all.beams];
    each.forEach((m) => { m.frustumCulled = false; m.count = 0; });
    return { ...all, each };
  }, [files]);
  const o = useMemo(() => ({ car: new Matrix4(), part: new Matrix4(), turn: new Matrix4(), look: new Vector3() }), []);

  // before the visitor and the camera move, so that a passenger is carried to where the bus is drawn in this same frame
  useFrame((_, delta) => {
    if (!cityShown()) return;
    const out = !riding() && pose.level === 0 && roadAt(abroad.x, abroad.z);
    const cross = drive(Math.min(delta, 0.05), [...onTheRoad(), ...(out ? [abroad] : []), ...SUPERCARS.filter(loose).flatMap(outline).filter((p) => roadAt(p.x, p.z))], riding() ? undefined : abroad);
    if (cross && out) { const p = placeOf(cross); if (Math.hypot(p.x - abroad.x, p.z - abroad.z) < 9) sfx.horn(); }
  }, -3);
  useFrame(() => {
    if (!cityShown()) return;
    dark.value = sky(useDay.getState().h).dark;
    parts.beam.opacity = 0.55 * dark.value;
    parts.each.forEach((m) => { m.count = 0; });
    const { car, part, turn, look } = o, put = (m: InstancedMesh, at: Matrix4) => { m.setMatrixAt(m.count++, at); };
    camera.getWorldDirection(look);
    const draw = (c: { model: number }, x: number, z: number, yaw: number, y: number, away: number, spin: number, brakes: boolean, own?: { pitch: number; steer: number; mine: boolean }) => {
      const { extras, sets } = parts.makes[c.model], [body, wheels] = sets[away < NEAR ? 0 : 1], paint = parts.paints.get(c)!;
      car.makeRotationFromEuler(tilt.set(own ? own.pitch : slope(x, z, yaw), yaw, 0, 'YXZ')).setPosition(x, y, z);
      (body.geometry.getAttribute('aPaint') as InstancedBufferAttribute).setXYZW(body.count, paint.r, paint.g, paint.b, (brakes ? 1 : 0) + (own?.mine ? 2 : 0));
      put(body, car);
      spin /= extras.radius;
      for (const [wx, wy, wz] of extras.wheels) put(wheels, part.makeRotationX(wx > 0 ? spin : -spin).premultiply(turn.makeRotationY((wx > 0 ? 0 : Math.PI) + (own && wz > 0 ? own.steer : 0)).setPosition(wx, wy, wz)).premultiply(car));
      if (away > 70) return;
      put(parts.shade, part.makeTranslation(0, 0.012, 0).premultiply(car));
      extras.plates.forEach(([up, at], i) => put(parts.plates, part.makeRotationY(i ? Math.PI : 0).setPosition(0, up, at + (i ? -0.012 : 0.012)).premultiply(car)));
    };
    const wheel = useWheel.getState().car, at = wheel === null ? -1 : SUPERCARS[wheel].id;
    for (const p of PARKED) { const dx = p.x - camera.position.x, dz = p.z - camera.position.z, away = Math.hypot(dx, dz); if (away < GONE && (away < 14 || dx * look.x + dz * look.z > -4)) {
      const mine = p.id === at; draw(p, p.x, p.z, p.yaw, p.y, away, p.roll ?? 0, mine && Math.abs(p.v) < 0.3, { pitch: p.pitch, steer: p.steer, mine });
      if (mine && dark.value > 0.1) put(parts.beams, part.makeTranslation(0, 0.04, p.half.z + 3.6).premultiply(car));
    } }
    for (const c of about) {
      const { x, z, yaw } = placeOf(c), dx = x - camera.position.x, dz = z - camera.position.z, away = Math.hypot(dx, dz);
      if (away > GONE || (away > 14 && dx * look.x + dz * look.z < -4)) continue;
      const y = CITY.road + rise(x, z); car.makeRotationFromEuler(tilt.set(slope(x, z, yaw), yaw, 0, 'YXZ')).setPosition(x, y, z);
      if (dark.value > 0.1) put(parts.beams, part.makeTranslation(0, 0.02, c.long / 2 + 3.6).premultiply(car));
      if (c.kind === 2) continue;   // a bus has its own body (Buses.tsx)
      draw(c, x, z, yaw, y, away, c.x * (Math.abs(yaw) === Math.PI / 2 ? Math.sign(yaw) : yaw ? -1 : 1), c.brakes);
    }
    parts.each.forEach((m) => { m.instanceMatrix.needsUpdate = true; const p = m.geometry.getAttribute('aPaint'); if (p) p.needsUpdate = true; });
  });
  return <>{parts.each.map((m, i) => <primitive key={i} object={m} />)}</>;
}

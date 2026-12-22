/** The rooms' one lamp overhead, which out of doors becomes the sun: low, from over the exam centre's roof, throwing real shadows of
 *  the people, cars, trees and lamps round the visitor. At night, and indoors, it hangs overhead again and nothing is redrawn. */
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, type DirectionalLight, type HemisphereLight, type Material, type Mesh, Object3D, Vector3 } from 'three';
import { sky, useDay } from './day';
import { BRANCHES, GARDEN, onTerrace, outdoors, ROOMS } from './layout';
import { abroad, pose, site } from './pose';

const INDOORS = new Vector3(1.2, 7, 2), ROOM_LIGHT = 1.45, ROOM_FILL = 0.4, ROOM_AIR = 0.34, ROOM_FLOOR = '#77767a', UP = new Vector3(0, 1, 0), R = 27, FULL = 2048;
/** Towards the sun, as drawn in the sky; but never so low that the whole street lies in shadow. */
export const sunward = (h: number, out = new Vector3()) => { const s = sky(h), el = Math.max(0.42, s.el); return out.set(Math.sin(s.az * 1.35) * Math.cos(el), Math.sin(el), Math.cos(s.az * 1.35) * Math.cos(el)); };
/** Everything put inside takes part: solid things throw shadows and catch them. `userData.flat`: only catches; `userData.lit`: a lit room, neither. */
export const outside = new Set<Object3D>();
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __outside: outside });
const seen = new WeakSet<Object3D>();
function prepare() {
  const visit = (o: Object3D, lit: boolean) => {
    const inner = lit || !!o.userData.lit, m = o as Mesh;
    if (m.isMesh && !seen.has(m)) {
      seen.add(m);
      const mat = m.material as Material | Material[], one = Array.isArray(mat) ? mat[0] : mat, solid = /^Mesh(Standard|Physical)Material$/.test(one.type) && (!one.transparent || m.type === 'SkinnedMesh');
      m.receiveShadow = solid && !inner; m.castShadow = m.userData.caster || (solid && !inner && !m.userData.flat);
    }
    o.children.forEach((c) => visit(c, inner));
  };
  outside.forEach((o) => visit(o, false));
}

/** The lamp over the rooms, wherever they stand. */
function indoors(l: DirectionalLight, at: number | null) {
  const b = at === null ? { turn: 0, dx: 0, dz: 0 } : BRANCHES[at];
  l.target.position.set(b.dx, 0, b.dz); l.position.copy(INDOORS).applyAxisAngle(UP, (b.turn * Math.PI) / 2).add(l.target.position); l.target.updateMatrixWorld();
}
export function Sun({ touch }: { touch: boolean }) {
  const light = useRef<DirectionalLight>(null), fill = useRef<HemisphereLight>(null), gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  const s = useRef({ k: 0, on: false, since: 9, frame: 0, at: null as number | null });
  const [to, warm, centre, right, up] = [useRef(new Vector3()).current, useRef(new Color()).current, useRef(new Vector3()).current, useRef(new Vector3()).current, useRef(new Vector3()).current];
  useFrame((_, delta) => {
    const l = light.current, f = fill.current, q = s.current; if (!l || !f) return;
    const h = useDay.getState().h, day = sky(h), out = pose.level ? onTerrace(abroad.x, abroad.z) : pose.branch === null && (outdoors(pose.x, pose.z) || pose.z < GARDEN.z0 || ROOMS.some((q) => q(pose.x, pose.z, 0)));
    const want = out && !touch ? 1 - day.dark : 0;
    q.k += (want - q.k) * Math.min(1, delta * 5);
    if (Math.abs(want - q.k) < 0.004) q.k = want;
    const on = q.k > 0.01;
    const at = site(), moved = at !== q.at; q.at = at;
    if (!on && !q.on) { if (moved) { indoors(l, at); gl.shadowMap.needsUpdate = true; } return; }   // the lamp goes along with the rooms
    if (on !== q.on) {
      q.on = on;
      const c = l.shadow.camera, [x, y] = on ? [R, R] : [9, 12];
      c.left = -x; c.right = x; c.top = y; c.bottom = -y; c.near = 0.5; c.far = on ? 160 : 500; c.updateProjectionMatrix();
      l.shadow.normalBias = on ? 0.045 : 0.02; l.shadow.radius = on ? 2.2 : 1;
      if (!on) { indoors(l, at); l.intensity = ROOM_LIGHT; l.color.set('#ffffff'); f.intensity = ROOM_FILL; f.color.set('#eaf2ff'); f.groundColor.set(ROOM_FLOOR); scene.environmentIntensity = ROOM_AIR; l.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; return; }
    }
    q.since += delta;
    if (q.since > 1) { q.since = 0; prepare(); }   // whatever has loaded since
    to.copy(INDOORS).normalize().lerp(sunward(h, up), q.k).normalize();
    // the shadows are drawn round the visitor, a whole number of dots at a time so that their edges do not crawl
    right.set(0, 1, 0).cross(to).normalize(); up.copy(to).cross(right);
    centre.set(abroad.x - Math.sin(abroad.yaw) * R * 0.62, pose.y, abroad.z - Math.cos(abroad.yaw) * R * 0.62);
    const dot = (2 * R) / FULL, a = centre.dot(right), b = centre.dot(up);
    centre.addScaledVector(right, Math.round(a / dot) * dot - a).addScaledVector(up, Math.round(b / dot) * dot - b);
    l.target.position.copy(centre); l.position.copy(centre).addScaledVector(to, 80); l.target.updateMatrixWorld();
    warm.setRGB(day.sun[0] / 255, day.sun[1] / 255, day.sun[2] / 255, 'srgb').lerp(new Color('#ffffff'), 0.25);
    l.color.set('#ffffff').lerp(warm, q.k); l.intensity = ROOM_LIGHT + (4.3 - ROOM_LIGHT) * q.k;
    f.intensity = ROOM_FILL + 0.12 * q.k; f.groundColor.set(ROOM_FLOOR).lerp(new Color('#e9e6e2').multiplyScalar(1.9), q.k);   // the snow throws light back up into faces f.color.set('#eaf2ff').lerp(new Color('#a9c6f5'), q.k); scene.environmentIntensity = ROOM_AIR - 0.21 * q.k;   // out of doors the sun is most of the light, so that shade is shade
    if ((q.frame ^= 1)) gl.shadowMap.needsUpdate = true;
  });
  return (
    <>
      <hemisphereLight ref={fill} args={['#eaf2ff', ROOM_FLOOR, ROOM_FILL]} />
      <directionalLight ref={(l) => { light.current = l; if (l && l.target.parent !== scene) scene.add(l.target); }} position={INDOORS} intensity={ROOM_LIGHT} castShadow shadow-mapSize={[FULL, FULL]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={12} shadow-camera-bottom={-12} />
    </>
  );
}
/** Puts a group of things under the sun. */
export function UnderSun({ children }: { children: React.ReactNode }) {
  return <group ref={(g) => { if (g) { outside.clear(); outside.add(g); } }}>{children}</group>;
}

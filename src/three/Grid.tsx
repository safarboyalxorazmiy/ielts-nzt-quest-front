/** The rest of the city's roads, drawn from roadPlan.ts: the ground, kerbs and markings everywhere; and lamps, trees and traffic lights round the
 *  visitor only, wherever they have got to. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, InstancedMesh, type Material, MeshBasicMaterial, Object3D, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { street } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { cityShown } from './Citizens';
import { kerbs, lamps, markings, pavementStrips, type Put, type Rect, roadStrips, signals, type Strip, trees } from './roadPlan';
import { AVENUE, CITY, GROUND, rise, SPAN } from './layout';
import { CarParks } from './CarParks';
import type { Lot } from './parking';
import { asphalt, paving } from './photo';
import { abroad } from './pose';
import { light as lightNow, type Light } from './roadRules';
import { grow, wood } from './StreetTrees';

/** The avenue, cut into short pieces where it climbs over the bridge. */
const overBridge = <R extends Rect>(r: R): R[] => (r.x1 <= SPAN.x1 || r.x0 >= SPAN.x0 || r.z0 > SPAN.z + 20 || r.z1 < SPAN.z - 20 ? [r] : [{ ...r, x1: SPAN.x0 }, ...Array.from({ length: 60 }, (_, i) => ({ ...r, x0: SPAN.x0 + i * 5, x1: SPAN.x0 + i * 5 + 5 })), { ...r, x0: SPAN.x1 }]);
/** Flat pieces of ground in one mesh. `lay`: the same spot as if its road were the avenue outside the gate (along it, then across it),
 *  which is what the winter on the road goes by (roadLook.ts); its third number is 1 where the road is turned. */
export function flat(list: (Rect | Strip)[], y: number, tile: number): BufferGeometry {
  const at: number[] = [], uv: number[] = [], lay: number[] = [], index: number[] = [];
  for (const r of list.flatMap(overBridge)) {
    // cut lengthways into pieces, so that the picture on them stays sharp far from the middle of the city
    const n = at.length / 3, road = 'road' in r ? r : null, shift = road && road.along === 'x' && road.road === AVENUE ? 0 : 2800;
    for (const [x, z] of [[r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0], [r.x0, r.z0]]) {
      at.push(x, y + rise(x, (r.z0 + r.z1) / 2), z); uv.push(x / tile, -z / tile);
      if (road) lay.push(...(road.along === 'x' ? [x + shift, z - road.road + AVENUE, 0] : [z + shift, AVENUE - (x - road.road), 1])); else lay.push(x, z, 0);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('lay', new BufferAttribute(new Float32Array(lay), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(at.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3)); g.setIndex(index);
  return g;
}
/** A car park and the way into it, as wide roads of their own. */
const yard = (l: Lot, y: number) => flat([{ ...l, along: 'x', road: (l.z0 + l.z1) / 2 }, { ...l.way, along: 'z', road: (l.way.x0 + l.way.x1) / 2 }], y, 5);
const roads = flat(roadStrips, CITY.road, 5), pavements = flat(pavementStrips, GROUND, 2.4);
export const FLAT = { flat: true };

/** Many of one thing (placed from `origin`, if that moves; and only while `on`), of which only those between `from` and `to` metres from the visitor are drawn; chosen again as they move about. */
export function Around({ geometry, material, at, from = 0, to, step = 8, flat = false, origin, on }: { origin?: { x: number; z: number }; on?: () => boolean; geometry: BufferGeometry; material: Material; at: Put[]; from?: number; to: number; step?: number; flat?: boolean }) {
  const mesh = useMemo(() => { const m = new InstancedMesh(geometry, material, at.length); m.frustumCulled = false; m.count = 0; if (flat) m.userData.flat = true; return m; }, [geometry, material, at, flat]);
  const last = useRef({ x: 1e9, z: 1e9, ox: 0, oz: 0 }), o = useMemo(() => new Object3D(), []);
  useEffect(() => { last.current.x = 1e9; }, [mesh]);
  useFrame(() => {
    if (on && !on()) return;
    const { x, z } = abroad, ox = origin?.x ?? 0, oz = origin?.z ?? 0, was = last.current;
    if ((Math.hypot(x - was.x, z - was.z) < step && ox === was.ox && oz === was.oz) || !cityShown()) return;
    last.current = { x, z, ox, oz }; mesh.count = 0;
    for (const { p, s = [1, 1, 1], r = [0, 0, 0] } of at) {
      const d = Math.hypot(p[0] + ox - x, p[2] + oz - z);
      if (d < from || d >= to) continue;
      o.position.fromArray(p); o.scale.fromArray(s); o.rotation.set(r[0], r[1], r[2]); o.updateMatrix(); mesh.setMatrixAt(mesh.count++, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

const patch = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), unit = new BoxGeometry(1, 1, 1), kerbMat = street('#b9b7b1', 0.9);
/** A lamp post whose arm reaches towards +z, and the panel that shines. */
const lampPost = mergeGeometries([new CylinderGeometry(0.045, 0.085, 6.6, 10).translate(0, 3.3, 0), new BoxGeometry(0.07, 0.07, 1.7).translate(0, 6.55, 0.8), new BoxGeometry(0.26, 0.06, 0.75).translate(0, 6.53, 1.7)])!;
const panel = new PlaneGeometry(0.2, 0.62).rotateX(Math.PI / 2).translate(0, 6.495, 1.7), pool = new PlaneGeometry(9.5, 7.5).rotateX(-Math.PI / 2).translate(0, 0.02, 1.4);
const bulbs = new MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false }), glow = M.halo.clone(); glow.blending = AdditiveBlending;
export const lampParts = { post: lampPost, panel, bulbs };
const lampAt: Put[] = lamps.map((l) => ({ p: [l.x, GROUND + rise(l.x, l.z), l.z], r: [0, l.turn, 0] }));
const treeAt = [0, 1].map((k) => trees.filter((_, i) => i % 2 === k).map((t, i): Put => ({ p: [t.x, GROUND, t.z], r: [0, i * 1.7 + k, 0], s: [0.95 + (i % 3) * 0.09, 0.95 + ((i * 2) % 3) * 0.1, 0.95 + (i % 3) * 0.09] })));

/** The traffic lights: a post with a box of three lamps, which looks at the cars that come. */
const signalPost = mergeGeometries([new CylinderGeometry(0.05, 0.06, 3.5, 10).translate(0, 1.75, 0), new BoxGeometry(0.3, 0.92, 0.2).translate(0, 3.1, 0.06), new BoxGeometry(0.34, 0.02, 0.3).translate(0, 3.57, 0.1)])!;
const LAMPS: { is: Light; y: number; on: string; off: string }[] = [{ is: 'red', y: 3.39, on: '#ff2a1c', off: '#3a0d0b' }, { is: 'amber', y: 3.1, on: '#ffb020', off: '#3a2a0c' }, { is: 'green', y: 2.81, on: '#23e06a', off: '#0c3018' }];
const discs = LAMPS.map((l) => new CircleGeometry(0.105, 20).translate(0, l.y, 0.165));
const signalAt = signals.map((s): Put => ({ p: [s.x, GROUND, s.z], r: [0, s.face, 0] })), ways = (['x', 'z'] as const).map((along) => signals.filter((s) => s.along === along).map((s): Put => ({ p: [s.x, GROUND, s.z], r: [0, s.face, 0] })));

function Signals() {
  const lit = useMemo(() => (['x', 'z'] as const).map((along) => ({ along, mats: LAMPS.map(() => new MeshBasicMaterial({ toneMapped: false })) })), []);
  useFrame(() => { for (const { along, mats } of lit) { const now = lightNow(along); mats.forEach((m, i) => m.color.set(LAMPS[i].is === now ? LAMPS[i].on : LAMPS[i].off)); } });
  return (
    <>
      <Around geometry={signalPost} material={M.black} at={signalAt} to={200} />
      {lit.map(({ along, mats }, w) => mats.map((m, i) => <Around key={along + i} geometry={discs[i]} material={m} at={ways[w]} to={200} />))}
    </>
  );
}

export function Grid({ touch, paint }: { touch: boolean; paint: Material }) {
  const h = useDay((d) => d.h), kinds = useMemo(() => [11, 29].map((s) => [grow(s), grow(s, true)]), []);
  useEffect(() => { const on = Math.min(1, sky(h).lamps / 5); bulbs.color.set('#8f9297').lerp(new Color('#ffe2b0'), on); glow.opacity = 0.42 * on; glow.visible = on > 0.02; }, [h]);
  const full = touch ? 14 : 30, far = touch ? 80 : 160;
  return (
    <>
      <mesh geometry={roads} material={asphalt} userData={FLAT} frustumCulled={false} /><mesh geometry={pavements} material={paving} userData={FLAT} frustumCulled={false} />
      <Around geometry={unit} material={kerbMat} at={kerbs} to={2000} step={400} flat />
      <Around geometry={patch} material={paint} at={markings} to={200} flat />
      <Around geometry={lampPost} material={M.black} at={lampAt} to={230} /><Around geometry={panel} material={bulbs} at={lampAt} to={230} /><Around geometry={pool} material={glow} at={lampAt} to={120} />
      {kinds.map(([near, distant], k) => [<Around key={`n${k}`} geometry={near} material={wood} at={treeAt[k]} to={full} step={4} />, <Around key={`f${k}`} geometry={distant} material={wood} at={treeAt[k]} from={full} to={far} step={4} flat />])}
      <Signals />
      <CarParks paint={paint} lay={yard} />
    </>
  );
}

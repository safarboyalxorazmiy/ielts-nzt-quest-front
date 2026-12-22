/** The open country beyond the city, without end: fields under snow, woods and farmhouses, the roads running on through them, and in the
 *  east the avenues crossing the sea on causeways. Four stretches of it are ever drawn, the ones nearest the visitor, moved as they go. */
import { useFrame } from '@react-three/fiber';
import { type Material, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, type Group, MeshStandardMaterial } from 'three';
import { useMemo, useRef } from 'react';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { street, under } from './cityLook';
import { M } from './finishes';
import { snowfield, snowGround, snowMat } from './Garden';
import { Around, FLAT, flat, lampParts } from './Grid';
import { AVENUES, CELL, CITY, GROUND, landY, onDeck, PAVEMENT, ROAD_HALF, SAND, shoreX, STREETS } from './layout';
import { asphalt, paving } from './photo';
import { abroad } from './pose';
import { columns, type Put, type Strip } from './roadPlan';
import { cellOf, HOUSES, type Land, landOf, WOODS } from './wild';

const E = CELL / 2, H = ROAD_HALF, P = PAVEMENT;
const across: Strip[] = AVENUES.map((a) => ({ along: 'x', road: a, x0: -E, x1: E, z0: a - H, z1: a + H })), down: Strip[] = STREETS.map((s) => ({ along: 'z', road: s, x0: s - H, x1: s + H, z0: -E, z1: E }));
const acrossWalks: Strip[] = AVENUES.flatMap((a) => [{ along: 'x' as const, road: a, x0: -E, x1: E, z0: a + H, z1: a + H + P.near }, { along: 'x' as const, road: a, x0: -E, x1: E, z0: a - H - P.far, z1: a - H }]);
const downWalks: Strip[] = STREETS.flatMap((s) => [{ along: 'z' as const, road: s, x0: s + H, x1: s + H + P.street, z0: -E, z1: E }, { along: 'z' as const, road: s, x0: s - H - P.street, x1: s - H, z0: -E, z1: E }]);
const roads = { x: flat(across, CITY.road, 5), z: flat(down, CITY.road, 5) }, walks = { x: flat(acrossWalks, GROUND, 2.4), z: flat(downWalks, GROUND, 2.4) };
const bands = [-E, ...AVENUES.flatMap((a) => [a - H - P.far, a + H + P.near]), E];
const snow = {
  west: mergeGeometries([0, 1, 2, 3, 4, 5].map((i) => snowfield(-E, E, bands[i * 2], bands[i * 2 + 1])))!,
  street: mergeGeometries(columns.map(([a, b]) => snowfield(Math.max(a, -E), b, -E, E)))!,
  open: snowfield(-E, E, -E, E),
};
/** The beach: a strip along the shore, down into the water; under the causeways too, but not over the roads. */
export const sandMat = under(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
export function beach(gaps: boolean): BufferGeometry {
  const at: number[] = [], tint: number[] = [], index: number[] = [], xs = [0, 0.12, 0.25, 0.4, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 1], dry = new Color('#d8c39a'), wet = new Color('#9c8662'), white = new Color('#eef1f6'), c = new Color(), n = xs.length, step = CELL / 340;
  for (let i = 0; i <= 340; i++) {
    const z = -E + i * step, end = shoreX(z) + 7;
    xs.forEach((k) => { const x = SAND + (end - SAND) * k, y = landY(x, z), lies = Math.max(0, 1 - k * 3.2 + 0.35 * Math.sin(z * 0.31 + k * 9) * (k ? 1 : 0)); at.push(x, onDeck(z) ? -0.5 - k : y + 0.05 * Math.sin(x * 1.3 + z * 0.7) * (k > 0.1 && k < 0.7 ? 1 : 0), z); c.copy(dry).lerp(wet, Math.max(0, (k - 0.68) * 4)).lerp(white, Math.min(1, lies)).multiplyScalar(0.94 + 0.08 * Math.sin(x * 5.3 + z * 3.1)); tint.push(c.r, c.g, c.b); });
    if (i < 340 && !(gaps && onDeck(z + step / 2, 1))) for (let j = 0; j < n - 1; j++) { const q = i * n + j; index.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('color', new Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** A causeway's sides, its parapets, and the piers it stands on. */
export const concrete = street('#a9a59c', 0.95);
/** `but`: the stretch of one of them that is a bridge instead. */
export const causeway = (from: number, to: number, but?: { z: number; x0: number; x1: number }) => mergeGeometries(AVENUES.flatMap((a) => (but?.z === a ? [[from, but.x0], [but.x1, to]] : [[from, to]]).flatMap(([x0, x1]) => [a - H - P.far, a + H + P.near].flatMap((z) => {
  const out = [new BoxGeometry(x1 - x0, 1.5, 0.4).translate((x0 + x1) / 2, GROUND - 0.78, z), new BoxGeometry(x1 - x0, 0.1, 0.14).translate((x0 + x1) / 2, GROUND + 1.02, z), new BoxGeometry(x1 - x0, 0.06, 0.06).translate((x0 + x1) / 2, GROUND + 0.55, z)];
  for (let x = x0 + 1; x < x1; x += 3) out.push(new BoxGeometry(0.14, 1, 0.14).translate(x, GROUND + 0.5, z));
  return out;
}))))!;
const bridge = causeway(-E, E), shore = beach(false);

const mark = new BoxGeometry(1, 0.001, 1), dashes = (along: 'x' | 'z', road: number): Put[] => Array.from({ length: Math.floor(CELL / 8) }, (_, i) => -E + 4 + i * 8).flatMap((v) => [-3.2, 3.2, -0.13, 0.13].map((o): Put => { const long = Math.abs(o) > 1 ? 3 : 8, wide = 0.13; return along === 'x' ? { p: [v, CITY.road + 0.006, road + o], s: [long, 1, wide] } : { p: [road + o, CITY.road + 0.006, v], s: [wide, 1, long] }; }));
const lampsOn = (along: 'x' | 'z', road: number): Put[] => Array.from({ length: Math.floor(CELL / 34) }, (_, i) => -E + 17 + i * 34).flatMap((v) => [-1, 1].map((o): Put => (along === 'x' ? { p: [v, GROUND, road + o * (H + 0.5)], r: [0, o > 0 ? Math.PI : 0, 0] } : { p: [road + o * (H + 0.5), GROUND, v], r: [0, (-o * Math.PI) / 2, 0] })));
const LINES = { x: AVENUES.flatMap((a) => dashes('x', a)), z: STREETS.flatMap((s) => dashes('z', s)) }, LAMPS = { x: AVENUES.flatMap((a) => lampsOn('x', a)), z: STREETS.flatMap((s) => lampsOn('z', s)) };

/** A fir with snow on it, and a farmhouse, each in two pieces; one unit high, or wide, to be stretched. */
const fir = mergeGeometries([0, 1, 2].map((i) => new ConeGeometry(0.23 - i * 0.055, 0.42, 9).translate(0, 0.3 + i * 0.22, 0)))!, snowOn = mergeGeometries([0, 1, 2].map((i) => new ConeGeometry(0.17 - i * 0.045, 0.24, 9).translate(0, 0.41 + i * 0.225, 0)))!, trunk = new CylinderGeometry(0.018, 0.026, 0.14, 6).translate(0, 0.05, 0);
const needles = street('#2f4a3c', 0.95), bark = street('#4d3d30', 1), walls = ['#d9c7a6', '#b9c4bd', '#c99f86', '#dcd7cc'].map((c) => street(c, 0.9));
const house = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), gable = new CylinderGeometry(0.62, 0.62, 1, 3, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1.04, 0.62, 1).translate(0, 0.19, 0), hole = new BoxGeometry(1, 1, 1);
const lit = under(new MeshStandardMaterial({ color: '#39424a', emissive: '#ffb765', emissiveIntensity: 0.25, roughness: 0.3 }), '#39424a');
const trees = (l: Land): Put[] => WOODS[l]?.map((t) => ({ p: [t.x, GROUND, t.z], s: [t.h, t.h, t.h] })) ?? [];
const homes = (l: Land, hue: number): Put[] => HOUSES[l]?.filter((h) => h.hue === hue).map((h) => ({ p: [h.x, GROUND - 0.05, h.z], s: [h.w, h.h, h.d], r: [0, h.turn ? Math.PI / 2 : 0, 0] })) ?? [];
const roofs = (l: Land): Put[] => HOUSES[l]?.map((h) => ({ p: [h.x, GROUND + h.h - 0.08, h.z], s: [h.w, h.d * 0.85, h.d], r: [0, h.turn ? Math.PI / 2 : 0, 0] })) ?? [];
const panes = (l: Land): Put[] => HOUSES[l]?.flatMap((h) => [-0.3, 0, 0.3].flatMap((k) => [-1, 1].map((s): Put => { const a = k * h.w, b = s * h.d / 2; return { p: h.turn ? [h.x + b, GROUND + 1.6, h.z + a] : [h.x + a, GROUND + 1.6, h.z + b], s: h.turn ? [0.08, 1.15, 1] : [1, 1.15, 0.08] }; }))) ?? [];
const SCENE = Object.fromEntries((['west', 'street', 'open'] as const).map((l) => [l, { trees: trees(l), homes: walls.map((_, i) => homes(l, i)), roofs: roofs(l), panes: panes(l) }]));

function Stretch({ slot, paint, touch }: { slot: number; paint: Material; touch: boolean }) {
  const root = useRef<Group>(null), kinds = useRef<Partial<Record<Land, Group | null>>>({}), at = useMemo(() => ({ x: 0, z: 0, land: 'city' as Land }), []);
  useFrame(() => {
    const i0 = cellOf(abroad.x), j0 = cellOf(abroad.z), i = slot & 1 ? i0 + (abroad.x > i0 * CELL ? 1 : -1) : i0, j = slot & 2 ? j0 + (abroad.z > j0 * CELL ? 1 : -1) : j0;
    at.x = i * CELL; at.z = j * CELL; at.land = landOf(i, j);
    // nothing further off than the haze is worth drawing
    const far = Math.max(Math.abs(abroad.x - at.x), Math.abs(abroad.z - at.z)) - E;
    root.current!.visible = far < 520 && at.land !== 'city'; root.current!.position.set(at.x, 0, at.z);
    for (const [k, g] of Object.entries(kinds.current)) if (g) g.visible = k === at.land;
  }, -4);
  const land = (l: 'west' | 'street' | 'open') => { const s = SCENE[l], on = () => root.current?.visible === true && at.land === l; return (
    <>
      <mesh geometry={snow[l]} material={snowGround} userData={FLAT} />
      <Around geometry={fir} material={needles} at={s.trees} to={touch ? 170 : 300} origin={at} on={on} /><Around geometry={snowOn} material={snowMat} at={s.trees} to={touch ? 120 : 220} origin={at} on={on} /><Around geometry={trunk} material={bark} at={s.trees} to={90} origin={at} on={on} />
      {l !== 'open' && <>{walls.map((m, i) => <Around key={i} geometry={house} material={m} at={s.homes[i]} to={330} origin={at} on={on} />)}<Around geometry={gable} material={snowMat} at={s.roofs} to={330} origin={at} on={on} /><Around geometry={hole} material={lit} at={s.panes} to={150} origin={at} on={on} /></>}
    </>
  ); };
  const way = (k: 'x' | 'z', l: Land) => { const on = () => root.current?.visible === true && at.land === l; return (
    <>
      <mesh geometry={roads[k]} material={asphalt} userData={FLAT} /><mesh geometry={walks[k]} material={paving} userData={FLAT} />
      <Around geometry={mark} material={paint} at={LINES[k]} to={170} flat origin={at} on={on} />
      <Around geometry={lampParts.post} material={M.black} at={LAMPS[k]} to={230} origin={at} on={on} /><Around geometry={lampParts.panel} material={lampParts.bulbs} at={LAMPS[k]} to={230} origin={at} on={on} />
    </>
  ); };
  const of = (l: Land) => (g: Group | null) => { kinds.current[l] = g; };
  return (
    <group ref={root} visible={false}>
      <group ref={of('west')}>{land('west')}{way('x', 'west')}</group>
      <group ref={of('street')}>{land('street')}{way('z', 'street')}<mesh geometry={shore} material={sandMat} userData={FLAT} /></group>
      <group ref={of('sea')}><SeaRoads at={at}>{way('x', 'sea')}<mesh geometry={bridge} material={concrete} /></SeaRoads></group>
      <group ref={of('open')}>{land('open')}</group>
    </group>
  );
}
/** Only the stretches level with the city have roads over the sea; north and south of them it is open water. */
function SeaRoads({ at, children }: { at: { z: number }; children: React.ReactNode }) {
  const g = useRef<Group>(null); useFrame(() => { if (g.current) g.current.visible = at.z === 0; }, -4); return <group ref={g}>{children}</group>;
}
export const Beyond = ({ paint, touch }: { paint: Material; touch: boolean }) => <>{[0, 1, 2, 3].map((s) => <Stretch key={s} slot={s} paint={paint} touch={touch} />)}</>;

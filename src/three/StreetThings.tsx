/** What stands about on the street: the bus stop, benches, bins, signs, manholes, icicles; and on the flats their entrances,
 *  drainpipes and satellite dishes. */
import { useMemo } from 'react';
import { BoxGeometry, type BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, LatheGeometry, type Material, MeshStandardMaterial, SphereGeometry, type Texture, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Bake } from './Bake';
import { reflecting } from './cityAir';
import { street, under } from './cityLook';
import { M } from './finishes';
import { Many, snowMat } from './Garden';
import { BINS, BUS_STOPS, CITY, CROSSING, GROUND, KIOSK, MANHOLES, SHELTER, SHOPS, STREET_BENCHES } from './layout';
import { Box, FLAT, type P3, Sheet } from './shapes';
import { busSign, crossingSign, manhole, newYearPoster, speedSign, timetable } from './shopSigns';
import { FLATS } from './Towers';

const G = GROUND, MID = (CITY.kerb + CITY.farKerb) / 2;
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const iron = street('#2a2d2f', 0.55, 0.5), bark = street('#8a5a34', 0.75), pane = reflecting(new MeshStandardMaterial({ color: '#cfdde4', transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.7, depthWrite: false, side: DoubleSide }), 1);
const face = (map: Texture) => under(new MeshStandardMaterial({ map, roughness: 0.55 }));

/** Everything of one bench, merged by finish. */
const boards = mergeGeometries([[0.42, -0.17], [0.42, -0.04], [0.42, 0.09]].map(([y, z]) => new BoxGeometry(1.6, 0.035, 0.11).translate(0, y, z + 0.06)).concat([0.62, 0.78].map((y, i) => new BoxGeometry(1.6, 0.12, 0.03).rotateX(-0.18).translate(0, y, -0.21 - i * 0.03))))!;
const legs = mergeGeometries([-0.62, 0.62].flatMap((x) => [new BoxGeometry(0.05, 0.42, 0.05).translate(x, 0.21, 0.17), new BoxGeometry(0.05, 0.86, 0.05).rotateX(-0.12).translate(x, 0.43, -0.2), new BoxGeometry(0.05, 0.04, 0.42).translate(x, 0.39, 0)]))!;
const benchSnow = mergeGeometries([new SphereGeometry(1, 22, 10).scale(0.5, 0.05, 0.13).translate(-0.28, 0.435, -0.02), new SphereGeometry(1, 18, 10).scale(0.2, 0.035, 0.1).translate(0.55, 0.435, 0), new SphereGeometry(1, 22, 8).scale(0.8, 0.035, 0.03).translate(0, 0.85, -0.25)])!;
const bin = new LatheGeometry([[0.0001, 0], [0.17, 0], [0.2, 0.05], [0.21, 0.72], [0.225, 0.74], [0.225, 0.78], [0.18, 0.78], [0.17, 0.6]].map(([x, y]) => new Vector2(x, y)), 28), hood = new CylinderGeometry(0.1, 0.24, 0.12, 28).translate(0, 1.0, 0), binSnow = new SphereGeometry(0.2, 22, 8, 0, 7, 0, Math.PI / 2).scale(1, 0.38, 1).translate(0, 1.05, 0), hoodLegs = mergeGeometries([0, 1, 2].map((i) => new CylinderGeometry(0.01, 0.01, 0.2, 6).translate(Math.sin(i * 2.1) * 0.19, 0.86, Math.cos(i * 2.1) * 0.19)))!;
const cover = new CircleGeometry(0.33, 36).rotateX(-Math.PI / 2), post = new CylinderGeometry(0.032, 0.032, 2.75, 14).translate(0, 1.375, 0);

function Shelter() {
  const S = SHELTER, w = S.maxX - S.minX, d = S.maxZ - S.minZ, x = (S.minX + S.maxX) / 2, back = d / 2;
  const [poster, times] = useMemo(() => [new MeshStandardMaterial({ map: newYearPoster(), emissiveMap: newYearPoster(), emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3 }), face(timetable())], []);
  return (
    <group position={[x, G, (S.minZ + S.maxZ) / 2]}>
      {[-1, 1].flatMap((k) => [back - 0.04, -back + 0.12].map((z) => <Box key={`${k}:${z}`} at={[k * (w / 2 - 0.04), 1.2, z]} size={[0.07, 2.4, 0.07]} mat={iron} />))}
      {[-1, 1].map((k) => <Box key={k} at={[k * 0.7, 1.2, back - 0.04]} size={[0.05, 2.4, 0.05]} mat={iron} />)}
      <mesh position={[-0.65, 1.25, back - 0.04]} material={pane}><planeGeometry args={[w - 1.5, 1.9]} /></mesh>
      <mesh position={[-w / 2 + 0.04, 1.25, 0]} rotation-y={Math.PI / 2} material={pane}><planeGeometry args={[d - 0.2, 1.9]} /></mesh>
      <Box at={[0, 2.44, -0.08]} size={[w + 0.3, 0.1, d + 0.5]} mat={iron} />
      <mesh position={[0, 2.5, -0.08]} material={snowMat} geometry={useMemo(() => new SphereGeometry(1, 40, 12, 0, 7, 0, Math.PI / 2).scale(w / 2 + 0.14, 0.13, d / 2 + 0.23), [w, d])} />
      <Box at={[0, 2.38, -0.05]} size={[w - 0.6, 0.03, 0.1]} mat={M.soft} />
      {/* the lit New Year poster at the far end, both sides, and the bench */}
      <Box at={[w / 2 - 0.12, 1.24, 0.02]} size={[0.14, 1.94, 0.98]} mat={iron} />
      {[-1, 1].map((k) => <mesh key={k} position={[w / 2 - 0.12 + k * 0.074, 1.24, 0.02]} rotation-y={(k * Math.PI) / 2} material={poster}><planeGeometry args={[0.88, 1.8]} /></mesh>)}
      <mesh position={[1.1, 1.5, back - 0.075]} rotation-y={Math.PI} material={times}><planeGeometry args={[0.42, 0.63]} /></mesh>
      <Box at={[-0.55, 0.46, back - 0.26]} size={[2.2, 0.05, 0.36]} mat={bark} />
      {[-1.4, 0.3].map((q) => <Box key={q} at={[q, 0.22, back - 0.26]} size={[0.06, 0.44, 0.3]} mat={iron} />)}
      <Sheet at={[0, 0.012, 0]} size={[w + 1, d + 1.1]} mat={M.contact} turn={FLAT} />
    </group>
  );
}
/** A pole with a sign that can be read from the way it is `turn`ed to; its back is bare metal. */
function Sign({ x, z, turn, map, size, round }: { x: number; z: number; turn: number; map: Texture; size: [number, number]; round?: boolean }) {
  const front = useMemo(() => face(map), [map]);
  return (
    <group position={[x, G, z]} rotation-y={turn}>
      <mesh geometry={post} material={M.steel} />
      <mesh position={[0, 2.75 - size[1] / 2, 0.045]} material={front}>{round ? <circleGeometry args={[size[0] / 2, 40]} /> : <planeGeometry args={size} />}</mesh>
      <mesh position={[0, 2.75 - size[1] / 2, 0.04]} rotation-y={Math.PI} material={M.steel}>{round ? <circleGeometry args={[size[0] / 2, 40]} /> : <planeGeometry args={size} />}</mesh>
    </group>
  );
}

/** Icicles, hung unevenly along whatever drips. */
const drop = new ConeGeometry(1, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), ice = new MeshStandardMaterial({ color: '#dcecf7', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.72 });
const icicles = (() => {
  const r = rng(77), out: { p: P3; s: P3 }[] = [];
  const row = (x0: number, x1: number, y: number, z: number, long: number) => { for (let x = x0; x < x1; x += 0.05 + r() * 0.16) { const l = long * (0.18 + r() ** 2.6) * (0.55 + 0.45 * Math.sin(x * 1.3)); if (l > 0.02) out.push({ p: [x, y, z + (r() - 0.5) * 0.03], s: [0.007 + l * 0.032, l, 0.007 + l * 0.032] }); } };
  SHOPS.forEach((s) => row(s.x0 + 0.05, s.x1 - 0.05, G + 3.31, CITY.shops + 0.18, 0.42));
  row(SHELTER.minX - 0.1, SHELTER.maxX + 0.1, G + 2.4, SHELTER.minZ - 0.3, 0.24); row(SHELTER.minX - 0.1, SHELTER.maxX + 0.1, G + 2.4, SHELTER.maxZ + 0.14, 0.24);
  row(KIOSK.minX - 0.2, KIOSK.maxX + 0.2, G + 2.45, KIOSK.minZ - 0.17, 0.3);
  return out;
})();

/** On the flats, seen from the road: `f` is +1 for those on the far side, whose fronts face us, -1 for the near side's. */
const fronts = FLATS.map((t) => { const f = t.z < MID ? 1 : -1; return { ...t, f, front: t.z + (f * t.d) / 2 }; });
const doorways = fronts.flatMap((t) => [-0.31, 0, 0.31].map((k) => ({ x: t.x + k * t.w, z: t.front, f: t.f })));
const at = (dy: number, out: number, dx = 0) => doorways.map((d) => ({ p: [d.x + dx, G + dy, d.z + d.f * out] as P3 }));
const surround = new BoxGeometry(2.5, 3.05, 0.14), leaf = new BoxGeometry(0.72, 2.15, 0.06), canopy = new BoxGeometry(2.5, 0.12, 1.3), canopySnow = new SphereGeometry(1, 20, 8, 0, 7, 0, Math.PI / 2).scale(1.22, 0.14, 0.62), step = new BoxGeometry(2.1, 0.14, 0.8), lamp = new SphereGeometry(0.1, 14, 10), small = new BoxGeometry(0.4, 0.62, 0.02);
const pale = street('#b7b1a6', 0.9), door = street('#3d3127', 0.6), dark = street('#1d2529', 0.2, 0.4), dishMat = street('#d5d7d6', 0.5), pipeMat = street('#9da1a3', 0.5, 0.4);
dishMat.side = DoubleSide;
const pipe = new CylinderGeometry(0.06, 0.06, 1, 10), pipes = fronts.flatMap((t) => [-0.485, -0.17, 0.17, 0.485].map((k) => ({ p: [t.x + k * t.w, G + t.h / 2, t.front + t.f * 0.09] as P3, s: [1, t.h, 1] as P3 })));
const dish = mergeGeometries([new SphereGeometry(0.62, 22, 8, 0, 7, 0, 0.68).translate(0, -0.62, 0).rotateX(-Math.PI / 2), new CylinderGeometry(0.012, 0.012, 0.42, 6).rotateX(Math.PI / 2 + 0.35).translate(0, -0.1, 0.18), new SphereGeometry(0.045, 10, 8).translate(0, -0.02, 0.37)].map((g) => { g.deleteAttribute('uv'); return g; }))!;
const dishes = fronts.flatMap((t, n) => { const r = rng(n * 331 + 5), out: { p: P3; r: P3 }[] = []; for (let y = 1; y < Math.floor(t.h / 3.1); y++) for (let c = 1; c < Math.floor(t.w / 3.3); c++) if (r() < 0.14) out.push({ p: [t.x - t.w / 2 + c * 3.3, G + y * 3.1 + 1.9, t.front + t.f * 0.28], r: [-0.35, (t.f > 0 ? 0 : Math.PI) + 0.5 * (r() - 0.3), 0] }); return out; });
const spin = (d: { x: number; z: number; turn?: number }) => ({ p: [d.x, G, d.z] as P3, r: [0, d.turn ?? d.x, 0] as P3 });

export function StreetThings() {
  const lid = useMemo(() => under(new MeshStandardMaterial({ map: manhole(), roughness: 0.6, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -3 })), []);
  const list = useMemo(() => ({ benches: STREET_BENCHES.map(spin), bins: BINS.map(spin), covers: MANHOLES.map((m) => ({ p: [m.x, m.y + 0.012, m.z] as P3, r: [0, m.x, 0] as P3 })) }), []);
  const doors: [BufferGeometry, Material, { p: P3 }[]][] = useMemo(() => [
    [surround, pale, at(1.5, 0.06)], [leaf, door, at(1.22, 0.16, -0.38)], [leaf, door, at(1.22, 0.16, 0.38)], [small, dark, at(1.6, 0.2, -0.38)], [small, dark, at(1.6, 0.2, 0.38)],
    [canopy, pale, at(2.72, 0.68)], [canopySnow, snowMat, at(2.77, 0.68)], [step, pale, at(0.07, 0.5)], [lamp, M.warm, at(2.58, 0.45)],
  ], []);
  return (
    <Bake>
      <Shelter />
      <Sign x={SHELTER.minX - 0.55} z={CITY.kerb + 1} turn={-Math.PI / 2} map={busSign()} size={[0.5, 0.75]} />
      <Sign x={BUS_STOPS[1].x - 3} z={CITY.farKerb - 1} turn={Math.PI / 2} map={busSign()} size={[0.5, 0.75]} />
      <Sign x={CROSSING.x - 2.75} z={CITY.kerb + 0.75} turn={-Math.PI / 2} map={crossingSign()} size={[0.68, 0.68]} />
      <Sign x={CROSSING.x + 2.75} z={CITY.farKerb - 0.75} turn={Math.PI / 2} map={crossingSign()} size={[0.68, 0.68]} />
      <Sign x={-17} z={CITY.kerb + 0.75} turn={-Math.PI / 2} map={speedSign()} size={[0.62, 0.62]} round />
      <Many geometry={boards} material={bark} at={list.benches} /><Many geometry={legs} material={iron} at={list.benches} /><Many geometry={benchSnow} material={snowMat} at={list.benches} />
      <Many geometry={bin} material={iron} at={list.bins} /><Many geometry={hood} material={iron} at={list.bins} /><Many geometry={hoodLegs} material={iron} at={list.bins} /><Many geometry={binSnow} material={snowMat} at={list.bins} />
      <Many geometry={cover} material={lid} at={list.covers} />
      <Many geometry={drop} material={ice} at={icicles} />
      {doors.map(([g, m, where], i) => <Many key={i} geometry={g} material={m} at={where} />)}
      <Many geometry={pipe} material={pipeMat} at={pipes} /><Many geometry={dish} material={dishMat} at={dishes} />
    </Bake>
  );
}

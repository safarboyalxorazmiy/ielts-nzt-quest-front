/** The street outside the garden's gate, after Tashkent City: pavements, a four-lane road with a crossing, street lamps, banks of
 *  cleared snow, the shops, the towers behind them, and the cars and people going by. */
import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from 'three';
import { Citizens } from './Citizens';
import { nightfall, street, under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { Many, snowfield, snowGround, snowMat } from './Garden';
import { CITY, CITY_LAMPS, CROSSING, GARDEN, GATE, GROUND, LANES } from './layout';
import { asphalt, paving } from './photo';
import { night, wintry } from './roadLook';
import { pose } from './pose';
import { After, STAGE, Zone } from './stage';
import { type P3 } from './shapes';
import { useCityReflections } from './cityAir';
import { Shops } from './Shops';
import { Buses } from './Buses';
import { Pigeons } from './Pigeons';
import { ShopThings } from './ShopThings';
import { StreetThings } from './StreetThings';
import { StreetTrees } from './StreetTrees';
import { FLATS, Towers } from './Towers';
import { Traffic } from './Traffic';
import { Vapour } from './Vapour';

const L = 440, W = CITY.kerb - CITY.farKerb, MID = (CITY.kerb + CITY.farKerb) / 2;
/** A long strip of ground, its photograph repeating every `tile` metres. */
const strip = (z0: number, z1: number, y: number, tile: number) => {
  const g = new PlaneGeometry(L * 2, z1 - z0).rotateX(-Math.PI / 2).translate(0, y, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
  return g;
};
under(asphalt, '#ffffff', 1.5); under(paving, '#e6e8ec', 1.35);
wintry(asphalt, 'road'); wintry(paving, 'pavement');
const road = strip(CITY.farKerb, CITY.kerb, CITY.road, 5), near = strip(CITY.kerb, GARDEN.z0, GROUND, 2.4), far = strip(CITY.shops - 1, CITY.farKerb, GROUND, 2.4), beyond = snowfield(-460, 460, -460, CITY.shops - 1);
const kerbMat = street('#b9b7b1', 0.9), kerb = new BoxGeometry(L * 2, 0.14, 0.16);
const paintMat = under(new MeshStandardMaterial({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }), '#e9e9e6'), patch = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const Y = CITY.road + 0.006;
const lines = [
  // lane dashes, two solid lines down the middle, the crossing and the lines to stop at
  ...[LANES[0].z - 1.6, LANES[2].z - 1.6].flatMap((z) => Array.from({ length: 60 }, (_, i) => ({ p: [-236 + i * 8, Y, z] as P3, s: [3, 1, 0.13] as P3 })).filter(({ p }) => Math.abs(p[0] - CROSSING.x) > 5)),
  ...[-0.13, 0.13].flatMap((d) => [-1, 1].map((s) => ({ p: [CROSSING.x + s * (L / 2 + 3.4), Y, MID + d] as P3, s: [L, 1, 0.12] as P3 }))),
  ...Array.from({ length: Math.floor(W / 0.95) }, (_, i) => ({ p: [CROSSING.x, Y, CITY.kerb - 0.6 - i * 0.95] as P3, s: [CROSSING.width, 1, 0.48] as P3 })),
  ...[-1, 1].map((s) => ({ p: [CROSSING.x + s * (CROSSING.width / 2 + 0.75), Y, MID - s * (W / 4)] as P3, s: [0.32, 1, W / 2 - 0.3] as P3 })),
];
/** Snow shovelled off the road and the pavement into long uneven banks, along both kerbs and against the fence; cut through at the
 *  crossing, the gate and each tree. */
const GROUNDED = { flat: true };
const wave = (x: number, seed: number) => 0.5 + 0.22 * Math.sin(x * 0.9 + seed) + 0.16 * Math.sin(x * 2.3 + seed * 2.1) + 0.12 * Math.sin(x * 5.1 + seed * 3.7) + 0.08 * Math.sin(x * 11.7 + seed);
const ridges = ([[CITY.kerb + 0.32, 0.36, 0.3, CROSSING.width / 2 + 0.4], [CITY.farKerb - 0.32, 0.36, 0.3, CROSSING.width / 2 + 0.4], [GARDEN.z0 - 0.32, 0.4, 0.26, GATE.width / 2 + 0.3]] as const).map(([z, wide, high, gap], n) => {
  const X = 125, step = 0.16, across = 9, count = Math.round((2 * X) / step), at: number[] = [], index: number[] = [];
  for (let i = 0; i <= count; i++) {
    const x = -X + i * step, open = Math.min(1, Math.max(0, (Math.abs(x - CROSSING.x) - gap) / 0.9), n === 0 ? Math.max(0, (Math.abs(x - 24.5) - 2.3) / 0.9) : 1), k = Math.sqrt(open) * Math.max(0.12, wave(x, n * 4 + 1) * 1.35 - 0.12), h = high * k, w = wide * (0.55 + 0.6 * k), mid = z + (wave(x * 0.7, n * 5 + 9) - 0.5) * 0.18;
    for (let j = 0; j < across; j++) { const u = (j / (across - 1)) * 2 - 1, lump = 1 + 0.13 * Math.sin(x * 7.3 + j * 2.1) + 0.1 * Math.sin(x * 15.1 - j * 3.3); at.push(x + 0.05 * Math.sin(j * 4 + x * 9), GROUND - 0.03 + h * Math.max(0, 1 - Math.abs(u) ** 2.3) * lump, mid + u * w); }
    if (i < count) for (let j = 0; j < across - 1; j++) { const q = i * across + j; index.push(q, q + 1, q + across, q + 1, q + across + 1, q + across); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
});

/** Air conditioners under the windows of the nearer flats, as everywhere in Tashkent. */
const unitBox = new BoxGeometry(0.85, 0.6, 0.34), unitFan = new CylinderGeometry(0.22, 0.22, 0.02, 20).rotateX(Math.PI / 2), unitMat = street('#dcdcd8', 0.6), fanMat = street('#6d7073', 0.6);
const units = FLATS.flatMap((t, n) => {
  let seed = n * 977 + 13; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), out: { p: P3 }[] = [], face = t.z < MID ? 1 : -1;
  for (let c = 0; c < Math.floor(t.w / 3.3); c++) for (let y = 1; y < Math.floor(t.h / 3.1); y++) if (r() < 0.3) out.push({ p: [t.x - face * (t.w / 2 - c * 3.3 - (r() < 0.5 ? 0.45 : 2.85)), GROUND + y * 3.1 + 0.5, t.z + face * (t.d / 2 + 0.2)] });
  return out;
});
const Units = () => <><Many geometry={unitBox} material={unitMat} at={units} /><Many geometry={unitFan} material={fanMat} at={fans} /></>;
const fans = units.map(({ p }) => ({ p: [p[0] - 0.14, p[1], p[2] + (p[2] < MID ? 0.175 : -0.175)] as P3 }));

/** Lamps on both kerbs, on past the end of the walk. */
const lampAt = [...CITY_LAMPS, ...[-98, -84, -70, -56, -42, 42, 56, 70, 84, 98].flatMap((x) => [{ x, z: CITY.kerb + 0.5 }, { x: x + 3, z: CITY.farKerb - 0.5 }])].map((l) => ({ ...l, out: l.z > MID ? -1 : 1 }));
const pole = new CylinderGeometry(0.045, 0.085, 6.6, 12).translate(0, 3.3, 0), arm = new BoxGeometry(0.07, 0.07, 1.7), head = new BoxGeometry(0.26, 0.06, 0.75), panel = new PlaneGeometry(0.2, 0.62).rotateX(Math.PI / 2);
const bulbs = new MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false });
const light = M.halo.clone(), wash = M.halo.clone();
light.blending = wash.blending = AdditiveBlending;
const pool = new PlaneGeometry(9.5, 7.5).rotateX(-Math.PI / 2), spill = new PlaneGeometry(17, 6).rotateX(-Math.PI / 2);
const berry = new SphereGeometry(0.05, 8, 6);
/** New Year lights hung over the road from lamp to lamp. */
const strings = CITY_LAMPS.filter((l) => l.z > MID).flatMap((l) => Array.from({ length: 34 }, (_, i) => { const k = i / 33; return { p: [l.x + 3 * k, 6.1 - 4 * 0.95 * k * (1 - k), l.z + (CITY.farKerb - 0.5 - l.z) * k] as P3 }; }));

function useNight() {
  const h = useDay((d) => d.h);
  useEffect(() => {
    const s = sky(h), on = Math.min(1, s.lamps / 5);
    nightfall(s.dark); night.value = s.dark;
    bulbs.color.set('#8f9297').lerp(new MeshBasicMaterial({ color: '#ffe2b0' }).color, on);
    light.opacity = 0.42 * on; wash.opacity = 0.5 * on; light.visible = wash.visible = on > 0.02;
  }, [h]);
}

export function City({ touch }: { touch: boolean }) {
  useNight(); useCityReflections();
  const at = useMemo(() => ({
    poles: lampAt.map((l) => ({ p: [l.x, GROUND, l.z] as P3 })), arms: lampAt.map((l) => ({ p: [l.x, 6.52, l.z + l.out * 0.8] as P3 })),
    heads: lampAt.map((l) => ({ p: [l.x, 6.5, l.z + l.out * 1.7] as P3 })), panels: lampAt.map((l) => ({ p: [l.x, 6.465, l.z + l.out * 1.7] as P3 })),
    pools: lampAt.map((l) => ({ p: [l.x, GROUND + 0.02, l.z + l.out * 1.4] as P3 })),
    spills: [-12, 7.7, 26.7].map((x) => ({ p: [x, GROUND + 0.022, CITY.shops + 1.9] as P3 })),
  }), []);
  return (
    <group>
      <group userData={GROUNDED}><mesh geometry={road} material={asphalt} userData={GROUNDED} /><mesh geometry={near} material={paving} userData={GROUNDED} /><mesh geometry={far} material={paving} userData={GROUNDED} /><mesh geometry={beyond} material={snowGround} userData={GROUNDED} /></group>
      {[CITY.kerb, CITY.farKerb].map((z) => <mesh key={z} geometry={kerb} material={kerbMat} position={[0, GROUND - 0.06, z]} />)}
      <Many geometry={patch} material={paintMat} at={lines} />
      {ridges.map((g, i) => <mesh key={i} geometry={g} material={snowMat} />)}
      <Units />
      <StreetTrees touch={touch} />
      <Many geometry={pole} material={M.black} at={at.poles} /><Many geometry={arm} material={M.black} at={at.arms} /><Many geometry={head} material={M.black} at={at.heads} />
      <Many geometry={panel} material={bulbs} at={at.panels} />
      <Many geometry={pool} material={light} at={at.pools} /><Many geometry={spill} material={wash} at={at.spills} />
      <Many geometry={berry} material={bulbs} at={strings} />
      <Shops />
      <After n={STAGE.details}><StreetThings /><Pigeons />{!touch && <Zone seen={() => pose.level === 0 && pose.z < CITY.kerb + 6}><ShopThings /></Zone>}</After>
      <After n={STAGE.crowd}><Buses /></After>
      <Towers />
      <After n={STAGE.crowd}><Traffic /></After>
      <After n={STAGE.crowd}><Citizens touch={touch} /></After>
      <Vapour people={touch ? 5 : 99} />
    </group>
  );
}

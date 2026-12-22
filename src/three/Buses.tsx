/** The city's green and white buses. roadRules.ts drives them and has them stand at their stops; here they are drawn, full of people. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CylinderGeometry, type Group, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, type Texture } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cityShown } from './Citizens';
import { reflecting } from './cityAir';
import { under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { snowMat } from './Garden';
import { CITY, LANES } from './layout';
import { cars } from './roadRules';
import { Box, FLAT, Sheet } from './shapes';
import { busEnd, busSide } from './shopSigns';

const LONG = 11.2, WIDE = 2.5, HIGH = 2.62, UP = 0.34;
const shell = new RoundedBoxGeometry(WIDE, HIGH, LONG, 4, 0.14), roof = new RoundedBoxGeometry(WIDE - 0.3, 0.12, LONG - 0.3, 3, 0.06), side = new PlaneGeometry(LONG - 0.26, HIGH - 0.24), end = new PlaneGeometry(WIDE - 0.26, HIGH - 0.24);
const tyre = new CylinderGeometry(0.47, 0.47, 0.3, 32).rotateZ(Math.PI / 2), hub = new CylinderGeometry(0.25, 0.27, 0.32, 10).rotateZ(Math.PI / 2);
const rubber = new MeshStandardMaterial({ color: '#141416', roughness: 0.9 });
const body = reflecting(under(new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 }), '#f1f3f2'), 0.7);

function useSkins() {
  const skins = useMemo(() => {
    const skin = (map: Texture, glow: Texture) => reflecting(under(new MeshStandardMaterial({ map, emissiveMap: glow, emissive: '#ffffff', roughness: 0.22, metalness: 0.1 })), 0.8);
    return { doors: skin(busSide(true, false), busSide(true, true)), plain: skin(busSide(false, false), busSide(false, true)), front: skin(busEnd(true, false), busEnd(true, true)), back: skin(busEnd(false, false), busEnd(false, true)) };
  }, []);
  const h = useDay((d) => d.h);
  useEffect(() => { const dark = sky(h).dark; Object.values(skins).forEach((m) => { m.emissiveIntensity = 0.12 + 0.95 * dark; }); }, [h, skins]);
  return skins;
}

export function Buses() {
  const skins = useSkins(), buses = useMemo(() => cars.filter((c) => c.kind === 2), []), roots = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    if (!cityShown()) return;
    buses.forEach((c, i) => {
      const g = roots.current[i]; if (!g) return;
      const { z, dir } = LANES[c.lane];
      g.position.set(c.x, CITY.road, z); g.rotation.y = (dir * Math.PI) / 2;
      const hull = g.children[0]; hull.position.y = Math.sin(clock.elapsedTime * 19 + i) * 0.0016;   // the engine turning over
      hull.rotation.z += ((c.stood > 0 ? -0.018 : 0) - hull.rotation.z) * 0.05;   // it kneels to the kerb while people get on
      for (let k = 1; k <= 4; k++) g.children[k].rotation.x = (c.x * dir) / 0.47;
    });
  });
  return (
    <>
      {buses.map((_, i) => (
        <group key={i} ref={(g) => { roots.current[i] = g; }}>
          <group>
            <mesh geometry={shell} material={body} position={[0, UP + HIGH / 2, 0]} />
            <mesh geometry={side} material={skins.doors} position={[-WIDE / 2 - 0.004, UP + HIGH / 2, 0]} rotation-y={-Math.PI / 2} />
            <mesh geometry={side} material={skins.plain} position={[WIDE / 2 + 0.004, UP + HIGH / 2, 0]} rotation-y={Math.PI / 2} />
            <mesh geometry={end} material={skins.front} position={[0, UP + HIGH / 2, LONG / 2 + 0.004]} />
            <mesh geometry={end} material={skins.back} position={[0, UP + HIGH / 2, -LONG / 2 - 0.004]} rotation-y={Math.PI} />
            <mesh geometry={roof} material={snowMat} position={[0, UP + HIGH + 0.02, 0]} />
            <Box at={[0, UP + HIGH + 0.14, -2.4]} size={[1.5, 0.24, 2.2]} mat={body} />
            {[-1, 1].map((s) => <group key={s} position={[s * (WIDE / 2 + 0.16), 2.2, LONG / 2 + 0.08]}><Box at={[0, 0, 0]} size={[0.2, 0.42, 0.1]} mat={M.black} /><Box at={[-s * 0.14, 0.24, -0.04]} size={[0.24, 0.04, 0.05]} mat={M.black} /></group>)}
          </group>
          {[[-1, -2.55], [1, -2.55], [-1, 2.9], [1, 2.9]].map(([s, z], k) => <group key={k} position={[s * (WIDE / 2 - 0.12), 0.47, z]}><mesh geometry={tyre} material={rubber} /><mesh geometry={hub} material={M.steel} /></group>)}
          <Sheet at={[0, 0.013, 0]} size={[3.6, 12.6]} mat={M.contact} turn={FLAT} />
        </group>
      ))}
    </>
  );
}

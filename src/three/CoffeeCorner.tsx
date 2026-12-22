/** The café's coffee bar: a bean-to-cup machine on a walnut counter, with cups, sugar and a lamp over it. While a cup is made the coffee runs,
 *  the cup fills and steam rises. */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { BREW_SECONDS, useCoffee } from './coffee';
import { M } from './finishes';
import { COFFEE_BAR } from './layout';
import { Box, FLAT, Sheet } from './shapes';
import { coffeeScreen } from './textures';

const W = COFFEE_BAR.maxX - COFFEE_BAR.minX, D = COFFEE_BAR.maxZ - COFFEE_BAR.minZ, TOP = 0.92;
const Cup = ({ at }: { at: [number, number, number] }) => (
  <group position={at}>
    <mesh><cylinderGeometry args={[0.032, 0.024, 0.08, 20, 1, true]} /><meshStandardMaterial color="#f4f2ec" roughness={0.8} side={DoubleSide} /></mesh>
    <mesh><cylinderGeometry args={[0.0315, 0.0265, 0.04, 20, 1, true]} /><meshStandardMaterial color="#6b4226" roughness={0.9} /></mesh>
  </group>
);

export function CoffeeCorner() {
  const cup = useRef<Group>(null), stream = useRef<Group>(null), fill = useRef<Mesh>(null), steam = useRef<Group>(null);
  const beans = useMemo(() => Array.from({ length: 46 }, (_, i) => { const a = i * 2.4, r = 0.075 * Math.sqrt(i / 46); return [Math.cos(a) * r, (i % 3) * 0.006, Math.sin(a) * r, a] as const; }), []);
  useFrame(({ clock }) => {
    const { at } = useCoffee.getState(), t = at === null ? -1 : (performance.now() - at) / 1000 / BREW_SECONDS;
    const making = t >= 0 && t < 1;
    if (cup.current) cup.current.visible = making;
    if (stream.current) stream.current.visible = making && t > 0.35 && t < 0.88;
    if (fill.current) { const k = Math.min(1, Math.max(0, (t - 0.35) / 0.5)); fill.current.visible = k > 0; fill.current.position.y = -0.03 + 0.056 * k; fill.current.scale.setScalar(0.8 + 0.2 * k); }
    steam.current?.children.forEach((m, i) => {
      const k = (clock.elapsedTime * 0.55 + i / 4) % 1, puff = m as Mesh;
      puff.visible = making && t > 0.45;
      puff.position.set(Math.sin(k * 5 + i) * 0.012, 0.05 + k * 0.17, 0.05);
      puff.scale.setScalar(0.5 + k);
      (puff.material as MeshBasicMaterial).opacity = 0.3 * Math.sin(k * Math.PI);
    });
  });
  return (
    <group position={[(COFFEE_BAR.minX + COFFEE_BAR.maxX) / 2, 0, (COFFEE_BAR.minZ + COFFEE_BAR.maxZ) / 2]} rotation-y={Math.PI}>
      {/* the counter */}
      <Box at={[0, 0.05, -0.03]} size={[W - 0.06, 0.1, D - 0.1]} mat={M.black} />
      <Box at={[0, 0.49, 0]} size={[W - 0.02, 0.78, D - 0.04]} mat={M.walnut} u={0.9} />
      {[-1, 1].map((s) => <Box key={s} at={[s * 0.05, 0.6, D / 2 - 0.012]} size={[0.012, 0.3, 0.016]} mat={M.black} />)}
      <Box at={[0, 0.49, D / 2 - 0.018]} size={[0.004, 0.76, 0.006]} mat={M.black} />
      <Box at={[0, TOP - 0.02, 0]} size={[W, 0.04, D]} mat={M.darkStone} u={1.2} />
      <Sheet at={[0, 0.012, 0.12]} size={[W + 0.4, D + 0.5]} mat={M.contact} turn={FLAT} />
      {/* battens behind, lit from above */}
      <Box at={[0, 1.62, -D / 2 + 0.012]} size={[W, 1.4, 0.024]} mat={M.slats} u={0.6} />
      <Box at={[0, 2.335, -D / 2 + 0.03]} size={[W, 0.03, 0.06]} mat={M.black} />
      <Box at={[0, 2.316, -D / 2 + 0.045]} size={[W - 0.06, 0.01, 0.014]} mat={M.warm} />
      <Sheet at={[0, 1.82, -D / 2 + 0.027]} size={[W, 1]} mat={M.glow} turn={[Math.PI, 0, Math.PI]} />

      {/* the machine */}
      <group position={[0, TOP, -0.03]}>
        <Box at={[0, 0.28, -0.08]} size={[0.34, 0.48, 0.24]} mat={M.black} />
        <Box at={[0, 0.43, 0.09]} size={[0.34, 0.18, 0.12]} mat={M.black} />
        <Box at={[0, 0.02, 0.05]} size={[0.34, 0.04, 0.3]} mat={M.black} />
        <Box at={[0, 0.043, 0.09]} size={[0.28, 0.006, 0.18]} mat={M.steel} />
        <Box at={[0, 0.19, 0.041]} size={[0.3, 0.29, 0.004]} mat={M.steel} />
        <mesh position={[0, 0.44, 0.152]}><planeGeometry args={[0.24, 0.13]} /><meshBasicMaterial map={coffeeScreen()} toneMapped={false} /></mesh>
        {/* the double spout */}
        <Box at={[0, 0.315, 0.09]} size={[0.07, 0.05, 0.06]} mat={M.steel} />
        {[-0.012, 0.012].map((x) => <mesh key={x} position={[x, 0.28, 0.09]} material={M.steel}><cylinderGeometry args={[0.007, 0.006, 0.03, 12]} /></mesh>)}
        <group ref={stream} visible={false}>{[-0.012, 0.012].map((x) => <mesh key={x} position={[x, 0.185, 0.09]}><cylinderGeometry args={[0.0022, 0.0018, 0.17, 8]} /><meshStandardMaterial color="#3a1f10" roughness={0.3} /></mesh>)}</group>
        {/* the beans */}
        <mesh position={[0, 0.585, -0.06]}><cylinderGeometry args={[0.12, 0.09, 0.13, 32, 1, true]} /><meshStandardMaterial color="#cfe0e6" transparent opacity={0.28} roughness={0.08} side={DoubleSide} depthWrite={false} /></mesh>
        <mesh position={[0, 0.56, -0.06]}><cylinderGeometry args={[0.1, 0.087, 0.07, 32]} /><meshStandardMaterial color="#3b2114" roughness={0.6} /></mesh>
        {beans.map(([x, y, z, a], i) => <mesh key={i} position={[x, 0.597 + y, z - 0.06]} rotation-y={a} scale={[1.4, 0.8, 1]}><sphereGeometry args={[0.0085, 8, 6]} /><meshStandardMaterial color={i % 2 ? '#4a2a18' : '#2f190d'} roughness={0.45} /></mesh>)}
        <mesh position={[0, 0.655, -0.06]} material={M.black}><cylinderGeometry args={[0.122, 0.122, 0.014, 32]} /></mesh>
        {/* the cup being filled */}
        <group ref={cup} position={[0, 0.087, 0.09]} visible={false}>
          <Cup at={[0, 0, 0]} />
          <mesh ref={fill} rotation-x={-Math.PI / 2}><circleGeometry args={[0.029, 24]} /><meshStandardMaterial color="#5a331c" roughness={0.3} /></mesh>
        </group>
        <group ref={steam} position={[0, 0.1, 0.09]}>
          {[0, 1, 2, 3].map((i) => <mesh key={i} visible={false}><circleGeometry args={[0.022, 16]} /><meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} /></mesh>)}
        </group>
      </group>
      {/* cups in stacks, sugar, spoons */}
      {[-0.44, -0.35].map((x, s) => Array.from({ length: 5 - s }, (_, i) => <Cup key={`${s}:${i}`} at={[x, TOP + 0.04 + i * 0.017, -0.05 + s * 0.06]} />))}
      {[['#f6f3ea', 0.33], ['#9a6232', 0.44]].map(([c, x]) => (
        <group key={x} position={[x as number, TOP, -0.06]}>
          <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.034, 0.034, 0.1, 24]} /><meshStandardMaterial color={c as string} roughness={0.7} /></mesh>
          <mesh position={[0, 0.107, 0]} material={M.walnut}><cylinderGeometry args={[0.037, 0.037, 0.016, 24]} /></mesh>
        </group>
      ))}
    </group>
  );
}

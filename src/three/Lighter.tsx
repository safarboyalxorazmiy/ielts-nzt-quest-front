/** The lighters the kiosk sells, and their flame. The group's origin is where the flame stands. */
import { type Ref, useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, type Group, type InstancedMesh, Matrix4, type Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial } from 'three';

export interface LighterKind { name: string; kind: string; price: number; colour: string; flip?: boolean }
export const LIGHTERS: LighterKind[] = [
  { name: 'BIC', kind: 'Red', price: 6_000, colour: '#c5161d' }, { name: 'BIC', kind: 'Blue', price: 6_000, colour: '#1c4fa3' },
  { name: 'BIC', kind: 'Yellow', price: 6_000, colour: '#eab51e' }, { name: 'Zippo', kind: 'Steel', price: 95_000, colour: '#c3c6ca', flip: true },
];
const steel = new MeshStandardMaterial({ color: '#d4d7da', metalness: 0.55, roughness: 0.24 }), dull = new MeshStandardMaterial({ color: '#a9acb0', metalness: 0.5, roughness: 0.42 }), dark = new MeshStandardMaterial({ color: '#33353a', metalness: 0.7, roughness: 0.55 }), hole = new MeshBasicMaterial({ color: '#0b0b0c' }), wick = new MeshStandardMaterial({ color: '#cfc6b2', roughness: 1 });
const SPARKS = 14;

export interface LighterParts { set(t: { open: number; wheel: number; flame: number; lean: number; spark: number; now: number }): void }
export function Lighter({ kind, parts }: { kind: number; parts: Ref<LighterParts> }) {
  const lid = useRef<Group>(null), wheel = useRef<Mesh>(null), flame = useRef<Mesh>(null), glow = useRef<Mesh>(null), sparks = useRef<InstancedMesh>(null);
  const L = LIGHTERS[kind];
  const plastic = useMemo(() => new MeshStandardMaterial({ color: L.colour, roughness: 0.18, metalness: 0.02 }), [L]);
  /** A flame: blue and clear at the foot, dark round the wick, gold above, its point wandering; `lean` draws it over to the side. */
  const fire = useMemo(() => new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { now: { value: 0 }, lean: { value: 0 }, size: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float now, lean, size; varying vec2 vUv;
      float h(float n) { return fract(sin(n) * 43758.5453); } float soft(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
      void main() { if (size < 0.01) discard; float y = (vUv.y - 0.04) / (0.9 * size * (0.88 + 0.12 * soft(now * 9.0))), x = (vUv.x - 0.5) * 2.0;
        if (y < 0.0 || y > 1.0) discard;
        x -= lean * y * y * 0.62 + (soft(now * 7.0 + 3.0 - y * 2.2) - 0.5) * 0.5 * y * y + (soft(now * 19.0 - y * 4.0) - 0.5) * 0.12 * y;
        float wide = 0.3 * pow(y + 0.03, 0.42) * pow(1.0 - y, 0.72) * 1.75, d = abs(x) / max(wide, 0.001), in_ = 1.0 - smoothstep(0.62, 1.0, d);
        vec3 gold = mix(vec3(1.0, 0.7, 0.24), vec3(1.0, 0.27, 0.02), smoothstep(0.3, 1.05, y * 0.8 + d * 0.5)), blue = vec3(0.04, 0.14, 0.85);
        float foot = 1.0 - smoothstep(0.04, 0.3, y), hollow = 1.0 - (1.0 - smoothstep(0.1, 0.42, y)) * (1.0 - smoothstep(0.0, 0.75, d)) * 0.85;
        vec3 c = mix(gold * (0.55 + 0.45 * hollow), blue * (0.35 + 0.5 * smoothstep(0.3, 0.9, d)), foot * 0.85);
        gl_FragColor = vec4(c, in_ * mix(0.95, 0.6, foot) * (0.55 + 0.45 * hollow));
        #include <colorspace_fragment>
      }`,
  }), []);
  const warm = useMemo(() => new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k; varying vec2 vUv; void main() { float r = max(0.0, 1.0 - length(vUv) * 2.0); gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * r * r * r * k * 0.34, 1.0); }',
  }), []);
  useImperativeHandle(parts, () => ({ set({ open, wheel: w, flame: f, lean, spark, now }) {
    if (lid.current) lid.current.rotation.z = 2.35 * open;
    if (wheel.current) wheel.current.rotation.y = w;
    if (flame.current) { flame.current.visible = f > 0.01; fire.uniforms.size.value = f; fire.uniforms.lean.value = lean; fire.uniforms.now.value = now; }
    if (glow.current) { glow.current.visible = f > 0.01; warm.uniforms.k.value = f * (0.88 + 0.12 * Math.sin(now * 23) * Math.sin(now * 9.1)); }
    // `spark`: seconds since the flint was last struck
    if (sparks.current) {
      const on = spark >= 0 && spark < 0.16, m = new Matrix4(); sparks.current.visible = on;
      if (on) { for (let i = 0; i < SPARKS; i++) { const a = i * 2.4, v = 0.09 + ((i * 7) % 5) * 0.035, k = spark * (1 + (i % 3) * 0.3), s = Math.max(0, 1 - spark / (0.07 + (i % 4) * 0.03)); m.makeScale(s, s, s); m.setPosition(0.004 + Math.cos(a) * v * k * 0.8, -0.001 + (0.6 + Math.sin(a) * 0.6) * v * k - 2 * k * k * 0.4, Math.sin(a * 1.7) * v * k * 0.5); sparks.current.setMatrixAt(i, m); } sparks.current.instanceMatrix.needsUpdate = true; }
    }
  } }), [fire, warm]);
  return (
    <group>
      {L.flip ? (
        <group position={[0, -0.0195, 0]} scale={[-1, 1, 1]}>
          {/* a steel case, its lid hinged on the side away from the face, and the chimney with its holes */}
          <mesh position={[0, -0.0165, 0]} material={steel}><boxGeometry args={[0.038, 0.033, 0.0128]} /></mesh>
          <mesh position={[0, 0.0004, 0]} material={dull}><boxGeometry args={[0.036, 0.0012, 0.0112]} /></mesh>
          <mesh position={[0, 0.0085, 0]} material={dull}><boxGeometry args={[0.0165, 0.0165, 0.0088]} /></mesh>
          {[-1, 0, 1].flatMap((i) => [0, 1].map((j) => <mesh key={`${i}${j}`} position={[i * 0.0047, 0.006 + j * 0.0052, 0.00445]} material={hole}><circleGeometry args={[0.0014, 12]} /></mesh>))}
          <mesh position={[0, 0.0168, 0]} material={wick}><cylinderGeometry args={[0.0016, 0.0016, 0.006, 8]} /></mesh>
          <mesh ref={wheel} position={[0.0122, 0.0095, 0]} rotation={[Math.PI / 2, 0, 0]} material={dark}><cylinderGeometry args={[0.0036, 0.0036, 0.0052, 18]} /></mesh>
          <group ref={lid} position={[-0.019, 0.001, 0]}><mesh position={[0.019, 0.0105, 0]} material={steel}><boxGeometry args={[0.038, 0.021, 0.0128]} /></mesh></group>
        </group>
      ) : (
        <group position={[0, -0.0145, 0]}>
          <mesh position={[0, -0.029, 0]} scale={[1, 1, 0.52]} material={plastic}><cylinderGeometry args={[0.0122, 0.0118, 0.058, 32]} /></mesh>
          <mesh position={[0, 0.0005, 0]} scale={[1, 1, 0.54]} material={dull}><cylinderGeometry args={[0.0121, 0.0123, 0.0022, 32]} /></mesh>
          {/* the wind-guard round the jet, the wheel with its two bright rims, and the lever for the thumb */}
          <mesh position={[-0.0028, 0.0078, 0]} scale={[1, 1, 0.72]} material={steel}><cylinderGeometry args={[0.0071, 0.0078, 0.0135, 24, 1, true, Math.PI * 0.62, Math.PI * 1.76]} /></mesh>
          <mesh position={[0, 0.0075, 0]} material={dull}><cylinderGeometry args={[0.0014, 0.0014, 0.013, 10]} /></mesh>
          <group position={[0.0066, 0.0088, 0]} rotation-x={Math.PI / 2}>
            <mesh ref={wheel} material={dark}><cylinderGeometry args={[0.0036, 0.0036, 0.0058, 9]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[0, s * 0.0033, 0]} material={steel}><cylinderGeometry args={[0.0042, 0.0042, 0.0013, 22]} /></mesh>)}
          </group>
          <mesh position={[0.0094, 0.0026, 0]} rotation-z={-0.28} material={L.colour === '#c5161d' ? dark : plastic}><boxGeometry args={[0.0068, 0.0028, 0.0086]} /></mesh>
        </group>
      )}
      <mesh ref={flame} position={[0, 0.0135, 0.001]} material={fire}><planeGeometry args={[0.024, 0.031]} /></mesh>
      <mesh ref={glow} position={[0, 0.012, -0.003]} material={warm}><planeGeometry args={[0.15, 0.15]} /></mesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} visible={false} material={SPARK}><sphereGeometry args={[0.00042, 5, 4]} /></instancedMesh>
    </group>
  );
}
const SPARK = new MeshBasicMaterial({ color: '#ffd58a', toneMapped: false });

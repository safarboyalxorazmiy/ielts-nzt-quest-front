import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, MeshStandardMaterial, NormalBlending, Points, PointsMaterial, SRGBColorSpace } from 'three';
import { sky, useDay } from './day';
import { GLOW, MOST, RISE, rockets, updateFireworks } from './rockets';
import { FIREWORKS } from './layout';
import { pose } from './pose';
import { M } from './finishes';
import { FLAT, Sheet } from './shapes';
import { getOutdoors, sfx } from './sound';

const EACH = 240, N = MOST * EACH;
/** The same numbers for the same rocket every frame, without keeping any. */
const rand = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const CARD = new MeshStandardMaterial({ color: '#8f7350', roughness: 0.95 });
const hot = new Color(), white = new Color('#fff6e0'), ember = new Color('#ff7a2a');
/** The box's printed side. */
let boxArt: CanvasTexture | null = null;
function art(): CanvasTexture {
  if (boxArt) return boxArt;
  const c = document.createElement('canvas'); c.width = 512; c.height = 348;
  const g = c.getContext('2d')!, f = g.createLinearGradient(0, 0, 0, 348); f.addColorStop(0, '#12183f'); f.addColorStop(1, '#5a1436'); g.fillStyle = f; g.fillRect(0, 0, 512, 348);
  for (const [x, y, r, h] of [[110, 110, 90, 45], [400, 90, 80, 330], [270, 70, 60, 190]]) for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, q = r * (0.75 + 0.25 * rand(i + x)); g.strokeStyle = `hsla(${h},95%,68%,.9)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, 2.6, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 74px "Arial Narrow", Arial'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#7a0d16'; g.strokeText('FIREWORKS', 256, 226, 450); g.fillStyle = '#ffd95a'; g.fillText('FIREWORKS', 256, 226, 450);
  g.font = '700 24px Arial'; g.fillStyle = '#fff'; g.fillText('LIGHT THE FUSE AND STAND WELL BACK', 256, 296, 440);
  boxArt = new CanvasTexture(c); boxArt.colorSpace = SRGBColorSpace; boxArt.anisotropy = 8;
  return boxArt;
}
/** How bright the sky is lit by them this moment, for the snow. */
export const flash = new Color(0, 0, 0);

export function Fireworks() {
  const { points, pos, col } = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d')!, f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    f.addColorStop(0, '#fff'); f.addColorStop(0.35, 'rgba(255,255,255,.9)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32);
    const geometry = new BufferGeometry(), pos = new BufferAttribute(new Float32Array(N * 3), 3), col = new BufferAttribute(new Float32Array(N * 4), 4);
    geometry.setAttribute('position', pos); geometry.setAttribute('color', col);
    const points = new Points(geometry, new PointsMaterial({ map: new CanvasTexture(c), size: 0.62, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false }));
    points.frustumCulled = false; points.renderOrder = 4;
    return { points, pos, col };
  }, []);
  const tone = useMemo(() => [new Color(), new Color()], []);

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const dark = sky(useDay.getState().h).dark > 0.6;
    updateFireworks(now, dark, new Date());
    // Heard outside, faintly in the lounge, and not at all where people are taking a test.
    const loud = getOutdoors() ? 1 : pose.level === 1 ? 0.3 : 0;
    flash.setRGB(0, 0, 0);
    points.visible = rockets.length > 0;
    // light on the dark sky; by day that would be lost, so there they are drawn as colour
    (points.material as PointsMaterial).blending = dark ? AdditiveBlending : NormalBlending;
    const c = col.array as Float32Array;
    c.fill(0);
    rockets.forEach((r, k) => {
      const t = now - r.at;
      if (t < 0) return;
      if (!r.whistled) { r.whistled = true; sfx.whistle(loud); }
      const put = (i: number, x: number, y: number, z: number, q: Color, a: number) => { pos.setXYZ(k * EACH + i, x, y, z); col.setXYZW(k * EACH + i, q.r, q.g, q.b, a); };
      if (t < RISE) {   // a spark climbing, slowing as it nears the top, with a tail
        tone[0].set('#ffd9a0');
        for (let i = 0; i < 16; i++) {
          const s = Math.max(0, t - i * 0.022) / RISE, e = 1 - (1 - s) ** 2;
          put(i, r.from[0] + (r.to[0] - r.from[0]) * e, r.from[1] + (r.to[1] - r.from[1]) * e, r.from[2] + (r.to[2] - r.from[2]) * e, tone[0], 1 - i / 16);
        }
        return;
      }
      if (!r.banged) { r.banged = true; sfx.bang(loud); }
      const s = t - RISE, willow = r.shape === 'willow', R = (willow ? 7.4 : 6.6) * r.size, out = R * (1 - Math.exp(-2.6 * s)), fall = (willow ? 2 : 0.9) * s * s;
      tone[0].setHSL(willow ? 0.11 : r.hue, 1, 0.62); tone[1].setHSL(willow ? 0.09 : r.hue2, 1, 0.7);
      const fade = Math.max(0, 1 - s / GLOW) ** 0.75;
      for (let i = 0; i < EACH; i++) {
        const j = i - (i % 4), a = rand(r.seed + j) * Math.PI * 2, u = r.shape === 'ring' ? 0 : rand(r.seed + j + 500) * 2 - 1, w = Math.sqrt(1 - u * u), d = r.shape === 'ring' ? 1 : 0.82 + rand(r.seed + j + 900) * 0.18;
        // each star draws a tail of three fainter sparks along the way it came
        const lag = 1 - (i % 4) * (willow ? 0.1 : 0.055), tilt = r.seed % 1.2 - 0.6;
        const x = Math.cos(a) * w * d, y0 = u * d, z = Math.sin(a) * w * d;
        const y = y0 * Math.cos(tilt) - z * Math.sin(tilt) + (r.shape === 'ring' ? x * 0.5 : 0);
        const glint = s > 1.1 ? 0.45 + 0.55 * rand(i + Math.floor(now * 14)) : 1;
        put(i, r.to[0] + x * out * lag, r.to[1] + y * out * lag - fall * lag, r.to[2] + z * out * lag, hot.copy(tone[(j / 4) % 5 === 0 ? 1 : 0]).lerp(white, Math.max(0, 0.9 - s * 2.6)).lerp(ember, Math.max(0, s / GLOW - 0.6) * 1.4), fade * glint * (1 - (i % 4) * 0.24));
      }
      const f = Math.max(0, 1 - s / 0.8) * 0.12;
      flash.r += tone[0].r * f; flash.g += tone[0].g * f; flash.b += tone[0].b * f;
    });
    pos.needsUpdate = col.needsUpdate = true;
  });
  return (
    <group>
      <primitive object={points} />
      {FIREWORKS.map((b) => (
        <group key={b.x} position={[b.x, b.y, b.z]}>
          <Sheet at={[0, 0.012, 0]} size={[1, 0.9]} mat={M.contact} turn={FLAT} />
          <mesh position={[0, 0.17, 0]}><boxGeometry args={[0.5, 0.34, 0.4]} /><meshStandardMaterial map={art()} roughness={0.55} /></mesh>
          {[-0.15, 0, 0.15].flatMap((x) => [-0.1, 0.1].map((z) => <mesh key={`${x}:${z}`} position={[x, 0.36, z]}><cylinderGeometry args={[0.05, 0.05, 0.12, 16]} /><meshStandardMaterial color="#c9b089" roughness={0.85} /></mesh>))}
          <Sheet at={[0, 0.3415, 0]} size={[0.5, 0.4]} mat={CARD} turn={FLAT} />
          <mesh position={[0.25, 0.37, 0.12]} rotation={[0.3, 0, -0.7]}><cylinderGeometry args={[0.005, 0.005, 0.16, 8]} /><meshStandardMaterial color="#3f8a4c" roughness={1} /></mesh>
        </group>
      ))}
    </group>
  );
}

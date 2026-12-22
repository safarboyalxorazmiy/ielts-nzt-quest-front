/** What shiny things on the street reflect: the sky above, the snow and road below and the dark blocks between, redone as the light
 *  changes. Cars and shop windows use it in place of the rooms' reflections. */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { type Texture, BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, type MeshStandardMaterial, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace } from 'three';
import { sky, useDay } from './day';

let now: Texture | null = null;   // for what is loaded after the reflections were last redone
const shiny: { m: MeshStandardMaterial; much: number }[] = [];
export function reflecting<T extends MeshStandardMaterial>(m: T, much = 1): T { shiny.push({ m, much }); if (now) { m.envMap = now; m.envMapIntensity = much; } return m; }

export function useCityReflections() {
  const gl = useThree((s) => s.gl), h = useDay((d) => Math.round(d.h * 4) / 4);
  useEffect(() => {
    const s = sky(h), c = (v: number[], k = 1) => new Color().setRGB((v[0] / 255) * k, (v[1] / 255) * k, (v[2] / 255) * k, SRGBColorSpace), scene = new Scene();
    const dome = new Mesh(new SphereGeometry(80, 32, 20), new ShaderMaterial({ side: BackSide, uniforms: { a: { value: c(s.zenith, 1.1) }, b: { value: c(s.horizon, 1.15) }, g: { value: new Color('#8c8f94').multiplyScalar(1 - 0.93 * s.dark) } },
      vertexShader: 'varying float y; void main() { y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 a, b, g; varying float y; void main() { gl_FragColor = vec4(y < 0.0 ? g : mix(b, a, smoothstep(0.0, 0.7, y)), 1.0); }' }));
    scene.add(dome);
    const box = new BoxGeometry(1, 1, 1), made: MeshBasicMaterial[] = [];
    const put = (x: number, y: number, z: number, w: number, t: number, d: number, col: Color) => { const m = new Mesh(box, made[made.push(new MeshBasicMaterial({ color: col })) - 1]); m.position.set(x, y, z); m.scale.set(w, t, d); scene.add(m); };
    const wall = new Color('#8f8574').multiplyScalar(1 - 0.94 * s.dark), lit = new Color('#ffc98a').multiplyScalar(0.25 + 2.6 * s.dark);
    for (let i = -3; i <= 3; i++) for (const z of [-1, 1]) { const t = 14 + ((i * 7 + 21) % 5) * 5; put(i * 17, t / 2, z * 34, 14, t, 8, wall); if (z < 0) put(i * 17, 1.8, -29.8, 11, 2.6, 0.4, lit); }
    if (s.dark > 0.2) for (let i = -4; i <= 4; i++) for (const z of [-1, 1]) put(i * 14, 6.5, z * 7, 1, 0.25, 1.6, new Color('#ffe2b0').multiplyScalar(9 * s.dark));
    const pm = new PMREMGenerator(gl), target = pm.fromScene(scene, 0.012);
    now = target.texture;
    shiny.forEach(({ m, much }) => { const first = !m.envMap; m.envMap = target.texture; m.envMapIntensity = much; if (first) m.needsUpdate = true; });
    pm.dispose(); dome.geometry.dispose(); dome.material.dispose(); box.dispose(); made.forEach((m) => m.dispose());
    return () => target.dispose();
  }, [gl, h]);
}

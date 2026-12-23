/** The city's houses seen from near: real ones, each fitted to the plot that the skyline (Towers.tsx) gives it. Farther off that drawing
 *  stands in for them, which costs next to nothing; as the visitor comes near, one is put away and the other brought out. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import { Box3, type BufferAttribute, Color, InstancedMesh, Matrix4, type MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { under } from './cityLook';
import { GROUND } from './layout';
import { abroad } from './pose';
import { useProp } from './props';

export type Model = 'soviet' | 'nine' | 'officea' | 'officeb';
/** `face`: which way its front looks, in quarter turns from +z; `from` and `to`: its corners in the skyline's drawing. */
export interface House { model: Model; x: number; z: number; w: number; d: number; h: number; face: number; from: number; to: number }
const NEAR = 210, FAR = 235, UP = new Vector3(0, 1, 0), night = { value: 0 }, TINTS = ['#ffffff', '#f3e6d2', '#e6ddd0', '#dfe3e6', '#f2dccb', '#e9e4cf'].map((c) => new Color(c));
export const lightUp = (dark: number) => { night.value = dark; };
/** Behind some of the dark panes a lamp is lit at night. */
function windows(m: MeshStandardMaterial) {
  const c = m.clone(); under(c);
  c.onBeforeCompile = (s) => {
    s.uniforms.night = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform float night;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 cell = floor(vSpot / vec3(3.1, 3.0, 3.1)); float some = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453), pane = 1.0 - smoothstep(0.08, 0.17, dot(sampledDiffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
        totalEmissiveRadiance += mix(vec3(1.0, 0.66, 0.33), vec3(0.8, 0.88, 1.0), step(0.93, some)) * step(0.62, some) * pane * smoothstep(0.25, 0.8, night) * (0.35 + 0.5 * fract(some * 91.0)); }`);
  };
  c.customProgramCacheKey = () => 'houses';
  return c;
}
function Kind({ model, list, gone }: { model: Model; list: House[]; gone: BufferAttribute }) {
  const parts = useProp(model), out = useRef(new Set<House>()), last = useRef({ x: 1e9, z: 1e9 });
  const made = useMemo(() => {
    const box = new Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox!.clone().applyMatrix4(p.own)); }
    const size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), home = new Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z), q = new Quaternion();
    const where = new Map(list.map((t, i) => { const side = t.face % 2 === 1, w = side ? t.d : t.w, d = side ? t.w : t.d; q.setFromAxisAngle(UP, (t.face * Math.PI) / 2);
      return [t, { m: new Matrix4().compose(new Vector3(t.x, GROUND, t.z), q, new Vector3(w / size.x, t.h / size.y, d / size.z)).multiply(home), c: TINTS[i % TINTS.length] }] as const; }));
    const meshes = parts.map((p) => { const m = new InstancedMesh(p.geometry, windows(p.material as MeshStandardMaterial), list.length); m.count = 0; m.frustumCulled = false; m.userData.flat = true; m.setColorAt(0, TINTS[0]); return m; });
    return { where, meshes };
  }, [parts, list]);
  useFrame(() => {
    const { x, z } = abroad; if (Math.hypot(x - last.current.x, z - last.current.z) < 6) return; last.current = { x, z };
    const was = out.current, now = new Set(list.filter((t) => Math.hypot(t.x - x, t.z - z) < (was.has(t) ? FAR : NEAR)));
    if (made.meshes[0].count === now.size && [...now].every((t) => was.has(t))) return;
    const m4 = new Matrix4(); let n = 0;
    for (const t of now) { const at = made.where.get(t)!; made.meshes.forEach((m, i) => { m.setMatrixAt(n, m4.multiplyMatrices(at.m, parts[i].own)); m.setColorAt(n, at.c); }); n++; }
    for (const m of made.meshes) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const t of list) if (was.has(t) !== now.has(t)) (gone.array as Float32Array).fill(now.has(t) ? 1 : 0, t.from, t.to);
    gone.needsUpdate = true; out.current = now;
  });
  return <>{made.meshes.map((m) => <primitive key={m.uuid} object={m} />)}</>;
}
export function Blocks({ houses, gone }: { houses: House[]; gone: BufferAttribute }) {
  const kinds = useMemo(() => (['soviet', 'nine', 'officea', 'officeb'] as Model[]).map((model) => ({ model, list: houses.filter((t) => t.model === model) })).filter((k) => k.list.length), [houses]);
  return <>{kinds.map((k) => <Suspense key={k.model} fallback={null}><Kind {...k} gone={gone} /></Suspense>)}</>;
}

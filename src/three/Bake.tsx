/** Joins everything inside that never moves into one mesh for each finish, so that a shop of fifty parts is drawn in a few goes.
 *  Leave out what moves by putting it outside, or under a group with userData.live. */
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { BufferAttribute, type BufferGeometry, type Group, type Material, Matrix4, Mesh, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function plain(m: Mesh, to: Matrix4): BufferGeometry {
  const g = m.geometry.clone(), n = g.attributes.position.count, coloured = (m.material as { vertexColors?: boolean }).vertexColors;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && coloured)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  g.morphAttributes = {}; g.clearGroups();
  return g.applyMatrix4(to);
}
/** Plain meshes only. An InstancedMesh also calls itself a 'Mesh', but it is many things drawn at once already, each with a place of its own. */
export const joinable = (q: Object3D) => { const m = q as Mesh & { isInstancedMesh?: boolean }; return !!m.isMesh && m.type === 'Mesh' && !m.isInstancedMesh && !Array.isArray(m.material); };
export function Bake({ children }: { children: ReactNode }) {
  const root = useRef<Group>(null), out = useRef<Group>(null);
  useLayoutEffect(() => {
    const r = root.current!, o = out.current!, sets = new Map<string, { material: Material; lit: boolean; flat: boolean; meshes: Mesh[] }>();
    r.updateWorldMatrix(true, true);
    const back = r.matrixWorld.clone().invert();
    const visit = (q: Object3D, lit: boolean) => {
      if (q.userData.live || !q.visible) return;
      const inner = lit || !!q.userData.lit, m = q as Mesh;
      if (joinable(q)) {
        const material = m.material as Material, key = `${material.uuid}:${inner}:${!!m.userData.flat}`, set = sets.get(key) ?? { material, lit: inner, flat: !!m.userData.flat, meshes: [] };
        set.meshes.push(m); sets.set(key, set);
      }
      q.children.forEach((c) => visit(c, inner));
    };
    visit(r, false);
    const taken: Mesh[] = [], made: Mesh[] = [];
    for (const s of sets.values()) {
      if (s.meshes.length < 2) continue;
      const parts = s.meshes.map((m) => plain(m, new Matrix4().multiplyMatrices(back, m.matrixWorld))), g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      if (!g) continue;
      const mesh = new Mesh(g, s.material); mesh.userData = { lit: s.lit, flat: s.flat }; mesh.castShadow = s.meshes[0].castShadow; mesh.receiveShadow = s.meshes[0].receiveShadow;
      made.push(mesh); o.add(mesh);
      s.meshes.forEach((m) => { m.layers.disableAll(); taken.push(m); });   // still there for React, but no longer drawn
    }
    return () => { taken.forEach((m) => m.layers.set(0)); made.forEach((m) => { o.remove(m); m.geometry.dispose(); }); };
  }, []);
  return <><group ref={root}>{children}</group><group ref={out} /></>;
}

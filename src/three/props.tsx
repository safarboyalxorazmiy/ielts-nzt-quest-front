/** Real things, downloaded (scripts/props.json says from where): furniture, machines, buildings and boats. However many there are of one
 *  thing near each other, it is drawn in one go for each of its finishes; and a file is fetched the first time somebody comes near. */
import { useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo } from 'react';
import { type BufferGeometry, Euler, InstancedMesh, type Material, Matrix4, type Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { at as address } from './assets';
import { under } from './cityLook';
import type { Thing } from './places';

const m4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), v3 = new Vector3(), s3 = new Vector3();
const UP = new Set(['mcd', 'hotel', 'pumps', 'deckchair', 'yacht', 'speedboat', 'sailboat', 'motorboat']), dimmed = new Map<Material, Material>();
/** What stands outside goes blue and dim at night, like the rest of the street. */
function finish(name: string, m: Material): Material {
  if (!UP.has(name) || !(m instanceof MeshStandardMaterial)) return m;
  let d = dimmed.get(m) as MeshStandardMaterial | undefined; if (!d) { d = m.clone(); under(d, `#${m.color.getHexString()}`); dimmed.set(m, d); } return d;
}
export interface Part { geometry: BufferGeometry; material: Material; own: Matrix4 }
export function useProp(name: string): Part[] {
  const { scene } = useGLTF(address(`models/${name}.glb`));
  return useMemo(() => { scene.updateMatrixWorld(true); const out: Part[] = []; scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) out.push({ geometry: m.geometry, material: finish(name, m.material as Material), own: m.matrixWorld.clone() }); }); return out; }, [scene, name]);
}
function Same({ name, at, hide }: { name: string; at: Thing[]; hide?(m: Material): Material }) {
  const parts = useProp(name);
  const meshes = useMemo(() => parts.map((p) => {
    const m = new InstancedMesh(p.geometry, hide ? hide(p.material) : p.material, at.length);
    at.forEach((t, i) => m.setMatrixAt(i, m4.compose(v3.set(t.x, t.y ?? 0, t.z), q4.setFromEuler(e3.set(0, t.turn ?? 0, 0)), s3.setScalar(t.s ?? 1)).multiply(p.own)));
    m.computeBoundingSphere(); return m;
  }), [parts, at, hide]);
  useEffect(() => () => meshes.forEach((m) => m.dispose()), [meshes]);
  return <>{meshes.map((m) => <primitive key={m.uuid} object={m} />)}</>;
}
/** Each where its place says, from the ground at `y`. `hide`: another finish for them, given their own. */
export function Things({ list, y = 0, hide }: { list: Thing[]; y?: number; hide?(m: Material): Material }) {
  const sets = useMemo(() => { const by = new Map<string, Thing[]>(); for (const t of list) by.set(t.n, [...(by.get(t.n) ?? []), t]); return [...by]; }, [list]);
  return <group position-y={y}>{sets.map(([n, at]) => <Suspense key={n} fallback={null}><Same name={n} at={at} hide={hide} /></Suspense>)}</group>;
}

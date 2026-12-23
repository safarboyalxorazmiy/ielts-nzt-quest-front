import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import { type BufferGeometry, type Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { GLTF } from 'three-stdlib';
import { ASSETS } from './assets';
import { GROUND } from './layout';
import { Nearby } from './kit';
import { abroad } from './pose';
import type { Place } from './places';
import { FORMS } from './places';

const SCALE = 0.8;
const SRC_CENTER_X = 10;
const SRC_FRONT_Z = 9;

function prepareMeshes(scene: Object3D) {
  scene.traverse((o: Object3D) => {
    if ((o as Mesh).isMesh) {
      const mesh = o as Mesh;
      const geo = mesh.geometry as BufferGeometry;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const mat = mesh.material as MeshStandardMaterial;
      if (mat) { mat.vertexColors = true; mat.needsUpdate = true; }
    }
  });
}

function Interior() {
  const store = useGLTF(ASSETS.korzinkaStore) as GLTF;
  const products = useGLTF(ASSETS.korzinkaProducts) as GLTF;

  const storeScene = useMemo(() => { const c = store.scene.clone(true); prepareMeshes(c); return c; }, [store.scene]);
  const productsScene = useMemo(() => { const c = products.scene.clone(true); prepareMeshes(c); return c; }, [products.scene]);

  return (
    <group position={[-SRC_CENTER_X * SCALE, GROUND, SRC_FRONT_Z * SCALE]} scale={[SCALE, SCALE, -SCALE]} userData={{ lit: true }}>
      <primitive object={storeScene} />
      <primitive object={productsScene} />
    </group>
  );
}

export function KorzinkaInterior({ place }: { place: Place }) {
  const f = FORMS.market;
  return (
    <Nearby away={() => Math.hypot(abroad.x - place.dx, abroad.z - place.dz)} make={f.d + 10} show={f.d + 15}>
      <Suspense fallback={null}>
        <Interior />
      </Suspense>
    </Nearby>
  );
}

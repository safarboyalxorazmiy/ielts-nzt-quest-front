/** A ready-made model placed in the room: scaled to a height in metres if asked, stood on the floor, centred. */
import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import { Box3, Mesh, type MeshPhysicalMaterial, Vector3 } from 'three';

export function Prop({ url, position, rotationY = 0, height, scale = 1, shadows = false }: {
  url: string; position: [number, number, number]; rotationY?: number; height?: number; scale?: number; shadows?: boolean;
}) {
  const { scene } = useGLTF(url);
  const { object, factor } = useMemo(() => {
    const object = scene.clone(true);
    object.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.castShadow = shadows; m.receiveShadow = shadows; const g = m.material as MeshPhysicalMaterial; if (g.transmission > 0) { g.transmission = 0; g.transparent = true; g.opacity = 0.14; g.depthWrite = false; } } });
    const box = new Box3().setFromObject(object), size = box.getSize(new Vector3()), centre = box.getCenter(new Vector3());
    object.position.set(-centre.x, -box.min.y, -centre.z);   // centred, standing on y = 0
    return { object, factor: height ? height / size.y : scale };
  }, [scene, height, scale, shadows]);
  return (
    <group position={position} rotation-y={rotationY} scale={factor}>
      <primitive object={object} />
    </group>
  );
}

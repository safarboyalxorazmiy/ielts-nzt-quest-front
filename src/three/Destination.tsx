/** A pin over the place the visitor is heading for, large enough to see from down the street. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { type Group, LatheGeometry, MeshBasicMaterial, SphereGeometry, Vector2 } from 'three';
import { useMap } from './journey';
import { abroad } from './pose';

const drop = new LatheGeometry([[0.001, 0], [0.16, 0.42], [0.42, 0.86], [0.56, 1.2], [0.52, 1.52], [0.32, 1.76], [0.001, 1.84]].map(([x, y]) => new Vector2(x, y)), 28), hole = new SphereGeometry(0.3, 20, 14);
const red = new MeshBasicMaterial({ color: '#b5121b' }), pale = new MeshBasicMaterial({ color: '#f4f1ea' });
export function Destination() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current!, t = useMap.getState().target; g.visible = !!t; if (!t) return;
    const d = Math.hypot(t.x - abroad.x, t.z - abroad.z), s = Math.min(9, Math.max(0.6, d / 26)); g.visible = d < 380;
    g.position.set(t.x, 2.9 + s * 0.4 + Math.sin(clock.elapsedTime * 2) * 0.12 * s, t.z); g.scale.setScalar(s); g.rotation.y = Math.atan2(abroad.x - t.x, abroad.z - t.z);
  });
  return <group ref={ref} visible={false}><mesh geometry={drop} material={red} /><mesh geometry={hole} material={pale} position={[0, 1.24, 0.34]} /></group>;
}

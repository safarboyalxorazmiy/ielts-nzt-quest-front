/** A 3D UI panel mounted on the sitter's monitor: HTML content rendered on the screen in world space.
 *  Shown only while the camera is at a station. */
import { Html } from '@react-three/drei';
import type { ReactNode } from 'react';
import type { Station } from './layout';

export function MonitorPanel({ station, children }: { station: Station; children: ReactNode }) {
  return (
    <group position={[station.x, 0, station.z]} rotation-y={station.rot}>
      <Html
        transform
        occlude="blending"
        position={[0, 1.09, -0.19]}
        rotation={[0, Math.PI, 0]}
        scale={0.00135}
        zIndexRange={[20, 10]}
        wrapperClass="monitor-wrapper"
      >
        <div className="screenui">{children}</div>
      </Html>
    </group>
  );
}

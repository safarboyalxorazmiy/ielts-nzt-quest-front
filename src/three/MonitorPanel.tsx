/** A UI mounted on the sitter's monitor: HTML rendered on the screen in world space.
 *  `wide` is the full website panel (a 1024 x 640 page on the same screen); otherwise the small sign-in screen. */
import { Html } from '@react-three/drei';
import type { ReactNode } from 'react';
import type { Station } from './layout';

export function MonitorPanel({ station, wide = false, children }: { station: Station; wide?: boolean; children: ReactNode }) {
  return (
    <group position={[station.x, 0, station.z]} rotation-y={station.rot}>
      <Html
        transform
        position={[0, 1.09, -0.19]}
        scale={wide ? 0.0185 : 0.0343}
        zIndexRange={[20, 10]}
        wrapperClass="monitor-wrapper"
      >
        {wide ? <div className="screensite">{children}</div> : <div className="screenui">{children}</div>}
      </Html>
    </group>
  );
}

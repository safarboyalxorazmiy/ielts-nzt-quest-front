/** The other mock exam centers: the same lobby as the one by the garden, seen through the same glass doors, with a wing of windows beside
 *  it. Going in through a door leads on into the rooms themselves (doorways.ts). */
import { useEffect, useMemo } from 'react';
import { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { sky, useDay } from './day';
import { snowMat } from './Garden';
import { type Branch, BRANCHES, FRONT_DOOR, WING } from './layout';
import { BRICK, brick } from './photo';
import { pose } from './pose';
import { Box, Sheet } from './shapes';
import { lettering } from './shopSigns';
import { Zone } from './stage';
import { M } from './finishes';
import { Lobby } from './Upstairs';
import { reflecting } from './cityAir';

const W = WING, wide = W.maxX - W.minX, deep = W.maxZ - W.minZ, mid = { x: (W.minX + W.maxX) / 2, z: (W.minZ + W.maxZ) / 2 };
const pane = reflecting(new MeshStandardMaterial({ color: '#1a2226', roughness: 0.06, metalness: 0.5, emissive: '#ffd9a3', emissiveIntensity: 0 }), 1.2);
const windows = [1.55, 4.75].flatMap((y) => Array.from({ length: 5 }, (_, i) => ({ x: W.minX + 1.6 + i * 2.7, y })));

function Center({ at }: { at: Branch }) {
  const name = useMemo(() => new MeshBasicMaterial({ map: lettering(at.name, '#f3e6d3'), transparent: true, toneMapped: false }), [at.name]);
  return (
    <group position={[at.dx, 0, at.dz]}>
      <Lobby by={at} />
      <Box at={[mid.x, W.height / 2 - 0.05, mid.z]} size={[wide, W.height, deep]} mat={brick} u={BRICK} v={BRICK} />
      <Box at={[mid.x, W.height + 0.05, mid.z]} size={[wide + 0.2, 0.2, deep + 0.2]} mat={snowMat} />
      {windows.map((w) => (
        <group key={`${w.x}:${w.y}`} position={[w.x, w.y, W.minZ]}>
          <Box at={[0, 0, -0.01]} size={[1.9, 1.9, 0.08]} mat={M.black} /><Box at={[0, 0, -0.03]} size={[1.78, 1.78, 0.08]} mat={pane} />
          <Box at={[0, 0, -0.05]} size={[0.05, 1.8, 0.09]} mat={M.black} /><Box at={[0, -1.0, -0.09]} size={[2.05, 0.07, 0.2]} mat={snowMat} />
        </group>
      ))}
      <Sheet at={[mid.x + 1.2, 3.2, W.minZ - 0.02]} size={[4.2, 0.66]} mat={name} turn={[0, Math.PI, 0]} />
    </group>
  );
}
export function Branches() {
  const h = useDay((d) => d.h);
  useEffect(() => { pane.emissiveIntensity = 0.06 + 0.75 * sky(h).dark; }, [h]);
  return <>{BRANCHES.map((b) => <Zone key={b.name} seen={() => pose.level === 0 && Math.hypot(pose.x - FRONT_DOOR.x - b.dx, pose.z - FRONT_DOOR.z - b.dz) < 260}><Center at={b} /></Zone>)}</>;
}

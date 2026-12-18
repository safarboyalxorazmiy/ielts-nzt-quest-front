/** The speaking room behind the door in the near wall: a desk with an examiner on one side and the candidate's
 *  chair on the other, a plant, a clock, a poster. The door itself is built with the main room (RoomEnvironment). */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import { useRoom } from '../exam/store';
import { pose } from './pose';
import { CanvasTexture, Object3D, SRGBColorSpace } from 'three';
import { ASSETS } from './assets';
import { HumanAvatar } from './HumanAvatar';
import { Prop } from './Prop';
import { SPEAK, SPEAK_CANDIDATE, SPEAK_DESK, SPEAK_EXAMINER } from './layout';

const W = SPEAK.x1 - SPEAK.x0, D = SPEAK.z1 - SPEAK.z0, CX = (SPEAK.x0 + SPEAK.x1) / 2, CZ = (SPEAK.z0 + SPEAK.z1) / 2, H = SPEAK.height;

function poster(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 704;
  const g = c.getContext('2d')!;
  g.fillStyle = '#10213f'; g.fillRect(0, 0, 512, 704);
  g.fillStyle = '#d8232a'; g.fillRect(0, 0, 512, 22);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '800 64px system-ui, Arial'; g.fillText('SPEAKING', 256, 200);
  g.font = '700 40px system-ui, Arial'; g.fillText('TEST', 256, 252);
  g.font = '500 30px system-ui, Arial'; g.fillStyle = '#b9c6e0';
  ['Part 1 · Introduction', 'Part 2 · Long turn', 'Part 3 · Discussion'].forEach((t, i) => g.fillText(t, 256, 370 + i * 62));
  g.fillStyle = '#ffd23f'; g.font = '700 34px system-ui, Arial'; g.fillText('11–14 minutes', 256, 620);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

export function SpeakingRoom() {
  const furniture = useGLTF(ASSETS.station);
  const parts = useMemo(() => {
    const find = (n: string) => furniture.scene.children.find((c) => c.name === n) as Object3D;
    return { desk: find('desk').clone(), chairs: [find('chair').clone(), find('chair').clone()] };
  }, [furniture]);
  const art = useMemo(poster, []);
  const examiner = useRoom((s) => s.examiner);
  // A different examiner each visit: a new one is drawn as the visitor leaves the room, so the swap is never seen.
  const inside = useRef(false);
  useFrame(() => {
    const now = pose.x > SPEAK.x0 && pose.x < SPEAK.x1 && pose.z > SPEAK.z0 && pose.z < SPEAK.z1;
    if (inside.current && !now && useRoom.getState().phase === 'walking') useRoom.getState().newExaminer();
    inside.current = now;
  });
  const wall = <meshStandardMaterial color="#ebe6da" roughness={0.95} />;

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0.002, CZ]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#b89d78" roughness={0.55} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#efece6" roughness={0.95} emissive="#6c6c6a" />
      </mesh>
      {[SPEAK.x0, SPEAK.x1].map((x) => (
        <mesh key={x} position={[x + (x < 0 ? 0.05 : -0.05), H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      ))}
      <mesh position={[CX, H / 2, SPEAK.z1 - 0.05]}><boxGeometry args={[W, H, 0.1]} />{wall}</mesh>
      {[-0.9, 0.9].map((dz) => (
        <mesh key={dz} rotation-x={Math.PI / 2} position={[CX, H - 0.006, SPEAK_DESK.z + dz]}>
          <planeGeometry args={[1.2, 0.6]} /><meshBasicMaterial color="#fff4e0" toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[CX, 2.5, SPEAK_DESK.z]} color="#ffe6c0" intensity={4} distance={9} decay={2} />

      {/* the desk, with the candidate's chair on one side and the examiner's on the other */}
      <group position={[SPEAK_DESK.x, 0, SPEAK_DESK.z]}><primitive object={parts.desk} /></group>
      {[SPEAK_CANDIDATE, SPEAK_EXAMINER].map((s, i) => (
        <group key={s.seat} position={[s.x, 0, s.z]} rotation-y={s.rot}>
          <group position={[0, 0, 0.62]}><primitive object={parts.chairs[i]} /></group>
        </group>
      ))}
      <group position={[SPEAK_DESK.x, 0.76, SPEAK_DESK.z]}>
        <mesh position={[-0.3, 0, 0.1]} rotation-y={0.15}><boxGeometry args={[0.3, 0.012, 0.21]} /><meshStandardMaterial color="#fafafa" /></mesh>
        <mesh position={[-0.28, 0.012, 0.12]} rotation-y={-0.1}><boxGeometry args={[0.3, 0.012, 0.21]} /><meshStandardMaterial color="#f1efe8" /></mesh>
        <mesh position={[0.35, 0.02, 0.05]}><boxGeometry args={[0.12, 0.04, 0.08]} /><meshStandardMaterial color="#222428" /></mesh>
        <mesh position={[0.35, 0.042, 0.05]}><sphereGeometry args={[0.008, 8, 8]} /><meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
      </group>
      <Suspense fallback={null}>
        <HumanAvatar key={examiner} station={SPEAK_EXAMINER} avatar={examiner} headset={false} examiner />
      </Suspense>

      {/* the room's dressing */}
      <mesh position={[SPEAK.x1 - 0.12, 1.55, SPEAK_DESK.z]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[0.6, 0.82]} /><meshBasicMaterial map={art} toneMapped={false} />
      </mesh>
      <Suspense fallback={null}>
        <Prop url={ASSETS.wallClock} position={[SPEAK_DESK.x, 2.15, SPEAK.z1 - 0.1]} rotationY={Math.PI} height={0.36} />
        <Prop url={ASSETS.plant} position={[SPEAK.x0 + 0.45, 0, SPEAK.z1 - 0.5]} height={1.35} />
        <Prop url={ASSETS.plant} position={[SPEAK.x1 - 0.45, 0, SPEAK.z0 + 0.5]} height={1.1} />
      </Suspense>
    </group>
  );
}

useGLTF.preload(ASSETS.station);

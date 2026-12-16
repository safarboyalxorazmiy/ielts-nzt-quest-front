/** A small private speaking booth: table, two chairs, an examiner avatar across the desk.
 *  Sits in its own corner of the world; the camera teleports to it when the user chooses "Speaking". */
import { Html, useGLTF } from '@react-three/drei';
import { useRoom } from '../exam/store';
import { sfx } from './sound';
import { useMemo } from 'react';
import { Group, Mesh, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
import { SeatedAnimation } from './avatarAnimation';
import { useEffect } from 'react';

/** The booth is placed far from the main room so its geometry is only visible when the camera is there. */
export const BOOTH_ORIGIN: [number, number, number] = [60, 0, -60];
export const BOOTH_EYE: [number, number, number]    = [60, 1.24, -59.4]; // candidate
export const BOOTH_LOOK: [number, number, number]   = [60, 1.24, -60.8]; // looks at the examiner
export const BOOTH_EXIT: [number, number, number]   = [60, 1.65, -58.4]; // standing exit, before fade-back

const HIPS = new Vector3(0, 0.6, 0.62);

export function SpeakingBooth() {
  const chair = useGLTF(ASSETS.station);
  const examinerModel = useGLTF(ASSETS.avatar(1));   // a female examiner
  const motion = useGLTF(ASSETS.sitting(1));

  const examiner = useMemo(() => {
    const root = new Group();
    const body = clone(examinerModel.scene);
    body.traverse((o) => { const m = o as Mesh; if (m.isMesh) m.castShadow = true; });
    root.add(body);
    const animation = new SeatedAnimation(body, motion.animations, 0);
    const where = (name: string) => body.getObjectByName(name)!.getWorldPosition(new Vector3());
    root.updateMatrixWorld(true);
    const knees = where('Bip01_L_Calf').add(where('Bip01_R_Calf')).multiplyScalar(0.5).sub(where('Bip01_Pelvis'));
    body.rotation.y = Math.PI - Math.atan2(knees.x, knees.z);
    root.updateMatrixWorld(true);
    body.position.add(HIPS.clone().sub(where('Bip01_Pelvis')));
    return { root, animation };
  }, [examinerModel, motion]);

  useEffect(() => { examiner.animation.start(); return () => examiner.animation.dispose(); }, [examiner]);

  // examiner sits across the table, rotated 180° to face the candidate (camera).
  const chairMesh = useMemo(() => {
    const parts = chair.scene.children.find((c) => c.name === 'chair');
    return parts ? clone(parts) : null;
  }, [chair]);

  return (
    <group position={BOOTH_ORIGIN}>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#e2e0d8" />
      </mesh>
      {/* in-world panel floating above the table, facing the candidate */}
      <Html transform position={[0, 1.1, -1.0]} rotation={[0, Math.PI, 0]} scale={0.0016} zIndexRange={[20, 10]}>
        <SpeakingBoothPanel />
      </Html>
            {/* Three walls around the booth (leaves +z open so the camera's view starts there) */}
      <mesh position={[0, 1.4, -2.8]} castShadow receiveShadow>
        <boxGeometry args={[6, 2.8, 0.08]} />
        <meshStandardMaterial color="#f7f5ef" />
      </mesh>
      <mesh position={[-2.8, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 2.8, 6]} />
        <meshStandardMaterial color="#f7f5ef" />
      </mesh>
      <mesh position={[ 2.8, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 2.8, 6]} />
        <meshStandardMaterial color="#f7f5ef" />
      </mesh>
      {/* Ceiling light */}
      <mesh position={[0, 2.78, 0]}>
        <boxGeometry args={[1.2, 0.04, 0.3]} />
        <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.7} />
      </mesh>
      {/* Table between examiner and candidate */}
      <mesh position={[0, 0.72, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.04, 0.8]} />
        <meshStandardMaterial color="#9a8368" />
      </mesh>
      {/* table legs */}
      {[-0.6, 0.6].flatMap((x) => [-1.35, -0.65].map((z) => (
        <mesh key={`${x}:${z}`} position={[x, 0.36, z]}>
          <boxGeometry args={[0.04, 0.72, 0.04]} />
          <meshStandardMaterial color="#c9ccd0" metalness={0.4} />
        </mesh>
      )))}
      {/* two chairs, taken from the main station GLB */}
      {chairMesh && (
        <>
          {/* candidate's chair (at BOOTH_EYE z) */}
          <primitive object={chairMesh.clone()} position={[0, 0, -0.6]} rotation={[0, Math.PI, 0]} />
          {/* examiner's chair */}
          <primitive object={chairMesh.clone()} position={[0, 0, -1.6]} />
        </>
      )}
      {/* examiner avatar — sits in the examiner's chair facing the candidate */}
      <group position={[0, 0, -1.6]}>
        <primitive object={examiner.root} />
      </group>
      {/* soft ambient light inside */}
      <pointLight position={[0, 2.5, 0]} intensity={0.9} distance={8} decay={2} />
    </group>
  );
}


function SpeakingBoothPanel() {
  const start = useRoom((s) => s.start);
  const exitBooth = useRoom((s) => s.exitBooth);
  return (
    <div className="screen-booth">
      <p className="eyebrow">Speaking Test · Private Booth</p>
      <h2>You are with the examiner</h2>
      <p>When you are ready, begin. The exam opens in a new tab and the examiner will guide you.</p>
      <button className="primary" onClick={() => { sfx.click(); void start(); }}>Begin speaking test</button>
      <button className="ghost" onClick={() => { sfx.click(); exitBooth(); }}>Leave the booth</button>
    </div>
  );
}

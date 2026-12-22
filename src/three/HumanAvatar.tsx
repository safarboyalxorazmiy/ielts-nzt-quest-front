/** Another candidate, at a station that is really taken: a Rocketbox avatar (MIT) sitting, wearing headphones.
 *  Which face a learner gets is a number the server drew; nobody's name or likeness is shown. */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Group, Mesh, type Object3D, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
import { useRoom } from '../exam/store';
import { SeatedAnimation } from './avatarAnimation';
import type { Station } from './layout';

/** Where the hips go, in the station's own frame. */
const HIPS = new Vector3(0, 0.6, 0.62);

/** `url`, `wear`: another figure than the avatar itself, and what it puts on. `examiner`: no typing, no looking round the room; the head follows the store's examinerManner (talking, listening). */
export function HumanAvatar({ station, avatar, headset = true, examiner = false, url, wear }: { url?: string; wear?: (body: Object3D) => void; station: Station; avatar: number; headset?: boolean; examiner?: boolean }) {
  const model = useGLTF(url ?? ASSETS.avatar(avatar));
  const motion = useGLTF(ASSETS.sitting(avatar));
  const audio = useGLTF(ASSETS.headphones);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const acc = useRef(0);
  const look = useMemo(() => new Vector3(), []);
  const at = useMemo(() => new Vector3(), []);

  const person = useMemo(() => {
    const root = new Group();
    const body = clone(model.scene);
    body.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.frustumCulled = false;      // a skinned mesh's bounds are those of its standing pose
      }
    });
    wear?.(body);
    root.add(body);
    const animation = new SeatedAnimation(body, motion.animations, station.seat,
      examiner ? { typing: false, clips: (name) => name !== 'look' } : {});
    const where = (name: string) => body.getObjectByName(name)!.getWorldPosition(new Vector3());

    // Turn the sitter so the knees point at the desk, then put the hips on the chair.
    root.updateMatrixWorld(true);
    const knees = where('Bip01_L_Calf').add(where('Bip01_R_Calf')).multiplyScalar(0.5).sub(where('Bip01_Pelvis'));
    body.rotation.y = Math.PI - Math.atan2(knees.x, knees.z);
    root.updateMatrixWorld(true);
    body.position.add(HIPS.clone().sub(where('Bip01_Pelvis')));
    root.updateMatrixWorld(true);

    if (headset) {
      const phones = audio.scene.getObjectByName('headset')!.clone();
      phones.position.copy(where('Bip01_Head')).add(new Vector3(0, 0.072, -0.012));
      root.add(phones);
      root.updateMatrixWorld(true);
      body.getObjectByName('Bip01_Head')!.attach(phones);
    }
    return { root, animation };
  }, [model, motion, audio, station, headset, examiner, wear]);

  useEffect(() => {
    person.animation.start();
    gl.shadowMap.needsUpdate = true;
    return () => {
      person.animation.dispose();
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, person]);

  // Fifteen skinned people are the costliest thing in the room. Animate them at 30 Hz, and only
  // those the visitor can see: one behind them or across the room needs no fresh pose this frame.
  useFrame((_, delta) => {
    acc.current += delta;
    const to = person.root.getWorldPosition(at).sub(camera.position);   // a passenger moves with the bus
    const dist = to.length();
    camera.getWorldDirection(look);
    const behind = dist > 2 && to.dot(look) / dist < -0.35;
    const every = dist > 7 ? 1 / 15 : 1 / 30;
    if (examiner) person.animation.manner = useRoom.getState().examinerManner;
    if (behind || acc.current < every) return;
    person.animation.update(Math.min(acc.current, 0.1));
    acc.current = 0;
  });

  return (
    <group position={[station.x, 0, station.z]} rotation-y={station.rot}>
      <primitive object={person.root} />
    </group>
  );
}

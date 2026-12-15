/** Another candidate, at a station that is really taken: a Rocketbox avatar (MIT) sitting, wearing headphones.
 *  Which face a learner gets is a number the server drew; nobody's name or likeness is shown. */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Group, Mesh, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
import { SeatedAnimation } from './avatarAnimation';
import type { Station } from './layout';

/** Where the hips go, in the station's own frame. */
const HIPS = new Vector3(0, 0.6, 0.62);

export function HumanAvatar({ station, avatar }: { station: Station; avatar: number }) {
  const model = useGLTF(ASSETS.avatar(avatar));
  const motion = useGLTF(ASSETS.sitting(avatar));
  const audio = useGLTF(ASSETS.headphones);
  const gl = useThree((s) => s.gl);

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
    root.add(body);
    const animation = new SeatedAnimation(body, motion.animations, station.seat);
    const where = (name: string) => body.getObjectByName(name)!.getWorldPosition(new Vector3());

    // Turn the sitter so the knees point at the desk, then put the hips on the chair.
    root.updateMatrixWorld(true);
    const knees = where('Bip01_L_Calf').add(where('Bip01_R_Calf')).multiplyScalar(0.5).sub(where('Bip01_Pelvis'));
    body.rotation.y = Math.PI - Math.atan2(knees.x, knees.z);
    root.updateMatrixWorld(true);
    body.position.add(HIPS.clone().sub(where('Bip01_Pelvis')));
    root.updateMatrixWorld(true);

    const headset = audio.scene.getObjectByName('headset')!.clone();
    headset.position.copy(where('Bip01_Head')).add(new Vector3(0, 0.072, -0.012));
    root.add(headset);
    root.updateMatrixWorld(true);
    body.getObjectByName('Bip01_Head')!.attach(headset);
    return { root, animation };
  }, [model, motion, audio, station]);

  useEffect(() => {
    person.animation.start();
    gl.shadowMap.needsUpdate = true;
    return () => {
      person.animation.dispose();
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, person]);

  useFrame((_, delta) => person.animation.update(Math.min(delta, 0.1)));

  return (
    <group position={[station.x, 0, station.z]} rotation-y={station.rot}>
      <primitive object={person.root} />
    </group>
  );
}

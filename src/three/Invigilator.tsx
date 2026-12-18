/** A supervisor pacing the aisle, stopping now and then to look at the desks, as in a real test room. A Rocketbox
 *  avatar (MIT) with no walking clip of its own, so the pose is set by hand: arms down, a gentle leg swing. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Bone, Group, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';

type Stop = { x: number; z: number; look?: number; wait?: number };   // look: yaw to face while stopped

const SPEED = 0.8;
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);

/** Turn a bone about a fixed axis of the room-facing body frame, on top of its rest pose. */
function swing(bone: Bone, rest: Quaternion, axis: Vector3, angle: number, body: Object3D) {
  const parent = new Quaternion(), turn = new Quaternion().setFromAxisAngle(axis, angle);
  bone.parent!.getWorldQuaternion(parent);
  const bodyQ = body.getWorldQuaternion(new Quaternion());
  // express the turn in the parent's frame: parent^-1 * body * turn * body^-1 * parent
  const local = parent.clone().invert().multiply(bodyQ).multiply(turn).multiply(bodyQ.clone().invert()).multiply(parent);
  bone.quaternion.copy(local).multiply(rest);
}

export function Invigilator({ avatar, route, start = 0 }: { avatar: number; route: Stop[]; start?: number }) {
  const model = useGLTF(ASSETS.avatar(avatar));
  const root = useRef<Group>(null);
  const state = useRef({ i: start % route.length, x: route[start % route.length].x, z: route[start % route.length].z, yaw: Math.PI, wait: 1 + start, step: 0, amp: 0 });

  const person = useMemo(() => {
    const body = clone(model.scene);
    body.traverse((o) => { const m = o as Mesh; if (m.isMesh) m.frustumCulled = false; });
    const bone = (n: string) => body.getObjectByName(`Bip01_${n}`) as Bone;
    const names = ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'];
    const bones = Object.fromEntries(names.map((n) => [n, bone(n)]));
    const rest = Object.fromEntries(names.map((n) => [n, bones[n].quaternion.clone()]));
    return { body, bones, rest };
  }, [model]);

  useFrame((_, delta) => {
    const g = root.current; if (!g) return;
    const dt = Math.min(delta, 0.05), s = state.current, to = route[s.i];
    let moving = false;
    if (s.wait > 0) {
      s.wait -= dt;
      if (to.look !== undefined) s.yaw += Math.atan2(Math.sin(to.look - s.yaw), Math.cos(to.look - s.yaw)) * Math.min(1, dt * 2.5);
      if (s.wait <= 0) s.i = (s.i + 1) % route.length;
    } else {
      const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz);
      if (d < 0.08) s.wait = to.wait ?? 0.1;
      else {
        moving = true;
        const want = Math.atan2(dx, dz);
        s.yaw += Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)) * Math.min(1, dt * 4);
        const k = Math.min(1, d / 0.5, 1) * SPEED * dt;
        s.x += (dx / d) * k; s.z += (dz / d) * k;
        s.step += SPEED * dt * 4.2;
      }
    }
    s.amp += ((moving ? 1 : 0) - s.amp) * Math.min(1, dt * 5);
    g.position.set(s.x, Math.abs(Math.sin(s.step)) * 0.012 * s.amp, s.z);
    g.rotation.y = s.yaw;

    const { bones, rest, body } = person;
    g.updateMatrixWorld(true);
    const a = Math.sin(s.step) * s.amp;
    const order: [string, Vector3, number][] = [
      ['L_Thigh', X, a * 0.42], ['R_Thigh', X, -a * 0.42],
      ['L_Calf', X, Math.max(0, -a) * 0.6], ['R_Calf', X, Math.max(0, a) * 0.6],
      ['L_UpperArm', Z, -1.2], ['R_UpperArm', Z, 1.2],
      ['L_Forearm', X, -0.25], ['R_Forearm', X, -0.25],
    ];
    for (const [n, axis, ang] of order) { swing(bones[n], rest[n], axis, ang, body); bones[n].updateMatrixWorld(true); }
  });

  return <group ref={root}><primitive object={person.body} /></group>;
}

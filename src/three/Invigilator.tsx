/** A supervisor pacing the aisle, stopping now and then to look at the desks, as in a real test room. A Rocketbox
 *  avatar (MIT) with no walking clip of its own, so the pose is set by hand: arms down, a gentle leg swing. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Bone, Euler, Group, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
import { HALL, SPEAK } from './layout';
import { M } from './finishes';
import { FLAT, Sheet } from './shapes';
import { indoor } from './pose';
import { rest, useToilet } from './toilet';

type Stop = { x: number; z: number; look?: number; wait?: number };   // look: yaw to face while stopped

const SPEED = 0.8;
/** Where every walking person is right now, so doors can open for them. */
export const walkers = new Set<{ x: number; z: number }>();
/** The hanging-arm pose, in radians, tuned by eye: the model's rest pose has its arms half raised. */
const ARM = { down: 0.75, swing: 0, twist: 0, foreY: 0, fore: -0.12, handX: 0, handY: 0, handZ: 0, curl: 0.4 };
const turn = new Quaternion(), euler = new Euler();
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);

/** Turn a bone about a fixed axis of the room-facing body frame, on top of its rest pose. */
export function swing(bone: Bone, rest: Quaternion, axis: Vector3, angle: number, body: Object3D) {
  const parent = new Quaternion(), turn = new Quaternion().setFromAxisAngle(axis, angle);
  bone.parent!.getWorldQuaternion(parent);
  const bodyQ = body.getWorldQuaternion(new Quaternion());
  // express the turn in the parent's frame: parent^-1 * body * turn * body^-1 * parent
  const local = parent.clone().invert().multiply(bodyQ).multiply(turn).multiply(bodyQ.clone().invert()).multiply(parent);
  bone.quaternion.copy(local).multiply(rest);
}

export type Person = ReturnType<typeof buildPerson>;
/** A copy of a character with the bones that walking moves, and how they stand at rest. */
export function buildPerson(scene: Object3D) {
  const body = clone(scene) as Group;
  body.traverse((o) => { const m = o as Mesh; if (m.isMesh) m.frustumCulled = false; });
  const bone = (n: string) => body.getObjectByName(`Bip01_${n}`) as Bone;
  const fingers = ['1', '2', '3', '4'].flatMap((f) => ['', '1', '2'].map((k) => `Finger${f}${k}`));
  const names = ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand',
    ...fingers.flatMap((f) => [`L_${f}`, `R_${f}`])].filter((n) => bone(n));
  const bones = Object.fromEntries(names.map((n) => [n, bone(n)]));
  const rest = Object.fromEntries(names.map((n) => [n, bones[n].quaternion.clone()]));
  return { body, bones, rest };
}

/** One moment of a walk: `step` is how far through the stride, `amp` 0 standing to 1 walking, `reach` 1 with both arms held
 *  out in front (over a basin). */
export function posePerson(g: Group, person: Person, step: number, amp: number, reach = 0) {
  const { bones, rest, body } = person;
  g.updateMatrixWorld(true);
  const a = Math.sin(step) * amp;
  const k = ARM;
  const order: [string, Vector3, number][] = [
    ['L_Thigh', X, a * 0.42], ['R_Thigh', X, -a * 0.42],
    ['L_Calf', X, Math.max(0, -a) * 0.6], ['R_Calf', X, Math.max(0, a) * 0.6],
    ['L_UpperArm', Z, -k.down], ['R_UpperArm', Z, k.down],
    ['L_UpperArm', X, -a * 0.18 + k.swing - reach * 0.55], ['R_UpperArm', X, a * 0.18 + k.swing - reach * 0.55],
    ['L_Forearm', X, -reach * 0.75], ['R_Forearm', X, -reach * 0.75],
  ];
  for (const n of Object.keys(rest)) bones[n].quaternion.copy(rest[n]);
  for (const [n, axis, ang] of order) { swing(bones[n], bones[n].quaternion.clone(), axis, ang, body); bones[n].updateMatrixWorld(true); }
  // Elbows a touch bent, palms turned to the thighs, fingers loosely curled: bends about each bone's own axes.
  const local = (n: string, x: number, y: number, z: number) => { const b = bones[n]; if (b) { b.quaternion.multiply(turn.setFromEuler(euler.set(x, y, z))); b.updateMatrixWorld(true); } };
  for (const [s, m] of [['L', 1], ['R', -1]] as const) {
    local(`${s}_Forearm`, k.twist * m, k.foreY * m, k.fore);
    local(`${s}_Hand`, k.handX * m, k.handY * m, k.handZ);
    for (const n of Object.keys(bones)) if (n.startsWith(`${s}_Finger`)) local(n, 0, 0, k.curl);
  }
}

export function Invigilator({ avatar, route, start = 0 }: { avatar: number; route: Stop[]; start?: number }) {
  const model = useGLTF(ASSETS.avatar(avatar));
  const root = useRef<Group>(null);
  const state = useRef({ i: start % route.length, x: route[start % route.length].x, z: route[start % route.length].z, yaw: Math.PI, wait: 1 + start, step: 0, amp: 0 });

  useEffect(() => { const me = state.current; walkers.add(me); return () => { walkers.delete(me); }; }, []);

  const person = useMemo(() => buildPerson(model.scene), [model]);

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
      // Someone in the way: wait for them to move rather than walk through them.
      const vx = indoor.x - s.x, vz = indoor.z - s.z, gap = Math.hypot(vx, vz);
      const blocked = gap < 0.8 && (vx * dx + vz * dz) / ((gap || 1) * (d || 1)) > 0.35 && useToilet.getState().phase === 'idle';
      if (d < 0.08) s.wait = to.wait ?? 0.1;
      else if (!blocked) {
        moving = true;
        const want = Math.atan2(dx, dz);
        s.yaw += Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)) * Math.min(1, dt * 4);
        const k = Math.min(1, d / 0.5, 1) * SPEED * dt;
        s.x += (dx / d) * k; s.z += (dz / d) * k;
        s.step += SPEED * dt * 4.2;
      }
    }
    s.amp += ((moving ? 1 : 0) - s.amp) * Math.min(1, dt * 5);
    // Behind the closed restroom door nobody can see them: they carry on walking, undrawn.
    g.visible = s.z < HALL.z1 || s.x > SPEAK.x0 || rest.shown;
    if (!g.visible) return;
    g.position.set(s.x, Math.abs(Math.sin(s.step)) * 0.012 * s.amp, s.z);
    g.rotation.y = s.yaw;

    posePerson(g, person, s.step, s.amp);
  });

  return (
    <group ref={root}>
      <primitive object={person.body} />
      {/* the room's shadows are baked, so someone walking brings a soft one of their own */}
      <Sheet at={[0, 0.012, 0]} size={[0.8, 0.8]} mat={M.contact} turn={FLAT} />
    </group>
  );
}

/** The rooms, stood in whichever exam center the visitor is at or near. Everything inside is placed in the rooms' own metres. */
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import { type Camera, type Group, Matrix4 } from 'three';
import { BRANCHES } from './layout';
import { pose, site } from './pose';

export function Site({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null), was = useRef<number | null>(null);
  useFrame(() => {
    const g = ref.current, now = site(); if (!g || now === was.current) return;
    was.current = now;
    const b = now === null ? null : BRANCHES[now];
    g.position.set(b?.dx ?? 0, 0, b?.dz ?? 0); g.rotation.y = ((b?.turn ?? 0) * Math.PI) / 2; g.updateMatrixWorld(true);
  }, -5);
  return <group ref={ref}>{children}</group>;
}
const matrices = BRANCHES.map((b) => { const to = new Matrix4().makeRotationY((b.turn * Math.PI) / 2).setPosition(b.dx, 0, b.dz); return { to, back: to.clone().invert() }; });
const undo = new WeakMap<Camera, Matrix4 | null>();
/** The camera is worked out in the metres `pose` is in. `lower` takes it there from where it was last put, `raise` puts it in the city again. */
export function lower(c: Camera) { const m = undo.get(c); if (m) { c.applyMatrix4(m); undo.set(c, null); } }
export function raise(c: Camera) { if (pose.branch === null) return; const m = matrices[pose.branch]; c.applyMatrix4(m.to); c.updateMatrixWorld(); undo.set(c, m.back); }
/** A copy of the camera's place, and of a way it looks, in the metres `pose` is in. */
export const inward = (v: import('three').Vector3, way = false) => { if (pose.branch !== null) { const m = matrices[pose.branch].back; if (way) v.transformDirection(m); else v.applyMatrix4(m); } return v; };

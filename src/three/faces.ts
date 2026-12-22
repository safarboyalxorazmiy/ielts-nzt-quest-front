/** What makes a face look alive: eyes that blink and move, a head that turns to look, a mouth that talks. */
import { type Bone, type Object3D, Quaternion, Vector3 } from 'three';
import { swing } from './Invigilator';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), NAMES = ['LEye', 'REye', 'MJaw', 'Head', 'Neck'] as const;
interface Lid { bone: Bone; open: Vector3; shut: Vector3 }
export interface Face { lids: Lid[]; bones: Partial<Record<(typeof NAMES)[number], Bone>>; rest: Partial<Record<(typeof NAMES)[number], Quaternion>>; blink: number; yaw: number; pitch: number; eye: number; look: number; next: number; seed: number }
/** How far an upper lid comes down to shut, in metres. */
const LID = 0.0095;
const lid = (f: Face, bone: Bone, shut: Vector3) => { f.lids.push({ bone, open: bone.position.clone(), shut }); };
export function findFace(body: Object3D, seed: number): Face {
  const f: Face = { lids: [], bones: {}, rest: {}, blink: 1 + seed % 3, yaw: 0, pitch: 0, eye: 0, look: 0, next: 0, seed };
  for (const n of NAMES) { const b = body.getObjectByName(`Bip01_${n}`) as Bone | undefined; if (b) { f.bones[n] = b; f.rest[n] = b.quaternion.clone(); } }
  // the lids slide rather than turn: how far down (or, a little, up) they go, in the head's own terms
  body.updateMatrixWorld(true);
  for (const [n, by] of [['LEyeBlinkTop', -LID], ['REyeBlinkTop', -LID], ['LEyeBlinkBottom', LID * 0.15], ['REyeBlinkBottom', LID * 0.15]] as const) {
    const bone = body.getObjectByName(`Bip01_${n}`) as Bone | undefined; if (!bone) continue;
    const at = body.worldToLocal(bone.getWorldPosition(new Vector3())); at.y += by;
    lid(f, bone, bone.parent!.worldToLocal(body.localToWorld(at)));
  }
  return f;
}
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** `to`: where to look, as a turn from straight ahead, or null to let the eyes wander; `talk`: 0 silent to 1 speaking. Call it after the
 *  walk has set the head. */
export function live(f: Face, body: Object3D, t: number, dt: number, to: { yaw: number; pitch: number } | null, talk = 0) {
  if (t > f.next) { f.next = t + 1.6 + ((Math.sin(t * 91.7 + f.seed * 13) + 1) / 2) * 3.5; f.look = Math.sin(t * 57.3 + f.seed * 7) * 0.42; }
  const yaw = to ? clamp(to.yaw, 1.05) : f.look, pitch = to ? clamp(to.pitch, 0.3) : 0.02;
  const eye = f.eye + (clamp(yaw - f.yaw, 0.42) - f.eye) * Math.min(1, dt * 14);   // the eyes go first, the head follows
  f.eye = eye; f.yaw += (yaw * 0.82 - f.yaw) * Math.min(1, dt * 2.6); f.pitch += (pitch - f.pitch) * Math.min(1, dt * 2.6);
  f.blink -= dt; if (f.blink < -0.17) f.blink = 1.8 + ((Math.sin(t * 33.1 + f.seed * 5) + 1) / 2) * 3.6;
  const shut = f.blink < 0 ? Math.sin((-f.blink / 0.17) * Math.PI) : 0;
  const turn = (n: (typeof NAMES)[number], axis: Vector3, by: number, from?: Quaternion) => { const b = f.bones[n]; if (b) { swing(b, from ?? b.quaternion.clone(), axis, by, body); } };
  const nod = talk * 0.05 * Math.sin(t * 2.3 + f.seed);
  turn('Neck', Y, f.yaw * 0.4, f.rest.Neck); f.bones.Neck?.updateMatrixWorld(true);
  turn('Head', Y, f.yaw * 0.6); f.bones.Head?.updateMatrixWorld(true); turn('Head', X, f.pitch + nod); f.bones.Head?.updateMatrixWorld(true);
  for (const s of ['L', 'R'] as const) { turn(`${s}Eye`, Y, eye, f.rest[`${s}Eye`]); }
  f.lids.forEach((l) => { l.bone.position.lerpVectors(l.open, l.shut, shut); });
  turn('MJaw', X, talk * 0.13 * Math.max(0, Math.sin(t * 11 + f.seed) * 0.6 + Math.sin(t * 17.3) * 0.5), f.rest.MJaw);
}

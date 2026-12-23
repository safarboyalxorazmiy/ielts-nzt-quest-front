/** Places the camera every frame: the visitor's own view when walking, and the walk-up, sit-down and get-up moves. */
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { lower, raise } from './Site';
import { useRoom } from '../exam/store';
import { rush } from './coffee';
import { input } from './input';
import { EYE, seatedEye, seatedLook, SPEAK_CANDIDATE, SPEAK_EXAMINER_EYE, standPoint, STATIONS } from './layout';
import { chairs, pose } from './pose';
import { driven, TOP_SPEED } from './wheel';
import { elapsed, IN, keys, OUT, useToilet } from './toilet';

interface Key { at: Vector3; look: Vector3 }

const v = (p: [number, number, number]) => new Vector3(...p);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lookFrom = (at: Vector3, yaw: number, pitch: number) =>
  new Vector3(at.x - Math.sin(yaw) * Math.cos(pitch), at.y + Math.sin(pitch), at.z - Math.cos(yaw) * Math.cos(pitch));
const FOV = 65;   // as set in ExamRoom.tsx
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const WALK_UP = 1.3, SIT = 1.1;
type Eye = { x: number; y: number; z: number; yaw: number; pitch: number };
const turnTo = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const mix = (a: Eye, b: Eye, k: number): Eye => {
  const t = smooth(Math.max(0, Math.min(1, k)));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, yaw: a.yaw + (turnTo(a.yaw, b.yaw) - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t };
};
/** Along a row of keys, each held for its own number of seconds. */
const along = (path: Eye[], times: readonly number[], s: number): Eye => {
  for (let i = 0; i < times.length; i++) { if (s < times[i]) return mix(path[i], path[i + 1], s / times[i]); s -= times[i]; }
  return path[path.length - 1];
};

export function CameraController() {
  const camera = useThree((s) => s.camera);
  const move = useRef<{ phase: 'approaching' | 'leaving'; t: number; from: Key } | null>(null);
  const looking = useRef(new Vector3(0, EYE, 0));
  const glance = useRef({ yaw: 0, pitch: 0 });
  const bobAmp = useRef(0);
  const toiletFrom = useRef<Eye | null>(null);

  const zoom = (more: number) => {
    const c = camera as PerspectiveCamera;
    if (Math.abs(c.fov - FOV - more) > 0.01) { c.fov = FOV + more; c.updateProjectionMatrix(); }
  };
  useFrame((s, delta) => { lower(camera); frame(s, delta); raise(camera); }, -1);
  const frame = ({ clock }: { clock: { elapsedTime: number } }, delta: number) => {
    if (useRoom.getState().phase !== 'walking') zoom(0);
    const { phase, seat, arrived, left } = useRoom.getState();
    const station = seat ? STATIONS[seat - 1] : null;

    // Chairs glide to where they belong: out while someone is getting in or out, in otherwise.
    for (let i = 0; i < 15; i++) {
      const m = move.current;
      const out = m && station && i === seat! - 1 && (m.phase === 'approaching' ? m.t < WALK_UP + SIT * 0.35 : m.t < SIT) ? 1 : 0;
      chairs[i] += (out - chairs[i]) * Math.min(1, delta * 7);
      if (Math.abs(out - chairs[i]) < 0.002) chairs[i] = out;
    }

    if (phase === 'inBooth') {
      // Sit down at the examiner's desk: glide to the chair and look across at the examiner.
      move.current = null;
      const k = 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
      camera.position.lerp(v(seatedEye(SPEAK_CANDIDATE)), k);
      looking.current.lerp(v(SPEAK_EXAMINER_EYE), k);
      camera.lookAt(looking.current);
      return;
    }

    const loo = useToilet.getState();
    if (phase === 'walking' && loo.phase !== 'idle' && loo.stall !== null) {
      // The toilet, in the visitor's own view: in through the cubicle door, turn round, sit down; and out again.
      move.current = null;
      const k = keys(loo.stall), s = elapsed(loo);
      if (!toiletFrom.current) glance.current = { yaw: 0, pitch: 0 };
      if (!toiletFrom.current) toiletFrom.current = { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: pose.yaw, pitch: pose.pitch };
      let e: Eye;
      if (loo.phase === 'entering') e = along([toiletFrom.current, k.doorway, k.inside, k.seated], IN, s);
      else if (loo.phase === 'leaving') e = along([k.seated, k.inside, k.out], OUT, s);
      else {
        // Sitting: the head can turn a little, as in an exam chair.
        glance.current.yaw = Math.max(-1.0, Math.min(1.0, glance.current.yaw - input.look.dx * 0.003));
        glance.current.pitch = Math.max(-0.5, Math.min(0.5, glance.current.pitch - input.look.dy * 0.003));
        e = { ...k.seated, yaw: k.seated.yaw + glance.current.yaw, pitch: k.seated.pitch + glance.current.pitch };
      }
      input.look.dx = input.look.dy = 0;
      camera.position.set(e.x, e.y, e.z);
      looking.current.copy(lookFrom(camera.position, e.yaw, e.pitch));
      camera.lookAt(looking.current);
      return;
    }
    if (toiletFrom.current) { toiletFrom.current = null; glance.current = { yaw: 0, pitch: 0 }; }

    if (phase === 'walking' || phase === 'reserving' || !station) {
      move.current = null;
      // Walking feel: a soft, slow glide. The head dips gently once per footstep and drifts a hair side to side;
      // the view never rolls or jitters, and the motion eases in and out with the walking speed.
      const sp = Math.min(1.6, pose.speed);
      if (sp > 0.02) pose.bob += delta * (4.2 + sp * 1.2) * Math.min(1, sp * 2);
      const target = Math.min(1, sp * 1.4);
      bobAmp.current += (target - bobAmp.current) * Math.min(1, delta * 6);
      const amp = bobAmp.current;
      const bobY = Math.sin(pose.bob * 2) * 0.014 * amp;
      const sway = Math.sin(pose.bob) * 0.008 * amp;
      const cs = Math.cos(pose.yaw), sn = Math.sin(pose.yaw);
      camera.position.set(pose.x + cs * sway, pose.y + EYE + bobY, pose.z - sn * sway);
      // Too much coffee: a tremble, and the view widening with each heartbeat. Not for anyone who has asked for less motion.
      const r = calm ? 0 : rush(), t = clock.elapsedTime;
      const jitter = (f: number) => (Math.sin(t * f) + Math.sin(t * f * 1.73 + 1)) * 0.0042 * r;
      const fast = calm ? 0 : Math.min(1, Math.abs(driven()?.v ?? 0) / TOP_SPEED);   // the view widens with the car's speed
      zoom(8 * fast * fast + r * (9 + 2.5 * Math.max(0, Math.sin(t * 14.6)) ** 6));
      looking.current.copy(lookFrom(camera.position, pose.yaw + jitter(47), pose.pitch + jitter(53)));
      camera.lookAt(looking.current);
      return;
    }

    if (phase === 'approaching' || phase === 'leaving') {
      if (move.current?.phase !== phase) {
        move.current = { phase, t: 0, from: { at: camera.position.clone(), look: looking.current.clone() } };
        glance.current = { yaw: 0, pitch: 0 };
      }
      const m = move.current;
      m.t += Math.min(delta, 0.05);
      const aside: Key = { at: v(standPoint(station)), look: v(seatedLook(station)) };
      const sitting: Key = { at: v(seatedEye(station)), look: v(seatedLook(station)) };
      const [first, second, a, b] = phase === 'approaching'
        ? [aside, sitting, WALK_UP, SIT]
        : [aside, { at: v(standPoint(station)).setY(EYE), look: v(seatedLook(station)) }, SIT, 0.25];
      const leg = m.t < a ? { from: m.from, to: first, k: m.t / a } : { from: first, to: second, k: Math.min(1, (m.t - a) / b) };
      camera.position.lerpVectors(leg.from.at, leg.to.at, smooth(leg.k));
      looking.current.lerpVectors(leg.from.look, leg.to.look, smooth(leg.k));
      camera.lookAt(looking.current);
      if (m.t >= a + b) {
        if (phase === 'approaching') arrived();
        else {
          // Carry on walking from here, looking the way we were.
          const d = looking.current.clone().sub(camera.position).normalize();
          pose.x = camera.position.x;
          pose.z = camera.position.z;
          pose.yaw = Math.atan2(-d.x, -d.z);
          pose.pitch = Math.asin(d.y);
          move.current = null;
          left();
        }
      }
      return;
    }

    // Seated: the head can turn a little.
    move.current = null;
    glance.current.yaw = Math.max(-1.2, Math.min(1.2, glance.current.yaw - input.look.dx * 0.003));
    glance.current.pitch = Math.max(-0.45, Math.min(0.55, glance.current.pitch - input.look.dy * 0.003));
    input.look.dx = input.look.dy = 0;
    camera.position.set(...seatedEye(station));
    const d = v(seatedLook(station)).sub(camera.position).normalize();
    looking.current.copy(lookFrom(camera.position, Math.atan2(-d.x, -d.z) + glance.current.yaw, Math.asin(d.y) + glance.current.pitch));
    camera.lookAt(looking.current);
  };

  return null;
}

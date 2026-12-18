/** Places the camera every frame: the visitor's own view when walking, and the walk-up, sit-down and get-up moves. */
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { Vector3 } from 'three';
import { useRoom } from '../exam/store';
import { input } from './input';
import { EYE, seatedEye, seatedLook, standPoint, STATIONS } from './layout';
import { BOOTH_EYE, BOOTH_LOOK } from './SpeakingBooth';
import { chairs, pose } from './pose';

interface Key { at: Vector3; look: Vector3 }

const v = (p: [number, number, number]) => new Vector3(...p);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lookFrom = (at: Vector3, yaw: number, pitch: number) =>
  new Vector3(at.x - Math.sin(yaw) * Math.cos(pitch), at.y + Math.sin(pitch), at.z - Math.cos(yaw) * Math.cos(pitch));
const WALK_UP = 1.3, SIT = 1.1;

export function CameraController() {
  const camera = useThree((s) => s.camera);
  const move = useRef<{ phase: 'approaching' | 'leaving'; t: number; from: Key } | null>(null);
  const looking = useRef(new Vector3(0, EYE, 0));
  const glance = useRef({ yaw: 0, pitch: 0 });

  useFrame((_, delta) => {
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
      move.current = null;
      camera.position.set(...BOOTH_EYE);
      looking.current.set(...BOOTH_LOOK);
      // let the head glance a bit
      glance.current.yaw = Math.max(-0.6, Math.min(0.6, glance.current.yaw - input.look.dx * 0.003));
      glance.current.pitch = Math.max(-0.3, Math.min(0.3, glance.current.pitch - input.look.dy * 0.003));
      input.look.dx = input.look.dy = 0;
      const d = looking.current.clone().sub(camera.position).normalize();
      const yaw = Math.atan2(-d.x, -d.z) + glance.current.yaw;
      const pitch = Math.asin(d.y) + glance.current.pitch;
      looking.current.copy(lookFrom(camera.position, yaw, pitch));
      camera.lookAt(looking.current);
      return;
    }
    if (phase === 'walking' || phase === 'reserving' || !station) {
      move.current = null;
      // Walking feel: the head rises and falls twice per stride (once per footstep), sways side to side
      // once per stride, and the horizon rolls a touch. All of it fades out smoothly when standing still.
      const sp = Math.min(1.6, pose.speed);
      if (sp > 0.02) pose.bob += delta * (5.2 + sp * 2.4) * Math.min(1, sp * 2);
      const amp = Math.min(1, sp * 1.6) * (0.8 + Math.max(0, sp - 1) * 0.8);
      const bobY = Math.sin(pose.bob * 2) * 0.045 * amp;
      const sway = Math.sin(pose.bob) * 0.035 * amp;
      const cs = Math.cos(pose.yaw), sn = Math.sin(pose.yaw);
      camera.position.set(pose.x + cs * sway, EYE + bobY, pose.z - sn * sway);
      looking.current.copy(lookFrom(camera.position, pose.yaw + Math.sin(pose.bob) * 0.006 * amp, pose.pitch + Math.sin(pose.bob * 2 + 1) * 0.008 * amp));
      camera.lookAt(looking.current);
      camera.rotateZ(Math.sin(pose.bob) * 0.012 * amp);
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
  }, -1);

  return null;
}

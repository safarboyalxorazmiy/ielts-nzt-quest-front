/** Walking and looking: WASD or arrows, mouse (pointer lock, or drag), touch joystick and drag. Picks stations too. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { useRoom } from '../exam/store';
import { input } from './input';
import { nearStation, pickStation, walk } from './layout';
import { pose } from './pose';
import { footstep, blip } from './sound';

const SPEED = 1.8;
const MOUSE = 0.0023;
const TOUCH = 0.0052;

export function PlayerController({ paused, touch }: { paused: boolean; touch: boolean }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const velocity = useRef({ x: 0, z: 0 });
  const dir = useRef(new Vector3());
  const since = useRef(0);
  const step = useRef(0.3);

  useEffect(() => {
    const el = gl.domElement;
    let down: { id: number; x: number; y: number; at: number; moved: number } | null = null;
    const ndc = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      input.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      input.pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2;
    };
    const locked = () => document.pointerLockElement === el;
    const onDown = (e: PointerEvent) => {
      if (down && e.pointerId !== down.id) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 };
      if (!locked()) el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (locked()) {
        input.look.dx += e.movementX;
        input.look.dy += e.movementY;
        if (down) down.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
        return;
      }
      if (e.pointerType === 'mouse') ndc(e);
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.x = e.clientX;
      down.y = e.clientY;
      down.moved += Math.abs(dx) + Math.abs(dy);
      // Dragging pulls the room, so the view turns against the finger.
      input.look.dx -= dx;
      input.look.dy -= dy;
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const tap = down.moved < 8 && performance.now() - down.at < 450 && e.type === 'pointerup';
      down = null;
      if (!tap) return;
      if (!locked()) ndc(e);
      input.click = true;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { phase, hovered, choose, stand } = useRoom.getState();
    const sensitivity = touch ? TOUCH : MOUSE;
    const locked = document.pointerLockElement === gl.domElement;

    if (phase !== 'walking' || paused) {
      input.click = false;
      velocity.current.x = velocity.current.z = 0;
      if (input.interact && phase === 'seated') void stand();
      input.interact = false;
      if (hovered !== null) useRoom.setState({ hovered: null });
      if (phase !== 'seated') input.look.dx = input.look.dy = 0;
      return;
    }

    pose.yaw -= input.look.dx * sensitivity;
    pose.pitch = Math.max(-1.1, Math.min(0.9, pose.pitch - input.look.dy * sensitivity));
    input.look.dx = input.look.dy = 0;

    const k = input.keys;
    const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - input.stick.y;
    const side = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.stick.x;
    const length = Math.max(1, Math.hypot(forward, side));
    const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? SPEED * 1.6 : SPEED;
    const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw);
    const wantX = ((-sin * forward + cos * side) / length) * speed;
    const wantZ = ((-cos * forward - sin * side) / length) * speed;
    const ease = Math.min(1, dt * 10);
    velocity.current.x += (wantX - velocity.current.x) * ease;
    velocity.current.z += (wantZ - velocity.current.z) * ease;
    const next = walk(pose, velocity.current.x * dt, velocity.current.z * dt);
    pose.x = next.x;
    pose.z = next.z;
    const spd = Math.hypot(velocity.current.x, velocity.current.z);
    if (spd > 0.4) { step.current += spd * dt; if (step.current > 0.48) { step.current = 0; footstep(); } } else step.current = 0.3;

    // What is being looked or pointed at: a few times a second is plenty, and every click.
    since.current += dt;
    if (since.current < 0.08 && !input.click && !input.interact) return;
    since.current = 0;
    const centre = true;   // aim from the screen centre (crosshair), game-style
    dir.current.set(centre ? 0 : input.pointer.x, centre ? 0 : input.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const hit = pickStation(camera.position.toArray(), dir.current.toArray() as [number, number, number], touch ? 7 : 6);
    const near = nearStation(pose.x, pose.z);
    const over = hit?.seat ?? (touch ? near : null);
    if (over !== hovered) useRoom.setState({ hovered: over });

    if (input.click) {
      input.click = false;
      if (hit) { blip(); void choose(hit.seat); }
      else if (!touch && !locked) gl.domElement.requestPointerLock?.();
    }
    if (input.interact) {
      input.interact = false;
      const target = hit && hit.distance < 2.6 ? hit.seat : near;
      if (target) { blip(); void choose(target); }
    }
  }, -2);

  return null;
}

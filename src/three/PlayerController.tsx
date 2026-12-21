/** Walking and looking: WASD or arrows, mouse (pointer lock, or drag), touch joystick and drag. Picks stations too. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { useRoom } from '../exam/store';
import { input } from './input';
import type { Spot } from '../exam/store';
import { BASINS, COOLER, DOORS, nearStation, pickStation, REST, SPEAK_CHAIR, STALLS, walk } from './layout';
import { useToilet, VISITOR_STALLS, washing } from './toilet';
import { walkers } from './Invigilator';
import { pose } from './pose';
import { sfx } from './sound';
import { useWater } from './water';

const SPEED = 3.0;
const MOUSE = 0.0038;   // radians per pixel: a quick turn on a Mac trackpad or mouse
const TOUCH = 0.0052;
/** The free (not captured) cursor turns the view a little faster, since it runs out of screen. */
const FREE = 1.8;
/** Holding the free cursor in the outer part of the view turns it steadily, up to this many radians a second. */
const EDGE = 0.78, EDGE_TURN = 2.2;
const edge = { x: 0, inside: false };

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
    const locked = () => document.pointerLockElement === el;
    const onDown = (e: PointerEvent) => {
      if (down && e.pointerId !== down.id) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 };
      // Mouse: the first click captures the pointer (GTA-style) AND still counts as a click.
      if (useRoom.getState().phase !== 'walking') return;   // seated: the mouse stays free, Esc stands up
      if (e.pointerType === 'mouse' && !locked()) el.requestPointerLock?.();
      else if (!locked()) el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (locked()) {
        input.look.dx += e.movementX;   // mouse right -> look right, up -> look up
        input.look.dy += e.movementY;
        if (down) down.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
        return;
      }
      if (e.pointerType === 'mouse') {
        // Not captured yet: moving the mouse still turns the view, so nothing has to be clicked first.
        // Where the free cursor is across the room view: near the left or right edge the view keeps turning (see below).
        const box = el.getBoundingClientRect();
        edge.x = ((e.clientX - box.left) / box.width) * 2 - 1;
        edge.inside = true;
        // A big jump is the pointer coming back into the window, not a turn of the head.
        if (Math.abs(e.movementX) > 120 || Math.abs(e.movementY) > 120) return;
        if (useRoom.getState().phase === 'walking') { input.look.dx += e.movementX * FREE; input.look.dy += e.movementY * FREE; }
        return;
      }
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;   // touch drag-look
      down.x = e.clientX;
      down.y = e.clientY;
      down.moved += Math.abs(dx) + Math.abs(dy);
      input.look.dx -= dx;
      input.look.dy -= dy;
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const tap = down.moved < 8 && performance.now() - down.at < 450 && e.type === 'pointerup';
      down = null;
      if (tap) input.click = true;   // click / tap selects what the crosshair is on
    };
    const onLeave = () => { edge.inside = false; };
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { phase, hovered, choose } = useRoom.getState();
    const sensitivity = touch ? TOUCH : MOUSE;
    const locked = document.pointerLockElement === gl.domElement;

    const loo = useToilet.getState();
    if (phase === 'walking' && !paused && loo.phase !== 'idle') {
      // In a cubicle: the camera is placed by the toilet's own moves; E stands up again.
      if (input.interact && loo.phase === 'sitting') loo.stand();
      input.click = input.interact = false;
      velocity.current.x = velocity.current.z = 0;
      pose.speed = 0;
      if (useRoom.getState().spot) useRoom.setState({ spot: null });
      return;
    }
    if (phase !== 'walking' || paused || washing(loo)) {
      input.click = false;
      velocity.current.x = velocity.current.z = 0;
      pose.speed = 0;
      input.interact = false;
      if (hovered !== null) useRoom.setState({ hovered: null });
      if (useRoom.getState().spot) useRoom.setState({ spot: null });
      if (phase !== 'seated') input.look.dx = input.look.dy = 0;
      return;
    }

    pose.yaw -= input.look.dx * sensitivity;
    if (!touch && !locked && edge.inside && Math.abs(edge.x) > EDGE) {
      const depth = Math.min(1, (Math.abs(edge.x) - EDGE) / (1 - EDGE));
      pose.yaw -= Math.sign(edge.x) * depth * depth * EDGE_TURN * dt;
    }
    pose.pitch = Math.max(-1.1, Math.min(0.9, pose.pitch - input.look.dy * sensitivity));
    input.look.dx = input.look.dy = 0;

    const k = input.keys;
    const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - input.stick.y;
    const side = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.stick.x;
    const length = Math.max(1, Math.hypot(forward, side));
    const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? SPEED * 1.5 : SPEED;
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
    pose.speed = spd / SPEED;   // 0 standing, 1 walking, 1.5 running: drives the head bob
    if (spd > 0.4) { step.current += spd * dt; if (step.current > 0.56) { step.current = 0; sfx.footstep(); } } else step.current = 0.3;

    // What is being looked or pointed at: a few times a second is plenty, and every click.
    since.current += dt;
    if (since.current < 0.08 && !input.click && !input.interact) return;
    since.current = 0;
    const centre = true;   // aim from the screen centre (crosshair), game-style
    dir.current.set(centre ? 0 : input.pointer.x, centre ? 0 : input.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const hit = pickStation(camera.position.toArray(), dir.current.toArray() as [number, number, number], touch ? 7 : 6);
    const near = nearStation(pose.x, pose.z);
    const over = hit?.seat ?? (touch ? near : null);

    // The door to the speaking room and the chair at the examiner's desk: looked at from close by.
    let spot: Spot = null;
    if (!hit) {
      const f = dir.current, flat = Math.hypot(f.x, f.z) || 1;
      const facing = (tx: number, tz: number) => { const dx = tx - pose.x, dz = tz - pose.z, d = Math.hypot(dx, dz) || 1; return { d, dot: (dx * f.x + dz * f.z) / (d * flat) }; };
      DOORS.forEach((d, i) => { const at = facing(d.x, d.z); if (!spot && !d.open && at.d < 3.0 && at.dot > 0.8) spot = i ? 'door1' : 'door0'; });
      const chair = facing(SPEAK_CHAIR[0], SPEAK_CHAIR[2]);
      if (!spot && DOORS[1].open && chair.d < 1.9 && chair.dot > 0.5) spot = 'chair';
      const cooler = facing((COOLER.minX + COOLER.maxX) / 2, (COOLER.minZ + COOLER.maxZ) / 2);
      if (!spot && DOORS[0].open && cooler.d < 1.5 && cooler.dot > 0.55) spot = 'cooler';
      const aim: { stall: number | null; basin: number | null } = { stall: null, basin: null };
      if (!spot && pose.z > REST.z0) {
        // Of the cubicles and basins within reach, the one looked at most directly; not one somebody else is using.
        let best = 0.6;
        for (const i of VISITOR_STALLS) {
          const st = STALLS[i], at = facing(st.x, st.front);
          const taken = [...walkers].some((w) => Math.abs(w.x - st.x) < st.width / 2 && w.z > st.front - 0.3);
          if (!taken && at.d < 1.4 && at.dot > best) { best = at.dot; spot = 'stall'; aim.stall = i; }
        }
        BASINS.forEach((b, i) => {
          const at = facing(b.x, b.z);
          const taken = [...walkers].some((w) => Math.abs(w.z - b.z) < 0.4 && Math.abs(w.x - b.x) < 0.9);
          if (!taken && at.d < 1.2 && at.dot > best) { best = at.dot; spot = 'basin'; aim.basin = i; aim.stall = null; }
        });
      }
      loo.aim = aim;
    }
    if (spot !== useRoom.getState().spot) useRoom.setState({ spot });
    const act = (s: NonNullable<Spot>) => {
      if (s === 'cooler') { useWater.getState().drink(); return; }
      if (s === 'stall') { if (loo.aim.stall !== null) loo.use(loo.aim.stall); return; }
      if (s === 'basin') { if (loo.aim.basin !== null) loo.wash(loo.aim.basin); return; }
      sfx.click();
      if (s === 'chair') useRoom.getState().enterBooth(); else useRoom.getState().openDoor(s === 'door0' ? 0 : 1);
    };
    if (over !== hovered) { useRoom.setState({ hovered: over }); const s = over && useRoom.getState().room?.seats[over - 1]; if (s && (s.state === 'available' || s.state === 'mine')) sfx.hover(); }

    if (input.click) {
      input.click = false;
      if (hit) { sfx.click(); void choose(hit.seat); }
      else if (spot) act(spot);
      else if (!touch && !locked) gl.domElement.requestPointerLock?.();
    }
    if (input.interact) {
      input.interact = false;
      const target = hit && hit.distance < 2.6 ? hit.seat : near;
      if (target) { sfx.click(); void choose(target); }
      else if (spot) act(spot);
    }
  }, -2);

  return null;
}

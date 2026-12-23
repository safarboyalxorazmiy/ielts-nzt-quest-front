/** Walking and looking: WASD or arrows, mouse (pointer lock, or drag), touch joystick and drag. Picks stations too. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { useCertificate } from '../exam/certificate';
import { useRoom } from '../exam/store';
import { input } from './input';
import type { Spot } from '../exam/store';
import { GROUND, landY, roadAt, ASHTRAY, BASINS, cabAt, CERTIFICATE, COFFEE_BAR, COOLER, DOORS, FIREWORKS, floorAt, LIFTS, nearStation, onRoad, onTerrace, outdoors, inStreet, KIOSK, COUNTER_Z, SAND, shopAt, SHOP_DOORS, pickStation, inGarden, REST, ROOM, SHAFT, SNOWMAN, SPEAK_CHAIR, STALLS, UP, VENDING, walk } from './layout';
import { inPlot } from './roadPlan';
import { useToilet, VISITOR_STALLS, washing } from './toilet';
import { walkers } from './Invigilator';
import { pose } from './pose';
import { inward } from './Site';
import { PLACES, placeAt, tillOf, WINDOWS } from './places';
import { fitness, useDesk } from './services';
import { ashore, boatAt, castOff, leaveBoat, sailing, steer } from './helm';
import { sfx } from './sound';
import { cat } from './catState';
import { rush, useCoffee } from './coffee';
import { aimed, buttonAt, callLift, liftFaced, pressButton, rideLift } from './lifts';
import { light, showing } from './rockets';
import { takeOut, smoke } from './smoke';
import { cigarettes, useShop } from './shop';
import { board, busAt, carry, dropRide, ring, riding } from './ride';
import { snackAt, useSnacks } from './snacks';
import { SNOWMAN_STAGES, useSnow } from './snow';
import { useWater } from './water';
import { throughDoor } from './doorways';
import { mind } from './guest';
import { carAt, driving, driven, drivePlayer, getIn, getOut, leaveCar } from './wheel';

const SPEED = 3.0;
const MOUSE = 0.0038;   // radians per pixel: a quick turn on a Mac trackpad or mouse
const TOUCH = 0.0052;
/** The free (not captured) cursor turns the view a little faster, since it runs out of screen. */
const FREE = 1.8;
/** Holding the free cursor in the outer part of the view turns it steadily, up to this many radians a second. */
const EDGE = 0.78, EDGE_TURN = 2.2;
const edge = { x: 0, inside: false };

/** Takes out and lights one of the cigarettes in the visitor's packet, if they have any and are out of doors. */
function smokeOne(now: number, outside: boolean) {
  const { say } = useRoom.getState();
  if (smoke.at !== null || smoke.taking !== null) return;
  if (!cigarettes(useShop.getState())) say('You have no cigarettes. The kiosk by the road sells them.');
  else if (useShop.getState().lighter === null) say('You have no lighter. The kiosk by the road sells them.');
  else if (!outside) say('No smoking inside. Go out first.');
  else takeOut(now);
}

export function PlayerController({ paused, touch }: { paused: boolean; touch: boolean }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const velocity = useRef({ x: 0, z: 0 });
  const dir = useRef(new Vector3());
  const seen = useRef(new Vector3());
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
    // A tap is answered as the finger lifts. The click the browser would send after it must not land on whatever that tap has just opened.
    const noClick = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchend', noClick, { passive: false });
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('touchend', noClick);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const { phase, hovered, choose } = useRoom.getState(), enter = input.enter; input.enter = false;
    const sensitivity = touch ? TOUCH : MOUSE;
    const locked = document.pointerLockElement === gl.domElement;

    const loo = useToilet.getState();
    if (phase !== 'walking' && phase !== 'reserving') { dropRide(); leaveCar(); leaveBoat(); }
    mind(dt, driven(), phase === 'walking' && !paused);
    if (riding() || driving() || sailing()) {
      // On the bus or at the wheel: they are carried along, whatever else is open on the screen, and can look about and smoke.
      const free = phase === 'walking' && !paused, k = input.keys, looked = free && (input.look.dx !== 0 || input.look.dy !== 0);
      if (free) {
        pose.yaw -= input.look.dx * sensitivity;
        if (!driving() && !touch && !locked && edge.inside && Math.abs(edge.x) > EDGE) pose.yaw -= Math.sign(edge.x) * ((Math.abs(edge.x) - EDGE) / (1 - EDGE)) ** 2 * EDGE_TURN * dt;
        pose.pitch = Math.max(-1.1, Math.min(0.9, pose.pitch - input.look.dy * sensitivity));
      }
      const f = !free ? 0 : (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - input.stick.y;
      const s = !free ? 0 : (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.stick.x;
      if (free && driving() && enter) getOut();
      else if (free && input.interact && !driving()) { if (sailing()) ashore(); else ring(); }
      else if (free && input.click && !touch && !locked) gl.domElement.requestPointerLock?.();
      if (free && input.light) smokeOne(clock.elapsedTime, true);
      input.click = input.interact = input.light = false;
      input.look.dx = input.look.dy = 0;
      if (driving()) { velocity.current.x = velocity.current.z = 0; drivePlayer(dt, f, s, looked); }
      else if (sailing()) { velocity.current.x = velocity.current.z = 0; steer(dt, f, s); }
      else {
        const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw), slow = (SPEED * 0.5) / Math.max(1, Math.hypot(f, s)), ease = Math.min(1, dt * 10);
        velocity.current.x += ((-sin * f + cos * s) * slow - velocity.current.x) * ease;
        velocity.current.z += ((-cos * f - sin * s) * slow - velocity.current.z) * ease;
        carry(dt, velocity.current.x, velocity.current.z);
      }
      pose.speed = 0;
      if (hovered !== null) useRoom.setState({ hovered: null });
      if (useRoom.getState().spot) useRoom.setState({ spot: null });
      return;
    }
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
    const hurry = 1 + rush() + fitness();   // too much coffee; an hour in the gym
    const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw);
    const wantX = ((-sin * forward + cos * side) / length) * speed * hurry;
    const wantZ = ((-cos * forward - sin * side) / length) * speed * hurry;
    const ease = Math.min(1, dt * 10);
    velocity.current.x += (wantX - velocity.current.x) * ease;
    velocity.current.z += (wantZ - velocity.current.z) * ease;
    const next = walk(pose, velocity.current.x * dt, velocity.current.z * dt, pose.level, pose.branch);
    pose.x = next.x;
    pose.z = next.z;
    const faced = pose.yaw; throughDoor();
    if (pose.yaw !== faced) {   // into rooms that are turned another way: their step goes on as it was
      const a = pose.yaw - faced, { x, z } = velocity.current; velocity.current.x = x * Math.cos(a) + z * Math.sin(a); velocity.current.z = z * Math.cos(a) - x * Math.sin(a);
    }
    const away = pose.branch !== null;   // in another center, where there are no stairs, lifts or garden
    // Up the stairs or in a lift the floor itself rises; past half way they are on the other floor.
    const floor = away ? 0 : floorAt(pose.x, pose.z, pose.level), cabin = away ? -1 : cabAt(pose.x, pose.z);
    pose.y = cabin >= 0 ? floor : pose.y + (floor - pose.y) * Math.min(1, dt * 14);
    if (cabin >= 0 || (floor > 0.01 && floor < UP - 0.01)) pose.level = floor > UP / 2 ? 1 : 0;
    const outside = pose.level ? onTerrace(pose.x, pose.z) : !away && outdoors(pose.x, pose.z);
    const snowy = outside && (pose.level > 0 || inGarden(pose.x, pose.z) || inPlot(pose.x, pose.z));
    const spd = Math.hypot(velocity.current.x, velocity.current.z);
    pose.speed = spd / SPEED;   // 0 standing, 1 walking, 1.5 running: drives the head bob
    if (spd > 0.4) { step.current += spd * dt; if (step.current > 0.56) { step.current = 0; if (snowy) sfx.snowStep(); else sfx.footstep(); } } else step.current = 0.3;

    if (input.light) { input.light = false; smokeOne(clock.elapsedTime, outside); }

    // What is being looked or pointed at: a few times a second is plenty, and every click.
    since.current += dt;
    if (since.current < 0.08 && !input.click && !input.interact && !enter) return;
    since.current = 0;
    const centre = true;   // aim from the screen centre (crosshair), game-style
    dir.current.set(centre ? 0 : input.pointer.x, centre ? 0 : input.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const eye = inward(seen.current.copy(camera.position)); inward(dir.current, true);   // as the rooms have them, inside another center
    // stations are only for whoever is in their room: they are not to be picked through its walls
    const here = !pose.level && pose.z < ROOM.front && Math.abs(pose.x) < ROOM.halfWidth && pose.z > ROOM.back;
    const hit = !here ? null : pickStation(eye.toArray(), dir.current.toArray() as [number, number, number], touch ? 7 : 6);
    const near = here ? nearStation(pose.x, pose.z) : null;
    const over = hit?.seat ?? (touch ? near : null);

    // The door to the speaking room and the chair at the examiner's desk: looked at from close by.
    let spot: Spot = null;
    aimed.button = cabin >= 0 ? buttonAt(cabin, eye, dir.current) : null;
    const ahead = (o: { x: number; z: number }, reach: number, dot: number) => {
      const dx = o.x - pose.x, dz = o.z - pose.z, d = Math.hypot(dx, dz) || 1, f = dir.current;
      return d < reach && (dx * f.x + dz * f.z) / (d * (Math.hypot(f.x, f.z) || 1)) > dot;
    };
    const shop = pose.level || away ? -1 : shopAt(pose.x, pose.z), place = pose.level || away ? -1 : placeAt(pose.x, pose.z);
    const hatch = away || pose.level ? undefined : WINDOWS.find((w) => ahead(w, 1.9, 0.6));
    if (shop >= 0) {
      if (ahead({ x: SHOP_DOORS[shop].x, z: COUNTER_Z - 0.6 }, 2.1, 0.6)) spot = 'order';
    } else if (place >= 0) {
      if (ahead(tillOf(PLACES[place]), 2.5, 0.55)) spot = 'service';
    } else if (hatch) {
      spot = 'service';
    } else if (outside && !pose.level && (boatAt(pose, dir.current) ?? -1) >= 0) {
      spot = 'boat';
    } else if (outside && !pose.level && inStreet(pose.x, pose.z)) {
      if (!onRoad(pose.z) && ahead({ x: KIOSK.maxX - 0.2, z: (KIOSK.minZ + KIOSK.maxZ) / 2 }, 2.3, 0.7) && pose.x > KIOSK.maxX) spot = 'kiosk';
      else if (busAt(pose, dir.current.z)) spot = 'bus';
      else if (carAt(pose, dir.current) !== null) spot = 'car';
    } else if (outside && !pose.level && carAt(pose, dir.current) !== null) {
      spot = 'car';   // left somewhere off the street
    } else if (outside) {
      const box = FIREWORKS.findIndex((b, i) => i === pose.level && ahead(b, 1.7, 0.8));
      spot = box >= 0 && !showing() ? 'fireworks' : !pose.level && ahead(cat, 1.7, 0.75) ? 'cat'
        : !pose.level && smoke.at === null && ahead(ASHTRAY, 1.5, 0.8) ? 'ashtray'
        : !pose.level && ahead(SNOWMAN, 1.9, 0.8) && useSnow.getState().stage < SNOWMAN_STAGES ? 'snowman' : !pose.level && (pose.x > SAND || Math.abs(landY(pose.x, pose.z) - GROUND) > 0.01) && !roadAt(pose.x, pose.z) ? null : 'snow';
    } else if (cabin >= 0 || (!away && LIFTS.some((l) => ahead({ x: SHAFT.minX, z: l.z }, 1.9, 0.8)))) {
      spot = 'lift';
    } else if (!hit && !pose.level) {
      const f = dir.current, flat = Math.hypot(f.x, f.z) || 1;
      const facing = (tx: number, tz: number) => { const dx = tx - pose.x, dz = tz - pose.z, d = Math.hypot(dx, dz) || 1; return { d, dot: (dx * f.x + dz * f.z) / (d * flat) }; };
      DOORS.forEach((d, i) => { const at = facing(d.x, d.z); if (!spot && !d.open && at.d < 3.0 && at.dot > 0.8) spot = i ? 'door1' : 'door0'; });
      const chair = facing(SPEAK_CHAIR[0], SPEAK_CHAIR[2]);
      if (!spot && DOORS[1].open && chair.d < 1.9 && chair.dot > 0.5) spot = 'chair';
      const cooler = facing((COOLER.minX + COOLER.maxX) / 2, (COOLER.minZ + COOLER.maxZ) / 2);
      if (!spot && (DOORS[0].open || pose.z > ROOM.front) && cooler.d < 1.5 && cooler.dot > 0.55) spot = 'cooler';
      const machine = facing(VENDING.maxX, (VENDING.minZ + VENDING.maxZ) / 2);
      if (!spot && (DOORS[0].open || pose.z > ROOM.front) && machine.d < 1.5 && machine.dot > 0.7) {
        spot = 'snacks';
        const aim = snackAt(eye, f);
        if (aim !== useSnacks.getState().aim) useSnacks.setState({ aim });
      }
      const bar = facing((COFFEE_BAR.minX + COFFEE_BAR.maxX) / 2, COFFEE_BAR.minZ + 0.2);
      if (!spot && (DOORS[0].open || pose.z > ROOM.front) && bar.d < 1.6 && bar.dot > 0.75) spot = 'coffee';
      const frame = facing(CERTIFICATE.x, CERTIFICATE.z);
      if (!spot && (DOORS[0].open || pose.z > ROOM.front) && pose.z > CERTIFICATE.z && frame.d < 2 && frame.dot > 0.8) spot = 'certificate';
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
      if (s === 'snacks') { if (useCoffee.getState().at === null) useSnacks.getState().take(); return; }
      if (s === 'lift') {
        if (cabin >= 0) { if (aimed.button) pressButton(cabin, aimed.button); else rideLift(cabin); return; }
        callLift(liftFaced(dir.current), pose.level);
        return;
      }
      if (s === 'fireworks') { light(pose.level, clock.elapsedTime); return; }
      if (s === 'ashtray') { smokeOne(clock.elapsedTime, outside); return; }
      if (s === 'kiosk') { if (smoke.taking === null) useShop.getState().ask(); return; }
      if (s === 'bus') {
        const bus = busAt(pose, dir.current.z);
        if (bus) board(bus);
        return;
      }
      if (s === 'car') { const car = carAt(pose, dir.current); if (car !== null) getIn(car); return; }
      if (s === 'boat') { const boat = boatAt(pose, dir.current); if (boat !== null) castOff(boat); return; }
      if (s === 'service') {
        const p = place >= 0 ? PLACES[place] : hatch; if (!p) return;
        const sells = (['coffee', 'burger', 'chicken'] as string[]).indexOf(p.kind);
        if (sells >= 0) useShop.getState().order(sells); else useDesk.getState().open(p.kind, p.name);
        return;
      }
      if (s === 'order') { useShop.getState().order(shop); return; }
      if (s === 'cat') { cat.stroked = clock.elapsedTime; sfx.purr(); useRoom.getState().say('Purrr…'); return; }
      if (s === 'snow') { useSnow.getState().throwBall(camera.position.toArray(), dir.current.toArray() as [number, number, number]); return; }
      if (s === 'snowman') { useSnow.getState().build(); return; }
      if (s === 'coffee') { useCoffee.getState().make(); return; }
      if (s === 'stall') { if (loo.aim.stall !== null) loo.use(loo.aim.stall); return; }
      if (s === 'basin') { if (loo.aim.basin !== null) loo.wash(loo.aim.basin); return; }
      sfx.click();
      if (s === 'certificate') {
        if (useCertificate.getState().mock) useCertificate.setState({ open: true });
        else useRoom.getState().say('Finish Listening, Reading, Writing and Speaking of a full mock test to get your certificate.');
        return;
      }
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
      else if (spot && spot !== 'car') act(spot);
    }
    if (enter && spot === 'car') act(spot);
  }, -2);

  return null;
}

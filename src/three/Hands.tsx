/** The visitor's own hands, at the bottom of the view as in a first-person game: skin, knuckles, nails, sleeves of a navy
 *  jumper. They swing a little with each step, push a door open on the way through, hold the paper cup at the water
 *  cooler, rub together under the tap at a basin, slide a cubicle's bolt, and rest on the keyboard at a station, where a
 *  finger taps down with every key pressed.
 *
 *  Drawn after everything else, over a cleared depth buffer, so a wall the visitor stands close to never cuts through
 *  them (the paper cup is drawn in the same pass, see DrinkCup). */
import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { type MutableRefObject, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Euler, type Group, type Material, type Mesh, Quaternion, Vector3 } from 'three';
import { useRoom } from '../exam/store';
import { cupLocal } from './DrinkCup';
import { DOORS } from './layout';
import { pose } from './pose';
import { elapsed, IN, OUT, useToilet, WASH } from './toilet';
import { SIP_SECONDS, useWater } from './water';

/** Things that just happened, for the hands to act out: a door pushed, a key pressed (and with which hand and finger). */
export const handCue = { push: -1e9, tap: -1e9, tapRight: true, finger: 1 };

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** A right hand's place in the view: wrist position in camera space (x right, y up, -z ahead), its turn (yaw, then pitch,
 *  then roll, written [pitch, yaw, roll]; with all three 0 the fingers point straight ahead, palm down), how far the fingers and thumb curl. */
interface HandPose { p: [number, number, number]; r: [number, number, number]; curl: number; thumb: number }
const REST: HandPose = { p: [0.21, -0.27, -0.36], r: [0.28, 0.42, -1.0], curl: 0.38, thumb: 0.25 };
const DOWN: HandPose = { p: [0.24, -0.55, -0.3], r: [0.2, 0.3, -1.0], curl: 0.4, thumb: 0.3 };
const PUSH: HandPose = { p: [0.1, -0.11, -0.44], r: [1.42, 0.05, 0.08], curl: 0.08, thumb: 0.05 };
const BOLT: HandPose = { p: [0.08, -0.12, -0.46], r: [0.15, 0.25, -1.35], curl: 0.55, thumb: 0.4 };
const KEYS: HandPose = { p: [0.13, -0.215, -0.37], r: [-0.12, 0.15, -0.12], curl: 0.48, thumb: 0.3 };
const WASHING: HandPose = { p: [0.055, -0.2, -0.43], r: [-0.55, 0.45, -1.25], curl: 0.12, thumb: 0.1 };
/** The right hand round the cup, in the cup's own frame: fingers forward and to the left, palm against the cup. */
const GRIP: HandPose = { p: [0.069, -0.012, 0.046], r: [0, 0.5, -1.57], curl: 0.78, thumb: 0.65 };

const SKIN = '#e1ad8c', NAIL = '#efc9b6', SLEEVE = '#2e3a4d', CUFF = '#263040';

/** One finger: three bones that each bend the same amount, a nail on the last. Built pointing ahead (-z), palm down. */
function Finger({ at, len, radius, bend }: { at: [number, number, number]; len: number; radius: number; bend: (g: Group | null, k: number) => void }) {
  const parts = [len * 0.45, len * 0.31, len * 0.24];
  const skin = <meshPhysicalMaterial color={SKIN} roughness={0.55} sheen={0.4} sheenColor="#ffb9a0" />;
  const bone = (k: number, child?: ReactNode) => {
    const l = parts[k], r = radius * (1 - k * 0.1);
    return (
      <group ref={(g) => bend(g, k)}>
        <mesh position={[0, 0, -l / 2]} rotation-x={-Math.PI / 2}><capsuleGeometry args={[r, Math.max(0.001, l - r), 4, 10]} />{skin}</mesh>
        {k === 2 && <mesh position={[0, r * 0.62, -l * 0.62]} rotation-x={-0.08} scale={[1, 0.32, 1.25]}><sphereGeometry args={[r * 0.82, 12, 8]} /><meshPhysicalMaterial color={NAIL} roughness={0.25} clearcoat={0.6} /></mesh>}
        {child && <group position={[0, 0, -l]}>{child}</group>}
      </group>
    );
  };
  return <group position={at}>{bone(0, bone(1, bone(2)))}</group>;
}

/** A whole right hand (the left is the same hand mirrored), the wrist at the origin, with forearm and sleeve behind. */
function Hand({ curls }: { curls: MutableRefObject<(Group | null)[]> }) {
  const skin = <meshPhysicalMaterial color={SKIN} roughness={0.55} sheen={0.4} sheenColor="#ffb9a0" />;
  // index, middle, ring, little: knuckle place, length, thickness
  const fingers: [[number, number, number], number, number][] = [
    [[-0.027, 0.001, -0.093], 0.074, 0.0094],
    [[-0.008, 0.002, -0.097], 0.082, 0.0097],
    [[0.011, 0.001, -0.094], 0.077, 0.0091],
    [[0.029, -0.001, -0.086], 0.06, 0.008],
  ];
  const bend = (i: number) => (g: Group | null, k: number) => { curls.current[i * 3 + k] = g; };
  return (
    <group>
      {/* the back of the hand and the palm, a little thicker at the knuckles; the ball of the thumb below */}
      <RoundedBox args={[0.08, 0.026, 0.098]} radius={0.012} smoothness={4} position={[0.001, 0, -0.048]}>{skin}</RoundedBox>
      <mesh position={[0.001, 0.004, -0.088]} rotation-z={Math.PI / 2} scale={[1, 1, 0.75]}><capsuleGeometry args={[0.013, 0.052, 4, 12]} />{skin}</mesh>
      <mesh position={[-0.024, -0.009, -0.036]} scale={[0.85, 0.6, 1.25]}><sphereGeometry args={[0.024, 16, 12]} />{skin}</mesh>
      {fingers.map(([at, len, r], i) => <Finger key={i} at={at} len={len} radius={r} bend={bend(i)} />)}
      {/* the thumb: out from the side of the palm, forward and in */}
      <group position={[-0.034, -0.006, -0.03]} rotation={[0, 0.75, -0.35]}>
        <group ref={(g) => { curls.current[12] = g; }}>
          <mesh position={[0, 0, -0.021]} rotation-x={-Math.PI / 2}><capsuleGeometry args={[0.0115, 0.03, 4, 10]} />{skin}</mesh>
          <group position={[0, 0, -0.042]}>
            <group ref={(g) => { curls.current[13] = g; }}>
              <mesh position={[0, 0, -0.015]} rotation-x={-Math.PI / 2}><capsuleGeometry args={[0.0108, 0.02, 4, 10]} />{skin}</mesh>
              <mesh position={[0, 0.007, -0.02]} scale={[1, 0.32, 1.25]}><sphereGeometry args={[0.0088, 12, 8]} /><meshPhysicalMaterial color={NAIL} roughness={0.25} clearcoat={0.6} /></mesh>
            </group>
          </group>
        </group>
      </group>
      {/* wrist and forearm, then the jumper's sleeve and its ribbed cuff */}
      <mesh position={[0, -0.001, 0.02]} rotation-x={Math.PI / 2} scale={[1.3, 1, 0.85]}><cylinderGeometry args={[0.025, 0.024, 0.05, 20]} />{skin}</mesh>
      <mesh position={[0, -0.002, 0.13]} rotation-x={Math.PI / 2} scale={[1.2, 1, 0.9]}><cylinderGeometry args={[0.031, 0.025, 0.18, 20]} />{skin}</mesh>
      <mesh position={[0, -0.002, 0.11]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.042, 0.04, 0.05, 24]} /><meshStandardMaterial color={CUFF} roughness={0.95} /></mesh>
      <mesh position={[0, -0.002, 0.33]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.058, 0.045, 0.4, 24]} /><meshStandardMaterial color={SLEEVE} roughness={0.95} /></mesh>
    </group>
  );
}

const e = new Euler(0, 0, 0, 'YXZ'), v = new Vector3();
const cupQ = new Quaternion(), cupE = new Euler();

/** The target for one hand this frame, written into `out` (position, rotation, curl, thumb). */
interface Live { p: Vector3; q: Quaternion; curl: number; thumb: number }
const live = (): Live => ({ p: new Vector3(), q: new Quaternion(), curl: 0.4, thumb: 0.3 });
function set(out: Live, h: HandPose, left: boolean) {
  out.p.set(left ? -h.p[0] : h.p[0], h.p[1], h.p[2]);
  out.q.setFromEuler(e.set(h.r[0], left ? -h.r[1] : h.r[1], left ? -h.r[2] : h.r[2], 'YXZ'));
  // Euler order YXZ: yaw (r[1]) about y, then pitch (r[0]) about x, then roll (r[2]) about z.
  out.curl = h.curl; out.thumb = h.thumb;
}
function mix(out: Live, a: Live, b: Live, k: number) {
  out.p.copy(a.p).lerp(b.p, k); out.q.copy(a.q).slerp(b.q, k);
  out.curl = a.curl + (b.curl - a.curl) * k; out.thumb = a.thumb + (b.thumb - a.thumb) * k;
}

export function Hands() {
  const camera = useThree((s) => s.camera);
  const root = useRef<Group>(null);
  const sides = useRef<(Group | null)[]>([null, null]);
  const curls = useRef<(Group | null)[][]>([[], []]);
  const now = useMemo(() => [live(), live()], []);
  const want = useMemo(() => [live(), live()], []);
  const tmp = useMemo(() => [live(), live()], []);
  const walk = useRef(0);

  // Every part draws after the rest of the scene; the first clears the depth buffer so nothing in the room covers them.
  useLayoutEffect(() => {
    root.current?.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || m.userData.clear) return;
      m.renderOrder = 1000; m.frustumCulled = false;
      const mat = m.material as Material; mat.transparent = true; mat.depthWrite = true;
    });
  }, []);

  // A key pressed while sat at a station: a finger of the hand nearest that key taps down.
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const p = useRoom.getState().phase;
      if (p !== 'seated' && p !== 'starting' && p !== 'inBooth' && p !== 'inExam') return;
      const c = ev.code;
      const right = c === 'Enter' || c === 'NumpadEnter' || c.startsWith('Arrow') || /Key[YUIOPHJKLNM]|Digit[6-90]|Backspace/.test(c) || (c === 'Space' ? Math.random() < 0.5 : false);
      Object.assign(handCue, { tap: performance.now(), tapRight: right, finger: c === 'Enter' || c === 'NumpadEnter' ? 3 : c === 'Space' ? -1 : Math.floor(Math.random() * 3) });
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  useFrame((_, delta) => {
    const r = root.current;
    if (!r) return;
    const t = performance.now();
    const phase = useRoom.getState().phase;
    const loo = useToilet.getState();
    const sip = useWater.getState().sipping;
    r.visible = phase !== 'inExam';
    r.position.copy(camera.position);
    r.quaternion.copy(camera.quaternion);

    // Walking past a door (or through one just opened): the left hand goes out to push it.
    camera.getWorldDirection(v);
    if (phase === 'walking' && loo.phase === 'idle' && pose.speed > 0.2 && t - handCue.push > 1600) {
      for (const d of DOORS) {
        const dx = d.x - pose.x, dz = d.z - pose.z, dist = Math.hypot(dx, dz);
        if ((d.open || dist < 0.5) && dist < 1.05 && dist > 0.25 && (dx * v.x + dz * v.z) / dist > 0.55) { handCue.push = t; break; }
      }
    }
    const pushK = Math.min(smooth((t - handCue.push) / 260), smooth((950 - (t - handCue.push)) / 300));
    const tapAge = (t - handCue.tap) / 1000;
    const bobAmp = Math.min(1, pose.speed);
    walk.current += (bobAmp - walk.current) * Math.min(1, delta * 5);

    for (let s = 0; s < 2; s++) {
      const left = s === 1, w = want[s], k = tmp[s];
      let rate = 9;
      const seatedHere = phase === 'seated' || phase === 'starting' || phase === 'inBooth';
      if (loo.phase === 'sitting') set(w, DOWN, left);
      else if (loo.phase === 'entering') {
        const at = elapsed(loo);
        set(w, at < IN[0] && left ? PUSH : at > IN[0] + IN[1] * 0.75 && at < IN[0] + IN[1] + 0.3 && !left ? BOLT : at > IN[0] + IN[1] ? DOWN : REST, left);
      } else if (loo.phase === 'leaving') {
        const at = elapsed(loo);
        set(w, at < OUT[0] && !left ? BOLT : at > OUT[0] - 0.1 && at < OUT[0] + 0.6 && left ? PUSH : REST, left);
      } else if (loo.basin !== null && (t - loo.washAt) / 1000 < WASH) {
        set(w, WASHING, left);
        const a = (t - loo.washAt) / 1000 * 11 + (left ? Math.PI : 0);
        w.p.z += Math.sin(a) * 0.018; w.p.x += Math.sin(a * 0.5) * 0.008 * (left ? -1 : 1); w.p.y += Math.cos(a) * 0.006;
      } else if (sip !== null && !left) {
        // The right hand holds the cup where DrinkCup draws it.
        const c = cupLocal((t - sip) / 1000 / SIP_SECONDS);
        cupQ.setFromEuler(cupE.set(c.rot[0], c.rot[1], c.rot[2]));
        set(k, GRIP, false);
        w.p.copy(k.p).applyQuaternion(cupQ).add(v.set(c.pos[0], c.pos[1], c.pos[2]));
        w.q.copy(cupQ).multiply(k.q); w.curl = k.curl; w.thumb = k.thumb;
        rate = 40;
      } else if (seatedHere || phase === 'inExam') set(w, KEYS, left);
      else set(w, REST, left);

      // the push, over whatever else the left hand was doing
      if (left && pushK > 0 && loo.phase === 'idle') { set(k, PUSH, true); mix(w, w, k, pushK); }
      // a finger taps a key, and the hand dips with it
      let tapK = 0;
      if (seatedHere && tapAge < 0.22 && handCue.tapRight === !left) { tapK = Math.sin(Math.min(1, tapAge / 0.22) * Math.PI); w.p.y -= 0.007 * tapK; }
      // a step's swing while walking, each hand against the other
      if (phase === 'walking' && loo.phase === 'idle' && sip === null) {
        const sw = walk.current;
        w.p.y += Math.sin(pose.bob * 2) * 0.008 * sw;
        w.p.z += Math.sin(pose.bob + (left ? Math.PI : 0)) * 0.022 * sw;
        w.p.x += Math.sin(pose.bob) * 0.006 * sw;
      } else if (loo.phase === 'idle') {
        // breathing
        w.p.y += Math.sin(t / 1000 * 1.6 + s) * 0.0025;
      }

      const n = now[s], kk = Math.min(1, delta * rate);
      mix(n, n, w, kk);
      const g = sides.current[s];
      if (g) { g.position.copy(n.p); g.quaternion.copy(n.q); }
      const bones = curls.current[s];
      for (let f = 0; f < 4; f++) {
        // each finger a touch more curled than the one before it, the way a relaxed hand rests
        const extra = tapK > 0 && (handCue.finger === f || (handCue.finger === -1 && f === 0)) ? 0.55 * tapK : 0;
        const c = n.curl * (1 + f * 0.08) + extra;
        for (let b = 0; b < 3; b++) { const bone = bones[f * 3 + b]; if (bone) bone.rotation.x = -c * (b === 0 ? 0.9 : b === 1 ? 1.2 : 0.8); }
      }
      if (bones[12]) bones[12].rotation.y = -n.thumb * 0.7;
      if (bones[13]) bones[13].rotation.y = -n.thumb * 0.9;
    }
  });

  return (
    <group ref={root}>
      {/* clears the depth buffer just before the hands draw */}
      <mesh position={[0, 0, -0.2]} renderOrder={999} frustumCulled={false} userData={{ clear: true }} onBeforeRender={(gl) => gl.clearDepth()}>
        <planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {[0, 1].map((s) => (
        <group key={s} ref={(g) => { sides.current[s] = g; }}>
          <group scale={[s ? -1 : 1, 1, 1]}>
            <Hand curls={{ current: curls.current[s] }} />
          </group>
        </group>
      ))}
    </group>
  );
}

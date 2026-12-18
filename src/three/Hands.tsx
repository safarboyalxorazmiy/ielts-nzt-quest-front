/** The visitor's own arms and hands, at the bottom of the view as in a first-person shooter: the forearms and hands of a
 *  Rocketbox character (MIT, the same people as the other candidates), skinned, textured and with every finger jointed,
 *  in the sleeves of a denim jacket. The rest of that body is cut away and the forearm and hand bones are posed directly
 *  in front of the eye. They swing a little with each step, push a door open on the way through, hold the paper cup at the water
 *  cooler, rub together under the tap at a basin, slide a cubicle's bolt, and rest on the keyboard at a station, where a
 *  finger taps down with every key pressed.
 *
 *  Drawn after everything else, over a cleared depth buffer, so a wall the visitor stands close to never cuts through
 *  them (the paper cup is drawn in the same pass, see DrinkCup). */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, type Bone, Euler, type Group, type Material, Matrix4, Quaternion, type SkinnedMesh, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSETS } from './assets';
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
interface HandPose { p: [number, number, number]; r: [number, number, number]; curl: number; thumb: number; elbow?: [number, number, number] }
/** Which way the forearm runs back from the wrist to the elbow (right arm; the left is mirrored), unless a pose says. */
const ELBOW: [number, number, number] = [0.32, -0.62, 0.72];
const REST: HandPose = { p: [0.19, -0.2, -0.33], r: [0.35, 0.5, -1.1], curl: 0.18, thumb: 0.15, elbow: [0.5, -0.55, 0.66] };
const DOWN: HandPose = { p: [0.24, -0.55, -0.3], r: [0.2, 0.3, -1.0], curl: 0.4, thumb: 0.3 };
const PUSH: HandPose = { p: [0.1, -0.11, -0.44], r: [1.3, 0.05, 0.08], curl: 0, thumb: 0, elbow: [0.25, -0.9, 0.35] };
const BOLT: HandPose = { p: [0.08, -0.12, -0.46], r: [0.15, 0.25, -1.35], curl: 0.55, thumb: 0.4 };
const KEYS: HandPose = { p: [0.14, -0.16, -0.42], r: [-0.22, 0.15, -0.12], curl: 0.12, thumb: 0.15, elbow: [0.3, -0.5, 0.8] };
const WASHING: HandPose = { p: [0.055, -0.13, -0.42], r: [-0.55, 0.45, -1.25], curl: 0.05, thumb: 0.05, elbow: [0.45, -0.45, 0.77] };
/** The right hand round the cup, in the cup's own frame: fingers forward and to the left, palm against the cup. */
const GRIP: HandPose = { p: [0.069, -0.012, 0.046], r: [0, 0.5, -1.57], curl: 0.78, thumb: 0.65, elbow: [0.3, -0.92, 0.25] };

const e = new Euler(0, 0, 0, 'YXZ'), v = new Vector3();
const cupQ = new Quaternion(), cupE = new Euler(), v4 = new Quaternion();
/** Whose arms the visitor has: a man in a denim jacket, sleeves to the wrist. */
const ARMS_AVATAR = 6;

/** The target for one hand this frame, written into `out` (position, rotation, curl, thumb). */
interface Live { p: Vector3; q: Quaternion; curl: number; thumb: number; e: Vector3 }
const live = (): Live => ({ p: new Vector3(), q: new Quaternion(), curl: 0.4, thumb: 0.3, e: new Vector3(0, -0.6, 0.7) });
function set(out: Live, h: HandPose, left: boolean) {
  out.p.set(left ? -h.p[0] : h.p[0], h.p[1], h.p[2]);
  out.q.setFromEuler(e.set(h.r[0], left ? -h.r[1] : h.r[1], left ? -h.r[2] : h.r[2], 'YXZ'));
  // Euler order YXZ: yaw (r[1]) about y, then pitch (r[0]) about x, then roll (r[2]) about z.
  out.curl = h.curl; out.thumb = h.thumb;
  const el = h.elbow ?? ELBOW;
  out.e.set(left ? -el[0] : el[0], el[1], el[2]).normalize();
}
function mix(out: Live, a: Live, b: Live, k: number) {
  out.p.copy(a.p).lerp(b.p, k); out.q.copy(a.q).slerp(b.q, k);
  out.curl = a.curl + (b.curl - a.curl) * k; out.thumb = a.thumb + (b.thumb - a.thumb) * k;
  out.e.copy(a.e).lerp(b.e, k).normalize();
}

/** The arms: a clone of one character with everything but the forearms and hands cut from its mesh, and those bones
 *  taken out of the skeleton's hierarchy so they can be placed in front of the eye. */
const ARM = /^Bip01_([LR])_(Forearm|Hand|Finger\d+)$/;
function buildArms(scene: Group) {
  const body = clone(scene) as Group;
  body.updateMatrixWorld(true);
  const bone = (n: string) => body.getObjectByName(n) as Bone;
  const sides = (['R', 'L'] as const).map((side) => {
    const fore = bone(`Bip01_${side}_Forearm`), hand = bone(`Bip01_${side}_Hand`);
    const fq = fore.getWorldQuaternion(new Quaternion()), hq = hand.getWorldQuaternion(new Quaternion());
    const fingers = [0, 1, 2, 3, 4].map((f) => ['', '1', '2'].map((j) => { const b = bone(`Bip01_${side}_Finger${f}${j}`); return { b, rest: b.quaternion.clone() }; }));
    return {
      fore, hand, fingers,
      rel: fq.clone().invert().multiply(hq),   // the hand's turn relative to the forearm, at rest (a straight wrist)
      len: fore.getWorldPosition(new Vector3()).distanceTo(hand.getWorldPosition(new Vector3())),
      scale: hand.getWorldScale(new Vector3()).x,
    };
  });
  body.traverse((o) => {
    const m = o as SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    const mat = (m.material as Material).clone();
    if (/head|opacity/.test(mat.name)) { m.visible = false; return; }
    mat.transparent = true; mat.depthWrite = true;
    m.material = mat; m.renderOrder = 1000;
    // Keep only the triangles that hang on the forearms, hands and fingers, and move whatever else they lean on (the
    // upper arm, near the elbow) to the forearm, so the skin follows the posed bones only.
    const g = m.geometry.clone(), bones = m.skeleton.bones;
    const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), index = g.getIndex();
    if (!index) return;
    const arm = bones.map((b) => ARM.exec(b.name));
    const foreOf = { R: bones.indexOf(sides[0].fore), L: bones.indexOf(sides[1].fore) };
    const armW = (v: number) => { let w = 0; for (let k = 0; k < 4; k++) if (arm[si.getComponent(v, k)]) w += sw.getComponent(v, k); return w; };
    const keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      if (armW(a) > 0.55 && armW(b) > 0.55 && armW(c) > 0.55) keep.push(a, b, c);
    }
    const idx = new BufferAttribute(new Uint32Array(si.count * 4), 4);
    for (let v = 0; v < si.count; v++) {
      let side: 'R' | 'L' = 'R', best = 0;
      for (let k = 0; k < 4; k++) { const hit = arm[si.getComponent(v, k)]; if (hit && sw.getComponent(v, k) > best) { best = sw.getComponent(v, k); side = hit[1] as 'R' | 'L'; } }
      for (let k = 0; k < 4; k++) { const j = si.getComponent(v, k); idx.setComponent(v, k, arm[j] || sw.getComponent(v, k) === 0 ? j : foreOf[side]); }
    }
    g.setAttribute('skinIndex', idx);
    g.setIndex(keep);
    m.geometry = g;
    m.bindMode = 'attached';
  });
  return { body, sides };
}

const basis = new Matrix4(), xAxis = new Vector3(), yAxis = new Vector3(), zAxis = new Vector3(), along = new Vector3();
const bend = new Quaternion(), curlQ = new Quaternion(), Z = new Vector3(0, 0, 1);

export function Hands() {
  const camera = useThree((s) => s.camera);
  const model = useGLTF(ASSETS.avatar(ARMS_AVATAR));
  const arms = useMemo(() => buildArms(model.scene), [model]);
  const root = useRef<Group>(null);
  const now = useMemo(() => [live(), live()], []);
  const want = useMemo(() => [live(), live()], []);
  const tmp = useMemo(() => [live(), live()], []);
  const walk = useRef(0);
  const turn = useMemo(() => ({ last: new Quaternion(), x: 0, y: 0, ready: false }), []);

  // The forearm and hand bones hang straight off the view (the root follows the camera); the cut-down body only has
  // to be in the scene to be drawn.
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    r.add(arms.body);
    for (const side of arms.sides) { r.attach(side.fore); r.attach(side.hand); }
    return () => { r.remove(arms.body); };
  }, [arms]);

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
    // How far the head turned this frame, in the view's own terms: the hands are pushed the other way, then spring back.
    if (turn.ready) {
      cupE.setFromQuaternion(v4.copy(turn.last).invert().multiply(camera.quaternion), 'YXZ');
      const k = Math.min(1, delta * 9);
      turn.x += (Math.max(-0.05, Math.min(0.05, -cupE.y * 0.35)) - turn.x) * k;
      turn.y += (Math.max(-0.04, Math.min(0.04, -cupE.x * 0.35)) - turn.y) * k;
    }
    turn.last.copy(camera.quaternion); turn.ready = true;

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
        w.q.copy(cupQ).multiply(k.q); w.curl = k.curl; w.thumb = k.thumb; w.e.copy(k.e);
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

      // weapon-style sway: the hands lag a little behind a turn of the head, and catch up
      w.p.x += turn.x; w.p.y += turn.y;

      const n = now[s], kk = Math.min(1, delta * rate);
      mix(n, n, w, kk);
      const arm = arms.sides[s];
      // The hand: its bone runs along the fingers (x), the palm faces its y.
      xAxis.set(0, 0, -1).applyQuaternion(n.q); yAxis.set(0, -1, 0).applyQuaternion(n.q); zAxis.crossVectors(xAxis, yAxis);
      arm.hand.quaternion.setFromRotationMatrix(basis.makeBasis(xAxis, yAxis, zAxis));
      arm.hand.position.copy(n.p);
      arm.hand.scale.setScalar(arm.scale);
      // The forearm: as if the wrist were straight, then swung about the wrist so the elbow drops away below the view.
      arm.fore.quaternion.copy(arm.hand.quaternion).multiply(bend.copy(arm.rel).invert());
      along.set(1, 0, 0).applyQuaternion(arm.fore.quaternion);
      bend.setFromUnitVectors(along, v.copy(n.e).negate());
      arm.fore.quaternion.premultiply(bend);
      arm.fore.position.copy(n.p).addScaledVector(n.e, arm.len);
      arm.fore.scale.setScalar(arm.scale);
      // Fingers (index to little) and thumb curl towards the palm.
      for (let f = 0; f < 5; f++) {
        const thumb = f === 0;
        const extra = !thumb && tapK > 0 && (handCue.finger === f - 1 || (handCue.finger === -1 && f === 1)) ? 0.55 * tapK : 0;
        const c = thumb ? n.thumb : n.curl * (1 + (f - 1) * 0.08) + extra;
        arm.fingers[f].forEach(({ b, rest }, j) => {
          const k2 = thumb ? [0.25, 0.55, 0.5][j] : [0.95, 1.2, 0.8][j];
          b.quaternion.copy(rest).multiply(curlQ.setFromAxisAngle(Z, c * k2));
        });
      }
    }
  });

  return (
    <group ref={root}>
      {/* clears the depth buffer just before the hands draw */}
      <mesh position={[0, 0, -0.2]} renderOrder={999} frustumCulled={false} userData={{ clear: true }} onBeforeRender={(gl) => gl.clearDepth()}>
        <planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

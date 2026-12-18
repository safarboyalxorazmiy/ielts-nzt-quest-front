/** How a seated candidate moves: recorded breathing and looking about (Microsoft Rocketbox motion capture),
 *  with bursts of typing and small head movements laid over it. */
import { AnimationClip, AnimationMixer, Bone, Euler, LoopRepeat, Object3D, Quaternion, type AnimationAction } from 'three';

/** Only rotations are replayed, plus where the hips are: the clips' other positions belong to their own skeleton. */
export function seatedClips(clips: AnimationClip[]): AnimationClip[] {
  return clips.map((clip) => {
    const tracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'Bip01.position' || t.name === 'Bip01_Pelvis.position');
    return new AnimationClip(clip.name, clip.duration, tracks);
  });
}

const FINGERS = ['L_Finger1', 'L_Finger2', 'L_Finger3', 'R_Finger1', 'R_Finger2', 'R_Finger3'];

export type Manner = 'idle' | 'talk' | 'listen';

export class SeatedAnimation {
  /** What the person is doing now: an examiner talks (head moving with the words) or listens (now and then a nod). */
  manner: Manner = 'idle';
  private typing: boolean;
  private mixer: AnimationMixer;
  private actions: AnimationAction[];
  private current: AnimationAction;
  private time = 0;
  private nextClip: number;
  private extras: { bone: Bone; base: Quaternion; rest: Quaternion; kind: 'finger' | 'head'; phase: number }[] = [];
  private euler = new Euler();
  private turn = new Quaternion();

  constructor(body: Object3D, clips: AnimationClip[], private seed: number, opts: { typing?: boolean; clips?: (name: string) => boolean } = {}) {
    this.typing = opts.typing ?? true;
    this.mixer = new AnimationMixer(body);
    const keep = opts.clips ?? (() => true);
    this.actions = seatedClips(clips.filter((c) => keep(c.name))).map((c) => this.mixer.clipAction(c).setLoop(LoopRepeat, Infinity));
    this.current = this.actions[seed % this.actions.length];
    this.nextClip = 6 + (seed % 7);
    this.current.play();
    this.mixer.update(0);
    const add = (name: string, kind: 'finger' | 'head', phase: number) => {
      const bone = body.getObjectByName(`Bip01_${name}`) as Bone | undefined;
      if (bone) this.extras.push({ bone, base: bone.quaternion.clone(), rest: bone.quaternion.clone(), kind, phase });
    };
    FINGERS.forEach((f, i) => add(f, 'finger', i * 2.1 + seed));
    add('Head', 'head', seed);
  }

  /** Also used again after dispose(): React may mount, clean up and mount an effect again with the same object. */
  start() {
    this.current.play();
    this.current.time = (this.seed * 1.73) % this.current.getClip().duration;
    this.mixer.update(0);
    for (const e of this.extras) { e.base.copy(e.bone.quaternion); e.rest.copy(e.bone.quaternion); }
  }

  update(delta: number) {
    this.time += delta;
    if (this.time > this.nextClip) {
      const next = this.actions[(this.actions.indexOf(this.current) + 1 + (this.seed % 2)) % this.actions.length];
      if (next !== this.current) {
        next.reset().play();
        this.current.crossFadeTo(next, 1.2, false);
        this.current = next;
      }
      this.nextClip = this.time + 8 + (this.seed % 5);
    }
    // Put back what the mixer last wrote before it writes again: it skips bones that haven't changed.
    for (const e of this.extras) e.bone.quaternion.copy(e.base);
    this.mixer.update(delta);
    const typing = Math.max(0, Math.sin(this.time * 0.42 + this.seed * 1.9));   // bursts of typing, then pauses
    for (const e of this.extras) {
      // An examiner's head keeps mostly still on the candidate: the recorded idle's head movement is damped to a quarter.
      if (!this.typing && e.kind === 'head') e.bone.quaternion.slerp(e.rest, 0.75);
      e.base.copy(e.bone.quaternion);
      if (e.kind === 'finger') this.euler.set(0, 0, this.typing ? typing * 0.22 * Math.max(0, Math.sin(this.time * 11 + e.phase)) : 0);
      else if (this.manner === 'talk') {
        // Talking: a slow, slight turn and now and then a small nod, never a shake.
        const t = this.time;
        this.euler.set(0, Math.sin(t * 0.6 + e.phase) * 0.025, Math.max(0, Math.sin(t * 1.7)) ** 6 * 0.04);
      } else if (this.manner === 'listen') {
        // Listening: steady on the candidate, a small nod every ten seconds or so.
        const t = this.time, nod = Math.max(0, Math.sin(t * 0.55 + e.phase)) ** 10;
        this.euler.set(0, 0, nod * 0.07);
      } else if (!this.typing) this.euler.set(0, 0, 0);   // an examiner waiting: still, eyes on the candidate
      else this.euler.set(0, Math.sin(this.time * 0.21 + e.phase) * 0.04, Math.sin(this.time * 0.33 + e.phase) * 0.02);
      e.bone.quaternion.multiply(this.turn.setFromEuler(this.euler));
    }
  }

  dispose() {
    this.mixer.stopAllAction();
  }
}

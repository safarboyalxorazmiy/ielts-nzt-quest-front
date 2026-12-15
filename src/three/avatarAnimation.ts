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

export class SeatedAnimation {
  private mixer: AnimationMixer;
  private actions: AnimationAction[];
  private current: AnimationAction;
  private time = 0;
  private nextClip: number;
  private extras: { bone: Bone; base: Quaternion; kind: 'finger' | 'head'; phase: number }[] = [];
  private euler = new Euler();
  private turn = new Quaternion();

  constructor(body: Object3D, clips: AnimationClip[], private seed: number) {
    this.mixer = new AnimationMixer(body);
    this.actions = seatedClips(clips).map((c) => this.mixer.clipAction(c).setLoop(LoopRepeat, Infinity));
    this.current = this.actions[seed % this.actions.length];
    this.nextClip = 6 + (seed % 7);
    this.current.play();
    this.mixer.update(0);
    const add = (name: string, kind: 'finger' | 'head', phase: number) => {
      const bone = body.getObjectByName(`Bip01_${name}`) as Bone | undefined;
      if (bone) this.extras.push({ bone, base: bone.quaternion.clone(), kind, phase });
    };
    FINGERS.forEach((f, i) => add(f, 'finger', i * 2.1 + seed));
    add('Head', 'head', seed);
  }

  /** Also used again after dispose(): React may mount, clean up and mount an effect again with the same object. */
  start() {
    this.current.play();
    this.current.time = (this.seed * 1.73) % this.current.getClip().duration;
    this.mixer.update(0);
    for (const e of this.extras) e.base.copy(e.bone.quaternion);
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
      e.base.copy(e.bone.quaternion);
      if (e.kind === 'finger') this.euler.set(0, 0, typing * 0.22 * Math.max(0, Math.sin(this.time * 11 + e.phase)));
      else this.euler.set(0, Math.sin(this.time * 0.31 + e.phase) * 0.09, Math.sin(this.time * 0.53 + e.phase) * 0.05);
      e.bone.quaternion.multiply(this.turn.setFromEuler(this.euler));
    }
  }

  dispose() {
    this.mixer.stopAllAction();
  }
}

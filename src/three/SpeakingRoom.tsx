/** The speaking room behind the door in the near wall: a desk with an examiner on one side and the candidate's
 *  chair on the other, a plant, a clock, a poster. The door itself is built with the main room (RoomEnvironment). */
import { Lamp } from './Lamps';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useRoom, type SpeakReview } from '../exam/store';
import { pose } from './pose';
import { CanvasTexture, Object3D, SRGBColorSpace } from 'three';
import { ASSETS } from './assets';
import { M } from './finishes';
import { Box, Corners, FLAT, Sheet, Skirting } from './shapes';
import { HumanAvatar } from './HumanAvatar';
import { Prop } from './Prop';
import { SPEAK, SPEAK_CANDIDATE, SPEAK_DESK, SPEAK_EXAMINER } from './layout';

const W = SPEAK.x1 - SPEAK.x0, D = SPEAK.z1 - SPEAK.z0, CX = (SPEAK.x0 + SPEAK.x1) / 2, CZ = (SPEAK.z0 + SPEAK.z1) / 2, H = SPEAK.height;

function poster(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 704;
  const g = c.getContext('2d')!;
  g.fillStyle = '#10213f'; g.fillRect(0, 0, 512, 704);
  g.fillStyle = '#d8232a'; g.fillRect(0, 0, 512, 22);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '800 64px system-ui, Arial'; g.fillText('SPEAKING', 256, 200);
  g.font = '700 40px system-ui, Arial'; g.fillText('TEST', 256, 252);
  g.font = '500 30px system-ui, Arial'; g.fillStyle = '#b9c6e0';
  ['Part 1 · Introduction', 'Part 2 · Long turn', 'Part 3 · Discussion'].forEach((t, i) => g.fillText(t, 256, 370 + i * 62));
  g.fillStyle = '#ffd23f'; g.font = '700 34px system-ui, Arial'; g.fillText('11–14 minutes', 256, 620);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

/** The wall screen behind the examiner: the NZT48 Speaking title while the test runs, the review once it is marked. */
function screen(review: SpeakReview | null): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1600; c.height = 900;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b1324'; g.fillRect(0, 0, 1600, 900);
  g.fillStyle = '#d8232a'; g.fillRect(0, 0, 1600, 14);
  g.textBaseline = 'top';
  if (!review) {
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = '800 120px system-ui, Arial'; g.fillText('NZT48', 800, 300);
    g.font = '600 56px system-ui, Arial'; g.fillStyle = '#9fb0cf'; g.fillText('IELTS Speaking test', 800, 450);
  } else {
    g.textAlign = 'left';
    g.fillStyle = '#7f92b5'; g.font = '700 30px system-ui, Arial'; g.fillText('YOUR SPEAKING REVIEW', 70, 50);
    g.fillStyle = '#fff'; g.font = '800 84px system-ui, Arial'; g.fillText(`Estimated band ${review.band ?? '—'}`, 70, 92);
    let y = 210;
    const wrap = (text: string, x: number, w: number, lh: number, max: number) => {
      const words = text.split(/\s+/); let line = '', n = 0;
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (g.measureText(next).width > w && line) {
          if (n === max - 1) { g.fillText(`${line}…`, x, y); y += lh; return; }
          g.fillText(line, x, y); y += lh; n++; line = word;
        } else line = next;
      }
      if (line) { g.fillText(line, x, y); y += lh; }
    };
    for (const s of review.sections.filter((x) => x.label !== 'Estimated band').slice(0, 4)) {
      if (y > 760) break;
      if (s.label) { g.fillStyle = '#ffd23f'; g.font = '700 36px system-ui, Arial'; g.fillText(s.label, 70, y); y += 48; }
      g.fillStyle = '#dfe6f5'; g.font = '400 32px system-ui, Arial';
      if (s.text) wrap(s.text, 70, 1460, 42, 2);
      for (const it of s.items.slice(0, 2)) { if (y > 790) break; wrap(`• ${it}`, 90, 1440, 42, 1); }
      y += 14;
    }
    g.fillStyle = '#d8232a'; g.fillRect(0, 834, 1600, 66);
    g.fillStyle = '#fff'; g.font = '700 34px system-ui, Arial'; g.textAlign = 'center';
    g.fillText('Press Enter for the full review on nzt48.uk', 800, 848);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function SpeakingRoom() {
  const furniture = useGLTF(ASSETS.station);
  const parts = useMemo(() => {
    const find = (n: string) => furniture.scene.children.find((c) => c.name === n) as Object3D;
    return { desk: find('desk').clone(), chairs: [find('chair').clone(), find('chair').clone()] };
  }, [furniture]);
  const art = useMemo(poster, []);
  const review = useRoom((s) => s.speakReview);
  const tv = useMemo(() => screen(review), [review]);
  useEffect(() => () => tv.dispose(), [tv]);
  const examiner = useRoom((s) => s.examiner);
  // A different examiner each visit: a new one is drawn as the visitor leaves the room, so the swap is never seen.
  const inside = useRef(false);
  useFrame(() => {
    const now = pose.x > SPEAK.x0 && pose.x < SPEAK.x1 && pose.z > SPEAK.z0 && pose.z < SPEAK.z1;
    if (inside.current && !now && useRoom.getState().phase === 'walking') useRoom.getState().newExaminer();
    inside.current = now;
  });
  const wall = <meshStandardMaterial color="#ebe6da" roughness={0.95} />;

  return (
    <group>
      <Box at={[CX, -0.048, CZ]} size={[W, 0.1, D]} mat={M.oak} u={1.2} />
      <Corners x0={SPEAK.x0 + 0.1} x1={SPEAK.x1 - 0.1} z0={SPEAK.z0} z1={SPEAK.z1 - 0.1} />
      {[SPEAK.x0 + 0.11, SPEAK.x1 - 0.11].map((x) => <Skirting key={x} at={[x, CZ]} len={D} alongX={false} />)}
      {/* a rug under the desk, and soft shade under the desk and chairs */}
      <Box at={[SPEAK_DESK.x, 0.008, SPEAK_DESK.z]} size={[2.9, 0.012, 3.1]} mat={M.fabric} />
      <Sheet at={[SPEAK_DESK.x, 0.017, SPEAK_DESK.z]} size={[2.3, 2.8]} mat={M.contact} turn={FLAT} />
      {/* the wall behind the examiner: walnut battens with light grazing down them */}
      <Box at={[CX, H / 2, SPEAK.z1 - 0.115]} size={[W - 0.2, H, 0.03]} mat={M.slats} u={0.6} />
      <Box at={[CX, H - 0.012, SPEAK.z1 - 0.2]} size={[W - 0.3, 0.02, 0.05]} mat={M.warm} />
      <Sheet at={[CX, H - 0.6, SPEAK.z1 - 0.134]} size={[W - 0.2, 1.2]} mat={M.glow} turn={[Math.PI, 0, 0]} />
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#efece6" roughness={0.95} emissive="#6c6c6a" />
      </mesh>
      {[SPEAK.x0, SPEAK.x1].map((x) => (
        <mesh key={x} position={[x + (x < 0 ? 0.05 : -0.05), H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      ))}
      <mesh position={[CX, H / 2, SPEAK.z1 - 0.05]}><boxGeometry args={[W, H, 0.1]} />{wall}</mesh>
      {[-0.9, 0.9].map((dz) => (
        <mesh key={dz} rotation-x={Math.PI / 2} position={[CX, H - 0.006, SPEAK_DESK.z + dz]}>
          <planeGeometry args={[1.2, 0.6]} /><meshBasicMaterial color="#fff4e0" toneMapped={false} />
        </mesh>
      ))}
      <Lamp position={[CX, 2.5, SPEAK_DESK.z]} color="#ffe6c0" intensity={4} distance={9} />

      {/* the desk, with the candidate's chair on one side and the examiner's on the other */}
      <group position={[SPEAK_DESK.x, 0, SPEAK_DESK.z]}><primitive object={parts.desk} /></group>
      {[SPEAK_CANDIDATE, SPEAK_EXAMINER].map((s, i) => (
        <group key={s.seat} position={[s.x, 0, s.z]} rotation-y={s.rot}>
          <group position={[0, 0, 0.62]}><primitive object={parts.chairs[i]} /></group>
        </group>
      ))}
      <group position={[SPEAK_DESK.x, 0.76, SPEAK_DESK.z]}>
        <mesh position={[-0.3, 0, 0.1]} rotation-y={0.15}><boxGeometry args={[0.3, 0.012, 0.21]} /><meshStandardMaterial color="#fafafa" /></mesh>
        <mesh position={[-0.28, 0.012, 0.12]} rotation-y={-0.1}><boxGeometry args={[0.3, 0.012, 0.21]} /><meshStandardMaterial color="#f1efe8" /></mesh>
        <mesh position={[0.35, 0.02, 0.05]}><boxGeometry args={[0.12, 0.04, 0.08]} /><meshStandardMaterial color="#222428" /></mesh>
        <mesh position={[0.35, 0.042, 0.05]}><sphereGeometry args={[0.008, 8, 8]} /><meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
      </group>
      <Suspense fallback={null}>
        <HumanAvatar key={examiner} station={SPEAK_EXAMINER} avatar={examiner} headset={false} examiner />
      </Suspense>

      {/* the wall screen behind the examiner, where the review goes up (above the examiner's head from the candidate's chair) */}
      <group position={[SPEAK_DESK.x, 1.78, SPEAK.z1 - 0.2]} rotation-y={Math.PI}>
        <mesh position={[0, 0, -0.03]}><boxGeometry args={[1.68, 0.98, 0.05]} /><meshStandardMaterial color="#15171b" roughness={0.4} /></mesh>
        <mesh><planeGeometry args={[1.6, 0.9]} /><meshBasicMaterial map={tv} toneMapped={false} /></mesh>
      </group>

      {/* the room's dressing */}
      <mesh position={[SPEAK.x1 - 0.12, 1.55, SPEAK_DESK.z]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[0.6, 0.82]} /><meshBasicMaterial map={art} toneMapped={false} />
      </mesh>
      <Suspense fallback={null}>
        <Prop url={ASSETS.wallClock} position={[SPEAK_DESK.x + 1.55, 2.15, SPEAK.z1 - 0.15]} rotationY={Math.PI} height={0.36} />
        <Prop url={ASSETS.plant} position={[SPEAK.x0 + 0.45, 0, SPEAK.z1 - 0.5]} height={1.35} />
        <Prop url={ASSETS.plant} position={[SPEAK.x1 - 0.45, 0, SPEAK.z0 + 0.5]} height={1.1} />
      </Suspense>
    </group>
  );
}

useGLTF.preload(ASSETS.station);

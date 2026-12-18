/** The 3D room. It only draws what the room store says and turns input into the store's actions. */
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { PCFShadowMap } from 'three';
import type { Seat } from '../api/types';
import { useRoom } from '../exam/store';
import { CameraController } from './CameraController';
import { ExaminationStations } from './ExaminationStations';
import { HumanAvatar } from './HumanAvatar';
import { MonitorPanel } from './MonitorPanel';
import { sfx } from './sound';
import { SpeakingBooth } from './SpeakingBooth';
import { InMonitorExamPicker } from './InMonitorExamPicker';
import { STATIONS } from './layout';
import { PlayerController } from './PlayerController';
import { RoomEnvironment } from './RoomEnvironment';
import { GL_TIERS } from './glTiers';

const EMPTY: Seat[] = STATIONS.map((s) => ({ seat: s.seat, state: 'available' }));

export default function ExamRoom({ tier, paused, touch, onReady, onLost }: { tier: number; paused: boolean; touch: boolean; onReady(): void; onLost(): void }) {
  const seats = useRoom((s) => s.room?.seats ?? EMPTY);
  const hovered = useRoom((s) => s.hovered);
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const top = useMemo(() => Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2), [touch]);
  const [dpr, setDpr] = useState(top);
  const sitting = phase === 'seated' || phase === 'starting' || phase === 'inExam';
  const activeSeat = sitting && seat ? STATIONS[seat - 1] : null;
  // Headphones leave the desk when somebody is wearing them.
  const wearing = seats.map((s) => s.state === 'occupied' || (sitting && s.seat === seat));

  // Quiet keyboard-typing coming from the occupied stations, so the room feels alive.
  useEffect(() => {
    const anyoneTyping = seats.some((x) => x.state === 'occupied');
    if (!anyoneTyping) return;
    const id = setInterval(() => { if (Math.random() < 0.9) sfx.keyTick(); }, 450 + Math.random() * 350);
    return () => clearInterval(id);
  }, [seats]);

  return (
    <Canvas
      // While the exam is open in the other tab the room stops drawing, so it takes nothing from the test.
      frameloop={phase === 'inExam' ? 'demand' : 'always'}
      dpr={dpr}
      shadows={touch ? false : { type: PCFShadowMap }}
      camera={{ fov: 65, near: 0.05, far: 40, position: [0, 1.65, 5.8] }}
      gl={GL_TIERS[Math.max(0, tier)]}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        gl.domElement.addEventListener('webglcontextlost', onLost);
      }}
      style={{ touchAction: 'none' }}
    >
      <PerformanceMonitor flipflops={3} onFallback={() => setDpr(1)} onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} onIncline={() => setDpr((d) => Math.min(top, d + 0.25))} />
      <color attach="background" args={['#dcd9d1']} />
      <CameraController />
      <PlayerController paused={paused} touch={touch} />
      <RoomEnvironment />
      <Suspense fallback={null}><SpeakingBooth /></Suspense>
      <Suspense fallback={null}>
        <ExaminationStations seats={seats} hot={phase === 'walking' ? hovered : null} wearing={wearing} />
        <Ready done={onReady} />
      </Suspense>
      {activeSeat && (
        <MonitorPanel station={activeSeat}>
          <InMonitorExamPicker />
        </MonitorPanel>
      )}
      {/* Each sitter loads on their own, after the room. */}
      {seats.map((s, i) => s.state === 'occupied' && (
        <Suspense key={`${s.seat}:${s.avatar}`} fallback={null}>
          <HumanAvatar station={STATIONS[i]} avatar={(s.avatar ?? s.seat) % 8} />
        </Suspense>
      ))}
    </Canvas>
  );
}

function Ready({ done }: { done(): void }) {
  useMemo(() => queueMicrotask(done), [done]);
  return null;
}

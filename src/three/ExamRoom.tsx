/** The 3D room. It only draws what the room store says and turns input into the store's actions. */
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useMemo, useState } from 'react';
import { PCFShadowMap } from 'three';
import type { Seat } from '../api/types';
import { useRoom } from '../exam/store';
import { CameraController } from './CameraController';
import { Cigarette } from './Cigarette';
import { DrinkCup } from './DrinkCup';
import { ExaminationStations } from './ExaminationStations';
import { SnackInHand } from './VendingMachine';
import { OTHERS } from './assets';
import { HumanAvatar } from './HumanAvatar';
import { MonitorPanel } from './MonitorPanel';
import { InMonitorExamPicker } from './InMonitorExamPicker';
import { Invigilator } from './Invigilator';
import { STATIONS } from './layout';
import { PlayerController } from './PlayerController';
import { RoomEnvironment } from './RoomEnvironment';
import { GL_TIERS } from './glTiers';
import { Site } from './Site';
import { After, SEEN, STAGE, Stages, Zone } from './stage';

const EMPTY: Seat[] = STATIONS.map((s) => ({ seat: s.seat, state: 'available' }));

export default function ExamRoom({ tier, paused, touch, onReady, onLost }: { tier: number; paused: boolean; touch: boolean; onReady(): void; onLost(): void }) {
  const seats = useRoom((s) => s.room?.seats ?? EMPTY);
  const hovered = useRoom((s) => s.hovered);
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  // Retina screens draw at 1.5x at most: four times the pixels of 1x made turning choppy on a MacBook.
  const top = useMemo(() => Math.min(window.devicePixelRatio || 1, 1.5), []);
  const [dpr, setDpr] = useState(top);
  const sitting = phase === 'seated' || phase === 'starting' || phase === 'inExam';
  const activeSeat = sitting && seat ? STATIONS[seat - 1] : null;
  // Headphones leave the desk when somebody is wearing them.
  const wearing = seats.map((s) => s.state === 'occupied' || (sitting && s.seat === seat));

  return (
    <Canvas
      // While the exam is open in the other tab the room stops drawing, so it takes nothing from the test.
      frameloop={phase === 'inExam' ? 'demand' : 'always'}
      dpr={dpr}
      shadows={touch ? false : { type: PCFShadowMap }}
      camera={{ fov: 65, near: 0.05, far: 900, position: [0, 1.65, 5.8] }}
      gl={GL_TIERS[Math.max(0, tier)]}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        if (import.meta.env.DEV) Object.assign(window, { __gl: gl });   // lets a test script count what is drawn
        gl.domElement.addEventListener('webglcontextlost', onLost);
      }}
      style={{ touchAction: 'none' }}
    >
      <PerformanceMonitor flipflops={3} onFallback={() => setDpr(1)} onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} onIncline={() => setDpr((d) => Math.min(top, d + 0.25))} />
      <color attach="background" args={['#dcd9d1']} />
      <CameraController />
      <PlayerController paused={paused} touch={touch} />
      <DrinkCup />
      <SnackInHand />
      <After n={STAGE.details}><Cigarette /></After>
      <RoomEnvironment touch={touch} />
      <Site>
      <Suspense fallback={null}>
        <Zone seen={SEEN.exam}><ExaminationStations seats={seats} hot={phase === 'walking' ? hovered : null} wearing={wearing} /></Zone>
        <Ready done={onReady} />
        <Stages />
      </Suspense>
      <After n={STAGE.people}><Zone seen={SEEN.exam}>
        <Invigilator avatar={6} route={[
          { x: 0.7, z: 4.4 }, { x: 0.7, z: 1.2, look: Math.PI / 2, wait: 3.5 }, { x: 0.7, z: -2.4, look: -Math.PI / 2, wait: 4 },
          { x: 0.7, z: -7.5, look: Math.PI / 2, wait: 3 }, { x: -0.7, z: -7.5 }, { x: -0.7, z: -3.4, look: -Math.PI / 2, wait: 3.5 },
          { x: -0.7, z: 0.2, look: Math.PI / 2, wait: 3 }, { x: -0.7, z: 4.4 },
        ]} />
      </Zone></After>
      <After n={STAGE.people}><Zone seen={SEEN.exam}>
        <Invigilator avatar={1} start={4} route={[
          { x: -0.7, z: 4.4 }, { x: -0.7, z: 0.2, look: Math.PI / 2, wait: 3 }, { x: -0.7, z: -3.4, look: -Math.PI / 2, wait: 3.5 },
          { x: -0.7, z: -7.5 }, { x: 0.7, z: -7.5, look: Math.PI / 2, wait: 3 }, { x: 0.7, z: -2.4, look: -Math.PI / 2, wait: 4 },
          { x: 0.7, z: 1.2, look: Math.PI / 2, wait: 3.5 }, { x: 0.7, z: 4.4 },
        ]} />
      </Zone></After>
      {activeSeat && (
        <MonitorPanel station={activeSeat} wide>
          <InMonitorExamPicker />
        </MonitorPanel>
      )}
      {/* Each sitter loads on their own, after the room. */}
      {seats.map((s, i) => s.state === 'occupied' && (
        <After key={`${s.seat}:${s.avatar}`} n={STAGE.people}>
          <Zone seen={SEEN.exam}><HumanAvatar station={STATIONS[i]} avatar={(s.avatar ?? s.seat) % OTHERS} /></Zone>
        </After>
      ))}
      </Site>
    </Canvas>
  );
}

function Ready({ done }: { done(): void }) {
  useMemo(() => queueMicrotask(done), [done]);
  return null;
}

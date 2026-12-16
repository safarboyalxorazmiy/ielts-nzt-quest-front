/** A small top-down minimap with a live dot for where you are and which way you face, like an arcade map. */
import { useEffect, useRef } from 'react';
import { useRoom } from '../exam/store';
import { pose } from '../three/pose';
import { ROOM, STATIONS } from '../three/layout';

const SIZE = 136, PAD = 14;
const MINX = -ROOM.halfWidth, MAXX = ROOM.halfWidth, MINZ = ROOM.back, MAXZ = ROOM.front;
const sx = (x: number) => PAD + ((x - MINX) / (MAXX - MINX)) * (SIZE - 2 * PAD);
const sy = (z: number) => PAD + ((z - MINZ) / (MAXZ - MINZ)) * (SIZE - 2 * PAD);

export function MiniMap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const seats = useRoom((s) => s.room?.seats);
  const raf = useRef(0);
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext('2d')!;
    const draw = () => {
      g.clearRect(0, 0, SIZE, SIZE);
      g.fillStyle = 'rgba(12,18,32,.78)';
      g.fillRect(0, 0, SIZE, SIZE);
      g.strokeStyle = 'rgba(255,255,255,.22)';
      g.lineWidth = 1.5;
      g.strokeRect(sx(MINX), sy(MINZ), sx(MAXX) - sx(MINX), sy(MAXZ) - sy(MINZ));
      for (const st of STATIONS) {
        const s = seats?.[st.seat - 1];
        const taken = s && (s.state === 'occupied' || s.state === 'reserved');
        g.fillStyle = s?.state === 'mine' ? '#2f7cf0' : taken ? '#d6454e' : '#39b26a';
        g.fillRect(sx(st.x) - 3, sy(st.z) - 3, 6, 6);
      }
      const px = sx(pose.x), py = sy(pose.z);
      const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw);
      g.save();
      g.translate(px, py);
      g.rotate(Math.atan2(fx, -fz));
      g.fillStyle = '#ffd23f';
      g.strokeStyle = 'rgba(0,0,0,.5)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 2.5); g.lineTo(-6, 6); g.closePath();
      g.fill(); g.stroke();
      g.restore();
      raf.current = requestAnimationFrame(draw);
    };
    raf.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf.current);
  }, [seats]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="minimap" aria-hidden />;
}

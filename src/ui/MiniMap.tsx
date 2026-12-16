/** Circular GTA-style radar at top-left: heading-up, compass ticks, a soft sweep, blips for stations.
 *  You are the yellow arrow at the centre, always pointing north on the map. */
import { useEffect, useRef } from 'react';
import { useRoom } from '../exam/store';
import { pose } from '../three/pose';
import { ROOM, STATIONS } from '../three/layout';

const SIZE = 148;
const R = SIZE / 2 - 6;
// Metres across the radar circle: fit the whole room height-wise.
const RANGE = Math.max(ROOM.front - ROOM.back, ROOM.halfWidth * 2) / 2 + 0.4;

export function MiniMap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const seats = useRoom((s) => s.room?.seats);
  const raf = useRef(0);
  const sweep = useRef(0);
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext('2d')!;
    const draw = () => {
      sweep.current = (sweep.current + 0.025) % (Math.PI * 2);
      g.clearRect(0, 0, SIZE, SIZE);
      const cx = SIZE / 2, cy = SIZE / 2;

      // Backing disc + glow border.
      g.beginPath(); g.arc(cx, cy, R + 4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(8, 12, 20, 0.86)'; g.fill();
      g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke();

      // Clip inside the disc.
      g.save();
      g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
      // Dark radar background.
      g.fillStyle = '#0c1424'; g.fillRect(0, 0, SIZE, SIZE);

      // World -> screen: rotate around the player so their heading points up.
      g.translate(cx, cy);
      const scale = R / RANGE;
      g.rotate(pose.yaw);              // undo the camera yaw: things "in front" sit above the arrow
      g.scale(scale, -scale);          // +z goes "up" on screen (world's forward)
      g.translate(-pose.x, -pose.z);

      // Room walls, as a faint rectangle.
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 0.04;
      g.strokeRect(-ROOM.halfWidth, ROOM.back, ROOM.halfWidth * 2, ROOM.front - ROOM.back);

      // Station blips.
      for (const st of STATIONS) {
        const s = seats?.[st.seat - 1];
        const taken = s && (s.state === 'occupied' || s.state === 'reserved');
        g.fillStyle = s?.state === 'mine' ? '#2f7cf0' : taken ? '#e04651' : '#39d47a';
        g.beginPath(); g.arc(st.x, st.z, 0.16, 0, Math.PI * 2); g.fill();
      }

      g.restore();

      // Sweep wedge (slow, GTA-style ping).
      g.save();
      g.translate(cx, cy);
      const grd = g.createRadialGradient(0, 0, 4, 0, 0, R);
      grd.addColorStop(0, 'rgba(255, 210, 63, 0.0)');
      grd.addColorStop(1, 'rgba(255, 210, 63, 0.22)');
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(0, 0);
      g.arc(0, 0, R, sweep.current, sweep.current + 0.6);
      g.closePath(); g.fill();
      g.restore();

      // Compass ticks & N label.
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = 'rgba(255,255,255,.45)';
      g.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const long = i % 3 === 0;
        g.beginPath();
        g.moveTo(Math.sin(a) * (R - 1), -Math.cos(a) * (R - 1));
        g.lineTo(Math.sin(a) * (R - (long ? 7 : 4)), -Math.cos(a) * (R - (long ? 7 : 4)));
        g.stroke();
      }
      g.fillStyle = '#ffd23f';
      g.font = '700 10px system-ui, Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('N', 0, -R + 10);
      g.restore();

      // The player arrow, fixed at the centre, pointing up.
      g.save();
      g.translate(cx, cy);
      g.fillStyle = '#ffd23f';
      g.strokeStyle = 'rgba(0,0,0,.6)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath();
      g.fill(); g.stroke();
      g.restore();

      raf.current = requestAnimationFrame(draw);
    };
    raf.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf.current);
  }, [seats]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="minimap" aria-hidden />;
}

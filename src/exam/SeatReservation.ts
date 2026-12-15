/** Keeps this browser's picture of the room fresh and its own station alive. There are no sockets on the API,
 *  so the room is read every few seconds while someone is looking, and a heartbeat goes out while a station is held. */
import { useEffect } from 'react';
import { useRoom } from './store';

const LOOKING = 4000;
const DURING_EXAM = 12000;

export function useSeatReservation() {
  const every = useRoom((s) => (s.room?.heartbeat ?? 30) * 1000);
  const inExam = useRoom((s) => s.phase === 'inExam');

  useEffect(() => {
    const read = () => document.visibilityState === 'visible' && void useRoom.getState().refresh();
    const now = () => {
      if (document.visibilityState !== 'visible') return;
      void useRoom.getState().heartbeat().then(() => useRoom.getState().refresh());
    };
    read();
    const timer = setInterval(read, inExam ? DURING_EXAM : LOOKING);
    document.addEventListener('visibilitychange', now);
    window.addEventListener('online', now);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', now);
      window.removeEventListener('online', now);
    };
  }, [inExam]);

  // The heartbeat carries on in a hidden tab: that is where this page is while the exam is being sat.
  useEffect(() => {
    const timer = setInterval(() => void useRoom.getState().heartbeat(), every);
    return () => clearInterval(timer);
  }, [every]);
}

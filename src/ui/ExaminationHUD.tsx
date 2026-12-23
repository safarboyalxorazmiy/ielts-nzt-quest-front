/** Minimal in-game HUD: a slim brand strip top-right, crosshair when walking, hint + toasts. */
import { useEffect, useState } from 'react';
import { signInWithNzt, useSession } from '../auth/session';
import { useCertificate } from '../exam/certificate';
import { useRoom } from '../exam/store';
import { label, STATUS } from '../three/textures';
import { cabAt, shopAt, SHOPS, SUPERCARS } from '../three/layout';
import { liftFaced, liftWords } from '../three/lifts';
import { input } from '../three/input';
import { pose } from '../three/pose';
import { NEXT_PIECE, useSnow } from '../three/snow';
import { cigarettes as countOf, MENU, som, useShop } from '../three/shop';
import { BOATS, boatAt } from '../three/helm';
import { PLACES, placeAt, WINDOWS } from '../three/places';
import { carAt, nameOf } from '../three/wheel';
import { SNACKS, useSnacks } from '../three/snacks';
import { EnergyBar } from './EnergyBar';
import { WaterBar } from './WaterBar';
import { CityMap } from './CityMap';
import { RideOverlay } from './RideOverlay';
import { ToiletOverlay } from './ToiletOverlay';
import { Icon } from './Icon';

const carNow = () => SUPERCARS[carAt(pose, { x: -Math.sin(pose.yaw), z: -Math.cos(pose.yaw) }) ?? 0];
const SPOT = {
  door0: ['Hall', 'Open the door'], door1: ['Speaking room', 'Open the door'], chair: ['Speaking test', 'Take the seat'],
  cooler: ['Water cooler', 'Have a drink'], stall: ['Toilet', 'Go in and sit down'], basin: ['Washbasin', 'Wash your hands'],
  certificate: ['Your certificate', 'Look at it'], snacks: ['Snack machine', 'Have something'], coffee: ['Coffee machine', 'Make a coffee'],
  snow: ['Snow', 'Throw a snowball'], snowman: ['Snowman', ''],
  cat: ['Cat', 'Stroke it'], fireworks: ['Fireworks', 'Light the fuse'], ashtray: ['Ashtray', 'Light a cigarette'], kiosk: ['Kiosk', 'Buy cigarettes'], order: ['', ''], lift: ['Lift', ''], bus: ['Bus 67', 'Get on'], car: ['', 'Drive it'], service: ['', ''], boat: ['', 'Take it out'],
} as const;

/** The way the visitor looks, and the counter or the window they are at: whose it is, and what is to be done there. */
const facing = () => ({ x: -Math.sin(pose.yaw), z: -Math.cos(pose.yaw) });
function desk(): [string, string] {
  const w = WINDOWS.find((q) => Math.hypot(q.x - pose.x, q.z - pose.z) < 3), p = w ?? PLACES[placeAt(pose.x, pose.z)]; if (!p) return ['', ''];
  const i = (['coffee', 'burger', 'chicken'] as string[]).indexOf(p.kind); return [p.name, i >= 0 ? `Buy ${MENU[i].what}, ${som(MENU[i].price)}` : p.kind === 'bank' ? 'Take a leaflet' : p.kind === 'gym' ? 'Train' : p.kind === 'hotel' ? 'Take a room' : 'See what they have'];
}

interface Props { touch: boolean; three: boolean; canThree: boolean; onSeats(): void; onHelp(): void; onView(): void }

export function ExaminationHUD({ touch, three, canThree, onSeats, onHelp, onView }: Props) {
  const room = useRoom((s) => s.room);
  const phase = useRoom((s) => s.phase);
  const hovered = useRoom((s) => s.hovered);
  const spot = useRoom((s) => s.spot);
  const notice = useRoom((s) => s.notice);
  const error = useRoom((s) => s.error);
  const { user, signOut } = useSession();
  const snack = useSnacks((s) => s.aim);
  const { thrown, stage } = useSnow();
  const mock = useCertificate((s) => s.mock);

  const cigarettes = useShop(countOf);
  const shop = spot === 'order' ? SHOPS[shopAt(pose.x, pose.z)] : undefined;

  const free = room?.seats.filter((s) => s.state === 'available').length;
  const at = hovered && room ? room.seats[hovered - 1] : null;

  if (!three) {
    // Original top bar for the 2D plan view fallback.
    return (
      <>
        <header className="bar">
          <div><b>NZT48</b> <span>Examination room</span></div>
          <p>{room ? `${free} of ${room.seats.length} stations free` : 'Reading the room…'}</p>
          <nav>
            <button onClick={onSeats}><Icon name="map" /> Seats</button>
            <button onClick={onHelp} aria-label="Controls" title="Controls"><Icon name="hand" /></button>
            {mock && <button onClick={() => useCertificate.setState({ open: true })}><Icon name="card" /> Certificate</button>}
            {canThree && <button onClick={onView}><Icon name="stick" /> 3D</button>}
            {user
              ? <button onClick={signOut} title={user.email ?? user.name}><Icon name="back" /> Sign out</button>
              : <button onClick={signInWithNzt}><Icon name="you" /> Sign in</button>}
          </nav>
        </header>
        {notice && <p className="toast" role="status">{notice}</p>}
        {error && <p className="toast error" role="alert">{error}</p>}
      </>
    );
  }

  return (
    <>
      {phase === 'walking' && <i className={`crosshair${at && (at.state === 'available' || at.state === 'mine') ? ' on' : ''}`} />}
      {phase === 'walking' && at && (
        <p className="hint">
          <b>{label(at.seat)}</b> {STATUS[at.state].word}
          {(at.state === 'available' || at.state === 'mine') && <span> · {touch ? 'tap' : 'click or press E'}</span>}
        </p>
      )}
      {phase === 'walking' && !at && spot && !(spot === 'snow' && thrown >= 3) && (   /* once they know how, the view is left clear */
        <p className={spot === 'lift' ? 'hint low' : 'hint'}>
          <b>{spot === 'order' ? shop?.name : spot === 'service' ? desk()[0] : spot === 'boat' ? BOATS[boatAt(pose, facing()) ?? 0].name : spot === 'car' ? nameOf(carNow()) : SPOT[spot][0]}</b> {spot === 'order' ? shop && `Buy ${MENU[SHOPS.indexOf(shop)].what}, ${som(MENU[SHOPS.indexOf(shop)].price)}` : spot === 'snacks' ? `Have ${SNACKS[snack].brand}` : spot === 'snowman' ? NEXT_PIECE[stage] : spot === 'lift' ? <LiftHint touch={touch} /> : spot === 'service' ? desk()[1] : spot === 'car' && carNow().name === 'parked' && !carNow().taken ? 'Steal it' : SPOT[spot][1]}
          {spot !== 'lift' && <span> · {touch ? 'tap' : `click or press ${spot === 'car' ? 'F' : 'E'}`}</span>}
        </p>
      )}
      {phase !== 'inExam' && <><WaterBar /><EnergyBar />{cigarettes > 0 && phase === 'walking' && <button className="packet" onClick={() => { input.light = true; }} aria-label={`Light a cigarette: ${cigarettes} left`}><i aria-hidden /> {cigarettes} {!touch && <kbd>C</kbd>}</button>}</>}
      <ToiletOverlay touch={touch} />
      <RideOverlay touch={touch} />
      {phase === 'walking' && <CityMap touch={touch} />}
      {notice && <p className="toast" role="status">{notice}</p>}
      {error && <p className="toast error" role="alert">{error}</p>}
    </>
  );
}

/** What the lift would do next: it changes as it comes and goes, so it is looked at a few times a second. */
function LiftHint({ touch }: { touch: boolean }) {
  const read = () => { const c = cabAt(pose.x, pose.z); return liftWords(c >= 0 ? c : liftFaced({ x: -Math.sin(pose.yaw), z: -Math.cos(pose.yaw) }), pose); };
  const [words, setWords] = useState(read);
  useEffect(() => { const t = setInterval(() => setWords(read()), 150); return () => clearInterval(t); }, []);
  const press = !['Going up', 'Going down', 'Step in', 'On its way'].includes(words);
  return <>{words}{press && <span> · {touch ? 'tap' : 'click or press E'}</span>}</>;
}

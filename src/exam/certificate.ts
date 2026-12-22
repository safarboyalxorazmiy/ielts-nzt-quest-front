/** The certificate for a finished full mock: nzt48.uk's score report (ielts-nzt-front, assets/js/app/score-report.js) as a picture that
 *  can be saved and shared. Plain black and grey like that page, with no logo of anyone's. Its heading says "mock test" and there is no
 *  signature: with a real name and photo on it, it must not pass for the real thing. */
import { api, API_URL } from '../api/client';
import type { Finished, FullMock, Skill, User } from '../api/types';
import { create } from 'zustand';

export const PAPER = { width: 1240, height: 1420 };
export const LEGAL = 'Practice result from a full mock test. This is not an official IELTS Test Report Form and cannot be used as one.';
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const SKILLS: [Skill, string][] = [['listening', 'Listening'], ['reading', 'Reading'], ['writing', 'Writing'], ['speaking', 'Speaking']];

/** The Council of Europe's levels for an overall band, as the score report prints them. */
export const cefr = (b: number) => (b >= 8.5 ? 'C2' : b >= 7 ? 'C1' : b >= 5.5 ? 'B2' : b >= 4 ? 'B1' : b >= 3 ? 'A2' : 'A1');

export interface Certificate { family: string; first: string; candidate: string; date: string; short: string; bands: [string, string][]; overall: string; level: string; number: string }

/** What goes on the paper. The day is the one the server wrote down, not shifted into the reader's time zone. */
export function certificateOf(user: Pick<User, 'id' | 'name' | 'family_name'>, mock: Finished): Certificate {
  const [y, m, d] = mock.at.slice(0, 10).split('-');
  const no = String(user.id).padStart(6, '0');
  return {
    family: (user.family_name ?? '').trim().toUpperCase(), first: user.name.trim().toUpperCase(), candidate: `UZ${no}`,
    date: `${d}/${MON[+m - 1]}/${y}`, short: `${d}/${m}/${y}`,
    bands: SKILLS.map(([k, name]) => [name, mock.bands[k]?.toFixed(1) ?? '–']),
    overall: mock.overall.toFixed(1), level: cefr(mock.overall), number: `${y.slice(2)}UZ${no}MCK${String(mock.id).padStart(3, '0')}A`,
  };
}

/** Before the first full mock: the same paper, empty, for the frame in the hall. */
const BLANK: Certificate = { family: '', first: 'YOUR NAME', candidate: '', date: '', short: '', bands: SKILLS.map(([, n]) => [n, '–']), overall: '–', level: '–', number: '' };

const INK = '#1b1b1b', RULE = '#4a4a4a', FILL = '#b4b4b2';
const SANS = 'Arial, "Helvetica Neue", Helvetica, sans-serif';

export function drawCertificate(canvas: HTMLCanvasElement, cert: Certificate | null, photo: CanvasImageSource | null = null) {
  const c = cert ?? BLANK, { width: W, height: H } = PAPER, L = 76, R = W - 76;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  const text = (s: string, x: number, y: number, size: number, o: { weight?: number; color?: string; align?: CanvasTextAlign; max?: number; italic?: boolean } = {}) => {
    g.fillStyle = o.color ?? INK; g.textAlign = o.align ?? 'left'; g.textBaseline = 'middle';
    // A long name is set smaller rather than squeezed or cut.
    for (let px = size; ; px--) { g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 400} ${px}px ${SANS}`; if (!o.max || px < 12 || g.measureText(s).width <= o.max) break; }
    g.fillText(s, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, fill = 'rgba(255,255,255,.78)') => { g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = RULE; g.lineWidth = 2; g.strokeRect(x, y, w, h); };
  const rule = (y: number) => { g.fillStyle = RULE; g.fillRect(L, y, R - L, 2); };

  // the paper
  const paper = g.createLinearGradient(0, 0, W * 0.2, H);
  paper.addColorStop(0, '#fbfaf6'); paper.addColorStop(1, '#efede6');
  g.fillStyle = paper; g.fillRect(0, 0, W, H);

  text('IELTS Mock Test', L, 116, 84, { weight: 900, color: '#111' });
  text('Test Report Form', L, 196, 36, { weight: 700 });
  box(R - 330, 92, 330, 52); text('PRACTICE TEST', R - 165, 119, 24, { align: 'center' });
  text('NOTE', L, 258, 19, { weight: 700 });
  text('Results of a full mock test: Listening, Reading, Writing and Speaking, marked to the public band descriptors.', L + 66, 258, 19, { italic: true, max: R - L - 66 });

  const third = (x: number, name: string, gap: number, w: number, value: string) => { text(name, x, 318, 23); box(x + gap, 292, w, 52); text(value, x + gap + 18, 319, 23); };
  third(L, 'Centre Number', 172, 180, 'UZ048'); third(L + 384, 'Date', 66, 224, c.date); third(L + 706, 'Candidate Number', 206, R - L - 912, c.candidate.slice(2));
  rule(374);

  text('Candidate Details', L, 414, 28, { weight: 700 });
  const photoX = R - 236, fields = photoX - 40 - (L + 190);
  ([['Family Name', c.family, fields], ['First Name', c.first, fields], ['Candidate ID', c.candidate, fields * 0.62]] as const).forEach(([name, value, w], i) => {
    const y = 448 + i * 92;
    text(name, L, y + 36, 24); box(L + 190, y, w, 70, FILL); text(value, L + 212, y + 37, 29, { weight: 700, color: '#2a2a2a', max: w - 44 });
  });
  // the photo, cut to the box and printed grey
  g.save(); g.beginPath(); g.rect(photoX, 410, 236, 292); g.clip();
  g.fillStyle = '#5f5f5f'; g.fillRect(photoX, 410, 236, 292);
  if (photo) {
    const p = photo as { width: number; height: number }, k = Math.max(236 / p.width, 292 / p.height);
    g.drawImage(photo, photoX + (236 - p.width * k) / 2, 410 + (292 - p.height * k) / 3, p.width * k, p.height * k);
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(photoX, 410, 236, 292);
  } else {
    g.fillStyle = '#8a8a8a'; g.beginPath(); g.arc(photoX + 118, 530, 50, 0, 7); g.fill();
    g.beginPath(); g.ellipse(photoX + 118, 706, 98, 100, 0, Math.PI, 0); g.fill();
  }
  g.restore(); g.strokeStyle = '#444'; g.lineWidth = 2; g.strokeRect(photoX, 410, 236, 292);
  rule(740);

  text('Test Results', L, 790, 28, { weight: 700 });
  const score = (right: number, value: string, fill = '#9d9d9b') => { box(right - 86, 836, 86, 84, fill); text(value, right - 43, 880, 31, { weight: 700, align: 'center' }); };
  // each skill and its band, then the overall band and the level, all on one line
  [L + 206, L + 400, L + 584, L + 794].forEach((right, i) => { text(c.bands[i][0], right - 98, 880, 23, { weight: 700, align: 'right' }); score(right, c.bands[i][1]); });
  text('Overall', R - 210, 866, 22, { weight: 700, align: 'right' }); text('Band', R - 210, 894, 22, { weight: 700, align: 'right' }); score(R - 112, c.overall, '#8f8f8d');
  score(R, c.level); text('CEFR', R - 43, 816, 18, { weight: 700, align: 'center' });
  rule(964);

  text('Administrator Comments', L, 1002, 23, { weight: 700 });
  box(L, 1024, 484, 176);
  (cert ? ['All four sections of a full mock test', 'have been completed.', 'Bands are practice estimates.'] : ['Finish Listening, Reading, Writing', 'and Speaking of a full mock test,', 'and your certificate hangs here.'])
    .forEach((s, i) => text(s, L + 22, 1068 + i * 42, 24));
  const stamp = (x: number, title: string, ring: string, color: string, tilt: number, middle: () => void) => {
    box(x, 986, 276, 214, 'rgba(255,255,255,.5)'); text(title, x + 138, 1008, 21, { weight: 700, align: 'center' });
    if (!cert) return;
    g.save(); g.translate(x + 138, 1112); g.rotate(tilt);
    g.strokeStyle = color; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke();
    [...ring].forEach((ch, i) => { g.save(); g.rotate((i / ring.length) * Math.PI * 2 - Math.PI * 0.75); text(ch, 0, -64, 15, { weight: 800, color, align: 'center' }); g.restore(); });
    middle(); g.restore();
  };
  stamp(L + 510, 'Centre stamp', 'ONLINE MOCK TEST CENTRE · UZ048 · ', 'rgba(190,18,52,.8)', -0.19, () => { text('MOCK', 0, -7, 26, { weight: 900, color: 'rgba(190,18,52,.85)', align: 'center' }); text(c.short, 0, 16, 14, { weight: 700, color: 'rgba(190,18,52,.85)', align: 'center' }); });
  stamp(R - 276, 'Validation stamp', 'VALIDATION STAMP · PRACTICE TEST · ', 'rgba(30,30,30,.82)', 0.14, () => {
    g.fillStyle = 'rgba(30,30,30,.82)'; g.beginPath(); [[-22, 18], [-28, -12], [-14, 0], [0, -20], [14, 0], [28, -12], [22, 18]].forEach(([x, y]) => g.lineTo(x, y)); g.fill();
  });

  text('Test Report Form Number', R - 350, 1262, 23, { align: 'right' }); box(R - 330, 1236, 330, 52, FILL); text(c.number, R - 165, 1263, 25, { weight: 700, align: 'center' });
  g.fillStyle = '#c9c8c2'; g.fillRect(L, 1326, R - L, 2);
  text(LEGAL, W / 2, 1362, 20, { weight: 700, color: '#3a3a3a', align: 'center', max: R - L });
}

/** The learner's profile photo, if it can be read for drawing; without one the paper shows a silhouette. */
async function photoOf(user: User): Promise<ImageBitmap | null> {
  if (!user.photo_url) return null;
  try {
    const r = await fetch(user.photo_url.startsWith('/') ? API_URL + user.photo_url : user.photo_url, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' });
    return r.ok ? await createImageBitmap(await r.blob()) : null;
  } catch { return null; }
}

interface Certificates {
  mock: Finished | null;                 // the latest finished full mock
  canvas: HTMLCanvasElement | null;      // its certificate, drawn
  open: boolean;                         // being looked at
  load(user: User): Promise<void>;
  draw(user: User, mock: Finished): Promise<void>;
  clear(): void;
}
export const useCertificate = create<Certificates>((set, get) => ({
  mock: null, canvas: null, open: false,
  async load(user) {
    const r = await api<FullMock>('/v1/fullmock');
    if (r.ok && r.data.recent[0]) await get().draw(user, r.data.recent[0]);
  },
  async draw(user, mock) {
    set({ mock });
    const canvas = document.createElement('canvas'), photo = await photoOf(user);
    drawCertificate(canvas, certificateOf(user, mock), photo);
    if (get().mock === mock) set({ canvas });   // not if somebody signed out, or a newer one came, meanwhile
  },
  clear() { set({ mock: null, canvas: null, open: false }); },
}));

/** The first screen a visitor sees: a big "Enter" button, a minimal language picker, basic context.
 *  Shown until the visitor presses Enter (or once per session). */
import { useEffect, useState } from 'react';
import { sfx } from '../three/sound';

const KEY = 'nzt.quest.intro';

export function IntroScreen({ onEnter }: { onEnter(): void }) {
  const [hide, setHide] = useState(() => { try { return sessionStorage.getItem(KEY) === 'done'; } catch { return false; } });
  const [lang, setLang] = useState<'en' | 'ru' | 'uz'>('en');
  useEffect(() => { if (hide) onEnter(); }, [hide, onEnter]);
  if (hide) return null;
  const copy = TEXT[lang];
  return (
    <div className="intro" role="dialog" aria-modal="true">
      <div className="intro-card">
        <nav className="langs">
          {(['uz', 'ru', 'en'] as const).map((l) => (
            <button key={l} className={lang === l ? 'on' : ''} onClick={() => { sfx.click(); setLang(l); }}>
              {LANG_NAME[l]}
            </button>
          ))}
        </nav>
        <p className="eyebrow">NZT48 · IELTS</p>
        <h1>{copy.title}</h1>
        <p className="lede">{copy.sub}</p>
        <button
          className="enter"
          onClick={() => { sfx.doorOpen(); try { sessionStorage.setItem(KEY, 'done'); } catch { /* ignore */ } setHide(true); }}
        >
          {copy.cta} <span aria-hidden>→</span>
        </button>
        <ul className="rows">
          <li>{copy.r1}</li>
          <li>{copy.r2}</li>
          <li>{copy.r3}</li>
        </ul>
      </div>
      <div className="intro-bg" aria-hidden />
    </div>
  );
}

const LANG_NAME = { en: 'English', ru: 'Русский', uz: "O'zbekcha" } as const;
const TEXT = {
  en: { title: 'Virtual Examination Center', sub: 'A 3D walk-through of the NZT48 exam room. Pick a station, sit down, and start your mock test.', cta: 'Enter the center',
        r1: 'WASD to walk · Mouse to look · Esc to release', r2: 'Click a free station to sit · Click the screen to start the exam', r3: 'Speaking tests are held in a private booth with an examiner' },
  ru: { title: 'Виртуальный Экзаменационный Центр', sub: '3D-прогулка по экзаменационной комнате NZT48. Выберите станцию, сядьте и начните пробный экзамен.', cta: 'Войти в центр',
        r1: 'WASD — ходить · Мышь — смотреть · Esc — отпустить', r2: 'Нажмите на свободную станцию — сесть. На экран — начать экзамен', r3: 'Speaking проходит в отдельной комнате с экзаменатором' },
  uz: { title: 'Virtual Imtihon Markazi', sub: 'NZT48 imtihon xonasining 3D sayohati. Stansiyani tanlang, oʻtiring va soxta imtihonni boshlang.', cta: 'Markazga kirish',
        r1: 'WASD — yurish · Sichqoncha — qarash · Esc — qoʻyib yuborish', r2: 'Boʻsh stansiyani bosib oʻtiring · Ekranni bosib imtihon boshlang', r3: 'Speaking imtihoni alohida xonada imtihonchi bilan boʻladi' },
} as const;

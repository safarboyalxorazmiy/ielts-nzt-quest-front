/** The first screen a visitor sees: a big "Enter" button, a minimal language picker, basic context.
 *  Shown until the visitor presses Enter (or once per session). */
import { useEffect, useState } from 'react';

const KEY = 'nzt.quest.intro';

export function IntroScreen({ onEnter }: { onEnter(): void }) {
  const [hide, setHide] = useState(() => { try { return sessionStorage.getItem(KEY) === 'done'; } catch { return false; } });
  const [lang, setLang] = useState<'en' | 'ru' | 'uz'>('en');
  useEffect(() => { if (hide) onEnter(); }, [hide, onEnter]);
  if (hide) return null;
  const copy = TEXT[lang];
  return (
    <div className="intro" role="dialog" aria-modal="true">
      <nav className="intro-langs" aria-label="Language">
        {(['uz', 'ru', 'en'] as const).map((l) => (
          <button key={l} className={lang === l ? 'on' : ''} onClick={() => { setLang(l); }}>
            {LANG_NAME[l]}
          </button>
        ))}
      </nav>
      <div className="intro-sign">
        <div className="sign-top">
          <h1><span>NZT48</span> <small>IELTS</small></h1>
          <b className="badge3d">3D</b>
          <div className="sign-art" aria-hidden>
            <svg viewBox="0 0 220 140" width="100%" height="100%">
              <rect x="50" y="22" width="120" height="76" rx="8" fill="#12233d" />
              <rect x="58" y="30" width="104" height="60" rx="3" fill="#2f7cf0" />
              <rect x="66" y="40" width="60" height="6" rx="3" fill="#fff" opacity=".9" />
              <rect x="66" y="52" width="82" height="4" rx="2" fill="#fff" opacity=".6" />
              <rect x="66" y="62" width="70" height="4" rx="2" fill="#fff" opacity=".6" />
              <rect x="66" y="72" width="48" height="10" rx="3" fill="#ffd23f" />
              <rect x="100" y="98" width="20" height="14" fill="#12233d" />
              <rect x="78" y="112" width="64" height="7" rx="3.5" fill="#12233d" />
              <path d="M30 70c0-26 18-44 40-44" fill="none" stroke="#c4141d" strokeWidth="7" strokeLinecap="round" />
              <rect x="22" y="64" width="14" height="30" rx="7" fill="#c4141d" />
            </svg>
          </div>
        </div>
        <p className="sign-tag">{copy.title}</p>
        <i className="clip l" aria-hidden /><i className="clip r" aria-hidden />
        <div className="sign-body">
          <p className="lede">{copy.sub}</p>
          <button
            className="enter"
            autoFocus
            onClick={() => { try { sessionStorage.setItem(KEY, 'done'); } catch { /* ignore */ } setHide(true); }}
          >
            {copy.cta} <span aria-hidden>→</span>
          </button>
          <p className="note">{copy.r3}</p>
        </div>
      </div>
      <ul className="intro-keys" aria-label="Controls">
        <li><span className="kk"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>{copy.walk}</li>
        <li><span className="kk"><kbd>🖱</kbd></span>{copy.look}</li>
        <li><span className="kk"><kbd>E</kbd></span>{copy.sit}</li>
        <li><span className="kk"><kbd>Esc</kbd></span>{copy.free}</li>
      </ul>
    </div>
  );
}

const LANG_NAME = { en: 'English', ru: 'Русский', uz: "O'zbekcha" } as const;
const TEXT = {
  en: { title: 'Virtual Examination Center', sub: 'A 3D walk-through of the NZT48 exam room. Pick a station, sit down, and start your mock test.', cta: 'Enter the center', walk: 'Walk', look: 'Look', sit: 'Sit', free: 'Release',
        r1: 'WASD to walk · Mouse to look · Esc to release', r2: 'Click a free station to sit · Click the screen to start the exam', r3: 'Speaking tests are held in a private booth with an examiner' },
  ru: { title: 'Виртуальный Экзаменационный Центр', sub: '3D-прогулка по экзаменационной комнате NZT48. Выберите станцию, сядьте и начните пробный экзамен.', cta: 'Войти в центр', walk: 'Идти', look: 'Смотреть', sit: 'Сесть', free: 'Отпустить',
        r1: 'WASD — ходить · Мышь — смотреть · Esc — отпустить', r2: 'Нажмите на свободную станцию — сесть. На экран — начать экзамен', r3: 'Speaking проходит в отдельной комнате с экзаменатором' },
  uz: { title: 'Virtual Imtihon Markazi', sub: 'NZT48 imtihon xonasining 3D sayohati. Stansiyani tanlang, oʻtiring va soxta imtihonni boshlang.', cta: 'Markazga kirish', walk: 'Yurish', look: 'Qarash', sit: 'Oʻtirish', free: 'Qoʻyib yuborish',
        r1: 'WASD — yurish · Sichqoncha — qarash · Esc — qoʻyib yuborish', r2: 'Boʻsh stansiyani bosib oʻtiring · Ekranni bosib imtihon boshlang', r3: 'Speaking imtihoni alohida xonada imtihonchi bilan boʻladi' },
} as const;

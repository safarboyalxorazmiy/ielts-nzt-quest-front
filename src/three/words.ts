/** The card on the inside of each cubicle door: one useful IELTS word, a different one each visit. */
export interface Word { word: string; kind: string; means: string; example: string }
export const WORDS: Word[] = [
  { word: 'meticulous', kind: 'adjective', means: 'very careful about small details', example: 'She kept meticulous records of every experiment.' },
  { word: 'mitigate', kind: 'verb', means: 'to make something less harmful or serious', example: 'Trees mitigate the heat in crowded cities.' },
  { word: 'ubiquitous', kind: 'adjective', means: 'seeming to be everywhere', example: 'Smartphones have become ubiquitous.' },
  { word: 'reluctant', kind: 'adjective', means: 'not willing, and so slow to act', example: 'Many people are reluctant to change jobs.' },
  { word: 'inevitable', kind: 'adjective', means: 'certain to happen and impossible to avoid', example: 'Some mistakes are inevitable when you learn.' },
  { word: 'alleviate', kind: 'verb', means: 'to make pain or a problem less severe', example: 'A new metro line would alleviate congestion.' },
  { word: 'feasible', kind: 'adjective', means: 'possible to do, and likely to work', example: 'Solar power is now feasible for most homes.' },
  { word: 'prevalent', kind: 'adjective', means: 'common in a place or at a time', example: 'Short sight is prevalent among students.' },
  { word: 'deteriorate', kind: 'verb', means: 'to become worse', example: 'Air quality deteriorates in winter.' },
  { word: 'versatile', kind: 'adjective', means: 'able to do or be used for many things', example: 'Bamboo is a cheap and versatile material.' },
  { word: 'coherent', kind: 'adjective', means: 'clear, with every part well connected', example: 'A coherent essay is easy to follow.' },
  { word: 'resilient', kind: 'adjective', means: 'able to recover quickly from difficulty', example: 'Children are often remarkably resilient.' },
];
export const wordOfTheBreak = (i: number): Word => WORDS[((i % WORDS.length) + WORDS.length) % WORDS.length];

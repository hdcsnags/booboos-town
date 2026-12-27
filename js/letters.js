/*
 * Dad's letters. letters/letters.json is part of the public site and holds the words, photos and clips
 * (made by tools/pack_letters.py). If it can't be loaded, the mailbox shows a few friendly letters instead.
 */
const DEMO = { child: '', letters: [
  { id: 'demo-mars', planet: 'Mars', text: ['You are so loved, all the way to Mars and back!'] },
  { id: 'demo-pluto', planet: 'Pluto', text: ['Even far away, somebody is thinking of you right now.'] },
  { id: 'demo-saturn', planet: 'Saturn', text: ['You shine brighter than all of the rings of Saturn!'] },
] };
export const PLACES = ['Mars', 'Pluto', 'Saturn'];
const MEDIA = { photo: 'image/', audio: 'audio/', video: 'video/', intro: 'video/' };
export function checkPack(j) {
  if (!j || j.app !== 'booboos-town-letters' || !Array.isArray(j.letters) || !j.letters.length) throw new Error('not a letter pack');
  j.letters.forEach(l => {
    if (!l.id || !PLACES.includes(l.planet) || !Array.isArray(l.text)) throw new Error('a letter is incomplete');
    for (const k in MEDIA) if (l[k] && !String(l[k]).startsWith('data:' + MEDIA[k])) throw new Error('unexpected ' + k);
  });
  return j;
}
let cache = null;
export async function loadLetters() {
  if (cache) return cache;
  try {
    const r = await fetch('letters/letters.json');
    if (r.ok) return cache = checkPack(await r.json());
  } catch (e) { console.warn('letters', e.message); }
  return DEMO; // not remembered, so the real letters are tried again next time
}

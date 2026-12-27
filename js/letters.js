/*
 * Family letters. Photos, names and messages are never part of this public site: a grown-up loads a
 * letter pack (one .json file made by tools/pack_letters.py) from the Grown-ups panel, and it is kept
 * in this device's IndexedDB. Without a pack the mailbox shows a few friendly letters with no names.
 */
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('booboo-letters', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('pack');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function store(mode, fn) {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const tx = db.transaction('pack', mode), q = fn(tx.objectStore('pack'));
      tx.oncomplete = () => res(q.result); tx.onerror = tx.onabort = () => rej(tx.error);
    });
  } finally { db.close(); }
}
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
  let p = null;
  try { p = await store('readonly', s => s.get('pack')); } catch (e) {}
  if (!p && location.hostname === 'localhost') { // previewing on the computer where the pack was made
    try { const r = await fetch('family/family.letters.json'); if (r.ok) p = checkPack(await r.json()); } catch (e) {}
  }
  return cache = p || DEMO;
}
export async function importLetters(file) {
  const p = checkPack(JSON.parse(await file.text()));
  await store('readwrite', s => s.put(p, 'pack'));
  try { await navigator.storage?.persist?.(); } catch (e) {}
  cache = p;
  return p.letters.length;
}
export async function removeLetters() { await store('readwrite', s => s.delete('pack')); cache = null; }

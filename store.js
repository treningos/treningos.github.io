export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
export const fresh = () => ({ me: null, days: {}, measures: {}, reviews: {}, people: {}, tips: [], goals: {}, draft: null, routines: {}, ratings: [], gifs: [], reacts: [], giphy: '', reached: {}, base: {}, x: {}, done: {} });
export const load = u => { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(`trening-os-u:${u}`)) }; } catch { return fresh(); } };
export const save = (s, u) => localStorage.setItem(`trening-os-u:${u}`, JSON.stringify(s));
export const forget = u => localStorage.removeItem(`trening-os-u:${u}`);
// Zápisy spred účtov, ktoré ostali v tomto zariadení.
export const oldState = () => { try { const s = JSON.parse(localStorage.getItem('trening-os-v1')); return s?.me && Object.keys(s.days || {}).length ? { ...fresh(), ...s } : null; } catch { return null; } };

const db = name => new Promise((ok, no) => {
  const r = indexedDB.open(name, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (mode, f, name = 'trening-os-cache') => {
  const d = await db(name);
  return new Promise((ok, no) => {
    const t = d.transaction('photos', mode), q = f(t.objectStore('photos'));
    t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); };
  });
};
export const photos = {
  all: () => run('readonly', s => s.getAll()),
  old: () => run('readonly', s => s.getAll(), 'trening-os-fotky'),
  put: p => run('readwrite', s => s.put(p)),
  del: id => run('readwrite', s => s.delete(id)),
  clear: () => run('readwrite', s => s.clear())
};
export async function shrink(file, max = 1400) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

const KEY = 'trening-os-v1';
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
export const fresh = () => ({ me: null, days: {}, measures: {}, reviews: {}, people: {}, tips: [], goals: {}, draft: null });
export const load = () => { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); } };
export const save = s => localStorage.setItem(KEY, JSON.stringify(s));

const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('trening-os-fotky', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (mode, f) => {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction('photos', mode), q = f(t.objectStore('photos'));
    t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); };
  });
};
export const photos = {
  all: () => run('readonly', s => s.getAll()),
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
// Zmenšenina do odkazu: najviac asi 7 kB, aby prešla cez správu.
export async function thumb(data) {
  const img = new Image(); img.src = data; await img.decode(); let out = '';
  for (const [size, q] of [[340, .6], [300, .5], [260, .42], [220, .36], [170, .3]]) {
    const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', q); if (out.length < 9500) break;
  }
  return out;
}

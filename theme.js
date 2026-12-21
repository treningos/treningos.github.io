// Z jednej vybranej farby odvodí celý vzhľad tak, aby text ostal čitateľný.
export const PALETTE = [['Modrá', '#5b9bd3'], ['Burgundy', '#800020'], ['Červená', '#d43a3a'], ['Oranžová', '#e07a2f'], ['Jantárová', '#cb8f35'], ['Žltá', '#e3c53a'], ['Limetková', '#9ccc3c'], ['Zelená', '#43ab82'], ['Tyrkysová', '#2fb3b3'], ['Kráľovská modrá', '#3558d4'], ['Fialová', '#8a6fd6'], ['Ružová', '#d65a9c'], ['Hnedá', '#8a5a3c'], ['Sivá', '#8b949e']];
const OLD = { ice: '#5b9bd3', mint: '#43ab82', amber: '#cb8f35', violet: '#8a6fd6' };
export const hexOf = c => /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : OLD[c] || OLD.ice;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function hsl(hex) {
  const [r, g, b] = rgb(hex).map(x => x / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100];
}
export function hex(h, s, l) {
  const a = s / 100 * Math.min(l / 100, 1 - l / 100), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
}
const lum = h => { const [r, g, b] = rgb(h).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export function theme(color) {
  const [h, s, l] = hsl(hexOf(color)), b = l < 32 ? hex(h, Math.min(s, 70), 31) : hex(h, s, Math.min(62, l)), a = hex(h, Math.min(s, 95), 82);
  // Tmavé farby ako burgundy dostanú sýte tlačidlá s bielym textom, svetlé farby svetlé s tmavým.
  const dark = contrast('#ffffff', b) >= 5.5;
  return { '--a': a, '--b': b, '--t': hex(h, Math.min(s, 45), 21), '--btn': dark ? b : a, '--btnink': dark ? '#ffffff' : '#0a0d12' };
}

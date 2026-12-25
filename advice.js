// Vyhodnotenie týždňa podľa štúdií a odporúčaní pre zdravých dospelých. Nenahrádza lekára ani trénera. Zdroje sú v README.md.
import { weekDays, strengthChange, addDays, parse } from './score.js';
// Zameranie mení, čo sa vo vyhodnotení kontroluje a ktoré rady idú prvé. Skóre nemení.
export const FOCUS = {
  lose: ['Schudnúť', ['Tempo okolo 0,5 až 1 % telesnej váhy týždenne. Rýchlejšie chudnutie berie viac svalov.', 'Posilňuj aspoň 2 dni v týždni a drž váhy na cvikoch, chráni to svaly.', 'Bielkoviny aspoň 1,6 g na kg denne.']],
  cut: ['Vyrysovať sa', ['Pomalšie než pri chudnutí: okolo 0,5 % telesnej váhy týždenne.', 'Najdôležitejšie je udržať silu. Keď klesá, spomaľ.', 'Bielkoviny 1,6 až 2,4 g na kg denne.']],
  gain: ['Nabrať svaly', ['Priberaj pomaly, okolo 0,25 až 0,5 % telesnej váhy týždenne. Pokročilí ešte menej.', 'Skús na cvikoch postupne pridávať opakovanie alebo váhu.', 'Bielkoviny 1,6 až 2,2 g na kg denne.']],
  fit: ['Zlepšiť kondíciu', ['Cieľ je 150 až 300 minút stredne ťažkého pohybu týždenne. Ťažký sa ráta dvojnásobne.', 'Pridávaj postupne, nie všetko v jednom týždni.', 'Posilňovanie aspoň 2 dni v týždni nechaj aj popri behu alebo športe.']],
  health: ['Byť zdravý a v pohybe', ['Drž základy: aspoň 7 hodín spánku, okolo 7 000 krokov a posilňovanie 2 dni v týždni.', 'Pravidelnosť je dôležitejšia než jeden výborný týždeň.']]
};
// Tempo zmeny váhy v % týždenne z meraní za posledné 4 týždne; treba aspoň 14 dní rozdiel.
export function weightPace(measures, week) {
  const p = Object.keys(measures || {}).filter(w => w <= week && w >= addDays(week, -28) && measures[w].weight > 0).sort().map(w => [Math.round((parse(w) - parse(week)) / 864e5) / 7, measures[w].weight]);
  if (p.length < 2 || p.at(-1)[0] - p[0][0] < 2) return null;
  const mx = p.reduce((a, x) => a + x[0], 0) / p.length, my = p.reduce((a, x) => a + x[1], 0) / p.length;
  return p.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0) / p.reduce((a, x) => a + (x[0] - mx) ** 2, 0) / my * 100;
}
function weightAdvice(focus, pace, level) {
  if (pace === null) return ['none', 'Zapíš váhu vo Formulári týždňa aspoň dvakrát s odstupom 2 týždňov.'];
  const now = `${pace > 0 ? '+' : ''}${n(pace, 2)} % týždenne. `;
  if (focus === 'gain') {
    const lo = level === 3 ? 0.1 : 0.2;
    return pace > 0.6 ? ['down', now + 'Priberáš rýchlo, časť bude zrejme tuk. Uber trochu z jedla.'] : pace >= lo ? ['good', now + 'Rozumné tempo na naberanie.'] : ['up', now + 'Na naberanie je to málo. Pridaj trochu jedla každý deň.'];
  }
  const max = focus === 'cut' ? -0.75 : -1.1;
  return pace < max ? ['down', now + 'Ide to prirýchlo. Pridaj trochu jedla, nech neprichádzaš o svaly.'] : pace <= -0.2 ? ['good', now + 'Rozumné tempo, drž ho.'] : ['up', now + 'Váha zatiaľ neklesá. Skús malú zmenu v jedle alebo viac krokov, netreba hladovať.'];
}
export const FACTS = [
  ['sleep', 'Spi aspoň 7 hodín', 'Dospelým sa odporúča pravidelne 7 a viac hodín. Popri dĺžke záleží aj na kvalite a pravidelnosti.'],
  ['sleep', 'Po zlej noci čakaj slabší výkon', 'Po krátkom spánku bol výkon na druhý deň v priemere horší. Výsledky štúdií sa však dosť líšili.'],
  ['sleep', 'Ver aj vlastnému pocitu', 'U športovcov reagovalo vlastné hodnotenie na tréningovú záťaž citlivejšie než bežné objektívne merania. Preto si spánok hodnotíš od 1 do 10.'],
  ['move', '7 000 krokov je dobrý základ', 'V porovnaní s 2 000 krokmi sa 7 000 spájalo s nižším rizikom úmrtia aj viacerých chorôb. Viac krokov pridávalo pri väčšine výsledkov už menej. Ide o súvislosť, nie dôkaz príčiny.'],
  ['move', 'Posilňuj aspoň 2 dni v týždni', 'K tomu 150 až 300 minút stredne ťažkého alebo 75 až 150 minút ťažkého pohybu.'],
  ['move', 'Viac sérií pomáha, ale len trochu', 'Stredný a vyšší počet sérií týždenne dával o niečo väčší nárast sily než nízky.'],
  ['move', 'Voľný týždeň nie je povinný', 'Týždeň bez posilňovania v polovici 9-týždňového plánu nezmenil rast svalov a silu mierne zhoršil. Uber vtedy, keď si naozaj unavený.'],
  ['food', 'Bielkoviny: okolo 1,6 g na kilo', 'Pri posilňovaní nad približne 1,6 g na kg telesnej hmotnosti denne už doplnkové bielkoviny nepridávali viac svalov. Pri chorobe obličiek sa najprv poraď s lekárom.'],
  ['food', 'Aspoň 400 g ovocia a zeleniny', 'Toľko denne odporúča WHO. Zemiaky sa do toho nerátajú.']
];
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const n = (x, d = 1) => x.toLocaleString('sk-SK', { maximumFractionDigits: d });

// Stav: good = drž, up = zlepši, down = uber, none = málo dát.
export function evaluate(state, week, focus = state.focus) {
  const D = weekDays(week).map(d => state.days[d] || {}), out = [], add = (t, s, text) => out.push({ t, s, text });
  const sl = D.map(d => d.sleep).filter(Boolean), ra = D.map(d => d.rate).filter(Boolean), st = D.map(d => d.steps).filter(Boolean);
  const gym = D.filter(d => d.sessions?.length).length, days = D.filter(d => d.sessions?.length || d.activities?.length).length, ch = strengthChange(state.days, week);
  const acts = D.flatMap(d => d.activities || []), min = acts.reduce((a, x) => a + (x.hard === 'ťažká' ? 2 * x.min : x.hard === 'stredná' ? x.min : 0), 0);

  if (sl.length < 3) add('Dĺžka spánku', 'none', 'Zapíš aspoň 3 noci.');
  else if (avg(sl) >= 7) add('Dĺžka spánku', 'good', `Priemer ${n(avg(sl))} h. To je v odporúčanom pásme, drž to.`);
  else add('Dĺžka spánku', 'up', `Priemer ${n(avg(sl))} h je pod odporúčanými 7 hodinami. Skús ísť spať o ${7 - avg(sl) > 1 ? 'hodinu' : 'pol hodiny'} skôr.`);

  if (ra.length < 3) add('Kvalita spánku', 'none', 'Ohodnoť aspoň 3 noci.');
  else if (avg(ra) >= 7) add('Kvalita spánku', 'good', `Priemer ${n(avg(ra))} z 10. Drž to.`);
  else if (sl.length >= 3 && avg(sl) >= 7) add('Kvalita spánku', 'up', `Hodín máš dosť, ale kvalita je len ${n(avg(ra))} z 10. Skús pravidelný čas zaspávania, chladnejšiu tmavú izbu a menej kofeínu poobede.`);
  else add('Kvalita spánku', 'up', `Priemer ${n(avg(ra))} z 10. Začni dĺžkou spánku, tá je jednoduchšia na zmenu.`);

  if (st.length < 3) add('Kroky', 'none', 'Zapíš aspoň 3 dni.');
  else if (avg(st) >= 7000) add('Kroky', 'good', `Priemer ${n(avg(st), 0)}. Si nad hranicou 7 000, viac je bonus.`);
  else add('Kroky', 'up', `Priemer ${n(avg(st), 0)}. Pridaj asi 1 000 denne, kým sa dostaneš k 7 000.`);

  if (gym >= 2) add('Posilňovanie', 'good', `Počet dní: ${gym}. Minimum 2 dni si splnil.`);
  else add('Posilňovanie', 'up', `Počet dní: ${gym}. Odporúčajú sa aspoň 2 v týždni.`);

  if (focus === 'fit' && min >= 150 && min < 300) add('Kondícia', 'good', `Ekvivalent ${n(min, 0)} min stredne ťažkého pohybu. Minimum máš, pre lepšiu kondíciu môžeš postupne ísť až k 300.`);
  else if (min >= 150) add('Kondícia', 'good', `Ekvivalent ${n(min, 0)} min stredne ťažkého pohybu. Odporúčané minimum máš.`);
  else add('Kondícia', 'up', `Ekvivalent ${n(min, 0)} zo 150 min stredne ťažkého pohybu. Ťažká aktivita sa ráta dvojnásobne, rýchlu chôdzu si zapíš ako aktivitu.`);

  // Kedy ubrať je náš opatrný odhad: aspoň dva signály únavy naraz.
  const sig = [ch !== null && ch <= -0.02 && 'sila klesla', ra.length >= 3 && avg(ra) < 5 && 'zle spíš', sl.length >= 3 && avg(sl) < 7 && 'spíš málo', days >= 6 && 'takmer žiadny voľný deň'].filter(Boolean);
  if (!days) add('Regenerácia', 'none', 'Bez tréningu nie je čo hodnotiť.');
  else if (sig.length >= 2) add('Regenerácia', 'down', `Viac signálov naraz: ${sig.join(', ')}. Na pár dní uber série alebo váhu a dospi sa.`);
  else add('Regenerácia', 'good', sig.length ? `Jeden signál: ${sig[0]}. Zatiaľ stačí sledovať.` : 'Nevidno signály únavy, netreba uberať.');

  if (['lose', 'cut', 'gain'].includes(focus)) {
    const w = weightAdvice(focus, weightPace(state.measures, week), state.me?.level); add('Váha', ...w);
    const p = ch === null ? '' : `${ch > 0 ? '+' : ''}${n(ch * 100)} % oproti posledným 4 týždňom. `;
    if (ch === null) add('Sila', 'none', 'Zapíš rovnaké cviky aspoň v dvoch týždňoch.');
    else if (focus === 'gain') add('Sila', ch > 0 ? 'good' : 'up', p + (ch > 0 ? 'Sila rastie, pokračuj.' : 'Skús na jednom cviku pridať opakovanie alebo trochu váhy.'));
    else add('Sila', ch > -0.02 ? 'good' : 'up', p + (ch > -0.02 ? 'Silu držíš, to je pri chudnutí cieľ.' : 'Sila klesá. Drž váhy na cvikoch a nechudni rýchlejšie.'));
  }
  const first = { lose: ['Váha', 'Sila', 'Kroky'], cut: ['Sila', 'Váha', 'Posilňovanie'], gain: ['Sila', 'Váha', 'Posilňovanie'], fit: ['Kondícia', 'Kroky', 'Regenerácia'] }[focus] || [];
  const rank = x => (first.indexOf(x.t) + 1) || 9;
  return out.map((x, i) => [x, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
}

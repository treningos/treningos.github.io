// Vyhodnotenie týždňa podľa štúdií a odporúčaní pre zdravých dospelých. Nenahrádza lekára ani trénera.
import { weekDays, strengthChange } from './score.js';
export const SOURCES = {
  steps: ['Ding a kol., Lancet Public Health 2025', 'https://pubmed.ncbi.nlm.nih.gov/40713949/'],
  sleep: ['Konsenzus AASM a SRS, 2015', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/'],
  loss: ['Craven a kol., Sports Medicine 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9584849/'],
  feel: ['Saw a kol., Br J Sports Med 2016', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708/'],
  who: ['Odporúčania WHO, 2020', 'https://www.ncbi.nlm.nih.gov/books/NBK566048/'],
  sets: ['Ralston a kol., Sports Medicine 2017', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5684266/'],
  deload: ['Coleman a kol., PeerJ 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/'],
  protein: ['Morton a kol., Br J Sports Med 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/'],
  veg: ['WHO, Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet']
};
export const FACTS = [
  ['sleep', 'Spi aspoň 7 hodín', 'Dospelým sa odporúča pravidelne 7 a viac hodín. Popri dĺžke záleží aj na kvalite a pravidelnosti.', 'sleep'],
  ['sleep', 'Po zlej noci čakaj slabší výkon', 'Po krátkom spánku bol výkon na druhý deň v priemere horší. Výsledky štúdií sa však dosť líšili.', 'loss'],
  ['sleep', 'Ver aj vlastnému pocitu', 'U športovcov reagovalo vlastné hodnotenie na tréningovú záťaž citlivejšie než bežné objektívne merania. Preto si spánok hodnotíš od 1 do 10.', 'feel'],
  ['move', '7 000 krokov je dobrý základ', 'V porovnaní s 2 000 krokmi sa 7 000 spájalo s nižším rizikom úmrtia aj viacerých chorôb. Viac krokov pridávalo pri väčšine výsledkov už menej. Ide o súvislosť, nie dôkaz príčiny.', 'steps'],
  ['move', 'Posilňuj aspoň 2 dni v týždni', 'K tomu 150 až 300 minút stredne ťažkého alebo 75 až 150 minút ťažkého pohybu.', 'who'],
  ['move', 'Viac sérií pomáha, ale len trochu', 'Stredný a vyšší počet sérií týždenne dával o niečo väčší nárast sily než nízky.', 'sets'],
  ['move', 'Voľný týždeň nie je povinný', 'Týždeň bez posilňovania v polovici 9-týždňového plánu nezmenil rast svalov a silu mierne zhoršil. Uber vtedy, keď si naozaj unavený.', 'deload'],
  ['food', 'Bielkoviny: okolo 1,6 g na kilo', 'Pri posilňovaní nad približne 1,6 g na kg telesnej hmotnosti denne už doplnkové bielkoviny nepridávali viac svalov. Pri chorobe obličiek sa najprv poraď s lekárom.', 'protein'],
  ['food', 'Aspoň 400 g ovocia a zeleniny', 'Toľko denne odporúča WHO. Zemiaky sa do toho nerátajú.', 'veg']
];
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const n = (x, d = 1) => x.toLocaleString('sk-SK', { maximumFractionDigits: d });

// Stav: good = drž, up = zlepši, down = uber, none = málo dát.
export function evaluate(state, week) {
  const D = weekDays(week).map(d => state.days[d] || {}), out = [], add = (t, s, text, src) => out.push({ t, s, text, src });
  const sl = D.map(d => d.sleep).filter(Boolean), ra = D.map(d => d.rate).filter(Boolean), st = D.map(d => d.steps).filter(Boolean);
  const gym = D.filter(d => d.sessions?.length).length, days = D.filter(d => d.sessions?.length || d.activities?.length).length, ch = strengthChange(state.days, week);
  const acts = D.flatMap(d => d.activities || []), min = acts.reduce((a, x) => a + (x.hard === 'ťažká' ? 2 * x.min : x.hard === 'stredná' ? x.min : 0), 0);

  if (sl.length < 3) add('Dĺžka spánku', 'none', 'Zapíš aspoň 3 noci.', 'sleep');
  else if (avg(sl) >= 7) add('Dĺžka spánku', 'good', `Priemer ${n(avg(sl))} h. To je v odporúčanom pásme, drž to.`, 'sleep');
  else add('Dĺžka spánku', 'up', `Priemer ${n(avg(sl))} h je pod odporúčanými 7 hodinami. Skús ísť spať o ${7 - avg(sl) > 1 ? 'hodinu' : 'pol hodiny'} skôr.`, 'sleep');

  if (ra.length < 3) add('Kvalita spánku', 'none', 'Ohodnoť aspoň 3 noci.', 'feel');
  else if (avg(ra) >= 7) add('Kvalita spánku', 'good', `Priemer ${n(avg(ra))} z 10. Cítiš sa vyspatý.`, 'feel');
  else if (sl.length >= 3 && avg(sl) >= 7) add('Kvalita spánku', 'up', `Hodín máš dosť, ale pocit je len ${n(avg(ra))} z 10. Skús pravidelný čas zaspávania, chladnejšiu tmavú izbu a menej kofeínu poobede.`, 'feel');
  else add('Kvalita spánku', 'up', `Priemer ${n(avg(ra))} z 10. Začni dĺžkou spánku, tá je jednoduchšia na zmenu.`, 'feel');

  if (st.length < 3) add('Kroky', 'none', 'Zapíš aspoň 3 dni.', 'steps');
  else if (avg(st) >= 7000) add('Kroky', 'good', `Priemer ${n(avg(st), 0)}. Si nad hranicou 7 000, viac je bonus.`, 'steps');
  else add('Kroky', 'up', `Priemer ${n(avg(st), 0)}. Pridaj asi 1 000 denne, kým sa dostaneš k 7 000.`, 'steps');

  if (gym >= 2) add('Posilňovanie', 'good', `Počet dní: ${gym}. Minimum 2 dni si splnil.`, 'who');
  else add('Posilňovanie', 'up', `Počet dní: ${gym}. Odporúčajú sa aspoň 2 v týždni.`, 'who');

  if (min >= 150) add('Kondícia', 'good', `Ekvivalent ${n(min, 0)} min stredne ťažkého pohybu. Odporúčané minimum máš.`, 'who');
  else add('Kondícia', 'up', `Ekvivalent ${n(min, 0)} zo 150 min stredne ťažkého pohybu. Ťažká aktivita sa ráta dvojnásobne, rýchlu chôdzu si zapíš ako aktivitu.`, 'who');

  // Kedy ubrať je náš opatrný odhad: aspoň dva signály únavy naraz.
  const sig = [ch !== null && ch <= -0.02 && 'sila klesla', ra.length >= 3 && avg(ra) < 5 && 'zle spíš', sl.length >= 3 && avg(sl) < 7 && 'spíš málo', days >= 6 && 'takmer žiadny voľný deň'].filter(Boolean);
  if (!days) add('Regenerácia', 'none', 'Bez tréningu nie je čo hodnotiť.', 'deload');
  else if (sig.length >= 2) add('Regenerácia', 'down', `Viac signálov naraz: ${sig.join(', ')}. Na pár dní uber série alebo váhu a dospi sa.`, 'deload');
  else add('Regenerácia', 'good', sig.length ? `Jeden signál: ${sig[0]}. Zatiaľ stačí sledovať.` : 'Nevidno signály únavy, netreba uberať.', 'deload');
  return out;
}

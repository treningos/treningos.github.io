// Orientačný denný príjem: Mifflin a St Jeor pre pokojový výdaj, potom pohyb, cieľ a skutočný vývoj váhy.
export const SEX = { m: 5, f: -161, x: -78 };
const r50 = x => Math.round(x / 50) * 50;
export function kcalRange({ kg, cm, age, sex, focus, trainGoal = 3, steps = 7000, pace = null, level = 2 }) {
  if (!(kg >= 35 && kg <= 300 && cm >= 130 && cm <= 230 && age >= 10 && age <= 100)) return { why: 'data' };
  if (age < 18) return { why: 'age' };
  const bmi = kg / (cm / 100) ** 2, rest = 10 * kg + 6.25 * cm - 5 * age + (SEX[sex] ?? SEX.x), act = 1.3 + Math.min(0.2, Math.max(0, steps - 4000) / 40000) + Math.min(0.2, trainGoal * 0.035);
  const down = focus === 'lose' || focus === 'cut'; if (down && bmi < 20) return { why: 'low' };
  const keep = rest * act; let k = keep * ({ lose: 0.83, cut: 0.87, gain: level === 3 ? 1.06 : 1.1 }[focus] || 1), note = '';
  // Skutočné tempo má prednosť pred vzorcom, ale len po malých krokoch.
  if (pace !== null) {
    if (down && pace < (focus === 'cut' ? -0.75 : -1.1)) { k += 200; note = 'Váha klesá rýchlo, rozsah je preto vyšší.'; }
    else if (down && pace > -0.2) { k -= 100; note = 'Váha zatiaľ neklesá, rozsah je preto o kúsok nižší.'; }
    else if (focus === 'gain' && pace > 0.6) { k -= 150; note = 'Priberáš rýchlo, rozsah je preto o kúsok nižší.'; }
    else if (focus === 'gain' && pace < 0.1) { k += 150; note = 'Váha zatiaľ nerastie, rozsah je preto o kúsok vyšší.'; }
  }
  const floor = Math.max(rest, 1500), lo = Math.max(floor, k - 100);
  return { lo: r50(lo), hi: r50(Math.max(lo + 200, k + 100)), keep: r50(keep), note };
}

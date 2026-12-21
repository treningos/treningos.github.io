# Tréning OS

Tréningový denník pre partiu: tréning, kroky, spánok, týždenná fotka s mierami a porovnanie. Statická stránka bez účtov, servera a závislostí.

## Ako to funguje

1. Každý si stránku otvorí na svojom telefóne, pridá na plochu a vyplní profil.
2. Zapisuje si počas týždňa. Zápisy a fotky zostávajú v jeho zariadení.
3. V nedeľu každý pošle svoj súhrn do skupiny (Leaderboard, Poslať môj súhrn).
4. Ostatní vložia odkazy do poľa Odkazy od ostatných. Každý človek dostane vlastnú stránku v paneli, výsledky sú v Leaderboarde a odporúčané cviky v Tipoch.

Súhrn obsahuje meno, náhodné ID, body a týždenné čísla (tréningy, kroky, zmena sily, zdvihnuté kg, minúty), najlepšie série cvikov a posledných 5 tipov. Nie je šifrovaný. Neobsahuje váhu, miery, update ani fotky. Skóre stojí na poctivosti, údaje nikto neoveruje.

**Do tohto repozitára nikdy nenahrávaj zálohu.** Je verejný a v zálohe sú fotky.

## Férové skóre

| Zložka | Body | Voči čomu |
|---|---|---|
| Tréningy | 35 | vlastný týždenný plán (minimum 2) |
| Kroky | 25 | vlastný denný cieľ (minimum 5 000) |
| Sila | 25 | vlastné maximum za predošlé 4 týždne, upravené podľa skúseností |
| Spánok | 15 | dni so splneným vlastným cieľom |

Nad cieľ sa body nepridávajú. Váhy a hranice sú dohoda, nie vedecká norma; menia sa na začiatku `score.js`. Všetci musia používať rovnakú verziu.

## Vyhodnotenie a tipy

`advice.js` porovnáva týždeň s odporúčaniami pre zdravých dospelých a pri každom bode uvádza zdroj. Hranice pocitu zo spánku a rada ubrať sú vlastný odhad. Hodnotenie spánku od 1 do 10 sa do skóre neráta a neposiela.

Text posledných 5 tipov ide v týždennom súhrne. Tip s fotkou sa posiela samostatným odkazom (`#p=`), v ktorom je zmenšenina do približne 7 kB.

## Mesačný cieľ

Každý si na mesiac stanoví jeden cieľ: tréningové dni, kroky, váhu na cviku, telesnú váhu alebo vlastný. Porovnáva sa percento splnenia vlastného cieľa. Pri telesnej váhe sa posiela len percento. Súhrn obsahuje aktuálny a predošlý mesiac, takže recap sa doplní prvým odkazom poslaným po konci mesiaca.

## Vývoj

`npm start` spustí stránku na http://localhost:8080, `npm test` otestuje výpočty.

Písmo Outfit je pod licenciou SIL OFL (`outfit-LICENSE.txt`).

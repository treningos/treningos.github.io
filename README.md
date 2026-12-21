# Tréning OS

Tréningový denník pre partiu: jedlo, tréning, kroky, spánok, postava a týždenné porovnanie. Statická stránka bez účtov, servera a závislostí.

## Ako to funguje

1. Každý si stránku otvorí na svojom telefóne, pridá na plochu a vyplní profil.
2. Zapisuje si počas týždňa. Zápisy a fotky zostávajú v jeho zariadení.
3. V nedeľu každý pošle svoj súhrn do skupiny (Ľudia, Poslať môj súhrn).
4. Ostatní vložia odkazy do poľa Odkazy od ostatných a vidia rebríček.

Súhrn obsahuje meno, náhodné ID, body a týždenné čísla (tréningy, kroky, zmena sily, zdvihnuté kg, minúty). Nie je šifrovaný. Neobsahuje jedlo, váhu, miery, update ani fotky. Skóre stojí na poctivosti, údaje nikto neoveruje.

**Do tohto repozitára nikdy nenahrávaj zálohu.** Je verejný a v zálohe sú fotky.

## Férové skóre

| Zložka | Body | Voči čomu |
|---|---|---|
| Tréningy | 35 | vlastný týždenný plán (minimum 2) |
| Kroky | 25 | vlastný denný cieľ (minimum 5 000) |
| Sila | 25 | vlastné maximum za predošlé 4 týždne, upravené podľa skúseností |
| Režim | 15 | dni so zapísaným jedlom a splneným spánkom |

Nad cieľ sa body nepridávajú. Váhy a hranice sú dohoda, nie vedecká norma; menia sa na začiatku `score.js`. Všetci musia používať rovnakú verziu.

## Vývoj

`npm start` spustí stránku na http://localhost:8080, `npm test` otestuje výpočty.

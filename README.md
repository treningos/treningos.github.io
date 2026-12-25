# Tréning OS

Appka: https://treningos.github.io/

Tréningový denník pre partiu: tréning, kroky, spánok, týždenná fotka s mierami a porovnanie. 

## Ako to funguje

Účty, databáza a fotky sú v Supabase (`supabase/migrations`), stránka beží na GitHub Pages. Účet si vytvorí len ten, kto má odkaz s pozvánkou. Zápis sa uloží v zariadení a hneď odošle; bez signálu počká.

- **Partia vidí:** meno, ciele, kroky, dĺžku spánku, jedlo, tréningy, mesačný cieľ (pri váhe len percento), tipy a hodnotenia dní.
- **Len ty vidíš:** fotky postavy, váhu, miery, hodnotenie spánku a týždenný update. Správca projektu v Supabase má k databáze technický prístup.

Kľúč v `cloud.js` je verejný (publishable). Tajný kľúč do repozitára nikdy nepatrí. Prihlásenie používa `supabase.js`, čo je zbalená knižnica @supabase/supabase-js 2.120.1 (licencia MIT).

## Tréning

Každý si vytvorí a pomenuje vlastné tréningy: s cvikmi a sériami, alebo len na čas. Cviky sa po prvom tréningu uložia do šablóny. Pri ďalšom tréningu je pri každej sérii vidno minulé hodnoty; odškrtnutie prázdnej série ich prevezme. Cvik je na opakovania alebo na výdrž (v sekundách, v dátach `t: 1` a čas v `reps`); výdrž sa neráta do zdvihnutých kg. Šablóny sú súkromné, odcvičené tréningy vidí partia.

## Nástenka

Udalosti (`feed.js`) sa skladajú zo zápisov: tréningy so zlepšením, osobné rekordy, aktivity, splnené mesačné ciele a víťaz týždňa. Na udalosť sa reaguje smajlíkom a odpovedá GIFom z GIPHY. Kľúč GIPHY vloží správca v Nastaveniach, uložený je v databáze, nie tu. Pri zobrazení GIFu sa zariadenie spojí priamo s GIPHY.

## Férové skóre

| Zložka | Body | Voči čomu |
|---|---|---|
| Tréningy | 35 | vlastný týždenný plán (minimum 2) |
| Kroky | 25 | vlastný denný cieľ (minimum 5 000) |
| Sila | 25 | vlastné maximum za predošlé 4 týždne, upravené podľa skúseností |
| Spánok | 15 | dni so splneným vlastným cieľom |

Nad cieľ sa body nepridávajú. Váhy a hranice sú dohoda, nie vedecká norma; menia sa na začiatku `score.js`.

## Program, fitká, formulár a kalórie

- `exdb.js`: zbierka cvikov so slovenským postupom. Obrázky v `cviky/`: Exercise data by [RepDB](https://repdb.co), použité v appke podľa [RepDB Free Tier License](https://github.com/sergei-argutin/exercise-dataset/blob/main/LICENSE-DATA.md). Nesmú sa šíriť ako samostatná zbierka ani použiť pre generatívnu AI. Odkaz na RepDB musí v appke zostať.
- `body.js`: postava so svalmi pri cvikoch, tvary z [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) (MIT).
- `program.js`: rozdelenia tréningov, výber cvikov, počty sérií a rada na pridanie váhy. Pevné pravidlá.
- Fitko je pri tréningu ako `gym`. Séria na stroji má `m: 1` a porovnáva sa len v tom istom fitku (`exKey` v `score.js`).
- `kcal.js`: pokojový výdaj podľa Mifflina a St Jeora ([1990](https://pubmed.ncbi.nlm.nih.gov/2305711/)), koeficienty pohybu a úpravy sú náš odhad. Do 18 rokov a pri nízkej váhe so zameraním na chudnutie sa rozsah neukáže.
- Súkromné doplnky sú v tabuľke `extras` (`plan`, `gyms`, `body`, `meals`, `eat:deň`, `form:týždeň`). Uzavreté týždne v `week_done` vidí partia.

## Vyhodnotenie

Každý si vyberie zameranie (`FOCUS`): schudnúť, vyrysovať sa, nabrať svaly, kondícia alebo zdravie. Mení poradie a obsah vyhodnotenia, skóre nie. Je súkromné.

`advice.js` porovnáva týždeň s odporúčaniami pre zdravých dospelých. Hranice pocitu zo spánku a rada ubrať sú vlastný odhad. Zdroje:

- [Ding a kol., Lancet Public Health 2025](https://pubmed.ncbi.nlm.nih.gov/40713949/)
- [Konsenzus AASM a SRS, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/)
- [Craven a kol., Sports Medicine 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9584849/)
- [Saw a kol., Br J Sports Med 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708/)
- [Odporúčania WHO, 2020](https://www.ncbi.nlm.nih.gov/books/NBK566048/)
- [Ralston a kol., Sports Medicine 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5684266/)
- [Coleman a kol., PeerJ 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/)
- [Morton a kol., Br J Sports Med 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/)
- [Ruiz-Castellano a kol., Nutrients 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8471721) (chudnutie)
- [Hector a Phillips, IJSNEM 2018](https://pubmed.ncbi.nlm.nih.gov/29182451/) (bielkoviny pri chudnutí)
- [Iraki a kol., Sports 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710) (naberanie)
- [Prehľad pre súťažiacich v kulturistike](https://pmc.ncbi.nlm.nih.gov/articles/PMC7052702) (rysovanie)
- [WHO, Healthy diet](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

## Mesačný cieľ

Každý si na mesiac stanoví jeden cieľ: tréningové dni, kroky, váhu na cviku, telesnú váhu alebo vlastný. Porovnáva sa percento splnenia vlastného cieľa. Pri telesnej váhe ostatní vidia len percento.

## Vývoj

`npm start` spustí stránku na http://localhost:8080, `npm test` otestuje výpočty.

Písmo Outfit je pod licenciou SIL OFL (`outfit-LICENSE.txt`).

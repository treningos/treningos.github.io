# Tréning OS

- Komunikuj po slovensky, stručne, bez dlhých pomlčiek.
- Popisy v appke píš vecne, nie ako otázky.
- Pri každej zmene, ktorú používateľ uvidí: pridaj na začiatok `news.json` položku s novým `id` (čo je nové a ako to použiť) a rovnaké číslo daj do `BUILD` v `app.js`. Ľuďom potom vyskočí okno Čo je nové.
- Zmeny databázy pridávaj ako novú migráciu do `supabase/migrations`, staré neprepisuj. Prístup strážia pravidlá RLS.
- Pred nasadením spusti `npm test`.

// Cviky do programu. Obrázky: Exercise data by RepDB (repdb.co), vybrané cviky, texty sú vlastné.
// Riadok: obrázok | názov | skupina | kde (f fitko, d činky, b bez náčinia) | m stroj alebo kladka, t výdrž, u každá strana zvlášť, b treba lavičku, w zatiaľ bez obrázka | zaťažuje k kolená, l kríže, s ramená | svaly | postup | častá chyba
const RAW = `
leg-press|Leg press|squat|f|m|k|predné stehná, zadok|Chodidlá daj na šírku ramien do stredu plošiny. Spúšťaj pomaly, kým máš kríže pritlačené k opierke, a vytlač cez celé chodidlá.|Zadok sa odlepí od sedadla alebo sa kolená vystrú do zámku.
squat|Drep s činkou|squat|f||kl|predné stehná, zadok|Činku polož na horný chrbát, spevni brucho a sadni si medzi kolená. Hore tlač cez celé chodidlá.|Kolená padajú dnu a chrbát sa dole zaguľatí.
hack-squat|Hack drep|squat|f|m|k|predné stehná|Chrbát maj celý na opierke. Spúšťaj sa kontrolovane a hore kolená nevystieraj do zámku.|Päty sa dvíhajú z plošiny.
goblet-squat|Goblet drep|squat|d||k|predné stehná, zadok|Jednoručku drž zvislo pri hrudníku. Sadni si medzi kolená, hrudník drž hore a vráť sa cez celé chodidlá.|Lakte a trup padajú dopredu.
db-squat|Drep s jednoručkami|squat|d||k|predné stehná, zadok|Jednoručky drž vedľa tela. Zadok posuň dozadu a dole, potom sa vytlač hore.|Trup sa príliš predkloní a váha ide na špičky.
bodyweight-squat|Drep bez záťaže|squat|b||k|predné stehná, zadok|Chodidlá na šírku ramien, ruky pred seba. Klesaj pomaly a hore sa vráť cez celé chodidlá.|Päty sa odlepia od zeme.
split-squat|Delený drep|squat|b|u|k|predné stehná, zadok|Jednu nohu vpred, druhú vzad. Klesaj rovno dole, kým sa zadné koleno takmer dotkne zeme.|Krok je príliš krátky a predná päta sa dvíha.
romanian-deadlift|Rumunský mŕtvy ťah|hinge|f||l|zadné stehná, zadok|Kolená mierne pokrč a zadok tlač dozadu. Činka ide tesne pri nohách, kým cítiš ťah v zadných stehnách.|Chrbát sa zaguľatí, lebo ideš príliš nízko.
deadlift|Mŕtvy ťah|hinge|f||l|zadok, chrbát, zadné stehná|Činka je nad stredom chodidla. Spevni brucho, chrbát drž rovný a tlač zem od seba.|Zadok vyletí hore skôr ako hrudník.
dumbbell-romanian-deadlift|Rumunský mŕtvy ťah s jednoručkami|hinge|d||l|zadné stehná, zadok|Jednoručky veď tesne pri nohách a zadok tlač dozadu. Hore stiahni zadok.|Z pohybu sa stane drep alebo sa ohne chrbát.
single-leg-romanian-deadlift|Rumunský ťah na jednej nohe|hinge|d|u|l|zadné stehná, zadok, rovnováha|Stoj na jednej nohe a predkloň sa z bokov, druhá noha ide dozadu. Boky drž rovno.|Bok voľnej nohy sa vytáča do strany.
bodyweight-good-morning|Predklon z bokov|hinge|b||l|zadné stehná, zadok|Ruky daj za hlavu alebo na boky. S rovným chrbtom tlač zadok dozadu a vráť sa.|Ohýba sa chrbát namiesto bokov.
bulgarian-split-squat|Bulharský drep|lunge|d|ub|k|predné stehná, zadok|Zadnú nohu polož na lavičku. Klesaj rovno dole a odtláčaj sa prednou nohou.|Predná noha je príliš blízko lavičky.
db-lunge|Výpady s jednoručkami|lunge|d|u|k|predné stehná, zadok|Vykroč dopredu, klesni rovno dole a odraz sa späť. Trup drž vzpriamený.|Predné koleno padá dnu.
reverse-lunge|Výpady vzad|lunge|b|u|k|zadok, predné stehná|Vykroč dozadu a klesni, kým sa koleno takmer dotkne zeme. Vráť sa cez prednú pätu.|Krok ide do úzkej čiary a stráca sa rovnováha.
step-ups|Výstupy na lavičku|lunge|b|u|k|predné stehná, zadok|Celé chodidlo polož na pevnú lavičku a vystúp bez odrazu zo spodnej nohy.|Spodná noha robí väčšinu práce.
leg-extension|Predkopávanie|quad|f|m|k|predné stehná|Os stroja nastav na úroveň kolien. Vystri nohy, hore na chvíľu zastav a pomaly spúšťaj.|Váha sa hádže švihom.
wall-sit|Sed pri stene|quad|b|t|k|predné stehná|Chrbát opri o stenu, stehná drž rovnobežne so zemou. Drž a pravidelne dýchaj.|Ruky sa opierajú o stehná.
seated-leg-curl|Zakopávanie v sede|ham|f|m||zadné stehná|Opierku stehien pevne pritiahni. Ťahaj päty pod seba a pomaly povoľ.|Boky sa dvíhajú zo sedadla.
leg-curl|Zakopávanie v ľahu|ham|f|m||zadné stehná|Boky drž pritlačené k lavici. Päty ťahaj k zadku a spúšťaj pomaly.|Prehýba sa v krížoch.
nordic-hamstring-curl|Severský zakop|ham|b|||zadné stehná|Kľakni si a členky zaisti. Trup spúšťaj dopredu čo najpomalšie a rukami sa odraz späť.|Telo sa zlomí v bokoch.
hip-thrust|Hip thrust s činkou|glute|f|||zadok|Lopatky opri o lavičku, činku polož na boky. Zdvihni boky, kým je telo rovné, a stiahni zadok.|Hore sa prehýba v krížoch.
cable-kickback|Zanožovanie na kladke|glute|f|mu||zadok|Trup mierne predkloň a drž ho pevne. Nohu ťahaj dozadu bez švihu.|Pohyb vychádza z krížov.
dumbbell-hip-thrust|Hip thrust s jednoručkou|glute|d|b||zadok|Lopatky opri o lavičku, jednoručku drž na bokoch. Zdvihni boky a hore na chvíľu zastav.|Chodidlá sú príliš ďaleko od zadku.
glute-bridge|Mostík|glute|b|||zadok|Ľahni si, chodidlá blízko zadku. Tlač cez päty a zdvihni boky do rovnej línie.|Zdvíha sa chrbtom, nie zadkom.
single-leg-glute-bridge|Mostík na jednej nohe|glute|b|u||zadok|Jednu nohu drž vo vzduchu a boky zdvihni cez pätu druhej nohy.|Boky padajú na jednu stranu.
machine-calf-raise|Výpony na stroji|calf|f|m||lýtka|Špičky polož na okraj, päty spusti pod úroveň a vytlač sa čo najvyššie.|Krátky rýchly pohyb bez natiahnutia dole.
seated-calf-raise|Výpony v sede|calf|f|m||lýtka|Opierku daj nad kolená. Päty spusti dole, potom sa vytlač a hore zastav.|Odráža sa od spodnej polohy.
dumbbell-calf-raise|Výpony s jednoručkami|calf|d|||lýtka|Stoj na vyvýšenom okraji s jednoručkami vedľa tela. Choď naplno dole aj hore.|Pomáhajú si kolená.
single-leg-calf-raise|Výpony na jednej nohe|calf|b|u||lýtka|Pridŕžaj sa steny a na jednej nohe sa vytlač na špičku. Spúšťaj pomaly.|Telo sa kýve dopredu.
bench-press|Bench press|hpush|f||s|hrudník, triceps, ramená|Lopatky stiahni k sebe a chodidlá zapri do zeme. Činku spusti na spodný hrudník a vytlač.|Lakte idú do strán v pravom uhle.
chest-press-machine|Tlak na hrudník na stroji|hpush|f|m||hrudník, triceps|Sedadlo nastav tak, aby rukoväte boli v strede hrudníka. Tlač dopredu a pomaly vracaj.|Ramená sa dvíhajú k ušiam.
db-bench-press|Bench press s jednoručkami|hpush|d|b|s|hrudník, triceps|Jednoručky spúšťaj vedľa hrudníka s lakťami mierne pri tele. Vytlač ich nad hrudník.|Jednoručky hore do seba narážajú a stráca sa napätie.
dumbbell-floor-press|Tlak s jednoručkami na zemi|hpush|d|||hrudník, triceps|Ľahni si na zem, lakte spúšťaj, kým sa jemne dotknú podlahy, a vytlač.|Lakte na zem dopadnú.
push-up|Kliky|hpush|b|||hrudník, triceps, stred tela|Telo drž v jednej línii od hlavy po päty. Hrudník spusti k zemi a vytlač sa.|Boky padajú alebo trčia hore.
knee-push-ups|Kliky na kolenách|hpush|b|||hrudník, triceps|Opri sa o kolená, telo drž rovné od hlavy po kolená. Klesaj pomaly.|Zadok ostáva hore.
incline-bench-press|Bench press na šikmej lavičke|ipush|f||s|horný hrudník, ramená|Lavičku nastav asi na 30 stupňov. Činku spusti na horný hrudník a vytlač.|Príliš strmá lavička urobí z cviku tlak na ramená.
smith-machine-incline-bench-press|Šikmý tlak na Smith stroji|ipush|f|m|s|horný hrudník|Lavičku nastav tak, aby tyč išla na horný hrudník. Lopatky drž stiahnuté.|Tyč ide príliš vysoko ku krku.
incline-db-press|Šikmý tlak s jednoručkami|ipush|d|b|s|horný hrudník, ramená|Lavička asi 30 stupňov. Jednoručky spúšťaj k hornému hrudníku a tlač mierne k sebe.|Kríže sa výrazne prehnú.
decline-push-up|Kliky s nohami vyššie|ipush|b||s|horný hrudník, ramená|Nohy polož na stoličku alebo lavičku. Telo drž rovné a hrudník spusti k zemi.|Boky klesnú pod úroveň tela.
incline-push-ups|Kliky o lavičku|ipush|b|||hrudník, triceps|Ruky opri o pevnú lavičku alebo stôl. Čím vyššia opora, tým ľahší cvik.|Hlava ide dopredu skôr ako hrudník.
cable-fly|Rozpažovanie na kladkách|fly|f|m||hrudník|Lakte drž mierne pokrčené a ruky veď oblúkom pred seba. Pomaly vracaj.|Z pohybu sa stane tlak.
pec-deck|Pec deck|fly|f|m||hrudník|Chrbát maj na opierke, lakte vo výške ramien. Spoj ruky pred hrudníkom a pomaly povoľ.|Ramená idú dopredu.
db-fly|Rozpažovanie s jednoručkami|fly|d|b|s|hrudník|V ľahu spúšťaj ruky do strán s mierne pokrčenými lakťami, kým cítiš ťah v hrudníku.|Príliš hlboký rozsah s veľkou váhou.
wide-grip-push-ups|Široké kliky|fly|b||s|hrudník|Ruky daj širšie ako ramená. Klesaj pomaly a telo drž rovné.|Lakte sú vyššie ako ramená.
machine-shoulder-press|Tlak na ramená na stroji|vpush|f|m|s|ramená, triceps|Rukoväte maj vo výške uší. Tlač hore, chrbát drž na opierke.|Kríže sa odlepia od opierky.
ohp|Tlak s činkou nad hlavu|vpush|f||sl|ramená, triceps|Spevni brucho a zadok. Činku tlač rovno hore tesne okolo tváre.|Zakláňaš sa a tlačíš z krížov.
seated-db-press|Tlak s jednoručkami v sede|vpush|d|b|s|ramená, triceps|Jednoručky začni vo výške uší a tlač nad hlavu. Chrbát opri.|Jednoručky idú príliš dozadu.
pike-push-ups|Pike kliky|vpush|b||s|ramená, triceps|Zadok zdvihni vysoko, telo tvorí obrátené V. Temeno hlavy spúšťaj pred ruky.|Zadok klesne a cvik sa zmení na bežný klik.
cable-lateral-raise|Upažovanie na kladke|lat|f|mu||bočné ramená|Kladku daj dole. Ruku dvíhaj do strany po výšku ramena a pomaly spúšťaj.|Rameno sa dvíha k uchu.
lateral-raise|Upažovanie s jednoručkami|lat|d|||bočné ramená|Lakte mierne pokrč a dvíhaj ruky do strán po výšku ramien.|Švih trupom a priveľká váha.
face-pull|Face pull|rear|f|m||zadné ramená, horný chrbát|Kladka vo výške tváre. Lano ťahaj k očiam a lakte drž vysoko.|Ťahá sa krížmi s priveľkou váhou.
machine-reverse-fly|Reverzný pec deck|rear|f|m||zadné ramená|Hrudník opri a ruky veď do strán. Na konci krátko zastav.|Lopatky sa dvíhajú k ušiam.
rear-delt-fly|Upažovanie v predklone|rear|d|||zadné ramená|Predkloň sa s rovným chrbtom a ruky dvíhaj do strán.|Trup sa pri každom opakovaní dvíha.
superman|Superman|rear|b|||vzpriamovače, horný chrbát|Ľahni si na brucho a naraz zdvihni ruky, hrudník a nohy. Krátko zastav.|Prudké švihy a záklon hlavy.
lat-pulldown|Sťahovanie kladky|vpull|f|m||chrbát, biceps|Hrudník vytiahni hore a tyč ťahaj k hornej časti hrudníka. Lakte smerujú dole.|Trup sa hojdá dozadu.
pull-up|Zhyby|vpull|f|||chrbát, biceps|Začni z visu, stiahni lopatky a ťahaj hrudník k hrazde. Dole choď pomaly.|Polovičné opakovania a kopanie nohami.
db-pullover|Pullover s jednoručkou|vpull|d|b|s|chrbát, hrudník|V ľahu drž jednoručku nad hrudníkom a spúšťaj ju za hlavu s mierne pokrčenými lakťami.|Kríže sa výrazne prehnú.
seated-cable-row|Príťahy na spodnej kladke|hpull|f|m||chrbát, biceps|Sadni si vzpriamene a rukoväť ťahaj k pupku. Lopatky stiahni k sebe.|Trup sa hojdá dopredu a dozadu.
chest-supported-machine-row|Príťahy na stroji s oporou|hpull|f|m||chrbát, biceps|Hrudník maj na opierke. Lakte ťahaj dozadu a na konci stiahni lopatky.|Hrudník sa odlepí od opierky.
barbell-row|Príťahy činky v predklone|hpull|f||l|chrbát, biceps|Predkloň sa s rovným chrbtom a činku ťahaj k bruchu.|Trup sa pri ťahu dvíha.
single-arm-db-row|Príťah jednoručky|hpull|d|u||chrbát, biceps|Opri sa rukou o lavičku. Lakeť ťahaj k bedru, nie k ramenu.|Trup sa vytáča do strany.
chest-supported-db-row|Príťahy jednoručiek na lavičke|hpull|d|b||chrbát, biceps|Ľahni si bruchom na šikmú lavičku a lakte ťahaj dozadu.|Ramená sa dvíhajú k ušiam.
inverted-row|Obrátené príťahy|hpull|f|||chrbát, biceps|Ves sa pod nízku tyč, telo drž rovné a hrudník ťahaj k tyči.|Boky padajú dole.
barbell-curl|Bicepsový zdvih s činkou|bi|f|||biceps|Lakte drž pri tele a činku dvíhaj bez švihu. Dole vystri ruky.|Zakláňa sa trup.
cable-curl|Bicepsový zdvih na kladke|bi|f|m||biceps|Lakte drž na mieste. Hore krátko zastav a pomaly spúšťaj.|Lakte idú dopredu.
bicep-curl|Bicepsový zdvih s jednoručkami|bi|d|||biceps|Dlane otoč hore a jednoručky dvíhaj s lakťami pri tele.|Pomáha sa ramenami.
hammer-curl|Kladivový zdvih|bi|d|||biceps, predlaktie|Dlane smerujú k sebe celý čas. Dvíhaj bez švihu.|Lakte sa odlepia od tela.
tricep-pushdown|Tricepsové sťahovanie kladky|tri|f|m||triceps|Lakte drž pri tele a tlač dole do vystretia. Vracaj pomaly.|Lakte sa hýbu dopredu a dozadu.
cable-overhead-tricep-extension|Triceps nad hlavou na kladke|tri|f|m|s|triceps|Otoč sa chrbtom ku kladke, lakte drž vpredu a vystieraj ruky.|Kríže sa prehnú.
seated-dumbbell-tricep-extension|Triceps s jednoručkou nad hlavou|tri|d||s|triceps|Jednoručku drž oboma rukami nad hlavou. Spusti ju za hlavu a vystri ruky.|Lakte sa rozchádzajú do strán.
close-grip-push-ups|Úzke kliky|tri|b|||triceps, hrudník|Ruky daj pod ramená, lakte veď tesne pri tele.|Lakte idú do strán.
bench-dips|Kliky na lavičke vzad|tri|b||s|triceps|Ruky opri o lavičku za sebou a klesaj len po pohodlnú výšku.|Príliš hlboké klesanie s ramenami vpredu.
plank|Plank|core|b|t||stred tela|Lakte pod ramenami, telo v jednej línii. Stiahni brucho aj zadok a dýchaj.|Boky padajú k zemi.
side-plank|Bočný plank|core|b|tu||bočné brucho|Lakeť pod ramenom, boky hore, telo v jednej línii.|Boky klesajú alebo sa vytáčajú.
dead-bug|Dead bug|core|b|u||stred tela|V ľahu tlač kríže do zeme. Pomaly spúšťaj opačnú ruku a nohu.|Kríže sa odlepia od zeme.
cable-crunch|Skracovačky na kladke|core|f|m||brucho|Kľakni si pred kladku a zaguľ trup smerom ku kolenám.|Pohyb vychádza z bokov, nie z brucha.
hanging-knee-raise|Prednožovanie kolien vo vise|core|f|||brucho|Vis na hrazde, kolená zdvihni k hrudníku a panvu mierne podtoč.|Telo sa hojdá.
reverse-crunches|Obrátené skracovačky|core|b|||brucho|V ľahu priťahuj kolená k hrudníku a zdvihni panvu zo zeme.|Švih nohami.
bicycle-crunch|Bicykel v ľahu|core|b|u||brucho, bočné brucho|Pomaly priťahuj lakeť k opačnému kolenu a druhú nohu vystri.|Rýchle trhanie hlavou.
russian-twist|Ruské otáčanie|core|d|u|l|bočné brucho|Sadni si, trup mierne zakloň a otáčaj hrudník zo strany na stranu.|Hýbu sa len ruky.
bird-dog|Bird dog|core|b|u||stred tela, chrbát|Na štyroch vystri opačnú ruku a nohu. Panvu drž rovno.|Prehýba sa v krížoch.
hollow-body-hold|Hollow hold|core|b|t||brucho|V ľahu tlač kríže do zeme a zdvihni ramená aj nohy. Drž.|Kríže sa odlepia, vtedy nohy zdvihni vyššie.
tuck-crunch|Skracovačky s kolenami k hrudníku|core|b|w|l|brucho|Ľahni si, ruky za hlavu a nohy drž tesne nad zemou. Naraz zdvihni lopatky a pritiahni kolená k hrudníku, potom pomaly späť.|Ruky ťahajú hlavu dopredu.
seated-pull-in|Priťahovanie kolien v sede|core|b|w|l|brucho|Sadni si, ruky opri za sebou a nohy zdvihni nad zem. Kolená pritiahni k hrudníku a nohy znova takmer vystri.|Chrbát sa zaguľatí a telo sa hojdá.
seated-toe-touch|Dotyky opačnej nohy v sede|core|b|w|l|bočné brucho, brucho|Sadni si s nohami vpred a rukami pri hlave. Zdvihni jednu nohu a opačnou rukou sa dotkni špičky, potom strany vymeň.|Hýbe sa len ruka a trup sa neotočí.`;
export const EXDB = RAW.trim().split('\n').map(l => { const [id, name, p, at, f, risk, muscles, how, bad] = l.split('|'); return { id, name, p, at, ...(f.includes('m') ? { m: 1 } : {}), ...(f.includes('t') ? { t: 1 } : {}), ...(f.includes('u') ? { u: 1 } : {}), ...(f.includes('b') ? { b: 1 } : {}), ...(f.includes('w') ? { w: 1 } : {}), risk, muscles, how, bad }; });
export const GROUPS = { squat: 'Drepy a tlak nohami', hinge: 'Ťahy zo zeme', lunge: 'Výpady', quad: 'Predné stehná', ham: 'Zadné stehná', glute: 'Zadok', calf: 'Lýtka', hpush: 'Tlaky na hrudník', ipush: 'Šikmé tlaky', fly: 'Rozpažovanie', vpush: 'Tlaky nad hlavu', lat: 'Bočné ramená', rear: 'Zadné ramená a horný chrbát', vpull: 'Zhyby a sťahovanie', hpull: 'Príťahy', bi: 'Biceps', tri: 'Triceps', core: 'Stred tela' };
const norm = s => String(s).trim().toLowerCase(), BY = new Map(EXDB.flatMap(e => [[norm(e.name), e]]));
export const findEx = name => BY.get(norm(name));
// Pri vlastných cvikoch sa druh odhadne z názvu, človek ho vie prepnúť.
export const looksMachine = name => findEx(name) ? !!findEx(name).m : /kladk|stroj|leg ?press|predkop|zakop|pec ?dec|peck|pulldown|sťahovan|stahovan|cable|machine|smith|hack/i.test(name);

// Partia pre zoraďovanie v tréningu. Vlastný cvik sa zaradí podľa slov v názve, neznámy ostane bez partie.
export const PARTS = { chest: 'Prsia', back: 'Chrbát', shoulders: 'Ramená', bi: 'Biceps', tri: 'Triceps', legs: 'Nohy a zadok', core: 'Brucho a stred tela' };
const PART = { hpush: 'chest', ipush: 'chest', fly: 'chest', vpull: 'back', hpull: 'back', vpush: 'shoulders', lat: 'shoulders', rear: 'shoulders', bi: 'bi', tri: 'tri', core: 'core' };
const WORDS = [['tri', /tricep|skull|francuz|pushdown|uzke klik|dip/], ['legs', /drep|squat|leg ?(press|ext|curl)|vypad|lunge|noh|stehn|lytk|calf|zadok|glute|hip|predkop|zakop|mrtvy|deadlift|sed pri stene|hack/], ['bi', /bicep|curl|kladivov/], ['shoulders', /ramen|nad hlav|upaz|shoulder|military|ohp|arnold|lateral|face ?pull|delt/], ['back', /chrb|pritah|zhyb|stahov|row|pull|lat |veslov|shrug/], ['chest', /bench|hrud|prsi|klik|push ?up|pec|rozpaz|chest|fly/], ['core', /bruch|plank|crunch|skracov|core|sed.?lah|predno|twist|hollow|ab /]];
export function partOf(name) {
  const e = findEx(name); if (e) return PART[e.p] || 'legs';
  const n = norm(name).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return WORDS.find(w => w[1].test(n))?.[0] || '';
}
// Rovnaké partie k sebe; poradie partií určuje to, ktorá je v tréningu prvá.
export function groupParts(list) { const k = x => partOf(x.ex) || `?${x.ex}`, seen = [...new Set(list.map(k))]; return seen.flatMap(p => list.filter(x => k(x) === p)); }

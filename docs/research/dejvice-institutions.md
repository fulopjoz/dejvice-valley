# Dejvice campus — institutions inventory (school-choice system)

Research date: 2026-12-05. Scope: which schools/institutes are physically in the Dejvice
campus, their size, freshman start, shared facilities, and VŠCHT faculty identities.
Building/coordinate ground truth already in `docs/research/dejvice-landmarks.md` (T1) —
this file adds the institutional layer. Provenance: URL per fact.

## 0. The campus roster (authoritative)

**Kampus Dejvice** is a joint project of six partners: **ČVUT v Praze, VŠCHT v Praze,
KTF UK (Katolická teologická fakulta Univerzity Karlovy), MČ Praha 6, NTK (Národní
technická knihovna), ÚOCHB AV ČR**.
Source: https://www.kampusdejvice.cz/ (homepage, "společný projekt šesti vysokých škol
a institucí").

VŠCHT's own campus page names the same four academic institutions: "shared by four major
institutions: UCT Prague, CTU, Catholic Theological Faculty of Charles University (CTF),
Czech National Library of Technology (NTK)".
Source: https://study.vscht.cz/studying-at-uct/campus

CIIRC's page adds itself to the list: "v ... kampusu Dejvice, ve kterém kromě ČVUT sídlí
i VŠCHT, ÚOCHB, Národní technická knihovna a další instituce".
Source: https://www.ciirc.cvut.cz/cs/about/introducing-ciirc/

---

## 1. ČVUT — 5 of its 8 faculties sit in Dejvice

ČVUT total: **19,422 students** (data 31.12.2025), 8 faculties + 6 university institutes.
Of CTU's 8 faculties, **FNSPE (Troja/Břehová), FTS (city centre), FBME (Kladno)** are
elsewhere; FEL, FS, FSv, FA, FIT are all in Dejvice.
Source: https://results.cvut.cz/cvut-v-cislech/studenti-pocet (CTU in Numbers 2025 PDF,
pp. 2, 5, 14–15; per-faculty table partially garbled in extraction — counts below use
per-faculty sources).

| Faculty | Address / building | Students (approx) | Freshman first week (one line) |
|---|---|---|---|
| **FEL** (elektrotechnická) | Technická 2, budova T2 (9 floors) | 2,809 | Zápis + KOS + fakultní mail, seznamovák FEL ve středisku **Temešvár u Orlické přehrady** (sport, konzultace z matematiky, beseda "průvodce prvákem"); slavnostní **imatrikulace začátkem října v Betlémské kapli**; prvácký průvodce "HELP!" vydává Klub +/−FEL |
| **FS** (strojní) | Technická 4 | 1,867 | Strojařský **seznamovací kurz** (FS/ESC, naposledy Herbertov; zápis přes ÚTVS ČVUT) + celoškolení **zaČVUTění**; ESC dál pořádá "Strojárna Starterpack" |
| **FSv** (stavební) | Thákurova 7/2077, budovy TH:A (15p věž, patra 9–14 sdílí FIT) + TH:B + TH:C | 3,309 | Seznamovák **MALTA** ("Malé Aklimatizační Letní Tmelení Akademiků", 5 dní, Soběšín na Sázavě, IAESTE, ~3 700 Kč) nebo univerzitní **zaČVUTění**; pro magistry TMEL |
| **FA** (architektury) | Thákurova 9, Nová budova ČVUT (T9, 2011, arch. Alena Šrámková) — sdílená s FIT | 1,563 Bc+Mgr + 164 PhD = 1,727 | FA seznamovák ve **Kruhu u Jilemnice** (vlastní Tuláčkův statek; 4 dny, 1 600 Kč; architektonický workshop + sporty + výlet za architekturou; s sebou kreslicí potřeby) — pořádá fakulta s ÚTVS ČVUT |
| **FIT** (informačních technologií) | Thákurova 9 (T9, polovina budovy) + patra 9–14 TH:A | přes 2 900 (server fakulty; ČVUT v číslech uvádí 2 548 = 1 637 ČR + 911 zahraniční) | Studenty vedený **Seznamovák FIT** (4 dny, rekreační středisko Máj Plasy, 2 turnusy koncem srpna, 2 600 Kč, hry + přednášky o studiu/kolech) + akce **Hello FIT!** a **Prvák** |

Provenance:
- FEL: count https://www.vysokeskoly.com/vysoke-skoly-1/fakulta-elektrotechnicka (MŠMT-based
  directory); freshman https://fel.cvut.cz/cs/uchazeci/zivot-na-fel/pruvodce-prvakem
  (imatrikulace "zpravidla na začátku října v Betlémské kapli"; Temešvár; KOS; průkazy);
  klub guide https://web-bd6440.pages.fel.cvut.cz/projekty/help/
- FS: count https://www.vysokeskoly.com/vysoke-skoly-1/fakulta-strojni-1; seznamovák
  https://esc.fs.cvut.cz/strojarsky-seznamovak/ (Herbertov) and
  https://www.fs.cvut.cz/aktuality/2983-212/seznamovaci-kurz-strojaru/; ÚTVS listing
  https://www.utvs.cvut.cz/kurzy/seznamovaci/fs
- FSv: count https://www.vysokeskoly.com/vysoke-skoly-1/fakulta-stavebni-3; MALTA +
  zaČVUTění https://www.fsv.cvut.cz/seznamovaci-kurzy-fakulty-stavebni-cvut/ (zaČVUTění
  = "Oficiální kurz ČVUT pro studenty všech fakult ČVUT", Staré Splavy u Máchova jezera)
- FA: count + T9 budova + Alena Šrámková + "v užívání od 1. 2. 2011"
  https://www.cvut.cz/fakulta-architektury/ (Fakultní komunita: 1 563 + 164 studentů);
  seznamovák Kruh u Jilemnice https://www.fa.cvut.cz/cs/uchazeci/prijimaci-rizeni/seznamovaky
- FIT: count "Učíme přes 2 900 studentů" https://fit.cvut.cz/cs/fakulta/o-fakulte;
  fakulty numbers split per ČVUT v číslech
  https://results.cvut.cz/cvut-v-cislech/studenti-pocet; Seznamovák FIT
  https://seznamovak.fit.cvut.cz/ (termíny, Plasy, cena); Hello FIT!/Prvák
  https://fit.cvut.cz/cs/zivot-na-fit/aktualne/pravidelne-akce/4964-hello-fit
- Building sharing (T9 FIT+FA, TH:A floors 9–14 FIT) and addresses:
  `docs/research/dejvice-landmarks.md` (T1, verified) — FIT building page
  https://fit.cvut.cz/cs/fakulta/o-fakulte/budovy-fakulty

### ČVUT university institutes in Dejvice (not faculties, but on the map)

- **CIIRC ČVUT** (Český institut informatiky, robotiky a kybernetiky) — Jugoslávských
  partyzánů 1580/3, budova A (2017) + B (přebudovaná bývalá Technická menza), most
  mezi nimi. Založen 2013; **~300 zaměstnanců**, školí téměř **100 doktorandů** (od 2024
  školící pracoviště FEL pro obory Informatika, Kybernetika a robotika, Bioinženýrství);
  Testbed Průmysl 4.0, Národní centrum Průmysl 4.0 (Siemens, Škoda Auto).
  Sources: https://www.ciirc.cvut.cz/en/people/ ("Currently CIIRC has nearly 300
  employees", "trains almost 100 students in doctoral programs");
  https://www.ciirc.cvut.cz/cs/about/introducing-ciirc/ (PhD schooling, pillars);
  buildings https://www.ciirc.cvut.cz/cs/about/ciirc-ctu-building/
- **Kloknerův ústav ČVUT** — **Šolínova 7, 160 00 Praha 6 – Dejvice** (vedle metra
  Dejvická). ČVUT výzkumný ústav (zkoušky a spolehlivost stavebních konstrukcí a
  materiálů; oddělení: experimentální a měřící metody, spolehlivost konstrukcí, mechanika,
  stavební materiály; ředitel prof. Jiří Kolísko). Žádní bakalářští studenti.
  Sources: https://klok.cvut.cz/kontakt/ (adresa, oddělení);
  https://www.cvut.cz/klokneruv-ustav
  NOTE: corrects the T1 landmarks note that placed Kloknerův ústav "at Zikova 2" inside
  the VŠCHT campus — Klokner's own contact page gives Šolínova 7 as the address.
- **MÚVS ČVUT** (Masarykův ústav vyšších studií) — Kolejní 2637/2a (v bloku Masarykovy
  koleje, ~5 min od Vítězného náměstí). Univerzitní ústav pro celoživotní vzdělávání
  (MBA, jazykové zkoušky pro trvalý pobyt A2). Student count: no evidence located.
  Source: https://www.muvs.cvut.cz/cs/ustav/kontakty
- **ÚTVS ČVUT** — sportoviště **Pod Juliskou 4** a **Kotlářka** (Na Kotlářce 7) —
  detail v sekci 4. Source: `docs/research/dejvice-landmarks.md` (T1).
- **Rektorát ČVUT** — Jugoslávských partyzánů 1580/3. Source: T1 landmarks +
  https://www.cvut.cz/fakulty-a-pracoviste

---

## 2. VŠCHT Praha (Technická 5)

Jedna budova-areál: A (Technická 5, hlavní vstup naproti NTK), B (Technická 3, vstup
i ze Zikova; bufet Kafion, klub Carbon, Respirium I/II), C (Studentská 6) —
z `docs/research/dejvice-landmarks.md` (T1) + https://study.vscht.cz/studying-at-uct/campus
(Kafion "in the building A", Carbon "in building B").

- **Celkem 4 310 studentů** (poslední výroční zpráva): FCHT 1 154, FTOP 421, FPBT 1 155,
  FCHI 1 015, celoškolské ústavy 565; 1 742 doktorandů celkem; 1 137 zahraničních.
  Source: https://www.vscht.cz/skola/skola-v-cislech (tabulka Studenti).
- "Rodinná atmosféra" díky malé škole; studenti mimo Prahu bydlí na vlastních kolejích
  **v Praze-Kunraticích** (koleje Sázava a Volha, ~1 500 lůžek; VŠCHT "v číslech"
  uvádí kapacitu 1 651 lůžek) — tedy NE v dejvickém kampusu.
  Sources: https://studuj.vscht.cz/o-univerzite/ ("koleje na Jižním městě");
  https://www.vscht-suz.cz/ubytovani/o-studentskych-kolejich/ (Sázava+Volha, Kunratice);
  https://www.vscht.cz/skola/skola-v-cislech (kapacita lůžek).

### VŠCHT fakulty (správné názvy — pro major-choice systém)

Pozn.: zkratka "FAV" neexistuje. Čtyři fakulty jsou:

| Fakulta | Studenti | Identita |
|---|---|---|
| **FCHT** (chemické technologie) | 1 154 | "klasická" chemie: anorganická/organická technologie, materiály, léčiva — největší "chemická" fakulta (ústavy anorganické chemie, organické chemie, polymerů apod.) |
| **FPBT** (potravinářské a biochemické technologie) | 1 155 | potravinářství, výživa, bezpečnost a kvalita potravin, biotechnologie/biochemie — "food tech" fakulta (zde sídlí i mlékařské/potravinářské ústavy) |
| **FTOP** (technologie ochrany prostředí) | 421 | environmentální technologie: voda, odpady, čisté technologie, environmentální vědy — nejmenší fakulta |
| **FCHI** (chemicko-inženýrská) | 1 015 | chemické inženýrství: procesní inženýrství, řízení a informatika, fyzikální chemie, matematika — "inženýrská" škola s největším podílem výpočetní techniky |

Celofakultně navíc: Ústav ekonomiky a managementu (ÚEM), Ústav učitelství chemie,
School of Business; celoškolní studenti 565.
Sources: counts https://www.vscht.cz/skola/skola-v-cislech; fakultní struktura
https://studuj.vscht.cz/o-univerzite/ (seznam fakult + zaměření školy: "vývoj léčiv,
technická chemie, chemické a biochemické technologie, materiálové a chemické
inženýrství, potravinářství a výživu, životní prostředí"); ústavy FCHT
https://fcht.vscht.cz/ustavy-a-pracoviste/ustavy; FPBT pracoviště
https://fpbt.vscht.cz/pracoviste; FTOP https://ftop.vscht.cz/pracoviste.

### VŠCHT prvák: první týden

Zápis (1.–2. září), na místě vyfocení průkazu v Card Centre (S06, suterén budovy B);
slavnostní **imatrikulace v září** (formální oblečení); ESN Orientation Week; registrace
do NTK; zápis tělocviku do SIS; tutori starších studentů; appka Emil proti ztracení
v budově; oficiální FB skupiny prváků. Klubové akce během roku: chemický karneval
**KaCheKRAN** (od 1959), Hanami (sakura před školou), Kampus fest Dejvice.
Source: UCT Freshman Guide (PDF)
https://pkc.vscht.cz/file/uzel/61093/0001~~cytKLc7ITcxTcC_NTElV0DAyMDLRBAA.pdf
(pp. 18–19 "Enrollment in the first year ... matriculation awaits you in September",
checklist incl. NTK registration, ESN Orientation Week, PE enrollment, Emil app);
https://study.vscht.cz/studying-at-uct/campus (Kafion, Carbon, KaCheKRAN since 1959,
Hanami, Kampus fest).

---

## 3. Ostatní instituce v kampusu

### KTF UK (Katolická teologická fakulta Univerzity Karlovy)
- **Thákurova 3, Praha 6** (GPS pin 50.10227, 14.38720 — jižně od FSv/FA řady, u
  Thákurovy/Studentské). **649 studentů**; programy: katolická teologie, aplikovaná
  etika, církevní dějiny, dějiny křesťanského umění, filosofie a etika.
  Sources: adresa https://www.ktf.cuni.cz/KTF-1136.html; počet studentů a programy
  https://studujnavs.gov.cz/jak-na-studium/prehled-vysokych-skol/univerzita-karlova/katolicka-teologicka-fakulta
  (pin z mapových odkazů programů).
- Prvák: fakulta pořádá **seznamovací kurz 1. ročníku**.
  Source: https://www.ktf.cuni.cz/KTF-2516.html (fotoalbum "Seznamovací kurz 1. ročníku").
- Pro hru: malá, ne-technická komunita uprostřed technického kampusu — přirozený
  "outsider" obor.

### ÚOCHB AV ČR (Ústav organické chemie a biochemie)
- **Flemingovo náměstí 542/2, 160 00 Praha 6** (GPS 50.105659, 14.391399; tram Lotyšská/
  Thákurova, metro Dejvická; hned vedle NTK). Výzkumná instituce AV ČR — žádní
  bakalářští prváci.
- **1 050 zaměstnanců, 53 vědeckých skupin, 210 doktorandů, 45 národností**; příjem z
  licencí 10,7 mld. Kč za 2023–2025 (tenofovir a další antivirotika od Antonína Holého,
  produkované firmou Gilead — Viread, Truvada, Biktarvy apod.); dceřiná IOCB TECH.
  Sources: fakta https://www.uochb.cz/cs/o-nas ("1050 zaměstnanců", "210 doktorandů",
  "53 vědeckých skupin"); adresa + doprava https://www.uochb.cz/cs/kontakt; historie
  léčiv https://cs.wikipedia.org/wiki/Ústav_organické_chemie_a_biochemie_Akademie_v%C4%9Bd_%C4%8Cesk%C3%A9_republiky
  (tenofovir/Gilead, licence ~130 mil. USD v 2021).

### NTK (Národní technická knihovna)
- Technická 2710/6; největší a nejstarší technická knihovna v ČR (~1 mil. svazků),
  přímo před budovou A VŠCHT. Zřizovaná jako veřejná instituce; **společná knihovna
  celého kampusu** — registrace zdarma pro studenty ČVUT i VŠCHT (stačí studentský
  průkaz), v přízemí Polytechnická dílna, Café prostoru_, pobočka Městské knihovny,
  inkubátor Vector Space.
  Sources: https://study.vscht.cz/studying-at-uct/campus ("located right in front of
  building A", registrace zdarma, 30 Kč/h team room); budova/T1 `docs/research/
  dejvice-landmarks.md`; Vector Space (CTU x UCT x IOCB Tech x NTK) — T1 landmarks
  https://vectorspace.cz/

---

## 4. Sdílené zařízení kampusu (gameplay "shared campus" angle)

1. **Menza Studentský dům ("červená", Bílá 6)** a **Technická menza ("modrá",
   Jugoslávských partyzánů 3, v budově B CIIRC)** — provozuje SUZ ČVUT, ale jedí v nich
   **studenti ČVUT i VŠCHT** (VŠCHT stránka canteens: "located in the Dejvice campus",
   platí se studentskou kartou). Třetí menza VŠCHT: Volha na kunratických kolejích.
   Sources: https://study.vscht.cz/studying-at-uct/canteens; T1 landmarks
   (agata/suz piny).
2. **NTK jako společná knihovna** ČVUT + VŠCHT (+ veřejnost; Městská knihovna pobočka).
   Sources: sekce 3 výše.
3. **Sportoviště ÚTVS ČVUT**: Pod Juliskou 4 (haly, lezecká stěna, lukostřelba;
   "10 min pěšky od školy směr Podbaba" z pohledu VŠCHT) a Kotlářka (Na Kotlářce 7 —
   "Horní Kotlářka", 3 kurty; Stadion mládeže Kotlářka "10 minut pěšky od VŠCHT") —
   **výuka tělocviku VŠCHT probíhá na zařízeních ČVUT** (Sportcentrum ČVUT Pod Juliskou
   a Horní Kotlářka jsou přímo v seznamu sportovišť VŠCHT ÚTVS; dále bazén Juliska
   u TJ Dukla Praha, Loděnice ČVUT na Malé Chuchli, Strahov).
   Sources: https://utvs.vscht.cz/sportoviste (seznam sportovišť VŠCHT ÚTVS, vč.
   "Sportcentrum ČVUT, Pod Juliskou 4 — 10 min pěšky od školy", "Horní Kotlářka" a
   "Stadion mládeže Kotlářka — 10 minut pěšky od VŠCHT"); T1 landmarks (ÚTVS ČVUT).
4. **Koleje** — asymetrie: ČVUT má SUZ-koleje přímo v Dejvicích (Dejvická Zikova 19,
   Sinkuleho, Bubenečská, Masarykova — s kluby Sincoolka, Bistro MÚVS); VŠCHT ubytovává
   v Kunraticích (Sázava, Volha). VŠCHT studenti tedy do "Dejvice Valley" dojíždějí.
   Sources: T1 landmarks (koleje, Sincoolka); https://www.vscht-suz.cz/ubytovani/
   o-studentskych-kolejich/; https://study.vscht.cz/studying-at-uct/canteens (Volha).
5. **Kampus Dejvice z.ú.** — společná platforma šesti partnerů (ČVUT, VŠCHT, KTF UK,
   MČ Praha 6, NTK, ÚOCHB) pořádající kampusové akce: Kampus fest Dejvice, Hanami,
   KaCheKRAN, Cross Campus, Lesamáj. Sources: https://www.kampusdejvice.cz/;
   https://study.vscht.cz/studying-at-uct/campus.
6. **ZaČVUTění** — oficiální seznamovák napříč všemi fakultami ČVUT (Staré Splavy,
   2 turnusy) — jediná velká "směšovací" akce prváků všech ČVUT oborů.
   Source: https://www.fsv.cvut.cz/seznamovaci-kurzy-fakulty-stavebni-cvut/ +
   https://zacvuteni.cz/seznamovak-cvut
7. **Polytechnická dílna NTK + svařovací dílna v halových laboratořích FS ČVUT**
   (společný provoz ÚST FS + NTK) — detail v T1 landmarks.
   Source: https://www.techlib.cz/cs/84997-polytechnicka-dilna (via T1).
8. **Vector Space** (přízemí NTK) — inkubátor ČVUT × VŠCHT × IOCB Tech × NTK; propojuje
   studenty-startupy napříč třemi akademickými subjekty. Source: T1 landmarks +
   https://vectorspace.cz/

---

## 5. Poznámky pro návrh school-choice systému

- Seznam "vybratelných škol" v Dejvicích: **FEL, FS, FSv, FA, FIT (ČVUT), FCHT, FPBT,
  FTOP, FCHI (VŠCHT), KTF UK** — 10 fakult napříč 3 univerzitami; CIIRC, ÚOCHB,
  Kloknerův ústav a MÚVS jsou lepší jako lokace/NPC pracoviště než jako hráčské školy
  (PhD/výzkum, žádní prváci).
- Velikosti pro UI: FSv ~3,3k > FEL ~2,8k > FIT ~2,5–2,9k > FPBT/FCHT ~1,15k >
  FCHI ~1,0k > FA ~0,9k (Bc+Mgr bez doktorandů) > FS ~1,9k ... (pořadí jen orientační,
  zdroje počtů se v metodice liší — viz tabulky výše).
- Každá fakulta má odlišný "seznamovák" s vlastním názvem a lokalitou (Temešvár,
  Herbertov, Soběšín, Plasy, Kruh u Jilemnice, Staré Splavy, + VŠCHT ESN week) —
  přirozený flavor pro intro sekvenci postavy.
- VŠCHT prváci: 4 310 studentů celkem, "rodinná atmosféra", KaCheKRAN od 1959 —
  chemické tradice vs. strojní/elektro/informatika ČVUT.
- Sdílené prvky kampusu pro herní mechaniky: společné menzy (red/blue), NTK,
  sportoviště (PE kurzy VŠCHT na zařízeních ČVUT), zaČVUTění, Kampus fest, Vector Space.

## Open questions (not settled)

- KTF UK: přesný počet studentů k 2025 z výroční zprávy (649 ze studujnavs je
  dostatečné pro hru; VZ 2025: https://www.ktf.cuni.cz/KTF-3190-version1-8_vyrocni_zprava_o_cinnosti_2025_korr.pdf).
- FS/FEL/FSv: smíchané metodiky počtů (vysokeskoly.com vs ČVUT v číslech) — pro hru
  dostačující, pro přesnost by šlo do výročních zpráv (FEL VZ 2025, FSv VZ 2025 existují).
- MÚVS ČVUT počet studentů: no evidence located.

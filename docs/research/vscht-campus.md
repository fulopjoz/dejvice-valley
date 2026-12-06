# VŠCHT Dejvice campus — ground-truth research

Compiled 2026-12-05 by research peer R1Vscht for the Dejvická Valley campus game.
Scope: VŠCHT Praha Dejvice campus — buildings, positions, freshman onboarding, culture, room-numbering system.

**Position ground truth = OpenStreetMap** (element IDs cited per fact; all coordinates are WGS-84 from Overpass API, retrieved 2026-12-05).
**Room data ground truth = live EMIL API** (`https://emil.vscht.cz/api/maps/search?query=&limit=4000`, retrieved 2026-12-05; 3 160 rooms) cross-checked with the official *Průvodce prváka* PDF and `mapy.vscht.cz` Navigator pasport API.

Every unverifiable claim is marked **no evidence located**.

---

## 1. What VŠCHT is (context for the game)

- Vysoká škola chemicko-technologická v Praze (VŠCHT Praha / UCT Prague). Direct descendant of the chemistry department of the Prague polytechnic (founded 10.11.1806); became Vysoká škola chemicko-technologického inženýrství within ČVUT in 1920; **separated from ČVUT by government decree effective 1.9.1952** (Vysoká škola chemická v Praze; renamed VŠCHT 1953). Source: https://www.vscht.cz/skola/historie (accessed 2026-12-05).
- **4 faculties** (official structure, https://www.vscht.cz/skola/struktura): FCHT (Fakulta chemické technologie), FTOP (Fakulta technologie ochrany prostředí), FPBT (Fakulta potravinářské a biochemické technologie), FCHI (Fakulta chemicko-inženýrskă). *Note: user's premise "FŠT/FAV" is wrong — those do not exist at VŠCHT.*
- **4 310 students** (2 374 Bc, 1 170 Mgr, 742 PhD; 1 137 foreign), 29 fakultní ústavy, 1 357 FTE employees, kolej capacity 1 651 beds. Source: https://www.vscht.cz/skola/skola-v-cislech (accessed 2026-12-05; latest published annual report data).
- Student information system is called **SIS** (student.vscht.cz). *Note: "InSIS" is Charles University's system, not VŠCHT's; ČVUT uses KOS.* Source: Průvodce prváka PDF (studium.vscht.cz), https://student.vscht.cz.
- Campus sites (from Navigator pasport API + official map page):
  - **Dejvice areál "01"** — budovy A, B, C (Technická 5, Technická 3, Studentská 6) — the game's setting.
  - **Kralupy n. Vlt. areál "02"** — Technopark Kralupy (123 rooms in EMIL).
  - **Holešovice areál "03"** — budova J, Jankovcova 23 (ÚEM, 229 rooms in EMIL).
  - Sources: https://mapy.vscht.cz/Home/NajitMistnost (POST /Home/NactiAreal, /Home/NactiBudovy; tool output 2026-12-05), https://www.vscht.cz/kontakt/mapa-kampusu.

---

## 2. Building inventory (Dejvice campus)

### 2.1 Budova A — Technická 5

| property | value | source |
|---|---|---|
| Address | Technická 5, 166 28 Praha 6 | https://www.vscht.cz/kontakt/mapa-kampusu |
| OSM | relation 19986 (multipolygon, 7 members) | Overpass API 2026-12-05 |
| Centre | **50.102713, 14.389109** | OSM rel/19986 |
| Footprint extent | ~169 × 161 m (with courtyards) | OSM rel/19986 bbox |
| Floors (EMIL) | −2 … 5 (tallest of the three; 1 039 rooms) | EMIL API |
| Main entrance | ≈ 50.103376, 14.389871 (north side, from Technická) | OSM entrance node |
| Vrátnice | phone 220 444 145 | EMIL contacts API, https://emil.vscht.cz/api/contacts |
| History | foundation stone laid 21.6.1925 with T.G. Masaryk; teaching since **1933**; "first building of the planned ČVUT Dejvice areál" | https://www.vscht.cz/skola/historie |

Character/game notes: 1930s functionalist slab with internal courtyards; **turnikety** (speed gates) at the main entrance from Technická (Průvodce prváka: "turnikety" mentioned with bufet A "below the turnikety"); the semicircular courtyard is nicknamed **„Apsida"** — freshman guide gives the yard shortcut „u Apsidy" (Průvodce prváka). Lecture halls **AI** (přízemí, EMIL id 26868) and **AII** (2. patro, id 27550, capacity 160) sit opposite the main entrance; AII is one floor up (Průvodce prváka + EMIL). The student film club **Uhelna** (KineDok partner cinema) is in building A's basement (https://kinedok.net/cs/venue/uhelna-vscht-praha, accessed 2026-12-05), next to **bufet A** (Průvodce prváka). VŠCHT's mineralogical collection (2nd most valuable in CZ after National Museum) is at VŠCHT per https://www.vscht.cz/skola/historie — **exact building: no evidence located**.

### 2.2 Budova B — Technická 3 (+ Zikova wings)

| property | value | source |
|---|---|---|
| Address | Technická 3, 166 28 Praha 6 | https://www.vscht.cz/kontakt/mapa-kampusu |
| OSM | relation 6095516 (multipolygon, 3 members) | Overpass API 2026-12-05 |
| Centre | **50.102063, 14.390881** | OSM rel/6095516 |
| Footprint extent | ~174 × 232 m (largest building; multi-wing) | OSM rel/6095516 bbox |
| Floors (EMIL) | −2 … 3 (+ rooftop penthouse "nástavba X"); 1 667 rooms | EMIL API |
| Main entrance | ≈ 50.103168, 14.391480 (north side, from Technická) | OSM entrance node |
| Side entrance | from Studentská, near lecture hall BIII (Průvodce prváka); entrance node ≈ 50.102352, 14.391484 area | OSM + guide |
| Vrátnice | phone 220 443 201 | EMIL contacts API |
| Rear wing addresses | **Zikova 4** (studijní oddělení wing) and **Zikova 2** (Kloknerův ústav); vrátnice Zikova 220 441 090, Klokner 220 441 092 | https://www.vscht.cz/kontakt/mapa-kampusu + EMIL contacts API |
| History | second building, completed **1937** | https://www.vscht.cz/skola/historie |

Character/game notes: nearest to metro; entrance flanked by **sakura trees** (Vektor summer stand stands "mezi sakurami", Průvodce prváka). **Respirium** (study hall) right of the ground-floor entrance. The tall **chimney („komín")** in B's courtyard is the campus landmark — yard shortcut „u komína" (Průvodce prváka). **Carbon Café** in the basement, downstairs from the vrátnice (Průvodce prváka 2025; note discrepancy — SÚZ page https://www.vscht-suz.cz/en/catering-facilities/club-carbon/ says building "A", opened Oct 2011; prefer the newer guide). **Kartové centrum** (ISIC/VŠCHT card issue) in basement room **BS06** (guide: "S06 = basement of B next to Carbon"; EMIL: S06@B floor −1, id 29086, kind office). Bike storage in B courtyard, key at vrátnice (Průvodce prváka). All four faculty **studijní oddělení (děkanáty)** on the 1st patro of the Zikova 4 wing: FCHT B2417/B2418/B2416, FTOP B2315/B2316, FPBT B2305/B2306/B2307, FCHI B2402/B2403, central ZO B2310 (EMIL contacts API + API maps). **Ústav jazyků** on 3rd floor of Zikova 4 wing (Průvodce prváka). Rooftop **nástavba X** (floor 3): Ústav učitelství chemie, ÚTVS, spolky (IAESTE, ESN…), reached from 3rd floor, partly outdoors (Průvodce prváka). **Kloknerův ústav („Zikovka", Zikova 2)** — VŠCHT-operated rear of B (despite the ČVUT-sounding name it belongs to VŠCHT's building B): entrances from Zikova, from the Zikova/Šolínova corner, from B's 3rd floor, and by the rear bridge (Průvodce prváka).

### 2.3 Budova C — Studentská 6

| property | value | source |
|---|---|---|
| Address | Studentská 6, 166 28 Praha 6 | https://www.vscht.cz/kontakt/mapa-kampusu |
| OSM | named way 26477014 („Studentská 2031/6", 21×17 m) — the rest of C's footprint is untagged OSM ways around **50.100936, 14.389367** | Overpass API 2026-12-05 |
| Centre | **50.100936, 14.389367** | OSM way/26477014 |
| Floors (EMIL) | −1 … 4; 102 rooms (smallest) | EMIL API |
| Floors (OSM) | building:levels=4 on way 26477014 | OSM |
| Entrance | unmarked **green gates** from Studentská, then stairs left (Průvodce prváka); entrance node ≈ 50.101662, 14.389417 area | OSM + guide |

Character/game notes: houses **Ústav matematiky, informatiky a kybernetiky (MUIK)** and the **školní lékařka** (Průvodce prváka). Lecture halls C11–C14 (EMIL: C11 floor 1, id 31060).

### 2.4 Jankovcova (Holešovice) and Kralupy (outside Dejvice, for completeness)

- Budova J, Jankovcova 23, Holešovice — Ústav energetiky (ÚEM); 229 EMIL rooms; areál "03". Sources: https://www.vscht.cz/kontakt/mapa-kampusu, Navigator API.
- Technopark Kralupy — areál "02", 123 EMIL rooms. Sources: same.

---

## 3. Positions & spatial relationships (all coordinates WGS-84, OSM)

### 3.1 VŠCHT and campus landmarks

| landmark | lat, lon | OSM element | note |
|---|---|---|---|
| VŠCHT budova A (centre) | 50.102713, 14.389109 | rel/19986 | extent ~169×161 m |
| VŠCHT budova B (centre) | 50.102063, 14.390881 | rel/6095516 | extent ~174×232 m |
| VŠCHT budova C (centre) | 50.100936, 14.389367 | way/26477014 | Studentská 2031/6 |
| NTK (Národní technická knihovna) | 50.103916, 14.390621 | way/28090508 | 87×86 m, building:levels=6 |
| NTK entrance | 50.103664, 14.390327 | node | OSM entrance=main |
| ČVUT fakulta stavební (A) | 50.104554, 14.389069 | — | Thákurova 7 block |
| ČVUT fakulta stavební (B) | 50.103864, 14.388006 | — | |
| ČVUT Fakulta architektury (C) | 50.104395, 14.388476 | — | |
| ČVUT T2 (Elektro) | 50.103005, 14.392378 | — | Technická 2 |
| ČVUT T9 (FIT, Dejvice) | 50.105031, 14.389759 | — | |
| CIIRC ČVUT | 50.103665, 14.394507 | way/405845545 | Jugoslávských partyzánů |
| ÚOCHB AV ČR | 50.105854, 14.391256 | — | Flemingovo nám. 2 |
| KTF UK (Katolická teol. fakulta) | 50.102397, 14.386822 | — | Thákurova 3 |
| Metro Dejvická (station node) | 50.100463, 14.393065 | node/5460545208 | line A terminus |
| Vítězné náměstí (Kulaťák) | ~50.10055, 14.39490 | — | roundabout hub |
| Hotel International | 50.109346, 14.393167 | way/25550853 | Koulova 15, Stalinist tower |
| Tram stop Lotyšská | 50.104185, 14.394994 | node | trams 8, 18 |
| Tram stop Thákurova | 50.100130, 14.386998 | node | trams 20, 26 |
| Masarykova kolej ČVUT | 50.101052, 14.386648 | — | Thákurova 1; ISC HUB bar below |
| Studentský dům (menza, see §5) | 50.105547, 14.388785 | way/25550769 | Bílá 2571/6 |
| Technická menza | 50.103927, 14.394534 | node | Jugoslávských partyzánů 3 |
| ÚTVS ČVUT Sportcenter | 50.110618, 14.391178 | way/25552026 | Pod Juliskou 4 |
| TJ Dukla Praha – Juliska stadium | 50.112150, 14.387873 | way/317986500 | Na Julisce |
| Kolej Volha (VŠCHT dorm) | 50.020801, 14.490427 | way/179555591 | K Verneráku 950/45, Praha 4 |
| Kolej Sázava (VŠCHT dorm) | 50.020374, 14.494779 | way/40774130 | Chemická 952, Praha 4 |
| Café Prostoru (NTK) | 50.103918, 14.390221 | node | ground floor of NTK |

*Note: VŠCHT dorms are NOT in Dejvice — Volha and Sázava are in Praha 4 Kunratice near metro Chodov (https://study.vscht.cz/studying-at-uct/accommodation). "Dejvická kolej"/"Bubenečská kolej"/"Kolej V. Sinkule" in the area are ČVUT dorms, not VŠCHT's.*

### 3.2 Street geometry of the campus triangle (OSM way geometry, 2026-12-05)

- **Technická** runs NW–SE from Vítězné náměstí / Kulaťák (SE end) to the Studentská junction at ≈50.1032, 14.3906 (NW end); it separates VŠCHT A/B (SW side) from NTK + ČVUT T2 (NE side).
- **Studentská** runs N–S along the campus's west edge (lon ≈ 14.389), from the Technická junction down to Vítězné náměstí; budova C and the B side-entrance face it.
- **Zikova** runs NE from (50.10125, 14.39206) to the Thákurova junction (50.1022, 14.3874), cutting the SW corner; budova B's rear wings (Zikova 4, Zikova 2) face it.
- The VŠCHT block is the triangle bounded by Technická (NE), Zikova (SW/W), Studentská (W).

### 3.3 Bearings and distances (computed from above coordinates, haversine + initial bearing)

| from → to | distance | bearing |
|---|---|---|
| Metro Dejvická → budova B centre | 237 m | NW (~328°) |
| Metro Dejvická → budova A centre | 378 m | NW (~312°) |
| Metro Dejvická → NTK | 422 m | NNW (~341°) |
| NTK → budova A | 172 m | SW (~222°) |
| Budova A → budova B | 146 m | ESE |
| Budova A → budova C | 199 m | S |
| Budova B → Studentský dům (menza) | ~440 m | N |
| Campus → Technická menza | ~250 m from B | E |
| Budova A → Juliska sport area | ~820 m | N |

Walking routes for the game (derived from the street geometry above):
1. **Metro → VŠCHT (classic)**: Dejvická exit → NW across Vítězné náměstí → Evropská/Studentská corner → Studentská north (past budova C's green gates) → Zikova or Technická → budova B main entrance (≈ 300 m walk) or continue to budova A main entrance (≈ 450 m).
2. **Metro → campus via the ČVUT side**: Dejvická → Technická → past ČVUT T2, NTK → budova A entrance across Technická. NTK entrance is on the route (172 m from A).
3. **Campus → menzas**: Studentský dům — exit campus north across Technická among ČVUT buildings (~450 m); Technická menza — east along Jugoslávských partyzánů to Lotyšská tram stop, menza opposite (~250 m from budova B).
4. **Campus → Juliska sport**: north on Technická → Pod Juliskou (ÚTVS Sportcenter, ~10 min walk per https://utvs.vscht.cz/109622/109631?ecrof=&jazyk=en); swimming at TJ Dukla Praha, Na Julisce.

---

## 4. Room-numbering system (programmer's spec)

This is the game's room-finder core. Decoded empirically from the full EMIL room registry (3 160 rooms; `GET https://emil.vscht.cz/api/maps/search?query=&limit=4000`), cross-checked with the official study pages (https://studium.vscht.cz/budovy-a-ucebny-vscht) and the Průvodce prváka PDF.

### 4.1 Data model (EMIL)

Each room record: `building` ("A"|"B"|"C"|"J"|"Technopark"), `floor` (integer, **0 = přízemí/ground**, −1 = 1. suterén, −2 = 2. suterén), `name` (door number, e.g. "B1-231"), `display_name` (building letter + name, e.g. "BB1-231"), `kind` (classroom / lecture_hall / laboratory / office / corridor / toilets / storage / kitchen…), `id` (EMIL place id, resolvable at `https://emil.vscht.cz/api/maps/{id}`).

Room counts: A 1 039 · B 1 667 · C 102 · J 229 · Technopark 123.

Floor labels in the older Navigator pasport (`mapy.vscht.cz`): `00`=Přízemí, `01`–`04`=patro, `99`=1. suterén.

### 4.2 Building A (and C) — plain numbers, floor digit = floor

- **`<floor><NN>` → floor**: 01–99 = přízemí; 101–199 = 1. patro; 201–299 = 2. patro; … Verified against EMIL: floor 1 = rooms 101–164; floor 2 = 201–263; etc. Budova C is identical: 0NN–4NN per floor.
- **Lettered transverse corridors**: single letter + 2 digits — F, H, I, K, L, N, P blocks (e.g. **H02** = přízemí, **K10** = 1. patro, **N04** = 2. patro). **The floor is NOT encoded in the number** — must be looked up.
- **Basements**: `S##` = 1. suterén (floor −1); `2S##` = 2. suterén (floor −2); `AQ##`/`AD###` = basement technical rooms.
- **Vertical corridor identifiers**: `A1P-*`, `A1N-*`, `A2P-*`, `A2N-*` are stair/corridor IDs, not rooms.

### 4.3 Building B — off-by-one, two parallel systems ⚠

The trap: in budova B the leading digit is **floor + 1**.

1. **Old part `B<floor+1><block><NN>`**: B1xxx = přízemí, B2xxx = 1. patro, B3xxx = 2. patro, B4xxx = 3. patro. Verified: B2300@floor 1, B3300@floor 2, B4300@floor 3 (EMIL). All faculty děkanáty follow this (B2417 = FCHT studijní oddělení, 1. patro).
2. **New wings `B<wing 1–4>-<floor+1><NN>`**: B1-101 = přízemí, B1-201 = 1. patro, B1-301 = 2. patro, B1-401 = 3. patro (EMIL-verified).
3. **Basements**: `S###` = 1. suterén (e.g. kartové centrum BS06); `B1-S###` wing basements; `2S##` = 2. suterén.
4. **Lettered extras**: `X##` = nástavba X, 3. patro (rooftop); `Y##` = 2. patro; `ZJ##` = přízemí; `D##` = přízemí.

### 4.4 Lecture halls — a third naming layer (aliases)

| alias (timetables/common speech) | official room | building | floor | EMIL id |
|---|---|---|---|---|
| AI | AI | A | 0 (přízemí) | 26868 |
| AII | AII | A | 2 | 27550 (capacity 160, SIS 150000199) |
| BI | BI | B | 0 | 36982 |
| BII | BII | B | 2 | 36803 |
| BIII | BIII | B | 0, at the side entrance from Studentská | 37166 |
| BS1 | BS1 | B | −1 (suterén) | 29932 |
| B14 | **B1-231** | B | 1 | 37290 |
| B23 | **B1-346** | B | 2 | 36790 |
| C11–C14 | C11… | C | 1 … | 31060 (C11) |
| B02/B11/B21…/B31… | same | B | 0/1/2/3 | EMIL series |
| K1, K2 | K1, K2 | B | 3 | 37894, 37895 |

The B lecture-hall series `B<digit>NN` uses digit = 0-based floor (B02@0, B11@1, B21–B26@2, B31–B37@3) — **NOT** the B-old-part off-by-one. The official guide (Průvodce prváka) explicitly warns that classroom names usually encode building+floor ("např. B32") but that **B24, B35, BS1 and A31 are exceptions**; treat the EMIL `floor` field as the single source of truth and keep a small alias table.

### 4.5 Room-finder quest — implementation sketch

1. Load the registry once: `GET https://emil.vscht.cz/api/maps/search?query=&limit=4000` (no auth; JSON list). 3 160 records, ~1 MB.
2. Index by (building, name) and by display_name. Alias table for lecture halls (§4.4) layered on top.
3. **Quest mechanic**: player is given a room code (e.g. "B2417" or "B14"). Parser: strip building letter → apply building-specific rule (§4.2/§4.3) → derive floor → but the fun is exactly the B off-by-one and the lettered-corridor lookups, where the number does NOT encode the floor — the player must consult the registry/directory NPC.
4. Live availability data also exists: `GET https://emil.vscht.cz/api/schedules/free-rooms` (returns `sis_name`, building, floor, capacity of free classrooms) — could drive a "find a free room" quest.
5. Room detail: `GET https://emil.vscht.cz/api/maps/{id}`; contacts: `GET https://emil.vscht.cz/api/contacts`.
6. The older pasport app `mapy.vscht.cz` exposes POST `/Home/NactiAreal|NactiBudovy|NactiPodlazi|NactiMistnost` (areals 01 Dejvice / 02 Kralupy / 03 Holešovice; floor code 99 = 1. suterén) — useful as a fallback for floor plans; EMIL is cleaner.

---

## 5. Freshman onboarding timeline (game's story spine)

All from official VŠCHT pages + Průvodce prváka PDF (2025 edition), accessed 2026-12-05.

1. **Admission → zápis (enrolment)** — late June/early July, per faculty and program; since 2025 possible online. For 2026: online 24.6.–15.7., in-person from 7.7. Source: https://studuj.vscht.cz/prihlaska/zapis-do-studia/.
2. **VŠCHT/ISIC card** — issued at the **kartové centrum, room BS06, basement of budova B next to Carbon** (Průvodce prváka). Needed for menzas, NTK turnikety, dorms.
3. **Accounts** — change initial password via mailex.vscht.cz; SIS at student.vscht.cz (login = surname+letter); school e-mail; eduroam wi-fi.
4. **Bank account for stipend** — registered in SIS.
5. **Rozvrh + tělocvik registration** — late August; PE classes fill fast (Průvodce prváka).
6. **Seznamovací kurzy** — end of August, vscht.cz/seznamovak.
7. **Week 0 ("nultý týden")** — vstupní testy (entry tests); **Survival Konference**; the guide "Labyrintem VŠCHT" walk.
8. **Imatrikulace** — September, formal dress recommended.
9. Daily-life setup: NTK registration (free for VŠCHT students; or just tap ISIC/VŠCHT card at turnikety); chemTK library account (integrated VŠCHT+ÚOCHB+NTK collection, located IN NTK, Technická 6 — https://www.chemtk.cz/cs/83006-poprve-v-chemtk); Strávník app for menza credit.
10. Tutor system & Připrav se prep courses for week-0 tests (Průvodce prváka).

### Eating (verified)

- **Menza Studentský dům („červená")** — Bílá 2571/6, Praha 6; menza on 2nd floor; building also holds poliklinika, Univerzitní základní škola, CIPS, Kariérní centrum, lékárna, bowling; obědy Po–Pá 10:30–14:30; up to 6 meals; ~300 m from campus. Sources: https://www.suz.cvut.cz/cz/menzy-stravovani/menza-studentsky-dum, https://agata.suz.cvut.cz/jidelnicky/kontakty.php?lang=cs (GPS 50.105612, 14.388666).
- **Technická menza („modrá")** — Jugoslávských partyzánů 3 (KAM page header writes "1580/3", the kontakty page "3"; GPS 50.103927, 14.394534), opposite the Lotyšská tram stop; snídaně 8:00–10:00, obědy 10:45–14:30; reopened June 2018 after reconstruction. Sources: same SUZ pages.
- **Jídelna Zikova** — canteen inside budova B at Zikova 4; menus A/B/C, 115–160 Kč, Po–Pá 9:00–14:30. Source: https://jidelnazikova.cz/.
- **Carbon Café/club** — budova B basement (see §2.2 discrepancy note). Source: Průvodce prváka 2025; https://www.vscht-suz.cz/en/catering-facilities/club-carbon/.
- **Bufet A** (next to Uhelna, below the turnikety, budova A) and **bufet B**; **Vektor** summer stand by B's entrance among the sakura trees; **Café Prostoru** in NTK. Source: Průvodce prváka.
- Payment: ISIC/VŠCHT card credit topped up via Strávník app; Menza Volha (dorms) has a separate account. Source: Průvodce prváka.

### Library & study

- **NTK** (Národní technická knihovna), Technická 6 — shared by the whole Dejvice campus; 6 floors (OSM building:levels=6); VŠCHT students register free; night study room; **chemTK** (integrated chemical library of VŠCHT+ÚOCHB+NTK) is located inside NTK. Sources: https://www.chemtk.cz/cs/83006-poprve-v-chemtk, OSM way/28090508, Průvodce prváka.
- **Respirium** in budova B (ground floor, right of entrance). Source: Průvodce prváka.

### Sports

- VŠCHT ÚTVS uses **Sportcenter ČVUT, Pod Juliskou 4** (≈10 min walk north) and the **swimming pool at TJ Dukla Praha, Na Julisce**; many external facilities (Strahov, Kotlářka…). Source: https://utvs.vscht.cz/109622/109631?ecrof=&jazyk=en.

### Dorms

- VŠCHT koleje **Volha** (K Verneráku 950/45) and **Sázava** (Chemická 952), Praha 4 – Kunratice, near Chodov metro; applications usually open from the beginning of July; ubytovací stipendium available; 1-year max then re-apply. Sources: https://study.vscht.cz/studying-at-uct/accommodation, Průvodce prváka.

---

## 6. Culture & student life (verified items only)

### Verified institutions/venues

- **Lesamáj** — the shared Dejvice-campus majáles (students of VŠCHT, ČVUT, ÚOCHB, KTF UK, NTK); multi-genre free festival, volba Veličenstva, procession, Orchestestr VŠCHT Praha plays, chemists' improv group **Chempro** performs. Source: https://lesamaj.kampusdejvice.cz/ (accessed 2026-12-05).
- **Divadlo chemiků / DI(v)OCH** — VŠCHT student theatre (spolek DI(v)OCH listed in the official spolky directory). Sources: https://aktivni.vscht.cz/spolky/prehled-spolku/divoch, Lesamáj page (facebook.com/divadlochemiku album).
- **Orchestr VŠCHT Praha** — student orchestra, opens the Lesamáj programme. Source: https://lesamaj.kampusdejvice.cz/.
- **Uhelna** — film club / KineDok partner cinema in budova A basement. Source: https://kinedok.net/cs/venue/uhelna-vscht-praha.
- **Carbon** — club/café in budova B basement (student club, SÚZ-operated). Source: https://www.vscht-suz.cz/en/catering-facilities/club-carbon/ + Průvodce prváka.
- **ISC HUB bar** — under Masarykova kolej ČVUT (Thákurova 1), blue lion sign, ESN-run, Kozel 55 Kč. Source: https://bar.ischub.cz/cs.
- **Spolky on the B rooftop (nástavba X)**: IAESTE, ESN and others. Source: Průvodce prváka.
- **Přiznání VŠCHT** (priznej.cz/vscht/random) — anonymous confessions; recurring chemistry-specific themes: lab accidents, ethanol sprayed everywhere, dorm life at Volha. Read 2026-12-05; individual quotes not archived — do not cite specifics without re-verification.

### Campus folklore (from Průvodce prváka, 2025)

- The **stone blocks („patníky") in B's courtyard** are joked to be a "graveyard of chemists".
- Yard shortcuts: „u Apsidy" (A), „u komína" (B) — chimney is the orientation landmark.
- Entrance logic as a rite of passage: posluchárny AI/AII "opposite the entrance, one floor up"; BIII at the side entrance from Studentská; budova C's unmarked green gates + stairs left; Kloknerův ústav's four different entrances.
- Motto-flavoured line in the guide: „Láska je chemie a chemie je VŠCHT".

### VŠCHT vs ČVUT on the shared campus (evidence-based)

- VŠCHT is the small specialist school (4 310 students) inside a campus dominated by ČVUT; the schools physically interleave: VŠCHT students eat in ČVUT menzas (SUZ ČVUT), study in the shared NTK, and do PE at ČVUT's Pod Juliskou sportcenter (all verified above).
- Kampus Dejvice is jointly branded (kampusdejvice.cz; Lesamáj organised by students of all five institutions).
- The Dejvice dorm cluster (Masarykova kolej, studentské koleje) is ČVUT's; VŠCHT freshmen commute to Jižní Město (Volha/Sázava) — a classic freshman surprise, worth a game beat.

### „Kolonie"

**No evidence located** for a VŠCHT or Dejvice venue/organization called "Kolonie" — checked vscht.cz, the spolky directory themes, SUZ ČVUT catering list, and local search; nothing matches. Closest verified things it could be confused with: Carbon (B basement), Uhelna (A basement), ISC HUB (Masarykova kolej), Jídelna Zikova (B), Lesamáj (festival). What would settle it: ask the user where they heard the term.

---

## 7. Provenance table (all accessed 2026-12-05)

| fact group | source |
|---|---|
| Building lat/lon, footprints, entrances, street geometry, dorms, Juliska, tram/metro nodes | OpenStreetMap via Overpass API (mirrors overpass-api.de, overpass.kumi.systems); element IDs cited inline (rel/19986, rel/6095516, way/26477014, way/28090508, way/25550769, way/25552026, way/317986500, way/179555591, way/40774130, node/5460545208, …) |
| Room registry (3 160 rooms), floors, kinds, lecture-hall aliases, vrátnice phones, faculty děkanát rooms | https://emil.vscht.cz/api/maps/search?query=&limit=4000 · https://emil.vscht.cz/api/contacts · https://emil.vscht.cz/api/schedules/free-rooms (live API, tool output 2026-12-05) |
| Navigator pasport (areals 01/02/03, floor codes 00/01…/99) | https://mapy.vscht.cz/Home/NajitMistnost (HSI.CommandsUrl endpoints, POST NactiAreal/NactiBudovy/NactiPodlazi/NactiMistnost) |
| Campus addresses, entrances-via-vrátnice, building list, Kloknerův ústitut, Jankovcova | https://www.vscht.cz/kontakt/mapa-kampusu · https://studium.vscht.cz/budovy-a-ucebny-vscht |
| Onboarding checklist, room-finding lore, menzas, yards, folklore, B24/B35/BS1/A31 exceptions, kartové centrum S06 | Průvodce prváka PDF (via studium.vscht.cz), extracted text |
| Zápis dates 2026, seznamovák | https://studuj.vscht.cz/prihlaska/zapis-do-studia/ · vscht.cz/seznamovak |
| History (1925 foundation stone, 1933 A, 1937 B, 1952 split), 4 310 students, faculties | https://www.vscht.cz/skola/historie · https://www.vscht.cz/skola/skola-v-cislech · https://www.vscht.cz/skola/struktura |
| Menza addresses, hours, services | https://www.suz.cvut.cz/cz/menzy-stravovani/menza-studentsky-dum · https://www.suz.cvut.cz/cz/menzy-stravovani/technicka-menza · https://agata.suz.cvut.cz/jidelnicky/kontakty.php?lang=cs |
| Jídelna Zikova | https://jidelnazikova.cz/ |
| Carbon club | https://www.vscht-suz.cz/en/catering-facilities/club-carbon/ |
| ISC HUB bar | https://bar.ischub.cz/cs |
| chemTK | https://www.chemtk.cz/cs/83006-poprve-v-chemtk |
| NTK (Café Prostoru, shared library) | OSM + https://www.chemtk.cz/cs/83006-poprve-v-chemtk + Průvodce prváka |
| Sports (Pod Juliskou 4, Na Julisce pool) | https://utvs.vscht.cz/109622/109631?ecrof=&jazyk=en |
| Dorms (Volha, Sázava) | https://study.vscht.cz/studying-at-uct/accommodation + OSM way/179555591, way/40774130 |
| Uhelna cinema | https://kinedok.net/cs/venue/uhelna-vscht-praha |
| Lesamáj, Divadlo chemiků/DI(v)OCH, orchestr, campus co-branding | https://lesamaj.kampusdejvice.cz/ · https://aktivni.vscht.cz/spolky/prehled-spolku/divoch |

Raw data files kept by the researcher: `/tmp/emil_rooms.json`, `/tmp/emil_contacts.json`, `/tmp/overpass_dejvice.json`, `/tmp/overpass_campus_geom.json`, `/tmp/osm_streets.json`, `/tmp/nav_areals.json`, `/tmp/nav_budovy_1.json`, `/tmp/nav_floors_{A,B,C}.json`, `/tmp/pruvodce_prvaka.txt`.

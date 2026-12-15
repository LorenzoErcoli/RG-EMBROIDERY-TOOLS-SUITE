# Architettura dell'ecosistema ricamo

> Come i tool smettono di essere isole e diventano un ecosistema.
> Compagno della [Costituzione](COSTITUZIONE-RICAMO.md).

**Versione:** 0.6 · **Aggiornato:** 2026-09-03 · 8 tool live

---

## Il principio in una frase

Un **monorepo** con un **pacchetto `core` condiviso** a cui tutti i tool si agganciano via *workspace link*.
Migliorare il core migliora tutti; aggiungere a un tool si promuove nel core; i tool parlano lo stesso
linguaggio (mm, stessi tipi, stessi parametri) e **interoperano** via lo stesso formato di progetto.

## Le tre garanzie (e il meccanismo che le produce)

| Desiderio | Meccanismo |
|---|---|
| "miglioro una base → cambia per tutti" | tutti importano **lo stesso pacchetto `core`** (no copia-incolla): correggi una volta, vale per tutti |
| "aggiungo a uno → integro in tutti" | **percorso di promozione** app → core: una primitiva nasce in un tool, si prova, si promuove |
| "stesso ambiente, comunicano nelle basi" | **modello dati + parametri + formato progetto condivisi**: l'output di un tool è input di un altro |

## Schema

```mermaid
graph TD
  subgraph Contratti["CONTRATTI CONDIVISI (il linguaggio comune)"]
    COST["COSTITUZIONE-RICAMO.md<br/>regole R1–R31 · vocabolario · parametri canonici"]
    SCHEMA["params.schema.json"]
  end

  subgraph Packages["packages/ — CODICE CONDIVISO"]
    CORE["core<br/>units · io(svg/dxf) · geometry · stitch · fill(R24)<br/>quantize · underlay · routing<br/>covered-travel · tension · export"]
    UIKIT["ui-kit<br/>data-param · preview zoom/pan · design system"]
    SCAFFOLD["scaffold<br/>template nuovo tool"]
  end

  subgraph Apps["apps/ — I TOOL (live)"]
    N45["net-45"]
    PG["pattern-grammar"]
    ILC["interlace"]
    BMP["bitmap (raster)"]
    OBQ["oblique"]
    STR["striatura"]
    ZON["zone-pattern"]
    BRC["broccato (raster)"]
  end

  BITMAP["bitmap_to_stitch<br/>(repo Python, satellite)"]
  PROJ[("file di progetto<br/>SVG + metadata / DST")]

  COST -. governa .-> CORE
  COST -. governa .-> Apps
  SCHEMA -->|contratto parametri| CORE
  SCHEMA -. stessi nomi/unità .-> BITMAP

  CORE --> N45 & PG & ILC & BMP & OBQ & STR & BRC & ZON
  UIKIT --> N45 & PG & ILC & BMP & OBQ & STR & BRC & ZON
  N45 -. promuove primitiva .-> CORE

  N45 -->|esporta SVG/DST| PROJ
  BMP -->|esporta SVG/DST| PROJ
  PROJ -->|riaperto / interop| PG
```

### In ASCII (fallback)

```
        CONTRATTI            COSTITUZIONE  +  params.schema.json
                                   │ governa / definisce
                                   ▼
        PACKAGES        ┌───────────────────────────────┐
                        │  core   ui-kit   scaffold      │
                        └───────────────┬───────────────┘
                                        │ import (workspace link)
                                        ▼
        APPS      net-45  pattern-grammar  interlace  bitmap  oblique  striatura  broccato  zone-pattern
                          │                                  │
                          └──────► SVG+metadata / DST ◄───────┘
                                   (interop: output = input)

        SATELLITE       bitmap_to_stitch (Python) ── segue params.schema.json + Costituzione
```

## Come si legge

- **Contratti** (in alto): non è codice eseguibile, è il *linguaggio*. La Costituzione governa tutto; `params.schema.json` è il ponte che fa parlare anche il satellite Python. **Attenzione: al 2026-09-28 `params.schema.json` non esiste ancora** — è disegnato qui ma non è mai stato scritto. Nasce generato dal registro dei parametri, fase **K1** di [`AVVIO-CERVELLO-RICAMO.md`](AVVIO-CERVELLO-RICAMO.md).
- **Packages**: il codice condiviso. `core` è la base che propaga. `ui-kit` e `scaffold` accelerano i nuovi tool ma non sono obbligatori dal giorno 1.
- **Apps**: i tool (net-45, pattern-grammar, interlace, bitmap, oblique). Ognuno importa `core`; nessuno duplica.
- **Freccia di promozione** (tool → core): il percorso per cui una buona idea in un tool diventa patrimonio di tutti.
- **File di progetto** (SVG + metadata, R9): il punto di interoperabilità. L'output di un tool si riapre in un altro.

## Regole di crescita

1. Il `core` **cresce per estrazione**, non per anticipazione: una primitiva entra nel core quando **un secondo tool** la richiede (o quando è ovviamente fondamentale: geometry, io, export).
2. Un tool **non modifica il core per un bisogno solo suo**: prima lo tiene in locale nell'app, poi — se si dimostra generale — lo promuove.
3. Ogni cosa nel core **rispetta la Costituzione** (nomi canonici §3, regole R1–R31).
4. I tool esistenti **migrano uno alla volta**, quando li tocchi. Nessun big-bang.
5. Il satellite Python **non entra nel workspace-link**: condivide contratti (`params.schema.json`), non codice. Gli **strumenti di sviluppo** in Python che vivono nel repo stanno in `strumenti-sviluppo/<nome>`, fuori da `apps/*`: si lanciano a mano (`npm run sviluppo:<nome>`), la suite non li esegue e la CI non li installa.
6. **Un tool migrato arriva col suo motore: la regola 1 da sola non basta.** L'estrazione scatta quando un *secondo tool ha bisogno* di una primitiva — ma un tool che arriva già completo non "ha bisogno" di niente, e si porta dietro la sua risposta a domande già risolte nel core. Quindi: **a ogni migrazione si confrontano le primitive** (chiusura, colori, unità, tolleranze) e le divergenze si risolvono *esplicitamente*, prima di considerare finita la migrazione.
7. **Una divergenza numerica è una decisione, non un dettaglio.** Se due implementazioni rispondono diverso alla stessa domanda geometrica, la risposta giusta si decide col ricamo in mano, si scrive in Costituzione con la sua motivazione, e si blocca con un test in `test/smoke.mjs`. Mai risolverla scegliendo "quella che sembra ragionevole".

8. **Il test non serve a difendere il codice che funziona: serve a scoprire quello che non funziona.** Ogni motore, prima di essere considerato a posto, va misurato contro le regole che dice di rispettare — e la misura va scritta in `test/smoke.mjs`, non solo guardata una volta.

> **Da dove viene la 6 e la 7.** Migrando `pattern-grammar` sono entrate nel repo due implementazioni della domanda *"questo contorno è chiuso?"*: tolleranza **1.0 mm** nel core, **0.001** nel motore migrato. Mille volte diverse, entrambe funzionanti sui rispettivi file, nessuna delle due sbagliata di per sé — e nessun modo di accorgersene finché un file storto non fosse finito nel tool sbagliato. Risolta in R28.

> **Da dove viene la 8.** Scrivendo le invarianti dei motori che *non* avevano test sono usciti **cinque difetti veri**, nessuno dei quali si era mai manifestato come "qualcosa si è rotto": i passaggi di net-45 attraversavano le aree vuote (R5) fino a 16.5mm dentro; striatura non applicava il punto minimo (R3) e cuciva punti nello stesso buco; `insetPolygon` rientrava di 7.07mm quando gliene chiedevi 10; il "punto massimo" di pattern-grammar lasciava passare segmenti quasi doppi (R4); e l'importer a stringhe esplodeva sul file vero da 2MB. Tutti trovati **misurando**, non aspettando che qualcosa si rompesse — e ognuno era una regola della Costituzione già scritta e non verificata da nessuno.

## Stato di migrazione

| Tool | Stato |
|---|---|
| **net-45** (Rete 45°) | ✅ **live** — primo cittadino, rete di cordoncini a 45° |
| **pattern-grammar** (Generatore pattern) | ✅ **live** — motore migrato da `pattern-grammar-engine` |
| **interlace** (Interlace) | ✅ **live** — motore locale all'app, multicolore a stop |
| **bitmap** (Bitmap → Stitch) | ✅ **live** — calcolo punti migrato da `bitmap_to_stitch` (input raster, unico nella suite) |
| **oblique** (Broderie Anglaise) | ✅ **live** — porting da `rg-oblique-embroidery-pattern-generator` (usa le void, R5) |
| **striatura** (Punto Striato) | ✅ **live** — motore nuovo, nato dal DST di riferimento `PUNTO-STRIATURA.dst` |
| **zone-pattern** (Pattern a zone) | ✅ **live** — riempie le zone colorate di un disegno col pattern del *Generatore pattern*, ruotato sulle perpendicolari di ogni zona (ruota il piano, non il modulo). Nato dal cannage Dior. |
| **broccato** (Broccato) | ✅ **live** — da immagine a raso rado orizzontale coi passaggi nascosti sotto i colori successivi; nato dalla decodifica di `BROCCATO.dst` |
| **cross-stitch** (Punto croce, era Cross-Stitch) | ✅ **live nella suite** (dal 2026-10-13; prima in «sviluppo») — migrato da ThreadRoute Grid Lab con motore dei passaggi riscritto; bersaglio: l’effetto maglia |
| **razza** (Punto razza, era Pelle di razza) | ✅ **live nella suite** (dal 2026-10-13; prima in «sviluppo») — pallini di cordoncino piccoli ai bordi e grandi al centro, fissi e sfumature a scelta; motore nuovo (`apps/razza/src`), girato in un Web Worker. Ha fatto correggere l'importatore DXF del core (blocchi e `INSERT`) |
| **rete-catenella** (Rete a catenella) | 🟡 **in «sviluppo»** (dal 2026-11-03) — un contorno riempito a moduli che si attaccano, con basi, passaggi sotto e catenelle sopra; motore nuovo (`apps/rete-catenella/src`). Il modulo del cliente si carica da un file fuori dal repo. Non ancora cucito su macchina |
| **punto-lino** (Punto lino) | 🟡 **in «sviluppo»** (dal 2026-12-02) — griglia di impunture a più colori in sequenza non lineare; motore nuovo (`apps/punto-lino/src`), nato dalle misure di un esempio di Lorenzo in Stilista. Non ancora cucito su macchina |
| **riempimento-croce** (Riempimento punto croce) | 🟡 **in «sviluppo»** (dal 2026-12-15) — una base piena e sopra i colori in percentuale, sparsi o ad agglomerati, separati o sovrapposti; scelta dei punti nuova (`apps/riempimento-croce/src/celle.ts`), passaggi dal motore del Punto croce, promosso in `packages/punto-croce` (`@rg/punto-croce`) perché serve a due tool. Non ancora cucito su macchina |
| **rete-testa-speciale** (Rete testa speciale) | 🟡 **in «sviluppo»** (dal 2026-10-15) — rete a rombi fatta di serpentine per le teste speciali; motore nuovo (`apps/rete-testa-speciale/src`), nato da una simulazione visiva decisa con Lorenzo prima del codice. Manca il DXF vero di una testa speciale |
| 45-grid | da migrare quando lo tocchi (stesso schema) |
| `bitmap_to_stitch` (repo Python) | satellite: contratti sì, codice no. Migrata la sola pipeline *immagine→punti→SVG*; il laboratorio DST/recipe con AI (CLIP/OpenAI) resta fuori scope |

**Capacità globali attive** (una volta, per tutti — vedi Costituzione): export **SVG e DST riapribili** (R9/R27/R31 — `readProjectMetadata` per l'SVG, `readDstMetadata` per il footer del DST; la cucitura resta byte-identica) — **vero per tutti e otto i tool dal 2026-09-03, e verificato tool per tool da uno smoke test**: prima era dichiarato qui ma implementato solo in due, ed è il motivo per cui ora è un test e non una frase, export **DST macchina** (R31, `dstFromExportLayers`), **salvataggio con finestra di sistema** (R29, in una fase con `saveTextFile`/`saveBinaryFile` o in **due** con `pickSaveTarget` — destinazione prima, calcolo dopo: serve a chi ha un export lento, perché la finestra la concede solo l'attivazione fresca del clic), **pannello canonico** Testa A/B + accordion (DS v1.7.0), **passaggi che girano attorno alle aree vuote** (R5, `avoidVoids` in `travel.ts`), **cattura colore da immagine** (`quantize.ts`: median-cut deterministico, colore più vicino — estratta quando l’ha chiesta il terzo tool), **riempimento a righe parallele / raso** (`fill.ts`, R24 — pettine o serpentina, dentro un poligono coi fori: era «il grande assente»), **semplificazione dei contorni** (`simplifyPolyline`, promossa da oblique), **dalla maschera di colore alle regioni coi loro fori** (`regions.ts`, `traceRegions`) e **dall'immagine alle tinte stabili** (`reduce.ts`: pareggio della luce, attenuazione della grana, palette affinata, isole assorbite) — tutte e due promosse da broccato quando le ha chieste il Punto Pittorico, col lucchetto scritto *prima* del trasloco, **i passaggi nascosti** (`routing.ts`, R16–R21: mappa di ciò che verrà cucito sopra, catena minima fra le macchie, e per ogni tratto dritto → nascosto con l'A* → staccato solo se non c'è strada; il chiamante consegna le corse **già in fila**, perché l'ordine dentro una macchia lo sa solo chi ha generato il riempimento) — promosso da broccato, terzo pezzo chiesto dal Punto Pittorico, **guida in-app** generata da `MANUALE.md` (bottone *Guida* nella topbar di ogni tool).

**Rete di sicurezza comune:** `npm test` (668 asserzioni: le primitive del core più le invarianti di tutti i motori, su fixture sintetiche **e sugli SVG veri**), `npm run typecheck` (la build non controlla i tipi: vite usa esbuild) e `npm run build`. Tutti e tre girano in CI a ogni push.

---

## Suite RG Tools — LIVE (v0.1)

Il monorepo è ora la **suite RG Tools** con una home comune e il design system integrato.

```
RG Tools (monorepo)
├─ packages/design-system   ★ RG Design System — SUBMODULE git (tag v1.6.0)
├─ packages/ui              integra il DS + chrome condiviso (topbar, registro tool, pan/zoom, salvataggio file)
├─ packages/core            @rg/core — geometria/IO/mm/punti/export SVG + adattatore DST (R31) + readProjectMetadata
├─ packages/pattern-grammar @rg/pattern-grammar — motore del Generatore pattern
├─ apps/shell               ★ HOME della suite: griglia di card, scegli il tool (hash routing)
├─ apps/net-45              "Rete 45°"
├─ apps/pattern-grammar     "Generatore pattern"
├─ apps/interlace           "Interlace"
├─ apps/bitmap              "Bitmap → Stitch"  (input raster)
├─ apps/oblique             "Broderie Anglaise"
├─ apps/striatura           "Punto Striato"
├─ apps/zone-pattern        "Pattern a zone"
└─ apps/pittorico           "Punto Pittorico"  (input raster)
   (… e `razza` "Punto razza", `cross-stitch` "Punto croce", pettine, cannage-rafia, sfrangiatura: l'elenco vivo è `TOOLS` in `packages/ui/src/tools.ts`)
```

**Come funziona:** `apps/shell` è l'unica app d'ingresso. Home (`#/`) = griglia di tool DS-styled;
clic su un tool → `#/<tool>` → `mount<Tool>(root, {backHref:'#/'})` monta il tool dentro la shell
(link "← RG Tools" per tornare). Ogni tool esporta un `mount(root)` → è sia standalone sia integrato.

**Design system:** submodule in `packages/design-system`; `packages/ui/src/rg.css` importa i 6 file DS
nell'ordine richiesto. Ogni app importa `@rg/ui/rg.css` + usa le classi `.rg-*` e i token
(`var(--rg-color-*)`, `var(--rg-space-*)`). Nero/bianco, bordi sottili, niente hex inline.
Nota: i font AGNext/GT America non sono inclusi (regola DS) → fallback di sistema finché non si aggiungono.

**Avvio:** doppio-click su `avvia.bat` (root) → apre la home RG Tools. Aggiornare il DS: `git submodule update --remote`.

**Migrazione tool:** uno alla volta. Per portare oblique/45-grid/cross-stitch nella suite:
(1) esportare un `mount(root)`, (2) importare `@rg/ui/rg.css` e ri-vestire con le classi `.rg-*`,
(3) aggiungere una card in `packages/ui/src/tools.ts` e una route nella shell. Il satellite Python resta fuori.

> **Submodule e pubblicazione:** il submodule punta al repo GitHub del DS, **pinnato al tag `v1.6.0`** (merge/tag del DS li fa Lorenzo, mai da una chat consumer). Il monorepo è su **GitHub** (`LorenzoErcoli/RG-EMBROIDERY-TOOLS-SUITE`) e si pubblica su **GitHub Pages** via Action (`.github/workflows/deploy.yml`) a ogni push: la suite è 100% lato browser → sito statico.

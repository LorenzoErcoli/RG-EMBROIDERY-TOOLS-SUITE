---
titolo: Cannage rafia — la borsa in fasi da un SVG a zone, e cosa c'è davvero nei DST di riferimento
tipo: tool
tool: [cannage-rafia, zone-pattern, pattern-grammar]
data: 2026-09-15
---

Lorenzo, 2026-09-15: nuova sotto-app **cannage-rafia**. Con [Pattern a zone](zone-pattern.md) si
faceva la sola base; la borsa vera ha **4 fasi**: base pattern 1, base pattern 2, linee orizzontali e
verticali, cornice nei rombi. Obiettivo: tutto il programma a partire da un SVG a zone, **per step
rapidi**. I file di riferimento (DST M1404 davanti e lato, SVG a zone del modello M3641) sono elencati
in [riferimenti](../riferimenti/LEGGIMI.md).

## La lettura dei DST (identica fra davanti e lato)

| Ago | Cosa fa |
|---|---|
| 3 | fase 1 (punto mediano 1,87 mm) |
| 4 | fase 2 (2,5 mm) |
| 5 | fase 3, le linee: coppie di linee orizzontali a ~2 mm con fermi, gruppi di 3 verticali; punti fino a 8 mm |
| 6 | fase 4, la cornice: zig-zag a scaletta lungo i lati dei rombi + quadratini ai nodi |
| 1 e 7 | **non fasi**: contorno di piazzamento identico a inizio e fine |
| 2 | **non fase**: reticolo diagonale sui lati dei rombi (passo perpendicolare ~43,9 mm) |
| 8 | **non fase**: logo Dior (solo davanti) |

Domanda aperta a Lorenzo: le non-fasi vanno generate?

## Fase 3, le linee (decifrata il 2026-09-15)

Verificata ricostruendola dai parametri: 2.120 elementi su 2.120 ritrovati nei due DST, scarto
≤ 0,56 mm. Tutto è agganciato ai rombi del **pattern 1** (una fila sì e una no, passo = altezza del
rombo 60,5; periodo orizzontale = larghezza del rombo 63,4). Gruppo = 4 linee a ±4,75 e ±6,7 dalla
diagonale orizzontale; ogni linea è un **cordoncino** (9–17 passate) a pezzi, con **finestre** senza
cordoncino dove la linea attraversa il lato del rombo (ci passa la cornice); ritorno con **fermi**
0,8 × 2,4 mm sui giunti; **scalette** a 3 corsie (1,6 mm) a ±8 dal centro verso fuori (base ±5,95,
altezza 15,5); **meandro** fra le linee interne a ±8; **barre** 6,5 mm sopra e sotto ogni vertice.
Ordine A→ A← B→ B← D→ D← C→ C←, cambi di linea e di gruppo sul bordo sinistro fuori pezzo. Davanti:
cordoncini orizzontali 9–10 passate da 1 punto; lato: 15–17 da 2–2,5 punti (punto massimo ~3,5) —
un'impostazione diversa, non una geometria diversa.

**Le risposte di Lorenzo (2026-09-15):**
1. misure **proporzionali al rombo**, ma oltre una certa crescita non si allungano solo i punti:
   **aumentano gli oggetti** (più pezzi, più fermi…);
2. gruppi tagliati in alto, fondo del davanti senza linee, linee accorciate nel lato = **decisioni di
   montaggio** chieste dal cliente, non regole geometriche → servono eliminazioni scelte a mano;
3. passate: il **davanti è il riferimento reale**, il lato è un'alternativa usata in alcuni modelli;
4. il contorno ripassato a inizio ago 5 serve per le **termogarze**: opzionale.

**Scelte di Lorenzo che si allontanano dal DST:** le barre ai vertici in testa pari ai fermi della
linea esterna, ma il capo verso la diagonale resta quello del DST (−1,1 / +1,5) — la prima versione le
accorciava da tutte e due le parti ed era sbagliata; linee fino in fondo a destra (sporgenza 1 mm come
a sinistra); aree di scarico nelle basi come in Pattern a zone; pulizia del bordo «Elimina» in tutti i
preset; punto minimo 1 mm nei preset.

**Nessun punto sotto il minimo, nemmeno l'ultimo** (Lorenzo, 2026-12-16: *«sì, correggi anche l'ultimo punto delle basi»*).
La pulizia comune (R3, `enforceMinStitch`) tiene sempre il primo e l'ultimo punto di un tratto, così l'ultimo poteva restare
a un decimo dal penultimo. Nel cannage si toglie il penultimo: il ricamo arriva dove arrivava. Gli altri tool che usano la
stessa pulizia non sono stati toccati né misurati.

**La lezione:** confrontare per ELEMENTI (cordoncini, fermi) non basta — i passaggi fra un pezzo e
l'altro decidono le punte delle scalette e il test non li vedeva. Ordine e capo di partenza di ogni
pezzo vanno presi dal DST, e c'è un test sulle estensioni corsia per corsia, passaggi compresi.

## Fase 4, la cornice (decifrata il 2026-09-15)

Un giro attorno a ogni rombo del **pattern 2** (non del P1), righe dall'alto, da sinistra a destra;
giro orario partendo dal vertice destro. È **un modulo unico copiato** su ogni P2: 97 tratti ripassati
(lato 95), copie entro 0,2 mm, il 100% degli elementi dei due DST è una copia del modulo. Uncino =
orizzontale 11 passate a cavallo del lato (~3 mm nel P1, ~2,5 nel P2) + verticale 9–12 passate dentro
il P2 (da ~1 a ~5 mm dal lato); passo ~1/15 del lato; 9 uncini sui lati basso-dx/alto-sx, 11 sugli
altri due; ai vertici solo orizzontali. Lunghezze irregolari (3,6–7,4). Sul bordo del pezzo nessuna
distanza fissa (lato 7–12 mm, davanti 1–11) → montaggio.

**Le risposte di Lorenzo (15/09):** rigenerare dai valori (non copiare il modulo); irregolarità volute
ma **davvero minime**; il **centro delle orizzontali deve coincidere col lato del rombo** (*«così che
venga tutto preciso»*); sul bordo un rientro unico va bene.

**Le correzioni di Lorenzo (16/09):** (1) i passaggi *«devono sempre passare dentro»* — niente cammino
sul contorno, e non ripartire ogni riga da sinistra: righe a serpentina, filo solo sui lati dei rombi,
preferendo i lati ancora da cucire (restano sotto); (2) *«tagli troppo presto»*: sul bordo si decide
pezzo per pezzo (orizzontale se ci sta, verticale accorciata), rientro 1 mm. **La lezione:** il DST
vero girava sul contorno a ogni riga — copiarne il percorso era sbagliato anche se «era nel
riferimento».

## Bordatura, stop 7–10 (16/09)

Letta dal DST `M1424 ORLATURA E MEDAGLIONE` (stop 1 = linea, 2–5 = bordatura doppia centrata sulla
linea): raso obliquo 45° passo 1 mm, raso dritto 0,7 al ritorno che sborda ~0,5 verso fuori,
cordoncino 1,2 mm (Lorenzo diceva 1,5) sul bordo esterno, linee a cordoncino 9,5 mm/11 passate + fermi
al ritorno, seconda linea a metà passo.

**Le decisioni di Lorenzo:** esce 0,5 mm oltre la linea disegnata (la linea è **sempre il lato
esterno**, cresce verso dentro); «fase a 50» = metà passo esatta; singolo = come il doppio ma 2 mm e
una linea (*«il più simile possibile, aggiustiamo dopo»*); passo dei fermi = il pezzo più lungo dello
stop 5, allargabile; dove bordare: scelta in anteprima E ruolo nell'SVG. Doppia o singola si sceglie
**linea per linea** (ruoli «Bordatura doppia/singola», clic in anteprima doppia → singola → tolta),
tutte negli stessi stop 7–10. In `bordatura.ts` (commit `6c1b724`).

**Vincolo architetturale:** le app non si importano fra loro (P2); per riusare il motore di Pattern a
zone lo si è portato in `@rg/pattern-grammar/src/zone`.

## Le aree vuote (2026-12-15)

Lorenzo: *«nel tool del cannage va inserita la possibilità di gestire le aree vuote con i passaggi sul bordo delle
aree»*. Ruolo «Area vuota» per tinta, in tutti gli stop, dritto e curvo: com'è fatto e le scelte
in [aree vuote nel cannage](../decisioni/cannage-aree-vuote.md).

## Il cambio spolina (2026-12-15)

Gli stop si possono dividere in base ai punti di una spolina (casella, spenta di serie): i punti sono un massimo, ci si ferma
sempre a oggetto finito, e al posto delle fermature ci sono scarichi di 1 cm. Le scelte in [cambio spolina](../decisioni/cannage-cambio-spolina.md).

## I pattern delle basi vengono dal Generatore (2026-12-16)

Lorenzo: *«avrei bisogno di poter caricare preset pattern creati su generatore di pattern. O almeno che ci sia un collegamento …
sennò più semplicemente poter dare una percentuale di allargamento in proporzione»*. Ci sono tutte e tre le cose
(`pattern-basi.ts`): i preset Locali del Generatore compaiono nei menu delle basi, si può caricare il file esportato da lì, e ogni
base ha la sua percentuale, separata perché i due pattern sono diversi.

- La percentuale è quella del Generatore (`parameterScalePercent`) e si moltiplica con quella del preset: crescono le
  misure, non l'interlinea. Sotto il 50% non si scende: al 20% il davanti ha un milione di punti e la pagina resta ferma 11 secondi.
- Un preset Locale vive su un browser solo: il progetto lo porta **per intero**, non per nome. Riaprendolo vale quello del
  progetto, anche se il Locale con lo stesso nome nel frattempo è cambiato.
- Un preset è il pattern, non il pezzo: formato e sagoma del Generatore si lasciano fuori, e la sua *Impuntura nelle aree vuote*
  qui è spenta.

## Il passaggio che usciva dal cartamodello curvo (2026-12-23)

Lorenzo: *«sì, correggi il passaggio dritto sul curvo»*. In basso la base 2 col pattern *PIENA* tirava dritto fra due rombi, fuori
dal pezzo di oltre 18 mm. La fascia lungo il bordo, finché la sua tinta non ha un ruolo, conta come una zona: il filo saliva sul suo
bordo, a 1 mm da quello dei rombi, e da lì non c'era strada. La correzione sta nel percorso comune: vedi [Pattern a zone](zone-pattern.md).
Ora il passaggio segue la curva (157 mm di filo invece di 148) e nessun punto delle basi sta fuori dal pezzo.

## Il cartamodello curvo (14/10)

Lorenzo, 14/10: sul cartamodello della borsa curva (`test/fixtures/cannage-rafia-curvo.svg`) i rombi non stanno
su un reticolo dritto — le file di vertici si arcuano, i lati restano quasi dritti (freccia ≤ 0,7 mm) — e linee
orizzontali e cornice devono seguirli. **Misurato:** un reticolo dritto sbaglierebbe fino a 13 mm sui vertici.

**Decisioni di Lorenzo:** le linee seguono la *spline che passa per i vertici* di riga; **le linee finiscono
sempre**, quindi si proiettano fino al bordo del cartamodello.

**Come è fatto** (`curvo.ts`): linee, cornice e griglia restano scritti sul reticolo dritto «ideale» e girano su
un pezzo ideale (il bordo vero riportato lì dalla deformazione inversa); quello che generano si porta sul pezzo
vero con la deformazione (thin-plate spline, esatta sui vertici dei rombi interi di tutte e due le tinte). Si
attiva da sola (`leggiReticolo`) quando i vertici stanno a più di 0,12 mezze diagonali dal reticolo dritto o il
reticolo dritto non si legge: i cartamodelli dritti restano identici.

**Lezioni:** (1) il pezzo ideale va fatto dai *lati* del bordo, non dagli *anelli* — l'anello è una catena che ai
vertici dove due zone si toccano di punta prende scorciatoie; (2) i capi quasi coincidenti di zone diverse vanno
saldati prima di riportarli (0,25 mm), se no fra due lati resta un varco di centesimi e il «dentro o fuori» di
una riga sbaglia: la cornice usciva dal pezzo di decine di mm.

**Aperto:** le orizzontali della cornice restano orizzontali *nel reticolo* (seguono l'andamento dei rombi), non
sono perpendicolari al lato come Lorenzo ha risposto il 14/10: nel reticolo dritto i lati stanno a 45°, quindi
«normale al lato» cambierebbe anche il disegno del DST. Da decidere con lui.

---
titolo: Cannage rafia — gli stop si dividono per il cambio spolina, sempre a oggetto finito, con gli scarichi
tipo: decisione
tool: [cannage-rafia, pattern-grammar]
data: 2026-12-15
---

Lorenzo, 2026-12-15: *«dividere i vari blocchi filo in base al numero di punti per il cambio spolina … cercando sempre
di finire l'oggetto»*.

**La regola.** È una casella, spenta di serie. Accesa, ogni stop con più punti di una spolina diventa più stop, e
ognuno finisce alla fine di un **oggetto**. Spenta, il programma è identico a prima, punto per punto.

## Le decisioni di Lorenzo

- **I punti per spolina sono un massimo** (25.000, *«facciamo 25»*), scarichi compresi.
- **Si può tagliare una riga, mai un oggetto**: *«il sistema deve a questo punto poter tagliare le righe orizzontali ma
  sempre finire comunque l'unità oggetto, che sia il rombo, la cornice o una riga»*.
- **Niente fermature ma scarichi**: *«sono impunture di 1 cm che poi devono essere nascoste dal ricamo successivo. Si
  mettono alla fine prima del cambio ago per evitare una fermatura, e poi si mettono all'inizio del nuovo stop per
  permettere al filo di agganciarsi bene»*. Nei bordi dei rombi per basi e cornice, sui bordi per le linee.
- **La fine della cornice** (2026-12-16): *«C, scarico sul bordo del pezzo, ma quando entra deve essere sempre sui bordi del
  rettangolo»*. Letto così: finché è dentro il pezzo cammina sul lato del rombo, mai in diagonale, e arrivato al bordo lo
  segue per 1 cm. Scartate la fermatura sull'ultimo uncino e lo scarico sopra l'ultimo lato, che si vedrebbe.
- **Scarichi anche nella bordatura**, con una fermatura solo alla fine dello stop 10 (2026-12-16: *«va bene come dici tu»*).
- **Il conto riparte a ogni stop**: la spolina *«si cambia ad ogni cambio di stop se necessario»*.
- **Solo l'automatico** (*«basta l'automatico»*): la scelta a mano di dove interrompere, proposta da noi, non si fa.

**La versione sbagliata.** La prima si fermava solo a fine riga, come nella prima richiesta (*«sempre ai lati del pannello,
mai dentro e mai in mezzo»*), e aveva una tolleranza del 10% messa da noi. Risultato: *«obbligando a finire la riga il
sistema va sempre sopra i punti assegnati. Non va bene»*. La lezione: una misura data da Lorenzo è un limite, finché non
dice lui che si può passare.

## Oggetti e scarichi, stop per stop

| Stop | Oggetto | Dove passa lo scarico |
|---|---|---|
| 3 e 4, basi | un rombo | sul bordo del rombo: lo copre la cornice |
| 5, linee | una linea, andata e ritorno | sul bordo del pezzo, a sinistra |
| 6, cornice | un giro (o i due che si cuciono insieme) | sui lati che i giri dopo devono ancora coprire |
| fine della cornice | | sul lato del rombo fino al bordo del pezzo, poi lungo il bordo |
| 7-9, bordatura | una linea da bordare | dentro la fascia, dove passa lo stop dopo: 8 tutta la fascia, 9 il bordo esterno, 10 la prima linea |
| 10, linee della bordatura | una linea da bordare | all'inizio sotto la sua prima linea; alla fine una fermatura, quattro punti da 1 mm |

Contorno e griglia non si dividono e non hanno scarichi: sono già impunture.

## Come si applica (`apps/cannage-rafia/src/spoline.ts`)

- **Meno pezzi possibile; a parità, meno tagli in mezzo a una riga; a parità ancora, i più simili fra loro**
  (`raggruppaOggetti`). La fine della riga resta il posto preferito, ma non costa mai uno stop in più. Scelta nostra.
- **Un oggetto più lungo di una spolina resta intero**, da solo, e il programma lo dice.
- **Lo scarico è a punti di 2 mm** (scelta nostra), una passata sola, senza tornare indietro.
- **Nelle basi** si sceglie il verso che sta lontano dal bordo del pezzo, dove la cornice non arriva.
- **Nella cornice** è l'inizio e la fine del passaggio che c'era già. Dove il passaggio è più corto di 1 cm o va sopra
  lati già cuciti non ci si ferma: si vedrebbe.
- **Con le aree vuote** una linea che gira attorno al vuoto finisce con quella che cuce anche il suo pezzo di là.
- **Si taglia sui tratti appena generati**, poi ogni pezzo passa dalla pulizia di sempre (tratti uniti, punto minimo,
  aree vuote) e si riconta: se sfora si rifà più stretto. Sul cartamodello curvo si taglia sul reticolo ideale.
- **Le file delle basi vengono dal reticolo** (`rowOf` in `buildZonePlan`): servono a sapere dove finisce una riga. Per
  questo, e solo se la base va divisa, sul curvo l'ordine dei rombi cambia.
- **Nel DST ogni pezzo è un cambio ago** come gli altri: in macchina si dà lo stesso ago ai pezzi dello stesso stop.

**Misurato** sul davanti di prova (441 × 267 mm): da 6 a 20 stop (1, 1, 5, 7, 3, 3), il più lungo 24.982 punti. In mezzo
al pannello ogni punto degli scarichi di basi e cornice sta a meno di 1,6 mm dal ricamo cucito dopo. Quando ci si ferma
sul lato destro, dove il rombo è tagliato dal bordo, lo scarico può restare sul bordo del pezzo. A parità di punti il filo
no: 1.000 punti di base 1 sono 2,2 metri, 1.000 di cornice 3,4; per questo la lista degli stop mostra anche i metri.

## Limiti

- Nella bordatura gli scarichi stanno all'inizio e alla fine di ogni stop. Se lo stop ha più linee staccate, fra l'una e
  l'altra c'è un salto come prima, senza scarichi.
- Sul cartamodello curvo, vicino al bordo, gli uncini della cornice stanno fino a 3 mm dal lato disegnato (c'era già prima):
  l'ultimo scarico segue gli uncini, non il disegno.

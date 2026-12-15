---
titolo: Cannage rafia — gli stop si dividono per il cambio spolina, solo alla fine di una riga
tipo: decisione
tool: [cannage-rafia, pattern-grammar]
data: 2026-12-15
---

Lorenzo, 2026-12-15: *«dividere i vari blocchi filo in base al numero di punti per il cambio spolina … cercando sempre
di finire l'oggetto, quindi lo stop si interrompe sempre ai lati del pannello, mai dentro e mai in mezzo. Nel caso dei
rombi alla fine di una riga, nel caso delle cornici sempre in fondo alla riga»*.

**La regola.** È una casella, spenta di serie. Accesa, ogni stop con più punti di una spolina diventa più stop, e
ognuno finisce alla fine di una **riga**. Spenta, il programma è identico a prima, punto per punto.

## Le decisioni di Lorenzo

- **Il conto riparte a ogni stop**: la spolina *«si cambia ad ogni cambio di stop se necessario»*.
- **La cornice si ferma a destra o a sinistra**: va a serpentina, quindi a destra finisce una riga sì e una no. Fermarsi
  solo a destra a volte costerebbe uno stop in più.
- **25.000 punti** (*«facciamo 25»*), con una tolleranza del 10%. La prima misura era *«intorno ai 20000 punti»*: la
  tolleranza è la traduzione di «intorno», non un numero suo. Con 20.000 una fila della base 2 del davanti di prova non
  stava in una spolina; con 25.000 ci sta.

## Cos'è una riga, stop per stop

| Stop | Riga | Dove si ferma |
|---|---|---|
| 3 e 4, basi | una fila di rombi della stessa tinta | a destra |
| 5, linee | un gruppo di quattro linee | a sinistra: ogni linea va e torna |
| 6, cornice | una fila di giri | a destra o a sinistra |
| 7-10, bordatura | una linea da bordare | in fondo alla linea |

Contorno e griglia non si dividono. Il passaggio che portava alla riga dopo non si cuce più: nelle basi è il ritorno a
sinistra sui lati dei rombi, circa mezzo metro di filo per taglio.

## Come si applica (`apps/cannage-rafia/src/spoline.ts`)

- **Meno pezzi possibile, e a parità i più simili fra loro** (`raggruppaRighe`): riempire la prima spolina e lasciare un
  avanzo darebbe lo stesso numero di cambi con meno margine.
- **Una riga più lunga di una spolina resta intera**, da sola, e il programma lo dice. La più lunga del davanti
  di prova (441 × 267 mm) è una fila della base 2: circa 25.800 punti, 66 metri.
- **Si taglia sui tratti appena generati**, poi ogni pezzo passa dalla pulizia di sempre (tratti uniti, punto minimo,
  aree vuote). Sul cartamodello curvo si taglia sul reticolo ideale e poi si porta sul pezzo vero.
- **Le file delle basi vengono dal reticolo** (`rowOf` in `buildZonePlan`). Il motore delle zone le indovina dall'altezza,
  e sul cartamodello curvo mescola due file: fermandosi lì si resterebbe in mezzo al pannello. Per questo, e solo se la
  base va divisa, sul curvo l'ordine dei rombi cambia.
- **Nel DST ogni pezzo è un cambio ago** come gli altri: in macchina si dà lo stesso ago ai pezzi dello stesso stop.

**Misurato** sul davanti di prova con 25.000 punti: da 6 a 21 stop (1, 1, 6, 7, 3, 3). Il ricamo è lo stesso: cambia solo
il filo dei passaggi. A parità di punti il filo no: 1.000 punti di base 1 sono 2,2 metri, 1.000 di cornice 3,4; per questo
la lista degli stop mostra anche i metri.

## Aperto

Lorenzo ha parlato di due soluzioni e ha descritto la prima, l'automatica. La seconda (scegliere a mano dove interrompere,
proposta nostra) non è fatta: si aspetta che dica se serve.

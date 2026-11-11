# Doppi passaggi: il raso ricostruito da zero

Strumento di sviluppo, non ancora nel tool. Prende un riempimento a raso di Stilista (contorno, vuoti, parametri) e ricostruisce
tutto il ricamo senza doppi passaggi, rispettando i valori del riempimento e le regole date da Lorenzo nelle correzioni a mano.
Lorenzo (2026-11-10): *«parti tu da zero, ma con i parametri di stilista»*.
Lorenzo (2026-11-11), sui due riempimenti cuciti: *«Provato in macchina funziona bene»*.

La storia, le misure e le parole di Lorenzo sono in [`sapere/tool/assistenti-stilista.md`](../../sapere/tool/assistenti-stilista.md).

## Come si usa

1. In Stilista seleziona il riempimento da ricostruire, solo quello. Va bene anche il documento vero: si legge e basta.
2. Leggilo, solo con richieste GET:
   ```
   node leggi.mjs <porta della finestra> <cartella di ingresso>
   ```
3. Ricostruisci, solo calcolo:
   ```
   bash ricostruisci.sh <cartella di ingresso> <cartella di lavoro> <nome>
   ```
   Alla fine nella cartella di lavoro ci sono `finale.json` (i punti), `controlli.txt` (i conti) e `NON-CUCIRE-<nome>.dst`.
4. Per guardarlo in Stilista, in una finestra nuova, quando il turno di scrittura è libero:
   ```
   node apri.mjs <cartella di lavoro>/NON-CUCIRE-<nome>.dst <nome>
   ```

Le cartelle di ingresso e di lavoro contengono il disegno di un cliente: vanno tenute fuori dal repo.

## Cosa ricava da Stilista (`parametri.mjs`)

| valore | da dove |
|---|---|
| passo delle colonne | `PIThreadDistance`, arrotondato a 0,1 mm perché il DST scrive a 0,1: con 0,303 una riga ogni 33 colonne veniva da 0,4 (vista da Lorenzo). `PASSO_ESATTO=1` lo lascia com'è |
| punto | `PISngLunghezzaPunto` |
| sfasamento | `PISngSfasamentoPuntoRaso`: una fase sola su tutto il disegno, i fori della colonna k a y = punto × (φ + s·k + n) |
| foro minimo dal contorno | il maggiore fra `PISngDistanzaBordoPrimaBattuta` e `PIFillMinStitchLength` |
| allungamento oltre il contorno | `PIAllungamentoPunto` |
| asse del corpo, tagli fra corpo e lingue, radici | dal contorno (`prepara.mjs`, `piano.mjs`) |

Le regole di Lorenzo sono uguali per tutti i disegni e stanno in `parametri.mjs`: nessuna imbastitura, nessun punto sotto
0,5 mm, colonne sulla punta della V unite fino a 1,5 mm, e le altre.

## La catena (`catena/`)

1. **Schema del corpo** (`piano.mjs`, `schema-v3.mjs`): il corpo a colonne, le lingue separate dove le rientranze arrivano al corpo, i pezzi a punti che legano una lingua all'altra senza tagli.
2. **Lingue** (`lingue-mie.mjs`): col modello del raso di Stilista misurato sui punti, sulla stessa griglia e con la stessa fase del corpo. Strada dalla radice alla punta, raso che torna. Nelle biforcazioni un ramo alla volta, e la colonna sulla punta della V si cuce intera al ritorno.
3. **Regole dalle correzioni a mano** (`regole.mjs`, `ordina.mjs`, `chiudi2.mjs`, `denti-fissa.mjs`, `accorcia.mjs`, `triangoli.mjs`, `stacco.mjs`, `regole8.mjs`, `regole9.mjs`): V a rombo, passaggi ordinati, denti a fine colonna, cunei, passaggi lontani dal bordo.
4. **Pulizia** (`ripulisci.mjs`, `chiudi-fessure.mjs`, `allunga.mjs`, `spezza.mjs`, `piccoli.mjs`, `verticali.mjs`, `tira.mjs`, `ritorno.mjs`): vertici e giri inutili, passaggi verticali a zig zag, fessure chiuse, colonne fino al contorno anche prima di un passaggio, punti di colonna non oltre il punto + 1,3 mm, niente punti sotto 0,5 mm, niente doppi in verticale, passaggi lunghi tirati dritti sotto il raso ancora da fare (ma non le colonne strette a un punto obliquo), niente ritorni lunghi sopra le colonne.
5. **Controlli** (`controlli.sh`): doppi (anche in vista e in verticale), punti piccoli, salti, contorno, vuoti, buchi, denti, passaggi lunghi, ritorni lunghi, e quanti passaggi stanno sotto il raso nello stesso posto (`passaggi.mjs`: la regola di Lorenzo è non più di 3), e i passaggi rimasti sopra il raso già cucito (`sopra.mjs`).

I nomi dei file dei dati (`primo-caso-…`) sono rimasti quelli del primo caso: i programmi li cercano così.

## Cosa vale e cosa no

- **Provata su due riempimenti** della stessa famiglia, corpo verticale con lingue ai lati e vuoti: quello a raso largo (0,5 mm) e quello a raso denso (0,303 mm). I risultati sono in `sapere/tool/assistenti-stilista.md`.
- **Lo schema del corpo** ragiona su un corpo verticale con lingue a destra e a sinistra, portato nel riferimento del primo caso. Se il gambo in cima o in fondo è più largo del corpo fra le rientranze, le sue colonne vanno col corpo e la lingua si stacca sul bordo del gambo. Un disegno di forma diversa ha bisogno di uno schema suo.
- **Le biforcazioni:** la scelta di quante colonne cucire di seguito si fa per lingua, non per biforcazione; dove una lingua ne ha due di tipo diverso può restare un salto.
- **Il DST** non ha fermature: è il file da guardare.

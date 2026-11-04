---
titolo: Gli assistenti su Stilista — tool che lavorano sui file di Stilista per l'industrializzazione e i ritocchi manuali
tipo: tool
tool: [assistenti-stilista]
data: 2026-11-04
---

Lorenzo, 2026-11-04: *«Sono appunto dei tools che lavoreranno direttamente su file di Stilista e che aiuteranno
principalmente nell'industrializzazione e nella gestione di ritocchi manuali.»* Non generano ricami: prendono un
documento di Stilista e lo correggono. Cosa si comanda oggi è in
[`stilista-cosa-si-comanda.md`](../codice/stilista-cosa-si-comanda.md).

**La sicurezza viene prima.** Di serie si lavora su una copia, si mostra cosa cambia prima e dopo, e l'originale resta
com'è. Un documento aperto di Lorenzo si tocca solo con un suo sì esplicito.

**Da decidere con Lorenzo:** gli altri assistenti, dove stanno questi tool e come si aprono da Stilista, se a lotti o sul
documento aperto, se chiedono conferma zona per zona o mostrano il risultato finale.

## L'elenco

| assistente | stato |
|---|---|
| **Doppi passaggi** | il primo, scelto da Lorenzo il 2026-11-04. Fase 1 di 3 fatta: la diagnosi (`apps/doppi-passaggi`). Non cambia ancora niente nel documento |

## Doppi passaggi

Lorenzo: *«Il primo tool deve risolvere una questione dannosa dei doppi passaggi nei riempimenti con i contorni
frastagliati. […] nel riempire a volte passa più volte nello stesso punto con linee dritte.»* Oggi: si entra in modifica
punti e si spostano i punti a mano. *«l'obiettivo comunque è avere alla fine un ricamo omogeneo, con punti posizionati al
punto giusto quelli visibili, e quelli coperti che si muovono a zig zag sotto il filo che poi passa per coprire.»*

| | |
|---|---|
| **A cosa serve** | togliere i tratti in cui il filo ripassa sulla stessa linea in un riempimento |
| **Cosa legge** | i punti cuciti in ordine, i parametri del riempimento |
| **Cosa cambia** | la posizione dei punti (zig zag), e toglie punti dove il filo può fare un'altra strada |
| **Come si controlla** | nessun doppio rimasto, ogni tratto spostato coperto da fili cuciti dopo, nessun punto oltre i limiti, nessun nuovo accumulo; poi l'occhio di Lorenzo |

| capacità | stato |
|---|---|
| leggere i punti (`GET /punti-cuciti`), i parametri (`GET /selezione.json`) | provato su tre file, fino a 140 oggetti e 344.557 punti. A pezzi da 20 oggetti ogni richiesta sta sotto 0,3 s |
| salvare e aprire una copia (`/salva-copia`, `/apri-copia`) | provato su altri file |
| riscrivere i punti di un riempimento (`POST /riscrivi-punti`) | provato su una base; **su un riempimento di queste dimensioni no**, va provato su una copia |
| l'oggetto riscritto resta com'è dopo salvataggio, riapertura e senza ricalcolo | non provato. Un ricalcolo cancella i ritocchi fatti a mano: vedi [`stilista-oggetto-manuale.md`](../codice/stilista-oggetto-manuale.md) |

### Le decisioni di Lorenzo (2026-11-04)

1. **Il doppio non si accetta mai.** *«Accettare il doppio mai, appunto sposto il primo dei due passaggi.»*
2. **Quale passaggio si sposta.** *«la scelta di quale spostare è sempre in base a come si muove il filo e a quale
   convenienza c'è. Il filo dovrebbe sempre ricamare dal verso complessivo del ricamo, ma soprattutto c'è da capire se il
   filo dopo poi riesce ad essere coperto da qualcosa. se non si può allora si sposta il primo.»*
3. **Lo zig zag sta sotto il filo che passa dopo.** *«spostare una delle due linee a lato in maniera a zig zag in modo poi
   da essere coperta dal filo successivo senza essere notato.»* L'allargamento dello zig zag nel file di prova non è voluto:
   *«l'ho fatto a mano»*.
4. **Quando si elimina.** *«Si elimina quando si capisce che facendo passare il filo in un'altra maniera si riesce a
   ricreare la stessa linea con i punti nel punto corretto.»*
5. **Il verso complessivo** vuol dire agganciarsi a un blocco più grande. *«nel globale cercare di non andare a ricamare una
   striscia unica ma agganciarla all'andamento di un blocco più grande.»*
6. **Quando non si riesce a coprire**, si cambia la strada. *«farlo passare da un'altra parte o anche modificare completamente
   quella parte di ricamo, inserire magari una riga in più dalla linea vicina ed evitare di tornarci dopo.»*
7. **Quanto deve essere coperto.** *«Il passaggio deve essere coperto interamente in teoria.»* Il 90% usato nella prova sotto è
   quindi troppo basso.

### La diagnosi, fase 1 (2026-11-04)

Lorenzo: *«si apri la sotto-chat e parti dalla diagnosi»*. Le tre fasi: 1 diagnosi, 2 strade a zig zag nei blocchi grandi, 3
riorganizzare una banda alla volta. La pagina è `apps/doppi-passaggi`, in «In sviluppo»: legge con le sole GET e non cambia niente.

**Le soglie non sono di Lorenzo.** Doppio: entro 8°, 0,15 mm, sovrapposti almeno 0,8 mm, almeno 2 punti in mezzo. Spostamento: oltre
12 mm non è filo. Non si guardano punti oltre 20 mm. Coperto: spostato di lato di 0,7 e di 1,6 mm, a tutte e due le distanze passa un
filo cucito dopo, entro 0,3 mm; si guardano i due lati e vale il migliore. Stesso foro: entro 0,05 mm. Fili contati in 2 mm.

**Misurato sui tre file**, con quelle soglie. *Primo 100%* e *secondo 100%* sono i mm di doppio con quel passaggio coperto del tutto;
*nessuno* i mm con nessuno dei due al 100%.

| caso | filo | doppi | andata e ritorno | stesso verso | primo 100% | secondo 100% | nessuno | fili in 2 mm, massimo |
|---|---|---|---|---|---|---|---|---|
| primo caso, originale | 109,2 m | 4.801 mm | 3.605 | 1.196 | 3.175 | 3.148 | 1.627 | 12 |
| primo caso, ritocco a mano | 109,3 m | 4.222 mm | 3.046 | 1.176 | 2.595 | 2.568 | 1.627 | 12 |
| blocco grande, prima | 569,6 m | 13.244 mm | 10.105 | 3.139 | 9.239 | 7.792 | 4.002 | 21 |
| blocco grande, produzione | 526,3 m | 5.215 mm | 4.429 | 787 | 3.789 | 3.627 | 1.422 | 16 |
| animalier, prima | 226,5 m | 19.982 mm | 16.511 | 3.472 | 9.401 | 8.395 | 10.573 | 10 |
| animalier, produzione | 212,8 m | 1.503 mm | 1.426 | 77 | 104 | 87 | 1.397 | 10 |

I doppi e il filo coincidono, arrotondati, con i conti delle prime misure qui sopra (per l'animalier di produzione 217 + 1.286 mm).
Letti dal vivo dalla pagina danno gli stessi numeri.

- **Il ritocco a mano sul primo caso** toglie 579 mm di doppi; i 1.627 mm con nessuno dei due passaggi coperto del tutto restano uguali.
- **Il 43% di prima e lo 0% di ora sono la stessa andata e ritorno** (punti 30.972–31.242, 429 mm qui). Il 43% veniva dalla prova della regola, che provava più zig zag e sceglieva il migliore; qui la misura è una sola, di lato a 0,7 e 1,6 mm.
- **La riga del primo caso coi 3 passaggi** (6.583, 11.142, 11.252 nelle prime misure) qui ne ha 4: si aggiunge un tratto corto di 6 punti, 8.816–8.822.
- **Con 2 punti in mezzo, il filo che torna indietro al punto dopo non conta**, e neppure il punto della svolta di un'andata e ritorno. Con la soglia a 0 i mm salgono: primo caso 4.801 → 5.286 e 4.222 → 4.699, blocco grande 13.244 → 15.449 e 5.215 → 6.747, animalier 19.982 → 21.692 e 1.503 → 2.291. I doppi diventano molti di più e corti: sul primo caso da 109 a 303. Con la soglia a 1 il primo caso dà 4.810.
- **I fili fra un oggetto e l'altro** si contano come filo se sono sotto 12 mm: come negli script. Nei doppi pesano al più 3 mm. Se sono tagliati o no, dai punti non si sa.

**Trappola del plugin.** `GET /selezione.json` numera `index` dentro la risposta, non nel documento, e senza `?oggetti=` dà gli oggetti
nell'ordine della selezione. Per cucirli nell'ordine giusto la pagina legge l'elenco del documento e riconosce lì i selezionati
da ago, numero di punti e riquadri. La lettura della selezione è **provata solo con un finto plugin**: nei tre file di Lorenzo non c'era
niente di selezionato, e la selezione in Stilista non si tocca da qui.

**Da chiedere a Lorenzo**, oltre a quello segnato sopra:

- I punti col tag `33554432` sono le fermature? Oggi non contano come doppi per questa ipotesi.
- Coperto «interamente»: 0,7 e 1,6 mm di lato ed entro 0,3 mm vanno bene come misura? Gli zig zag di produzione sono molto più larghi, 7,7 mm di mediana.
- Il filo che torna indietro al punto subito dopo è un doppio da contare? Conta parecchio: vedi i numeri sopra.

### Cosa si è fatto in produzione (misurato il 2026-11-04)

Due file di Lorenzo, ognuno con una prima versione e quella messa in produzione, affiancate. I file non sono nel repo. Sono più
di un ricalcolo: oggetti riorganizzati e in gran parte a punti manuali.

Il conteggio qui conta anche il filo che torna indietro subito (gap 2). Le cifre del primo caso, più sotto, usano ancora gap 30 e
sono più basse: col gap 2 l'originale ha 4.801 mm (4,40%) e il ritocco a mano 4.222 mm (3,86%).

| file | versione | filo | doppi |
|---|---|---|---|
| blocco grande con isole | prima | 570 m | 13.244 mm (2,32%) |
| | produzione | 526 m | 5.215 mm (0,99%) |
| strisce e bande (animalier) | prima | 227 m | 19.982 mm (8,82%) |
| | produzione | 213 m | 217 mm (0,10%) dentro la forma, più 1.286 mm su una cornice fuori dalla forma |

**Strada 1, blocco grande: le strade diventano oggetti a sé.** 38 oggetti, 6.311 mm in tutto, cuciti prima delle righe che li coprono.

- 35 sono zig zag **lenti**: larghezza mediana 7,7 mm (fra 3,5 e 15,7), cambio di verso ogni ~10 mm, punto 2,36 mm contro i 3,37 delle
  righe, filo più lungo del 9%. Coperti al 99,1%, il peggiore all'87%. Lo zig zag provato a mano sul primo caso alterna invece a ogni
  punto, largo ~1,5 mm.
- 3 sono dritti col punto delle righe, coperti almeno al 97%: la strada fa da riga. **Da confermare** con Lorenzo: è la sua «riga in più».
- Restano 5.215 mm di doppi, soprattutto dentro le righe: per esempio 240 mm di andata e ritorno sugli stessi fori.
  **Da chiedere a Lorenzo** se sono sfuggiti o accettati.

**Strada 2, animalier: una banda alla volta.** Non c'è più una strada lungo la striscia.

- Righe verticali invece che orizzontali, e ogni banda è un oggetto suo.
- Ogni banda ha 5 punti col tag `33554432` all'inizio e 5 alla fine, da 1,09 mm: **per ipotesi le fermature**, da confermare.
- La striscia centrale è cucita per ultima, a punti manuali (32.444 punti).
- Il prezzo sono gli spostamenti: 74 passaggi fra oggetti, mediana 14,6 mm, 46 oltre 12 mm. In parte passano da una cornice fuori dalla
  forma. **Da chiedere** a cosa serve la cornice e se quegli spostamenti sono tagliati.

### Cosa si è misurato sul primo caso (2026-11-04)

Un riempimento di prova di Lorenzo, 291 × 755 mm, 36.634 punti, righe a 0,5 mm, punto 3,2 mm: una striscia centrale lunga
755 mm con bande ai lati. Due copie: l'originale e una ritoccata a mano. Il file non è nel repo. **Un caso solo**: quello
che segue non è ancora una regola generale.

Con «doppio» si è inteso due fili quasi paralleli (entro 8°), a meno di 0,15 mm, sovrapposti per almeno 0,8 mm, lontani almeno
30 punti nella sequenza. **Soglie scelte da chi ha misurato, non da Lorenzo.**

- **Il ritocco a mano:** 124 punti spostati, nessuno tolto né aggiunto. I doppi scendono da 3.982 a 3.470 mm su 109 m di filo.
- **Dove sono:** 3.925 mm su 3.982 nella striscia centrale. Il filo la percorre più volte per passare da una banda all'altra.
  Fuori: 11 tratti, 57 mm. In questo caso i contorni frastagliati non sono la causa principale.
- **Stessi fori:** l'89% dei punti del secondo passaggio coincide con quelli del primo (media pesata sulla lunghezza).
- **Lo zig zag a mano** (103 punti): 98,9% dei tratti coperto da fili cuciti dopo, entro 0,3 mm. Punto mediano 3,57 mm, avanza di
  circa 3,2 mm a punto. Nella parte regolare oscilla fra circa +0,7 e +2,1 mm dalla riga.

**La prova della regola, solo al calcolatore, niente in Stilista.** Su ogni linea resta dritto un passaggio, quello che non si
può coprire; gli altri vanno a zig zag con lo stesso numero di punti, se almeno il 90% è coperto da fili cuciti dopo. I doppi
scendono da 3.982 a 1.267 mm, e nessun punto oltre 6,5 mm. Ma:

- **651 mm sono doppi nuovi fra zig zag**: partono tutti con la stessa fase e cadono uno sull'altro. Gli zig zag vanno sfalsati.
- **Spostare non toglie filo.** A y = 520 mm la striscia ha 21 fili su 12 file; in 2 mm ce ne stanno fino a 8, che diventano 9 con
  gli zig zag, contro i 4 di una riga ogni 0,5 mm. Non è stato deciso se serve un limite.
- **597 mm restano fermi.** 384 mm sono un'unica andata e ritorno lungo una riga di 430 mm, verso la fine del ricamo: dopo non
  passa quasi più niente (43% di copertura). Né il primo né il secondo passaggio si coprono. Altri 170 mm stanno su una riga
  accanto, coperti all'85–88%, appena sotto la soglia. La risposta di Lorenzo per questi casi manca.
- **Un punto** esce sotto 1 mm, il minimo del riempimento (`PIFillMinStitchLength`). L'originale non ne ha.
- **12 doppi sono di un punto solo**: uno zig zag con lo stesso numero di punti non li muove. Vanno trattati a parte.

**Non ancora misurato:** gli altri file, le eliminazioni (nel file di prova non ce ne sono), come il filo si vede davvero una
volta cucito.

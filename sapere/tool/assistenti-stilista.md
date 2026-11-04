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
| **Doppi passaggi** | il primo, scelto da Lorenzo il 2026-11-04. In definizione: nessun codice |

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
| leggere i punti (`GET /punti-cuciti`), i parametri (`GET /selezione.json`) | provato su questo caso: 2 oggetti da 36.634 punti |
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

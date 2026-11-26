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
12 mm non è filo. Non si guardano punti oltre 20 mm. Stesso foro: entro 0,05 mm. Fili contati in 2 mm.

**Coperto: si prova lo zig zag di produzione.** Lorenzo: *«usa i dati della produzione per essere più preciso con lo zig zag»*. Sul passaggio si
prova uno zig zag con la forma mediana delle strade del blocco grande, e si conta quanto ne ha sopra, entro 0,3 mm, un filo cucito dopo la fine del
passaggio. Si provano i due lati e due fasi opposte, e vale il meglio. Le due estremità, dove la strada si riattacca alla linea, non si guardano.

| misurato sui 35 zig zag di produzione | 5% | mediana | 95% |
|---|---|---|---|
| punto di svolta basso, mm dalla linea | -2,1 | 1,7 | 5,7 |
| punto di svolta alto, mm dalla linea | 0,9 | 4,3 | 12,3 |
| avanti per gamba, mm | 4,6 | 7,8 | 17,0 |
| di lato per gamba, mm | 1,6 | 3,1 | 6,5 |
| punti per gamba | 2 | 4 | 7 |

28 zig zag su 35 stanno da un lato solo della linea che unisce il loro inizio e la loro fine; 7 la attraversano. Usare le mediane è una scelta di chi ha
misurato: una strada vera si adatta al posto che trova, e la pagina non lo fa. I tre valori si cambiano dalla pagina.

**La controprova:** le 38 strade vere, 6.311 mm, con la stessa misura sono coperte al 98,9% e 30 su 38 al 100%; la peggiore all'83,3%, 313 mm. Sono le stesse
strade dei 99,1% e 87% qui sotto, che avevano un'altra griglia.

**Misurato sui tre file**, con quelle soglie. *Primo 100%* e *secondo 100%* sono i mm di doppio con quel passaggio coperto del tutto;
*nessuno* i mm con nessuno dei due al 100%.

| caso | filo | doppi | andata e ritorno | stesso verso | primo 100% | secondo 100% | nessuno | fili in 2 mm, massimo |
|---|---|---|---|---|---|---|---|---|
| primo caso, originale | 109,2 m | 4.801 mm | 3.605 | 1.196 | 2.117 | 2.102 | 2.684 | 12 |
| primo caso, ritocco a mano | 109,3 m | 4.222 mm | 3.046 | 1.176 | 1.538 | 1.523 | 2.684 | 12 |
| blocco grande, prima | 569,6 m | 13.244 mm | 10.105 | 3.139 | 8.051 | 6.940 | 4.894 | 21 |
| blocco grande, produzione | 526,3 m | 5.215 mm | 4.429 | 787 | 3.481 | 3.182 | 1.720 | 16 |
| animalier, prima | 226,5 m | 19.982 mm | 16.511 | 3.472 | 6.824 | 6.210 | 13.037 | 10 |
| animalier, produzione | 212,8 m | 1.503 mm | 1.426 | 77 | 102 | 77 | 1.397 | 10 |

I doppi e il filo coincidono, arrotondati, con i conti delle prime misure qui sopra (per l'animalier di produzione 217 + 1.286 mm).
Letti dal vivo dalla pagina danno gli stessi numeri.

- **Il ritocco a mano sul primo caso** toglie 579 mm di doppi; i 2.684 mm con nessuno dei due passaggi coperto del tutto restano uguali.
- **Il 43% di prima e lo 0% di ora sono la stessa andata e ritorno** (punti 30.972–31.242, 429 mm qui). Il 43% veniva dalla prova della regola, che provava zig zag più stretti, vicini alla linea; quello di produzione sta più lontano, dove dopo non passa niente.
- **La riga del primo caso coi 3 passaggi** (6.583, 11.142, 11.252 nelle prime misure) qui ne ha 4: si aggiunge un tratto corto di 6 punti, 8.816–8.822.
- **Il ritorno al punto subito dopo non conta.** Lorenzo: *«no, il ritorno al punto subito dopo non contarlo»*. Con 2 punti in mezzo resta fuori anche il punto della svolta di un'andata e ritorno. Con la soglia a 0 i mm salgono: primo caso 4.801 → 5.286 e 4.222 → 4.699, blocco grande 13.244 → 15.449 e 5.215 → 6.747, animalier 19.982 → 21.692 e 1.503 → 2.291. I doppi diventano molti di più e corti: sul primo caso da 109 a 303. Con la soglia a 1 il primo caso dà 4.810.
- **I fili fra un oggetto e l'altro** si contano come filo se sono sotto 12 mm: come negli script. Nei doppi pesano al più 3 mm. Se sono tagliati o no, dai punti non si sa.

**Trappola del plugin.** `GET /selezione.json` numera `index` dentro la risposta, non nel documento, e senza `?oggetti=` dà gli oggetti
nell'ordine della selezione. Per cucirli nell'ordine giusto la pagina legge l'elenco del documento e riconosce lì i selezionati
da ago, numero di punti e riquadri. La lettura della selezione è provata dal vivo con **un** oggetto selezionato da Lorenzo; con più
oggetti in ordine sparso, solo con un finto plugin.


### Le prove con Lorenzo (dal 2026-11-04)

Lorenzo: *«Iniziamo a fare delle prove. Tu suggerisci come sposteresti o aggiusteresti per evitare il doppio passaggio, io convalido o faccio a mano delle correzioni e tu valuti le correzioni»*. La proposta non va in Stilista: i punti li sposta lui.

**La regola della proposta** (`proposta.ts`). Viene dalla decisione 2: si sposta il secondo se riesce a essere coperto al 100%, altrimenti il primo; se non si copre nessuno dei due si dice, e la scelta è sua. I punti in mezzo al passaggio vanno sullo zig zag, gli estremi restano e lo stesso numero di punti, come nel suo ritocco. Si prova prima lo zig zag delle soglie, poi quelli al primo e al terzo quarto delle strade di produzione (da 0,7 a 3,6 e da 3,2 a 6,9 mm), sui due lati. Scelta di chi ha misurato. Il «verso complessivo» della decisione 2 non si guarda ancora.

**La valutazione provata sul suo ritocco del primo caso:** 124 punti spostati, nessuno aggiunto né tolto, negli stessi 5 gruppi misurati a mano; doppi da 4.801 a 4.222 mm, 4 mm di doppi nuovi, nessun punto fuori limite, fili in 2 mm al massimo sempre 12.

| punti | quanti | mosso al più | coperti |
|---|---|---|---|
| 2–16 | 15 | 2,04 mm | 93,8% |
| 6.484–6.486 | 3 | 2,96 mm | 100% |
| 6.583–6.584 | 2 | 0,98 mm | 45,8% |
| 11.236–11.338 | 103 | 4,11 mm | 98,7% |
| 14.437 | 1 | 0,01 mm | 8,3% |

**Spezzare il ricamo: un'idea di Lorenzo, misurata sul primo caso e non ancora provata.** *«come succede spesso il ricamo venga spezzato. e viene spezzato in modo che prima fa tutte la lingue di sinistra, poi fa il corpo centrale con un raso bello pulito, poi fa le lingue di destra. Ovviamente il centro deve lasciare lo spazio ai passaggi delle lingue di destra che appunto non potranno essere ricoperte e quindi saranno ricamo a vista vero»*.

Oggi il primo caso ha già quell'ordine di massima: sinistra fino al punto 17.689, solo centro fino al 19.895, poi destra fino al 36.483. Il filo passa da un lato all'altro una volta. La differenza è che le lingue si raggiungono facendo strada nel centro (zona a ±14 mm dall'asse x = 211,5):

| fase | filo nel centro | doppi con tutti e due i passaggi in fase | |
|---|---|---|---|
| lingue di sinistra | 12,2 m | 2.008 mm | |
| solo centro | 7,0 m | 675 mm | più 759 mm col secondo passaggio nella fase dopo |
| lingue di destra | 8,8 m | 1.330 mm | |

Le lingue, contate a 20 mm dall'asse: 16 a sinistra e 14 a destra. Fra una lingua di destra e l'altra ci sono 363 mm di vuoto, di cui 231 mm in un pezzo solo (y da 360 a 591), dove non ci sono lingue da nessun lato.

Lorenzo (2026-11-04), alle tre domande: il filo a vista è l'ultima riga del corpo centrale, con lo stesso punto e allineata alle sue righe; dalla lingua si esce con una strada sotto verso la punta e le righe a tornare; il tratto senza lingue resta a vista. **La strada sotto c'è già**: nel primo caso ogni lingua va alla punta con punti da circa 3 mm lungo la lingua e torna a raso fino al centro.

**La prova al calcolatore sul primo caso** (non in Stilista): le lingue restano punto per punto, il corpo centrale si rifà. Sinistra dall'alto in basso con la prima riga del corpo che le collega, poi il raso col punto a 3,2 mm e sfasamento 70%, poi destra con l'ultima riga. Misurato sul risultato: doppi da 4.801 a 556 mm, 125 tratti, il più lungo 22,4 mm; filo da 109,2 a 106,2 m; fili in 2 mm al massimo da 12 a 9; punti da 36.634 a 35.602, nessuno sotto 1 mm né oltre 6,5 mm. Fra una lingua e l'altra la prima riga fa 610 mm e l'ultima 481 mm. **Non è ancora pulito:** nel raso restano 58 spostamenti, 963 mm in tutto, alcuni di traverso sul corpo centrale. La superficie ricamata resta quasi la stessa: su 55.483 celle da 1 mm se ne perdono 32. Il programma della prova non è nel repo.

**Il giudizio di Lorenzo sulla prova (2026-11-04): non va.** *«i passaggi delle lingue di sinistra, che deovrebbero dove poi passa il raso in seguito muoverso in obliquo e non in verticale»*; *«il corpo centrale che è staccato dovrebbe lavorare semplicemente da sinistra a destra»*. E la strada nuova che propone: *«se provassi proprio a spezzare le aree? Cioè ricostruire l'oggetto su stilista in modo che possa lavorare meglio?»*.

**Spezzare le aree: cosa dicono i dati del primo caso, non ancora provato.** Il contorno è un anello solo da 32.576 punti, senza fori. Tagliato a x = 207 e x = 222 mm dà 22 tratti pieni per lato, cioè 22 lingue a sinistra, 22 a destra e il corpo centrale: 45 aree. Sono più delle lingue contate a 20 mm dall'asse, perché lì alcune si uniscono. Le strade già scritte nel plugin ci sono tutte: `POST /riempimenti` fa copie del riempimento selezionato con ingresso, uscita e ordine; `POST /punti` fa i passaggi come oggetti a punti fissi. Non è provato su forme così lunghe e strette. Un ricalcolo rifà i passaggi a punti fissi ([`stilista-oggetto-manuale.md`](../codice/stilista-oggetto-manuale.md)).

**La prima prova delle aree, su una copia in Stilista (2026-11-04).** Lorenzo: *«sì, lavora sulla copia; intendevo le lingue di destra»*. Copie del suo riempimento fatte con `POST /riempimenti`, due giri, memoria della finestra sotto 0,4 GB. Cosa si è misurato:

| area | punti | filo | doppi | cosa fa il filo |
|---|---|---|---|---|
| lingue di destra (2) | 751 e 742 | 2,2 m l'una | 0 | esce dal lato del centro, strada fino alla punta, raso che torna al centro: quello che si voleva. Ingresso e uscita chiesti risultano scambiati |
| lingue di sinistra (2) | 698 e 669 | 2,0–2,1 m l'una | 3 mm e 0 | parte dalla punta, strada fino al centro, raso fino alla punta: **finisce lontano dal centro**. Ingresso e uscita chiesti ignorati (oltre 125 mm). Con l'orientamento a 270 invece che a 90 non cambia niente |
| corpo centrale con le rientranze | 7.297 | 22,8 m | 5.018 mm | le rientranze spezzano le righe e Stilista rifà le strade |
| striscia dritta, x da 212,1 a 217,3 (11 righe) | 2.126 | 6,8 m | 54 mm | righe intere, ma **da destra a sinistra**: ingresso e uscita chiesti ignorati |

Il verso non è un parametro. Lorenzo ha spostato a mano ingresso e uscita di una lingua di sinistra verso il centro, e il filo fa come a destra: dal centro alla punta con la strada, ritorno a raso al centro, 1,97 m e nessun doppio. Il plugin scriveva altri due valori: vedi [`stilista-ingresso-uscita.md`](../codice/stilista-ingresso-uscita.md).

**Col plugin corretto, senza toccare niente a mano (stessa copia, 2026-11-04):**

| area | punti | filo | doppi | dove parte e finisce |
|---|---|---|---|---|
| lingue di sinistra (2) | 698 e 669 | 2,09 e 1,97 m | 0 | sul taglio verso il centro, entrambe le estremità |
| lingue di destra (2) | 751 e 742 | 2,24 e 2,21 m | 0 | sul taglio verso il centro, entrambe le estremità |
| striscia dritta, in basso a sinistra → in alto a destra | 2.597 | 8,30 m | 294 mm | **da sinistra a destra, una colonna dopo l'altra**. I 294 mm sono l'ultima colonna, più corta perché il mio contorno stringe in basso: va raddrizzato |
| striscia, in alto a sinistra → in basso a destra | 3.069 | 9,81 m | 2.099 mm | le colonne sono dispari: dall'alto non si può finire in basso senza ripassare |

Il numero delle colonne conta: con colonne dispari l'uscita sta dall'altra parte, in alto o in basso, rispetto all'ingresso. Ogni `POST /riempimenti` col modello col lucchetto fa uscire in Stilista la domanda se togliere il lucchetto: finché non si risponde, la richiesta aspetta. I passaggi di `POST /punti` sono usciti con l'ago 1, non con quello del modello: va passato `ago`.

**Tutto il primo caso spezzato in aree, su una copia in Stilista (2026-11-05).** Lorenzo: *«sì, va bene questa divisione, costruisci tutto»*. 51 riempimenti di Stilista, copie del suo, con ingresso e uscita veri: sinistra dall'alto in basso, corpo centrale da sinistra a destra, destra dal basso in alto. 28 secondi, memoria della finestra sotto 0,8 GB.

| | originale | 51 aree |
|---|---|---|
| doppi | 4.801 mm in 109 tratti | **621 mm** in 58, il più lungo 108,8 mm |
| filo | 109,2 m | 110,6 m |
| fili in 2 mm, al massimo | 12 | 7 |
| punti | 36.634 | 37.089 |
| salti fra un'area e la successiva | | 50, il più lungo 1,3 mm: i passaggi obliqui e a vista non sono serviti |

- **Il corpo centrale ha 0 doppi**, 4,53 m di filo, ma è **largo 2,8 mm** (x da 213,6 a 216,4), non i 5 mm di cui si era parlato. Con 5,25 mm faceva 1.547 mm di doppi: due rientranze profonde, a y 722 e a y 705–726, spezzano le colonne e Stilista ci ritorna sopra. **Da decidere con Lorenzo.**
- **I 621 mm rimasti** non sono ancora guardati uno a uno. I più lunghi stanno nelle fasce laterali lunghe, fra y 405 e 575.
- **Non è ancora provato:** il risultato in macchina, e i tagli fra le aree: oggi le lingue arrivano sopra le righe della striscia per 0,5 mm, scelta di chi ha misurato.
- **`/punti` toglie la selezione**, e `/riempimenti` la vuole: i passaggi a punti vanno creati dopo le aree. **Il lucchetto:** `POST /ricalcola?sblocca=1` lo toglie al modello, e le copie non chiedono più niente, ma sui riempimenti col contorno da 32.576 punti è fallito e li ha lasciati a 0 punti: mai sui documenti veri.

**Le 51 aree non vanno, il giudizio di Lorenzo (2026-11-05).** *«no a me così non convince»*: dove due lingue si toccano sopra e sotto il ricamo viene male e il raso non è compatto; il corpo deve essere molto più grande. Indica come esempio il secondo ago del suo file `-v3`. Lì, misurato: colonne intere per circa 7 mm e colonne interrotte ai lati, circa 10 mm in tutto, con un oggetto a punti che cuce le colonne intere da sinistra a destra, e oggetti a punti ai lati che cuciono le lingue insieme ai pezzi di colonna vicini. Poi Lorenzo lascia a me la scelta: *«ti ricordo che l'obiettivo di questo tools è eliminare i passaggi doppi»*.

**La divisione che ne viene, calcolata fuori da Stilista (2026-11-05). In Stilista non è ancora stata provata.** Corpo largo 10,7 mm, tagliato dove ogni rientranza ci arriva, così le lingue restano separate. Ordine: ogni lingua continua nel suo dente, i denti confluiscono verso il centro, prima tutta la sinistra e poi tutta la destra; per ultime le 6 colonne intere, da sinistra a destra. A differenza di quanto detto all'inizio, anche la destra viene prima del centro: così non restano passaggi a vista fra le lingue.

| | originale | calcolata |
|---|---|---|
| doppi | 4.801 mm in 109 tratti | **108 mm** in 44, il più lungo 8,4 mm |
| filo | 109,2 m | 111,8 m |
| fili in 2 mm, al massimo | 12 | 10 |
| punti | 36.634 | 37.961 |

- **Le lingue sono simulate:** strada verso la punta e ritorno a raso, come le fa Stilista nella prova, ma non sono i suoi punti. Saltano da un ramo all'altro di una lingua, e 3.400 celle su 55.483 dell'originale restano scoperte, quasi tutte fuori dal corpo. I numeri veri si avranno solo costruendole in Stilista.
- **I salti costano:** 5,33 m di filo, 167 salti, tutti da passare sotto il raso. Regole usate: almeno 12 gradi dalle colonne, dentro il disegno, solo su colonne non ancora cucite, mai sopra un altro salto. Sono rimasti 0,49 m senza un punto cucito dopo entro 0,3 mm, il tratto più lungo 4,4 mm: da guardare, e non è ancora provato in macchina.
- **Il corpo a punti fissi non si ricalcola:** se cambia la grafica si rifà il calcolo. 46 pezzi a punti, 19 m di filo.
- **Da imparare per il tool:** contare solo i doppi non basta. Una versione aveva pochi doppi ma il 14,5% dei salti sopra colonne già cucite, cioè a vista. Serve anche questa misura.
- **`/ricalcola?sblocca=1`** resta da non usare sui documenti veri. Il programma non è nel repo.

**I salti nascosti sotto il corpo non vanno, il confronto col v3 (2026-11-05).** Lorenzo sulla divisione qui sopra: *«si creano tanti malloppi sotto e non è un buon lavoro»*. Il metro è il suo `-v3`, secondo ago, che secondo Lorenzo è andato in produzione. Misure nella zona del corpo, 11 mm:

| | v3, senza cornice | salti nascosti | spostamenti fra gli oggetti |
|---|---|---|---|
| doppi | 217 mm in 57 | 108 mm in 44 | 90 mm in 33 |
| filo che non è colonna | 0,53 m, 4% | 5,33 m, 27% | 0,53 m, 4% |
| il tratto più lungo | 7 mm | 495 mm | 7 mm |
| filo per mm², al 90% | 2,2 | 3,9 | 2,0 |
| fili in 2 mm, al massimo | 10 | 10 | 7 |
| spostamenti oltre 2 mm | 50 | 0 | 133 |

- **Il v3 è più grande:** 208,7 m di filo senza cornice contro circa 109 m, i confronti valgono sulle percentuali.
- **«Fili in 2 mm» si calcola solo sui doppi:** con 0 doppi dà 0. Non è una misura di tutto il ricamo.
- **I 1.503 mm del v3 nella tabella di riferimento:** togliendo i 10 oggetti di cornice (tipi 4 e 6) restano i 217 mm.
- **Regola per il tool:** i doppi da soli premiano la soluzione sbagliata. La misura deve contare insieme doppi, filo che non è colonna e spostamenti.
- **La colonna «spostamenti» è da scartare.** Lorenzo: *«il v3 non ha tagli. il corpo centrale è completamente attacato. solo le lungue staccate hanno il taglio e va bene»*.

**Come fa il v3, letto punto per punto (2026-11-05).** Le lingue staccate sono riempimenti con fermature e taglio. Il resto è attaccato e senza tagli: la strada parte dal bordo del corpo e arriva alla punta, 150–180 mm sotto il raso; il raso torna fino al bordo; per passare alla lingua dopo il filo scende lungo il bordo cucendo una colonna, che è già ricamo. Oggetto 118: lingue di sinistra, corpo da sinistra a destra, lingue di destra.

**Lo stesso schema col bordo dritto: scartato (2026-11-05).** Riempiva 852 mm² di disegno, quindi il suo «0 doppi» non vale. Lorenzo: *«aspetta, ma così hai modificato il disegno. questo è molto grave»*. Regola in [`decisioni/doppi-il-disegno-non-si-tocca.md`](../decisioni/doppi-il-disegno-non-si-tocca.md). Resta valido solo il controllo della misura: ricucendo apposta 642 mm ne vede 642. Lo schema del v3 sul contorno vero del primo caso non è ancora misurato.

**La versione ad anello è bocciata da Lorenzo (2026-11-05):** filo a vista. La tabella qui sotto resta come misura di una strada scartata. **Sul contorno esatto, prima versione ad anello (2026-11-05). In Stilista non è costruita, le lingue sono simulate.** Lorenzo: *«sì, vai avanti tenendo il contorno esatto»*.

- **Il controllo del disegno viene prima dei numeri:** nessun filo oltre 0,5 mm fuori dal contorno vero, nessuna zona scoperta. È provato: boccia il bordo dritto (circa 0,95 m oltre 0,5 mm fuori) e un primo tentativo con pezzi non cuciti (9.110 mm² scoperti sulle lingue). L'originale, misurato allo stesso modo, ha 1.292 mm² senza filo entro 0,5 mm: quindi è un confronto, non una garanzia. Per ora è uno script, non è nella pagina.
- **Come è fatto:** ogni capo di colonna si unisce al capo vicino lungo il contorno, le lingue stanno su queste unioni e la strada fa da ponte; gli anelli che restano si fondono sul contorno, e in 8 punti interrompendo due colonne affiancate per 1 mm. Poi sinistra, le 6 colonne intere da sinistra a destra, destra.

| | originale | v3, senza cornice | contorno esatto |
|---|---|---|---|
| doppi | 4.801 mm in 109 | 217 mm in 57 | **28 mm** in 19, il più lungo 3,2 mm |
| filo | 109,2 m | 208,7 m | 108,7 m |
| tagli nel corpo | 0 | 0 | 0 |
| filo che non è colonna, nel corpo | 1,07 m, 5% | 0,53 m, 4% | **2,29 m, 14%** |
| tratti non colonna oltre 5 mm | 31 | 9 | 153 |
| filo per mm², al 90% e al 99% | 4,0 e 5,0 | 2,2 e 3,3 | 3,0 e 4,1 |

- **Non è ancora all'altezza del v3:** 0,87 m di filo non colonna non hanno niente di cucito sopra entro 0,3 mm, il tratto più lungo 14,9 mm. È il suo difetto principale.
- **Strade scartate sullo stesso contorno:** dall'esterno verso l'interno, 3,53 m e 19% con l'ordine migliore trovato; il più vicino fra i pezzi pronti, 5,23 m e 27%.
- **Le lingue:** i rami sono spezzati per misurare, quindi 355 mm di salti escono ancora dal contorno. I numeri veri si avranno solo con le lingue di Stilista.

**Sul contorno esatto, dall'esterno verso l'interno (2026-11-05). In Stilista non è costruita, le lingue sono simulate.** Ogni pezzo di colonna si cuce dopo quelli che ci confluiscono; per ogni pezzo si sceglie da che parte entrare, così da tornare indietro il meno possibile. Le colonne sono spostate di 0,2 mm rispetto all'originale, passo uguale: il numero di colonne di ogni pezzo cambia, e con esso i ritorni, da 2.588 a 2.058 mm nel conto preliminare.

| | v3, senza cornice | anello, bocciata | esterno verso interno |
|---|---|---|---|
| doppi | 217 mm in 57 | 28 mm in 19 | **47 mm** in 17 |
| tratti scoperti nel corpo: 4–8 mm / oltre 8 mm | 14 / 0 | 54 / 10 | **4 / 0** |
| il tratto scoperto più lungo | 5,7 mm | 14,9 mm | **4,1 mm** |
| colonna cucita con la vicina esterna da fare, il tratto più lungo | non misurato | 617 mm | **14 mm** |
| filo che non è colonna, nel corpo | 0,53 m, 4% | 2,29 m, 14% | **3,68 m, 21%** |
| il salto più lungo | 7 mm | 47 mm | **639 mm** |
| filo per mm², al 90% e al 99% | 2,2 e 3,3 | 3,0 e 4,1 | 3,1 e 4,1 |

- **Controllo del contorno:** nel corpo nessun filo oltre 0,5 mm fuori, al massimo 0,34 mm, 0,6 mm² scoperti.
- **Il difetto:** troppo filo nascosto sotto il raso, in 154 salti, 36 oltre i 15 mm. Sono i «malloppi» bocciati da Lorenzo a 5,33 m: qui sono meno, ma non è il livello del v3.
- **La causa misurata:** quando un pezzo ha colonne dispari il filo finisce dalla parte sbagliata e deve tornare indietro. Sul primo caso ce ne sono 23. **Correzione:** avevo attribuito la differenza col v3 alle rientranze del disegno. La misura sotto non lo conferma: la causa principale è il modo di cucire.
- **Non provato:** cucire colonne a tratti per evitare i ritorni. Conto preliminare, nessuna misura.

**Quanto è coperto il v3, come e perché (2026-11-05, misurato, senza cornice).** Lorenzo sulla mia sequenza: *«lavora prima a caso da sotto poi torna su poi riscende (le lungue) cos' si creano un sacco di passaggi innecessari»*.

- **Quanto:** le strade (almeno 15 mm, inclinate oltre 25 gradi) sono circa il 5–6% del filo: 11,72 m su 208,6, l'originale 6,4%, la mia 7,5%. Contando solo quelle di almeno 15 mm consecutivi a oltre 25 gradi e con la lettura per tratti lunghi, 94 strade e 9,63 m: **coperte dal cucito dopo al 99,7% entro 0,55 mm, al 100% entro 0,8 mm.**
- **Dove:** dentro le lingue. Nel corpo il v3 ne ha 0,07 m, l'originale 0,13 m, la mia 2,01 m. Il totale è simile: la differenza è il posto.
- **Come:** dalla base alla punta, a 78 gradi dalle colonne, punto di 3,1 mm; il raso torna subito indietro e le ricopre. L'ultima colonna del raso, a x 357,5 nell'oggetto 112, continua oltre l'altezza della lingua fino alla base della successiva, dove parte subito la strada dopo. Quella colonna è lunga in mediana 13,4 mm. La colonna di viaggio non è sempre alla stessa x: 357,5, 357,4, 355,4.
- **I pezzi interrotti:** nelle colonne fra x 355 e 357 ci sono più righe che pezzi: 29 righe a x 356 contro circa 20 pezzi. Il raso di ogni lingua si ferma alla propria altezza anche dove il disegno è continuo, per 1–2 mm. Sul primo caso avevo tagliato a x 213,6, e Lorenzo ha bocciato quei contatti. Quanto contatto sia accettabile non è stabilito.
- **Il disegno non è la spiegazione:** colonne interrotte, da 24 pezzi a 1 in 2,5 mm nel v3, da 27 a 1 in 3 mm nel primo caso.

**Lo schema del v3 sul contorno esatto (2026-11-05). In Stilista non è costruito, le lingue sono simulate.** Lorenzo sui contatti da 1–2 mm: *«sì, come il v3, procedi»*.

- **Come è cucito:** i bordi a x 211,1 e 218,1, 7 mm. Sinistra dall'alto in basso: strada dal bordo alla punta, raso di ritorno, l'ultima colonna porta alla lingua dopo. I piccoli pezzi che spuntano dal bordo dove non ci sono lingue (8 gruppi) si cuciono quando il filo ci passa accanto. Poi le colonne interrotte di sinistra, verso l'interno; destra dal basso in alto, con lo stesso schema; colonne interrotte di destra, verso l'interno; per ultime le 6 colonne intere, da sinistra a destra. Nessun taglio.
- **Differenza dal v3:** il v3 cuce il corpo prima delle lingue di destra. Provato così sul primo caso: 12 tratti scoperti oltre 8 mm, fino a 28 mm, perché il filo gira attorno alle punte di destra sopra colonne già cucite. Con tutto verso l'interno nessuno. Come faccia il v3 a destra non è ancora stato letto punto per punto.

| | v3, senza cornice | esterno verso interno | schema del v3 |
|---|---|---|---|
| doppi | 217 mm in 57 | 47 mm in 17 | **17 mm** in 4, di cui 13 mm fra lingue simulate |
| il tratto scoperto più lungo, zona di 11–14 mm | 5,7 mm | 4,1 mm | **4,2 mm** |
| tratti scoperti, 4–8 mm / oltre 8 mm | 24 / 0 | 4 / 0 | **9 / 0** |
| cambi di verso fra le lingue | 11 | 16 | **2** |
| filo non colonna fra i bordi | 0,13 m, 1% | non misurato così | **1,01 m, 9%** |
| filo non colonna, zona larga | 0,95 m | 3,72 m | **1,93 m** |
| filo per mm² fra i bordi, al 90% e al 99% | 2,2 e 3,1 | non misurato così | 2,9 e 4,0 |
| il salto più lungo | 7 mm | 639 mm | **84 mm** |

- **Controllo del contorno:** nel corpo nessun filo oltre 0,5 mm fuori, al massimo 0,39 mm, 0,3 mm² scoperti. Le lingue simulate hanno 382 mm oltre 0,5 mm fuori, dai salti fra i rami.
- **Contatti:** 7 a sinistra e 4 a destra, al massimo 1,93 mm.
- **Colonne cucite con la vicina esterna ancora da fare:** il tratto peggiore è 21 mm, 0,54 m in tutto.
- **Resta da fare:** 15 salti oltre 15 mm e 1 senza strada obliqua; il filo fra i bordi è ancora 8 volte quello del v3.

**Lo schema del v3 costruito in Stilista, su una copia (2026-11-05), punti veri.** Lorenzo: *«sì, provala sulla copia in Stilista»*. 44 lingue come riempimenti veri, copie di un'area già sbloccata, con ingresso e uscita veri; 45 oggetti a punti fra una lingua e l'altra; 1 oggetto per le 6 colonne intere. 83 secondi, 0,58 GB nella finestra della copia. Non è stato provato in macchina.

| | originale | v3, senza cornice | schema, punti veri |
|---|---|---|---|
| doppi | 4.801 mm in 109 | 217 mm in 57 | **71 mm** in 23, il più lungo 14,4 mm; 50 mm fra lingue |
| filo | 109,2 m | 208,7 m | 108,9 m |
| punti | 36.634 | 72.128 | 36.681 |
| fuori dal contorno, oltre 0,5 mm | 9 mm, al massimo 1,42 mm | non misurato | **0 mm**, al massimo 0,48 mm |
| fermature | non misurate qui | 432 punti, sulle lingue staccate | 0 |
| salti fra gli oggetti | | 50 oltre 2 mm | il più lungo 1,2 mm |
| cambi di verso fra le lingue | 5 | 11 | 2 |
| filo non colonna fra i bordi | | 0,13 m, 1% | **1,36 m, 11%**, il tratto più lungo 131 mm |
| filo non colonna, zona larga | 1,08 m | 0,95 m | 2,11 m |
| tratti scoperti, 4–8 mm / oltre 8 mm | 27 / 0 | 24 / 0 | 7 / 0, il più lungo 4,4 mm |
| filo per mm² fra i bordi, al 90% e al 99% | | 2,2 e 3,1 | 3,0 e 4,1 |

- **Il controllo sulla zona scoperta:** 0,1 mm² contro i 1.292 mm² dell'originale misurato allo stesso modo. La differenza non è spiegata: nell'originale gran parte sta sulle lingue. Non è ancora un confronto affidabile.
- **Da vedere:** quanto filo non colonna resta sotto il corpo, e se Stilista nel file per la macchina aggiunge tagli o fermature fra gli oggetti: letti dal plugin non ce ne sono.
- **Le copie da un'area già sbloccata** non hanno fermato il programma: 44 riempimenti in 23 secondi.

**Il giudizio di Lorenzo sulla copia, e le sue correzioni (2026-11-05).** *«è una buona partenza, ma io vedo proprio che ci sono un sacco di sbacature becchi piccoli tratti non utili. in più vedo che è tutto in punto semplice, e non generato da stilista e poi corretto da te.»*

- **Chi ha fatto cosa nella copia:** 44 lingue sono riempimenti di Stilista, 93,1 m, l'86% del filo. I 46 oggetti rimanenti, compreso il corpo, sono punti calcolati da me, 15,7 m: lì non c'è niente di generato da Stilista.
- **Cosa ha corretto Lorenzo a mano,** su una sua copia, oggetto 124 diventato 214, in basso (y da 797 a 823): 3 punti in meno e 6 spostati. Ha tolto i miei giri laterali a fine colonna: dove andavo da 209,61,801,6 a 210,77,801,6, 211,52,800,2 e 210,11,798,7, lui va da 209,61,800,1 a 210,11,798,7. Da una colonna alla successiva, un punto corto e dritto.
- **La causa nel mio calcolo:** per non correre vicino a una colonna facevo girare in obliquo anche gli spostamenti di pochi millimetri. Nei 46 oggetti ci sono 314 tratti non colonna: 141 da 1 a 3 mm, 125 da 3 a 8, 31 da 8 a 20, 17 oltre 20. Evitavo doppi da pochi millimetri creando becchi che si vedono: la regola era sbagliata.
- **Il v3:** i 47 oggetti delle lingue staccate hanno un contorno vero; i 17 attaccati (tipi 7 e 8) hanno il contorno uguale ai punti, circa il 55% dei punti del secondo ago. Non si ricalcolano. Come siano stati fatti è da chiedere a Lorenzo.
- **La strada che chiede Lorenzo, non ancora provata:** Stilista genera tutto, compreso il corpo; il tool corregge solo dove serve.

**Senza becchi, riscritto sulla copia (2026-11-05), punti riletti da Stilista.** Lorenzo: *«per me va bene in tutti i modi»*: i punti calcolati vanno bene. Le 44 lingue restano quelle di prima, i 46 oggetti a punti sono riscritti: fra una colonna e la successiva un punto corto e dritto; gli spostamenti che devono girare hanno un solo vertice; i tratti di bordo senza lingue si cuciono scendendo, prima della lingua. Nessun salto fra gli oggetti: i pezzi a punti partono e finiscono sui punti veri delle lingue.

| | v3, fra x 355 e 368 | prima | senza becchi |
|---|---|---|---|
| doppi su tutto | 217 mm | 71 mm | **65 mm** in 16; 50 fra lingue, 10 a punti |
| punti sotto 1,5 mm | 2,2% | 251 su 5.122, 4,9% | **124 su 4.956, 2,5%** |
| tratti non colonna di 3–8 mm | 103 | 125 | 114 |
| tratti non colonna di 8–20 mm | 1 | 31 | 33 |
| tratti non colonna oltre 20 mm | 0 | 17, 0,97 m | **13, 0,65 m**, il più lungo 70 mm |
| filo non colonna fra i bordi | 0,13 m | 1,36 m | **0,96 m, 8%** |

- **Il ritocco al contorno:** 26 punti attraversano una punta di rientranza larga meno di 2 mm, 37,7 mm in tutto; altrove nessun filo oltre 0,5 mm fuori, salvo 1 mm, al massimo 0,63 mm. Tocca a Lorenzo dire se vanno bene.
- **Resta:** i 13 tratti lunghi e i 33 medi, cioè i passaggi che Lorenzo chiama assurdi. Sono dove è ammesso ritoccare il contorno, ma non è ancora provato.
- **Non è provato in macchina.**

**Più pulito, sulla copia (2026-11-05), punti riletti da Stilista.** Lorenzo sulla versione senza becchi: *«mi sembra più pulito, sei in grado di migliorare anche il resto?»*.

- **Partenze:** il filo arriva alla lingua partendo vicino alla sua base, non dalla cima del suo tratto.
- **Gruppi di colonne dispari isolati:** se la colonna esterna è corta si toglie, altrimenti il filo finisce dalla parte sbagliata. Tolti 7 pezzi, 27,4 mm²: è un ritocco al contorno.
- **Doppi rimasti, Stilista genera e il tool corregge:** per ogni doppio si spostano di lato di pochi decimi i punti di uno dei due passaggi, e si tiene solo se i doppi scendono e si resta nel contorno. 3 lingue e 4 oggetti a punti, 61 punti: da 152 a 26 mm. Le lingue corrette non vanno ricalcolate, o la correzione si perde.
- **Attorno alle punte profonde** il filo gira con due vertici invece di attraversare il vuoto.

| | v3, senza cornice | primo giro | ora |
|---|---|---|---|
| doppi | 217 mm in 57 | 71 mm in 23 | **26 mm** in 11, il più lungo 4,0 mm |
| filo non colonna fra i bordi | 0,13 m | 1,36 m | **0,44 m, 4%** |
| filo non colonna, zona larga | 0,95 m | 2,11 m | **1,22 m** |
| il tratto non colonna più lungo | 7 mm | 131 mm | **25 mm** |
| filo per mm² fra i bordi, al 90% e al 99% | 2,2 e 3,1 | 3,0 e 4,1 | **2,0 e 3,4** |
| tratti scoperti, 4–8 mm / oltre 8 mm | 24 / 0 | 7 / 0 | 18 / 0, il più lungo 4,6 mm |

- **Ritocchi al contorno in tutto:** i 7 pezzi tolti; 23 punti che chiudono punte larghe meno di 2 mm, 34,4 mm; 7 punti escono oltre 0,3 mm, al massimo 0,66 mm. Nessuno è ancora stato visto da Lorenzo.
- **Peggiorato:** colonne cucite con la vicina esterna da fare: il tratto peggiore è passato da 18 a 46 mm, 0,62 m in tutto.
- **Non è provato in macchina.** Lo stesso metodo non è stato provato sul blocco grande né sull'animalier, e il programma non è nel repo.

**Il file per la macchina (2026-11-05).** Lorenzo: *«sì, prepara il file per la macchina»*. Il plugin non sa esportare da Stilista: il DST è scritto con `buildDst` dai punti riletti, di fila, centrato, con 5 punti di fermatura su 1,1 mm a inizio e a fine, come il v3. Il file non sta nel repo.

- **Il DST arrotonda a 0,1 mm, e conta:** i doppi passavano da 26 a 70 mm, uno da 36 mm. Le correzioni vanno rifatte sui punti già arrotondati: 25 punti in più spostati, 33 mm misurati rileggendo i byte, di cui 9,6 sono le fermature. Quindi il file e la copia in Stilista non hanno esattamente gli stessi punti.
- **Aperto in Stilista:** 1 oggetto, 36.293 punti, nessun segno di taglio o fermatura; 31 mm di doppi sui punti che legge lui, filo 108,1 m. Il più lungo 6,1 mm; 1.505 punti sotto 1,5 mm, 2 sotto 1 mm. Fuori dal contorno oltre 0,5 mm: 1 mm, al massimo 0,67 mm.
- **Non è ancora cucito.** Il file ha un solo ago e nessun taglio dentro.

**I passaggi coperti a zig zag (2026-11-05).** Lorenzo sul file per la macchina: *«hai messo in alcune righe del centrale dei passaggi molto vicini in maniera verticale, abbiamo detto che la prima situazione era rendere a zig zag i passaggi copeti»*. La causa: togliendo i becchi avevo fatto girare gli spostamenti con uno o due vertici, e i tratti restavano quasi verticali accanto alle colonne. Ora ogni spostamento oltre il punto corto è a zig zag, ogni tratto almeno 12 gradi dalle colonne.

| fra i bordi | v3 | prima | ora |
|---|---|---|---|
| tratti quasi verticali fuori riga, oltre 6 mm | 12 | 4, il più lungo 25 mm | **1**, 8 mm |
| oltre 15 mm | 0 | 2 | **0** |
| doppi nella copia | | 26 mm | **13 mm** in 5 |
| doppi nel file per la macchina | | 31 mm con le fermature | **21 mm**, di cui 6,6 fermature |
| filo non colonna | 0,13 m | 0,44 m | 0,59 m, 5% |

- **Il prezzo:** il filo non colonna sale, il tratto più lungo è 30 mm: lo zig zag è più lungo della linea dritta.
- **Non è sicuro che fossero questi i passaggi che Lorenzo ha visto:** è la lettura mia, da verificare con lui.
- **Come far capire le correzioni a mano, proposta:** Lorenzo modifica sulla copia e dice perché in una frase; il tool confronta coi punti di partenza, elenca cosa è cambiato e ne ricava la regola, da confermare. Fatto una volta, sull'oggetto 124.

**Le fine colonna come nel raso vero (2026-11-05).** Lorenzo: *«quando finisce una linea e la spezzi cos' in maniera orizzontale quell punto si vede e lavora molto male. dovrebbero avere sia in ingresso che in uscita una piccola rientranza come quando finisce effettivmente il punto raso»*, e *«i passaggi rendiamoli più eleganti»*.

- **Misurato sul v3, oggetti attaccati, 11.299 coppie di colonne:** la colonna successiva parte dentro, con un punto solo: 2,3 mm in mediana fra 4 e 15 mm di lunghezza, 5,4 mm oltre i 150 mm. A filo solo lo 0–3%.
- **Giunte sui fori:** quando una colonna si spezza fra due lingue vicine, si spezza su un suo foro. I fori sono sfalsati fra una colonna e l'altra, quindi il taglio non è più una riga dritta. Tagli piani di 3 colonne o più: **da 12 a 2**, 3 colonne al massimo; il v3 ne ha 1.
- **Rientranza:** 107 colonne ora partono dentro, prima foro oltre 2,3 mm, oltre 5 mm per le lunghe.
- **Passaggi corti:** il controllo «non corre vicino a un altro passaggio» era più largo della misura dei doppi e allontanava i passaggi fino a 4–5 mm dalla punta. Ora ha le soglie della misura, e girano appena oltre la punta.
- **Provato e tolto:** riordinare i pezzi interrotti scegliendo il più vicino: passaggi fino a 467 mm.
- **Numeri:** doppi 19 mm in 10, filo non colonna fra i bordi 0,53 m, il più lungo 26 mm; zona larga 1,40 m. Tolti 9 pezzi di colonna, 29 mm²; 18 punti chiudono punte sotto i 2 mm, 27,7 mm.
- **Il file per la macchina:** 36.233 punti, 1 oggetto letto da Stilista, nessun taglio; doppi 27 mm, di cui 6,6 di fermature; punto più lungo 7,0 mm. Non è ancora cucito.

**Errore grave: 6 vuoti dell'originale riempiti (2026-11-05). I file per la macchina di oggi non vanno cuciti.** Lorenzo: *«ripsetto all'originale tu hai effettivamente tolto le aree vuote in alcuni punti»*. Misurato confrontando i punti, non il contorno: 6 fessure oblique dentro 6 lingue, ognuna 170–210 mm², 1.224 mm² in tutto.

| x | y | mm² |
|---|---|---|
| 170–210 | 673–689 | 207 |
| 170–210 | 256–272 | 206 |
| 220–264 | 258–271 | 185 |
| 220–264 | 674–687 | 184 |
| 279–327 | 701–724 | 169 |
| 279–327 | 221–244 | 168 |

- **Perché non si è visto:** nel contorno letto dal plugin (`source_path`) gli orli di questi vuoti non ci sono: nei riquadri ci sono solo gli orli esterni. Quindi il controllo sul contorno li dava per pieni, e i riempimenti nuovi li hanno riempiti.
- **Il segnale c'era:** il controllo dava 1.292 mm² scoperti sull'originale contro quasi 0 sulla copia. L'avevo scritto come «non spiegato» e avevo proseguito: andava controllato subito.
- **Non è ancora verificato** dove Stilista tenga questi vuoti: il `README` del plugin parla di fori (`holes`) non letti al ritorno.
- **Regola nuova:** una proposta si confronta anche coi punti dell'originale: dove l'originale è vuoto non si cuce. Zone oltre 1 mm² di filo nuovo: 6, tutte queste. Oltre 5 mm² di filo tolto: 5, i pezzi di colonna tolti.
- **Sospeso:** la riduzione delle V, finché i vuoti non sono rimessi.

**I vuoti rimessi, sulla copia (2026-11-05), punti riletti da Stilista.** Lorenzo: *«sì, aprilo e rimetti i vuoti»*.

- **Dove stanno:** sono le aree vuote di Stilista, `EmptyAreaPaths`, da [`sapere/codice/stilista-fori.md`](../codice/stilista-fori.md): già scritto, non l'avevo letto. `POST /riempimenti` le azzera nelle copie. Nell'SVG dell'originale sono 6 tracciati a parte, circa 280 mm² ciascuno, 1.700 mm² in tutto.
- **Senza cambiare il plugin:** 4 attraversano il taglio fra lingua e corpo, ed entrano nel contorno della lingua. 2 stanno dentro la lingua, e una linea di spessore zero nel verso delle colonne li collega al bordo. Stilista li rispetta tutti e sei. Le colonne del corpo si fermano ai vuoti.

| | originale | prima | ora |
|---|---|---|---|
| filo nuovo dove l'originale è vuoto, zone oltre 1 mm² | | 6, 1.224 mm² | **0** |
| filo dentro i vuoti | 342 mm, fino a 0,26 mm dall'orlo | | **336 mm**, 1 tratto a 0,33 mm |
| senza filo entro 0,5 mm | 1.292 mm² | quasi 0 | **1.297 mm²** |
| filo | 109,2 m | 108,0 m | **105,2 m** |
| doppi | 4.801 mm | 19 mm | **39 mm** in 17, 31 fra lingue |

- **Sono saliti i doppi:** le lingue coi vuoti sono ricalcolate, con doppi nuovi vicino alle punte dei vuoti, che il tool ha corretto solo in parte. Cambi di verso da 2 a 8: le lingue coi vuoti hanno più strade. Tagli piani da 2 a 6, sugli orli dei vuoti. V da 35 a 42.
- **Controllo aggiunto:** ogni versione si confronta anche coi punti dell'originale, e il filo nei vuoti si misura.
- **Prossimo passo, Lorenzo:** *«le modifico io a mano e tu capisci cosa ho fatto e lo rendiamo regole globali»*. Il riferimento per il confronto sono i punti di questa versione. Non è provato in macchina.

**Le V corrette a mano da Lorenzo (2026-11-05), lette confrontando i punti.** Lorenzo: *«le modifico io a mano e tu capisci cosa ho fatto e lo rendiamo regole globali»*. 90 oggetti, 75 uguali; le lingue non sono state toccate, salvo una ricalcolata (S 6). Le regole qui sotto sono la mia lettura, **non ancora confermate da Lorenzo e non ancora applicate**.

- **Una V diventa un rombo:** 14 figure. Dal capo della colonna il filo non va subito alla punta: fa prima un punto all'indietro, 1,6 mm contro il verso di marcia e 0,8 mm di lato; poi la punta; poi un punto oltre l'arrivo, 1,4 mm oltre e 0,9 mm di lato; poi torna sulla colonna. Il filo non lascia e non riprende più la colonna con un angolo stretto.
- **Punta più vicina, in un caso:** a y 205 da x 215,9 a 214,0. Nelle 14 figure resta a 2,3 mm di lato in mediana.
- **Un giro inutile tolto:** a y 103–108 toglie il giro verso l'interno e fa un passo dritto alla colonna esterna, da x 211,11 a x 210,16.
- **Pezzi piccoli tolti:** a x 210,1 e 210,6, y 434–445, ha tolto 9 punti in tutto, due pezzetti di colonna e il loro giro. È un ritocco al contorno fatto da lui.
- **Conti:** filo da 105,25 a 105,30 m; doppi da 38,6 a 47,4 mm, non ancora guardati uno a uno: una parte può venire dalla lingua ricalcolata.

**Le regole di Lorenzo applicate a tutte le V (2026-11-05), sulla copia, punti riletti.** Lorenzo: *«sì, le regole sono giuste, applicale a tutte le V»*. Le sue correzioni restano come le ha fatte; le lingue sono quelle della versione con i vuoti.

- **37 V:** 9 già corrette da lui, 27 rombi nuovi con le sue misure (1,6 mm indietro, 0,8 di lato; 1,4 mm oltre, 0,9 di lato), 1 passo dritto. Nessun altro pezzetto risponde ai criteri (sotto 10 mm, al massimo 2 colonne, raggiunto e lasciato da una V, la colonna di prima che continua): oltre ai suoi 2, non ne è stato tolto nessuno.
- **I rombi costano doppi:** da 39 a 51 mm, 31 fra lingue, 16 fra pezzi a punti. Filo non colonna fra i bordi da 0,57 a 0,64 m. Tratto scoperto più lungo 5,5 mm, come il v3.
- **Controllo coi punti dell'originale:** 2 zone di filo nuovo oltre 1 mm², nessuna oltre 5; filo nei vuoti 335 mm contro 342. 14 punti escono oltre 0,3 mm, al massimo 0,63 mm oltre 0,5.
- **Non è provato in macchina.**

**I passaggi dentro più ordinati (2026-11-05), sulla copia, punti riletti.** Lorenzo: *«riesci a rendere i passaggi dentro un po' più ordinati però? tipo stessa distanza se possibile e meno verticali»*. 55 passaggi rifatti con la stessa geometria: rombo alle estremità, 25 gradi dalle colonne, tratti da 6 mm in altezza, punte su corsie a passo di colonna, così quelli affiancati restano paralleli. Le 9 V corrette da Lorenzo sono rifatte anche loro, con le sue misure ma non più i suoi punti.

| | prima | ora |
|---|---|---|
| tratti sotto i 15 gradi | 28% | **11%** |
| tratti sotto i 25 gradi | 46% | **24%** |
| doppi | 51 mm | **37 mm**, 31 fra lingue |
| filo non colonna fra i bordi | 0,64 m | 0,81 m, 7% |
| quanto entrano nel corpo, mediana | 1,9 mm | 2,3 mm, fino a 4,5 |
| il tratto più lungo | 26 mm | 51 mm |
| filo per mm² fra i bordi, al 90% e al 99% | 2,1 e 3,8 | 2,5 e 3,9 |

- **Restano com'erano:** 9 passaggi senza strada con questa geometria, quasi tutti le uscite verso le lingue a destra; 5 passano su colonne già cucite.
- **Non è provato in macchina.**

**Addolcimento del contorno, un valore in colonne (2026-11-09).** Lorenzo: *«quando accade questo e quindi ci sono troppe spezzatire, togliamone una, cioè facciamo spostiamo in contorno e facciamo andare dirro il raso»*, e *«potrrebbe essere un volare di adolicmento contorno non so. Chge può essere 1/2 colonen, ovviamente bisogna mantenere il più possibile simile la forma del contorno»*. Dove una punta ha troppe V, le colonne più vicine alla punta non si spezzano più e passano dritte.

- **Tre valori:** quante colonne (1 o 2, provato 2), da quante V si interviene (3), l'apertura massima del vuoto su quella colonna (4 mm, per restare vicini alla forma). Sono numeri miei, da confermare guardando il ricamo.
- **Misurato sui punti della versione ordinata:** con 2 colonne le punte toccate sono y 307, y 708 e y 723, 5 colonne, circa 7 mm² di disegno in più in tutto; a y 708 la seconda colonna si ferma perché il vuoto è largo 5,6 mm. Con 1 colonna: 3 colonne, 3,3 mm².
- **I doppi non cambiano,** 37 mm: serve a togliere spezzature, non doppi.

**Addolcimento: si parte dal raso già pieno (2026-11-09).** Lorenzo: *«è errato. devi prendere quello verso il riempimento già pieno non colonne a caso»*. La prima versione sceglieva le colonne col vuoto più stretto e a y 723 saltava la x 212,6. Ora per ogni punta si parte dalla prima colonna interrotta accanto a una intera, e si va verso l'esterno senza saltarne; se una non si può chiudere ci si ferma. Una correzione precedente aveva spostato di poco i punti della x 212,6: il riconoscimento delle V ora ammette 0,45 mm.

**Il dente all'indietro a ogni fine colonna (2026-11-09), sul calcolo.** Lorenzo: *«vedo tanti punti din cui non fa il dente all'indietro»*. Conto: a ogni fine colonna dei pezzi a punti, il primo punto dopo torna indietro di almeno 0,8 mm? Le lingue di Stilista non sono comprese.

| | v3, corpo e bordi | prima | ora |
|---|---|---|---|
| fine colonna col dente | 162 su 248, 65% | 188 su 224, 84% | **217 su 225, 96%** |

- **Come:** 10 colonne accanto partono più dentro, oltre il punto dove è finita la precedente (35 mm in meno sul bordo); 19 denti nuovi da 0,9–1,6 mm prima dei giri corti. 8 restano senza, perché non c'è spazio: x 211,1 y 103, 455 e 535; x 210,6 y 459; x 212,4 y 793; x 212,9 y 656; x 218,1 y 512 e 432.
- **Conti:** doppi 35 mm, 31 fra lingue. Tratto scoperto più lungo 6,6 mm, oltre i 5,7 del v3: i denti nuovi stanno sul bordo. Da guardare.
- **Solo calcolo:** Stilista non rispondeva, in copia non è scritto.

**Tre errori visti da Lorenzo sul disegno (2026-11-09), corretti nelle cause.** Lorenzo ha cerchiato quattro zone: *«Ci sono una serie di gravi errori lo vedi?»*.

- **Colonne storte:** la correzione automatica dei doppi spostava di 0,1–0,25 mm anche i punti delle colonne. Ora non tocca mai una colonna, anche se così restano più doppi.
- **Denti in mezzo a una colonna:** nati dal punto prima: una colonna storta sembrava finita. Erano 10, ora nessuno.
- **V troppo dentro:** per tenerle a 25 gradi le punte arrivavano fino a 5 mm dentro, e da sinistra e da destra si incrociavano al centro. Ora la punta si cerca poco oltre la rientranza e, se non c'è posto, si prende la strada più corta attorno alla punta.
- **Da tenere come regola per il tool:** nessuna correzione automatica può muovere i punti di una riga di raso.

**I passaggi troppo dentro e quelli quasi verticali (2026-11-09), rifatti uno a uno.** Sei passaggi superavano il centro del corpo e altri erano quasi dritti lungo le colonne.

- **Come:** ogni passaggio si cerca a strati, a zig zag (mai sotto 15 gradi dalle colonne), sulla punta meno dentro possibile, sempre su filo non ancora cucito e senza ripassare altri tratti. Il dente all'inizio e alla fine resta.
- **I punti messi da Lorenzo non si toccano:** un passaggio che ne contiene uno resta com'è.
- **Misurato sulla prima prova:** oltre il centro da 8 a 3 (2 sono i passaggi in fondo e uno arriva appena al centro, x 214,6, perché la rientranza lì non lascia altra strada); doppi da 53 a 45 mm; il 90% dei passaggi entra entro 3,0 mm (era 3,6); contorno invariato.
- **Fuori riga:** gli altri punti che sembravano fuori riga erano passaggi a tratti quasi dritti, non colonne. Restano solo 2, messi da Lorenzo.

**Le correzioni a mano di Lorenzo sui punti (2026-11-09).** Ha spostato i punti in Stilista su un file con un solo oggetto, senza toccare i sorgenti: *«così ha il riscontro immediato»*. Si leggono dalla finestra aperta, senza che salvi.

- **Passaggi attorno alle V:** un triangolo pulito, non uno zig zag coi dentini. Dalla fine della colonna indietro di circa 2 mm e di lato di 1-1,6 mm, dritto alla punta (di solito a 2,8-3,3 mm dalla colonna, nella V più larga quasi 5 mm), dritto al dente finale; punti regolari da 2-3 mm.
- **Il limite «mai oltre il centro del corpo» non era suo:** lui stesso lo supera in un caso. Da evitare è andare molto più dentro del necessario.
- **Svolte nelle lingue:** in 8 punti spezza il punto lungo con uno sulla colonna nuova, a circa 1 mm dalla svolta. Non è ancora deciso se vale ovunque (circa 4.300 svolte oltre i 3 mm).
- **Buchi:** *«hai lasciato un buco che è un errore super grave»*, poi *«una lingua non si collega al corpo»*. Il controllo sull'area coperta non li vede: una riga che manca, largo 1 mm, sta sotto la soglia. Vanno confrontate le righe con quelle dell'originale, riga per riga.

**Due regole in più da Lorenzo (2026-11-09).**

- **Il cuneo finale:** *«nelle lingue a volte la parte finale si allunga troppo e quei punti troppo lunghi creano dei cunei che poi si vedono in ricamo. va aggiunto un punto se il cuneo finale è troppo lungo»*. Prima prova: oltre 3,5 mm si mette un punto sulla colonna nuova a 1,1 mm dalla svolta (soglia scelta da me, da confermare). Sono 2.815 punti in più.
- **Due passate vicine:** dove il filo cuciva due volte quasi sulla stessa riga, la prima passa sotto il corpo a triangolo e resta una sola colonna: *«il primo l'ho fatto passare dove sotto va il corpo»*.

**Le regole ricavate da tre giri di correzioni a mano di Lorenzo (2026-11-09).** Misurate confrontando i punti che gli ho mandato con quelli che ha spostato: 17, 2 e 23 zone. Sono regole da provare, non ancora nel tool.

- **Cuneo finale:** mai sotto i 2,8 mm (0 casi su 89 nella zona ricontrollata), a volte fra 2,8 e 3,5 (6 su 39), sempre oltre, salvo le righe storte che il mio conto non vedeva. Il punto va sulla colonna nuova, di solito a circa 1 mm dalla svolta. Tutti i suoi sono vicini al corpo, x fra 204 e 211.
- **Dente all'inizio del passaggio:** di lato 0,8-1,6 mm, indietro 1-2,4 mm, anche nei passaggi che escono verso una lingua.
- **Punta del triangolo:** di solito a 2,3-3,5 mm dalla colonna; più in là solo nelle V larghe.
- **Punti del passaggio:** regolari, 2,3-3,2 mm.
- **Zig zag lungo il bordo:** largo, 1,1-1,4 mm di lato ogni 2-2,6 mm in altezza. Il mio era troppo stretto.
- **Colonna prima di uscire verso la lingua:** arriva fino in fondo alla riga, poi esce. Accorciarla lascia un buco.
- **Dove restano due passate vicine:** quella che rimane sta esattamente sulla sua riga.
- **Uscita verso la lingua:** l'ultimo punto si ferma circa 0,3 mm prima dell'ultima riga.

**Le regole applicate a tutto il disegno (2026-11-09, conferma di Lorenzo).** Cuneo: sempre da 3,4 mm in su (i 3,5 scelti prima lasciavano fuori i casi al limite), da 2,8 a 3,4 solo vicino al corpo. Misurato: 23 colonne allungate fino in fondo alla riga (71 mm), 19 passaggi rifatti, 419 punti aggiunti ai cunei, doppi saliti da 47 a 51 mm, filo dei passaggi non coperto subito da 0,68 a 0,39 m, contorno invariato.

**Il quarto giro di correzioni di Lorenzo (2026-11-09).** Le sue parole: *«alcuni passaggi troppo scoperti sul bordo, alcune punte ancora troppo grandi e anche alcuni sovrappunti non perfetti»*. Misurato sulle 17 zone che ha cambiato; casi rimasti contati ma regole non ancora applicate.

- **Passaggi sul bordo:** i miei correvano a 0-0,9 mm dal contorno; i suoi seguono la curva a 0,8-2 mm, di solito 1-1,5. Coperti dopo o no, vicino al bordo si vedono lo stesso. Restano 75 tratti di passaggio a meno di 0,75 mm dal bordo, 33 lunghi 3 mm o più. Le righe verticali di riempimento lungo il bordo non contano.
- **Punte:** ne ha spezzate o spostate 4, da 2,2 a 4,5 mm, mettendo un punto sulla colonna nuova a 1-1,6 mm dalla svolta. La regola del cuneo non guardava l'ultimo tratto di un oggetto: 8 punte da 2,9 a 4,2 mm alla radice delle lingue le erano sfuggite. Fra 2,2 e 2,8 mm ne ha toccate 2 su 116: non è una regola generale.
- **Sovrappunti:** in 3 punti il filo tornava indietro di 1,3 mm sulla stessa riga; li ha rifatti in diagonale verso la colonna accanto. Ne restano 11, e 6 dei 19 doppi (18 mm su 43) stanno vicino a questi. In un caso ha tolto una riga da 7 mm cucita sul contorno.

**Le regole del quarto giro applicate a tutto il disegno (2026-11-09, conferma di Lorenzo).** Misurato: 38 passaggi allontanati dal bordo (i tratti a meno di 0,75 mm, escluse le righe verticali di riempimento, da 75 a 10); 29 punte spezzate con un punto sulla colonna nuova, 4 no perché il punto uscirebbe dal contorno o ripasserebbe una riga; 11 ritorni sulla stessa riga portati in diagonale. Doppi da 50,5 a 46,5 mm, contorno invariato. Tre passaggi non si sono spostati perché avrebbero scoperto zone che l'originale cuce: il filo vicino al bordo a volte è l'unico a coprirle.

**Una trappola alle giunte fra oggetti:** un punto aggiunto a mano alla fine di un oggetto finiva prima del primo punto dell'oggetto dopo, identico a quello precedente. Il filo andava e tornava sullo stesso foro. Erano 4; vanno controllate a ogni riporto delle correzioni.

**Una trappola nel giro di correzioni:** Stilista, aprendo un DST, non conserva il primo punto. Se si riporta la differenza come fosse una correzione, a ogni giro l'inizio del ricamo si accorcia: in tre giri erano 7 mm di buco.

**Attenzione nel provare.** Rompendo il codice apposta (regola 8) col server di prova acceso, la pagina aperta ha caricato una versione che faceva `POST /stato`: il plugin ha risposto 403 alle 4 finestre, perché manca `X-RG-Link`, e il documento non è stato toccato. Il codice si rompe a server spento.

**Il primo ricamo vero (2026-11-09).** Lorenzo, dopo altre 4 zone corrette a mano in alto: *«il ricamo è venuto abbastanza bene. non ci sono doppi passaggi visibili. ed il risultato è soddisfacente»*. Il riferimento sono i punti di quel file: 38.973 punti, 105,9 m, 40,2 mm di doppi in 19. Il confronto coi doppi originali (4.801 mm in 109) è fatto con la stessa misura. L'attesa di Lorenzo, adesso: *«capire se tutto il lavoro e le modifiche fatte possono essere replicate in automatico da zero su un nuovo riempimento di stilista»*, partendo da un riempimento simile con densità più alta.

**La prova senza correzioni a mano, stesso disegno (2026-11-09), solo calcolo.** Rilanciate tutte le regole dalla versione con lingue e vuoti già costruiti, senza nessun punto messo da Lorenzo. Prima con le sue correzioni, per controllo: la catena ridà la versione di partenza salvo un passaggio di un oggetto. Punti su 0,1 mm, come il file ricamato.

| | ricamato (con le sue correzioni) | senza correzioni a mano |
|---|---|---|
| doppi | 40,2 mm in 19 | 36,9 mm in 15 |
| filo | 105,9 m | 105,9 m |
| punti | 38.973 | 39.073 |
| scoperta col controllo sul contorno | 1.303,4 mm² | 1.300,1 mm² |
| oltre 0,5 mm fuori dal contorno | 4 mm, al massimo 0,89 | 4 mm, al massimo 0,89 |
| fine colonna col dente | 289 su 361, 80% | 294 su 361, 81% |
| tratti di passaggio a meno di 0,75 mm dal bordo | 43, 158 mm | 46, 170 mm |
| buchi lunghi almeno 2 mm | 47 | 48: il più lungo è 8 mm, x 209,6 y 261–269 |

- **Sequenza:** il 99,0% dei punti è uguale nello stesso ordine. Le zone diverse sono 138, 131 nel corpo: 94 di 1–2 punti, 34 di 3–8, 10 oltre 8.
- **Cosa non torna:** lo stacco fra lingua e corpo era chiuso con coordinate scritte a mano, quindi senza quella riga il buco resta. I pezzi tolti a mano a x 210, y 434–446 restano cuciti.
- **Non dimostra che funzioni su altri riempimenti:** le soglie sono state scelte guardando proprio questo disegno. E i numeri non dicono se a occhio è uguale: decide Lorenzo.
- **Una misura sbagliata da non rifare:** «quanto filo sta vicino all'altro filo» dà il 99,7% entro 0,15 mm anche con percorsi diversi, perché le colonne stanno a 0,5 mm. Va seguita la sequenza dei punti.

**Cosa manca per un riempimento nuovo, letto nei programmi (2026-11-09).**

- **Numeri di questo disegno scritti nei programmi:** passo e partenza delle colonne (0,4996 e 209,613), centro del corpo (214,5), bordi (211,1 e 218,1), tagli a 207 e 222, zona 204–226. Sono in almeno 9 dei 14 programmi della catena. Le soglie sulle colonne vicine, come 0,35–0,65 mm, presuppongono il passo di 0,5.
- **Fatti per questo caso:** i nomi delle 6 lingue coi vuoti; la riga dello stacco. Una regola che confronta le righe con l'originale ancora non c'è.
- **Passi a mano in Stilista:** il riempimento modello da selezionare e il lucchetto da togliere.

**Da zero su un riempimento nuovo (2026-11-10), costruito su una copia in Stilista, nessuna correzione a mano.** Lorenzo ha aperto un riempimento della stessa famiglia: un altro disegno, alto 557 mm invece di 755, con 16 lingue a sinistra, 18 a destra e 6 vuoti. Anche i parametri sono diversi: colonne a 0,303 mm invece di 0,50, punto da 3,0 mm, sfasamento 30%, imbastitura sotto (`PITipoImbastitura` 2, a 0,5 mm dal bordo).

- **Come:** il disegno è portato nel riferimento del vecchio, con l'asse del corpo sulla stessa x. Il passo delle colonne si ricava dai punti. In 12 programmi le misure del vecchio sono diventate valori regolabili, e con i valori di prima la catena ridà esattamente i risultati di ieri, schema e regole. Le lingue: 34 riempimenti di Stilista, copie del suo, in 83 secondi, 0,5 GB. La domanda sul lucchetto arriva alla prima copia; poi, usando quella copia come modello, non torna.
- **Tre regole nuove, nate da questo riempimento:**
  - il taglio fra corpo e lingue non si decide su una rientranza isolata, oltre 1,5 mm meno profonda delle altre: lì si sarebbe spostato di 2,7 mm;
  - un vuoto dentro una lingua deve girare al contrario del bordo esterno, se no Stilista lo riempie: era successo a uno dei 6, 919 mm di filo nel vuoto;
  - con l'imbastitura, la regola dei passaggi sul bordo non tocca le lingue di Stilista: spostava 3.889 punti dell'imbastitura e i doppi in vista salivano da 53 a 881 mm.
- **Sul vecchio disegno le tre regole non cambiano niente:** schema e regole escono identici.

| | riempimento di Lorenzo | da zero, calcolo | file aperto in Stilista (0,1 mm) |
|---|---|---|---|
| doppi | 9.573 mm in 314 | 645 mm in 131 | 666 mm |
| doppi in vista (meno del 90% coperto dopo) | 4.260 mm in 124 | 58 mm in 18 | 60 mm in 20 |
| filo | 145,8 m | 142,9 m | |
| punti | 59.624 | 59.979 | 59.909 |
| scoperta col controllo sul contorno | 1.307 mm² | 1.306 mm² | |
| oltre 0,5 mm fuori dal contorno | 32 mm | 0 | |
| filo nei 6 vuoti | 64 / 60 / 53 / 66 / 59 / 55 mm | 65 / 62 / 54 / 65 / 60 / 53 mm | |
| buchi lunghi almeno 2 mm | 0 | 0 | |
| fine colonna col dente | | 253 su 256, 99% | |

- **Sul vecchio disegno, per confronto:** il ricamato aveva 8 mm di doppi in vista in 3, il calcolo senza mano 11 mm in 5.
- **I doppi coperti sono quasi tutti dentro le lingue di Stilista:** l'imbastitura e la strada verso la punta fanno due passate affiancate dalla base alla punta, poi il raso le copre.
- **I 58 mm in vista** stanno quasi tutti sulle punte dei vuoti, dentro le lingue: lì il filo va e torna.
- **Restano da guardare:** 9 zone cucite nell'originale e vuote qui, 7,7 mm² in tutto, la più grande 0,2 × 11,5 mm a x 218,3; 20 passaggi che superano il centro del corpo, contro 14 nel ricamato vecchio. Il giudizio a occhio è di Lorenzo.
- **Non ancora automatico:** il passo di 0,303 mm, la x dell'asse, le radici delle lingue e il punto sono ricavati a mano per questo riempimento e passati alla catena. La copia del modello e la risposta sul lucchetto restano due passi in Stilista.

**Il giudizio di Lorenzo sul riempimento nuovo da zero (2026-11-10): errori gravi.** *«passaggi avanti e indietro inutili sulle lingue, probabilmente perché i punti di partenza e fine del ricamo sono estremamente errati quando spezzi e crei su stilista. poi ci sono dei doppi passaggi in verticale, che è ciò che va assolutamente evitato. Negli agganci tra le lingue ed il centrale si perde sia un po' la fase che un po' la densità.»*

- **Da tenere:** il conto «coperti dal raso dopo» non dice che un doppio non si vede. I doppi in verticale vanno evitati sempre, coperti o no. Lo stesso si era già visto vicino al bordo nel quarto giro.
- **La strada che propone Lorenzo:** *«partendo dal contorno del riempimento, e traendone dentro tutte le informazioni, ma il sistema non potrebbe provare a ricostruire da zero tutto il raso facendo un check preciso di come creare il raso, come far passare il filo, come non far venire passaggi doppi in verticali corrispondenti. Centrare sempre la fase soprattutto nelle aree più grandi, evitare punti piccoli nei becchi del raso, densità sempre precise ecc. Sapendo di poter spezzare la grafica ma con tutte le regole ricostruirla senza mai staccare il filo.»*

**La decisione di Lorenzo (2026-11-10): il raso si ricostruisce da zero, coi parametri di Stilista.** *«parti tu da zero, ma con i parametri di stilista. cioè io faccio un riempimento con dei dati e valori precisi, che tu devi rispettare. e poi lo ricostruisci tu. ed anche in maniera intelligente ricalcoli i passaggi e eviti gli errori.»*

**Cosa producono i parametri del raso, misurato sui punti di Stilista (2026-11-10).** Due riempimenti: il primo caso e quello nuovo. Il riempimento ha 258 parametri, per il raso ne contano una ventina.

| parametro | primo caso | nuovo | cosa si vede nei punti |
|---|---|---|---|
| `PIThreadDistance` | 500 | 303 | passo delle colonne 0,500 e 0,303 mm |
| `PISngLunghezzaPunto` | 3200 | 3000 | punti interni 3,200 e 3,000 mm; l'ultimo di ogni colonna fa il resto |
| `PISngSfasamentoPuntoRaso` | 70 | 30 | in tutti e due i fori si spostano di 0,3 o 0,7 punti da una colonna all'altra: col verso che si alterna, 30 e 70 danno lo stesso disegno |
| `PIAllungamentoPunto` | 300 | 200 | il capo della colonna esce dal contorno di 0,3 e 0,2 mm |
| `PIFillMinStitchLength` | 1000 | 300 | il punto più corto è 1,16 e 0,35 mm |
| `PITipoImbastitura` | 0 | 2 | nel nuovo, 28,2 m di filo a 0,5 mm dal bordo (`PIDistanzaBordoImbastitureFondo` 500), punti da 2,2 mm (`PILunghezzaPuntoSulBordoImbastitureFondo` 2200); nel primo caso vicino al bordo ci sono solo 11,1 m |
| `PISormonto`, `PISngDistanzaBordoPrimaBattuta`, `PILivelloRitiroPunti` | 0, 0, 0 | 200, 500, 50 | non ancora riconosciuti nei punti |

- **Le strade di Stilista:** nel nuovo 23,6 m di punti da 2,3–3,7 mm, inclinati di 82–85° sull'orizzontale, quasi paralleli alle colonne. Sono i doppi in verticale che Lorenzo vuole evitare.
- **Come gira il raso:** la colonna parte con un punto obliquo dal capo della precedente, sul bordo, al primo foro della sua fase. Poi punti pieni, e l'ultimo arriva fino al contorno più l'allungamento.

**Il raso ricostruito da me, sul riempimento nuovo (2026-11-10), solo calcolo, aperto in Stilista come oggetto unico.** Lo schema del corpo resta quello di prima. Le lingue non sono più riempimenti di Stilista: le cucio io col modello misurato.

- **Il modello del raso di Stilista, misurato sui due riempimenti:**
  - la fase è una sola su tutto il disegno: i fori della colonna k stanno a y = punto × (φ + s·k + n), con s = 0,3 nel nuovo e −0,3 nel primo caso, nei due versi e in tutte le aree;
  - nessun foro più vicino al contorno di 0,5 mm nel nuovo e di 1,0 mm nel primo caso, cioè il maggiore fra `PISngDistanzaBordoPrimaBattuta` e `PIFillMinStitchLength`;
  - il capo esce dal contorno di `PIAllungamentoPunto`;
  - da una colonna alla successiva si va in obliquo al primo foro, mai al capo; il giro non è mai più corto di 0,66 mm;
  - le colonne senza fori interni sono un punto obliquo solo, da capo a capo.
- **Le lingue:** la stessa griglia e la stessa fase del corpo, quindi agli agganci né la fase né la densità cambiano. Ordine: strada a metà della lingua dalla radice alla punta, raso che torna. Dove la lingua si divide, un ramo alla volta. Le strisce che toccano un incrocio si cuciono prima di proseguire. La radice finisce dal lato dell'uscita.
- **Regole nuove, nate da qui:**
  - ogni strada sta ad almeno 30° dalle colonne: una strada partita in verticale lungo la colonna della radice faceva 11,6 mm di doppio in ognuna delle lingue di sinistra;
  - il passo dritto alla colonna accanto (giro 1 di Lorenzo) non corre lungo la colonna dopo, se no fa andata e ritorno sulla stessa riga: limite 0,3 mm. Cambia anche il risultato sul primo caso;
  - una colonna con un tratto scoperto fra due pezzi, che nessun punto copre entro 0,3 mm, si chiude allungando i due capi: 23 tratti, quasi tutti da un punto (3 mm), dove due pezzi del corpo si incontrano;
  - nel programma del corpo il punto, lo sfasamento e il foro minimo erano ancora quelli del primo caso (3,2 mm, 70%, 1,0 mm): errore mio, è una delle cause della fase e della densità sbagliate agli agganci.
- **Senza imbastitura**, per ora.

| | riempimento di Lorenzo | lingue di Stilista (prova di ieri) | raso ricostruito |
|---|---|---|---|
| doppi, calcolo | 9.573 mm | 645 mm | **36 mm** in 14 |
| doppi in vista | 4.260 mm | 58 mm | **10 mm** in 3 |
| doppi nel file aperto (0,1 mm) | | 666 mm | 45 mm, in vista 10 |
| doppi in verticale | | | 3, 18 mm |
| punti sotto 0,5 mm | 55 | | 36 |
| filo | 145,8 m (con 28 m di imbastitura) | 142,9 m | 131,7 m |
| scoperta col controllo sul contorno | 1.307 mm² | 1.306 mm² | 1.309 mm² |
| filo nei 6 vuoti | 64 / 60 / 53 / 66 / 59 / 55 mm | | 66 / 58 / 51 / 64 / 58 / 51 mm |
| buchi lunghi almeno 2 mm | 0 | 0 | 0 |
| fine colonna col dente | | 99% | 100% |

- **I 3 doppi in verticale rimasti:** due nel corpo, 6,7 mm a x 218,5 y 327 e 5,2 mm a x 216,9 y 379. Li fa la regola delle V a rombo: con colonne a 0,30 mm il dente finale cade su una colonna e la segue. Il terzo, 5,8 mm, sta sulla punta di un vuoto, a x 170,3 y 250.
- **Restano:** 19 passaggi oltre il centro del corpo e 8 piccole zone cucite nell'originale e vuote qui, 6,9 mm². Non è ancora un file per la macchina, e manca il giudizio di Lorenzo a occhio.

**Le correzioni di Lorenzo sul raso ricostruito (2026-11-10).** *«ho modificato delle cose, e degli errori grossolani che facevi, non ho modificato tutto, restano delle sbavature»*. 11 zone, lette confrontando i punti:

- **Vertici inutili:** in 5 zone il mio passaggio per cambiare lato andava a un punto 1,5 mm indietro e tornava, in un caso due volte allo stesso punto. Anche fra due colonne vicine, e per 2,4 mm in verticale. Lui va dritto.
- **Arrivo alla lingua:** il filo scendeva al punto d'ingresso e risaliva. Lui va dritto verso la strada.
- **In verticale lungo il taglio:** per 19 mm sulla linea fra la lingua e il corpo. Lui lo fa a zig zag, circa 0,9 mm per lato, punti da 1,3–2,5 mm.
- **Punti lunghi:** un passaggio da 7,5 mm lo spezza in tre.
- **Ritocchi di 0,3–0,6 mm** ai capi delle colonne in una biforcazione: non ancora una regola.

**Una distanza fra due colonne più grande delle altre (2026-11-10).** Lorenzo: *«nel corpo centrale la distanza di due linee è molto di più delle altre. quella differenza si vede sicuro in fase di ricamo»*. Misurato sul file aperto: tutte 0,30 mm, una da 0,40, a x 215,7–216,1. La causa è il formato: il DST scrive a 0,1 mm, quindi il passo di 0,303 non si può scrivere e ogni 33 colonne circa una distanza diventa 0,4. Nel calcolo erano tutte 0,303. Lo stesso succede a un riempimento di Stilista con 303 portato in DST. Rimedio usato: passo 0,300, colonne sulla griglia da 0,1 mm. Nel file aperto dopo: 61 distanze, tutte 0,30.

**Il raso ricostruito, seconda versione (2026-11-10), aperta in Stilista come oggetto unico.** Passo 0,300. Le regole qui sopra valgono su tutti i passaggi: vertici inutili tolti nelle lingue e all'arrivo nelle lingue, mai nel corpo, dove sono i denti; passaggi quasi verticali oltre 3 mm a zig zag; punti dei passaggi fino a 2,8 mm.

- **L'imbastitura nelle lingue:** come Stilista, un giro solo lungo il contorno a 0,5 mm, punti da 2,2 mm, prima della strada, 10,6 m. Niente dove la lingua è più stretta di 2 mm e niente sul taglio. La prima prova seguiva le colonne: nelle parti strette l'andata, il ritorno e la strada finivano sulla stessa linea a metà lingua, 194 mm di doppi in vista. Nel corpo l'imbastitura non c'è ancora.
- **La strada:** parte dal lato dove si trova il filo e arriva a metà lingua nei primi 8 mm. Prima partiva in verticale lungo la colonna della radice.
- **Con l'imbastitura la regola dei passaggi sul bordo** va tenuta fuori dalle lingue: senza, i doppi in vista salivano da 22 a 230 mm.

| | raso ricostruito, prima | seconda versione |
|---|---|---|
| doppi, calcolo | 36 mm | 50 mm |
| doppi in vista | 10 mm in 3 | 12 mm in 4 |
| doppi in verticale | 3, 18 mm | 1, 5 mm, sulla punta del vuoto a x 328 y 526 |
| doppi nel file aperto | 45 mm | 66 mm, in vista 12 |
| distanze fra colonne nel file aperto | 0,30 e una 0,40 | tutte 0,30 |
| punti sotto 0,5 mm | 36 | 37 |
| fine colonna col dente | 100% | 95%, 12 senza |
| filo | 131,7 m | 140,8 m, con l'imbastitura |
| buchi lunghi almeno 2 mm | 0 | 0 |

**Niente imbastitura (2026-11-10).** Lorenzo: *«ma le imbastiture a cosa servono? togliele ovunque fanno solo confusione»*. Tolta. Lo stesso raso senza imbastitura, aperto in Stilista: doppi 19,9 mm in 10 nel calcolo e 36 mm nel file a 0,1 mm, in vista 10–12 mm in 3–4; 1 doppio in verticale, 5 mm, sulla punta del vuoto a x 328 y 526; 38 punti sotto 0,5 mm; nessun buco da 2 mm; denti a fine colonna 95%; filo 133,1 m.

**Le correzioni di Lorenzo sulle lingue e sulle biforcazioni (2026-11-10).** *«alcune cose le ho gestite io per farti vedere come fare soprattutto quando ci sono le biforcazioni delle lingue»*. 11 zone, lette confrontando i punti:

- **Biforcazione della S 8, x 132–134 y 306–320:** la punta della V fra i due rami è sottilissima, le due parti della colonna stanno a 0,1 mm. Io facevo due pezzi corti, lui cuce le colonne di seguito attraverso la punta della V. Regola applicata: nelle lingue, due parti della stessa colonna a meno di 0,5 mm sono una sola (10 casi).
- **La colonna arriva fino in fondo, nelle lingue:** se il capo va oltre la fine della colonna prima, lui parte dal capo, mentre io andavo al primo foro come fa Stilista. Regola applicata: oltre 0,4 mm si va al capo.
- **Nel corpo, 4 zone:** sono fessure fra due pezzi della stessa colonna, 1,2–4 mm, che io lasciavo perché il punto obliquo del giro ci passava sopra. Lui le chiude. Regola applicata: le fessure si chiudono sempre, 38, 102,5 mm.
- **Provato e tolto:** far partire dal capo anche nel corpo, sulle fessure verso un altro pezzo. Con la chiusura delle fessure faceva due volte la stessa cosa: 96 mm di doppi e denti dal 95 al 79%. Sul contorno il dente deve restare.
- **Due passaggi nel corpo rifatti** (x 217–219 y 600–606 e 315–320): evita un pezzetto di colonna da 2,5 mm cucito andando e tornando. Non è ancora una regola.

Misurato sulla versione con le regole nuove, aperta in Stilista: doppi 37 mm nel calcolo, 48 nel file, in vista 14–16 mm in 4–5; prima erano 20 e 36. In più ci sono la biforcazione della S 8 (6,8 mm), S 3 (3,3 mm) e S 14 (4 mm): la regola della V va ancora rifinita. 1 doppio in verticale, 5 mm, sulla punta del vuoto a x 328 y 526. Denti 94%. 37 punti sotto 0,5 mm. Un buco al limite del controllo, 2,0 × 1,2 mm, a x 209,4 y 293–295, che prima dell'allungamento non c'è.

**Le biforcazioni corrette da Lorenzo (2026-11-10), S 8 e S 9.** *«il problema che hai lasciato lungo il passaggio filo che stava sopra e quello sotto invece poteva benissimo muoversi diversamente»*. Letto confrontando i punti:

- **La colonna sulla punta della V** si cuce una volta sola, intera, attraverso la punta, al ritorno dal secondo ramo. Le due parti erano staccate di 0,6–0,8 mm: la regola ora unisce fino a 1 mm.
- **Dal primo ramo al secondo** il filo parte in obliquo dalla colonna prima della punta, senza cucire un pezzo della colonna sulla punta. Io lo cucivo e facevo un passaggio lungo, da 6 mm in verticale, per tornare alla parte comune.
- **La strada non parte mai lungo la colonna dove si trova il filo** (S 5): tolto il primo tratto verticale.
- **Radice della S 7:** la colonna arriva fino in fondo. Era il buco da 2 mm. Causa: la correzione automatica dei doppi spostava di lato fino a 0,5 mm i punti delle colonne delle lingue, contro la regola che le righe del raso non si toccano. Ora non tocca le lingue.
- **Un errore mio:** la regola del capo nel corpo, tolta a mano, era rimasta nella catena. Da sola portava i doppi da 21 a 82 mm e i denti dal 92 al 79%.

Misurato sulla versione nuova, aperta in Stilista: doppi 23 mm nel calcolo e 22 nel file, in vista 6–8 mm in 2–3, tutti sulle punte dei vuoti; 1 doppio in verticale, 5 mm, sulla punta del vuoto a x 328 y 522; nessun buco da 2 mm; denti 94%; 63 punti sotto 0,5 mm (erano 37: da guardare). Differenza rimasta nella S 9: le mie strade si incrociano a X vicino alla punta della V, quelle di Lorenzo arrivano sulla punta e ripartono.

**Le biforcazioni vicino al corpo e i punti piccoli (2026-11-10).** Lorenzo: *«ho corretto delle biforcazioni che però partono dal corpo»* e *«i punti sotto a 0,5 non devono esserci»*. Ha corretto la S 7, x 204–209 y 275–290. La S 9 è dello stesso tipo e non l'ha toccata.

- **S 7:** per passare dal primo ramo al secondo la mia strada andava fino a x 208,8, quasi al corpo, e tornava. Poi c'era un salto di 11 mm in verticale lungo una colonna. Lui fa uno zig zag di circa 1,5 mm per lato sotto la parte ancora da cucire, e cuce intera, al ritorno, la colonna sulla punta della V, staccata di circa 1,1 mm. Regole: unione fino a 1,5 mm; il passaggio fra i rami, se non può andare dritto, è uno zig zag verso la radice, con punti fino a 2,5 mm.
- **Mai unire attraverso un vuoto:** con 1,5 mm la radice della D 5 attraversava la punta del vuoto e faceva andata e ritorno, 9,6 mm in verticale.
- **Capi del corpo:** in 5 punti lui porta il capo fino al contorno; i miei stavano 0,2–0,4 mm prima e l'allungamento non li prendeva. Ora l'allungamento prende anche i capi fino a 0,4 mm dentro.
- **Nessun punto sotto 0,5 mm:** dove due punti di fila sono più vicini se ne toglie uno, tenendo il foro della colonna e il capo dell'oggetto. Quasi tutti erano fra la fine di una lingua, allungata di 0,2 mm, e l'inizio del pezzo dopo.
- **Controllo finale sui doppi in verticale:** se uno dei due passaggi è una strada, i suoi punti si spostano di lato di 0,45–0,9 mm, solo se i doppi scendono. Le colonne non si toccano.

Misurato sulla versione nuova: doppi 27 mm nel calcolo e 25 nel file a 0,1 mm, in vista 8–9 mm in 3, tutti sulle punte dei vuoti; doppi in verticale 0, anche nel file; punti sotto 0,5 mm 0, anche nel file; buchi da 2 mm 0; denti 95%; filo nei vuoti come l'originale.

**Il plugin ha 10 porte (5370–5379).** Con 10 finestre aperte, un DST mandato con `POST /dst` si apre in una finestra nuova che il plugin non vede: la risposta è 200, ma la finestra non si trova. Prima di aprirne un'altra vanno chiuse delle finestre.

**I passaggi lunghi sotto coperti e le biforcazioni (2026-11-10).** Lorenzo: *«hai messo alcuni passaggi inutili lunghissimi sotto coperti. ne ho corretti 3 ma ce ne sono di più»*. 15 zone, lette confrontando i punti:

- **Arrivo alla lingua** (bordo 13 verso S 7, bordo 15 verso S 8): il mio filo scendeva a zig zag lungo il corpo per 20–30 mm fino al punto d'ingresso e poi risaliva. Lui va dalla fine della colonna in obliquo dritto alla strada della lingua, circa 45°.
  - Regola su tutti i passaggi da 12 mm in su: fra il secondo e il penultimo punto si va il più dritto possibile, se la linea sta dentro con 0,6 mm di margine, non è più verticale di 60° sulle colonne e non passa sopra colonne già cucite prima. 44 passaggi accorciati, 0,53 m di filo in meno.
  - Una trappola: due punti di una strada su colonne vicine sembravano un giro del raso e spezzavano il passaggio. Ora un giro è tale solo se ha una colonna subito prima o subito dopo.
- **Biforcazioni S 3, S 7, S 8:** la colonna subito fuori dalla parte comune Lorenzo la cuce di seguito attraverso la punta della V anche con 1,6–1,9 mm di distacco. Regola: solo in quella colonna, fino a 2,5 mm (9 casi). Le altre colonne si uniscono fino a 1,5 mm solo entro 6 colonne da una colonna intera, così una fessura lunga e sottile non si riempie: nella S 2 ne riempiva 30 mm.
- **Un pezzetto isolato** di 1,2 mm alla radice della S 8 veniva cucito per ultimo e la lingua finiva dalla parte sbagliata (salto di 24,8 mm). Ora le isole si cuciono per prime, e sotto 1 mm² si tolgono come i becchi.
- **Capi nel corpo, a destra:** la colonna dopo partiva 2–4 mm più dentro del capo, lui la fa partire dal capo. Non ancora applicato.
- **Un rombo inutile tolto** (bordo 51): non ancora una regola.

Misurato sulla versione nuova, aperta in Stilista: doppi 22 mm nel calcolo e 25 nel file, in vista 7–8 mm in 2–3, sulle punte dei vuoti; doppi in verticale 0; punti sotto 0,5 mm 0, anche nel file; nessun buco da 2 mm; denti 95%. Salti da una colonna all'altra oltre 5 mm: da 5 a 3, nelle biforcazioni S 8 a x 131, S 10 e S 14. Filo oltre 0,5 mm fuori dal contorno: 10 mm, al massimo 0,93, sulle punte delle V cucite di seguito.

**Ricamato in macchina e altri passaggi inutili (2026-11-10).** Lorenzo: *«ho messo in macchina così come è, ma secondo me ci sono ancora dei passaggi che sono inutili»*. Ha ricamato la versione `doppi-raso-7`, il giudizio sul ricamo non c'è ancora. Ha corretto 4 zone, tutte nei pezzi del corpo:

- **Il dente che torna indietro verso la lingua** (bordo 15 verso S 8, bordo 51 verso destra): a fine colonna il mio filo faceva il dente all'indietro e poi invertiva la marcia verso la lingua. Lui va dritto. Regola: il dente si toglie solo se il passaggio dopo va in una lingua e il giro è almeno il doppio della linea dritta, o 1,5 volte se è l'ultimo punto prima della lingua. Tolti 13. Provato prima su tutti i passaggi lunghi: i denti scendevano dal 99 all'86%, perché toglieva anche quelli giusti, prima delle V.
- **Un giro lungo per cucire un pezzetto** (bordo 51, x 215–219 y 316–333): circa 25 mm di giro per cucire 2,8 mm di colonna e tornare. Lui toglie giro e pezzetto, come nel primo giro di correzioni. Regola: un pezzo di colonna sotto 3,5 mm raggiunto con un giro lungo più di 3 volte la strada dritta più 4 mm si toglie; si va dritto, o a zig zag di 0,9 mm se la linea dritta sarebbe quasi verticale. Un caso, 39 mm di giro tolti.
- **Trappola nel riconoscere i pezzi:** un passo della strada fra colonne vicine sembrava un giro del raso. Ora un giro conta solo se ha accanto un tratto di colonna.
- **La pulizia si rifà dopo aver tirato dritti i passaggi lunghi:** la strada nuova cambia i punti prima della lingua.

Misurato sulla versione nuova, aperta in Stilista: doppi 17 mm nel calcolo e 20 nel file, in vista 7–8 mm in 2–3; doppi in verticale 0; punti sotto 0,5 mm 0, anche nel file; nessun buco; denti 92%. Restano 3 salti oltre 5 mm in biforcazioni (S 8 a x 131, S 10, S 14). Un dente verso la S 8 resta, perché la linea dritta passerebbe sulla punta della rientranza fra la S 7 e la S 8.

**La biforcazione della S 10 e la colonna fino in fondo (2026-11-10).** Lorenzo: *«passaggi vicino a biforcazioni con il passaggio sopra che non copre e fa un salto lungo, ho corretto quello»*. 3 zone:

- **S 10, x 203–205 y 454–472:** la fessura fra i due rami resta larga 1,5–1,9 mm per più colonne. Lui cuce di seguito due colonne, non una: il primo ramo si ferma a 204,0 e la colonna 204,3 si cuce intera al ritorno.
  - Regola: un secondo livello, la colonna dopo, fino a 3,2 mm.
  - Prova con due livelli ovunque: i salti si spostavano di una colonna nelle biforcazioni che ne vogliono uno solo (S 3, S 7, S 8, S 9).
  - Ora ogni lingua si costruisce con uno e con due livelli e si tiene quella con meno salti fra colonne vicine oltre 5 mm: da 3 salti a 1.
  - Resta la S 8 a x 131: ha due biforcazioni, una ne vuole uno e l'altra due. La scelta va fatta per biforcazione, non per lingua.
- **Bordo 21, colonna fino in fondo:** prima di uscire col passaggio la colonna arriva al contorno, 1,9 mm più in là. Era già una regola del 9 novembre. Ora l'allungamento porta il capo fino al contorno, fino a 2,5 mm, quando dopo parte un passaggio e il tratto non è cucito da un altro pezzo: 19 capi, 28 mm.

Misurato sulla versione nuova, aperta in Stilista: doppi 17 mm nel calcolo e 20 nel file, in vista 7–8 mm in 2–3; doppi in verticale 0; punti sotto 0,5 mm 0; nessun buco; denti 93%. Filo oltre 0,5 mm fuori dal contorno: 13 mm, al massimo 1,09 mm, sulle punte delle V cucite di seguito.

**I due riferimenti e il sistema salvato (2026-11-11).** Lorenzo: *«Provato in macchina funziona bene. Ora sia l'ultima versione con il raso più largo fatta all'inizio, che quella fatta alla fine con raso più vicino di densità sono i nostri oggetti di riferimento. Vanno salvati i sistemi di parametrizzazione che hanno permesso questo, perché ora avrò vari disegni da sistemare e correggere»*.

- **Il sistema** è in [`strumenti-sviluppo/doppi-ricostruzione/`](../../strumenti-sviluppo/doppi-ricostruzione/README.md).
  - `leggi.mjs` legge da Stilista il riempimento selezionato, solo GET.
  - `prepara.mjs` lo porta nel riferimento della catena: asse del corpo a x 214,73, punto più alto a y 95,108.
  - `parametri.mjs` ricava i valori dai parametri del riempimento: passo arrotondato a 0,1 per il DST, punto, sfasamento, foro minimo, allungamento, tagli e radici. Contiene anche le regole di Lorenzo.
  - `ricostruisci.sh` fa tutta la catena, i controlli e il DST da guardare; `apri.mjs` lo apre in Stilista.
  - I programmi sono quelli dell'ultima versione, senza percorsi locali. Il motore della diagnosi si costruisce dai sorgenti del tool, e dà gli stessi conti di prima.
- **I dati dei due riferimenti** restano fuori dal repo, nelle note condivise (`doppi-riferimenti/`): i riempimenti letti da Stilista, i punti ricamati a raso largo con le correzioni di Lorenzo, le versioni 7 e 9 a raso denso.
- **Provato partendo solo dai dati di Stilista:**

| | raso largo (passo 0,5, punto 3,2) | raso denso (passo 0,303 → 0,3, punto 3,0) |
|---|---|---|
| doppi del riempimento di Stilista | 4.801 mm, in vista 2.068 | 9.573 mm, in vista 4.260 |
| doppi ricostruito | 12 mm, in vista 6 | 19 mm, in vista 9 |
| doppi in verticale | 0 | 0 |
| punti sotto 0,5 mm | 0 | 0 |
| punti di colonna oltre punto + 1,4 mm | 0 | 0 |
| buchi lunghi almeno 2 mm | 11 (il ricamato a mano ne ha 47) | 0 |
| filo oltre 0,5 mm fuori dal contorno | 14 mm, al massimo 1,44 | 13 mm, al massimo 0,95 |
| denti a fine colonna | 94% | 93% |

- **Il raso largo ricostruito da zero non l'ha ancora visto Lorenzo:** il ricamato a raso largo è quello fatto con le lingue di Stilista e le sue correzioni a mano.
- **Una regola nuova, nata dal raso largo:** nessun punto di colonna oltre il punto + 1,3 mm, come Stilista (al massimo 4,5 mm col punto da 3,2). Le colonne senza fori interni più lunghe di così prendono un foro nel mezzo (588 nel raso largo). I punti allungati dalle fessure e dalla colonna fino in fondo si spezzano su un foro della fase (62 e 93).
- **I «salti» fra colonne vicine:** con passo 0,5 e foro minimo 1 mm il giro normale arriva a 5–6 mm, e il raso di Stilista ne ha 180 così. La soglia del controllo ora è il punto più due volte il foro minimo più 0,5 mm.
- **Limiti:** la catena vale per la famiglia corpo verticale con lingue ai lati; un disegno di forma diversa ha bisogno di uno schema del corpo suo. Nelle biforcazioni la scelta di una o due colonne si fa per lingua: dove una lingua ne ha due di tipo diverso resta un salto (1 per riferimento). Il DST non ha fermature.

**Le correzioni di Lorenzo sul raso largo ricostruito da zero (2026-11-11).** Lorenzo ha selezionato in Stilista il riempimento a raso largo del suo documento e ha chiesto *«l'output definitivo»*. È stato ricostruito col sistema salvato e aperto in Stilista. Lorenzo l'ha corretto a mano: *«ho corretto delle cose, leggile, interpretale e rendile regole per le prossime volte»*. Il confronto punto per punto trova 30 zone cambiate, di tre tipi.

- **Colonne fino al contorno, anche quando dopo parte un passaggio.**
  - Dove hai corretto: 14 fini di colonna. Le mie si fermavano a 1,2–4 mm dal contorno; Lorenzo le ha portate a 0,03–0,46 mm.
  - La causa: l'allungamento le portava già fino in fondo (fino a 2,5 mm), ma la pulizia finale le toglieva come «vertici inutili». È la regola dell'arrivo in una lingua, presa dalle correzioni del 10 novembre.
  - Ora:
    - la fine di una colonna sul contorno resta, se il tratto non è cucito da un altro pezzo e se il passaggio dopo si stacca dalla colonna di almeno 1 mm ogni 5. Misurato: il passaggio di Lorenzo nella S 4 si stacca 0,83 mm su 2,9; uno del raso denso che si stacca 0,38 mm su 3,2 fa 1,6 mm di doppio;
    - se dopo la fine c'è un puntino che torna lungo la colonna prima del giro, si toglie il puntino, non la fine;
    - l'allungamento arriva fino al punto più lungo di Stilista, punto + 1,3 mm: 4,5 mm col punto da 3,2.
- **Colonne strette.**
  - Dove hai corretto: in 5 punti delle lingue Lorenzo ha aggiunto colonne dove il mio passaggio tagliava e lasciava un buco. Sono nelle parti strette, dove la colonna è un solo punto obliquo, e sopra la punta dei vuoti fra due rami (S 4, S 13, S 19).
  - La causa: la regola che tira dritti i passaggi lunghi prendeva una fila di questi punti obliqui per un passaggio lungo e la tirava dritta.
  - Ora un punto obliquo fra due colonne vicine, con i due capi sul contorno e alto almeno 1 mm, è raso e non si tocca.
- **Ritorni lunghi sopra le colonne.**
  - Dove hai corretto: un blocco di circa 180 punti nella lingua D 9, spostati tutti insieme di 0,47 mm. Lorenzo: *«il blocco di 180 punti è perché l'originale aveva un doppio passaggio, in teoria andrebbe ragionata diversa ma per me è la modalità più veloce»*.
  - La causa: la lingua finiva in basso, e il pezzo di corpo dopo (4 colonne) cominciava dall'alto per finire in alto, dove parte la lingua seguente. Il filo tornava su con un punto di 12–16 mm quasi parallelo alle colonne.
  - Lorenzo ha tolto una colonna e spostato le altre per chiudere lo spazio. Ora `ritorno.mjs` fa lo stesso, distribuito: toglie la colonna cominciata dal capo sbagliato e allarga le 8 colonne cucite prima di 0,06 mm l'una. Le loro fini tornano sul contorno.
  - Un controllo nuovo conta i punti quasi paralleli alle colonne più lunghi di due punti: nel raso largo erano 1 e ora sono 0. Nel raso denso è 1, il salto già noto della S 8, che è un'altra cosa.
- **Non diventano regole:**
  - 2 giri dove Lorenzo porta il filo al contorno della colonna dopo prima di risalire. I giri che partono a 2,5–3,5 mm dal contorno, come nel raso di Stilista, sono quasi 3.000 e li ha lasciati.
  - Qualche passaggio semplificato a mano.
- **Rifatto da zero con le regole nuove:**
  - **Raso largo:**
    - doppi 12 mm, 6 in vista;
    - buchi da 2 mm in su 0 (prima 11);
    - zone cucite da Stilista e vuote nel mio 18 (prima 28);
    - salti 0 (prima 1);
    - ritorni lunghi 0;
    - punti sotto 0,5 mm e doppi in verticale 0.
  - **Raso denso:** uguale a prima (doppi 19 mm, 9 in vista, buchi 0). Le prime versioni delle regole lo peggioravano di 2–4 mm di doppi. Le condizioni sopra (tratto non cucito altrove, passaggio che si stacca, colonna stretta alta almeno 1 mm) sono nate da lì.

**Un disegno nuovo: il gambo più largo del corpo (2026-11-11).** Lorenzo ha selezionato un riempimento nuovo della stessa famiglia, in un documento senza nome:
- corpo verticale con 10 lingue a sinistra e 11 a destra, senza vuoti;
- 106 × 321 mm;
- passo 0,5, punto 3,2, sfasamento 0,7.

- **Il sistema salvato** l'ha preso senza modifiche:
  - doppi 8 mm, tutti coperti (Stilista: 1.289 mm, 944 in vista);
  - nessun buco.
  - Restavano però 4 salti e 3 ritorni lunghi, tutti alle spalle del gambo: il filo risaliva lungo il bordo del gambo con giri di 6–14 mm.
- **La causa:** il gambo in cima e in fondo era più largo della parte di corpo fra le rientranze (bordo a x 210 contro il taglio a 212). Lo schema metteva le 4 colonne del gambo oltre il taglio nella prima e nell'ultima lingua. Stilista le cuce col gambo.
- **La correzione.** Approvata da Lorenzo dopo aver visto le immagini: *«ok fallo»*.
  - Lorenzo sul taglio orizzontale alla spalla, proposto per primo: *«però si chiude in orizzontale poi vediamo lo stacco orizzontale tra lingua e parte sopra che ora è del centrale?»*. Le colonne del gambo si fermerebbero tutte alla stessa altezza.
  - Quindi il taglio è verticale, sul bordo del gambo:
    - le colonne del gambo sono corpo per tutta la loro lunghezza, fino al bordo della lingua;
    - la lingua si stacca fra due colonne, come nel resto del disegno.
  - In `piano.mjs`:
    - il gambo si riconosce dagli archi di lingua che cominciano in cima o in fondo al disegno;
    - il bordo del gambo è il 5% più esterno dei punti prima della spalla;
    - la spalla è dove il contorno esce di oltre 1 mm dal bordo dei primi 30 mm. Con 10 mm le piccole sporgenze del gambo venivano prese per la spalla.
  - In `schema-v3.mjs` il «bordo» da cui partono le strade verso le lingue non può essere una colonna del gambo. Se lo era, le lingue in mezzo restavano senza strada.
- **Rifatto:**
  - doppi 2 mm, tutti coperti;
  - salti 1 (prima 4);
  - doppi in verticale e punti sotto 0,5 mm 0;
  - scoperto 0,9 mm²;
  - denti 85% (prima 97%).
  - Resta 1 ritorno lungo nel corpo a destra (bordo 23, 13,7 mm), che col gambo non c'entra.
- **I due riferimenti,** rifatti da zero, escono identici punto per punto: lì il gambo non sporge oltre il taglio.
- **Lo stacco orizzontale c'era lo stesso.** Lorenzo, guardando in Stilista: *«il modo in cui abbiamo spezzato la prima lingua dal pezzetto sopra è un errore, rischia di vedersi lo stacco del filo non continuo»*, e ha indicato il disegno del taglio verticale.
  - Misurato: le colonne del gambo erano divise a y 146–149, cucite sopra da un pezzo e sotto da un altro. Lo schema divide il corpo prima di una lingua all'altezza dove la lingua comincia, e la lingua ora cominciava alla spalla.
  - Ora una lingua col gambo tiene come altezza quella dell'arco intero, dalla cima del gambo. Le colonne del gambo sono intere, dalla cima al bordo della lingua, in un pezzo solo, in cima e in fondo.
  - Conti uguali: doppi 2 mm, coperti; salti 1; denti 89%.

**Meno passaggi sotto il raso (2026-11-11).** Lorenzo, guardando il gambo del disegno nuovo in Stilista: *«si riesce ancora di più evitare tutti quei sotto passaggi? che rischiano di creare degli agglomerati di filo? A costo di semplificare il disegno. Anche questa come regola generale. Quando ci sono più di 3 passaggi sarebbe meglio semplificare»*. Sul timore di un dente fra lingua e gambo: lo stacco resta verticale, fra due colonne, e cambia solo l'ordine. Lorenzo: *«ok procedi»*.

- **Il controllo** (`passaggi.mjs`, ora in `controlli.sh`): un passaggio è un tratto di filo di seguito che non è colonna né giro. Si contano le righe del corpo (ogni 2 mm) attraversate da più di 3 passaggi e le celle da 1 mm con più di 3 passaggi sovrapposti.
- **Misurato prima:**
  - disegno nuovo: 5 passaggi per riga nel gambo in alto, 6 in basso;
  - Stilista sullo stesso disegno: quasi sempre al massimo 2;
  - raso largo fino a 7, raso denso fino a 6.
  - Nel gambo in alto c'erano tre viaggi dalla cima alla prima lingua: l'inizio che scende, la risalita per cucire il bordo del gambo, la salita finale dalla prima lingua di destra.
  - In basso, sotto l'ultima lingua, una strozzatura (il contorno arriva a x 211,3 col taglio a 212,0) divideva ogni colonna del bordo in due tratti. Il filo la attraversava una volta per colonna.
- **Le regole nuove, accese:**
  - **Il gambo si cuce per primo.** All'inizio del ricamo, se la prima lingua ha il gambo, il gambo sopra di lei e la colonna-guida fino alla lingua si cuciono subito, dalla cima in giù. Si entra nella lingua proprio dall'ultimo punto del gambo e si esce dallo stesso lato, verso il resto. Un ingresso a meno di 0,5 mm veniva unito alla fine della colonna, e la pulizia la accorciava di 3 mm.
  - **La strozzatura è come una rientranza.** Se fra il gambo e la lingua il contorno rientra di oltre 1 mm verso il taglio, la lingua si stacca lì. Il taglio è verticale, fra la colonna che la strozzatura lascia fuori e la prima dentro: la colonna in mezzo resta intera al corpo. Con un taglio orizzontale si spezzava e restavano 8 mm scoperti.
  - **La fine della colonna resta anche prima di una lingua,** se arriva al contorno e il passaggio dopo si stacca.
  - **Niente dentini sotto 1 mm a fine colonna prima del giro** (`dentini.mjs`). Lorenzo ne ha tolti 3; misurati 16 sul disegno nuovo, tutti nella colonna della radice di una lingua, e 37 nel raso largo.
- **Le regole provate e spente** (restano, si accendono con `FINE_CUCITA=1`, `GRUPPO_LIBERO=1`, `ZONE=1`). Sul disegno nuovo davano poco; sui riferimenti peggioravano:
  - l'ultima lingua del lato che cuce il resto fino in fondo: raso largo da 12 a 14 mm di doppi;
  - il percorso libero nei gruppi di colonne, dal capo più vicino o a serpentina: raso denso da 1 a 2–9 salti, anche limitandolo ai giri normali;
  - le zone separate nei gruppi: raso denso da 19 a 21 mm di doppi.
- **Risultato:**

| | prima | adesso |
|---|---|---|
| disegno nuovo, righe con più di 3 passaggi | 30 (al massimo 6) | 0 (al massimo 3) |
| disegno nuovo, celle da 1 mm con più di 3 passaggi | 7 | 1 |
| disegno nuovo, doppi | 2 mm, coperti | 2 mm, coperti |
| raso largo | doppi 12 mm, salti 0 | uguale |
| raso denso | doppi 19 mm, salti 1 | uguale |

- **Resta aperto:** nei due riferimenti le righe con più di 3 passaggi restano (raso largo 20, al massimo 7; raso denso 35, al massimo 6). Vengono dalle lingue e dalle biforcazioni, non dal gambo.

**Una grafica nuova della stessa famiglia (2026-11-11).** Lorenzo, dopo aver guardato la versione col gambo: *«va bene. ti ho selezionato una nuova grafica da fare»*.
- La grafica:
  - corpo verticale con 16 lingue a sinistra e 18 a destra, 6 vuoti;
  - 291 × 557 mm;
  - passo 0,5, punto 3,2, sfasamento 0,7.
- Il sistema l'ha presa senza modifiche:
  - doppi 9 mm, 4 in vista in un punto (Stilista: 3.320 mm, 1.311 in vista);
  - salti 1;
  - doppi in verticale e punti sotto 0,5 mm 0.
- **8 buchi da 2–2,8 mm,** tutti nella prima colonna del corpo accanto al taglio (x 210,2 o 219,2), dove arriva una rientranza fra due lingue.
  - Uscendo dalla lingua il filo andava al primo foro della colonna, 2–2,8 mm dentro il contorno, come nel raso di Stilista. Quel tratto restava coperto solo dal giro obliquo, mentre Stilista lì ha la colonna intera.
  - Nei riferimenti il taglio cadeva più lontano da quella colonna e non succedeva.
  - Ora (`attacchi.mjs`, dopo `dentini.mjs`): nelle colonne a meno di un passo dai tagli, se l'inizio o la fine sta fra 1,5 e 4 mm dal contorno, le due colonne accanto coprono quel tratto e lei no, la colonna arriva fino al contorno.
  - Una prima versione, che guardava solo se il tratto era coperto da qualcosa, scattava 76 volte e portava i doppi a 42 mm.
  - Risultato: buchi 0, doppi e salti uguali. Sui riferimenti: raso largo 31 attacchi, conti uguali; raso denso nessuno.
- **Resta:** 9 righe del corpo con più di 3 passaggi, al massimo 6, in un punto di circa 3 × 5 mm accanto al taglio di sinistra (y 541–545). Ci passano tre zig zag corti delle colonne interrotte del corpo e l'inizio di due strade verso le punte delle lingue.
- **Le correzioni di Lorenzo sulla grafica** (*«ho corretto delle cose, leggile»*): 8 zone.
  - **Il primo punto del ricamo** l'ha tolto: stava 0,3 mm fuori dal contorno per l'allungamento. È la seconda volta (anche sul raso definitivo). Ora il primo punto non esce dal contorno (`strette.mjs`).
  - **Lingua S 12, accanto a un vuoto.** Il passaggio tirato dritto correva lungo il bordo del vuoto a 0,7–0,8 mm; lui l'ha portato a 1,7–2,5. Ora `tira.mjs` tiene 1,7 mm dai vuoti (prima 0,6): la strada sta a 2,0–2,8 mm.
    - Messo invece nella costruzione delle lingue, il margine non toccava quei punti e aggiungeva un doppio in vista altrove.
  - **Le colonne strette a un punto obliquo sul bordo del vuoto** le ha allungate di circa 0,3 mm oltre il bordo, come l'allungamento di Stilista. Ora lo fa `strette.mjs`, solo sui vuoti, e solo se il punto resta sotto punto + 1,3 mm.
    - Fatto anche sul contorno esterno, muoveva più di 1.000 punti e i salti salivano a 21–25.
  - **Non diventano regole,** e restano da chiedere a Lorenzo:
    - lo zig zag del passaggio stretto nel punto con 6 passaggi (y 541–545);
    - un giro accorciato perché la colonna dopo parta a 0,7 mm dal contorno invece che al primo foro a 2,2. È il terzo caso così, su migliaia di giri come quelli di Stilista;
    - due fini di colonna prima di un passaggio, cambiate in due modi diversi;
    - un vertice da 0,5 mm tolto.
  - **Rifatto:**
    - grafica: doppi 9 mm (4 in vista), buchi 0, salti 1;
    - raso largo: uguale;
    - raso denso: doppi da 19 a 23 mm, tutti coperti (in vista sempre 9 mm in 3 punti);
    - disegno col gambo: uguale.

**Un'altra grafica, e un errore grave (2026-11-11).** Grafica nuova della famiglia col gambo: 106 × 242 mm, 9 lingue per lato, nessun vuoto. Rifatta senza modifiche: doppi 10 mm (1 in vista; Stilista 762, 540 in vista), buchi 0. Lorenzo, guardando in Stilista: *«qui c'è un errore grave. ci sono dei passaggi che passano sopra. in alto»*.
- **Misurato** (`sopra.mjs`, ora nei controlli): un tratto di passaggio è sopra se passa su colonne già cucite e nessuna colonna cucita dopo lo copre.
  - grafica nuova: 45 mm sopra il raso, quasi tutti nel gambo in alto;
  - disegno col gambo: 21,7 mm (prima della regola del gambo cucito per primo erano 1,8);
  - Stilista sulle stesse grafiche: 20 e 5,5 mm.
- **La causa:** la regola del gambo cucito per primo.
  - Nella grafica nuova la colonna più esterna del gambo aveva un pezzetto di 2 mm nell'angolo in cima, 50 mm lontano dal resto: andarlo a prendere voleva dire scendere sopra il gambo appena cucito.
  - Nel disegno col gambo una colonna era in due pezzi lontani 27 mm.
  - E dopo la prima lingua il filo usciva dal lato da cui era entrato, e poi riattraversava il gambo per andare alla lingua dopo.
- **Ora:**
  - un pezzetto sotto 3 mm, da solo su una colonna del gambo e lontano dal resto, si toglie come un becco;
  - il percorso nel gambo può cominciare da qualunque tratto e passa sempre al tratto vicino che lo tocca, prima a quello che altrimenti resterebbe isolato. Il viaggio fra un tratto e l'altro pesa tre volte;
  - dalla prima lingua si esce sempre dal lato verso il resto;
  - il primo punto del ricamo si porta 0,1 mm dentro il contorno, invece di toglierlo, quando il punto dopo è lontano più di 1,5 mm. Togliendolo restava un buco di 2,5 mm.
- **Rifatto:**
  - grafica nuova: 12 mm sopra il raso, a pezzetti fino a 1,4 mm;
  - disegno col gambo: 8,1 mm, fino a 2 mm;
  - buchi 0 su tutti e cinque i disegni;
  - i riferimenti hanno gli stessi conti (il gambo lì non scatta).
- **Restano nella grafica nuova:** due giri lunghi di circa 12 mm vicino alle spalle in basso.
  - A destra il gambo sporge oltre il taglio meno di una colonna e non arriva al fondo: non è un gambo per la regola, e la colonna più lunga resta alla lingua.
  - A sinistra c'è un pezzetto di colonna lungo zero seguito da un ritorno, che la regola dei ritorni non riconosce.
- **Le correzioni di Lorenzo su quella grafica** (*«ho corretto delle cose, leggile»*): 3 zone.
  - **Il primo punto del ricamo** l'ha tolto anche col punto dopo a 2,3 mm. I 2 mm in cima alla prima colonna gli vanno bene. Ora il primo punto fuori dal contorno si toglie sempre (con `PRIMO_DENTRO=1` si porta invece dentro).
  - **Il ritorno lungo nella lingua S 8:** al posto del punto di 11,8 mm sopra la colonna ha messo uno zig zag sotto il raso, fra x 210,9 e 212,0, sotto le colonne del corpo cucite dopo, a passi di 1,5–1,7 mm, fino all'inizio della colonna.
    - Ora `ritorno.mjs` fa così con i ritorni lunghi che non vengono da due colonne nello stesso verso: zig zag fra 0,65 e 1,75 mm dalla colonna d'arrivo, dal lato dove almeno due colonne si cuciono dopo, a passi di circa 1,6 mm.
    - Risultato: grafica salti da 2 a 0 e ritorni da 2 a 0. Raso denso: sparisce il salto della S 8 che c'era dall'inizio, doppi da 23 a 21 mm. Disegno col gambo: salti da 1 a 0. Raso largo e l'altra grafica: uguali.
  - **Resta da fare:** lì accanto Lorenzo ha portato dritta fino in fondo una colonna, dove la lingua faceva un giro storto e lasciava un groviglio di punti piccoli. Viene da come si costruisce la radice della lingua S 8.

**Un disegno col gambo lungo in mezzo (2026-11-24).** Lorenzo: *«possiamo riattivare per usarlo di nuovo?»*. Il sistema c'era ancora; il plugin installato ora dà `indici_documento`, e il lettore lo usa.
- **Il disegno:**
  - 334 × 683 mm, raso fitto (passo 0,303, punto 3,2, sfasamento 0,7), 2 vuoti;
  - 19 + 22 lingue in due gruppi, con un gambo lungo circa 160 mm in mezzo.
- **Rifatto senza modifiche:**
  - doppi 54 mm, 4 in vista (Stilista 6.563, 2.289 in vista);
  - salti 0.
  - Ma nel gambo in mezzo fino a 17 passaggi nella stessa riga.
  - Il bordo del gambo ondeggia: le colonne vicine al bordo erano spezzate in 2–5 pezzi, e una strozzatura (da 12 a 10 mm, a y 430–440) le divideva tutte in un pezzo sopra e uno sotto. Cucite colonna per colonna, ognuna attraversava la strozzatura con un passaggio suo.
- **Lorenzo:** *«ci sono troppi passaggi sotto il gambo centrale. troviamo un modo per ridurne un po' anche a costo di togliere qualche scalino»*.
- **Gli scalini** (`piano.mjs`), solo dove su quel lato non c'è una lingua (nei gambi):
  - due pezzi di colonna staccati da meno di 2 mm si cuciono di seguito;
  - una rientranza bassa, fino a 1,8 mm verso l'interno e lunga fino a 20 mm, si riempie: la colonna la attraversa cucendo;
  - un pezzetto sotto 6 mm staccato dal resto della colonna non si cuce.
  - E `verticali.mjs` può spostare di lato un passaggio che sta già in una rientranza riempita, se resta a meno di 2 mm dal contorno: senza, i passaggi lì non si spostavano e restavano 2 doppi in verticale.
- **Provato e scartato:**
  - le colonne interrotte del corpo a serpentina: lì non c'entravano, i pezzi stanno nei gruppi delle lingue;
  - il percorso libero nei gruppi: 10 passaggi invece di 15, ma 213 mm di filo sopra il raso già cucito.
- **Rifatto:**
  - doppi 34 mm, 4 in vista;
  - doppi in verticale, salti e buchi 0;
  - nel gambo in mezzo al massimo 4 passaggi per riga (prima 17);
  - righe del corpo con più di 3 passaggi da 104 a 35, al massimo 9 nel gruppo di lingue in basso;
  - filo oltre 0,5 mm fuori dal contorno 179 mm, al massimo 1,7 mm, nelle rientranze riempite: è lo scalino tolto.
- **Sugli altri disegni:**
  - raso denso: doppi in vista da 9 a 6 mm, righe con più di 3 passaggi da 35 a 21;
  - le due grafiche: un po' meglio;
  - disegno col gambo: uguale;
  - raso largo: doppi in vista da 6 a 8 mm (un doppio nuovo di 2,2 mm nel gambo in basso, dove la colonna a x 211,2 è divisa fra due pezzi del corpo che si sovrappongono; il riempimento cambia solo l'ordine), righe con più di 3 passaggi da 20 a 17.
- **Errori gravi, visti da Lorenzo in Stilista:** *«ci sono dei buchi. secondo fai unire dei blocchi di raso verticale, il raso non deve mai unirsi in orizzontale su due blocchi di colonne verticali, si vedrebbe la giunzione»*. Poi: *«nel gambo lungo in mezzo»*, *«guarda appunto anche i vecchi generati, non avevano questi errori»* e *«occhio a non esagerare con la riduzione dei dettagli del gambo centrale»*.
  - **Misurato:** la regola era troppo larga.
    - Il controllo «niente lingua vicina» (2 mm) lasciava passare anche le punte delle rientranze fra due lingue: 45 pezzi di colonna uniti. Uno, a x 210,9, era diventato un pezzo solo da y 95 a 663, attraverso tutte le rientranze di un lato.
    - I pezzetti tolti erano 6.
  - **Provato e scartato:** dare ogni pezzo di colonna intero a un gruppo solo, nel tratto lungo di gambo fra due lingue. Doppi a 265 mm, 14 doppi in verticale.
  - **Ora la regola è prudente:**
    - vale solo a più di 8 mm da ogni lingua;
    - non toglie nessun pezzo (`SCALINO_PEZZO` di serie 0);
    - riempie solo rientranze fino a 1,5 mm di profondità e 15 mm di lunghezza.
    - Sul disegno: 26 punti uniti, tutti nei gambi; nel gambo in mezzo al massimo 11 passaggi per riga (17 senza regola, 4 con quella larga); doppi 37 mm, 4 in vista; buchi, salti e doppi in verticale 0; filo oltre 0,5 mm fuori dal contorno 37 mm (179 con quella larga).
  - **Gli altri cinque disegni:** di nuovo con i conti di prima. Raso largo doppi 12 mm, 6 in vista; raso denso 21 mm, 9 in vista.
  - **Controllo nuovo** `giunzioni.mjs`: almeno 3 colonne vicine spezzate fra due pezzi entro 0,5 mm di altezza. Sulla versione vista da Lorenzo dava 0: la giunzione che vede lui non è ancora misurata.

**La linea che non arriva in fondo (2026-11-24).** Lorenzo: *«errore sempre comune è che non finisci la linea, e uscendo prima si crea un buco. risolvilo su ogni lingua»*. Le sue correzioni nel file erano solo due, minime: il buco l'ha visto, non corretto.
- **Dov'era:** accanto a ogni lingua, sulla colonna appena dopo la punta della rientranza (sul disegno col gambo x 211,2, a y 206, 289, 308, 510, 577, 596). Lì la colonna è divisa fra il pezzo di bordo sopra la rientranza e quello sotto, e fra i due restavano 6,4 mm senza linea.
- **Perché:** due passi tagliavano ciascuno un punto intero (3,2 mm) alla giunta fra i due pezzi, dentro il disegno:
  - `denti-fissa.mjs`, «la colonna accanto parte più dentro», pensata per le fini di colonna sul contorno: con punti da 3,2 mm il taglio arrivava 2–3 mm oltre la fine della colonna prima;
  - `ripulisci.mjs` toglieva la fine della colonna come vertice inutile, perché la proteggeva solo se stava sul contorno.
  - Con 6,4 mm il buco superava il limite di `chiudi-fessure.mjs` (6 mm) e restava.
- **Ora:** il taglio di `denti-fissa` vale solo dove la colonna finisce sul contorno (entro 1,2 mm); `ripulisci` protegge la fine anche alla giunta con un altro pezzo della stessa colonna; `regole9` non sposta più la fine di una colonna quando allontana un passaggio dal bordo (nel raso largo la toglieva dal contorno e lasciava un buco da 2,3 mm). Si spengono insieme con `GIUNTE=0`.
- **Controllo nuovo** (per ora fuori dal repo): le zone dentro il contorno che nessun filo copre, col filo largo 0,4 mm. Sul disegno col gambo da 61 zone (35 mm²) a 41 (22 mm²); l'originale di Stilista ne ha 53 (22 mm²). Vale solo per i rasi fitti: dove le colonne sono più larghe del filo conta migliaia di zone e non dice niente.
- **Sul disegno col gambo,** gli altri conti uguali: doppi 37 mm, 4 in vista; buchi, salti, doppi in verticale 0; denti 90%.
- **Sugli altri cinque:** nessun buco, doppio in vista o giunzione dritta in più; denti un po' meglio dappertutto (raso denso da 93 a 94%, grafiche da 87 a 90% e da 86 a 92%, disegno piccolo da 92 a 94%); doppi uguali, tranne la prima grafica da 9 a 7 mm e il raso denso da 21 a 22 mm.
- **Peggiora un po':** il filo sopra il raso già cucito, in tutti: col gambo da 21,2 a 23,5 mm, raso largo da 10,6 a 15,3, raso denso da 7,8 a 11,3, prima grafica da 12,5 a 17,5; disegno piccolo da 8,1 a 7,1, seconda grafica uguale. Da guardare.
- **Provato e scartato:** far partire dal bordo ogni colonna il cui primo foro sta a più di 1,5 mm (come fa Stilista col raso). Copriva di più (27 zone, 14,5 mm²), ma rifaceva una giunzione dritta su 3 colonne, un buco da 2 mm, 20 mm di filo oltre 0,5 mm fuori dal contorno nelle lingue (prima 3) e denti dal 90 all'85%.
- **Gli agganci verticali vicino alle lingue** (*«ci sono sempre degli agganci verticali in prossimità delle lingue puoi toglierli?»*): sono le V alla punta di ogni rientranza, dove si incontrano il pezzo di bordo sopra e quello sotto. Tutti e due fanno il dente all'indietro alla giunta, ad altezze sfalsate dalla fase dei fori. Farli finire tutti alla stessa altezza toglierebbe le V ma farebbe la giunzione dritta che Lorenzo ha vietato. Chiesto a lui come preferisce.
- **Spostare la linea fra lingue e centrale, lingua per lingua (2026-11-25).** Lorenzo: *«ma non si può spostare un po' di più la linea che divide le lingue dal centrale? per ogni lingua una valutazione con la successiva? almeno per ridurre un po'»*.
  - **Misurato:** la colonna di bordo (la linea fra le lingue e il centrale) è fissa a x 211,1 e 218,1 per tutti i disegni, i valori del primo caso. Sul disegno col gambo le punte delle rientranze stanno da 0,1 a 4 mm prima: 107 colonne spezzate alle rientranze, fino a 10 in una. Sugli altri cinque il bordo sta già quasi sulle punte: da 1 a 22 colonne spezzate in tutto.
  - **Provato sul disegno col gambo, tre modi, tutti peggio** (prima: doppi 37 mm, filo sopra il raso già cucito 23,5 mm, zone scoperte 41, giunzioni dritte 0):
    - il bordo di ogni lingua subito oltre la più profonda delle sue due rientranze (`BORDO_LINGUA=1`): colonne spezzate da 107 a 74, ma doppi 61 mm, filo sopra il raso già cucito 107 mm, 4 giunzioni dritte;
    - il bordo oltre la meno profonda (`BORDO_LINGUA=min`): colonne spezzate da 107 a 8, ma doppi 54 mm, filo sopra il raso già cucito 76 mm, righe con più di 3 passaggi da 73 a 257;
    - le colonne oltre la punta intere a una delle due lingue, se si fermano alla rientranza accanto (`UNISCI_RIENTRANZE=1`): 51 colonne non più spezzate, ma doppi 70 mm, filo sopra il raso già cucito 193 mm, zone scoperte 70, una giunzione dritta.
  - **Perché:** i pezzi tolti alle lingue vanno cuciti dopo, dal centrale o da un'altra lingua, e per arrivarci il filo passa sopra il raso già cucito. Per ridurre gli agganci così bisogna rifare anche l'ordine in cui si cuciono quei pezzi.
  - Le tre prove restano nel programma, spente di base: senza le variabili lo schema è identico a prima.
  - **Rifatto l'ordine (2026-11-26).** Lorenzo: *«prova a rifare l'ordine di cucitura di quei pezzi»*. Con `BORDO_LINGUA=min RIORDINA=1` i pezzi tolti alle lingue fino a 40 mm (`LIBERI_MAX`) si cuciono subito, accanto alla lingua dove cominciano: dalla colonna più interna verso il bordo, a serpentina, e l'ultima colonna è il bordo stesso, che va avanti. Se il gruppo comincia prima della lingua si cuce prima di lei. Le colonne più lunghe restano alla fine del lato.
    - **Misurato sul disegno col gambo** (prima / bordo spostato senza riordino / con riordino): colonne spezzate 107 / 8 / 8; doppi 37 / 54 / 30 mm; filo sopra il raso già cucito 23,5 / 76 / 47 mm; righe con più di 3 passaggi 73 / 257 / 181; zone scoperte 41 / 40 / 59; giunzioni dritte 0 / 0 / 1; buchi di almeno 2 mm 0 / 0 / 1.
    - Il riordino toglie metà del danno ma non tutto: resta peggio di prima per filo sopra il raso, passaggi sotto il raso e zone scoperte. Il filo sopra il raso che resta è soprattutto dentro le lingue vicine al bordo spostato, e c'era già senza il riordino. Spento di base.
    - **Lorenzo l'ha guardata in Stilista (2026-11-26):** *«ci sono dei punti che hanno davvero troppo filo sotto. nelle versioni precedenti non accadeva. così si rovina il ricamo»*. Sono i passaggi a zig zag ammucchiati vicino alle punte delle rientranze: le righe con più di 3 passaggi sotto il raso salgono da 73 a 181 (257 senza riordino). Una prova che fa salire questo conto non va mostrata come miglioramento, anche se toglie doppi o agganci.
- **Giunta in diagonale e centrale più stretto (2026-11-26).** Lorenzo: *«prova la B - e prova anche a ridurre il corpo centrare isolato e aumentae quindi lo spazzio degli innesti delle lingue»*. Provato sul disegno col gambo, tutto spento di base:
  - `GIUNTA_DIAG=0.5`: le colonne oltre la punta della rientranza si spezzano 0,5 mm più in basso per ogni colonna di distanza dalla punta (al massimo il 40% della strada verso la rientranza accanto). Doppi 41 mm (prima 37), filo sopra il raso già cucito 21,5 mm (23,5), righe con più di 3 passaggi 74 (73), zone scoperte 40 (41), giunzioni dritte 0.
  - linea fra lingue e centrale 1 mm più verso il centro per lato (`BORDO_S=212.1 BORDO_D=217.1`; le colonne intere prese dalle lingue il centrale non le ricuce): doppi 68 mm, filo sopra il raso già cucito 79 mm. Con la giunta in diagonale: doppi 66 mm, 81 mm. Molto peggio.
  - Lorenzo, guardata la giunta in diagonale: *«troppi passaggi sotto, rendiamo più omogeneo i laterali se questo permette di evitare i passaggi sotto»*.
- **Da dove vengono i passaggi sotto (misurato 2026-11-26), anche nel ricamo di oggi:** dove il contorno fra due lingue lontane è a smerli, le colonne vicine al taglio hanno più pezzi con dei vuoti in mezzo. Si cuciva colonna per colonna: un passaggio per ogni colonna sopra il vuoto, fino a 11 nella stessa riga. Sul disegno col gambo: a destra fra y 345 e 527, a sinistra fra y 348 e 512, e in basso a sinistra y 710-735.
  - `STRATI=1` (spento di base): nelle colonne vicine con lo stesso numero di pezzi, prima tutti i pezzi di sopra, un passaggio, poi quelli di sotto. Sullo schema le celle da 1 mm con più di 3 passaggi scendono da 43 a 15, ma le righe salgono da 69 a 88: sugli smerli le colonne hanno numeri di pezzi diversi. Raggruppando i pezzi che si toccano è peggio (fino a 14 passaggi).
  - Rendere omogenei i laterali vuol dire cambiare il contorno agli smerli: chiudere i vuoti (in tutto circa 280 mm² di disegno in più) o togliere i pezzi corti (circa 120 mm² in meno). Chiesto a Lorenzo quale.
- **Bordo del centrale levigato dove non ci sono lingue (2026-11-26).** Lorenzo, dopo aver guardato le prove: *«mi sembra che quello con il centrale stretto sia il migliore per ora, ma non mi fa impazzire. prova a levigare i bordi del centrale dove non ci sono le lingue e vediamo se viene più facile»*. `LEVIGA=60` (in `piano.mjs`, spento di base): fra la prima e l'ultima lingua di ogni lato, lontano almeno 8 mm da ognuna e solo dove il corpo arriva fino al taglio, il bordo diventa la sua media mobile su 60 mm di altezza; le colonne si ritagliano su quel bordo. Cambiano circa 115 mm² di disegno. Il gambo in cima e in fondo non si tocca: con la prima versione, che lo toccava, il gambo perdeva la spalla.
  - **Misurato sul disegno col gambo, col centrale stretto** (prima / centrale stretto / centrale stretto e levigato): righe con più di 3 passaggi 73 / 76 / 23; doppi 37 / 68 / 64 mm; filo sopra il raso già cucito 23,5 / 79 / 79 mm; zone scoperte 41 (22 mm²) / 51 (25 mm²) / 59 (94 mm²); filo oltre 0,5 mm fuori dal contorno 37 / - / 123 mm. Le zone scoperte e il filo fuori sono gli smerli tolti e riempiti, misurati sul contorno vecchio.
  - Restano due mucchi di passaggi, sotto il gambo in cima (y 141-153, 7) e alla spalla in fondo a sinistra (y 715-729, 12), che la levigatura non tocca.
  - **Lorenzo l'ha guardata in Stilista (2026-11-26):** *«ci sono intere linee che entrano senza motivo creando dei buchi. il programma è decisamente peggiorato»*. Le linee che entrano sono le colonne accorciate dove il bordo stava oltre la media: le sporgenze tolte lasciano scoperto il disegno (zone scoperte da 25 a 94 mm²). Accorciare le colonne per levigare non va bene; il conto delle zone scoperte va guardato prima di mostrare una prova. Spenta, e non estesa al gambo.
- **Levigatura che riempie soltanto (2026-11-26).** Lorenzo: *«chiudi i vuoti senza accorciare le colonne»*. `LEVIGA=30 RIEMPI=1` (in `piano.mjs`, spento di base): il bordo di ogni tratto è il più esterno nella finestra di 30 mm, poi la sua media, e mai più dentro del bordo vero; i pezzi di colonna di prima restano tutti, si aggiunge solo filo nelle rientranze. Cresce il disegno di circa 275 mm², al massimo 2,7 mm di larghezza (a sinistra sopra la lingua a y 512).
  - **Misurato sul disegno col gambo, col centrale stretto** (prima / centrale stretto / stretto e riempito): righe con più di 3 passaggi 73 / 76 / 21; doppi 37 / 68 / 66 mm; filo sopra il raso già cucito 23,5 / 79 / 81,5 mm; zone scoperte 41 (22 mm²) / 51 (25 mm²) / 47 (22,3 mm²). Il filo fuori dal contorno sale a 877 mm oltre 0,5 mm, al massimo 3,4 mm: è il riempimento. Restano i mucchi sotto il gambo (y 141-153, 7) e alla spalla (y 715-729, 12).
  - Con `LEVIGA_DIST=3` (riempire fino a 3 mm dalle lingue invece di 8) si riempie anche la rientranza fra due lingue vicine (a sinistra fra y 577 e 597, fino a 14 mm di larghezza): cambia il disegno, non va.
  - **Lorenzo l'ha guardata in Stilista (2026-11-26):** *«l'ultimo che hai aperto è un disastro. ci sono impunture che escono e il gambo centrale è tutto rovinato. Perché non riesci a fare più come facevi quando abbiamo fatto le prime versioni con i primi disegni? non l'ultimo disegno più denso, ma quello più largo»*. Riempire le rientranze del contorno vuol dire cucire fuori dal contorno: il filo oltre 0,5 mm fuori era salito da 37 a 877 mm, e andava letto come un errore, non come «è il riempimento». Il contorno di Stilista è il limite: niente prova che porta il filo fuori, niente prova da mostrare se il filo fuori sale.
  - **Il raso largo rifatto col programma di oggi, tutto spento (2026-11-26),** confrontato con la versione del 2026-11-11 (oggi / allora): doppi 12 / 12 mm, in vista 6 / 6; nel DST 11 / 11; buchi 0 / 0; salti 0 / 0; punti di colonna lunghi 0 / 0; area scoperta 1.303 / 1.321 mm²; filo oltre 0,5 mm fuori dal contorno 16 / 0 mm (al massimo 0,72 / 0,56); denti 92% / 94%; righe con più di 3 passaggi 22, al massimo 7 (come il 2026-11-11). Sul raso largo il programma fa quasi lo stesso di allora: i problemi del disegno col gambo vengono dal disegno (raso a passo 0,3, smerli lungo il corpo, gambo), non da un peggioramento della catena.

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
- Ogni banda ha 5 punti col tag `33554432` all'inizio e 5 alla fine, da 1,09 mm: **sono le fermature** (Lorenzo, 2026-11-04: *«si sono le fermature»*).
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

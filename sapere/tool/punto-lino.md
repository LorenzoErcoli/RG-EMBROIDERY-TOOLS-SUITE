---
titolo: Punto lino — una griglia di impunture a più colori, in sequenza non lineare, che simula un tessuto
tipo: tool
tool: [punto-lino]
data: 2026-12-02
---

**Stato: tool in prova, in «In sviluppo». Non è ancora stato cucito su macchina.** Codice in `apps/punto-lino/`.

## Da dove nasce
Lorenzo, 2026-12-02: *«Dobbiamo ricreare un pattern che noi chiamiamo punto lino. Il punto lino non è altro che una
serie di impunture perpendicolari, orizzontali e verticali posizionati come una griglia, con sequenza non lineare, con
intreccio vario e a più colori. Serve per simulare un tessuto fatto con fili intrecciati. Un esempio molto basico di
punto lino lo trovi aperto su Stilista, a 2 colori. L'obiettivo è creare un tool che abbia le caratteristiche di tutti
gli altri riguardo la possibilità di inserire dxf di riempimento o inserire le dimensioni del pannello da generare,
gestione delle aree vuote; parametri da avere sono densità della griglia, lunghezza punto e punto minimo, numero di
colori da sovrapporre e eventuale ripetizione dei colori e quante volte (esempio rosso, blu, verde, rosso, blu, verde è
x2).»*

## L'esempio, misurato (2026-12-02, letto dai punti cuciti con Stilista Link, sola lettura)
Una striscia di 46,6 × 1396,5 mm, 13 oggetti a punti, due aghi. Il file resta fuori dal repo.

- **Griglia**: righe ogni 1,00 mm, colonne ogni 1,02 mm (il passo si è aggiustato alla larghezza). La prima e l'ultima
  riga e colonna stanno **sul bordo**. 1397 righe e 46 colonne.
- **Ogni riga e ogni colonna si cuce una volta sola**, da bordo a bordo: insieme i 13 oggetti riempiono tutta la
  griglia, e nessuna linea è ripetuta (tranne 2 righe su 1397).
- **A quale passata tocca ogni linea è a caso**: gli scarti fra due righe di una passata vanno da 1 a 41 mm, quasi tutti
  sotto 10. Nel file il disegno è fatto a mano e copiato ogni 453 righe.
- **Ordine**: primo colore righe, colonne, righe (due volte), colonne; secondo colore righe, colonne, righe, colonne.
- **Quote**: 984 righe e 29 colonne al primo colore, 415 e 17 al secondo: circa 70 e 30.
- **Da una linea alla successiva** si cammina sul bordo, a serpentina. Nessun salto e nessun taglio dentro un colore; il
  secondo colore comincia a 1 mm da dove finisce il primo.
- **Punti**: ogni linea si divide in punti uguali; il passo cambia da una passata all'altra, da 2,8 a 3,7 mm (2,8 · 3,0 ·
  3,1 · 3,2 · 3,3 · 3,4 · 3,6 · 3,7). Dentro una passata i fori di tutte le righe sono allineati: non c'è sfalsamento.
- **Punto minimo** 1 mm (il passo della griglia): 0,64 e 0,51 mm solo in due punti isolati. Massimo 4,1.
- **Fermatura**: tre punti di 1 mm avanti e indietro all'inizio e alla fine di ogni colore.
- **Il bordo**: sui lati il filo passa in media 5,6 volte.

## Le decisioni di Lorenzo (2026-12-02)
- **Ripetere i colori divide la griglia, non la rifà** («Divide la griglia», scelto fra quattro disegni): con rosso, blu,
  verde ×2 le sei passate si dividono le righe e le colonne e ognuna si cuce una volta. ×2 intreccia di più e non aggiunge
  filo alla griglia. Rifare tutta la griglia sopra, sfalsata di mezzo passo, è stato mostrato e non scelto.
- **Ogni colore ha la sua quota** di righe e colonne; di serie uguali. Per rifare l'esempio: 70 e 30.

- **In Stilista lo stesso filo è lo stesso ago** (2026-12-03: *«quando invio su Stilista gli stop che sono dello stesso filo e
  quindi stesso colore dovrebbero avere lo stesso stop appunto»*): A B A B A va sugli aghi 2 3 2 3 2. Anche senza selezione: il DST
  si apre in un documento nuovo con un ago per stop, e poi il tool li cambia. Vale qui; la scelta di
  un ago per strato resta per gli altri tool.

## Come è fatto
1. **Le aree** (`aree.ts`): i contorni col ruolo *Perimetro* meno le *Aree vuote* (R5, R12), oppure il pannello a misure.
   Il vuoto vale anche senza perimetro: allora il pannello si centra sul disegno. Perimetro e vuoti possono accavallarsi,
   sporgere o avere un lato in comune: il bordo si ricalcola e ne resta uno solo.
2. **La griglia e i turni** (`trama.ts`): una passata per ogni linea, con la proporzione delle quote; *Casualità* 0 =
   regolare, 100 = a caso; *Variante* è il seme.
3. **Il filo** (`percorso.ts`): i tratti di una passata sono archi da fare una volta, i pezzi di bordo fra un capo e il
   successivo si fanno zero, una o due volte. Poiché ogni capo ha un tratto solo, i pezzi di bordo si alternano; se restano
   gruppi staccati si ripassano i pezzi più corti che li uniscono. Esce un filo continuo **senza salti**, anche attorno ai
   buchi; si salta solo fra pezzi separati. Sul rettangolo è la serpentina dell'esempio.
4. **I punti** (`motore.ts`): già sui decimi del DST, punto minimo per ultimo ([regola](../decisioni/punto-minimo-per-ultimo.md)):
   due capi di linea troppo vicini diventano uno a metà; lo spigolo del bordo vince sul capo, così il filo non taglia
   l'angolo di un vuoto. Il DST ha gli stessi punti dell'anteprima.

## Il check (2026-12-03)
Lorenzo: *«vorrei ragionare se secondo te c'è modo di creare dei pattern più ripetitivi. una sorta di check per
iniziare»*, poi *«sì i quadri, fasce in numero di linee, procedi»*, visti quattro disegni (Vichy, finestra, tartan a
specchio, Vichy irregolare).

- Cambia solo **chi decide il colore di una linea**: non più il caso con le quote, ma un **rapporto** di fasce in numero
  di linee che si ripete. Griglia, filo e punto minimo sono gli stessi; «A caso» dà lo stesso ricamo di prima, identico.
- Dentro un colore le linee si dividono ancora fra le sue passate (alternanze e ripetizioni): non cambiano i quadri,
  cambiano chi passa sopra dove si incrociano due colori.
- **Colonne** uguali alle righe o con le loro fasce; **a specchio** (A B C → A B C B); **spostamento** dal centro in mm,
  arrotondato alla linea; **quadri interi**; **disturbo** (le linee si scambiano il colore, quante ne ha ogni colore non
  cambia).
- **Quadri interi**: si cerca il numero di linee più vicino che finisce a fine fascia, mai un passo sotto il punto minimo
  (100 mm a passo 1 col 10 + 10: 100 linee ogni 1,01 mm).
- **Il limite**: una linea è un filo intero e sta sopra a tutto quello cucito prima. Tela vera (sopra, sotto a ogni
  incrocio), saia e pied-de-poule non escono così: servirebbe spezzare le linee e nascondere i passaggi.
- **Da vedere**: il colore cucito per ultimo cammina anche sul bordo e lì fa una cornice; in un check si nota di più.

### L'intreccio e l'ordine sopra e sotto (2026-12-03)
Lorenzo: *«per rendere tutto più intreccio non dovrebbe comunque esserci un ciclo di colori che si ripete?»*, poi *«c'è un
modo algoritmico per far sì che i passaggi sopra e sotto siano nel caso dei check comunque precisi e ordinati e non troppo
a caso?»*, e *«sì procedi con 1, 2 e 3»* (andata e ritorno, ordine, avviso).

- **Perché**: chi sta sopra dipende solo da quando si cuce. Col Vichy e una ripetizione il secondo colore sta sopra il 100%
  delle volte nei quadri misti; con 2, 3, 4, 5 ripetizioni 75, 65, 62, 59%: non arriva mai alla pari, perché il ciclo
  finisce sempre con lo stesso colore.
- **Andata e ritorno**: A B A B A, A B C B A. La sequenza è uguale letta nei due versi, quindi ogni coppia di colori è alla
  pari (fra 45 e 55% misurato). Le due A dei capi prendono metà linee delle altre; nel ritorno si invertono righe e colonne.
- **L'ordine**: nel check la passata di una linea la dice il suo posto nella fascia. Il motivo di un colore è la lista delle
  sue passate ripetute quanto pesano (A B A B A B A: 0 1 1 2 2 3 per A, 0 0 1 1 2 2 per B, 6 linee). *Scala* = in ordine;
  *spina* = va e torna (motivo doppio); *sparsa* = prima e seconda metà delle passate alternate. Cercando
  fra le disposizioni (2–6 colori, motivi da 2 a 16 linee) non se ne trova una che cambi più spesso fra sopra e sotto: la
  ricerca si è tolta. Sono la metà dei cambi di una tela vera (36 su 72 in un quadro da 6; la scala 20).
- **L'avviso** quando una fascia non è multipla del motivo, coi multipli vicini; e quando c'è una passata sola per colore.
- **I punti sul reticolo** (buchi dell'ago sugli incroci, sfalsati, per i rilievi): proposti, rimandati a un campione cucito.
- **Non visto a macchina**: se i motivi si leggono col filo vero.

- **Proposto, non fatto**: quadri tono su tono con un colore solo, con fasce fitte e fasce rade.

## Misurato sul motore (forme inventate)
Su sette forme (un buco, due buchi, vuoto che sporge, vuoti accavallati, vuoto col lato sul bordo, stella con buco, U) a 3
colori ×2: 0 salti, 0 punti sotto 1 mm nel DST, filo fuori dalla forma o nel vuoto al più 0,15 mm. 400 × 400 mm a 8
passate: 100.000 punti in meno di un decimo di secondo.

## Da sapere
- **Il bordo si carica**: ogni blocco di righe o di colonne cammina su circa metà del contorno. Con molte passate si sale
  in fretta (6 passate a 2 alternanze: 8–12 volte). La barra di stato lo dice e oltre 7 avvisa. **La soglia 7 è un'ipotesi**
  (l'esempio sta a 5,6): va confermata cucendo. Abbassare *Alternanze* è il primo rimedio.
- **Gli spigoli**: una riga che finisce a meno del punto minimo da uno spigolo finisce sullo spigolo, e il suo ultimo punto
  si storce di meno di 1 mm (8 incroci su tutta la stella di prova).
- **Griglia più fitta del punto minimo**: dove una passata cuce due linee vicine i capi si uniscono (si avvisa).

## Le corsie del bordo (2026-12-10)
Lorenzo, su un campione vero con molte passate a caso: *«sul bordo si creano tantissime sovrapposizioni ed il filo inizia a
rompersi perchè non è in grado più di camminare al terzo passaggio»*, e *«spostare alcuni passaggi di qualche millimetro
all'esterno? Ma di poco perchè il contorno deve comunque essere rispettato»*.

- **Corsie**: il bordo si conta a caselle di 0,5 mm; ogni pezzo di bordo va sulla prima corsia dove ci sono meno di
  *Fili uno sopra l'altro* fili (di serie 2). Le corsie sono a 0,4 mm l'una dall'altra, verso fuori (dentro il vuoto per
  un'area vuota), fino allo *Spostamento massimo* (di serie 1 mm). Se sono tutte piene, la meno carica, e si avvisa.
- La prima e l'ultima linea della griglia corrono sul contorno e non si spostano: occupano la corsia 0 prima di tutto.
- La riga che arriva si allunga nel suo verso fino alla corsia; se arriva storta (un buco tondo) resta com'è e un passo
  corto la porta alla corsia: una riga storta si vedrebbe.
- Agli spigoli la corsia sta sulla bisettrice a distanza 0,4 × k: non esce oltre lo spostamento.
- **Il filo sul bordo non diminuisce**: ogni blocco di righe cammina sui lati quanto è alta l'area, ogni blocco di colonne
  quanto è larga (il minimo per un filo continuo che tocca il bordo a ogni linea). Le corsie lo **spargono**. Misurato su
  150 × 100 mm, 3 colori × 3: sul contorno 16 fili nello stesso punto; con 1 mm di corsie al più 6, con 2 mm al più 3.
- Un progetto salvato prima si riapre con tutto sul contorno (limite 0).
- **Da confermare cucendo**: 2 fili e 0,4 mm.

## Il livello sopra (2026-12-10)
Lorenzo: *«la possibilità di inserire un livello di intreccio che fuoriesce dal riempimento griglia, cioè saranno gli altri
colori a riempire la griglia, questo si poggia sopra ad uno di questi, e si può decidere dove inserirlo, che percentuale di
riempimento»*. Fra tre disegni (sopra le linee di un colore, fra le linee, su linee a caso) ha scelto **su linee a caso**.

- Un colore suo, un ago in più. Prende la percentuale di **tutte** le righe e di tutte le colonne, scelte con un caso suo:
  la griglia degli altri non cambia.
- Si cuce dopo la passata scelta (0 = per primo; di serie in fondo). Una passata di righe e una di colonne.
- **Sotto resta vuoto** di serie, per la regola del 2026-12-04 (*«lasciare vuoto quando possibile il sotto se passa il
  sopra»*): quelle linee gli altri non le cuciono. Spenta, ripassa sopra la griglia.
- «Dove» è **il livello nella sequenza** (Lorenzo: *«no dove intendo il livello»*), non una zona del pezzo: un menu coi
  nomi delle passate. Le linee sono **a caso nella percentuale**, come il resto (*«come il resto è casuale rispetto alla
  percentuale»*).
- **Scelto da me**: la percentuale si conta su tutta la griglia.

## Ipotesi, non dette da Lorenzo
- Due alternanze righe/colonne per colore, di serie (è quello che fa l'esempio).
- Il punto di serie 3,2 ± 0,4 mm, diverso per ogni passata, preso dall'esempio.
- Le passate di uno stesso colore hanno tutte lo stesso numero di linee; nell'esempio la prima ne ha di più.
- La griglia è dritta (0° e 90°): niente rotazione, niente sfalsamento dei fori fra le righe.

## La vista Tessuto (2026-12-03)
Lorenzo: *«dammi la possibilità di vedere un po' meglio come verrebbe, quindi ingrandire i tratti»*. Nella vista Tessuto ogni
tratto dritto è un orlo scuro e poi il filo, nell'ordine di cucitura, con lo spessore del cursore (0,1–2 mm, di partenza
0,45): così l'incrocio si legge anche fra fili dello stesso colore. Solo a schermo (R15), non è un parametro e non va nei file.

## Manca
Un campione cucito; il confronto col tessuto vero.

# Manuale — RG Embroidery Tools

Guida d'uso agli strumenti della suite. Ogni tool genera un **tracciato di ricamo** a partire da una sagoma o da un'immagine, e lo esporta per Illustrator/Stilista (**SVG**) o per la macchina (**DST**). Non serve installare nulla: si apre nel browser.

---

## Concetti comuni a tutti gli strumenti

Valgono ovunque; le sezioni dei singoli tool danno per scontate queste cose.

**Il cartamodello (sagoma).** Dove c'è la sezione *Cartamodello*/*Sagoma*, carichi un file **DXF o SVG** col contorno del pezzo. Se il file non dichiara la sua misura fisica, usa il campo **Larghezza reale (mm)**: è la fonte di verità, il disegno viene scalato a quella misura. `0` = usa la misura letta dal file.

**Colori → ruoli.** Ogni colore del cartamodello è un *ruolo*, non una decorazione. Nella sezione *Colori e ruoli* assegni a ciascun colore cosa rappresenta (perimetro, area da riempire, area vuota, bordo…). Il campione è sempre accompagnato dal **codice colore** e dal numero di contorni, così due colori simili non si confondono. `— (ignora)` esclude quel colore.

**Aree vuote.** Un'area assegnata come *vuota* (o un contorno interno) è "niente ago qui": il ricamo non ci entra e i passaggi ci girano intorno.

**Anteprima.** A destra vedi il risultato in tempo reale. **Trascina** per spostarti, **rotella** per lo zoom; il bottone **Adatta** rimette il disegno intero nell'inquadratura. Cambiare un parametro **non** azzera l'inquadratura.

**Il filo è disegnato sottile.** In anteprima il filo è una linea fine (~0,1 mm): è una *vista*, non lo spessore reale del punto. Serve a vedere il percorso esatto.

**Esportazione — due formati.**
- **SVG** → per Illustrator/Stilista. È **allineato al file di partenza** (stesse coordinate) e **riapribile**: ricaricandolo nel tool, i parametri si ripristinano.
- **DST** → il file macchina (Tajima). Ogni colore cucito diventa un **cambio-ago** in sequenza. Il DST **non porta** il filo reale né il colore: quelli li imposti in macchina. Anche il `.dst` è riapribile (i parametri sono nascosti in fondo al file, la macchina li ignora).

**Esporta senza dati.** Di partenza un DST o un SVG porta dentro anche il progetto: parametri, ruoli, nome del file di partenza e, in certi tool, il cartamodello. Se devi dare il file a qualcuno e non vuoi che ci siano, attiva **Esporta senza dati** in alto: vale per tutti i tool e la scelta resta. Il ricamo è identico, ma quel file non si riapre più nel tool. Il disegno di un SVG resta, e nell'intestazione del DST restano i primi 16 caratteri del nome.

**Dove si salva.** Alla prima esportazione il browser apre la finestra **"scegli dove salvare"**: scegli cartella e nome (proposto in automatico dal nome del cartamodello). La cartella se la ricorda tra un tool e l'altro. *(Da telefono, o senza HTTPS, il file va nei Download.)*

**Preset** (dove presenti). Salvi una configurazione di parametri e la richiami. I preset **locali** restano su questo browser; i **condivisi** li vede chiunque apra il sito.

---

## Rete 45° (`net-45`)

**A cosa serve.** Genera una **rete di cordoncini a 45°** dentro una sagoma — la struttura tipo rete/cannage, con i cordoncini che arrivano al bordo e una fascia di raso sui bordi.

**Come si usa.**
1. **Cartamodello** — carica il DXF/SVG del pezzo (o *Cartamodello demo* per provare); imposta la *Larghezza reale* se serve.
2. **Colori e ruoli** — indica quale colore è il perimetro, quale l'area della rete, quali le aree di raso, ecc.
3. **Parametri** — regoli la rete: **Lato del quadrato** (dimensione della maglia), **Angolo diagonali principali/secondarie** (default 45° e −45°), **Rientro della rete dal bordo**, **Sposta rete** orizzontale/verticale, **Spessore della fascia di raso**, casella **Raso solo sui bordi bassi e laterali**, **Larghezza** e **Interlinea del cordoncino** (distanza tra un punto e il successivo lungo il filo), **Lunghezza del punto nei passaggi**, **Punto minimo**.

**Esportazione.** SVG (allineato al cartamodello) o DST (i cordoncini fanno gli aghi; i rasi restano forme da riempire a mano su Stilista).

**Consiglio.** Se la rete "sparisce", quasi sempre manca l'assegnazione del ruolo *area rete* a un colore.


**Riaprire un progetto.** Il campo di caricamento accetta anche un `.dst` uscito da qui: i parametri stanno dopo il record di fine, dove la macchina non guarda, e ricaricandolo tornano com'erano. Il cartamodello no — quello si ricarica a parte.
---

## Generatore pattern (`pattern-grammar`)

**A cosa serve.** Genera **pattern e basi ricamo** da una "grammatica" di zig-zag componibili (il cannage è solo uno dei risultati possibili). Il piano ha una **misura propria**; la sagoma è un ritaglio *opzionale*.

**Come si usa.** Il pannello parte dall'alto:
1. **Formato e scala** — **Larghezza/Altezza totale** del piano (esatte: quello che sborda viene tagliato al bordo), e *Ingrandisci tutti i parametri* (%).
2. **Cartamodello** — opzionale: un contorno di ritaglio (DXF/SVG) con la sua scala d'import. Caricandolo, **Larghezza e Altezza totale si adattano da sole** per coprire tutto il pezzo (lo stato sotto il file dice a quanto). Un contorno a cui dai un ruolo e che nel disegno è rimasto **aperto di poco** (fino a 5 mm) si chiude da solo, e lo stato lo scrive; se è aperto di più non ritaglia, e te lo dice.
3. **Colori e ruoli** — se hai importato un contorno, scegli quale usare come *Confine di ritaglio*. Una tinta marcata **Area vuota (non ricamare)** è un buco: dentro non si cuce e i passaggi ci girano attorno. Vale **anche da sola**, senza un confine: in quel caso toglie solo il suo buco e il resto del pattern (formato compreso) resta com'è. Col campo **Impuntura nelle aree vuote** (in *Percorso e confine*) il vuoto invece si **attraversa**: dentro i punti particolari spariscono e restano impunture dritte di quella misura, poi fuori il pattern riprende. Il buco può anche essere un secondo anello dello stesso colore del confine — allora vale la convenzione di Illustrator: il più grande è il perimetro, gli altri sono buchi. Una tinta marcata **Area di scarico (meno passate)** non ritaglia niente: dentro i suoi contorni i zig-zag verticali e orizzontali escono con meno passate, per scaricare i punti dove serve (di solito il montaggio). Il reticolo non si sposta e il cambio cade netto sul contorno; quanto scaricare lo dici con **Scarico nelle aree** in *Percorso e confine* (`50%` = metà delle passate, `0` = niente). È lo stesso scarico di *Pattern a zone*.
4. Gruppi di generazione (in accordion, si aprono/chiudono): **Zig-zag orizzontale**, **Zig-zag verticale**, **Deformazioni creative** (inclinazioni, onda in mm e gradi), **Variazioni nell'area** (vedi sotto), **Percorso e confine** (punto minimo/massimo, spessore di costruzione, sagoma di ritaglio, **Impuntura nelle aree vuote**: `0` = dentro non si cuce, un valore = dentro il vuoto il filo passa dritto a punti di quella misura).
5. **Preset** — salva/carica/elimina; c'è anche una libreria condivisa già pronta, e *Esporta/Importa file* per scambiare preset. Caricare un preset cambia **tutto il pattern ma non il pezzo**: larghezza, altezza, sagoma di ritaglio e cartamodello coi suoi ruoli restano come sono.

**Interlinea filo e passaggi del filo.** Nei due zig-zag l'**Interlinea filo** è la distanza fra un filo e il successivo: con l'altezza, decide quante volte il filo passa. Nello zig-zag orizzontale puoi invece dire direttamente i **Passaggi del filo**, contati ogni andata e ogni ritorno sul tratto (2 = un'andata e un ritorno, 4 = due e due): se è più di 0 vale quello, a qualunque altezza — anche 0, per esempio un punto nastro che ripassa 4 volte lo stesso tratto — e l'interlinea non conta. Il tratto finisce sempre sulla colonna, quindi i passaggi sono pari: un numero dispari si arrotonda. Un preset o un DST di prima, che non dicono i passaggi, li rimettono a 0. Lo stesso campo c'è in *Pattern a zone*.

**Variazioni nell'area.** Le misure del pattern cambiano da sinistra a destra, per esempio per imitare una pelle squamata col punto nastro (c'è il preset pronto *RG-PUNTO NASTRO — SQUAME*). **Misura ai lati** e **Misura al centro** sono in % del pattern: tratto, distanza fra le colonne e distanza fra i tratti scalano insieme, e in mezzo la misura sfuma da sola, senza stacchi (60 e 150 = ai lati piccolo e fitto, al centro grande e rado). **Irregolarità**: le colonne ondeggiano un poco e le distanze respirano, in modo morbido, in tutte le direzioni (100 = quella della prova approvata; il preset usa 70). **Inclinazione variabile del tratto**: di quanto al massimo il tratto orizzontale gira intorno al suo attacco sulla spina, a zone (il tratto tipico gira di circa un quinto del massimo). **Passaggi del filo ai lati** e **al centro**: come *Passaggi del filo* dello zig-zag orizzontale, ma diversi nell'area (per esempio 2 ai lati e 4 al centro; 0 = come il pattern). Il passaggio non è uno stacco su una colonna: nel primo quarto della mezza larghezza dal centro c'è solo la misura del centro, nell'ultimo quarto solo quella dei lati, e in mezzo una fascia in cui ogni tratto ha a volte una misura a volte l'altra — vicino ai lati quasi sempre la loro, poi metà e metà, poi quasi sempre quella del centro. **Variante**: un altro numero dà un'altra disposizione con gli stessi valori; lo stesso numero dà sempre lo stesso ricamo. Tutto a 100 e il resto a 0 = il pattern di sempre, identico. Da sapere: dove le squame sono piccole c'è più filo per superficie (sul punto nastro a squame circa 30 cm di filo per cm² ai lati e 14–16 al centro, contro 21 ovunque del classico), mentre i punti in tutto restano quasi gli stessi.

**Esportazione.** SVG o DST del tracciato continuo. **Il DST si riapre:** caricalo col bottone del cartamodello (*Carica DXF, SVG o un DST di qui…*) e torna tutto il programma — i parametri, il disegno che avevi caricato con la sua scala, e i ruoli dei colori (confine, aree vuote, aree di scarico) — e il ricamo si rigenera uguale. Il disegno viaggia dentro il DST fino a 256 kB (i cartamodelli veri ne pesano pochi); oltre, nel file ci sono i soli parametri e la barra di stato lo dice. I DST salvati prima del 7 ottobre 2026 hanno solo i parametri: il disegno va ricaricato a parte.

**Consiglio.** Le sezioni di generazione partono chiuse: aprile una alla volta per capire cosa muove ciascun parametro guardando l'anteprima.


**Riaprire un progetto.** Il campo di caricamento accetta anche un `.dst` uscito da qui: i parametri stanno dopo il record di fine, dove la macchina non guarda, e ricaricandolo tornano com'erano. Il cartamodello no — quello si ricarica a parte.
---

## Interlace (`interlace`)

**A cosa serve.** Riempie un'area con un **intreccio multicolore**: passaggi brevi che si intrecciano, rispettando le **aree vuote**.

**Come si usa.**
1. **Cartamodello** — la forma da riempire (DXF o SVG), oppure l'oggetto pieno dalle misure. Per **riaprire un lavoro** c'è "Carica parametri" in fondo al pannello, come negli altri tool.
2. **Colori e ruoli** — perimetro e aree vuote.
3. **Colori del filo** — la palette multicolore: i colori si alternano negli stop di cucitura (ogni stop = un cambio-ago). Ogni riga ha il **contagocce** (prende il colore dall'immagine di riferimento con la lente sul pixel, come in Bitmap → Stitch), la **cattura ±** e la **densità**. La *cattura* è il raggio entro cui l'immagine è ancora "sua": vuota (**∞**) vince il colore più vicino, com'è sempre stato. Serve con **due tinte simili per una sfumatura**: stringila su entrambe e il passaggio fra le due non è di nessuno — i due fili ci si mescolano invece di spartirselo con un confine netto.
4. **Riempimento** — densità, lunghezza dei passaggi (punto minimo/massimo), distacco dalle aree vuote. La **densità** è la distanza fra le file di filo, da 0,8 a 10 mm: numero piccolo = fitto, numero grande = rado. Fino a circa 8 mm il filo cala; oltre non si dirada più.
5. **Sfondo senza ricamo** (con gli agglomerati e un'immagine) — come l'esclusione dello sfondo nel tappeto: spunti *"Lascia lo sfondo senza ricamo"*, scegli il colore (anche col **contagocce**, dall'immagine) e la tolleranza, e i punti dell'immagine vicini a quel colore restano **tessuto a vista** — nessun filo ci cuce e nessuno ci passa sopra. Il bordo del disegno resta **netto**: lì il sormonto non si applica, perché il vuoto è voluto.
6. **Tetto ai punti (buchi d'ago per mm²)** — quanti punti al massimo può prendere lo stesso millimetro quadro, contando **tutti i colori insieme**: è lì che il filo si spezza, l'ago soffre e il tessuto si perfora. Taglia solo le punte — la disomogeneità che dà movimento resta, e il filo totale non cambia (meno dell'1%). **Vuoto = automatico** (3 × i punti che servono davvero a coprire, quindi si adatta da solo a densità, numero di colori e intensità degli agglomerati). **0** = nessun tetto. Se la macchina soffre, abbassalo: il numero è la stessa cosa che conti sul ricamo. **Occhio a non scendere troppo:** l'aiuto sotto al campo ti dice, per *queste* impostazioni, quanti punti servono come minimo perché la copertura esista e quanto vale l'automatico. Sotto il minimo le celle si saturano prima di essere coperte e **restano zone scoperte** — la barra in basso te lo dice.
7. **Sormonto ai bordi delle zone** — due colori che non si mescolano si fermano testa a testa e a ridosso del confine nessuno dei due riesce più a cucire: resta una fessura chiara. Qui ogni filo sconfina di tanto oltre il bordo vietato, posandoci una passata, e i due lati si accavallano. **Vuoto = automatico** (una fila di celle, cioè 0,6 × la densità): il difetto cresce con la densità, quindi un numero fisso non andrebbe bene a tutte. Metti **0** per il confine netto di prima.
8. **Dove passa ogni filo** (solo con gli **agglomerati**) — una tabella: righe = i fili, colonne = le zone. Spegni una casella perché quel filo **non entri** in quella zona: es. i colori scuri fuori dalle zone chiare dell'immagine. Lì il filo non cuce e non ci passa nemmeno di transito, quindi può servirgli qualche **stacco** in più — i tratti sono contati nella barra in basso. Spegnendo un'**intera colonna** quella zona resta **nuda**: tessuto a vista.
9. **Sfumatura dai toni** (con gli **agglomerati** e un'immagine) — spuntala se vuoi che i colori passino l'uno nell'altro seguendo l'immagine, invece di dividersi a zone nette: i fili si dividono il ricamo in proporzione al tono e il **filo totale resta pari ovunque**. La **morbidezza** è quanto si sfoca l'immagine prima di leggerla: poco = segue ogni variazione, tanto = passaggi larghi. L'**intensità** qui decide quanto filo in tutto. I divieti della tabella valgono ancora: il filo vietato sfuma avvicinandosi alla zona vietata. Il filo cala rispetto alle zone nette, perché non si spreca più: se vuoi la stessa fittezza abbassa la **densità**. Da 1 mm in giù il filo si chiude e i passaggi si leggono meno. Senza immagine la spunta non fa niente.
12. **La densità è di tutti i fili insieme** — spenta, ogni colore ha la sua densità e aggiungere un colore infittisce. Spuntala e la densità (anche quella scritta su un colore) vale per tutti i fili insieme: con 3 colori ognuno cuce a circa 1,9 volte la distanza, e il filo in tutto è quello di un filo solo. **Vortici del fondo** — quanto il filo gira in nuvole e vortici: 100 è come sempre, 0 è un fondo uniforme, senza agglomerati che nessuno ha chiesto.
10. **Più fitto intorno alle aree vuote** — spenta, la densità è uguale ovunque. Spuntala e il filo si addensa attorno a ogni **area vuota del cartamodello** (i buchi; il bordo esterno e lo sfondo senza ricamo no). Due campi: **quanto più fitto** vicino al vuoto, in volte la densità normale (2 = il doppio del filo, massimo 5), e **in quanti mm torna normale**: la sfumatura da molto fitto a normale. Vale con o senza agglomerati. Acceso, ogni colore **contorna ogni foro con un anello** di filo a ridosso del bordo, così il foro si legge netto. Ogni foro riceve **la stessa dose** di filo in più, qualunque sia la sua posizione. Nessun foro resta senza anello: i buchi d'ago degli anelli sono tenuti da parte prima di cucire (col tetto automatico in più del tetto, col tetto scritto a mano dentro). **Con i punti corti** (2-5 mm) il fitto resta stretto intorno al foro e gli anelli seguono bene il bordo; con i punti lunghi (6-15) l'agglomerato è più largo e gli anelli sono quadrati o triangoli. Con **Prima i fori, poi il resto** il filo entra dal bordo esterno, passa prima da tutti i fori, uno dopo l'altro, a fare anello e agglomerato, così il materiale è fermato lì, e solo dopo cuce il resto; senza salti in più.
11. **Venature sopra** — spuntala per cucire, sopra al ricamo e per ultime, venature come le pieghe chiare della pelle: **fasci di venature spesse** (andata e ritorno, sottili in punta e piene in mezzo) e **venature fini** (solo andata), tutte in **un giro solo, senza salti**. Dove il filo dovrebbe staccare ripassa un tratto, scelto sulle spesse, ma l'ago non torna mai nello stesso buco: i punti del ritorno e dei ripassi cadono sfasati, fra due buchi della passata di prima. Scegli il **colore**, quanti **fasci** e quante **venature fini** (per riquadro di 120×80 mm: un pezzo più grande si divide in riquadri, ognuno con la sua composizione girata un po', e le venature coprono tutta la superficie), la **direzione** (90 = scendono dritte) e la **variante**: stesso numero, stesso disegno. *Nuova* ne pesca un'altra.

**Esportazione.** SVG o DST (un ago per stop → cambi-colore in sequenza per la macchina).


**Riaprire un progetto.** Il campo di caricamento accetta anche un `.svg` o un `.dst` usciti da qui: i parametri stanno dopo il record di fine, dove la macchina non guarda. Ricaricandolo tornano **parametri, colori, la tavola generata (largo×alto) e l'immagine di riferimento**, e l'anteprima si ridisegna da sola — il messaggio sotto al bottone elenca cos'è tornato. Il **cartamodello importato** no: quello è un file suo e si ricarica a parte. *I file esportati prima del 24/09/2026 non hanno dentro la tavola e l'immagine: da quelli tornano i parametri, il resto lo rimetti una volta e poi riesporti.*
---

## Oblique Pattern — Broderie Anglaise (`oblique`)

**A cosa serve.** Genera **pattern obliqui a più livelli** con **fori** (per il laser), stile Broderie Anglaise.

**Come si usa.**
1. **Cartamodello** — il pezzo.
2. **Misure e rientri** — dimensioni del pattern e margini dal bordo.
3. **Punti** — parametri del punto (lunghezza, minimo…).
4. **Posizione pattern** — dove cade il disegno sul pezzo.
5. **Livelli visibili** — accendi/spegni i livelli (ricamo, fori, riferimenti laser) per vedere e esportare solo ciò che serve.

**Esportazione.** SVG (con i livelli/fori per il laser) o DST.

**Consiglio.** I **fori** sono validi solo se stanno *interamente* dentro il perimetro entro la tolleranza: se un foro tocca il bordo viene scartato (sicurezza per il taglio laser).

---

## Bitmap → Stitch (`bitmap`)

**A cosa serve.** Trasforma un'**immagine raster** (foto/bitmap) in un tracciato di ricamo: seleziona i pixel, riduce i colori e genera i punti ordinati. È l'unico tool che parte da un'immagine invece che da un contorno.

**Come si usa.**
1. **Immagine** — carica il file raster.
2. **Selezione dei pixel** — cosa entra nel ricamo (per colore/area).
3. **Colori** — quanti colori (quantizzazione) o palette manuale col **contagocce** (scegli tu i colori-livello).
4. **Riempimento** — densità dei punti (spaziatura in mm) e punto minimo.
5. **Stile e percorso** — come sono disposti/ordinati i punti (griglia, sfumatura…).
6. **Carica parametri** — riapre un `.svg`/`.dst` esportato per ripristinare le impostazioni.
7. **Esportazione** — SVG o DST; un gruppo per stop, in ordine di cucitura.

**Consiglio.** La fase di *analisi* gira in tempo reale mentre muovi i parametri (vedi i punti colorati per tinta); l'ordinamento pesante avviene solo all'esportazione.

---

## Punto Striato (`striatura`)

**A cosa serve.** Crea **striature verticali a spola** che formano **macchie maculate** su una base di riempimento parallelo — l'effetto "striato/maculato".

**Come si usa.**
1. **Sagoma** — la forma. *Carica DXF, SVG o DST*: un DST non cambia la sagoma, dà i valori. Se viene da qui rimette i suoi parametri; se è una striatura fatta altrove (o senza parametri) li ricava dai punti: grandezza e distanza delle macchie, distanza e lunghezza dei trattini, punto, minimo e collegamenti, un livello per ogni colore con della striatura. La variante, cioè la disposizione esatta, non si ricava. Carica prima la sagoma, poi il DST.
2. **Colori e ruoli** — all'apertura la forma più grande fa da perimetro e il resto è su «ignora»; da qui scegli perimetro, aree vuote e **Ricamo sopra**: le zone dove dopo verrà cucita un'altra grafica. Le striature sono disegnate come sempre, così non si nota dove andrà la grafica; cadono solo quelle del tutto nascoste, i trattini che aprono e chiudono un gruppo si allungano un po' fin sotto una zona vicina, e il filo passa da un gruppo al prossimo per la strada corta, sotto le zone quando sono di strada. Le zone si danno con un colore del disegno, anche con più colori: tutte insieme fanno un'area sola, e due zone sovrapposte contano come una macchia sola. Le macchie di striatura si mettono attorno alle zone, non sotto: al più per due terzi coperte. Da Stilista basta selezionare insieme il contorno e le forme: il contorno più grande fa la sagoma e le forme di un altro colore dentro di lui diventano Ricamo sopra (si corregge dal menu). Oppure prendi prima la sagoma, poi seleziona le grafiche e premi *Ricamo sopra dalla selezione di Stilista*.
3. **Macchie** — tutto quello che cambia la macchia. **Per averle più piccole abbassa *Grandezza delle macchie***: sotto i 22 mm si accorciano da soli anche i trattini, il frastaglio e i passaggi. *Differenza fra piccole e grandi* dice quanto variano; a 0 sono tutte uguali.
4. **Secondo livello** — *Due livelli, con due fili* aggiunge un'altra passata di striature, cucita dopo la prima con il suo filo, con variante, grandezza, distanze, lunghezza dei trattini e frastaglio suoi.
5. **Passaggi** — quanti e quanto alti. Con il Ricamo sopra le linee rade non ci sono e il filo va per la strada che costa meno, come nella Ricetta: sotto le zone e sotto le macchie che si cuciono dopo costa poco, nel vuoto molto, sopra il già cucito mai. È sempre cucito; sotto le zone va a linea spezzata, un punto un po' da una parte e uno dall'altra. Dove resta scoperto va di preferenza in verticale, come una striatura, e fra le striature che si cuciono dopo segue le colonne. Dentro una macchia il filo passa da un trattino al vicino con un punto corto, dentro la macchia e ogni volta a un'altezza diversa, non in punta: niente denti in cima alle striature. I passaggi non vanno mai sopra una striatura già cucita (lì lascerebbero il segno): passano sotto quelle che vengono dopo, sotto le zone o ci girano attorno. Si cuce a zone: *Dividi in zone* dice quante, *Le zone vanno* in che verso; una dopo l'altra, senza stop. *Uscite dalle punte* fa andare e tornare ogni gruppo di striature, così il filo entra ed esce dalla punta più vicina a un punto coperto. *Le striature entrano sotto il ricamo di* è la sicurezza per la ricentratura: fin lì dentro una zona i trattini restano interi. *Evidenzia i passaggi nell'anteprima* li mostra in arancione. La barra in basso dice quanti metri restano in vista e quanti finiscono sotto il ricamo.
6. **Punto** — lunghezza/minimo del punto.
7. **Filo** — il colore del filo.

**Da sapere.** Con le macchie piccole ci sono più macchie, quindi più passaggi fra l'una e l'altra. Più forme ci sono sul pezzo, più filo sta nascosto; lontano dalle forme qualche passaggio resta in vista. Se un passaggio lungo non ti piace, prova un'altra *Variante*. Un progetto salvato con grandezza sotto i 22 mm, riaperto, viene diverso.

**Esportazione.** SVG o DST.


**Riaprire un progetto.** Il campo di caricamento accetta anche un `.dst` uscito da qui: i parametri stanno dopo il record di fine, dove la macchina non guarda, e ricaricandolo tornano com'erano. Il cartamodello no — quello si ricarica a parte.
---

## Broccato (`broccato`)

**A cosa serve.** Da un'**immagine di tessuto** costruisce un ricamo a colori che simula il **broccato**: ogni tinta riempie le sue aree con un **raso molto rado orizzontale**, e fra una riga di filo e l’altra si intravede il fondo — è quello che dà l’effetto d’intreccio. Il raso può essere **a pettine** (va e torna sulla stessa linea, tratto più marcato) o **normale** (a serpentina, più leggero).

**Come si usa.**
1. **Immagine** — carica la foto del tessuto e di’ quanto deve venire largo il ricamo. La *larghezza reale* comanda su tutto: se la metti, la sagoma misura esattamente quella.
2. **Preparazione** — è il passaggio che fa somigliare fra loro le ripetizioni dello stesso motivo, anche dove la luce del tessuto cambia. Tre manopole: il **pareggio della luce** (toglie la variazione lenta di tono; tienilo grande almeno un terzo della macchia più grande che vuoi tenere intera, altrimenti la svuota al centro), l’**attenuazione della grana** (spiana il tratteggio fine senza sbavare i contorni) e la **macchia più piccola** (sotto quella misura la macchia sparisce e va al colore vicino — è lei a rendere il disegno ricamabile).
3. **Colori** — scegli quante tinte usare (da 4 a 8, la base compresa) e premi *Cattura colori*: il sistema le trova nell’immagine e ogni pixel va alla più vicina. L’interruttore **Automatiche / Manuali** dice da dove vengono: in *Automatiche* il sistema le ripesca ogni volta che tocchi la preparazione; in *Manuali* sono tue e non le tocca più nessuno. Ci passa da solo appena correggi una tinta. Poi, riga per riga:
   - il **contagocce** apre l’immagine vera con la lente d’ingrandimento sul pixel: clicchi e quel colore esatto diventa la tinta di quella riga (lo stesso gesto del *Bitmap → Stitch*). `Esc` annulla;
   - il **quadratino** apre il selettore se preferisci scegliere il colore a mano;
   - **cosa fa** quel colore: *Macchia* (riempie le sue aree), *Base* (riempie tutta la sagoma, sotto tutto il resto), *Escluso dall’immagine* (non si ricama — serve a togliere il colore di fondo della foto e lasciare che sia la base a coprire);
   - la **densità**, cioè quanto sono vicine le righe di filo: piccola = fitto, grande = rado. Il bottone *Applica a tutti* le mette uguali, poi ne ritocchi una o due;
   - le **frecce** cambiano l’ordine di cucitura. **L'ordine conta**: ogni colore nasconde i propri passaggi sotto i colori che vengono dopo, quindi l’ultimo della lista è quello che non ha più niente sopra.

**Cosa vedi nell’anteprima.** Quattro viste, con l’interruttore in alto: *Originale* (l’immagine com’è), *Preparata* (dopo il pareggio della luce e l’attenuazione della grana — serve a capire cosa stanno facendo quelle manopole) *Ridotta*, l’immagine portata alle tinte scelte, e **Ricamo**, il tracciato vero — un gruppo per ago nell’ordine di cucitura, col filo disegnato sottile. La barra in fondo dice quanti metri di filo, quanti punti, quanti salti e che percentuale di passaggi resta nascosta. Le zone dei colori *esclusi* restano vuote, così si vede subito cosa non si ricama. La percentuale accanto a ogni riga dice quanta parte dell’immagine ha preso quella tinta.

**Esportazione.** SVG o DST.

**4. Punto** — l’**orientamento** delle righe (uguale per tutti i colori; 0 = orizzontale), la **lunghezza del punto** e lo **sfalsamento del ritorno**, cioè di quanto il pettine sposta il viaggio di ritorno per non ricadere negli stessi buchi dell’andata.

**I passaggi.** Il filo che va da una macchia all’altra non taglia mai attraverso il ricamo: **costeggia il contorno** della macchia. Se tagliasse, in quel punto il filo sarebbe doppio e la densità non sarebbe più uniforme. Fra una macchia e l’altra costeggia il contorno di **quella che viene dopo** — è ancora vergine, e il nero che passerà sui contorni la coprirà. E **il filo non si stacca mai** dentro una macchia: il giro sul contorno si paga, il taglio no.

La barra in fondo dice quanti **salti** ci sono e che percentuale di passaggi resta nascosta.

**Il punto.** Nella sezione *Punto* regoli l’**orientamento** delle righe (uguale per tutti i colori; 0 = orizzontale), la **lunghezza del punto**, lo **sfalsamento del ritorno** — di quanto il pettine sposta il viaggio di ritorno per non ricadere negli stessi buchi dell’andata — il **punto minimo**, che viene imposto alla fine (dopo i passaggi, mai prima) e la **fermatura di uscita**: qualche punto cortissimo in fondo a ogni ago, prima del cambio-colore, perché il filo non si sfili quando la macchina taglia. `0` la toglie.

**Esportazione.** SVG per Illustrator/Stilista e DST per la macchina, dai bottoni sopra l’anteprima. L’SVG ha **un gruppo per ogni ago nell’ordine di cucitura**, e ogni gruppo esce con una tinta leggermente diversa: così, se due aghi hanno lo stesso colore, Stilista li tratta lo stesso come cambi-ago distinti. Entrambi i file sono **riapribili**: il bottone *Riapri un progetto* accetta un `.svg` o un `.dst` uscito da qui e rimette tutti i parametri. L’immagine no — quella si ricarica a parte.

---

## Cannage rafia (`cannage-rafia`)

**A cosa serve.** Costruisce il programma di una borsa in **cannage rafia** a partire da un **SVG a zone**. Il DST esce a **stop**, uno per ago, in quest'ordine:
1. **Contorno a impunture** — il contorno del pezzo a punti di 4 mm, dall'angolo in alto a sinistra in senso orario.
2. **Griglia che blocca i materiali** — di nuovo il contorno, poi tutti i **lati dei rombi** prolungati da bordo a bordo, a punti di 3,5 mm, fermati qualche millimetro prima del contorno; da una linea all'altra il filo cammina su quel bordo rientrato.
3. **Base del pattern 1** e 4. **base del pattern 2** — le zone di ogni tinta riempite col suo pattern, a righe da sinistra, coi passaggi sui bordi dei rombi: è lo stesso motore di *Pattern a zone*, con i rombi dritti.
5. **Linee orizzontali e verticali.**
6. **Cornice nei rombi.**
7–10. **Bordatura**, solo se scegli dei lati da bordare: 7 raso obliquo, 8 raso dritto, 9 cordoncino, 10 linee.

**Come sono fatte le linee** (decifrate dal DST M1404 e rifatte uguali). Tutto segue i **rombi del pattern 1**: lungo la diagonale orizzontale di ogni fila di rombi del pattern 1 corre un **gruppo di 4 linee**, due esterne e due interne. Ogni linea è un **cordoncino** — il filo ripassato più volte sullo stesso tratto — con una **finestra** di filo singolo dove attraversa il lato del rombo, per lasciare passare la cornice. All'andata si cuciono i cordoncini e, sulle linee esterne, le **scalette** verso fuori; al ritorno i **fermi** sui giunti, le **barre** sopra e sotto ogni vertice — che in testa arrivano pari ai fermi della linea esterna e verso il vertice si fermano poco prima della diagonale — e i **meandri** che legano le due linee interne. Da una linea all'altra il filo passa sul bordo sinistro, fuori dal pezzo.

**Come è fatta la cornice** (letta dal DST M1404 e rigenerata dai valori). Gira attorno a ogni **rombo del pattern 2**, righe dall'alto e rombi da sinistra, in senso orario dal vertice destro. Il pezzo che si ripete è l'**uncino**: un'**orizzontale** ripassata a cavallo del lato del rombo — **il suo centro sta sempre sul lato**, metà nel pattern 1 e metà nel pattern 2 — e una **verticale** ripassata dentro il pattern 2, che parte dalla riga dell'orizzontale. Gli uncini stanno a un passo di 1/15 del lato; verso i vertici alto e basso c'è posto solo per le orizzontali, verso quelli destro e sinistro le verticali dei due lati diventano una sola a cavallo della diagonale. Ai vertici ci sono orizzontali proprie, centrate sul vertice. Le righe vanno **a serpentina** (una da sinistra, la successiva da destra, cucita a specchio) e i **passaggi stanno sempre dentro il pezzo, sui lati dei rombi**: il filo sceglie la strada più corta preferendo lati non ancora cuciti, così resta sotto gli uncini; non cammina mai sul contorno. Un giro tagliato dal bordo si può cucire a metà, tornando al vertice, per ripartire senza passare sopra quello che ha appena fatto. Gli uncini **non passano sopra fermi e barre delle linee**: dove la linea attraversa il lato stanno dentro la finestra, fra i due fermi, e se non ci stanno si accorciano (l'orizzontale dalle due parti, così il centro resta sul lato; la verticale dal capo lontano). Le orizzontali centrate sul vertice incrociano la barra del vertice, come nel DST.

**Come è fatta la bordatura** (letta dal DST M1424 ORLATURA E MEDAGLIONE). È un orlo ricamato sui lati che scegli, in quattro stop: un **raso obliquo** a 45° a densità bassa (un punto ogni millimetro), poi un **raso dritto** fitto al ritorno che **sborda di mezzo millimetro** sopra l'obliquo verso fuori, poi un **cordoncino a liscio** sul bordo esterno, e alla fine le **linee** come le cannette: cordoncino a pezzi uguali all'andata, fermi a zig-zag sui giunti al ritorno. **Singola** = 2 mm e una linea; **doppia** = 4 mm e due linee a 2 mm, coi fermi della seconda **a metà passo** della prima, così si alternano. Singola o doppia si sceglie **linea per linea**: nello stesso programma puoi avere bordature doppie e singole, e stanno tutte negli stessi quattro stop. La linea che indichi è **sempre il lato esterno**: la bordatura esce di **0,5 mm** oltre la linea e cresce verso dentro il pezzo. Il dentro lo trova da solo, in qualunque verso sia disegnata la linea. Sui bordi curvi la bordatura segue la curva.

**Dove finisce il ricamo.** Il pezzo non è il rettangolo che contiene il disegno: è l'**unione delle zone**. Tutti gli stop lo seguono: il contorno a impunture ci gira attorno, la griglia si ferma dentro, e linee e cornice si fermano dove finisce il cannage — se un rombo è tagliato dal bordo, anche loro lo sono. Se una riga attraversa un incavo il filo **non si stacca e non passa nel vuoto**: cammina a impunture **sul bordo del pezzo** fino al tratto successivo. In nessuno stop ci sono salti: anche dal contorno alla griglia e dalle termogarze alle linee il filo resta attaccato. Scalette e meandri nascono da una linea: se il bordo taglia via quella linea ma il blocco ci starebbe, lo cuce un'altra linea della stessa riga, quella che passa più vicino.

**Le aree vuote.** Una tinta marcata **Area vuota (non ricamare)** è un buco: dentro non si cuce niente, in nessuno stop, e il filo che deve andare dall'altra parte **non la attraversa: cammina sul suo bordo**, dalla parte più corta. Può essere un contorno disegnato sopra i rombi, a cavallo di quanti vuoi, oppure dei rombi colorati con quella tinta; le aree che si toccano valgono come una sola. La **griglia** gira attorno al vuoto a ogni linea che lo incontra; le **basi** si tagliano sul bordo e il motivo resta in fase coi rombi vicini; le **linee** si fermano sul bordo e quello che sta oltre si cuce tutto insieme, così il filo fa due giri per ogni gruppo di quattro linee e non otto; la **cornice** taglia gli uncini sul bordo del vuoto e lo usa come un lato in più dove passare. Linee e cornice arrivano **fino al bordo** dell'area: il *rientro dal bordo* e il *margine* delle loro sezioni valgono solo per il bordo del pezzo, e quello che non ci sta si accorcia invece di sparire, da tutte e due le parti del vuoto. Il **contorno a impunture** non si cuce attorno al vuoto: segue solo il bordo del pezzo. Se l'area taglia il bordo del pezzo, contorno e bordatura si fermano lì e il filo ci gira attorno. Funziona anche sui cartamodelli curvi. I **fori** degli oggetti presi da Stilista diventano aree vuote da soli. Attenzione: un buco lasciato nel disegno **senza** una tinta marcata non basta: linee e cornice ci passano ancora sopra.

**Il cambio spolina.** Nella sezione *Programma* puoi accendere **Dividi gli stop per il cambio spolina**: ogni stop con più punti di una spolina diventa più stop (3.1, 3.2, 3.3…), tutti dello stesso colore. **Punti per spolina** (25.000) è un **massimo**: nessuno stop lo supera, scarichi compresi. La macchina si ferma **sempre a oggetto finito**: nelle **basi** fra un rombo e l'altro, nella **cornice** fra un giro e l'altro, nelle **linee** quando la linea è andata e tornata, quindi a sinistra, nella **bordatura** fra una linea e l'altra. Può quindi fermarsi anche in mezzo a una riga; quando non costa uno stop in più si ferma alla fine, sul lato del pannello. Contorno e griglia restano interi. Al posto delle fermature ci sono gli **scarichi**: 1 cm di impunture prima di fermarsi e 1 cm alla ripartenza. Nelle basi camminano sul bordo del rombo, nella cornice sui lati che si cuciono dopo, nelle linee sul bordo del pezzo. L'ultimo della cornice va sul bordo del pezzo, e ci arriva camminando sul lato del rombo; nella **bordatura** stanno dentro la fascia, dove passa lo stop dopo. Contorno e griglia non ne hanno. L'unica **fermatura** del programma è alla fine dello stop 10, dopo il quale non si ricama più niente. Il conto riparte a ogni stop. Se **un oggetto da solo** ha più punti di una spolina resta intero, e la riga di stato in basso te lo dice. La lista degli stop mostra punti e metri di ogni pezzo, e in anteprima un **cerchietto** segna dove la macchina si ferma. Nel DST ogni pezzo è un cambio ago: in macchina dai lo stesso ago ai pezzi dello stesso stop. Sui cartamodelli curvi, se una base va divisa, i rombi si cuciono fila per fila e il loro ordine può cambiare un po'.

**Come si usa.**
1. **Disegno** — carichi l'SVG (o il DXF) a zone. Se viene da Illustrator lascia *Illustrator 72 dpi*. La riga sotto dice quante zone e tinte ha trovato e quanto misura il pezzo.
2. **Colori e ruoli** — una riga per tinta, col numero di zone e di **rombi interi**. Scegli quale tinta è il **pattern 1** (griglia e linee seguono i suoi rombi, ed è la base dello stop 3) e quale il **pattern 2** (lo stop 4). Una tinta marcata **Area di scarico** — di solito un contorno senza riempimento che passa sopra le zone — non si ricama: dentro i suoi contorni escono con meno passate le **basi** (come in *Pattern a zone*), e anche **linee** e **cornice**, con le passate che scegli nelle loro sezioni. Le aree possono essere più tinte. Una tinta marcata **Area vuota** non si ricama affatto (vedi sopra); anche queste possono essere più d'una. Una tinta marcata **Contorno del pezzo** è la **linea che disegni tu**: la seguono il contorno a impunture, la griglia e il contorno per le termogarze. Se non la metti, quei tre seguono il bordo del cannage. Le tinte marcate **Bordatura doppia** e **Bordatura singola** dicono **dove bordare** e come: disegnale sul lato esterno, con una tinta per ciascun passaggio (anche una linea aperta, anche una retta sola); una tinta di sole linee aperte compare qui come *linee aperte*. Al caricamento il tool li propone da solo: le prime due tinte con rombi interi. Sotto trovi la misura del rombo letta dal disegno; se qualche rombo non sta sul reticolo te lo dice.
3. **Programma** — in cima il **Punto minimo** (0,5 mm): vale per **tutti gli stop**, basi comprese, fino all'ultimo punto di ogni tratto, e toglie i punti più corti (`0` = niente). **Distanza dalle aree vuote** dice quanto il ricamo e i passaggi stanno staccati dal bordo delle aree vuote; `0` (si parte da qui) = fino al bordo. **Dividi gli stop per il cambio spolina** è spiegato qui sopra. Sotto, gli stop, ognuno col suo colore e i suoi punti (dal 7 al 10 la bordatura, se c'è). Le caselle servono a guardarli uno per volta in anteprima: nel DST escono comunque tutti, in ordine.
4. **Stop 1 e 2** — il punto del contorno, il punto della griglia, di quanto la griglia si ferma prima del bordo (*rientro*) e la **linea di griglia più corta**: negli angoli il reticolo taglia delle schegge, e quelle più corte di così non si cuciono. Si parte da 45 mm, come nel davanti M1404, dove le schegge in alto (46 mm) ci sono e quelle in basso (40 mm) no.
5. **Stop 3 e 4** — il pattern di ogni base, dal *Generatore pattern*. Nei due menu trovi i **condivisi** e quelli **salvati nel Generatore pattern** su questo browser: salvi un preset lì e qui c'è già, e se lo cambi in un'altra scheda la base si aggiorna da sola. Un preset fatto su un altro computer lo porti col file: *Esporta file* nel Generatore, **Carica preset da file** qui. Il pattern scelto viaggia nel DST e nell'SVG, quindi il progetto si riapre uguale anche dove quel preset non c'è. **Ingrandisci il pattern della base 1** e **della base 2** crescono o riducono tutte le misure del pattern in proporzione, come *Ingrandisci tutti i parametri* del Generatore (da 50% in su, `100` = com'è): la distanza fra i fili non cambia, quindi ingrandendo i punti calano. Si parte da *CANNAGE BASE — LEGGERO* per il pattern 1 e *PIENA* per il pattern 2, che sono le basi del DST di riferimento. **Scarico nelle aree** dice quanto alleggerire dentro le aree di scarico: `50%` = metà delle passate, `0` = niente. Le basi sono lo stop più lento (qualche decimo di secondo): si rifanno solo quando cambi disegno, tinta o pattern.
6. **Stop 5 — linee** — in cima scegli il **modo di cucire**: *Davanti* è il riferimento reale, *Lato* l'alternativa a punto corto usata in alcuni modelli. Se tocchi un valore diventa *Personalizzato*. Le misure del modulo **seguono il rombo**: se il rombo cresce, tutto cresce in proporzione; ma quando un pezzo di cordoncino o un mattoncino di scaletta supera la sua **lunghezza** più la **soglia**, diventa due, con un fermo in più. Le linee vanno **da un bordo all'altro**: le due *sporgenze* dicono di quanto escono dal pezzo a sinistra e a destra (l'ultimo pezzo di cordoncino si taglia lì), il *margine* dove scalette, meandri e barre si fermano in alto e in basso. **Passate nelle aree di scarico**: dentro le tinte marcate *Area di scarico*, cordoncini, scalette, meandri e zig-zag (fermi e barre) si cuciono con queste passate invece di quelle sopra (`0` = come sopra). *Contorno per le termogarze* aggiunge il contorno ripassato a inizio fase: segue la linea marcata *Contorno del pezzo*, se c'è. **Allargamento delle finestre** (1 mm): dove la linea attraversa il lato del rombo lascia una finestra per la cornice; allargandola i due fermi si allontanano e gli uncini ci stanno in mezzo invece di passarci sopra. `0` = le finestre del DST M1404. Su un rombo più piccolo di quello di riferimento (63 × 61 mm) anche i fermi rimpiccioliscono, così ci stanno sempre gli uncini.
7. **Stop 6 — cornice** — le **passate** dell'orizzontale e della verticale e le loro **lunghezze** sul rombo di riferimento (seguono il rombo come le linee: quando il passo fra gli uncini supera la **soglia**, gli uncini aumentano invece di allungarsi). **Irregolarità** dice di quanto al massimo un uncino è più lungo o più corto degli altri: poco, per l'aria fatta a mano, e il centro dell'orizzontale resta comunque sul lato; `0` = tutti uguali. **Passate nelle aree di scarico**: dentro le tinte marcate *Area di scarico* gli uncini si cuciono con queste passate invece di quelle sopra (`0` = come sopra). **Rientro dal bordo** (1 mm): sul bordo si guarda pezzo per pezzo — un'orizzontale che ci arriva più vicino non si cuce, una verticale invece si accorcia fino a lì. Tutto quello che ci sta arriva fino in fondo.
8. **Stop 7-10 — bordatura** — due modi di dire dove, che valgono insieme: le tinte **Bordatura doppia** e **singola** nel disegno (vedi sopra) oppure **Scegli i lati in anteprima**: il contorno si divide in lati agli spigoli (una curva resta un lato solo, gli scalini fra i rombi non contano) e il clic su un lato fa il giro **doppia** (rosso) → **singola** (arancio) → tolto. I lati vicini con lo stesso passaggio diventano una bordatura sola. *Togli i lati scelti* li toglie tutti; i lati scelti viaggiano nel progetto. Sotto i valori, uguali per tutte: **uscita oltre la linea** (0,5 mm), **sporgenza ai capi** di una linea aperta, **passo** e **inclinazione** del raso obliquo, **sbordo** e **passo** del raso dritto, **altezza** e **passo** del cordoncino, dove stanno le **linee**, le loro **passate** e l'**altezza dei fermi**. **Passo dei fermi**: `0` = il pezzo più lungo delle linee orizzontali dello stop 5; alzalo per allargarli.
9. L'anteprima si aggiorna da sola a ogni modifica: linee e cornice si rifanno in pochi millesimi di secondo, le basi solo quando serve.

**Simula.** Il bottone *Simula* sopra l'anteprima mette al suo posto il **simulatore del ricamo**, lo stesso del *Pettine*: il DST che esporteresti adesso si cuce sullo schermo, punto per punto, nell'ordine della macchina. Il filo è grigio finché l'ago non ci passa, poi prende il colore del suo stop; i salti restano tratteggiati in rosso. Sotto la tela: avanti e indietro di un punto o di un blocco, la barra per andare a un punto qualsiasi e la velocità (da 10 a 20.000 punti al secondo). Se tocchi un parametro mentre simuli, il programma si rifà e la cucitura riparte dall'inizio. Premi di nuovo *Simula* per tornare all'anteprima.

**Esportazione.** *Esporta DST* (gli stop in ordine, uno per ago) e *Scarica SVG*. Tutti e due si **riaprono**: *Riapri un progetto* rimette parametri, ruoli e disegno.

**Cosa manca ancora.**
- **Le parti da togliere per il montaggio.** Il tool fa **tutto il reticolo**, anche i gruppi tagliati in alto e in basso; quelle eliminazioni si sceglieranno a mano nel prossimo passo.

## Pattern a zone (`zone-pattern`)

**A cosa serve.** Riempie di pattern le **zone colorate di un disegno**, una per una. Ogni tinta del file dice due cose: *quale* pattern va in quelle zone e *a che angolo*. I pattern sono **quanti ne servono** — A, B, C… — e ognuno è un ago. È il caso del **cannage**, dove lo stesso pattern va posato su rombi regolari, su una striscia inclinata e su una banda di celle allungate.

**L'angolo si decide a mano.** Ogni tinta parte **da 0°**: il pattern esce diritto, com'è nel *Generatore pattern*, finché non scrivi un angolo nella sua riga. Il tool continua a misurare l'inclinazione delle zone, ma solo per **suggerirti** il numero: accanto a ogni tinta trovi *suggerito …°*. La misura legge il reticolo dai lati e lo porta sulla diagonale (dentro un rombo le linee corrono **da vertice a vertice**), tranne sulle **strisce** lunghe e sottili, dove il pattern corre per il lungo. È un suggerimento, non una regola: il ricamo usa solo l'angolo che scrivi tu.

**L'idea.** Non si ruota il modulo: si ruota il **piano**. Per una zona inclinata, il tool gira il poligono fino a raddrizzarlo, genera il pattern come lo genererebbe su un rombo dritto, e rimette tutto al suo posto ruotando indietro. Il pattern è quello del *Generatore pattern*, identico: cambia solo da che parte lo guardi.

**Come si usa.**
1. **Disegno** — carichi il DXF o l'SVG a zone piene. **Appena caricato lo vedi**, ancora prima di generare: ogni zona col suo colore, inquadrata da sola. È il controllo che il file è entrato giusto — scala, forme, tinte — invece di scoprirlo dopo il calcolo. Se qualcosa non torna (mancano zone, le tinte si sono fuse in una) si vede lì. Se viene da Illustrator lascia *Illustrator 72 dpi*: la misura reale la legge dal file, non c'è da dichiararla. *La zona è definita da*: **riempimento** per un disegno a zone piene (il caso normale), **tratto** per un file di soli contorni. La riga sotto dice quante zone e quante tinte ha trovato, e quanto misura il pezzo.
2. **Colori e ruoli** — una riga per tinta, col numero di zone e l'angolo suggerito. Scegli il pattern e scrivi l'**angolo** in gradi (vuoto o `0` = diritto). Il menu offre sempre i pattern già in uso **più uno nuovo**: la prima tinta vede *Pattern A (nuovo)*; la seconda vede *Pattern A* e *Pattern B (nuovo)*; la terza anche *Pattern C (nuovo)*, e così via. Non si creano pattern vuoti in anticipo, e se lasci libera una lettera (togli la B mentre A e C restano) è quella a tornare nuova.
   In fondo al menu c'è anche **Area di scarico (meno passate)**: è per le tinte che nel disegno segnano dove **scaricare i punti**, di solito per il montaggio — un contorno senza riempimento che passa sopra le zone. Quella tinta non si ricama e non è un ago: dentro i suoi contorni i pattern delle zone sotto escono con **meno passate**, sia nei zig-zag verticali che negli orizzontali. Il reticolo non si sposta di un millimetro — cambia solo quanto filo c'è in ogni zig-zag — e il cambio cade **netto sulla linea** del contorno. Quanto scaricare lo dici in ogni pattern con **Scarico nelle aree**: `50%` = metà delle passate, `0` = niente. Al 100% resta comunque una passata: un zig-zag senza passate sarebbe un buco. Nell'anteprima le aree si vedono tratteggiate sopra il disegno, e dopo *Genera* la barra di stato dice su quante zone lo scarico è arrivato.
3. **Pattern A, B, C…** — un gruppo per ogni pattern **scelto da almeno una tinta**, uno per ago, nell'ordine delle lettere: compare quando lo assegni, sparisce quando nessuna tinta lo usa più. I valori non si perdono: se riassegni la stessa lettera ritrovi il pattern com'era. Dentro ci sono i controlli del *Generatore pattern* meno il formato e la sagoma, che qui li dà la zona. Ogni pattern nasce coi valori di partenza del pannello, oppure lo fai partire da uno già fatto — in cima a ogni gruppo ci sono due scorciatoie:
   - **Parti da un pattern esistente**: scegli uno dei preset condivisi (gli stessi del *Generatore pattern*) e i suoi valori entrano nei campi.
   - **…oppure leggi i valori da un SVG**: gli dai un SVG e lui ne ricava **i valori di costruzione**, che finiscono nei campi. Non ricalca il disegno: lo **rimisura e lo rigenera**, così il ricamo esce con filo continuo, punto minimo e bordi puliti invece che a pezzi staccati. Se l'SVG è uscito da questa suite i valori sono **esatti** (li porta scritti dentro), anche se è un file vecchio coi nomi di prima; se viene da fuori vengono **misurati** e la riga sotto dice cosa ha capito — passo delle colonne, passo delle file, larghezza dello zig-zag, distanza fra i fili — e cosa non è riuscito a misurare. Quello che non misura non se lo inventa: quel campo resta come l'hai lasciato.
   In fondo a ogni gruppo c'è la **pulizia del bordo** di quella zona, con le stesse due voci del *Generatore pattern*: *Avvicina al bordo, poi elimina* prova prima a tirare il punto sul contorno (fin dove glielo concede lo *spostamento massimo*) e lo toglie solo se non ci riesce; *Elimina* lo toglie e basta. Attenzione a una cosa: **il motore ci lavora solo sui punti più vicini fra loro del punto minimo**, quindi con un punto minimo piccolo la scelta cambia poco, e più lo alzi più pesa (sul cannage: 44 punti di differenza con 0,4 mm, **225** con 2 mm). E nessuna delle due *garantisce* il punto minimo — quella è la **pulizia punti** in *Zone e sequenza*.

   Due pattern sono già **dentro il programma**: *CANNAGE BASE — LEGGERO* e *CANNAGE BASE — PIENA*, presi dagli originali di riferimento. Stanno nella libreria condivisa, quindi li trovi anche nei preset del *Generatore pattern*. Tutti i preset condivisi partono con **punto minimo 1 mm**. In tutti i casi i valori restano **visibili e modificabili**: la scorciatoia riempie i campi, non li sostituisce. Sotto ogni gruppo c'è l'**anteprima del pattern**: un quadretto di 26 × 26 mm generato con quei valori, col numero di punti — serve a vedere che punto è, che i numeri da soli non lo dicono. La riga sotto dice **quanti** valori sono entrati e, se il file ne portava di non pertinenti qui (il formato, la sagoma), lo dice invece di ingoiarli in silenzio.
4. **Zone e sequenza** — l'**altezza della riga** è la fascia entro cui due zone contano come stessa riga; a `0` la ricava dal disegno. Qui stanno anche le tre cose che decidono come si comporta il filo fra una zona e l'altra:
   - i **passaggi**: *impunture sui bordi dei rombi* fa camminare il filo lungo le giunzioni invece di tagliare in mezzo al ricamo — il **punto dei passaggi** dice quanto sono lunghe quelle impunture; *nessuno* torna al salto a filo alzato;
   - il **margine sul bordo esterno**: il ricamo deborda di tanto oltre il perimetro del disegno, come l'*overflow* dell'Oblique Pattern. Vale **solo** sul perimetro: i bordi fra un rombo e l'altro non si muovono di un millimetro, altrimenti due zone vicine si ricamerebbero addosso;
   - la **pulizia punti**: toglie i punti più vicini della misura data, **alla fine di tutto** (passaggi compresi). A `0` non tocca niente e il disegno resta esattamente com'è. È la manopola che decide chi vince fra la macchina e il disegno: alzandola spariscono i punti nello stesso buco, che sono quelli che spezzano il filo.
5. **Genera** — il calcolo non parte a ogni tasto: si preme il bottone.

**L'ordine di cucitura.** Dentro un pattern si va **a righe: da sinistra a destra, poi si riparte da sinistra**. Ogni zona è un blocco a sé che **attacca dal suo lato sinistro**. Le zone dello stesso pattern si cuciono in sequenza continua su **un solo ago**: si cambia ago solo quando si cambia pattern.

**Esportazione.** SVG e DST, entrambi coi parametri dentro: l'SVG si riapre e rimette pannello e ruoli.

**Riapri un progetto.** Il bottone in *01 Disegno* accetta un `.svg` o un `.dst` usciti da qui e **rimette tutto com'era: parametri, ruoli dei colori e il disegno**. Non serve ricaricare il cartamodello — a differenza degli altri tool, dove l'ingresso è un'immagine e non ci sta dentro, qui l'ingresso sono poligoni e viaggiano nel file (il cannage intero costa ~11 kB). I parametri stanno **dopo il record di fine**: la macchina legge fino a lì e li ignora, quindi il file resta un DST normale da cucire. Del disegno si salva la sola geometria: centro, area e angoli si rimisurano all'apertura, così un progetto vecchio gode delle regole di oggi invece di riaprire i difetti di ieri. Se il cartamodello fosse troppo pesante (un contorno tracciato male, con decine di migliaia di punti) il file esce **coi soli parametri** e la barra di stato te lo dice: non gonfia il DST alle tue spalle.

L'**SVG** esce con **un gruppo per ogni pezzo**, numerato nell'ordine di cucitura: `0000-agoA-zona-…`, `0001-agoA-passaggio`, `0002-agoA-zona-…` e così via. Blocchi e passaggi restano quindi oggetti separati e riconoscibili — se a valle ti serve spostare un rombo o togliere un passaggio, lo trovi per nome invece di cercarlo fra tracciati anonimi. I passaggi tengono il **colore del loro ago**: sono lo stesso filo, e dargli una tinta diversa direbbe al software che è un altro ago. I colori degli aghi sono quelli della palette del design system (nero, blu, rosso, ocra, verde, sabbia, salvia); dall'ottavo pattern in poi ricominciano, e a distinguerli resta la lettera nel nome del gruppo. Il filo vero lo sceglie comunque l'operatore in macchina.

Il **DST** invece ha **un layer per ago**, cioè uno per pattern in uso: lì un gruppo per pezzo diventerebbe un cambio-colore per pezzo, cioè la macchina si fermerebbe a ogni rombo.

---

## Punto Pittorico (`pittorico`)

**A cosa serve.** Da un'immagine — una stampa, una foto, una grafica di cui il vettore non c'è più —
si ricavano i blocchi di colore e ogni blocco si riempie di ricamo **pieno che segue le curve del
disegno**. Il punto **attraversa** il passaggio di colore, come i denti di un pettine, e sono i capi
dei punti a fare il degradé: dove il colore sfuma le frange dei due colori si intrecciano, dove
stacca netto il colore si ferma preciso.

Non serve nessun file vettoriale: il cerchio, l'arco, il segmento vengono riconosciuti dai pixel.

**Come si usa.**

1. **Immagine.** Carichi il file. Poi — ed è la cosa che conta più di tutte — metti la **larghezza
   reale del ricamo in mm**. Senza quella il programma non sa quanto è grande un pixel, e ogni altra
   misura del pannello perde significato.
2. **Colori.** Quanti fili vuoi: ogni tinta è **un ago**. Il pareggio della luce e l'attenuazione
   della grana servono a leggere la forma invece della stampa — su una cianotipia, senza, una
   campitura uniforme risulta piena di centinaia di buchi che sono solo puntini d'inchiostro. Sotto
   compare l'elenco dei fili trovati, **nell'ordine in cui vanno infilati**, dal più scuro al più
   chiaro.
3. **Punto.** La distanza fra le file (quanto è fitto il pieno) e la lunghezza massima del punto.
4. **Bordi e sfumature.** La **lunghezza della frangia**; la soglia oltre la quale un passaggio è
   considerato una sfumatura invece di un taglio; e le due sovrapposizioni — quanto il colore sotto
   entra sotto quello sopra **dove sfuma** (serve alle frange per intrecciarsi) e **dove stacca**
   (basta poco: serve solo a non far vedere la tela alla giunta).
5. **Genera**, e poi **Esporta SVG** o **DST**. Tutt'e due si riaprono da *Riapri un progetto* e
   rimettono i parametri.

**Le cose da sapere.**

- **La frangia non va più lunga della sovrapposizione.** Se la superi, il taglio la appiattisce:
  tutte le punte finiscono sul bordo e la frangia sparisce, cioè ottieni l'opposto.
- **Il verso del punto è automatico.** Si posa perpendicolare dove il colore cambia e resta libero
  dove la forma semplicemente finisce — è la differenza fra un *bordo* e una *testata*, e forzare la
  perpendicolare anche sulle testate lascia scoperti gli angoli.
- **I punti partono da una rotaia**, il lato che guarda il colore già cucito, e la attraversano
  paralleli; dove la fascia si allarga si infila un **cuneo**. Sulle forme che non hanno due fianchi
  contrapposti — una macchia tonda, un'isola — l'ordine non è definibile e si riempie a distanza
  costante.
- **Quello che ancora non fa:** il **punto minimo** e i **passaggi** fra una macchia e l'altra. Le
  corse escono staccate, quindi il DST di oggi è buono per guardare e misurare, non per mandarlo in
  macchina così com'è.

---

## Sfrangiatura (`sfrangiatura`)

**A cosa serve.** A prendere un ricamo **già fatto** e aggiungerci le frange dove due macchie si
affacciano: i capi delle file di raso escono dal bordo, si incrociano a X con quelli vicini, e la
giunta fra una macchia e l'altra smette di essere una linea netta. È l'unico strumento della suite
che non genera ricamo — ne rilavora uno.

**La promessa, prima di tutto il resto: il ricamo di partenza non si tocca.** Ogni punto che c'era
resta dov'era, nello stesso ordine. Le frange si *aggiungono*: dal capo il filo esce fino alla punta
e rientra nello stesso buco. Se non marchi niente, il file che esce è identico a quello che è
entrato, byte per byte.

**Come si lavora.**
1. **Carica un DST.** Compaiono ingombro, aghi, blocchi e punti letti dal file.
2. **Aghi** — spegni quelli su cui non vuoi intervenire. Il colore del campione è quello
   dell'anteprima: un DST non porta i colori del filato, li sceglie l'operatore in macchina.
3. **Zone da sfrangiare** — scegli *Marca* e passa il pennello sull'anteprima dove vuoi le frange.
   Con *Sposta* il trascinamento torna a muovere la vista; con *Cancella* togli le zone già fatte.
   La larghezza del pennello è il raggio d'azione: si sfrangia **solo** dove passi.
4. **Frangia** — lunghezza minima e massima in mm: ogni frangia pesca a caso lì dentro, ed è la
   varietà che fa l'effetto. Il **sormonto** alza il pavimento: con 3 mm nessuna frangia si ferma
   prima di 3 mm oltre il capo, cioè entrano tutte nel territorio della macchia vicina.
5. **Incrocio** — l'apertura è di quanto la frangia si scosta dalla sua fila. Il verso **alterna** fra
   una frangia e la vicina: è questo che le fa tagliare a X invece di lasciarle parallele. Ad
   apertura 0 non si incrocia niente. La **variante** è il seme del caso: la stessa variante rifà lo
   stesso identico ricamo, cambiarla dà un'altra estrazione.
6. **Esporta DST** (o SVG per guardarlo). Il DST esce coi parametri e le zone dentro: riaprendolo
   qui, riprendi da dove avevi lasciato.

**Cosa leggere nella barra di stato.** Quante frange sono state fatte, quanti **incroci** si formano
davvero (non è un'impressione: si contano), la lunghezza media e il filo aggiunto in metri.

**Due cose che il tool non fa, apposta.**
- Non tocca l'**attacco e lo stacco** del filo di ogni blocco: lì il filo entra ed esce, e spostarli
  vorrebbe dire spostare un salto e la sua fermatura.
- Non fa mai un punto più lungo di quello che la macchina cuce (12 mm): se la frangia lo sforerebbe,
  si accorcia — e nella barra di stato lo trovi scritto invece che nascosto.

---

## Punto pettine sfrangiato (`pettine`)

**A cosa serve.** A ricamare un'immagine intera a **punto pettine**: linee di base curve, tutte alla
stessa distanza, con sopra un pettine di denti che puntano verso la zona più chiara. È lo strumento
per i pannelli grandi a sfumatura, dove il disegno è già diviso in gruppi di colore in Illustrator.

**Cosa gli serve.** Due file. Il primo è un **SVG a gruppi**: un `<g id="...">` per ogni blocco che
deve avere una direzione sola. Il secondo è la **fotografia** del soggetto, che serve a una cosa
sola: decidere dove il bordo fra due blocchi **stacca** (e allora il dente si ferma) e dove
**sfuma** (e allora lo attraversa). Senza fotografia i denti attraversano sempre.

**Come si lavora.**
1. **Blocchi e fotografia** — carica i due file e scrivi la **larghezza reale del pannello**: da
   quella viene la scala di tutto, quindi va messa prima di guardare qualunque millimetro.
   *Riapri un progetto* rimette tutto com'era partendo da un DST o da un SVG usciti da qui: dentro
   ci sono i blocchi, il ritaglio e ogni parametro. La fotografia no — pesa troppo per stare dentro
   ogni swatch — e va ricaricata; il pannello ti dice quale era.
2. **Ritaglio** — il rettangolo da generare, per provare uno **swatch** invece del pannello intero.
   Si scrive nei quattro campi (gli stessi X e Y che leggi in Illustrator) oppure si sceglie
   *Ritaglia* e lo si tira col mouse sull'anteprima. *Tutto il pannello* lo spegne. Il DST che esce
   ha l'origine **nell'angolo del ritaglio**: lo swatch parte da (0,0) e si monta senza spostare
   niente.
3. **Linee** — la distanza fra una linea di base e la successiva, misurata di traverso. Le linee si
   devono sovrastare: a 2 mm i denti di una coprono la vicina.
4. **Pettine** — la **densità** è la distanza fra un dente e il successivo lungo la linea (mai sotto
   1 mm: la macchina non ce la fa). La **lunghezza minima e massima** sono la misura del dente, che
   si estrae a caso fra le due: è la varietà a fare l'effetto sfrangiato. L'**apertura** è di quanto
   ogni dente si scosta dal verso del chiaro. Togliendo i denti restano le sole linee di base: si
   guarda la struttura in un attimo, e non si costruisce il DST.
   - **Densità per filo**: caricati i blocchi compare un campo per ogni filo, nell'ordine di cucitura.
     Vuoto vuol dire «la densità comune»; un numero vale solo per quel filo (più basso = più fitto).
   - **Dente all'indietro**: dove un colore finisce e nessun'altra riga gli copre il dietro, l'ultima
     linea resta a vista, dritta. Con un numero qui (per cominciare 2 mm) la linea si sposta di 1 mm
     verso il chiaro e cuce denti corti anche all'indietro. Le righe coperte non cambiano. 0 = spento.
   - **Chiudi i vuoti da solo**: dove resta tessuto a vista, un dente vicino si gira verso il buco; e sul
     confine fra due blocchi quello che si cuce prima si allunga sotto l'altro, solo in quei punti. Il
     blocco sopra non si muove, quindi il suo bordo resta netto. Il filo in più è pochissimo: prima di
     infittire tutto, conviene provare questo. Nell'esito, «Vuoti» dice quanti mm² restano.
5. **Sovrapposizione** — il sormonto: se entro tanto, verso il chiaro, c'è una tinta più chiara, il
   dente si cuce **anche** con quella, prima e sotto. È così che alla giunta non si vede la tela.
6. **Curve** — i gruppi più piccoli della soglia di *traslazione* si costruiscono spostando il muro
   chiaro senza deformarlo, gli altri facendo crescere la macchia di un passo per volta.
   *Spianatura* e *chiusura* smussano gli spigoli, l'*addolcimento* cresce con la distanza dal muro.
7. **Genera**, poi **Salva SVG** o **Salva DST** dalla barra dell'anteprima. *Verifica* mostra le
   sole linee di base coi muri e le frecce del verso: è la vista in cui si capisce cosa ha deciso il
   tool.

**Cosa leggere nell'esito.** «Scoperto» è la misura che conta: la percentuale di pannello a più di
0,75 mm da qualunque filo, cioè dove si vedrebbe la tela. Sotto lo 0,5 % è un pannello pieno. Poi i
numeri della cucitura: punti, filo, aghi, blocchi e salti. Col ritaglio acceso valgono per lo
swatch, non per il pannello.

**Il file si riapre** (R9/R27). Sia il DST sia l'SVG portano dentro il progetto: nel DST sta dopo il
comando di fine, dove la macchina non lo legge; nell'SVG in un `<metadata>`, che non si disegna.
Quindi da uno swatch di due settimane fa si torna ai suoi numeri senza doverli ricordare — e se un
file è uscito prima che esistesse questa cosa, i parametri si possono comunque **misurare dal filo**
con `apps/pettine/scripts/misura-dst.ts`.

**Come cuce, e perché in quest'ordine.** Ogni linea di base coi suoi denti è un filo continuo:
radice, punta, di nuovo la stessa radice, poi la radice dopo. Dentro un blocco le linee si cuciono
**allontanandosi dal muro**, una all'andata e una al ritorno: i denti puntano verso il chiaro, cioè
all'indietro, e così ogni riga copre il dietro della precedente. **Non deve mai succedere il
contrario**, o il ricamo si rovina — per questo l'ordine non si ottimizza mai a scapito della
copertura. Due righe lontane fra loro non si coprono, e solo lì l'ordine è libero: è quello che
tiene bassi i salti. I colori vanno dal chiaro allo scuro: il chiaro sta sotto.

**I passaggi.** Fra una riga e l'altra il filo, invece di essere tagliato, passa cucendo quando può
farlo **dove qualcosa lo coprirà**: dentro la propria tinta lo nascondono i denti della riga
successiva, e più in là lo nascondono i colori più scuri, che si cuciono dopo. Il tool cerca la
strada più economica in questo senso — di solito lungo il bordo delle figure — e se non ne trova
una decente taglia e salta. Nell'esito, «Passaggi a vista» sono i metri di filo di passaggio che
nessuno coprirà: è la voce da tenere vicino a zero. «Righe fuori ordine» deve essere zero sempre, ed
è verificata **dente per dente sulla cucitura vera**, innesti compresi, non solo sulla sequenza
decisa. «Scuro vicino al muro» conta le coppie di righe di colori diversi che si toccano dove lo
scuro sta più vicino al muro del chiaro: lì il chiaro, cucito prima, copre il dietro dello scuro,
e la base scura gli passa sopra. Non dipende dalla sequenza ma dal gradiente della foto e dalla
scelta del muro: è il punto in cui il ricamo fa la «linea diretta» vista al primo provino.

**Il simulatore.** Il bottone «Simula» sopra l'anteprima cuce sullo schermo il DST appena generato,
punto per punto, nell'ordine in cui lo farà la macchina. Tutto il filo parte grigio e prende il colore
del suo ago man mano che l'ago ci passa; i rasafili restano tratteggiati in rosso. Sotto la tela ci
sono i comandi: cuci e ferma, un punto avanti o indietro, un blocco avanti o indietro, all'inizio e
alla fine, il cursore della posizione e quello della velocità (da 10 a 20.000 punti al secondo). La
riga in fondo dice a che punto sei, con quale ago, in quale blocco, quanto filo è cucito e quanti
rasafili sono passati. Zoom e trascinamento sono quelli dell'anteprima. «Usa il pannello di esempio»,
nella sezione dei blocchi, carica il pannello a sei tinte senza fotografia: serve per provare il tool
e il simulatore senza cercare i file.

**Prima la sequenza, poi il verso.** L'ordine delle righe si fissa per primo, con la copertura come
vincolo; solo dopo si sceglie da che capo entrare in ognuna, e si scelgono tutti i versi insieme
guardando l'intera catena invece di una riga alla volta. Una riga corta può anche farsi in due
tempi: si va fino in fondo in **impuntura** sulla linea stessa, poi si torna indietro cucendo il
pettine, che la copre. Così il filo **esce da dove è entrato**, e non c'è bisogno di tagliare.

**Le macchie si incastrano nelle righe grandi.** Prima si decide cosa va con cosa. Un pezzo di
sequenza chiuso fra due tagli e corto nel suo insieme, fino a 30 cm di righe, è una **macchia**: non
la si va a prendere da lontano, la si incastra. Si cuce la riga grande più comoda fino al dente
giusto, si esce per un **corridoio** nascosto, si fa tutta la macchia riga per riga, e per un altro
corridoio si torna al dente dopo e si riprende. Il corridoio per una macchia può arrivare a 15 cm,
purché resti nascosto: costa filo, non tagli. I due corridoi si cercano **prima** di decidere, con la
stessa regola che poi li cuce: se non ci sono, la macchia resta un taglio. Il punto in cui la riga
grande si spezza lo decide la copertura, non la vicinanza: le righe della macchia che vanno sopra la
grande entrano dopo il tratto che toccano, quelle che la grande deve coprire entrano prima. Una
macchia già incastrata può ospitarne un'altra. Nell'esito, «Righe inglobate» dice quante righe sono
entrate così.

**Dove un passaggio si nasconde, e dove no.** Il pettine è rado: sotto una riga futura dello
stesso colore un filo di passaggio si vede fra un dente e l'altro. «Davanti» e «dietro» si decidono
cella per cella: una cella è davanti se entro un passo c'è una base del colore in corso non ancora
cucita, perché i denti di quella riga, quando verrà, copriranno il filo. Lì il filo può saltare da
un dietro all'altro. Per il resto si nasconde solo in due posti:
nella **banda di sovrapposizione** fra il colore in corso e uno più scuro accanto, larga 5 mm per
lato lungo il bordo, dove i denti dell'uno rientrano nell'altro e la copertura è doppia; e sulla
**linea esatta di una base futura** dello stesso colore, dove finisce sotto quel filo e sotto i denti
della riga dopo. Tutto il resto è a vista, e se non c'è una strada di quel tipo si taglia. E **sopra un pettine
già cucito, di qualunque colore, un passaggio non corre mai**: l'unica eccezione è la linea di base
della riga in corso o di una futura, il dietro del pettine, dove finisce sotto i denti della riga
dopo. I passaggi sono dritti, punti da 3 mm: lo zig zag è stato provato e tolto.

**Il passaggio lungo che sparisce sotto.** «Passaggio più lungo» dice fin dove un passaggio si cuce
comunque, anche a costo di vedersi un po'. Oltre quella misura il passaggio si fa lo stesso, ma
soltanto se il cammino è di quelli nascosti e se a vista ne rimangono meno di 3 mm; altrimenti si
taglia. Vale per tutti i colori allo stesso modo, ultimi compresi: cosa è coperto lo dice la mappa,
cella per cella, non il numero dell'ago.

**Il dietro di una riga.** Sul dietro di una riga già cucita si passa, purché sopra non ci sia
cucito altro: se i denti della riga dopo la coprono già, il filo passa sul dietro di quella dopo,
che è l'ultima e non ha ancora niente sopra. Su una riga ancora da fare si passa sempre: sarà il
suo pettine a coprire il filo. E quando un filo deve passare, passa il più esterno possibile, nella
striscia oltre l'ultima riga dentata, quella che la riga dopo coprirà, mai dentro fra righe cucite.

**La gola.** Una fascia sottile si restringe, e la riga più esterna per un tratto esce nella tinta
più chiara accanto o si ritrova troppo addosso alla riga prima. Se il tratto è corto, fino a «Gola
attraversata», la riga non si spezza: il pettine continua sopra e raggiunge l'altro pezzo, invece
di lasciarlo orfano con un taglio. Nella gola la riga si stringe un po' verso quella prima.

**Fin dove arriva un passaggio nascosto.** «Passaggio nascosto più lungo» decide quanto si può
andare lontano prima di arrendersi e tagliare. Da quando un passaggio si nasconde solo dove è
davvero coperto, la lunghezza non è più un rischio ma solo filo: il default è 250 mm, e un corridoio
per una macchia arriva a 300. Se vuoi meno filo e accetti più tagli, abbassalo.

**Il sormonto non è una fase a parte.** I denti che un colore chiaro cuce sotto il bordo di uno
scuro sono righe a tutti gli effetti: entrano nella sequenza insieme alle altre, con il loro verso,
i loro innesti e i loro corridoi. La distanza dal muro li mette dopo le righe che devono coprire.

**I passaggi si spargono sulle basi, non si accalcano.** Un passaggio corre esattamente sulla linea
del dietro di una riga, dove il pettine lo nasconde: la cella della linea costa poco, quella di
fianco costa quattro volte tanto (serve per i passi in diagonale, non per correre a mezzo millimetro
dalla linea), e la striscia fra due righe serve solo ad attraversare da una base all'altra. Nella
banda di un colore più scuro vale lo stesso: sulle sue linee di base, non a caso fra i denti. E
preferisce una base che nessun passaggio ha ancora usato: ripassare dove il filo c'è già non
aggiunge niente da vedere, ma ammucchia filo, e Lorenzo vuole meno densità. Il filo di passaggio
segna anche una fascia di 4 mm attorno a sé, così il passaggio dopo non si mette sulla base di
fianco (che a occhio è la stessa strada) ma su una linea davvero diversa. Il corridoio già battuto
resta possibile: dove non ci sono altre basi si ripassa di lì, e si vede una linea sola.

**Fuori dal blocco al massimo due linee.** Nel colore scuro accanto il filo di passaggio può entrare
per due passi di base oltre il bordo del proprio blocco, misurati dal blocco del colore in corso e
non da un bordo qualsiasi: una cella scura vicina a un terzo colore ma lontana dal nostro blocco non
è una strada. Solo quando altrimenti si taglierebbe vale la regola larga di prima (5 mm da qualunque
bordo): un passaggio che si allontana è meglio di un rasafilo, ma solo se non c'è altro, e il log
dice quanti sono e quanto filo ci finisce («Oltre le due linee»).

**Scegliere una strada e giudicarla sono due conti diversi.** I costi che spingono il filo sulla
linea esatta e lontano dai corridoi servono a scegliere; per decidere se cucire o tagliare valgono
solo quanto il filo si vedrà. E la ricerca è a scalare: prima sulla mappa che sparge, poi senza
l'affollamento, poi sui costi nudi del giudizio; si taglia solo se falliscono tutte e tre. Senza
questa scala, spargere i passaggi costava tagli, e Lorenzo i tagli non li vuole. Nell'esito la voce
«Corridoi» confronta i metri di passaggio con i metri di strada distinta.

**Si lavora per blocchi vicini.** Le righe di un colore dentro un gruppo possono stare in pezzi
staccati. Il tool li raggruppa in zone e finisce una zona prima di cominciare la successiva, così i
collegamenti restano corti e il taglio si paga solo per cambiare blocco.

## Pattern a macchie (`pattern-macchie`)

**A cosa serve.** Un pannello ricamato col suo **pattern di base** (per esempio il punto nastro a squame) e, dentro le **macchie** del disegno, un **raso** con sopra **lo stesso punto della base**, a registro: dentro la macchia il punto riprende esattamente il disegno di fuori, perché è la stessa base tagliata sul contorno della macchia. Tutto con lo stesso filo.

**Come si usa.**
1. **Disegno** — carica l'SVG o il DXF: un colore per le **macchie** e, se vuoi la base o il punto sopra, uno per il **contorno del pannello**. Il colore più grande fa il *Pannello* (senza base né punto sopra solo se è davvero un contorno attorno al resto); degli altri colori, se sono due, il primo fa le *Macchie 1* e il secondo le *Macchie 2* (con tre, anche le *Macchie 3*), se no tutti *Macchie 1*. Puoi cambiarli nella lista dei colori. Il ricamo si genera subito.
   - **Cosa ricamare.** *La base* e *Il punto sopra le macchie* sono **spenti di serie**: spenti tutti e due, il tool fa solo il raso e non chiede né il pattern né il pannello. I progetti fatti prima si riaprono con tutti e due accesi.
   - **L'ordine lo scegli tu**: la sezione *Macchie, in ordine* ha una riga per ogni riempimento. **In cima chi si cuce per ultimo, e resta sopra.** Trascina le righe o usa le frecce; l'occhio nasconde quel filo nell'anteprima; *Parametri* apre i suoi campi. Accanto ci sono punti e salti dell'ultimo calcolo: cambiando ordine cambiano, quindi premi *Genera* e guardali. Con *Un secondo riempimento, sulle stesse macchie* (nei *Parametri* della riga) le stesse macchie si cuciono due volte: il secondo ha la sua riga e puoi metterlo anche in cima, con altre macchie in mezzo. Una riga sposta tutte le macchie di quel colore. *Torna all'ordine di partenza* rimette 1, 2, 3. Qui sotto «livello» vuol dire il posto nell'elenco: quello che c'è scritto vale per l'ordine di partenza, e se sposti le righe vale per chi sta sotto e chi sta sopra.
   - **Tre livelli di macchie**: *Macchie 1*, *Macchie 2* e *Macchie 3*. Di partenza si cuciono dal 1° al 3° e valgono le stesse regole dei due livelli qui sotto, a cascata: il filo del 1° passa sotto il 2° e il 3°, quello del 2° sotto il 3°, mai sopra il raso del 1° già cucito. I ponti stanno solo sul livello più alto. In *Fra i livelli*, *I passaggi a vista si avvicinano a quelli già fatti, entro* (0 = spento; da provare con 5 mm) rende più conveniente attraversare accanto a un altro passaggio a vista; nel *Programma* c'è il giro per rifilarli a mano, e nell'anteprima sono in rosa, con la casella *Passaggi a vista, da rifilare*. Il giro non si accorcia molto: i passaggi stanno dove stanno le macchie. Si accorcia davvero coi ponti o abbassando *a vista al più*, che però lascia più salti.
   - **Due livelli di macchie** (chiaro e scuro, ognuno col suo stop). Prima il primo livello, poi il secondo. **Di serie nessun livello buca quello sotto**: il primo si cuce intero e il secondo gli si cuce sopra (casella *I livelli sotto restano interi: quelli sopra si cuciono sopra*, in *Fra i livelli*). Se la spegni, dove il primo sta sotto il secondo si ferma, e ci entra solo di *Un livello entra sotto quelli sopra di* (1 mm). I progetti salvati prima del 6 novembre 2026 si riaprono con la casella spenta, come erano. Da una macchia del primo livello alla dopo **il filo passa sotto le macchie del secondo** e sotto quelle del primo ancora da cucire, che lo copriranno; dove nessuna lo copre **attraversa lo spazio a vista**, il meno possibile, così non si salta. *Fra le macchie dei livelli sotto, a vista al più* (12 mm per volta; 0 = mai a vista, lì si salta) sta in *Fra i livelli*. Il *Programma* dice quanti passaggi ci sono e quanto filo resta a vista. **Ogni livello ha i suoi parametri**, nella sua riga (ordine da sinistra, direzione, interlinea, punto massimo, fase, sfrangiatura). Zone e punto sopra sono comuni; i ponti stanno solo sul 2° livello. Con la casella *In Stilista, il raso lo fa Stilista* il modello è uno solo per tutti e due i livelli (di suo cambia solo la direzione) e fra un riempimento e l'altro Stilista salta: i passaggi non si cuciono, restano giusti solo l'ingresso e l'uscita.
2. **Pattern della base** — scegli il pattern fra quelli **condivisi** e quelli **salvati nel Generatore pattern** su questo computer. Il pattern si prepara là; qui si sceglie quale usare. Il quadretto sotto mostra com'è.
3. **Raso delle macchie** (o **Sfrangiato**, secondo il riempimento: la riga cambia nome e i campi cambiano parole) — **Riempimento**: *Raso* (righe da un bordo all'altro), o *Sfrangiato* (colonne dal centro): ogni riga del raso diventa due andate e ritorno dal suo centro, una fino oltre il bordo di sopra e una oltre quello di sotto, negli stessi buchi (come la frangia del Punto sfrangiato), e il filo va di centro in centro. *Punte oltre il bordo: almeno … al più* (2 e 6 mm) dice di quanto, a caso, ogni punta esce; con lo sfrangiato le righe si chiamano colonne (*Distanza fra una colonna e l'altra*, *Punto massimo, nelle andate e ritorno*) e *Bordo irregolare* diventa *Da dove partono le punte*. Ordine, passaggi e salti restano quelli del raso. Ogni livello sceglie il suo. **Le macchie da sinistra a destra** (spento di serie): se lo accendi l'ordine delle macchie va da sinistra a destra e il raso dentro le macchie avanza da sinistra a destra dove può. Spento, l'ordine e il verso li sceglie il sistema: serpentina o qualunque giro dia i salti più corti. Poi direzione (90° = verticale), interlinea, punto massimo e **sfrangiatura**: ogni riga finisce, a caso, un po' prima o un po' dopo il bordo, così il bordo della macchia non è una linea netta. *…di cui oltre il bordo* dice quanta parte va fuori, sulla base (0% = le righe si accorciano soltanto). Dove la macchia è stretta, una riga si accorcia al più di tre decimi per capo: non sparisce mai. In ogni macchia il raso entra dal punto più vicino a dove è finita quella prima e va sotto il raso fino all'inizio delle righe.
4. **Punto sopra le macchie** — il punto sopra è **la base dentro la macchia**, e si muove come lei: colonna dopo colonna, **da sinistra a destra**. Dove la base va e torna più volte sullo stesso tratto (le barrette a 4 passaggi), il punto sopra fa **una sola andata e ritorno**. Da un pezzo all'altro il filo corre **sulle linee della base** dentro la macchia, anche ripassando una linea già cucita: dentro la macchia non si salta; solo dove due gruppi di linee non si toccano, una volta corta. In una macchia a C o a S si cuce un lobo alla volta. **Non esce mai dalla macchia.** Per entrare in una macchia si salta nel punto più vicino e si va sulle linee all'inizio; finita, si torna sulle linee **fino al bordo dal lato della macchia dopo**, anche ripassando: il salto fra due macchie è lungo quanto la loro distanza. *Punto minimo del punto sopra* (1 mm; più alto per i fili spessi): nessun punto più corto. *Togli i pezzi del punto sopra più corti di* (2 mm): i pezzetti staccati dal resto (una barretta che entra dal bordo mentre la sua colonna è fuori) non si cuciono.
5. **Macchie vicine** — *Unisci le macchie che si seguono e distano meno di*: fra due macchie consecutive così vicine nasce un **ponte di raso** (largo quanto *Larghezza del ponte*), e il filo passa dall'una all'altra senza salto, nel raso e — quando la macchia prima finisce accanto al ponte — nel punto sopra. Cambia il disegno delle macchie: per vedere i ponti accendi *Il contorno delle macchie* in *Programma*. 0 = nessun ponte. Il ponte entra di mezzo millimetro nella macchia dopo: il raso di quella comincia accanto all'ultima riga del ponte e il suo passaggio d'ingresso non ne taglia le punte. Anche coi ponti, dentro le macchie il raso non salta mai. **Con due livelli i ponti stanno solo sul 2°**: fra le macchie che si seguono e dove il filo del 1° dovrebbe attraversare lo spazio fra due macchie del 2°. Il 1° si ferma anche sotto i ponti e il suo filo ci passa sotto. La distanza la scegli tu e il sistema non la supera mai: dove non c'è ponte, per il 2° resta il salto, per il 1° il filo a vista o il salto, secondo *Fra le macchie dei livelli sotto, a vista al più*. Coi ponti il calcolo dura circa il doppio.
6. **Zone** — sono le **fasce**: *Dividi raso e punto sopra in zone*: con 2 il programma diventa base · raso della prima metà · punto sopra della prima metà · raso della seconda metà · punto sopra della seconda metà (con 3, tre parti, e così via). *Le zone vanno* da sinistra a destra (strisce verticali) o dall'alto in basso. Ogni macchia sta nella zona dove cade il suo centro; i ponti non passano da una zona all'altra. Il punto sopra di ogni zona segue subito il suo raso, così combaciano; dentro la zona l'ordine è libero. *Prima della divisione, punto sopra nella zona dopo: fascia di* (0 = nessuna) è per quando fra le due fasi alzi qualcosa sul telaio: una macchia che entra in quella fascia, misurata dal confine con la zona dopo, ha il raso nella sua zona e **tutto** il punto sopra nella zona dopo, anche la parte lontana dal confine, prima di quello delle macchie di quella zona.
7. **Programma** — gli stop coi loro punti e salti, i salti fra una macchia e l'altra (quanti corti, quanti lunghi) e le caselle per accendere e spegnere i fili nell'anteprima (i riempimenti hanno l'occhio nella loro riga): base, punto sopra, **passaggi sotto il raso** (blu), **passaggi fra le macchie del 1° livello** (verde acqua, accesi di serie) e **salti** (tratteggiati: viola quelli del raso, arancio quelli del raso del 2° livello, rossi quelli del punto sopra). Con due livelli i salti sono contati a parte per ogni livello: quelli del 2° restano, perché sopra non c'è niente che copra il filo.

**L'ordine del ricamo.** Stop 1 la **base** su tutto il pannello (intera: non si buca sotto le macchie). Stop 2 il **raso** di tutte le macchie; stop 3 il **punto sopra** di tutte, nello stesso ordine (con le zone, raso e punto sopra si ripetono per ogni zona). Fra una macchia e l'altra **non si ricama mai**: si salta, salvo dove le macchie si toccano o le unisce un ponte. **Il filo di un salto non passa mai sopra una macchia** della zona (né quella dove si entra, né quella da cui si esce, né quelle in mezzo): il ricamo che viene dopo lo imprigionerebbe. Nel punto sopra, che finisce la macchia a destra, il salto può passare sopra la macchia appena finita: lì resta in vista e si taglia; mai sopra una macchia ancora da cucire. Ogni macchia si cuce **in una passata**: si salta dritti all'inizio della prima riga, dal lato da cui si arriva; se quel salto passerebbe sopra la macchia, si entra dal punto del bordo più vicino e si va alle righe con un passaggio sotto il raso. **I passaggi dentro la macchia corrono lungo il bordo**, dove le punte delle righe li coprono. L'ordine delle macchie è quello che rende i salti più corti (e i salti lunghi pesano di più). In ogni macchia il raso **entra** nel punto più vicino a dove è uscito dalla macchia prima (ci arriva con un passaggio **sotto** il raso, che lo copre) ed **esce** nel punto più vicino alla macchia dopo: se serve, cuce la sua parte in due, prima le righe da un lato e poi quelle dall'altro, verso la riga d'uscita. Nelle macchie a C, a S o con rientranze il raso si cuce a **parti**: una parte intera, poi la successiva. **I passaggi da una parte all'altra stanno sempre sotto il raso**: corrono solo dove il raso non è ancora stato fatto (lo coprirà), mai sopra quello già cucito. Per riuscirci l'ordine delle parti si sceglie apposta (in una U aperta a destra: un braccio verso la base, poi la base da sinistra, poi l'altro braccio). Dove proprio non c'è una strada coperta, si salta.

**Genera** fa il ricamo: cambiare un campo, un ruolo o il disegno non lo rifà da solo (l'anteprima resta quella di prima, gli export si fermano finché non premi *Genera*). Se lo vuoi come prima, accendi *Ricalcola da solo* accanto a *Genera*.

**Prova qui** calcola solo le macchie che vedi nell'anteprima: avvicinati con lo zoom a un pezzo, premi *Prova qui* e in pochi secondi vedi come viene. Serve a provare i parametri; per il DST, l'SVG e Stilista premi poi *Genera*, su tutto. Con *Ricalcola da solo* acceso, dopo una prova ogni campo che cambi rifà la prova lì.

**Taglia i salti più lunghi di** (in *Cosa ricamare*, 10 mm; 0 = mai): nel DST un salto più lungo porta il taglio del filo, uno più corto resta salto. Non serve rigenerare; il *Programma* dice quanti salti hanno il taglio. Vale per *Esporta DST*, *Simula* e *Invia a Stilista* quando il disegno non viene da Stilista. Quando il ricamo torna in Stilista al suo posto il taglio dentro un oggetto non c'è; c'è al suo posto la casella qui sotto.

**In Stilista, un oggetto nuovo a ogni taglio** (in *Cosa ricamare*, accesa): dove il DST taglierebbe il filo, in Stilista il ricamo si stacca in un altro oggetto, sullo stesso ago e in sequenza, e quel salto lo fa Stilista. Le macchie unite da un passaggio coperto restano nello stesso oggetto. La riga di stato in basso e il *Programma* dicono quanti oggetti arrivano: guardali prima di inviare. Per staccare di più abbassa la misura del taglio: con più oggetti l'invio è più lento. Fermatura e rasafilo fra un oggetto e l'altro si controllano in Stilista.

**Simula** cuce il DST sullo schermo, punto per punto (lo stesso simulatore del Pettine). **Esporta DST** e **Scarica SVG** portano dentro il progetto: **Riapri un progetto** li rimette com'erano, disegno compreso. **Pattern e parametri da un progetto…** prende da uno di quei file solo il pattern e i parametri, e lascia il disegno di adesso: serve quando il disegno arriva da Stilista o da un file nuovo e vuoi il punto e le regolazioni di un lavoro già fatto. Il tool **ricorda l'ultimo pattern e gli ultimi parametri usati** e riparte da lì, anche aperto da Stilista. La memoria è del browser e dell'indirizzo: aperta la suite da un altro indirizzo (per esempio dal pulsante di Stilista) la prima volta riparte dai valori di serie, e basta un *Pattern e parametri da un progetto…* per riportarli. Sul pannello di prova il calcolo prende un paio di secondi, su un pannello di 500 macchie una decina: la riga in basso dice «Calcolo…» e intanto la pagina risponde (puoi già cambiare un altro parametro: il calcolo riparte da capo). **Esporta DST** e **Scarica SVG** si riaccendono quando il ricamo è pronto.

---

## Rete a catenella (`rete-catenella`)

Riempie un contorno di moduli che si attaccano fra loro: una ragnatela di basi, con passaggi nascosti e catenelle sopra. **È in prova: non è ancora stata cucita su macchina.**

1. **Il contorno.** Carica un SVG o un DXF, oppure prendi la selezione da Stilista. Si usa l'anello più grande; le aree vuote non ci sono ancora. Sotto il bottone il tool scrive quanto lo ha letto largo e alto. Un SVG di Illustrator senza unità si legge in punti, 72 per pollice, come negli altri tool. Se la misura non è quella vera, scrivi in «Larghezza reale» la larghezza del contorno: tutto si allarga o si stringe in proporzione, aree da infittire comprese. Il modulo resta della sua misura, quindi ne entrano di più o di meno. Ogni file nuovo riparte da 0, cioè dalla misura del file. Su un contorno preso da Stilista lasciala a 0: scalato, non tornerebbe al suo posto.
2. **Il modulo.** Con «Aggiungi un modulo…» carichi il file del modulo (`.json`): i moduli dei clienti non stanno nella suite, li tieni tu. Finisce nell'elenco dei moduli, che resta su questo PC e in questo browser; sugli altri si carica una volta dal file. Il primo che aggiungi diventa quello di serie, con cui il tool si apre; per cambiarlo scegline un altro e premi «Usa come modulo di serie». Senza moduli il tool usa quello di esempio, inventato. I passi di colonne e righe vengono dal modulo e non si cambiano: sono loro a far combaciare gli incastri. La griglia intera si può spostare. Sul bordo un modulo tagliato si cuce solo se ha dentro abbastanza catenella (di serie il 22%, come nel file di riferimento); con 0 riempie fino al bordo.
3. **I valori.** Passate di base, lunghezza dei punti, maglia della catenella. Quello che esce dal contorno si taglia; dove il taglio lascia un passo lungo nelle basi, il filo gira fuori dal contorno, ognuno sulla sua corsia, per non battere negli stessi punti.
4. **L'uscita.** Esporta SVG e DST, o «Invia a Stilista». Ogni modulo è un filo solo.

5. **Il bordo.** Dove il taglio sul contorno lascia un passo lungo, di serie il filo gira fuori dal contorno, sulle corsie. Con «Passaggi interni sulle linee» corre invece sulle linee che arriveranno e sulle basi: segue una catenella già cucita solo se non c'è altra strada, e i conti dicono quanti millimetri. Fuori dal contorno restano solo le uscite per il cambio ago, anche se i passaggi vengono più lunghi. Se il contorno ha un lato superiore dritto e orizzontale, «Allinea la griglia al lato superiore dritto», di serie, mette la griglia dove meno filo gira sopra quel lato: la prima volta prova le posizioni e ci mette qualche secondo. I conti dicono di quanto si è spostata e quanto filo resta lì. «Sposta la griglia, Y» si somma. Sugli altri contorni non cambia niente. I pezzi di modulo sotto la soglia lascerebbero del bianco: con «Attacca i pezzi sotto la soglia ai moduli vicini», di serie, ognuno si cuce col modulo che tocca di più, senza cambi ago in più: si lavora da sinistra a destra, quindi prima del modulo se sta a sinistra, dopo se sta a destra. Spenta, il bordo resta come nel lavoro di riferimento. I pezzi con pochissima catenella non si cuciono: scegli sotto quanto.
6. **Fra un modulo e l'altro.** Di serie, come nel lavoro di riferimento: ogni modulo finisce con un'uscita che passa sotto i moduli che arrivano dopo ed esce ai lati, a sinistra o a destra, oltre il contorno, dove cambia ago. Così non attraversa le righe e chi la copre arriva presto. I pezzi sul bordo si cuciono da sinistra a destra: quello a destra di un modulo subito prima del modulo dopo, per non tornare sopra catenelle già cucite; in fondo alla riga il pezzo si cuce da solo, con la sua uscita e un cambio ago, e i conti dicono quanti sono. Solo dove ai lati resterebbe scoperta, per esempio nella riga in cima o in fondo, esce dal bordo più vicino. Scegli quanto oltre. Nell'anteprima le uscite sono in fucsia: in *Si vede* puoi lasciare accese solo quelle. Con «Moduli collegati a filo continuo» invece il filo passa al modulo dopo lungo le linee, senza cambi ago: le righe vanno a serpentina.
7. **Psil vero o disegnato.** Con «Psil vero in Stilista» acceso, «Invia a Stilista» mette le catenelle come oggetti psil veri: li copia da una catenella del documento aperto, coi valori di maglia del tool, quindi in quel documento una catenella psil con i suoi punti ci deve essere. Se ne selezioni una usa quella. Per basi e passaggi usa un running del documento; se non c'è, se ne crea uno. Il messaggio dice in quale documento è andato: Stilista Link collega al massimo 10 finestre, le altre il tool non le vede. Va in coda al documento: una rete da 4.000 oggetti ha preso circa 5 minuti, e nel frattempo quella finestra di Stilista è bloccata. Le catenelle troppo corte per una maglia, sotto 1,5 mm, non si mandano. Spento, o nel DST, le catenelle sono i punti disegnati dal tool.
   *Prova: maglie calcolate come Stilista* serve per un campione cucito: DST, SVG e psil disegnato usano passo adattato e angoli raccordati, come misurato su un file vero. È più vicino al calcolo di Stilista ma non è ancora uguale, agli angoli resta uno scarto.
8. **Infittire la trama.** Spunta «Infittisci la trama»: le maglie più grandi della soglia si dividono in due con una linea irregolare; più la soglia è bassa, più la trama è fitta. Ogni numero di «Variante» dà un disegno diverso. **Le aree.** Per infittire solo in certi punti, in Stilista disegna un laser di un altro colore dentro il contorno e prendi la selezione con tutti e due: il tool mette una riga per colore in *Trama*, riconosce le aree da solo e accende l'infittimento. Ogni colore ha la sua soglia, quindi una zona può essere più fitta di un'altra; più laser dello stesso colore sono più aree con la stessa soglia. Dal menu della riga correggi il ruolo: contorno, area da infittire o ignora. Lo stesso vale per un SVG o un DXF a più colori. Puoi anche caricare una zona da un altro file. Fuori dalle aree la trama resta com'è. Una maglia senza un punto giusto da cui partire resta intera: i conti dicono quante sono. **Oltre l'aggancio.** «Le linee nuove passano oltre l'aggancio di» allunga ogni linea nuova dove comincia la catenella. Lo psil di Stilista fa la prima maglia 0,6 mm dopo l'inizio, e una linea che parte proprio sull'aggancio si stacca. Di serie 0,4 mm, come le linee del modulo; con 0 la linea parte sul centro dell'aggancio, come prima.

Il tool calcola la catenella con una regola misurata su un file vero; Stilista può fare punti un po' diversi, soprattutto negli angoli.

## Rete testa speciale (`rete-testa-speciale`)

**A cosa serve.** Una **rete a rombi** per le teste speciali, fatta di **serpentine**: la linea scende a zig-zag e risale con lo stesso zig-zag sull'altro lato, e le due insieme formano una colonna di rombi. Le colonne vicine si toccano, o si accavallano, con le punte. Il filo delle teste speciali è spesso: dove due fili si incrociano il punto si accorcia, e sul contorno le passate si mettono una **accanto** all'altra, mai una sopra l'altra.

**Come si usa.**
1. **Il pezzo** — scegli se la rete si fa **dal cartamodello** o **dalle mie misure**. Con le misure scrivi **larghezza** e **altezza**: la rete si fa su un rettangolo di quelle misure, senza aree vuote e senza caricare niente. Dal cartamodello carica l'SVG o il DXF: un colore per il **contorno del cartamodello**, uno per le **aree vuote**. Il tool dà da solo il ruolo *Contorno* al colore più grande e *Area vuota* agli altri; puoi cambiarli nella lista dei colori. Se il contorno ha altri anelli chiusi dentro, valgono anche loro come aree vuote. Il ricamo si genera subito.
2. **Rombo e serpentina** — **come si costruisce la rete**: *a zig-zag* (le serpentine che scendono e risalgono, con le lenti agli incroci) o *a linee dritte*: due famiglie di linee parallele, prima tutte quelle di un verso (avanti e indietro, collegate sul bordo), poi quelle dell'altro verso. **Fra un verso e l'altro**: di partenza il *cambio ago*, con uscita e ingresso fuori sagoma; oppure *senza fermarsi*: il filo esce alla distanza dell'ingresso, corre cucito fuori dal contorno (nella parte che si rifila) e rientra all'inizio dell'altro verso (sulla Clover mezzo metro di filo in più, nessuno stop). **Travetta della testa speciale** (mm, 0 = niente): la macchina fa di ogni punto una travetta orizzontale che va a sinistra se la linea sale, a destra se scende, e il cordone si fissa al centro; senza compensazione le linee che salgono e quelle che scendono si spostano da parti opposte e le maglie vengono alternate strette e larghe. Con la travetta scritta qui i punti si spostano di mezza travetta al contrario (salendo a destra, scendendo a sinistra; bordi verticali, ingressi e passaggi compresi, i tratti orizzontali no) e il cordone cade sul disegno; l'anteprima mostra il disegno, lo spostamento è solo nel file da cucire. **Passaggi della travetta per punto**: ogni punto delle linee (anche sugli incroci) ripetuto nello stesso posto, un passaggio di travetta per ripetizione. **Lato del rombo diviso in** (0 = a lunghezza del punto): il lato, da un incrocio all'altro, si divide in quelle parti uguali, così ogni incrocio ha sempre un punto su tutte e due le linee (la travetta lo fissa); vicino al bordo il pezzo di lato tagliato si divide con la stessa misura. Con le parti, la *lunghezza del punto* vale solo per bordi e passaggi (rombo 10 × 17: lato 9,86 mm, in 3 parti punti da 3,29). Solo a linee dritte. Agli incroci le linee si attraversano, senza lente e senza punto sull'incrocio; il rombo è la maglia vera, quindi sovrapposizione, arrotondamento, colonne sfalsate e punti delle sovrapposizioni spariscono dal pannello. Le aree vuote funzionano come nello zig-zag; con *si ferma*, quando il filo di un ramo finisce sul bordo del vuoto, la rete oltre il vuoto riparte come parte nuova (cambio ago e ingresso) invece di un salto. Sulla Clover 420 × 710 (maglia 10 × 17) servono 71,5 m di filo. Poi **larghezza** e **altezza** del rombo, la **direzione** della serpentina (0° = scende in verticale, 90° = corre in orizzontale, o un angolo qualsiasi), la **sovrapposizione** e l'**arrotondamento**. La sovrapposizione è **una sola** per ogni incrocio: quanto si accavallano la discesa e la risalita alla rientranza, e quanto le punte di due colonne vicine. A 0 le linee si toccano, sotto 0 resta una luce. L'arrotondamento vale per punte e rientranze; larghezza e sovrapposizione restano misurate sulla curva vera, quindi arrotondare non stacca le linee. *Colonne sfalsate* sposta una colonna sì e una no di mezzo rombo. **Colonne intere nella larghezza**: ritocca di poco la larghezza del rombo perché nella larghezza del pezzo stia un numero intero di colonne (420 mm con rombo 10 e sovrapposizione 1,75: 51 colonne, rombo 9,985). Così ogni bordo laterale cade a metà della sovrapposizione, come se fosse la colonna vicina, e ogni punta lo tocca nello stesso modo; senza, il bordo taglia il rombo in un punto qualsiasi e lungo i lati vengono tagli irregolari, triangolini e scalini. In *Programma e vista* c'è la larghezza usata davvero. Spenta di partenza.
3. **Punti** — la **lunghezza del punto**: ogni tratto fra due punti fissi (le punte, gli apici, gli incroci) si divide in punti uguali, mai più lunghi di così. Dentro la **zona di sovrapposizione**, che va da un punto d'incrocio all'altro, le due linee hanno ognuna il suo punto: la linea cucita **prima** sta **sotto** e tiene la lunghezza del punto (o il *punto nelle sovrapposizioni, linea sotto*, se gli dai un valore; 0 = la lunghezza del punto); quella che passa **dopo** sta **sopra** e usa il *punto nelle sovrapposizioni, linea sopra*. L'**ampiezza** la allarga oltre gli incroci (positiva) o la stringe (negativa); se le linee si toccano soltanto, la zona è l'ampiezza attorno al punto di contatto. Lo **spessore del filo** è la distanza fra due passate affiancate sul contorno. Il **punto minimo** si impone alla fine; se togliere un punto corto ne allunga uno oltre la lunghezza del punto, quello si ridivide.
4. **Aree vuote** — cosa fa la rete quando incontra un vuoto:
   - **si ferma, e l'altro ramo si cuce subito dopo**: il filo va sempre da sinistra a destra. Dove la rete si divide attorno al vuoto, la parte che si sta cucendo prosegue sul ramo dal suo lato (di solito quello di sopra) fino alla fine del vuoto e lì si ferma; poi c'è il **cambio ago** (uno stop nel DST) e si cuce l'altro ramo, che parte dal bordo esterno e continua senza fermarsi nella rete oltre il vuoto;
   - **gira sul contorno del vuoto** ed esce dall'altra parte;
   - **lo attraversa con un'impuntura dritta**, al *punto dell'impuntura nel vuoto* (fino a 30 mm). A ogni bordo del vuoto, **tre punti corti** (*punti corti ai bordi del vuoto*, di partenza 1 mm; 0 = niente) segnano il foro; in mezzo i punti lunghi.
5. **Partenze e rocchetta** — **Ingresso e uscita fuori sagoma** (di partenza 10 mm): ogni parte comincia con una linea cucita fuori sagoma (fuori dal bordo esterno, o dentro il foro se parte dal foro) e un salto uguale al primo punto, così il filo si ferma preciso; finisce al contrario (salto fuori, linea), poi il cambio ago. Se il foro è piccolo la linea si accorcia o si gira. **Rocchetta del filo** (metri, 0 = nessun limite) e **scarto** (di partenza 5%): prima che il filo finisca, la cucitura esce su un bordo dove la rete lo tocca già (in cima o in fondo a una colonna, o sul foro) con l'uscita fuori sagoma, e dopo il cambio ago riparte dallo stesso punto con un ingresso. Ogni cambio ago conta come rocchetta nuova. Nel DST ogni parte è un ago: fra due parti c'è lo stop; il DST resta centrato sulla rete, le code fuori sagoma non lo spostano. Nell'anteprima le code sono in rosso e il numero segna l'inizio di ogni parte; in *Programma e vista* c'è il filo di ogni parte.
6. **Programma e vista** — punti, filo, punto più corto e più lungo, parti e salti, quante passate affiancate ci sono sul contorno; e le caselle per accendere e spegnere nell'anteprima la rete, le sovrapposizioni divise in **linea sotto** (arancio chiaro) e **linea sopra** (arancio scuro), le **passate sul contorno** (grigio), l'**impuntura nei vuoti**, i **salti** (rosso tratteggiato) e i punti ago.

**L'ordine del ricamo.** Un filo solo. Ogni colonna scende su un lato e risale sull'altro; il giro in fondo e il raccordo in cima corrono sul contorno. **Ogni linea arriva fino al suo bordo**, del pezzo o del vuoto: le due linee di una colonna non si tagliano alla stessa altezza. Dove una punta esce dal pezzo, la linea corre sul contorno fino a dove rientra. **Il filo va sempre da sinistra a destra**: ogni parte comincia dal contorno esterno, in alto a sinistra (un ramo sotto un vuoto, in basso a sinistra), e va avanti colonna dopo colonna. Nell'anteprima un numero segna dove comincia ogni parte.

**Sul contorno il filo non si sovrappone.** Dove una passata arriva su un tratto di contorno che ha già filo, quel tratto si sposta verso l'interno di uno *spessore del filo*, di due se le passate sono già due, e così via; il resto della passata resta sul bordo. Le linee della rete che arrivano lì si fermano sulla passata spostata, senza scavalcarla. Con due vuoti vicini o con *gira sul contorno del vuoto* le passate affiancate possono essere 4 o 5.

**La sacca a rete.** In cima al pannello, *La rete*: **radiale** fa un **disco di rombi coi lati tutti uguali**, al centro del campo macchina. Tolto dal telaio ogni nodo fa da cerniera: i rombi ruotano senza cambiare i lati e il disco diventa una **sacca**, senza cuciture. Si sceglie:
- **Rombi per giro** e **lato del rombo**: gli anelli del disco li calcola il tool, tutti coi lati uguali. Verso il centro i rombi diventano stretti, verso fuori si appiattiscono;
- **Il fondo**: **tondo** o **ovale**. Tondo ha il suo **raggio**: dove finisce la rete e comincia la **spirale** del fondo; più è grande, più la sacca viene larga e bassa. Ovale ha **lunghezza** (da testa a testa) e **larghezza**: la rete cresce con le stesse regole, rombi coi lati tutti uguali, e diventa ovale anche lei. Sulle **teste**, dove l'ovale curva di più, i rombi si aprono prima e la fascia viene più corta che sui **lati lunghi** (fondo 260 × 140, 64 rombi: 92 mm contro 135). Chiusa col cordone, la sacca fa **pancia sui lati lunghi** e tiene **tese le teste**: la tensione sta lì, e sembra di più una borsa. **Teste a mezzo cerchio** (0–100%): a 0 l'ovale, a 100 due mezzi cerchi uniti da tratti dritti; in mezzo, teste più tonde e lati più dritti. Sui tratti dritti i rombi non si aprono mai, quindi più le teste sono tonde più la fascia sui lati lunghi si accorcia (260 × 140, 64 rombi: da 135 a 112 mm), mentre quella sulle teste resta di circa 93. **Fascia sui lati lunghi** (0 = tutta la rete): le colonne dei lati lunghi si fermano prima, le teste no, a scalare in mezzo; così c'è meno rete sui lati lunghi e più sulle teste, e chiusa col cordone i lati restano tesi e le teste fanno pancia. Va a scatti di due anelli e prende la misura più vicina (260 × 140, 64 rombi: 28, 56, 83, 109 o 135 mm). Col cordone i lati corti non arrivano al centro: la bocca resta allungata. *Programma e vista* dà le due fasce misurate a metà del lato lungo e in punta alla testa. **Ogni colonna finisce in una punta**, dove le sue due linee si incontrano: quando gli anelli sono dispari la rete si ferma all'ultimo anello pari, così in cima non c'è un tratto di filo che non incrocia niente. La spirale dell'ovale tiene lo stesso passo sui lati lunghi e sulle teste, e al centro si chiude su un tratto dritto. Col fondo ovale *Programma e vista* dà le due fasce invece della tabella delle bocche (che vale solo per il tondo);
- **Angolo massimo dei rombi in fuori** e **campo macchina**: il disco si ferma al primo dei due (a 180° i rombi sarebbero piatti);
- **Passo della spirale** (uguale allo spessore del filo = fondo pieno; più largo = fondo rado, meno filo) e **distanza fra le legature**: le legature entrano nel fondo e lo tengono insieme, e verso il centro metà si ferma, così al centro non arrivano troppi fili;
- **Fondo pieno: la spirale a giri affiancati**: il passo della spirale diventa lo **spessore del filo** e lo segue se lo cambi (il passo scritto resta da parte, e torna spegnendolo). Il fondo del secchiello (Ø 200, filo 1 mm) passa da circa 4.500 a 14.500 punti e da 33 a 58 m di filo in tutto. I giri si toccano ma non si incrociano: li tengono insieme le legature;
- **Le colonne entrano nel fondo di** (mm, 0 = partono sul bordo del fondo): ogni colonna comincia e finisce dentro il fondo, lungo il suo raggio, e il primo rombo è cucito sopra la spirale con due passate (andata e ritorno). La legatura parte e torna da lì. Al più metà del fondo. Non cambia le lenti né la sacca 3D;
- **Un giro d'impuntura in cima**, sulle punte esterne: spento di partenza, la testa resta libera (la bocca si chiude al montaggio col cordone, vedi *Sacca 3D*);
- **Uguale in tutta la rete** (in *Incroci*): da un anello all'altro l'incrocio cambia angolo (sul secchiello da 59° verso il fondo a 149° in cima), e tre misure non possono restare uguali insieme. Si sceglie quale:
  - **lo spostamento** (di partenza): ogni linea va oltre il nodo della sovrapposizione scritta. Verso il centro la lente (il tratto da un incrocio all'altro) si allunga, da 2 a 4 mm, e i nodi girano con più fatica; in cima la punta passa appena oltre l'altra linea (0,4 mm su 2 di sovrapposizione);
  - **la lente**: la sovrapposizione cala verso il centro perché la lente resti quella in cima;
  - **l'aggancio**: la punta di ogni linea passa oltre l'altra della stessa misura su tutti i nodi, quella che la sovrapposizione scritta darebbe su un rombo quadrato (1,3 mm con 2). Verso fuori lo spostamento cresce quanto serve (fino a 6,6 mm in cima, al più metà del lato) e le lenti degli ultimi anelli si allungano (fino a 6,8 mm). Se in cima viene troppo, abbassa la sovrapposizione.

L'ordine: prima la spirale dal centro in fuori (il fondo sta sotto), poi ogni colonna esce dal fondo su un lato, gira in cima ed entra sull'altro lato, e una legatura entra nel fondo e torna fuori alla colonna dopo. Alla fine, con un salto, il giro in cima. Sovrapposizione, arrotondamento, punti (sotto e sopra) e spessore del filo valgono come nella rete a colonne. In *Programma e vista* ci sono le misure del disco e una tabella: per alcune **bocche** la sacca più profonda che i lati permettono, la parte più larga e la capienza. **Con la bocca larga quanto il disco la rete resta piatta**: la sacca si forma stringendo la bocca, e il giro in cima non la tiene aperta (il filo si arriccia, non si allunga).

**Sacca 3D** (il pulsante compare solo con la rete radiale) mostra la sacca in 3D, coi fili morbidi: ogni filo non si allunga ma si può allentare, e la gravità tira giù. Trascina per girarla.
- **Il cordone**: la bocca si chiude al montaggio con un **cordone che passa a zig-zag nei buchi dell'ultima fila** di rombi; tirato, punta sugli apici dell'ultimo anello. *Stringi il cordone* lo accorcia: la bocca si chiude a strozzo. Lo si può togliere per vedere la rete da sola.
- **Tenuta**: **per i capi del cordone** (come un sacchetto tenuto in mano), **per la bocca** aperta del diametro che scegli, **per due punti del bordo**, o **appoggiata sul fondo**.
- **Morbidezza del filo**: quanto il filo resiste a piegarsi sui nodi e attorcigliarsi; al 100% cede del tutto, a 0% è il più rigido. Di partenza 30%: il filo ricamato è rigido, e stretta dal cordone la sacca sta su (appoggiata col cordone al 60%, sacca da 48 rombi: alta 69 mm a 0%, 39 al 30%, si sdraia al 100%). Allentato il cordone la rete torna un disco piatto: la forma la tiene il cordone. Un nodo con la lente più lunga piega con più fatica: con la sovrapposizione fissa i nodi verso il centro sono più rigidi, con la *lente* uguale tutti uguali. Si vede soprattutto appesa per due punti; per la bocca o per i capi del cordone la forma la decidono la bocca e il peso.
- **Il fondo** è quello del ricamo: i giri della spirale al loro passo e le legature con la loro profondità (con molti giri, nel 3D un anello ne rappresenta alcuni). Un fondo rado con poche legature cede al centro.
- **Rigidità del fondo**: un fondo a spirale coi giri affiancati si lega e diventa una base rigida. Di partenza il valore viene dal passo della spirale rispetto allo spessore del filo (giri affiancati = 100%). Dal 60% in su il fondo resta piatto; molto sotto si incurva come una ragnatela.

Sotto c'è quanto scende (o quanto è alta), la bocca e la larghezza; se la chiedi impossibile te lo dice. Da sapere: **vuota, la sacca non sta in piedi da sola** (appoggiata, le pareti di filo ricadono sul fondo), e **appesa per i capi una rete morbida pende chiusa come un fagotto**; col fondo rigido tiene la larghezza del fondo. Il calcolo gira solo finché la vista è aperta: un altro clic su **Sacca 3D** torna all'anteprima.

**Simula** cuce il DST sullo schermo, punto per punto. **Esporta DST** e **Scarica SVG** portano dentro il progetto: **Riapri un progetto** li rimette com'erano, disegno compreso.

---

## Punto razza (`razza`)

**A cosa serve.** Riempie una sagoma di **pallini di cordoncino**, **piccoli ai bordi e grandi verso il centro**, come la pelle di razza (galuchat). Ogni pallino è un cordoncino che parte stretto, si allarga al centro e torna stretto. I passaggi da un pallino al successivo sono **piccoli e nascosti**: passano dentro il pallino appena cucito e sotto il prossimo, quindi in vista resta solo il vuoto fra i due.

**Il fondo non si ricama.** Il tool fa solo i pallini, tutti con lo stesso ago: il fondo pieno resta un altro lavoro.

**Come si usa.**
1. **Sagoma** — carica il DXF o l'SVG. Il contorno chiuso più grande è il pezzo; i contorni chiusi dentro sono **aree vuote** (lì non si ricama e il filo non passa). Le linee aperte non sono sagoma: puoi usarle come linee di sfumatura. Un DXF dove il disegno sta dentro un blocco (`INSERT`) si legge lo stesso.
2. **Pallini** — **Pallino minimo** e **massimo** (diametro), **Distanza fra i pallini**, **Spaziatura delle file** (la densità del cordoncino), **Punto minimo** e **massimo**. Sotto i 3 mm un pallino diventa uno zig-zag: ricamato sembra un pallino. Oltre 8 mm il punto lungo si allenta, e il tool te lo dice.
3. **Disposizione** — come si distribuiscono le misure. **Piccoli ai bordi, grandi al centro** conta quanto sei lontano dal bordo (anche da quello di un'area vuota), non dove sei nel rettangolo: una sagoma a U ha i grandi in mezzo a ogni braccio. **Distanza dal bordo del pallino massimo** dice a che profondità i pallini arrivano alla misura massima (0 = automatico). **Chiazze** rompe la regolarità. **Peso delle linee di sfumatura** e **Raggio dei pallini fissi** regolano quanto contano i tuoi interventi.
4. **Interventi** — scegli lo strumento e lavora sull'anteprima:
   - **Pallino fisso**: fai clic dove lo vuoi. Ha il diametro scritto nel campo e **resta lì**: non cresce, non si sposta. Il ricamo intorno nasce da lui, e la sua misura tira quella dei vicini fino al **Raggio dei pallini fissi**.
   - **Sfumatura**: trascina una linea da **A** a **B**. In A i pallini hanno il diametro di A, in B quello di B, in mezzo passano gradualmente — come il gradiente di Illustrator. Il **verso** è quello in cui trascini; **Inverti** lo scambia. Con più linee comanda la più vicina.
   - **Seleziona**: trascina un fisso o i capi di una sfumatura per spostarli; **Canc** elimina quello selezionato; **Esc** torna a Seleziona. Per spostare la vista trascina lo sfondo, oppure tieni **Spazio** mentre trascini.
5. **Avanzate** — larghezza/lunghezza del pallino (1 = tondo), forma del profilo, direzione dell'asse del cordoncino, il tipo di passaggio, il margine dal bordo e il **seme del caso**: stesso seme, stesso ricamo.

**Che cosa vedi.** Il filo è nero; i passaggi che restano **in vista sul fondo** sono in rosso (di solito brevissimi: è il vuoto fra due pallini). In basso trovi il numero di pallini, la copertura, i punti, i metri di filo e quanto resta in vista (mediana e massimo per giuntura). Dopo ogni modifica (un pallino fisso, una sfumatura, un parametro) il ricamo **non si ricalcola**: in basso compare «Modificato: premi Genera», le misure si spengono e l'esportazione resta chiusa finché non premi **Genera** — così puoi mettere tutti i pallini e le sfumature che vuoi senza aspettare a ogni clic. Se preferisci, la casella **Ricalcola da solo** lo fa un secondo e mezzo dopo l'ultima modifica. Caricando una sagoma il ricamo parte subito. Sul pezzo intero il calcolo richiede alcuni secondi (5–8): la pagina non si blocca.

**Esportazione.** SVG e DST, un solo tracciato continuo senza tagli fra un pallino e l'altro. Nel DST **nessun punto è più corto del punto minimo**, anche dopo l'arrotondamento a 0,1 mm del formato.

**Riaprire un progetto.** **Apri progetto o DST…** (nella sezione Sagoma) riapre un SVG o un `.dst` usciti da qui: tornano parametri, pallini fissi, sfumature **e la sagoma**, perché il progetto la porta con sé, e il ricamo si rifà subito. Funziona anche dal campo «Carica DXF o SVG» se è un SVG del tool.

**Un DST fatto altrove, per confronto.** Se il `.dst` non è di questo tool (per esempio un ricamo già cucito, o il riferimento del cliente) non è un progetto: viene mostrato in azzurro **sotto** il ricamo, centrato sul pezzo, con nome, misura, punti e aghi. Serve a confrontare dimensioni e resa; non cambia il ricamo né l'esportazione. **Mostra il DST di riferimento** lo nasconde, **Togli** lo elimina. Caricando una nuova sagoma sparisce.

---

## Punto croce (`cross-stitch`)

**A cosa serve.** A ricamare un disegno fatto di **diagonali in una griglia**: la diagonale
singola, la **V** (il punto della **maglia**), la **Λ** e la **croce**. **Un punto per cella**:
la V sta dentro la sua cella — dall'angolo in alto a sinistra alla punta a metà del lato di sotto,
e su all'angolo in alto a destra — quindi V e croce hanno la stessa misura e si mescolano. Si
disegna a mano cella per cella, o si parte da un'immagine e la griglia si riempie da sola.

**Come si cuce la croce.** Una X alla volta, una riga intera dopo l'altra, **tutte le righe nello stesso verso**: prima la
gamba sotto, poi quella sopra. Una X chiusa non si tocca più. Una riga si interrompe solo se la forma lo impone (un buco, un
ramo di lato). In un gruppo di X che si toccano, anche solo di spigolo, non ci sono salti.
- **Le passate** del filo valgono per tutte e due le gambe: chiedi 2 e ne trovi 2 sotto e 2 sopra, chiedi 3 e ne trovi 3 e 3.
  Con 1 passata, dove il filo è passato prima per spostarsi, la gamba sopra ne ha 2.
- **I passaggi** vanno a zig-zag su gambe intere delle X ancora da fare, e quelle gambe contano fra le passate chieste: per
  spostarsi non si aggiunge filo.
- **Le mezze gambe** ci sono solo dove servono: due per X, perché dalla gamba sotto a quella sopra si passa solo dal centro, e
  due in più dove con le gambe intere non si arriva alla riga dopo. Mai tratti orizzontali o verticali.
- Fra due gruppi staccati il filo passa sotto i colori che vengono dopo; se non può, salta.
- Se lo stesso filo ha V e croci insieme, si cuciono prima le V (e gli altri punti), poi le croci, sempre una X alla volta.
  I pezzi staccati si finiscono uno per volta.
- **Un progetto vecchio a croci** si riapre col percorso nuovo: i salti a mano e i passaggi ridisegnati sulle croci vanno
  rimessi, le strade non sono più quelle.

**Il pannello e la barra: si vede solo quello che serve.** A sinistra, dall'alto: *Immagine* (caricare, riaprire un
progetto, un esempio pronto; i comandi della maglia compaiono quando c'è un'immagine), *Misure del ricamo* (anche la
forma DXF o SVG), *Modulo e pezzi* (serve solo se il disegno si ripete, o per portare un pezzo da un altro progetto),
*Fili*, *Passaggi* e *Macchina*. In *Passaggi* ci sono le scelte di tutti i giorni; il resto (le passate, il costo dei
ripassi, i blocchi di colore, la croce) sta in **Regolazioni fini**. Le liste di gruppi, blocchi e salti a mano compaiono
quando ce n'è almeno uno, o quando usi il loro strumento. In alto a destra, come in tutti i tool: **Simula** (il ricamo
cucito punto per punto sullo schermo), *Adatta*, *Invia a Stilista*, *Esporta SVG*, **Esporta DST**.

**Modificare: la barra sopra il disegno.** Sempre visibile. Nella prima riga gli strumenti, in due gruppi: **Disegna**
(Sposta, Pennello, Riempi, Gomma, Modifica) e **Cucitura** (Gruppi, Blocchi, Salti, Ridisegna). Nella seconda le opzioni
**dello strumento scelto**: filo, punto e grandezza col pennello, *Mai in vista* coi salti. Sotto, una frase dice cosa fa
lo strumento; **Tutti i comandi** apre il resto (tasti, trascinamenti).
- **Sposta** (H): trascini la vista, il ricamo non si tocca. Rotella = ingrandisci.
- **Pennello** (B): trascinando, i punti sotto il pennello passano al filo scelto — per pulire
  l'interno di una scritta, bianco sopra il nero. Lavora a celle intere, una cella = un punto. Mette il punto scelto nella
  barra, alla voce *Punto* (V, Λ, Croce, Diagonale; col clic destro l'altra: con V la Λ, con Λ la V,
  con Diagonale la «/»), anche dove c'era già un
  punto: una croce sopra la base a V diventa croce. Anche col filo della base: la croce si cuce nello
  stop della base, dopo tutte le sue V, e sta sopra (solo la croce e i punti a metà griglia: gli altri punti
  col filo della base restano coperti dalla base, per non cucirli due volte).
- **A metà griglia** (interruttore accanto a *Punto*, per Pennello e Gomma): la V o la Λ si sposta di
  **mezza cella di lato**, a cavallo di due celle, per rifinire i bordi ad angolo (il bordo scende a mezze V
  invece che a V intere) o per mettere una Λ sopra, in mezzo a due V. Il pennello prende il lato fra due celle
  più vicino al mouse (il riquadro azzurro è centrato lì). Il punto va nella cella libera delle due: se sono
  piene tutte e due non si mette, e la barra in basso lo dice. Con la gomma toglie il punto a metà su quel lato.
  I passaggi sono quelli di una V qualunque: passano sotto le V disegnate, con le passate del filo.
- **Riempi** (F): un clic passa al filo scelto tutta la zona COLLEGATA dello stesso colore. Attento:
  segue tutto quello che si tocca, quindi va usato su zone chiuse (l'interno di una lettera); per i
  ritocchi c'è il pennello.
- **Gomma** (E): cancella, lì non si cuce niente. Con qualunque strumento, Maiuscolo cancella.
- **Modifica** (S): trascina un riquadro intorno alle V; poi trascinalo dentro e le **V disegnate** si spostano di
  celle intere (in anteprima mentre trascini), la base resta dov'è e dove si liberano torna la base. Le frecce le
  spostano di una V, Canc le cancella, Esc toglie la selezione, Ctrl+Z annulla. **Copia e incolla**: Ctrl+C copia le
  V disegnate della selezione, Ctrl+X le taglia, Ctrl+V le incolla subito a destra della selezione; **Alt + trascina**
  sposta una copia e lascia l'originale. Il pezzo incollato resta **sospeso** (riquadro tratteggiato): lo trascini o lo
  sposti con le frecce, Invio o un clic fuori lo posa (le sue V coprono quello che c'è sotto), Esc lo toglie. Serve per
  le ripetizioni dentro il modulo. Col modulo vale come il pennello (su tutte le copie, se è acceso).
- **Salti** (T): clicca un passaggio sull'anteprima e diventa un **salto**: la macchina taglia il filo
  lì, invece di cucire il passaggio. Nel DST il salto a mano porta il **taglio** (la sequenza di taglio dei
  DST Tajima): nel programma di ricamo i due pezzi arrivano staccati, senza collegamento. Con **Taglio a
  ogni salto** (in *Macchina*, acceso di partenza) il taglio va anche nei salti del tool (fra copie, fasce,
  strisce), così tutti i pezzi arrivano separati; spento, solo nei salti a mano. I punti e il loro
  ordine non cambiano. Il salto a mano si vede
  come una linea tratteggiata azzurra dritta fra i due punti: cliccandola torna passaggio. In *Passaggi* c'è quanti sono, e *Togli tutti* (chiede conferma). Si salvano nel progetto. Se il
  disegno cambia e quel passaggio non c'è più, il salto semplicemente non si applica.
- **Gruppi** (G): trascina un rettangolo attorno a una parte del disegno che va cucita tutta insieme
  (vedi *Gruppi* più sotto), oppure **clicca i punti di un contorno**: Invio lo chiude, Backspace toglie
  l'ultimo punto, Esc annulla. Il ricamo non cambia, cambia l'ordine dei passaggi: dentro ogni filo.
- **Blocchi** (K): come i gruppi (rettangolo trascinato o contorno a clic), ma un **blocco di ricamo**
  cuce **tutti i fili** prima di passare al blocco successivo. L'ordine è quello della lista *Blocchi di
  ricamo* in *Passaggi* (la freccia su lo anticipa, il cestino lo toglie). Si cuce la base unica per
  prima, poi blocco per blocco tutti i fili dal primo all'ultimo (coi gruppi dentro), poi il resto. Una
  cella sta nel primo blocco che la contiene. Nel DST ogni blocco ha i suoi stop; la barra di stato dice
  quanti blocchi e quanti stop. Coi blocchi il percorso del modulo non vale: decide il motore, blocco per
  blocco.
- **Modificare un gruppo o un blocco.** Con lo strumento Gruppi (o Blocchi), un clic **sul bordo** di un
  gruppo (o blocco) lo seleziona: la sua riga nella lista si evidenzia e sul contorno compaiono le maniglie.
  Trascina un **vertice** (pallino pieno) per spostarlo; trascina il **pallino vuoto a metà di un lato** per
  aggiungere un vertice lì; **tasto destro** su un vertice per toglierlo (ne restano almeno tre); trascina
  **dentro** il contorno per spostarlo tutto. Un rettangolo diventa un contorno a quattro vertici alla prima
  modifica. Un clic fuori, o **Esc**, finisce. I passaggi si ricalcolano a ogni modifica.
- **Il contorno si aggancia alla griglia.** Gli angoli del rettangolo, i punti cliccati e i vertici trascinati
  vanno sull'incrocio più vicino fra le V (in altezza a metà fra due righe, anche quando le righe si
  sormontano): un lato dritto lascia ogni V tutta dentro o tutta fuori, e si vede quali sono. Sotto il
  mouse un anellino mostra dove cadrà il prossimo punto e, mentre disegni il contorno, il lato che si
  aggiungerebbe. Il contorno intero si sposta di V e righe intere. I pallini restano piccoli a ogni zoom,
  così la grafica sotto si vede.
- **I punti sviluppati**: la barra di stato sotto il disegno comincia col numero dei punti come escono
  nel DST (le diagonali e i passaggi divisi secondo il punto massimo).
- **Vedi**, a destra della barra: **Griglia** (accesa, le linee si vedono anche sopra il ricamo) e
  **Passaggi** (i passaggi colorati sull'anteprima, con la legenda in basso a sinistra sulla tela).
- **Grandezza** 1, 2, 4, 8 punti: sotto il mouse si vede l'impronta del pennello.
- **Filo**: i quadratini dei fili, un clic sceglie quello del pennello.
- **Annulla / Rifai**: anche Ctrl+Z e Ctrl+Y. Spazio + trascina sposta la vista con ogni strumento.

Mentre trascini il pennello si ridisegnano solo i punti; i passaggi si ricalcolano quando lasci.

**Fili.** Clic su un filo per disegnare con quello. L'ordine della lista è l'**ordine degli aghi**
(↑ per anticipare un filo): i passaggi di un filo si nascondono sotto le diagonali dei fili che
vengono dopo.

**La base.** Sotto la lista dei fili, **Filo di base** fa di un filo il fondo: riempie **tutta la griglia** col
punto che scegli lì sotto (V, Λ, croce, «\», «/»), si cuce **per primo** con il suo ago, e il
disegno degli altri fili si ricama sopra, ognuno col suo punto. Le celle del disegno che hanno già
il colore della base non si cuciono due volte. Per esempio: base tutta bianca a V, e sopra il nero,
a V o con un punto diverso. Con «— nessuna» si toglie.

**Maglia dall'immagine.** Si parte da qui. In *Immagine* carichi la foto: la maglia si crea
subito, ogni V col filo più vicino al colore dell'immagine sotto di lei (i colori dei fili si
ricavano dall'immagine, tanti quanti sono i fili, il più chiaro per primo). Poi in *Misure del
ricamo* scegli **larghezza e altezza del ricamo** in mm, **larghezza e altezza della cella** e il
**sormonto delle righe**: colonne e righe le calcola il tool, e la maglia si rifà da sola. Le celle
sono intere, quindi il ricamo esce
della misura più vicina possibile: la riga sotto le misure dice quella vera. L'altezza segue le
proporzioni dell'immagine; se la scrivi a mano la proporzione si sblocca e l'immagine si stira.
Il **sormonto** è solo verticale: ogni riga sale dentro quella di sopra di quella percentuale
dell'altezza, e le V si infilano una nell'altra; in orizzontale le V si toccano e basta. Per
l'effetto maglia: celle più alte che larghe (per esempio 3 × 3,8 mm, sormonto 30%). Se ritocchi il disegno a mano,
cambiando le misure non si rifà più dall'immagine: c'è **Maglia dall'immagine** (in *Immagine*), che
rilegge l'immagine su tutto il ricamo. È anche il modo di lavorare **senza modulo**: se c'era un modulo,
la maglia dall'immagine lo toglie (*Annulla* lo rimette).

**L'immagine sopra un disegno già fatto.** Se il ricamo ha già un disegno (per esempio dopo aver aperto un
DST o un progetto), *Carica immagine…* la mette solo come **riferimento**: si stende sul ricamo, sotto i punti,
e misure, disegno, fili, blocchi, gruppi e passaggi restano quelli. Per rifare il disegno dall'immagine c'è
**Maglia dall'immagine**. Con la griglia vuota, invece, l'immagine crea subito la maglia come sopra.

**I colori scelti da te.** Scegli quanti fili vuoi (*Aggiungi filo*, e il cestino per toglierne) e il filo di
base. Per ogni filo, il **contagocce** (l'icona nella riga del filo, quando c'è un'immagine): sulla tela
l'immagine si vede intera, clicchi il colore che vuoi e il filo lo prende (la media di un quadratino a
piena risoluzione; Esc annulla). Poi **Maglia coi miei colori** (in *Immagine*) rilegge l'immagine con
questi fili, senza ricalcolarli: ogni V va al filo più vicino **come lo vede l'occhio** (Lab: fra blu
vicini sbaglia meno dell'RGB), e il fondo è il filo di base. **Dal chiaro allo scuro** (sotto i fili)
li mette in ordine di cucitura: la base per prima, poi dal più chiaro. Riordinare i fili (anche con la
freccia su) sposta tutto con loro, modulo compreso. **Ordine consigliato** prova gli ordini dei fili (in un processo a
parte: su un modulo grande una quarantina di secondi) e mostra i migliori, ognuno coi suoi **salti** e quanto mette lo
**scuro sotto il chiaro** (la regola: chiaro sotto, scuro sopra; un salto vale circa 4 punti di luminosità invertiti).
Il primo è il consigliato; **Usa** lo mette, **Annulla** torna indietro. Non cambia niente da solo. Conta perché ogni
filo si nasconde sotto i fili che vengono dopo: sul modulo di prova da 30 a 56 salti secondo l'ordine.

**La forma del pezzo (DXF o SVG).** In *Misure del ricamo*, **Carica forma (DXF o SVG)…**: il ricamo
prende la misura della forma (con *Larghezza reale* la scali; 0 = la misura del file) e si cuciono solo
le celle col centro **dentro il perimetro e fuori dalle aree vuote**, base compresa: fuori non si cuce
niente. Come negli altri tool, il contorno chiuso più grande è il **perimetro** e i contorni chiusi di un
altro colore dentro di lui sono **aree vuote**; sotto, una riga per colore col suo ruolo (*Perimetro*,
*Area vuota*, *ignora*) per correggere. Sulla tela il perimetro è il contorno pieno, le aree vuote
tratteggiate. È il modo di riempire una forma con un modulo: il modulo ripetuto resta quello, e il suo
percorso (fasce, passaggi a mano) si taglia alla forma, come alle copie tagliate dal bordo; dove esce e
rientra, il filo salta. La forma va e torna col file del progetto. *Togli forma* torna al rettangolo.

**Le aree di scarico.** Come nel Generatore pattern: nel file della forma disegna le aree con un colore a parte (contorni
chiusi) e, nella riga di quel colore, scegli **Area di scarico (1 passata)**. Dentro, ogni V si cuce **una volta sola**,
per tutti i fili e anche per la base; fuori restano le passate di ogni filo. L'area non ritaglia niente, e vale anche
senza perimetro. Si vede sulla tela col colore del file, a trattini fitti; sotto la forma la riga di stato dice quante
celle sono a una passata. Nella base, una riga tutta dentro l'area si cuce con una passata sola e la serpentina cambia
lato: la riga dopo parte da dove questa finisce, senza tornare indietro. In una riga solo in parte dentro, le passate
prima dell'ultima attraversano l'area nascoste sotto le V, dritte a metà altezza, e l'ultima passata le cuce. Col modulo ripetuto, le copie che toccano un'area si rifanno da sole, con le
stesse fasce e gli stessi ingressi; le altre restano il modulo. Quando il filo deve attraversare un'area già cucita, a
volte ci ripassa sopra invece di andare a vista sopra un altro colore.

**Posizione del pattern** (in *Modulo e pezzi*, con un modulo). Le frecce spostano le copie del modulo
sul pezzo di una V a destra o a sinistra, o di una riga in su o in giù: il modulo non cambia (a
differenza di *Inizio* nella vista modulo, che lo ruota). **Centra** mette il centro del modulo al
centro della forma (o del ricamo, senza forma). Sotto, di quanto è spostato, in V e in mm. Le copie e le
strisce che restano tagliate, anche a sinistra e in alto, usano il percorso del modulo tagliato; le
strisce partono dalla prima riga del modulo, quindi spostando in giù ne compare una corta in alto.

**Il punto della generazione.** In *Immagine*, *Punto*: Croce (di partenza), V (la maglia), Λ (la V
capovolta), o la sola diagonale. Uno per cella, ognuno col suo filo. Scegliendolo cambia anche il punto del pennello, così un
ritocco non mette un punto diverso dal resto. I moduli della maglia partono a V, se il punto non l'hai scelto tu. Per più dettaglio
in orizzontale si stringe la cella.

**Leggere bene l'immagine.** I colori dei fili si ricavano dall'immagine e si affinano, così un
nero resta nero anche se attorno ci sono molti grigi di bordo. Il filo che copre di più va per
**ultimo, cioè sopra**: gli altri nascondono i loro passaggi sotto di lui. La **soglia del
dettaglio** dice quanta parte di un colore di dettaglio (il nero) basta dentro una cella per farla di
quel colore: più bassa salva i tratti sottili come le lettere, 50% è la maggioranza.

**Swatch: il ritaglio.** Per provare un pezzo piccolo premi **Ritaglia** e trascina un
rettangolo sul disegno: la maglia si rifà solo su quel pezzo, con le proporzioni del pezzo, e
larghezza e altezza le regoli sotto. Il pezzo si prende dall'originale a piena risoluzione, quindi
non perde dettaglio; si può ritagliare più volte, e *Immagine intera* torna all'originale.

**I passaggi si calcolano da soli.** Il filo va da una diagonale alla successiva scegliendo la
strada più nascosta: sotto una diagonale che verrà cucita dopo (grigio tratteggiato), sopra una
già cucita (arancio, ingrossa un po' il punto), lungo un bordo di cella in vista (rosso). Oltre
*Salta oltre* diventa un salto con taglio. La barra di stato dice quanti mm di ciascun tipo.
Il **ripasso** su una diagonale già cucita costa pochissimo: il filo si sposta usando i suoi
stessi punti. **Niente passaggi orizzontali**: per cambiare riga il filo scende o sale **in
verticale, dai vertici della V**: ripassa mezza V fino alla punta, scende al centro fino alla
punta della V sotto e risale (in blu nell'anteprima). Mezza V prende un passaggio in più, ma il filo
resta dentro il punto invece di scendere sul lato fra due celle. Se quel verticale passerebbe sopra una V di un colore già cucito,
lo evita. **Niente salti**: a macchina un salto lascia un filo che attraversa gli altri colori; si
salta solo oltre *Salta oltre* (400 mm di partenza). In una zona chiusa (il bianco dentro una
lettera nera) il filo che va sopra deve attraversare il contorno una volta, e lo fa nel punto più
corto.
**Per blocchi di colore** (in *Passaggi*, acceso di partenza): il filo lavora su tre livelli,
e ognuno lo finisce prima di passare al successivo.
1. **Zone.** Il disegno di ogni colore si taglia lungo le **strisce vuote** larghe almeno 5 mm,
   come si legge l'impaginazione di un giornale: una colonna di testo, un titolo, la montagna. Una
   zona più grande di 100 mm senza strisce vuote si taglia sulla linea meno piena. Il filo finisce
   la zona e passa alla più vicina: una colonna non si cuce un po' all'inizio e un po' alla fine.
   I due valori si regolano in *Passaggi*: **Vuoto che separa** (5 mm) e **Zona massima**
   (100 mm). Più alti danno zone più grandi e meno numerose: sul giornale Dior, con 8 mm o con
   200 mm le zone passano da 37 a meno di 10 e gli articoli si fondono.
2. **Pezzi che si toccano**, dentro la zona (una parola, una lettera).
3. **Tratti di riga** (celle consecutive dello stesso colore), dentro il pezzo: finisce il tratto
   in cui si trova ed entra in uno nuovo da un'estremità, così lo percorre tutto in una volta.

**Il recinto.** Mentre il filo lavora una zona (o un gruppo), anche i suoi **passaggi** restano
dentro la zona, allargata di una cella: non scende a nascondersi sotto la zona accanto per poi
risalire. Se da dentro non c'è strada, esce. Sul titolo del Dior, fra una lettera e l'altra il
filo scendeva sotto la riga cucita dopo e risaliva (le linee rosse verso il basso); ora fa tutta la
scritta e poi si sposta sotto. Il prezzo: fra una parola e l'altra attraversa il bianco sopra 2–3 V
della base (sul titolo da 14 a 24 cm di filo in vista).
Fuori dal recinto il filo può comunque passare sopra i **propri punti già cuciti** (ripassandoli):
se una riga è stata cucita prima dei pezzi appesi sotto, per andare da un pezzo all'altro risale e
ripassa la riga, invece di attraversare il bianco. Questo vale per le zone automatiche. **Un gruppo invece è un confine**:
mentre il filo lo lavora, i passaggi restano nel suo riquadro, senza margine e senza eccezioni (esce
solo se dentro non c'è proprio strada). Così non risale e riscende fra gruppi diversi.
**E un gruppo già finito non si attraversa più**: nessun passaggio ci torna sopra, né mentre si lavora
un altro gruppo, né nel passaggio da un gruppo al successivo, né fra le celle fuori dai gruppi. Se
non c'è nessun'altra strada, come ultima risorsa sì. Il prezzo: dove prima ripassava nascosto sopra
il gruppo finito, il filo gira intorno sul bianco (sul Dior +26 mm di filo in vista in tutto; in un
caso di prova con un gruppo in mezzo fra due pezzi, da 22 a 96 mm). Quei passaggi si possono far
diventare salti con lo strumento *Salti*.

**Gruppi.** Nessuna regola automatica sa che un titolo è una cosa sola: sul giornale Dior il titolo
è largo quasi quanto la pagina, e qualsiasi zona massima lo divide (il filo lo cuciva in 6 volte).
Con lo strumento **Gruppi** della barra si trascina un rettangolo attorno: dentro, ogni colore è una
zona sola e il filo la finisce tutta prima di uscire (sul Dior: una volta sola, con gli stessi ripassi).
Fuori dai gruppi resta il taglio automatico. I gruppi si vedono in modalità Gruppi, col loro numero;
in *Passaggi* c'è la lista: passandoci sopra si evidenzia il gruppo, la freccia lo porta più su,
il cestino lo toglie, *Togli tutti* chiede conferma. **I gruppi si cuciono per primi, nell'ordine
della lista** (per ogni colore): tutto il gruppo 1, poi tutto il 2, poi il resto per vicinanza.
Imporre un ordine costa qualche ripasso in più (sul Dior, colonna e titolo: da 25,1 a 25,7–26,4 m). Se due gruppi si sovrappongono vale l'ultimo disegnato. Si salvano nel
progetto (DST e SVG) e tornano con *Carica parametri*.

**Per spostarsi** (in *Passaggi*) sceglie il compromesso fra ripassi e filo in vista. Il ripasso
lungo è quasi tutto strutturale: il filo finisce un tratto dal capo sbagliato e torna sopra la riga
appena cucita. Per ripassare meno deve prendere scorciatoie sopra gli altri colori. Sul giornale Dior
(450 mm, 3 passate, base bianca):

| Scelta | Ripassi | Filo in vista |
|---|---|---|
| *Meno in vista* (partenza) | 25,1 m | 0,90 m |
| *Equilibrio* | 20,7 m | 1,21 m |
| *Meno ripassi* | 18,8 m | 1,46 m |

In tutti e tre i casi niente salti e nessun ritorno in un pezzo lasciato a metà.

**Area di prova** (nella barra di modifica, gruppo *Area*; *Adatta* è in basso, accanto allo zoom): si disegna e si modifica **una volta sola** il ricamo
grande, poi si prova un pezzo. Premi *Area di prova* e trascina un rettangolo sul disegno: passaggi,
numeri nella barra di stato ed export (DST e SVG) valgono **solo lì**, e il file esce della misura
dell'area, pronto per uno swatch. Fuori il disegno resta, velato, e si può continuare a modificare.
Per provare un altro punto si trascina un'altra area; *Tutto il disegno* torna al ricamo intero.
Diverso da *Ritaglia* (in *Immagine*), che rifà la maglia da un pezzo della foto e perde le
modifiche a mano. L'area si salva nel progetto.

**La vista dell'ordine** (*Vista → Ordine*, nella barra): i punti si colorano nell'ordine in cui la
macchina li cuce, dall'azzurro (prima) al nero (dopo). Il cursore accanto fa vedere il ricamo solo
fino a quel punto, con il numero: trascinandolo si vede il filo lavorare. La scala colora il filo che
si sta cucendo al punto del cursore; i fili già finiti sono quasi bianchi, i punti ancora da fare in
grigio chiaro. Serve per vedere i blocchi e i gruppi: una zona lasciata a metà e ripresa dopo si
riconosce subito (due colori lontani nella stessa zona).

**L'editor del modulo** (in *Modulo e pezzi*, **Editor modulo**): una schermata a sé per fare il modulo
che si ripete, per esempio un Fair Isle o una fascia di motivi. Il titolo diventa *Modulo*; a destra **Torna al
ricamo** (lascia le modifiche fatte nell'editor; chiede conferma se hai cambiato qualcosa) e **Ripeti nel ricamo** (il
ricamo diventa il modulo ripetuto; i ritocchi fatti fuori dal modulo restano sopra). Nell'editor **i passaggi del ricamo non si calcolano**, così ogni tocco è
immediato: si vedono tornando al ricamo. Il pannello è fatto di **tre passi numerati**: si apre da solo il primo da
fare, e quelli fatti hanno il segno *Fatto* (si riaprono con un clic sul titolo).
- **1 L'immagine sotto**: *Carica immagine…* (la foto o il disegno da ricopiare: sta sotto le V come guida; si può
  anche disegnare senza) e *Opacità immagine*.
- **2 Il modulo**:
  - **Il modulo si ripete**: *In larghezza e in altezza* (il modulo di sempre) o **Solo in larghezza**: una **fascia**
    alta quanto il modulo, ripetuta solo a destra e a sinistra; sopra e sotto c'è la base, e sul pezzo la fascia si
    mette all'altezza che vuoi (vedi *La fascia sul pezzo* più sotto). Nella fascia l'editor mostra le copie solo ai
    lati, così un modulo alto si disegna grande.
  - La **cella** (larghezza, altezza, sormonto).
  - **Trova da solo** (qualche secondo): il tool trova il motivo che si ripete e aggancia l'immagine alla griglia.
    **Il disegno non lo tocca**: un modulo ancora vuoto prende i colori dei fili dall'immagine (la base è il più
    diffuso), uno già disegnato cambia solo misura. Per la fascia cerca la ripetizione solo in larghezza e **toglie le
    righe di sola base** sopra e sotto. Se il motivo è fatto di copie uguali, il modulo è una copia sola; i **colori
    finti** (un colore fatto quasi solo di V isolate lungo i bordi: la sfumatura fra due colori) vengono tolti.
  - Oppure **Scegli sull'immagine** (lo strumento *Scegli modulo*): la tela mostra l'immagine intera, trascina un
    riquadro intorno a una ripetizione (per una fascia: dalla prima all'ultima riga del disegno, largo una
    ripetizione). Il riquadro si **aggancia alle V** dell'immagine e il modulo prende quelle colonne e righe; il pezzo
    fuori resta velato. **Esc** torna al pennello.
  - *Colori dall'immagine* propone i fili dal pezzo d'immagine del modulo. *Colonne* e *Righe del modulo*: cambiandole
    il modulo si allarga o si accorcia e quello che hai disegnato resta.
  - **Aggancio fine e grandezza** (si apre col clic): quanti pixel è *una V* e *una riga* nell'immagine e dove comincia
    il modulo (*Inizio x, y*); si regola anche con lo strumento **Sposta immagine** (tasto M), trascinando l'immagine
    sotto la griglia. **Ingrandisci** (%, poi *Applica*) allarga tutto insieme: celle, immagine e disegno, coi passaggi
    uguali; il ricamo cresce della stessa percentuale con le stesse copie. *Torna al ricamo* annulla anche questo.
    **Larghezza reale** (mm) + **Misura il modulo**: scrivi quanto è largo il modulo vero (tutte le sue V in larghezza) e
    il tool ingrandisce della percentuale giusta (le V prendono quella larghezza, alte in proporzione). Serve perché la
    grandezza delle V viene dai campi della cella, non dall'immagine: un'immagine inserita alla misura giusta non dà da
    sola la misura alle V. Poi, se il pezzo ha un'altra misura, rimetti Larghezza/Altezza del ricamo (*Misure del ricamo*).
    **Rifai la griglia** (accanto): il contrario. Le V restano come sono (es. 3,8 × 5 mm) e il modulo diventa largo
    quanto quello vero con **più V** (alto come l'immagine, in proporzione): 120 mm con V da 3,8 → 32 V. L'immagine
    resta sotto tutta la griglia nuova; il disegno di prima si perde (chiede conferma; Annulla lo rimette) e lo rifai
    sopra l'immagine, o parti da *Ricopia il disegno*.
- **3 Disegna**: scegli il filo e disegna col **Pennello** sul modulo al centro: ogni V vale in tutte le copie.
  **Salva modulo…** lo mette in un file a sé (vedi sotto). **Ricopia il disegno** riempie il modulo coi colori
  dell'immagine, V per V: quello che hai disegnato si perde (chiede conferma; *Annulla* lo rimette).
- **Fili**: gli stessi del ricamo; la *Base* (il filo che riempie tutto sotto) si sceglie lì.
- Sulla tela: il modulo al centro con le copie vicine, l'immagine sopra la base e **sotto** i fili
  disegnati (*Vista → Immagine*), la griglia. I tratti hanno un bordo di contrasto (scuro sotto i fili
  chiari, chiaro sotto gli scuri), così si leggono su qualunque immagine. Pennello, riempi e gomma cambiano il modulo; le frecce
  di *Inizio* e *Giunture sulla base* come nella vista Modulo (per la fascia solo di lato).

**La fascia sul pezzo.** Con un modulo *Solo in larghezza*, il ricamo è la base su tutto il pezzo (cucita intera, in
un solo stop, dall'alto in basso) e la fascia ripetuta in larghezza a un'altezza. Sulla tela due linee tratteggiate
dicono dove comincia e dove finisce. In *Modulo e pezzi*, sotto *Posizione del pattern*: **Margine sopra** e
**Margine sotto** in mm, dal punto più alto e più basso della forma (o del ricamo, senza forma). Scrivi un margine: la
fascia si sposta a righe intere e l'altro segue. Le frecce su e giù la spostano di una riga, **Centra** la mette al
centro. Caricando una forma, la fascia va da sola al centro del pezzo. Dove la forma taglia la fascia (ai lati, in una
scollatura) le copie sono tagliate come sempre, e i fili del disegno saltano col taglio.

**La base sulla scollatura.** Dove la forma spezza le righe (una scollatura) la base non passa sopra il vuoto: cuce
prima tutta una spalla, poi va all'altra con un'**impuntura** che resta dentro la forma, dove la base non è ancora
cucita (così poi la copre), cuce l'altra spalla e poi le righe intere sotto. Sempre in un solo stop, senza salti. Vale
per ogni base intera dentro una forma, con o senza fascia, e anche nel ricamo libero o copia per copia.

Se in cima la forma ha due parti (due punte, due spalle), la base cuce **tutta una parte**, dall'alto fin dove si unisce
al resto, compresi i pezzetti di lato che la raggiungono; poi tutta l'altra; poi il **corpo**, dove le due parti si
uniscono. Ognuna sempre dall'alto in basso. Comincia la parte che arriva più in alto; a pari altezza, quella a sinistra.

**La base riga per riga.** Ogni riga di V della base si cuce tante volte quante sono le passate del suo filo, mai una di
più: con 3 passate va avanti, indietro e avanti, poi scende dall'angolo alla riga sotto. Se la riga sotto comincia più in
là, il filo ci arriva con un passaggio nascosto sotto le V di quella riga (si disegna dritto, a metà delle V); se in
mezzo c'è il vuoto della forma, salta.

**Il modulo in un file a sé** (in *Modulo e pezzi*). **Salva modulo…** scrive un file `.json` col modulo (anche la fascia),
i suoi fili, la base e la misura della cella; non la posizione sul pezzo, che si sceglie in ogni pezzo. **Carica
modulo…** mette sul pezzo aperto un modulo salvato, o quello di un DST o SVG fatto qui: le misure del ricamo e la forma
restano, la cella diventa quella del modulo (così resta degli stessi mm), una fascia va al centro del pezzo. *Annulla*
torna a prima. Così lo stesso modulo va su più pezzi (davanti, dietro, manica) coi margini che servono a ognuno.

**Il percorso del modulo** (nell'editor). Ogni tratto di pennello o riempimento è un **pezzo**, numerato
nell'ordine in cui lo disegni, e il filo cuce i pezzi di ogni colore in quell'ordine (la gomma toglie
le V dai pezzi). Il filo **entra sul lato sinistro** del modulo all'altezza dove hai cominciato il suo
primo pezzo, e **finisce sul lato destro alla stessa altezza**: è l'ingresso della copia accanto, così
le copie si concatenano senza passaggi in mezzo. Per il filo scelto (in *Filo* nella barra) la tela
mostra un **punto pieno** all'ingresso e un **anello** dove deve finire; i **numeri dei pezzi** si
accendono con *Vista → Numeri pezzi* (con *Ordine pezzi* si vedono sempre). Segni e numeri hanno
una misura fissa sullo schermo: non coprono il disegno a nessuno zoom;
i passaggi del modulo si vedono subito (si calcolano sul modulo solo). Nella barra di stato: il filo
in vista per modulo. Per cambiare l'ordine: strumento **Ordine pezzi**, poi clicca i pezzi nell'ordine
in cui vuoi cucirli (il primo clic è il primo pezzo; cambiando filo si ricomincia da 1).

**Le fasce** (la sequenza nel ricamo). Ogni filo si cuce **a fasce orizzontali**: le righe del modulo
dove il filo compare, a gruppi separati da righe vuote (automatiche). La base è un solo stop pieno, prima di tutto
(o, con *Base in un solo stop* spento, la base della striscia); poi, per ogni striscia, filo per filo (dal chiaro allo scuro) le sue fasce **dall'alto**, **a serpentina**: la prima
da sinistra a destra lungo tutte le copie della striscia, la seconda da destra a sinistra, e così via.
Poi lo stop del filo dopo. Il percorso di una fascia si calcola sul modulo e si ripete identico in ogni
copia. Una fascia che passa da una copia all'altra (al più 4 V di vuoto attraverso la giuntura) **entra
da un bordo del modulo ed esce dall'altro alla stessa altezza**, sulla riga dove il disegno è più vicino a
tutti e due i bordi: l'uscita di una copia è proprio l'ingresso della copia accanto. Una fascia di motivi
isolati **entra dal lato da cui arrivi ed esce dal lato verso la copia dopo** (a sinistra e a destra
all'andata): il tool prova alcuni ingressi e alcune uscite sui due lati (in cima, in fondo, a metà) e
tiene la coppia che costa meno fra ripassi, filo in vista e lunghezza del salto alla copia accanto; poi
**salta** alla copia accanto: un salto corto. Se un motivo è un anello o ha dei rami, uscire dal lato
può costare ripassi: allora esce dove finisce da solo. **Andata e ritorno**: una fascia che continua da
una copia all'altra, se dentro il modulo dovrebbe tornare indietro e ripassare sopra quello che ha già
cucito (per esempio una fila di V con sotto un'onda), si cuce in **due passate lungo tutta la striscia**:
le righe di sopra all'andata e quelle di sotto al ritorno (o viceversa), ognuna sempre in avanti. Il tool
lo fa da solo quando costa chiaramente meno; la serpentina continua dalla passata dopo. Allo stesso modo,
se una fascia in un verso ha filo in vista e nell'altro no, la cuce nel verso migliore (fra una fascia e
l'altra si salta comunque). Si salta anche fra una fascia e la successiva. È un salto semplice,
senza taglio (il disegno si stacca e riparte), da pulire poi a mano se serve. Dentro la fascia l'ordine
lo decide il tool **per forme**: le V del filo che si toccano (anche in diagonale) sono una forma, e ogni
forma si cuce intera prima di passare alla successiva, nel verso della fascia (l'ordine dei pezzi vale
solo per i fili che metti in ordine a mano con *Ordine pezzi*). Sulla tela, per ogni fascia del filo
scelto, il **punto pieno** è l'ingresso e l'**anello** l'uscita; il collegamento verso la copia accanto si
vede come passaggio o come salto tratteggiato. **Le copie tagliate dal bordo** (a destra, se il
ricamo non è un numero intero di moduli, e la striscia in fondo) usano **lo stesso percorso del modulo,
tagliato al bordo**: si cuce quello che sta dentro, nello stesso ordine e coi passaggi ridisegnati e i
salti del modulo; dove il percorso usciva dal bordo e rientrava, il filo salta. Così cambiando le misure
del ricamo i passaggi restano quelli del modulo.

Le fasce si cambiano con lo strumento **Fasce** (nell'editor): a sinistra del modulo una barra per
fascia del filo scelto, col numero e il verso (→ da sinistra, ← da destra); piena = unita fra le copie,
tratteggiata = salti fra le copie; sul modulo i confini tratteggiati e, su ogni forma del filo, il
numero della sua fascia. **Clic su una V del filo**: tutta la sua forma (le V che si toccano, anche in
diagonale) passa alla fascia sotto; **Maiusc+clic**: alla fascia sopra. Serve quando due parti del
disegno condividono righe e un confine orizzontale non le separa. La forma spostata resta con quella
fascia anche se poi aggiungi, togli o sposti dei confini, e resta intera anche se un confine nuovo la
attraversa. **Clic su un punto della riga senza
V del filo**: lì comincia una fascia nuova. **Clic su un confine**: lo togli e le due fasce si uniscono. **Trascina un confine**
per spostarlo. Quando cucirla in due passate costa meno, il tool divide da solo una fascia in **andata e ritorno**: le righe sopra all'andata, quelle sotto al ritorno. Nella barra sono due fasce, ma fra loro non c'è un confine: c'è una **linea a puntini**. **Clic sulla linea a puntini**: la fascia resta una passata sola (si salva nel modulo; Annulla la ridivide). Ai lati del ricamo, finita una fascia, il filo va all'inizio della fascia dopo **con un passaggio, non con un salto**. Lo stesso vale dove il percorso esce da una copia tagliata dal bordo e ci rientra. Il passaggio va sotto le V che si cuciono dopo e può ripassare le gambe del filo appena cucite. Se l'unica strada passa sopra la base già cucita, coi passaggi **Mai in vista** resta il salto; senza, il filo passa in vista. Questi passaggi ai lati il modulo non li ha: si ridisegnano **sul ricamo**, con **Ridisegna passaggio**, come in un ricamo senza modulo. Gli altri passaggi, sul ricamo, rimandano all'editor del modulo. **Fasce automatiche** rimette quelle del tool per il filo scelto (anche le forme spostate tornano al
loro posto). Nella barra di stato:
quante fasce ha il filo scelto e quante con salti. Una fascia sola per filo è il vecchio percorso del
modulo intero. Tutto questo vale finché il ricamo è proprio il modulo ripetuto (senza ritocchi su una
copia sola, senza gruppi a mano e senza area di prova); altrimenti si torna al copia per copia.

**I passaggi a mano** (nell'editor). Due strumenti lavorano sui passaggi del modulo al centro, e quello
che fai vale in ogni copia. **Salti** (T): un clic su un passaggio lo trasforma in salto (la macchina
taglia il filo); un altro clic lo rimette. **Ridisegna passaggio**: un clic sceglie il passaggio: i suoi capi
sono due anelli, i punti da cui passa sono **pallini pieni**. **Trascina un pallino** (sopra un pallino il
mouse diventa la mano): sta **esattamente dove lo lasci** (non si aggancia alla griglia) e il passaggio lo segue
mentre lo sposti. **Clic sulla
linea del passaggio** = un pallino nuovo lì, che trascini subito; **doppio clic** o **clic destro su un pallino** = lo togli.
**Il punto di unione**: in una fascia unita fra le copie, il capo del passaggio sul bordo del modulo è pieno: lì il filo
passa da una copia all'altra (l'uscita di una copia è l'ingresso della copia accanto). **Trascinalo su o giù**: la
fascia entra a quell'altezza da un lato ed esce alla stessa altezza dall'altro, e i pallini del passaggio vanno con
lui. Il percorso si rifà quando lasci il mouse. Un capo su una V resta dov'è. Fra un
pallino e l'altro il filo va **dritto**, a punti di impuntura: dove lo vuoi nascosto, metti i pallini sotto le V (il
tratto è «nascosto» se tutte le celle che attraversa hanno punti ancora da cucire, altrimenti «in vista»). I punti
cuciti e il resto del percorso non cambiano. Mentre trascini si muovono il pallino e una linea tratteggiata; il
passaggio vero si rifà quando lasci il mouse, subito (cambiano solo i tratti di quel passaggio); i conti del filo in
vista e nascosto si aggiornano da soli quando ti fermi per un momento.
**Invio** o **Spazio** (o un clic fuori dai passaggi) = fatto, e il clic dopo ne sceglie un altro senza cambiare
strumento; **Esc** = com'era prima di sceglierlo; **Canc** = di nuovo automatico. Le linee dei passaggi sono sempre
unite, anche col sormonto: ogni tratto parte da dove è finito il precedente, come nel DST. Se cambi l'ordine dei pezzi o
ridisegni, un passaggio forzato che non esiste più resta inattivo finché il filo non torna a
collegare gli stessi due vertici.

**Ridisegna passaggio anche senza editor.** Sul ricamo libero (senza modulo, o con gruppi, blocchi o area
di prova) lo strumento è nella barra: funziona allo stesso modo, sul passaggio che clicchi, e vale solo
lì. Si salva nel progetto e si annulla con Annulla. Se il ricamo è proprio il modulo ripetuto, i
passaggi sono quelli del modulo: la barra di stato ti manda all'editor.

Senza editor, nel ricamo con un modulo, **Su tutte le copie** (nella barra) fa valere pennello, riempi e
gomma in ogni copia e nel modulo. Il modulo, con il suo aggancio all'immagine, si salva nel progetto.

**I ritocchi fuori dal modulo.** Con *Su tutte le copie* spento, quello che cambi sul ricamo (pennello, riempi,
gomma, Modifica, Timbro) vale solo lì: è un **ritocco**, e il modulo non cambia. Le zone ritoccate si vedono
(una linea blu sottile intorno) col mouse sopra *Ripristina*, o sempre con *Vista → Ritocchi* (spento di partenza). I ritocchi restano anche se poi cambi il modulo (lì vince il ritocco), passi alla vista Modulo o premi
*Ripeti nel ricamo*, e si salvano nel progetto. **Ripristina** (accanto a *Su tutte le copie*, col numero dei
ritocchi) li toglie tutti; con **Modifica** e una selezione diventa *Ripristina la selezione* e toglie solo quelli
dentro. I passaggi restano quelli del modulo: solo le copie ritoccate si ricalcolano, con le stesse fasce.
L'immagine sotto la griglia (*Altro → Opacità*) si disegna dall'originale (prima era la copia ridotta a
600 px usata per leggere i colori, e si vedeva sgranata).

**La vista Modulo** (gruppo *Modulo* nella barra: *Ricamo | Modulo*): la tela mostra un modulo solo, al
centro e contornato, con le 8 copie vicine intorno un po' velate, così si vedono le giunture. Lì
pennello, riempi e gomma cambiano il modulo, e quindi tutto il ricamo (*Su tutte le copie* resta
acceso). Gruppi e Area di prova non valgono. Il
gruppo *Inizio* sposta l'inizio del modulo: le frecce di una V alla volta (il disegno scorre in quella
direzione); **Giunture sulla base** lo sposta da solo perché i bordi del modulo taglino meno motivi
possibile (nella barra di stato: quante V di disegno tagliano ancora le due giunture). Spostare
l'inizio cambia anche come il motivo cade sui bordi del ricamo.

**I passaggi del modulo.** Con un modulo, ogni striscia si cuce **copia per copia**, da sinistra a
destra (se hai disegnato gruppi tuoi, valgono quelli). Dopo le prime 2-3 copie il motore ripete da solo
lo stesso giro in ogni copia, fino all'ultima che tocca il bordo. A volte le copie si alternano fra due
giri, come una serpentina: un verso e poi l'altro. Sul Fair Isle costa l'8% di filo in vista in più
della striscia libera. In **vista Modulo** al centro si vedono i passaggi di una copia «a regime» (la
terza della prima striscia, se ce ne sono almeno 4) e lì con lo strumento **Salti** si decide: un salto
messo sul modulo vale in **tutte le copie**. Anche nel *Ricamo*, con *Su tutte le copie* acceso, un
salto vale in ogni copia. Se le copie si alternano, il salto si applica solo dove quel passaggio c'è,
cioè una copia sì e una no.

**Strisce** (in *Passaggi*): il ricamo si fa a strisce orizzontali di *Strisce* righe. Ogni striscia
ha i suoi colori, e i passaggi non escono dalla striscia; poi si scende alla striscia
dopo e si ricomincia. Serve al **registro**: con i ritiri della macchina, cucendo tutto un colore e poi
tutto un altro le parti non tornano più a posto. Nel DST gli stop si ripetono per ogni striscia
(nella barra di stato: quante strisce e quanti stop). *Ritiro fra strisce* sposta ogni striscia nel
file esportato (la seconda di 1 volta il valore, la terza di 2…): positivo le allontana, negativo le
avvicina. L'anteprima mostra il disegno com'è, senza lo spostamento. 0 righe = tutto insieme.
**Base in un solo stop** (acceso di partenza): la base si cuce una volta sola, piena su tutto il ricamo,
come primo stop, e poi vengono le strisce degli altri fili; la base non si sposta col ritiro. La base unica si cuce
sempre **dall'alto in basso**, riga per riga a serpentina: ogni riga di V di filato, poi si scende all'angolo. Spento:
ogni striscia ha la sua base, prima dei suoi colori.

**Mai passaggi in vista** (acceso di partenza, anche aprendo un file di prima; in *Passaggi*, e come **Mai in vista** nella barra sopra la tela, anche nell'editor del modulo). I salti si vedono come linee scure tratteggiate. Il filo va da un
punto all'altro solo **nascosto**: sotto i punti ancora da cucire, suoi o dei fili che vengono dopo, sopra i suoi punti
già cuciti, o in verticale al centro delle V che lo coprono. Dove una strada così non c'è, **salta** (col taglio). Nel
modulo vale anche fra le copie: un motivo staccato si unisce alla copia accanto se ci si arriva nascosti, altrimenti
salta. I passaggi ridisegnati a mano restano come li hai disegnati, anche se vanno in vista. **Togliere un salto del
tool**: con **Ridisegna passaggio** clicca il salto (la linea a puntini) e metti un pallino: diventa un passaggio
disegnato da te, dritto da un pallino all'altro; **Canc** lo rimette salto. (I salti messi a mano con *Salti* si
tolgono con *Salti*, cliccandoli di nuovo.) Fra una copia e l'altra del modulo il salto non si ridisegna. Spento: come prima, un
passaggio in vista se costa meno del salto.

**Salti corti** (acceso di partenza, anche aprendo un file di prima; in *Passaggi*; vale nel modulo). Coi passaggi
mai in vista il filo lavora a **blocchi**: le V che raggiunge senza uscire allo scoperto. Da un blocco all'altro salta.
Acceso, ogni blocco **entra nel punto più vicino a dove è finito il blocco prima** e, finite le sue V, fa un
**passaggio nascosto** (sotto le V ancora da cucire, o in ripasso sulle sue) fino al punto **più vicino al blocco dopo**:
di lì il salto è corto. Si tiene solo se i salti si accorciano, non aumentano e non compare niente in vista. Sul modulo
di prova: salti 777 → 568 mm in tutto, ripassi +16%.

**Prima il passaggio, poi le V** (acceso di partenza; in *Passaggi*; vale con *Mai passaggi in vista*). Un passaggio in verticale fra le V si vede se
le V lì intorno sono già cucite: il filo ci corre sopra, accanto alle V. Si nasconde solo se le V vengono **dopo** e lo
coprono. Acceso, il percorso di ogni filo di V si cerca anche **dalla fine**: dove il filo deve passare, ci passa
prima, sotto le V che cucirà dopo, invece di cucirle e poi tornare in verticale sopra di loro. Per ogni filo il tool
tiene il verso che passa meno sopra le V già fatte, se non aggiunge salti né filo in vista. Un verticale sopra V già
cucite ora costa come un passaggio in vista: il filo preferisce ripassare le gambe delle V. Più filo nascosto sotto le V,
meno ripassi. Sul ricamo di prova: verticali sopra V già cucite 4,0 → 1,9 m, salti 92 → 83, ripassi 5,9 → 2,0 m,
passaggi nascosti 7,4 → 19,4 m.

**Ottimizza l'ordine dei passaggi** (spento di partenza; in *Passaggi*, sotto *Taglio a ogni salto*). Il tool
sceglie il pezzo dopo un passo alla volta, e a volte lascia indietro qualcosa (le croci di una finestra, un dente di
muro) per tornarci alla fine con un giro lungo. Acceso, rilegge il percorso di ogni filo e sposta questi pezzi nel
momento in cui l'ago passava lì vicino: meno filo di passaggio, meno punti, niente in vista o salti in più. **Il
disegno non cambia.** È lento (sul retro delle Alpi, 150 × 168 V, circa 20 secondi): accendilo quando il disegno è
finito, prima di esportare. Si salva nel progetto. Anche senza, un'isola piccola dello stesso colore (fino a 120
diagonali) vicina al pezzo che si sta cucendo si fa subito, se ci si arriva quasi gratis, e poi si torna al pezzo.

**Il numero giusto di passate** (sempre). Contando i punti e i ripassi del filo, una diagonale può avere più passate di
quelle chieste (per esempio 5 invece di 3). Dove il filo va e torna subito sulla stessa diagonale e lì le passate sono
almeno due in più, quel va-e-torna si toglie: la diagonale torna al numero giusto, il filo resta continuo, i punti
sviluppati calano. Una sola passata in più (4 invece di 3) resta: toglierla farebbe finire il filo dall'altra parte
della diagonale.

**Passaggi nascosti dritti** (acceso di partenza, anche aprendo un file di prima; in *Macchina*). Un passaggio
nascosto che corre lungo una riga, sotto le V di un filo che lo copre dopo, di solito segue le gambe di quelle V: uno zig
zag. Acceso, diventa una **linea dritta a impuntura a metà altezza della riga**, coi punti al **centro di ogni V** che
passa sopra; la **prima e l'ultima V restano a V**, perché il passaggio non si veda dove esce. Valgono solo le corse
orizzontali (almeno sei mezze V di fila, nella stessa riga e nello stesso verso); il resto non cambia. Cambia
solo come si cuce il passaggio (anteprima, SVG, DST, punti sviluppati), non il percorso. Si salva nel progetto.

**Stop accesi e spenti.** Nella riga di ogni filo, **Vedi** accende o spegne quello stop
nell'anteprima (punti e passaggi), per guardare un colore alla volta. Uno stop spento **non va
nell'export** (DST e SVG): i passaggi degli altri fili si ricalcolano come se non ci fosse.

**Le passate sono per filo**: nella riga di ogni filo c'è il suo numero (*pass*) (per esempio la base a 3 e
il colore sopra a 5). Con più passate si sceglie **come** farle. **Automatico** (la partenza) lo decide
filo per filo dal numero di passate: dispari sulla stessa V, pari lungo la riga; così ogni stop può avere
le sue passate (per esempio la base a 2, lungo la riga, e i colori a 3, sulla stessa V). Oppure tutti i
fili allo stesso modo. *Tutte sulla stessa V*: avanti,
indietro, avanti sugli stessi fori e poi la V dopo, come il punto triplo delle macchine. Con passate
**dispari** ogni V finisce nell'angolo dove comincia la successiva, e la riga si cuce di filato. *Lungo
la riga*: ogni passata è un pezzo a sé, la riga si fa all'andata e si ripassa al ritorno; conviene
con passate **pari**. *Direzione fissa* obbliga «\» dall'alto e «/» dal basso.

**Salvare e riaprire.** Aggiornando la pagina si riparte **sempre puliti**: il tool non tiene
niente in memoria. Per riprendere un lavoro, SVG e DST esportati da qui portano dentro tutti i
valori e il disegno: **Apri progetto o DST…**, in *Immagine*, li rimette com'erano. Apre anche
i progetti `.json` della vecchia app ThreadRoute. L'immagine di partenza non è nel file: se vuoi
rifare la maglia, ricaricala.

**Un pezzo da un altro progetto (il timbro).** In *Modulo e pezzi*, **Inserisci un pezzo da DST o SVG…**
apre un altro progetto fatto qui senza toccare quello aperto. Nella finestra trascini un riquadro attorno alla parte
che ti serve (senza riquadro si prende tutto il ricamo); **Porta anche il fondo** spento (di partenza) lascia fuori le
celle del colore di base del pezzo, così non copre il tuo disegno. Per ogni filo del pezzo scegli dove va: il tool
propone il filo del progetto con lo stesso colore (o il più vicino); **Aggiungi come filo nuovo** lo mette in fondo
alla tavolozza. **Prendi il pezzo**: si accende lo strumento **Timbro** e il pezzo segue il mouse, mezzo trasparente,
col riquadro tratteggiato; un clic lo posa (anche più volte), le **frecce** lo spostano di una V, **X** lo mette a
specchio, **Y** sottosopra (le diagonali e le V girano con lui), **Invio** lo posa dov'è, **Esc** finisce (il pezzo
resta pronto nel pulsante Timbro). **Annulla** toglie l'ultimo pezzo posato. Se il pezzo ha una V di misura diversa,
si riporta alle stesse misure in mm (la finestra lo dice): il disegno si deforma un po' e va ritoccato. Del pezzo
si prendono solo i punti: gruppi, blocchi, salti e passaggi ridisegnati no.

## Punto maglia (`punto-maglia`)

**A cosa serve.** Disegni i tratti di un logo a mano — la **linea centrale** di ogni tratto — e il tool li trasforma in un **cordoncino a maglia**: le V girano morbide lungo le curve, come un logo lavorato a maglia (il riferimento è il logo Dior a maglia). Non lavora su una griglia di celle come il Punto croce: ogni tratto segue la sua curva.

**Com'è fatto il cordoncino.** Ogni tratto ha un **centro rialzato** e una **mezza catena per lato**. La V è larga 2,5 mm e alta 3,5 mm, con una riga ogni 2,5 mm. Il disegno si proporziona alla V, non il contrario. Il centro può essere da **1**, **1,5** o **2** colonne di V. Ordine di cucitura: lato A in giù, ritorno su per il centro (poi coperto), lato B in giù, centro dal basso verso l'alto, sopra i lati. Le gambe del centro si cuciono 4 volte e quelle dei lati 2. **Ogni gamba e ogni passaggio è un punto solo**: nelle curve le gambe si allungano o si accorciano, ma non si spezzano mai.

**Come si usa.**
1. **Immagine di riferimento** — carica la foto o il disegno da ricalcare e scrivi la sua **Larghezza** vera in mm. L'**Opacità** la schiarisce sotto il disegno, **Mostra** la nasconde e **Togli** la toglie.
2. **Disegno** — scegli lo strumento:
   - **Nuovo tratto**: fai clic per mettere i punti della linea centrale. La curva passa morbida per tutti i punti. **Invio** o doppio clic finisce il tratto, **Esc** lo annulla.
   - **Modifica**: trascina un punto per spostarlo, fai clic su un tratto per sceglierlo. **Canc** toglie il punto scelto. Per spostare la vista trascina lo sfondo, oppure tieni **Spazio** mentre trascini.
   - **Aggiungi punto**: fai clic vicino al tratto scelto e il punto si aggiunge dove passa la curva.
   - **Cerchio**: premi sul centro e trascina fino al raggio. Il cerchio è preciso, non disegnato a mano. Il punto dove lasci il mouse (quadratino) è dove comincia la cucitura. Il raggio si corregge dal campo **Raggio del cerchio**; trascinando la croce al centro si sposta tutto il cerchio.
   - **Punti nuovi: Morbidi / Ad angolo**: come in Illustrator, un punto morbido fa passare la curva, un punto ad angolo fa uno spigolo, e fra due punti ad angolo la linea è dritta. **Alt+clic** mette l'altro tipo. Su un punto già messo, **Alt+clic** o doppio clic lo cambia, oppure c'è la casella **Punto scelto ad angolo**. Il punto ad angolo si vede come un rombo.
   - **Punti di ricamo**: fa vedere i punti di ricamo del tratto scelto, uno per buco. Trascinandone uno lo sposti a mano: tutte le passate che passano da quel buco si spostano insieme. I punti spostati diventano rossi. Valgono finché il cordoncino del tratto non cambia: se sposti la linea o cambi un parametro, il tool avvisa che i ritocchi non valgono più (con **Annulla** tornano). **Togli i ritocchi** li cancella.
   - **Togliere un punto della linea**: in **Modifica** fai clic sul punto e premi **Canc**, oppure usa **Elimina il punto scelto** nel pannello. Un tratto resta di almeno due punti.
   - **Togliere un punto di ricamo**: in **Punti di ricamo** fai clic sul punto (si ingrandisce) e premi **Canc**, oppure usa **Togli il punto di ricamo scelto**. Il filo non passa più da quel buco, con tutte le sue passate; le gambe vicine si allungano fino al buco dopo.
   - **Annulla** (o Ctrl+Z) torna indietro di un passo. **Esempio** carica una «D», una «o» a cerchio, una «i» che si stringe ai capi e una «z» ad angoli.
3. **Tratti** — la lista è anche l'**ordine di cucitura**. Un tratto più in basso nella lista si cuce dopo e **sta sopra** negli incroci: al tratto sotto si tolgono le **righe intere** di V dove passa quello sopra, e il filo salta il buco con un passaggio solo, coperto dal tratto sopra. Con le frecce cambi l'ordine. Per il tratto scelto decidi:
   - **Centro**: 1, 1,5 o 2 colonne.
   - **Punte delle V**: avanti = verso l'ultimo punto disegnato.
   - **Si comincia da**: il capo (il primo punto, disegnato col quadratino) o la coda. In un tratto chiuso disegnato a mano, scegli un punto e premi **Comincia da questo punto**. Nel cerchio si comincia dal quadratino: trascinalo dove vuoi.
   - **Finisce**: **Dove comincia** è l'ordine del campione (lato A in giù, ritorno, lato B in giù, centro in su): il tratto finisce vicino a dove è cominciato. **All'altro capo**: lato A in giù, lato B in su, centro in giù, senza ritorno; il tratto finisce all'altro capo.
   - **Mezza colonna**: solo col centro 1,5, da che parte stanno le mezze V.
   - **Tratto chiuso**: per un anello disegnato a mano.
   - **Al capo / Alla coda si stringe a**: il tratto si assottiglia verso il capo o la coda, fino a 1, 1,5 o 2 colonne. Nel campo mm scrivi a che distanza dal capo comincia a stringersi. Passa a mezza colonna per volta, in tratti uguali: per esempio, da 2 a 1 su 10 mm fa 5 mm a 1,5 e gli ultimi 5 a 1. **No** = non si stringe. **Secco** salta i passi: negli ultimi mm il tratto è tutto alla nuova larghezza (per esempio la «i» che finisce con una base da 2).
   - **Passate del centro**: 2 alleggerisce un pezzo piccolo, 4 è quella del campione.
   - **Lato verso il centro** (solo cerchi): nei cerchi piccoli la mezza catena dalla parte del centro non ci sta, e in automatico si toglie. Puoi anche tenerla o toglierla tu.
4. **Cordoncino** — le misure della V, il passo, il rientro dei lati sotto il centro, le passate (quelle del centro sono sempre pari) e il **Margine negli incroci**.

**Che cosa vedi.** Con **Schema a colori** i lati sono in ocra e il centro in blu; spento, il filo è tutto di un colore. **Mostra l’ordine** fa vedere come si cuce l'oggetto. Il cerchio verde col numero è dove comincia ogni tratto, il quadratino dove finisce. Il tratteggio verde è il salto, col taglio, al tratto successivo. «inizio» e «fine» segnano il primo e l'ultimo punto di tutto il ricamo. Fra una lettera e l'altra il filo si taglia sempre: i tratti non sono collegati. Nei tratti con i punti ad angolo, ogni pezzo dritto ha le sue V: nessuna V sta a cavallo di uno spigolo. **Mostra i passaggi** aggiunge in rosso i passaggi fra una gamba e l'altra. **Mostra le linee** fa vedere le linee centrali; quella del tratto scelto si vede sempre. Nella lista, accanto a ogni tratto, ci sono i suoi punti e quante righe ha perso sotto gli incroci; in basso c'è il totale dei punti. Se un tratto è più corto di una V, o se un passaggio sotto un incrocio supera i 12,1 mm (oltre quella misura il DST lo spezzerebbe), il tool lo segnala in basso.

**Esportazione.** Il **DST** usa un ago solo: un tratto dopo l'altro nell'ordine della lista, con un taglio fra un tratto e il successivo. L'**SVG** contiene il filo e le linee centrali. Tutti e due si riaprono con **Apri progetto…**, che rimette tratti e parametri. L'immagine di riferimento non viene salvata nel file: va ricaricata.

---

## Punto lino (`punto-lino`)

**A cosa serve.** Riempie un pezzo con una griglia di impunture orizzontali e verticali a più colori, cucite in sequenza non lineare: sembra un **tessuto di fili intrecciati**. Ogni riga e ogni colonna si cuce **una volta sola**; a quale colore e a quale passata tocca è a caso (o regolare, se vuoi).

**Come si usa.**
1. **Cartamodello** — carica un **DXF o SVG**, oppure **Prendi la selezione da Stilista**, oppure **Cartamodello demo**. Senza file si riempie un **pannello a misure**. **Togli il cartamodello** torna al pannello.
2. **Area da riempire** — per ogni colore del disegno scegli **Perimetro / sagoma** o **Area vuota**. Un contorno dello stesso colore dentro il perimetro è un buco. Le aree vuote valgono anche senza perimetro: allora si riempie il pannello, centrato sul disegno. Le misure del pannello contano solo quando non c'è un perimetro.
3. **Griglia** — la **distanza fra le righe** e **fra le colonne** è la densità. Si allarga di poco perché la griglia chiuda pari: la prima e l'ultima linea stanno sul bordo.
4. **Punto** — **lunghezza del punto** (ogni linea si divide in punti uguali vicini a questa misura), **differenza fra le passate** (ogni passata ha un punto un po' più lungo o più corto, così i fori non si allineano), **punto minimo** (vale anche nel DST) e la **fermatura** a inizio e fine colore. **Fili uno sopra l'altro sul bordo** (di serie 2) e **spostamento massimo dal contorno** (di serie 1 mm): quando su un pezzo di contorno sono già passati 2 fili, il passaggio dopo va su una **corsia** 0,4 mm più fuori, poi 0,8, mai oltre lo spostamento; attorno a un'area vuota si va dentro il vuoto. Le righe arrivano fino alla corsia. Serve perché dal terzo filo uno sopra l'altro il filo non scorre più e si rompe. `0` = tutto sul contorno, come prima. Se le corsie non bastano la barra di stato lo dice: allarga lo spostamento, o abbassa colori, ripetizioni o alternanze. Un progetto salvato prima delle corsie si riapre con tutto sul contorno.
5. **Colori** — **quanti** sono, di che tinta, in che ordine (frecce) e con che **quota**: con 70 e 30 il primo prende il 70% delle righe e delle colonne. **Ripeti la sequenza dei colori**: con 2, rosso, blu, verde diventa rosso, blu, verde, rosso, blu, verde. Le passate si **dividono** la griglia: ripetere intreccia di più, non aggiunge filo. Ogni passata è un cambio ago. **Andata e ritorno dei colori**: la sequenza torna indietro (A B A, A B C B A), così nessun colore resta sempre sopra; nel ritorno si invertono anche righe e colonne.
6. **Disegno** — **A caso (lino)**: le linee vanno ai colori a caso, con le quote. **Check (quadri)**: il colore lo dice un **rapporto** di fasce che si ripete, per esempio 10 linee del colore 1 e 10 del colore 2. Parti da **Vichy**, **Finestra** o **Tartan** e cambia le fasce: il colore, quante **linee** di fila (accanto ci sono i mm), l'ordine, aggiungi e togli.
   - **Colonne come le righe**: spenta, le colonne hanno le loro fasce (rettangoli, o righe semplici con una fascia sola).
   - **A specchio**: il rapporto va e torna, come nel tartan.
   - **Quadri interi**: aggiusta di poco il passo, così sul bordo non resta un quadro tagliato; si comincia dalla prima fascia. Su un contorno conta il suo ingombro.
   - **Sposta i quadri**: dal centro del pezzo, in mm, arrotondato alla linea. Serve a far combaciare due pezzi.
   - **Disturbo**: quante linee si scambiano di colore. 0 = quadri esatti, 20 = quadri irregolari da lino.
   - **Ordine sopra e sotto**: dove si incrociano due colori passa sopra quello cucito dopo. **A caso** li mescola; **A scala** (tipo saia), **A spina** (la scala va e torna) e **Sparsa** (la più vicina alla tela) fanno lo stesso motivo in ogni quadro. Il motivo ricomincia a ogni fascia: il tool dice di quante linee è e avvisa se una fascia non ne è multipla, coi numeri vicini. Per avere un motivo servono più passate: **Andata e ritorno** e/o **Ripeti la sequenza dei colori** (più ripetizioni, motivo più fine, più cambi ago). I quadri non cambiano.
   - I rapporti pronti partono con andata e ritorno, ordine Sparsa e una alternanza; Vichy con 3 ripetizioni, le altre con 1.
7. **Intreccio** — **Alternanze**: quante volte, dentro un colore, si cuciono righe e poi colonne. **Quale verso si cuce prima**: righe, colonne o vario. **Casualità**: 0 regolare, 100 tutto a caso. **Variante**: stesso numero, stesso disegno; **Un'altra variante** ne prova una nuova.
8. **Livello sopra** — un **colore in più** che non si divide la griglia con gli altri: prende a caso una parte di **tutte** le righe e colonne (**Linee del livello sopra**, `0` = non c'è) e in **Dove si mette il livello** scegli in che punto della sequenza si cuce: *Per primo, sotto a tutti*, *Dopo colore 1* (o *colore 2, giro 1* con le ripetizioni)… fino a *In fondo, sopra a tutto*, che è quello di serie. Sta sotto le passate che vengono dopo e sopra quelle prima. È un ago in più, col suo colore. Di serie **sotto il livello la griglia resta vuota**: quelle linee le cuce solo lui, e gli altri colori riempiono il resto. Spenta, il livello ripassa sopra le linee degli altri: più rilievo, ma più filo uno sopra l'altro.
9. **Progetto** — i preset salvano il tessuto (parametri, colori e fasce), non il pezzo: caricarne uno non cambia il disegno, le misure del pannello né lo spostamento dei quadri.

**L'anteprima.** Il filo è sottile come in tutti i tool; **Tessuto** lo mostra grosso come cucito, con un orlo scuro, per vedere chi passa sopra; il cursore **Filo** accanto dice quanto è grosso, da 0,1 a 2 mm (muoverlo accende Tessuto). È solo a schermo: il ricamo e i file non cambiano. **Simula** cuce il ricamo punto per punto.

**Come si cuce.** Un filo continuo per colore, senza salti: da una linea alla successiva si cammina sul bordo, e attorno alle aree vuote sul loro bordo. Si salta solo fra pezzi separati. La barra di stato dice **quante volte in media il filo ripassa sul bordo**: se sono tante (oltre 7 avvisa), abbassa le alternanze, le ripetizioni o i colori. Dice anche **quanti fili al più** restano uno sopra l'altro su una corsia, e quanti passaggi sono andati fuori.

**Esportare.** **Esporta SVG**, **Esporta DST** o **Invia a Stilista** (un oggetto per passata, al suo posto; le passate dello stesso colore stanno sullo stesso ago, a partire da quello dell'oggetto selezionato. Senza una selezione di Stilista si apre un documento nuovo, e qualche secondo dopo il tool mette gli aghi, a partire dall'1). Il DST esportato resta con uno stop per passata. I due file si riaprono con **Apri progetto o DST…** e riportano parametri, colori, fasce, ruoli e disegno.

## Riempimento punto croce (`riempimento-croce`)

**A cosa serve.** Riempie un contorno a punto croce (o a V) con più colori **in percentuale**: un colore di **base** copre tutto, gli altri ci vanno sopra, sparsi o a macchie. Poi si ritocca a mano con pennello e gomma.

**Come si usa.**
1. **Cartamodello** — carica un **DXF o SVG**, oppure **Prendi la selezione da Stilista**, oppure **Cartamodello demo**. Senza file si riempie un **pannello a misure**.
2. **Area da riempire** — per ogni colore del disegno scegli **Perimetro**, **Area vuota** (non si ricama) o **Area di scarico** (ogni punto si cuce una volta sola). Le misure del pannello contano solo senza un perimetro.
3. **Riquadri** — **larghezza** e **altezza** di un punto, e il **sormonto righe** (con le V, di solito 30–40%).
4. **Colori** — una riga per filo, **nell'ordine di cucitura**:
   - **Base**: il colore scelto riempie tutto e si cuce per primo. Scegliendone un altro, quello di prima diventa un colore come gli altri.
   - **%**: quanti punti della forma prende. Accanto al nome c'è la percentuale che ha davvero, ritocchi compresi.
   - il **punto** (Croce, V, Λ, diagonali) e le **passate**, per ogni colore.
   - **Sopra tutto**: quel colore si ricama ovunque, anche sopra gli altri. Serve per un colore finale.
   - **Acceso**: spento non si vede e non si esporta. Le frecce cambiano l'ordine, × toglie il colore.
   - **Sovrapposizione fra i colori**: `0` = colori separati, mai due nello stesso riquadro (oltre alla base). `20` = di ogni colore, un punto su cinque va sopra i colori già messi. Se i colori separati non ci stanno tutti, il tool lo dice.
5. **Distribuzione** — **Omogenei** (punti sparsi, lontani fra loro), **Misti** o **Agglomerati** (macchie di colore); il numero sotto va da 0 a 100. **Grandezza degli agglomerati** = circa quanto è larga una macchia. **Un'altra variante** rifà il disegno con gli stessi numeri; stessa variante, stesso disegno.
6. **Passaggi e macchina** — ogni colore si cuce **area per area**: finisce una macchia, poi va alla più vicina. **Zona di lavoro** (di serie 12 mm): una macchia più grande di così, o i punti sparsi che si toccano di spigolo per tutto il pezzo, si cuciono un quadrato alla volta; finiti i punti di un quadrato il filo passa a quello accanto e non ci torna più. 0 = macchie intere. Un progetto salvato prima di questo campo si riapre a 0, com'era. Di serie **non salta** e non va mai dritto in vista: fra un'area e l'altra il filo va avanti con **altre V** del suo colore (con le sue passate) o sulle stanghette delle croci, il più possibile sotto i punti che verranno. Sono punti in più rispetto alle percentuali. **Mai passaggi in vista**: passa solo nascosto, e dove non può salta e taglia. **Passaggio più lungo**: quanto filo in vista al massimo fra un'area e l'altra; oltre, salta. Poi il punto massimo e quello dei passaggi.
7. **Progetto** — i preset salvano colori e numeri, non il pezzo.

**Ritoccare a mano.** Nella barra sopra il disegno: **Sposta** (H), **Pennello** (B) e **Gomma** (E), con la grandezza in punti (1, 2, 4, 8). Il **pennello** mette il colore e il punto scelti al posto di quello che c'è; con **Aggiungi sopra** lo mette sopra senza togliere l'altro. La **gomma** toglie i colori e lascia la base. **Annulla** (Ctrl+Z), **Rifai** (Ctrl+Y), **Togli i ritocchi**. I ritocchi restano anche se cambi percentuali, variante, distribuzione o grandezza dei riquadri.

**Passaggi e distribuzione.** Più i colori sono sparsi, più filo c'è fra un'area e l'altra. La barra di stato dice quanti metri se ne vedono e quanti salti restano. Per vederne meno: più **Agglomerati**, o accendi **Mai passaggi in vista** e accetta i tagli. Con la croce tutto il filo sta sulle stanghette; con la V scende di riga con una mezza V più lunga, in mezzo alle altre.

**Esportare.** **Esporta SVG**, **Esporta DST** (uno stop per colore, la base per prima, il taglio a ogni salto) o **Invia a Stilista**. I due file si riaprono con **Apri progetto o DST…** e riportano colori, numeri, disegno e ritocchi. **Simula** cuce il ricamo punto per punto.

## Compositore (`compositore`)

**A cosa serve.** A mettere in fila, in un documento solo, i ricami che arrivano dai tool e da Stilista:
un pannello vero ne usa tanti, e finora la fila si faceva in Stilista. Il Compositore non genera punti e
non ricalcola niente: ogni ricamo entra com'è, punto per punto. Decidi tu dove sta, con quale filo, in che
ordine e come si passa da uno all'altro. Sta nella pagina «In sviluppo»: è il primo passo.

**Come si usa.**
1. **Oggetti**: «Aggiungi DST…» (anche più file insieme). Ogni DST diventa un oggetto in fondo alla lista.
   **L'ordine della lista è l'ordine di cucitura.** Con ↑ e ↓ cambi l'ordine, «Acceso/Spento» lo toglie
   dalla cucitura senza toglierlo dal documento, ✕ lo toglie. «Esempio» carica tre oggetti di prova.
2. **Oggetto**: quello scelto (clic nella lista o sull'anteprima). Puoi rinominarlo e spostarlo
   (**Spostamento X / Y**, al decimo di mm). **Come si arriva qui dall'oggetto prima**: di solito decide la
   regola (04), ma puoi volere sempre il taglio o un salto senza taglio. Per ogni ago del file scegli il filo
   del documento: due aghi sullo stesso filo non fanno più un cambio d'ago.
3. **Fili**: i colori del documento. Il DST non porta i colori: quelli dei tool della suite arrivano dal
   file, quelli di Stilista prendono una tinta di servizio che puoi cambiare. Lo stesso colore in due file è
   lo stesso filo.
4. **Passaggi**: **Taglia i salti più lunghi di** (2 mm di partenza): fra due oggetti sullo stesso filo, un
   salto più lungo porta il taglio, uno più corto resta collegato. Sotto vedi i fili in macchina nell'ordine,
   i cambi d'ago, i tagli, i salti senza taglio e la strada fatta fra un oggetto e l'altro.
   **Proponi un ordine** raggruppa per filo e poi va al più vicino: meno cambi e salti più corti. Non sa
   cosa deve coprire cosa: guarda il risultato, e se non va **Annulla** (anche Ctrl+Z).
5. **Controllo**: quello da guardare prima della macchina (salti lunghi senza taglio scelti a mano, fili che
   tornano più volte, punti sotto 1 mm, oggetti che si sovrappongono) e il referto del DST: punti, filo,
   salti, tagli, cambi, ingombro. Un avviso con un oggetto, cliccato, lo seleziona.

**L'anteprima.** Ogni oggetto col colore dei suoi fili. Fra un oggetto e l'altro: **rosso tratteggiato** il
taglio, **arancio pieno** il salto senza taglio (il filo resta), **grigio puntinato** il cambio d'ago. Con
«Sposta l'oggetto» trascini l'oggetto col mouse; con «Muovi la vista» trascini la vista e un clic sceglie.
**Simula** cuce il documento sullo schermo, nell'ordine in cui andrà in macchina.

**Esportazione.** **Esporta DST** scrive il documento intero, e il file **si riapre qui** com'era: oggetti,
fili, spostamenti, regole, anche gli oggetti spenti. Aperto in un documento che ha già oggetti, li aggiunge in
fondo. Il DST porta anche i colori dei fili e il referto, che la macchina non vede. **Esporta SVG** dà il
disegno del ricamo acceso.

**Cosa non fa ancora.** Non prende la selezione da Stilista (si passa da un DST), non ruota né specchia,
non sceglie da sé dove entra e dove esce ogni oggetto, non fa passaggi nascosti fra un oggetto e l'altro
(solo salti e tagli), non conosce il telaio. Il piano è in `studi/COMPOSITORE.md`.

---

## Doppi passaggi (`doppi-passaggi`)

**A cosa serve.** A vedere dove, in un ricamo di Stilista, il filo ripassa sulla stessa linea. È il primo degli
assistenti su Stilista, e per ora fa solo la diagnosi: **legge e mostra, non cambia niente nel documento**. Sta
nella pagina «In sviluppo».

**Come si usa.**
1. Apri il documento in Stilista con RG Stilista Link, seleziona gli oggetti, e qui premi **Prendi la selezione da
   Stilista**. Se hai più finestre aperte, scegli prima quella giusta in **Finestra di Stilista**. Stilista può
   tenerti selezionati gli oggetti come vuole: qui si cuciono sempre nell'ordine del documento.
2. **Scegli altri oggetti** se vuoi: spunta nella lista, o scrivi nel campo (`0-28, 30`), poi **Cerca i doppi**. Si rileggono
   solo gli oggetti che mancano. Se intanto hai cambiato il documento, premi di nuovo «Prendi la selezione».
3. **Risultato**: il filo, i doppi in mm e in percentuale, e quanti di quei mm hanno un passaggio che si può coprire del
   tutto. Una linea a tre passaggi fa tre coppie, e nei mm contano tutte e tre.
4. **La mappa** ha il ricamo in grigio e i doppi col colore dell'ordine di cucitura: blu i primi, viola gli ultimi. Trascini,
   giri la rotella, **Adatta** torna a tutto il ricamo. Un clic su un doppio lo sceglie.
5. **L'elenco** sotto la mappa si ordina cliccando sul titolo di una colonna. **Vai**, o un clic sulla riga, porta il doppio
   al centro. In **Doppio scelto** c'è tutto di quel doppio; sulla mappa il primo passaggio è pieno e il secondo a tratti, e da
   vicino si vedono i fori e il verso.

**Cosa dice di ogni doppio.**
- **mm**: la lunghezza sovrapposta. **Verso**: andata e ritorno, o stesso verso. **Passaggi**: quanti ne ha quella linea.
- **Primo coperto, Secondo coperto**: se quel passaggio diventasse uno zig zag come quelli messi in produzione, da un lato della
  linea, quanto ne avrebbe sopra un filo cucito dopo. Si prova sui due lati e vale il migliore. È una percentuale e non si arrotonda mai a 100: *«Il passaggio deve essere coperto interamente in teoria»*.
- **Stessi fori**: quanti punti del secondo passaggio cadono su un punto del primo. **Un punto**: uno dei due passaggi è un punto solo.
- **Fili**: quanti fili ci sono al massimo nella larghezza scelta (2 mm). Spostare un filo non lo toglie. È solo una misura:
  un limite non è stato deciso.

**Le soglie** (02) dicono cosa vuol dire «doppio» e «coperto». **I valori di partenza li ha scelti chi ha misurato, non Lorenzo**,
e cambiandone uno il conto si rifà. **Punti in mezzo** è quanti punti ci devono stare fra i due fili: con 2, di serie, il punto
della svolta di un'andata e ritorno non conta; con 0 conta anche quello. **Lo zig zag** di partenza (da 1,7 a 4,3 mm di lato, 7,8 mm
avanti per gamba) è la mediana delle strade messe in produzione: se ne vuoi provare uno più stretto o più largo, cambialo qui. I punti col
tag `33554432` non contano come doppi perché sono le fermature.

**Come lo sposterei.** In **Doppio scelto** c'è la proposta, e in rosa sulla mappa la strada nuova coi suoi punti: quale passaggio, da che
parte, di quanto, e l'elenco dei punti da spostare (oggetto, punto, da dove a dove). Si sposta il secondo se riesce a essere coperto, altrimenti il
primo; se non si copre nessuno dei due la pagina lo dice: va vista un'altra strada. **Cosa succederebbe** la prova sui punti letti: doppi
che restano, doppi nuovi, copertura. La proposta **non va in Stilista**: i punti li sposti tu, a mano.

**Confronto** (05). Per valutare una correzione: **Tieni questi punti come «prima»**, correggi in Stilista, poi **Prendi la selezione** di
nuovo. La pagina trova da sola i punti spostati, aggiunti e tolti e dice quanti doppi sono andati via, quanti ne sono nati, quanto sono coperti i tratti cambiati
e se un punto è uscito dai limiti. Se hai corretto una copia a fianco, tieni l'originale come «prima» e scegli la copia: lo spostamento lo trova da solo.

**Punto per punto**, sotto la mappa: l'ago cuce sulla mappa stessa, quello già cucito diventa scuro e il punto di adesso è arancio. ◀ e ▶ un punto (o le frecce della
tastiera, con Maiusc di 100), **Cuci** va da solo, la barra porta dove vuoi. **Segui l'ago** tiene l'ago in vista da vicino. La riga sotto dice dove sei e, quando il filo
ripassa, **QUI RIPASSA** (o *qui ripasserà dopo*, sul primo passaggio). In **Doppio scelto**, **Cuci dal primo** e **Cuci dal secondo** portano lì.

**Apri punti da file…** apre una prova fatta al calcolatore (un JSON con gli oggetti e i loro punti, come li dà il plugin): la guardi, la cuci punto per punto e la confronti col «prima». Non va in Stilista.

**Esempio** carica un ricamo finto, per provare la pagina senza Stilista. **Simula** cuce sullo schermo gli oggetti letti, con la sua tela.

**Cosa non fa ancora.** Non toglie i doppi da solo: non scrive niente in Stilista. Non guarda il verso complessivo del ricamo. Dove staranno gli assistenti è da
decidere. Le scelte di Lorenzo sono in `sapere/tool/assistenti-stilista.md`.

---
## I parametri degli oggetti in Stilista

**Le tracce RG: accese o spente.** Accanto a **Invia a Stilista** c'è il bottone **Tracce RG**. Mostra se il plugin scrive le sue tracce negli oggetti del documento: il nome «RG …» e i parametri. **Di serie sono spente**: il ricamo arriva in Stilista come sempre, ma nel documento non c'è niente di nostro, e quindi i parametri non si ritrovano. Se vuoi ritrovarli, premi **Accendile**: la scelta vale per tutte le finestre di Stilista e resta anche quando lo riapri.

Anche da spente si vede che usi il plugin: c'è nella cartella `PLUG-INS` di Stilista, nella scheda **RG_LINK** e nel suo registro. Le tracce spente tolgono solo quello che finisce dentro ai documenti.

**Pulire un documento.** Dal bottone **Tracce RG**, **Pulisci il documento** toglie nomi «RG …» e parametri da tutti gli oggetti del documento aperto. I ricami restano come sono. Dopo salva il documento. I documenti salvati dal 20 ottobre in poi hanno le tracce: vanno puliti uno per uno.

**Ritrovarli.** Quando premi **Invia a Stilista**, parametri, pattern e cartamodello vanno nell'oggetto e si salvano nel documento. Non devi fare altro. Settimane dopo selezioni l'oggetto, apri lo stesso tool (o premi **Prendi la selezione**) e il tool riparte da lì; la barra di stato dice di quando sono i parametri. Reggono al salva con nome, allo spostamento del file, al ricalcolo e al copia e incolla in un altro documento.

**Quando non riapre.** Con **Prendi solo i contorni** usi l'oggetto come forma. Se selezioni oggetti misti, o fatti con un altro tool, il tool prende i contorni come sempre e ti dice con quale tool sono stati fatti. Gli oggetti mandati prima del 2026-11-03 non hanno parametri, e nemmeno quelli che unisci in Stilista in un oggetto nuovo.

**Toglierli.** I parametri restano nell'`.emg3`: se dai il documento a qualcuno, li riceve anche lui. Prima premi **Togli i parametri da questo documento** nella scheda RG_LINK di Stilista, poi salva. Nel documento non ne resta traccia, ma:
- gli oggetti che avevi incollato in un altro documento hanno i loro: il comando va dato anche lì;
- Stilista tiene la versione di prima in `C:\GMI\Stilista3.3\Backup`, in un file `.Bak`. Restano sul tuo PC e non escono da soli, ma se vuoi eliminarli del tutto vanno cancellati a mano.

## Se qualcosa non torna

- **"Non vedo niente in anteprima."** Controlla di aver assegnato i **ruoli** ai colori (spesso manca l'area da riempire), e prova **Adatta**.
- **"La misura non è giusta."** Imposta la **Larghezza reale (mm)** nel Cartamodello: prevale su quella letta dal file.
- **"L'export non si sovrappone al cartamodello."** L'SVG esce sempre allineato al file di partenza; se non combacia, verifica che il cartamodello importato sia quello giusto.
- **"Il file va nei Download invece di chiedermi dove."** La finestra "scegli dove salvare" richiede HTTPS o il computer locale; da telefono ripiega sul download classico. È normale.
- **"«Invia a Stilista» dice che il ricamo non è tornato intero."** Il ricamo torna in Stilista come copia di un oggetto **da ricamo** selezionato, mai di un laser (da un laser i punti diventerebbero tagli). Se la selezione ha solo laser, come le macchie, il plugin cerca un oggetto da ricamo nel resto del documento; se non ce n'è nessuno, crea da sé un oggetto a punti manuali da ricamo. Un ritorno rimasto a 0 punti si toglie da solo dal documento. Il motivo esatto è nel registro `%TEMP%\rg-stilista-link.log`.

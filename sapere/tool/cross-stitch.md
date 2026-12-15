---
titolo: Cross-Stitch — il bersaglio è l'effetto maglia
tipo: tool
tool: [cross-stitch]
data: 2026-09-24
---

**Il nome (2026-10-13).** Nella suite il tool si chiama **Punto croce** (Lorenzo l'ha rinominato, era «Cross-Stitch») e sta nella home con gli strumenti pronti, non più in «In sviluppo». L'id, la cartella `apps/cross-stitch` e il tipo di progetto salvato (`rgProject: 'cross-stitch'`) restano quelli: i DST e i progetti già fatti si riaprono.

Il 2026-09-24 Lorenzo ha mostrato il bersaglio del tool Cross-Stitch: la foto di un lavoro a
**maglia** (maglia rasata) con una montagna — **colonne di V impilate**, V strette e alte (cella
~1:2,5), due fili (panna e grigio scuro), il disegno dato **solo dal colore di ogni V**, le gambe piene
(più passate).

**Perché conta:** la vecchia app (ThreadRoute Grid Lab) era un editor di diagonali generico. La foto
dice che il cuore è la V, e che il flusso è immagine → V colorate → passaggi del primo filo nascosti
sotto il secondo.

**Come si applica:** ogni scelta sul Cross-Stitch (default della cella, strumenti, riconoscimento da
immagine, ordine dei fili) si misura contro la **resa maglia**, non solo contro i mm di passaggio
(vedi [la resa prima delle misure](../metodo/resa-prima-delle-misure.md)). Migrato in
`apps/cross-stitch` lo stesso giorno; la fila di lavoro è la voce N2 di `STATO.md`. Sui passaggi vedi
anche [ripassi o filo in vista](../decisioni/cross-stitch-ripassi.md) e [il gruppo è un
confine](../decisioni/cross-stitch-gruppi-confine.md). Sul Fair Isle a moduli e strisce vedi
[modulo, strisce, ordine dei fili](../decisioni/cross-stitch-fair-isle-strisce.md).

**La fascia (2026-11-24).** Lorenzo lavora anche a **fasce**: un modulo alto quanto il disegno, che si ripete solo in
larghezza, messo a un'altezza scelta su un pezzo (un DXF) ricamato tutto di base; lo stesso modulo va su pezzi diversi
coi margini che servono. Il disegno lo fa lui: il tool deve dare l'interfaccia e gli strumenti, non disegnare. Vedi
[il modulo a fascia](../decisioni/cross-stitch-modulo-a-fascia.md).

**La base non passa sopra il vuoto (2026-11-25).** Dove una forma spezza le righe (la scollatura) la base intera si
cuce a pezzi, una spalla e poi l'altra, e da un pezzo all'altro va con un'impuntura dentro la forma, sotto la base che
viene dopo. Scelta di Lorenzo, fra un salto col taglio a ogni riga e una spalla per volta: «un'impuntura continua».
Stesso file della fascia.

**Prima le due parti di sopra, poi il corpo (2026-12-07).** Sul DST di un'elmetta (65 × 102 V, due punte in cima,
la destra dalla riga 0, la sinistra dalla 24, unite nel corpo dalla 71; base a V, 2 passate): *«la gestione della base
non mi piace per niente. Vorrei che prima facesse le due parti sopra e poi il blocco del corpo centrale, ma sempre tutto
dall'alto al basso»*. Due cause. (1) Il ricamo era copia per copia (540 V del modulo tolte dentro la forma, sopra la soglia
di una su dieci di `designIsModule`), e lì la base la cuciva il motore generale (`routeCells`) insieme al disegno: la
punta sinistra, il corpo, poi la destra **dal basso in alto** e un salto di 323 mm per i pezzetti di lato; 133 gambe tre
volte. Ora `routeAll` senza strisce passa da `routeFree`: la base con `baseWholeRoute` (come i blocchi e il modulo a
fascia), poi il motore sul resto senza base. (2) In `basePieces` l'ordine prendeva sempre il pezzo più in alto: le due
punte, poi le spalle del corpo una di qua e una di là. Ora, finito un pezzo, si scende al pezzo sotto, dopo aver finito
gli altri pezzi che lo toccano sopra (i più in alto prima). Sull'elmetta: destra 0–70, sinistra 24–70, corpo 71–101;
ogni gamba due volte, 0 ripassi; salti della base da 1 (323 mm) a 1 (11 mm: in fondo la riga 101 comincia 3 V più in
là, sopra il vuoto); passaggi nascosti 166 → 725 mm (l'impuntura dalla fine della destra all'inizio della sinistra, sotto
la base che viene dopo). Prova in `test/cross-stitch-base.mjs` (la forma a due punte, 1 e 2 passate).

**Le aree di scarico (2026-12-10).** *«Sarebbe da inserire un sistema per le aree di scarico come in pattern, dove il
ricamo passa a 1 passaggio automaticamente nelle aree indicate come scarico»*. Come in Pattern sono un ruolo di colore
nel file della forma (`ShapeRole` `relief`, «Area di scarico (1 passata)»): `reliefMask` dà le celle col centro dentro.
Differenze da Pattern, scelte da me e da far confermare a Lorenzo: una passata fissa, non una percentuale (le sue
parole: «1 passaggio»); vale per tutti i fili, base compresa. Nel motore (`RouteParams.relief`) sono le passate per
cella: `routeCellsOnce` dà 1 alle gambe dentro dei fili con più passate (un filo a una passata resta identico: col
solo costo del ripasso cambiato, sulla pagina il percorso cambiava lo stesso, 207 → 570 mm di nascosti) (e `trimExtraPasses`/`relabelPasses` contano per gamba: prima la seconda
passata restava «stitch»), ripassare una gamba dentro costa come il filo in vista (`costs.over`); `baseRow` nelle
passate prima dell'ultima attraversa l'area nascosto (dritto a metà delle V) e la cuce all'ultima; nel modulo ripetuto
le copie che toccano un'area entrano fra le «ritoccate» (`dirty`, con `ModulePath.relief` della copia) e si rifanno con
le stesse scelte di fascia. Su una prova 24 × 12 V (due fili, area 9 × 5 V) ogni gamba dell'area ha un punto in tutti i
modi; restano ripassi del filo che attraversa l'area già cucita: 3–4 gambe su 30 nel libero, 6–8 col modulo, 17–20 a
strisce con la base intera (sopra la base l'alternativa è il filo in vista; anche col costo del salto non calano).
Sulla pagina (120 × 80 mm pieno, un'area 50 × 30 mm = 60 celle, filo a 3 passate): 2.580 → 2.304 punti, ripassi
196 → 162 mm. Prova in `test/cross-stitch-base.mjs`.
Stesso giorno, provandolo: *«la base che da 2 passa a 1 fa un passaggio sotto per tornare all'inizio del successivo…
far cambiare anche avanti e dietro di quelle serpentine»*. Ora una riga della base tutta nell'area si cuce con una
passata sola e la riga dopo parte dal lato dove finisce (`baseRow`; il verso della prima riga di ogni pezzo conta le
righe dispari, `oddRow`). In una riga solo in parte dentro il passaggio sotto resta: con passate pari, finire dal lato
giusto senza passare sotto vorrebbe dire scendere alla riga dopo a metà riga, fra le V.

**La V e la Λ a metà griglia (2026-11-25).** Per rifinire i bordi ad angolo la V (o la Λ) si può spostare di mezza
cella di lato, a cavallo di due celle; i passaggi sono quelli di una V qualunque (il filo forzato dal centro della cella
accanto, provato, spezzava i passaggi).
La Λ ha il suo bottone. Vedi [la V a metà griglia](../decisioni/cross-stitch-v-a-meta-griglia.md).

**Ridisegna passaggio coi pallini da trascinare (2026-11-25).** Lorenzo, sull'editor dei passaggi: «impossibile da
usare, non si capisce come spostare, e poi le linee sono spezzate… invece di essere tutte sempre unite. Io vorrei poter
spostare i pallini e vedere come si muove». Ora i punti del passaggio scelto si trascinano (il passaggio si ricalcola a
ogni vertice nuovo), un clic sulla linea ne aggiunge uno, il doppio clic lo toglie. Le linee spezzate erano
dell'anteprima: col sormonto lo stesso vertice sta un filo più su o più giù secondo il tratto (la punta della V o
l'angolo), e ogni tratto si disegnava da solo; ora ogni tratto parte da dove è finito il precedente, come già faceva il
DST (`colorPolylinesTrim`). Due cose ancora, lo stesso giorno. *«Ancora infinitamente lento»*: trascinando si ridisegnava tutta la tela a
ogni spostamento e ogni spostamento mandava un calcolo al worker, che li faceva tutti in fila; ora trascinando si
ridisegnano solo i pallini e una linea tratteggiata, il worker tiene solo l'ultima richiesta, e il passaggio vero si
rifà lasciando il mouse (e intanto ogni 250 ms, se la tela si ridisegna in meno di 40 ms). *«Non capisco perché si
pinna in dei punti ma il filo passa in altri»*: il pallino si disegnava sulla riga, il filo in fondo alla V della riga
sopra (col sormonto sono due posti); ora il pallino sta dove l'anteprima disegna il filo di quel passaggio, e il
trascinamento si aggancia alle stesse posizioni (`pointOnRoute`, `knitVertex`). *«Il fatto che i passaggi sono pinnati
e non posso spostarli dove voglio è super fastidioso… troppo ballerino»* (2026-11-26): ora i pallini sono **liberi**,
stanno dove si lasciano (`freePoint` in model.ts). Restano numeri come i vertici, così passano per tutti i conti che
spostano i vertici fra modulo, copie, area di prova e strisce (riga · larghezza + colonna più uno scarto intero): la
parte intera è il vertice più vicino, la parte decimale lo scarto in centesimi di mezza cella e di passo di riga (meno
di 0,02 mm di errore). Un vertice vero è sempre intero (`isFreePoint`). Il ballare veniva dall'aggancio: il pallino
saltava da un vertice all'altro, e col sormonto i vertici vicini stanno ad altezze diverse. *«Ma perché fa tutti questi
scalini»*: fra due pallini il motore cercava la strada più nascosta sul reticolo (gambe, lati, verticali), a gradini
dove sotto non c'era niente, più i dentini del sormonto. Scelta di Lorenzo fra «dritto» e «strada più nascosta»:
**dritto**. Ora fra due pallini il tratto è uno solo, in linea retta (`straightKind` in routing.ts: nascosto se ogni cella
che attraversa ha un punto ancora da cucire, o di un filo dopo); nel DST si divide in punti di impuntura. Un tratto
lungo più di una riga prende i capi dove stanno nella maglia (`segmentPoints` con `knitVertex`): dentro una riga sola il
sormonto sbagliava il capo lontano di 1,5 mm per riga (valeva anche per i salti nell'anteprima). *«Mi serve molto più
veloce ancora»*: ogni gesto (scegliere un passaggio, lasciare un pallino) rifaceva il calcolo di tutti i passaggi e
ridisegnava tutta la tela. Ma un passaggio a mano non cambia niente del resto (nel motore `forced` è l'ultimo ritocco):
ora scegliere un passaggio ridisegna solo i pallini, e spostare un pallino cambia nel risultato che c'è solo i tratti di
quel passaggio (`patchPassage`), poi un disegno; il calcolo completo (che riconta filo in vista e nascosto) parte da
solo dopo 0,9 s di calma. Misurato su 400 × 300 mm con la base piena: scegliere 2 ms, aggiungere un pallino 17 ms,
trascinare ≤ 3 ms a spostamento, lasciare 4 ms. *«Ora a volte mi perde le modifiche nel ricalcolarlo più tardi»*: il
calcolo completo non applicava i passaggi a mano in due casi (la base in un solo stop, `baseWholeRoute`, li riceveva
vuoti; a strisce un passaggio con un punto fuori dalla sua striscia si buttava via), e un risultato partito prima
dell'ultima modifica la copriva arrivando dopo. Ora i passaggi a mano sono l'ultimo ritocco su tutto il percorso finito
(`applyForced` in strips.ts, in `routeAll`: vale anche per il DST), e ogni risultato che arriva nel tool li prende come
sono in quel momento (`withForcedNow`). Prove in `test/cross-stitch-passaggi-a-mano.mjs` (3): col codice di prima le due
sulla perdita sono rosse. *«Nel modulo, cambio un passaggio, poi passo a quelli successivi, succede che nel ricalcolo mi
cambia quelli precedenti»* (2026-11-26): nel modulo a fasce (`routeBands`) per ogni fascia si provano più strade (verso,
divisione in due passate, ingressi e uscite degli elementi isolati) e si tiene quella che costa meno fra filo in vista,
ripassi e salti; nel conto entravano anche i passaggi a mano, e uno che aggiungeva filo in vista faceva scegliere
un'altra strada, dove quel passaggio non c'era più (tornava automatico, e cambiavano anche gli altri). Misurato su moduli
a caso: 769 passaggi a mano persi su 1370. Ora le strade si scelgono senza i passaggi a mano e solo quelle scelte si
rifanno con loro (`bandRedo`): 0 persi su circa 10.500. Vale anche per il ricamo col modulo ripetuto. Prova: la quarta
in `test/cross-stitch-passaggi-a-mano.mjs` (col codice di prima 20 persi). *«Vorrei che il bianco passasse sotto il rosso e
sotto il marrone»* (2026-11-26, sul suo modulo a fascia): ogni filo di una fascia si calcolava con le sole V di quel
filo, quindi non sapeva che sopra verranno altri fili e passava in vista sopra di loro (sul suo modulo, il bianco nella
fascia in cima: 158 mm in vista). Ora `routeBandAt` passa al motore le V dei fili cuciti dopo (`RouteParams.cover`,
colore più alto, base esclusa, nelle due copie): coprono come gli altri fili che vengono dopo, ma non si cuciono. Sul suo
modulo il bianco in cima va a 5 mm, il filo in vista di tutto il modulo da 1779 a 513 mm. Vale anche per il ricamo col
modulo ripetuto. I fili spenti (Vedi) contano lo stesso: nel modulo si calcolano comunque. Poi, lo stesso giorno: *«l'ingresso deve
sempre essere dall'alto»* — una fascia unita fra le copie entra (ed esce, alla stessa riga) dalla riga più in alto del
motivo sulla prima o sull'ultima colonna, non più dove il disegno è più vicino ai due bordi (spesso a metà motivo, col
passaggio d'ingresso in vista); e le V della fascia nella copia accanto, che si cuce subito dopo, coprono anche loro (il
passaggio d'uscita lungo la giuntura ci passa sotto). Sul suo modulo il bianco in cima: 0 mm in vista. *«Quando ci sono
una serie di V orizzontali coperte allora mettiamo una linea… il primo V destra e sinistra lo facciamo a V»*: i passaggi
nascosti dritti (`straightHiddenRuns`) tengono a V la prima e l'ultima V della corsa, e nel tool sono accesi di base.
*«I passaggi a vista non devono esistere»* (dopo che gli avevo proposto di misurarli): `RouteParams.noVisible`, acceso
di base nel tool, toglie dal Dijkstra ogni tratto in vista (anche gli orizzontali sul bordo della cella); dove non c'è
strada nascosta il filo salta. Nel modulo una fascia di motivi staccati prova anche a unirsi alla copia accanto
(`joinAnyway` in `routeBandAt`): la tiene se non aggiunge filo in vista né salti. Sul suo modulo: 0 mm in vista (i 115
del ricamo intero sono tutti dei suoi passaggi disegnati a mano), e i salti dipendono dall'ordine dei fili (30 con il
suo ordine, 56 dal chiaro allo scuro alla lettera). *«Valutare quale filo far passare prima e quale dopo in base al minor
numero di salti… chiaro sotto scuro sopra»*: `ordine.ts`, bottone **Ordine consigliato**. Costo = salti + punti di
luminosità di scuro sotto il chiaro / 4 (con 4, sul suo modulo vince bianco, grigio, rosa, malva, marrone, verde: 42
salti e solo malva/marrone, quasi uguali, invertiti). Nel modulo i salti di un filo dipendono solo da QUALI fili vengono
dopo, non dal loro ordine: si tengono in memoria per gruppo (109 s → 35 s). Si cerca scambiando due fili alla volta,
dall'ordine di adesso e da quello dal chiaro allo scuro, al più 60 ordini; propone, non cambia. *«Come posso rimuovere
un salto? vorrei provare a toglierne alcuni»*: i salti del tool non si potevano toccare (Salti toglie solo quelli messi a
mano). Ora **Ridisegna passaggio** prende anche un salto del tool (`travelAt(p, true)`), e un passaggio a mano sui due
capi di un salto lo fa diventare quel passaggio nel motore (`routeCells`, parte dei passaggi a mano: il salto toglie
un salto dai conti). Non vale per il salto fra le copie del modulo (il capo sta nella copia accanto). *«Come poter accorciare i salti facendo
lavorare i vari blocchi in maniera che le uscite e le entrate dei successivi siano vicine… passaggi lineari prima e poi
le V dal punto più conveniente»*: misurato prima sul suo modulo (ordine consigliato, 38 salti): 777 mm di salti; solo
cambiando ordine e verso dei blocchi 633; entrando e uscendo nei punti più vicini fra blocchi 435 (il minimo con
l'ordine di adesso). Fatto il terzo: `shortenJumps` in strips.ts rifà ogni blocco (fra due salti del tool) con
`startAt` = il punto più vicino al blocco prima ed `endAt` = il punto più vicino al blocco dopo (il passaggio d'uscita è
nascosto o in ripasso), coprono i fili dopo e gli altri blocchi del filo; si tiene se i salti si accorciano senza
aumentare né mettere niente in vista. Si fa solo sulle strade di fascia già scelte (`bandRedo`): farlo su ogni strada
provata triplicava il tempo (4,5 s → 1,6 s, come senza). Risultato: 777 → 568 mm, ripassi 3,65 → 4,23 m. Tool:
**Modifica: seleziona, sposta, copia e incolla** (strumento Modifica, S; *«la sezione sposta chiamiamola tipo editor e
dammi la possibilità di copiare parti e incollarle vicino, quando ci sono ripetizioni dentro al modulo stesso»*).
Ctrl+C / Ctrl+X / Ctrl+V e Alt + trascina; il pezzo incollato è sospeso (`floating`) finché non si posa con Invio, un
clic fuori o cambiando strumento: così si mette a posto prima di toccare il disegno sotto. *«Spostare in blocco un blocco di V disegnate… lo seleziono e lo
porto più in alto»*: un riquadro di celle; si spostano le V disegnate (non quelle uguali alla base), di celle intere,
trascinando o con le frecce; dove si liberano, come la gomma. Passa da `applyUserEdits`, quindi col modulo vale su
tutte le copie (prima i posti d'arrivo, perché in `editsOnAllCopies` su una V del modulo vince il primo cambio).
**Il modulo nel worker**: *«disegnare nel modulo è molto più lento che disegnare fuori, tanto che disegno fuori e
attivo il modulo solo per fasce e passaggi»*. Misurato sul suo modulo 24 × 99: lasciando il pennello la pagina stava
ferma 10 s, perché l'editor calcolava le fasce (`routeModuleBands`) nella pagina; di quei 10–14 s, 7–10 sono
*Ottimizza l'ordine* (acceso nel suo file), il resto 3,5–4,4 s. Ora il calcolo del modulo va nel worker dei passaggi
(`kind: 'module'`), una richiesta alla volta: lasciando il pennello la pagina è libera in 12 ms, i passaggi arrivano
dopo («calcolo dei passaggi…» nella barra).

**Prima il passaggio, poi le V**, acceso di base (`RouteParams.backward`). *«A volte i passaggi per tornare indietro
passano lateralmente alle V… rischia di vedersi, soprattutto se viene fatto dopo che le V sotto sono state realizzate…
niente passaggio in verticale sopra le V, altrimenti conviene replicare il punto delle V»*, e poi *«deve ragionare al
contrario, se deve fare un passaggio deve capire di farlo prima il passaggio e poi muoversi con le V»*. Misurato sul
suo ricamo (39 × 119 V, modulo 24 × 99): su 2.144 verticali solo 468 stavano sotto V cucite dopo, 809 (2,0 m) sopra V
già cucite, 799 sul lato con una V già fatta da una parte. Tre cose. (1) `verticalClass`: il verticale è coperto solo
da V che si cuciono dopo (dello stesso filo ancora da fare, o di un filo dopo), sul lato da tutte e due le parti; sopra
V già cucite costa come in vista (`over`) ma resta una strada (classe `vertical`) — solo con «mai in vista»: coi
passaggi in vista permessi è un baratto vero (sul caso del recinto: 17 mm di verticali sopra le V contro 11 mm in
vista sul bianco), lì tutto resta come prima, anche il verso all'indietro è spento —, perché in un disegno di sole V
scendere di una riga vuole per forza un verticale: vietarlo dava 596 salti invece di 92. Ripassare le gambe della V non
basta: sul reticolo le gambe non scendono di riga. (2) **All'indietro** (`routeCells` → `routeCellsOnce` due volte): per
i fili di V con verticali sopra V cucite, il percorso si cerca dalla fine (dall'uscita, con l'ingresso come arrivo,
l'ordine dei gruppi rovescio) contando «cucita dopo» quello che all'indietro è già fatto, poi si rovescia; si tiene se
non aggiunge salti né filo in vista e passa meno sopra le V cucite (`overSewnMm`). Ottimizza l'ordine (`relocate`) lì
non si fa: non guarda il tempo e rimetteva i passaggi sopra le V (provato: 0,64 → 1,49 m); con passaggi o salti a mano
vince il verso dove si ritrovano. (3) **Salti corti** rifaceva un blocco alla volta contando i blocchi PRIMA dello
stesso filo fra le V che coprono: ora sono `sewn`, cucite prima. Sul suo ricamo: verticali sopra V cucite (anche di
lato) 4,0 → 1,9 m, del tutto sopra 2,0 → 0,63 m; salti 92 → 83; ripassi 5,9 → 2,0 m; passaggi nascosti 7,4 → 19,4 m
(il filo sotto le V cresce di 8 m); il calcolo 16 → 19 s.

**La base riga per riga, mai una V in più** (2026-11-30, sul DST del dietro di una borsa: *«la base ha intere linee di
passaggi aggiuntivi sulle V. Sulla base questo non può mai accadere: il numero di volte in cui la V si ripete deve essere
quella indicata, mai una di più… se c'è scritto 3 volte dovrebbe muoversi riga per riga… se proprio deve fare un
passaggio lo fa in orizzontale al centro delle V, non fa delle V in più altrimenti si vedrebbe»*). Misurato (73 × 159 V,
base 1 passata): 13.146 gambe una volta, 772 due volte, 1.168 tre; 3.108 ripassi. Due casi del motore generale
(`routeCells` su una riga sola): una riga più larga dal lato d'ingresso (cuciva la riga, tornava indietro ripassandola a
prendere la V in più, poi la ripassava ancora) e le righe che finiscono sul bordo sinistro del ricamo (passaggio nascosto
lungo tutta la riga, poi la cuciva e la ripassava). Ora in `baseWholeRoute`, con la base a V e fasce di una riga, ogni
riga la fa `baseRow`: dal lato più vicino a dove si è, avanti e indietro tante volte quante le passate, giù col
verticale dall'angolo dove finisce; per arrivare all'angolo, sotto le V della riga (diagonali `hidden`, che si disegnano
dritte a metà delle V) o, sopra il vuoto della forma, un salto (come faceva già). Con passate pari la riga finisce dal lato
da cui è partita (anche nel conto del verso dei pezzi). Sul dietro: tutte le 15.086 gambe una volta (con 3 passate tutte
tre volte), 0 ripassi, passaggi nascosti 781 → 129 tratti, salti 2 come prima (dove la forma si stringe in fondo).
L'impuntura fra i due pezzi in cima (`baseTravel`) resta com'era. Prove in `test/cross-stitch-base.mjs` (1, 2 e 3
passate su una forma che si allarga, tocca i due bordi e si stringe), che col codice di prima falliscono tutte e tre.

**Le gambe di V che sparivano nel DST** (2026-11-30: *«in alcune parti mancano parti delle V come se non sono state
riportate su Stilista, ma sul tool ci sono»*). Sul DST del dietro mancavano 3 gambe del filo 6, alla riga 145, una per
copia del modulo; su 80 disegni a caso (liberi e a modulo) 77. Il motore le cuciva, ma col nome sbagliato: `trimExtraPasses`
(*il numero giusto di passate*, 2026-10-15) toglie un va-e-torna su una gamba con due passate in più, e a volte fra i
due tratti tolti c'era proprio quello nominato `stitch`; sulla gamba restava solo `retrace`. Poi chi taglia il percorso
ai capi lo prendeva per un passaggio (la fascia del modulo finisce all'ultimo `stitch` in `routeBandAtOnce`,
`trimLongTravel` toglie i passaggi prima del primo punto e dopo l'ultimo), e i salti corti rifanno un blocco con le sole
V che hanno un punto: la gamba spariva. All'indietro (`backward`) succedeva più spesso, perché i nomi si danno nel tempo
rovescio. Ora `relabelPasses`, dopo ogni `trimExtraPasses` e dopo il rovescio: su ogni gamba le prime `passate` volte
sono `stitch`, le altre `retrace`, nell'ordine vero. Il DST ricalcolato ha le 3 gambe; i disegni a caso 0. Prova in
`test/cross-stitch-base.mjs` (col codice di prima: 47 gambe senza punto libere, 30 a modulo). Come trovarlo: il DST del
tool porta il progetto (R27); rifatto l'export coi fili spenti tolti come fa `stratiCross`, è identico al DST, e allora
si cercano le gambe di ogni V fra i tratti cuciti del suo ago.

**I ritocchi fuori dal modulo** (2026-11-27; *«fuori dal modulo, una volta gestito e modificato, dovrei poter fare delle
modifiche precise per ottimizzare magari alcuni punti, ma che non vadano a influire sul modulo stesso… se poi premo
ripristina mi ripristina all'originale»*). Le sue scelte: se il modulo cambia dove c'è un ritocco **vince il ritocco**;
Ripristina **tutto e anche a pezzi** (con la selezione di Modifica); **solo le V** (salti e passaggi restano del modulo).
Nel tool `st.retouch` (riga × 4096 + colonna del ricamo → la V, o null): con *Su tutte le copie* spento ogni cella
toccata sul ricamo diventa un ritocco, e smette di esserlo se torna come il modulo; il ricamo vero è sempre
`tileReal` = modulo ripetuto + ritocchi (uscendo dalla vista Modulo, con Ripeti nel ricamo, cambiando misure o inizio);
con *Su tutte le copie* acceso il cambio va nel modulo e i ritocchi si rimettono sopra. Si salvano nel progetto
(`retouch`); un progetto di prima li ricava dalle celle diverse dal modulo (`tileDiff`). Un modulo nuovo (Trova, Carica
modulo, Rifai la griglia, maglia dall'immagine) li toglie. **Nel motore**, prima bastava una V diversa dal modulo
(`designIsTiled`) e tutto il ricamo lasciava il percorso del modulo: si cuciva copia per copia, senza fasce né passaggi
a mano del modulo. Ora (`designIsModule`, fino a una V ritoccata su dieci) il percorso resta quello del modulo e in
`routeModuleTiled` solo le copie ritoccate si rifanno: ogni V nella sua fascia (una V nuova nella fascia più vicina per
riga), con la stessa strada scelta per quella fascia (`bandRedo` con le celle della copia); un filo che il modulo non
ha si cuce a fasce sue nella copia. Prove in `test/cross-stitch-ritocchi.mjs`: le V cucite sono proprio quelle ritoccate,
le altre copie hanno gli stessi tratti di prima.

**Le fasce tenute intere** (2026-11-30). *«Come faccio a spostare un pezzo in una fascia diversa…? Il 2 e il 3
dovrebbero essere uno solo»*, sul modulo del fondo (8 × 22 V, il filo marrone: righe 15–20). Non erano due fasce sue. Era
una fascia sola che `routeBands` divideva da sé in andata e ritorno (righe 18–20 ←, 15–17 →), perché costava meno
ripassi. Nella barra dello strumento Fasce erano due fasce, ma senza un confine fra loro: un clic su una V spostava la
forma alla fascia dopo, e un clic sulla riga creava un confine nuovo. Nessun clic toglieva la divisione. Ora le due
passate portano `split` (la riga della divisione e la prima riga della fascia). L'editor la disegna come una linea a
puntini, e un clic lì mette la fascia in `KnitModule.whole` (per filo, la prima riga delle fasce da non dividere): da lì
`routeBands` non la divide più. Il campo si salva col modulo, segue i fili riordinati e il Ridimensiona; `shiftModule`
(Inizio) lo lascia cadere come le fasce a mano.

**Ai lati, unito** (2026-11-30). *«Fai in modo che non ci siano i salti ma che si muova in automatico per essere tutto
unito»*. In `routeModuleTiled` le fasce di un filo si mettevano in fila con `join`: fra l'ultima copia di una fascia e la
prima della dopo, sempre un salto (la coda della fascia si toglie all'ultima copia), e così dove il percorso esce da una
copia tagliata e ci rientra. Ora prima di saltare si cerca un passaggio con `baseTravel`, dentro la forma: nascosto
sotto le V che si cuciono dopo (i fili dopo questo, le V di questo filo non ancora passate), oppure ripassando una gamba
di questo filo già cucita (`legs`, mosse in diagonale, 'retrace'). Si tiene se non va mai in vista. Fra due fasce, coi
passaggi in vista permessi (`noVisible` spento), si tiene anche in vista. I salti a mano (col taglio) restano. Sul fondo
(8 × 22 V, 52 × 29): salti da 23 a 11, da 389 a 189 mm, nessun mm in più in vista. Restano i salti lunghi fra due fasce
lontane, dove l'unica strada è sopra la base (16–19 righe sul lato), e i salti corti dentro le copie che sceglie il motore.
*«Sì, quelli ai lati del ricamo, rendili modificabili»*: questi passaggi non sono nel modulo, quindi l'editor non li
mostra, e sul ricamo Ridisegna passaggio rimandava all'editor. Ora i loro tratti portano `RouteSeg.free`. Sul ricamo un
passaggio con un tratto `free` si sceglie e si ridisegna; si salva in `st.forced`, coi vertici del ricamo, come nei
ricami senza modulo. `ingressoPassaggi` passa `params.forced` anche col modulo, e `routeModuleTiled` li mette alla fine
con `applyForced(…, onlyFree)`: solo sui passaggi `free`, così un passaggio a mano rimasto da prima non tocca quelli
del modulo. `applyForced` e `patchPassage` tengono il segno `free` sui tratti nuovi.
*«È lo stop con il bianco che non posso modificare»* (nell'editor, un passaggio nascosto che entra dal bordo del
modulo). Con `straightHidden` acceso, la tela disegna le corse nascoste lungo una riga come una linea dritta a metà
altezza delle V (`straightHiddenRuns`). `travelAt`, invece, misurava la distanza dal clic ai tratti veri, che vanno a
zig-zag sulle gambe: a disegno ingrandito la linea che si vede stava a più degli 8 px di tolleranza e il clic prendeva
un altro passaggio, o nessuno. Ora `travelAt` misura anche dalla linea dritta. Ma non era quello: rifatto il clic
sulla sua tela (zoom 800%), la risposta era «Clicca sopra una linea di passaggio». La linea dal pallino d'ingresso
(sul bordo del modulo) alla prima V era un **salto**: coi passaggi mai in vista il motore salta dove non c'è strada
nascosta. Un salto ridisegnato a mano diventa un passaggio (routing.ts), ma il primo salto di un filo restava escluso,
in `travelAt` e nel motore, perché è il posizionamento. Nella fascia del modulo invece il filo parte da `startAt`,
quindi il primo salto va dall'ingresso alla prima V. Ora, se c'è `startAt`, si ridisegna, e nell'editor si sceglie.
Anche «prendi la linea e tirala»: se dopo il clic che sceglie il passaggio il mouse si sposta ancora premuto, nasce
un pallino lì (`rerouteGrab`).

**Il punto di unione si trascina (2026-12-01).** *«Ora riesco a modificarlo, ma non riesco a modificare l'inizio e di
conseguenza la fine… devo poter disegnare tutto il passaggio che si muove tra due moduli, e quindi anche il punto di
unione»*. In una fascia unita il filo entra da un bordo del modulo ed esce dall'altro alla stessa riga. Quel punto è
l'uscita di una copia e l'ingresso della copia accanto. Il tool lo mette alla riga più in alto del motivo sul bordo
(`routeBandAtOnce`). Ora si può scegliere a mano: `KnitModule.joins`, per filo, prima riga della fascia (o della
passata) → riga del reticolo, che vale anche quando il tool sceglie verso e divisione. Nell'editor il capo del
passaggio scelto che sta sul bordo è pieno e si trascina su e giù (`joinAtEnd`, `moveJoin`). I passaggi a mano che
finivano nel punto di prima ora finiscono nel nuovo. Se con la riga nuova l'ingresso arriva a un'altra V, i pallini
passano al passaggio nuovo (`followJoin`). Il capo resta sul bordo: è per forza lo stesso punto per le due copie. Sul
suo modulo 24 × 130 il calcolo del modulo intero dura circa 11 s, nel worker, quindi il percorso si rifà solo lasciando
il mouse. Non è stato provato nella pagina: lì il browser è quello di Lorenzo.

**Il contorno di gruppi e blocchi sulla griglia (2026-12-02).** *«I pallini sono troppo grandi e non riesco a vedere
più la grafica sotto, in più sarebbe comodo vedere che la linea di contorno si agganci alla griglia così da capire quali
sono le V dentro e quelle fuori dal gruppo»*. Una V sta in un gruppo se il suo centro è dentro il contorno
(`groupOfCell`). I vertici ora vanno sull'incrocio più vicino fra le V (`snapToVGrid` in `zones.ts`): in larghezza il
bordo fra due colonne, in altezza la metà fra i centri di due righe. Con le righe che si sormontano quella metà non è la
linea della griglia disegnata (che sta in cima a ogni riga) ma cade nel sormonto: è l'unico posto da cui un lato dritto
lascia ogni V tutta dentro o tutta fuori. Un lato in diagonale può passare sul centro di una V: lì decide il conto
dentro/fuori, come prima. Il contorno intero si sposta di V e righe intere; i contorni vecchi restano dove sono finché
non li tocchi. I pallini erano in mm (un quarantacinquesimo della larghezza del ricamo): ora sono in pixel dello schermo
(`mmPerPx`) e `draw()` li rifà quando lo zoom si ferma. Sotto il mouse un anellino mostra l'incrocio del prossimo punto.

**Salti corti**, acceso di base (`RouteParams.shortJumps`). *«Non so che sta succedendo ma qui ora ci sono 100 salti a
caso»* (sul DST del ricamo intero, 96 salti, il più lungo 181 mm): coi passaggi mai in vista il numero è quello (prima
60 salti ma 761 mm in vista); a caso sembravano per due motivi del ricamo a modulo ripetuto: (1) `routeBands` girava una
fascia nel verso opposto se le costava un salto in meno, rompendo la serpentina, e la fascia dopo ricominciava
dall'altro lato del ricamo (salti lunghi quanto il ricamo); ora dalla seconda fascia il verso opposto deve risparmiare
anche quel salto (30 + metà della larghezza del ricamo nel conto); (2) nelle copie tagliate un pezzo che cominciava con
un salto ne faceva due di fila (`join`, e un'unione finale in `routeModuleTiled`). Sul suo DST: il più lungo 181 → 108
mm, salti in tutto 3,6 → 2,7 m (con salti corti). *«Il modulo, la dimensione reale dell'immagine è più grande di come
abbiamo disegnato… è largo 120 mm»*: l'immagine (331 × 846 px) era un modulo intero, 24 × 93 V; le V però prendono la
misura dai campi della cella (3,8 × 5 mm, sormonto 50%), non dall'immagine, quindi il modulo era largo 91,2 mm, e nel
ricamo l'immagine si stende su tutta la misura del ricamo (160 mm). Nessun errore di calcolo: manca il legame
immagine → misura delle V. Aggiunto **Misura il modulo** (editor, Aggancio fine e grandezza, campo «Larghezza reale»: le stesse parole del campo della forma, perché un'etichetta nuova andrebbe nel debito delle etichette, fermo fino alla PR #50): larghezza vera → la
percentuale di Ingrandisci (120 / 91,2 = 131,6%: V 5 × 6,58 mm, modulo 120 × 306 mm); disegno e passaggi restano.
E, per la seconda versione (*«voglio ridisegnare con le misure 3,8 × 5 ma a grandezza reale 120»*), **Rifai la
griglia**: V invariata, colonne = larghezza / cellW (32), righe dall'altezza dell'immagine in proporzione (122); stesso
pezzo d'immagine sotto la griglia nuova; modulo nuovo tutto base (disegno, salti e passaggi a mano non valgono su
un'altra griglia), con conferma e Annulla.

**Il pannello ripulito (2026-12-15).** Lorenzo: *«ripulire un po' il tool cercando di uniformarlo e renderlo più chiaro
e accessibile»*. Era l'ultimo tool coi campi scritti a mano (27) e con una sua barra di export. Ora: pezzi comuni di
`@rg/ui/anatomia` e testi da `testiCampo`; «Apri progetto» nella sezione 01 e Esporta DST pieno, come negli altri; il
modulo e il timbro in una sezione loro (*Modulo e pezzi*), perché servono a pochi ricami; *Passaggi* con le scelte di tutti
i giorni e il resto in *Regolazioni fini*. La regola della barra: **si vede solo quello che serve allo strumento scelto**
(`data-per` nell'HTML, `syncTools`), e l'aiuto è una frase, col resto a richiesta. Nessuna funzione tolta e nessun id dei
campi cambiato, salvo i file (`fileInput`, `progettoInput`, quelli comuni). Con Simula acceso la tela è del simulatore:
uno strumento o un cambio al ricamo lo spengono.

---
titolo: Punto croce — le X si costruiscono una alla volta, e il filo si sposta per mezze gambe
tipo: decisione
tool: [cross-stitch]
data: 2026-12-28
---

Il 2026-12-28 Lorenzo: *«qui il punto croce in realtà non lavora veramente creando delle X ma si muove riempendo lo
spazio in modo che alla fine sembrino delle X. Non è corretto, bisogna costruire delle X con i passaggi nascosti»*. Come
modello ha aperto in Stilista un suo programma *«che funziona bene, che fa i passaggi mai in vista sfruttando le mezze
diagonali»*, da analizzare e rifare. La griglia lì ruota da un oggetto all'altro per necessità di costruzione: *«non farci
caso»*.

**Rovescia [le tre fasi per blocco](cross-stitch-croci-a-fasi.md).** Là si diceva che da una stanghetta all'altra della
stessa X «per diagonali non ci si arriva». È vero solo da angolo ad angolo: le due gambe si incontrano al **centro**, e da
lì il filo cambia gamba.

**Cosa si è misurato nel programma di riferimento** (1.320 X, cella di circa 1,08 mm):
- tutti i punti, tranne 4 passi su 13.540, stanno su un reticolo di mezze gambe (0,76 mm, da un angolo al centro);
- la gamba **sopra** ha 5 passate intere su sé stessa: dispari, quindi si finisce all'angolo opposto, dove comincia la X
  dopo. Con le mezze gambe di arrivo e di partenza diventano 6;
- la gamba **sotto** ha 2 passate: sono l'andata e il ritorno del filo che si sposta;
- mai una gamba sotto cucita dopo la sua gamba sopra (0 casi);
- si lavora **riga per riga**: si va nascosti fino all'inizio della riga e si torna chiudendo una X alla volta. Le righe sono
  intere, una accanto all'altra, **tutte nello stesso verso** (vedi sotto: la prima versione del tool non lo rispettava);
- dentro i pieni la gamba sotto è spesso **a metà**: 596 X hanno le due metà, 693 una sola, 31 nessuna;
- nelle catene sottili ci sono circa 290 passi di lato dritti, da centro a centro; fra pezzi staccati, 98 salti.

**Il metodo del tool** (`packages/punto-croce/src/croci.ts`). Le X che si toccano, anche di spigolo, sono un gruppo. Ogni X
si chiude in una volta: le gambe sotto intere, dal centro si cambia gamba, le gambe sopra intere. Dentro un gruppo: nessun
salto, nessun tratto orizzontale o verticale.

**Passate uguali sotto e sopra (2026-12-29).** Il riferimento ne ha 5 sopra e 1 o 2 sotto, e la prima versione lo copiava.
Lorenzo, vista la simulazione punto per punto: *«le passate del filo devono corrispondere. Se io chiedo 2 passate è due sopra
e due sotto, se chiedo 3 tre sopra e tre sotto. Con eccezione se c'è bisogno di fare passaggi prima delle X vere. Ti chiedo
poi anche di limitare le mezze gambe solo dove necessario»*. Quindi:
- i passaggi vanno a zig-zag su **gambe intere** delle X ancora da chiudere, e quelle gambe contano fra le passate chieste;
- le mezze gambe sono due per X (dalla gamba sotto a quella sopra si passa solo dal centro), più due dove le gambe intere
  non arrivano: gli angoli sono su due reti, come i colori di una scacchiera. In un pieno, 2,08 per X;
- le passate non devono più essere dispari: dal centro si può andare a uno o all'altro capo della gamba sopra;
- con 1 passata l'eccezione si vede: la X dove si è passati sulla gamba sopra ne ha 2, perché l'ultima deve coprire quella
  sotto.

**X intere: decide il disegno.** Viste le due versioni a confronto (gamba sotto a metà come nel riferimento, o intera),
Lorenzo: *«dipende da come è disegnato, ovviamente se è tutto pieno giusto che sia pieno. Altrimenti se ci sono i buchi
giusto rimangano i buchi»*. Quindi ogni X disegnata ha la gamba sotto completa, e dove il disegno è vuoto non passa niente:
un buco, anche di una cella, si aggira sotto le X attorno.

**Differenza dal riferimento, scelta da me:** niente passi di lato dritti nelle catene sottili.

**Dove si vede ancora qualcosa.** Due X che si toccano solo di spigolo lungo la gamba **sotto**: il filo esce dal centro
della X appena chiusa ripassando sulla sua mezza gamba sotto, e al centro sta sopra. È mezza gamba, sulla X stessa.

**L'ordine delle righe (2026-12-29).** Lorenzo: *«mi fai vedere come hai capito che deve essere fatto il punto croce? perché
il dst che avevi letto lavorava in maniera diversa»*. Aveva ragione: la prima versione cambiava verso da una riga all'altra e
ne spezzava qualcuna, e qui c'era scritto «riga per riga come nel riferimento» senza averlo confrontato. Riletto: in tutte e
10 le figure piene uguali del file le righe sono intere, in fila e nello stesso verso, e nessuna X si tocca di nuovo dopo
chiusa. Ora il tool chiude quelle X nella stessa sequenza, una per una (390 su 390).
- Il **verso** lo decide la gamba sopra: il suo capo verso la riga dopo deve toccarla anche se quella rientra di una X. Con
  «\» si va a sinistra scendendo e a destra salendo; con «/» il contrario.
- Si comincia **dall'alto o dal basso**, dal lato che spezza meno righe; la base sempre dall'alto.
- Nelle catene sottili il file segue la stessa regola, ma il lato di partenza è scelto a mano pezzo per pezzo: lì l'ordine
  del tool non è identico.
- La gamba sotto resta intera anche nei pieni (il file ne ha spesso metà): è la scelta di Lorenzo del 28.

**V e croci nello stesso filo (2026-12-29).** Prima bastava una V a riportare tutto il filo al metodo vecchio, senza dirlo:
la X restava aperta in mediana per il 74% del lavoro e il filo ci ripassava. Lorenzo l'ha visto usando il tool (*«passa e poi
ripassa un sacco di volte su varie diagonali»*) e ha approvato tre correzioni: prima gli altri punti e poi le croci, sempre a
X vere; il punto scelto per l'immagine cambia anche il pennello; si parte dalla croce. I pezzi staccati si finiscono uno
alla volta (oltre 60 pezzi misti, tutti insieme, per il tempo di calcolo).

**Confini.** Il Riempimento punto croce non cambia: ha le sue strade (parametro `realCross`, acceso solo dal Punto croce).

**Come si applica:** «come nel riferimento» si scrive solo dopo aver messo in fila le due sequenze e averle confrontate, non
guardando passate e reticolo. Se un filo non può usare il metodo nuovo, il tool deve dirlo. La gamba cucita
passando è un *punto*, non un *passaggio*, finché serve alle passate: altrimenti un salto a mano la toglie e la X resta monca.
E prima di dire che un vincolo è geometrico,
controllare che il reticolo abbia tutti i punti che la macchina può usare: qui mancava il centro.

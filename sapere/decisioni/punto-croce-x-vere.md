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
- si lavora **riga per riga**: si entra nella riga, si va nascosti fino in fondo e si torna chiudendo una X alla volta;
- dentro i pieni la gamba sotto è spesso **a metà**: 596 X hanno le due metà, 693 una sola, 31 nessuna;
- nelle catene sottili ci sono circa 290 passi di lato dritti, da centro a centro; fra pezzi staccati, 98 salti.

**Il metodo del tool** (`packages/punto-croce/src/croci.ts`). Le X che si toccano, anche di spigolo, sono un gruppo. Il
filo va avanti sotto le X ancora aperte e torna chiudendole: le due metà della gamba sotto, dal centro mezza gamba sopra,
poi la gamba sopra intera avanti e indietro. Dentro un gruppo: nessun salto, nessun tratto orizzontale o verticale.

**Passate.** Quelle chieste sono della gamba sopra, portate a dispari per difetto (6 → 5 intere, più una coi passaggi); la
gamba sotto ne ha 2. Con 2 passate chieste: 2 sopra e 2 sotto.

**X intere: decide il disegno.** Viste le due versioni a confronto (gamba sotto a metà come nel riferimento, o intera),
Lorenzo: *«dipende da come è disegnato, ovviamente se è tutto pieno giusto che sia pieno. Altrimenti se ci sono i buchi
giusto rimangano i buchi»*. Quindi ogni X disegnata ha la gamba sotto completa, e dove il disegno è vuoto non passa niente:
un buco, anche di una cella, si aggira sotto le X attorno.

**Differenza dal riferimento, scelta da me:** niente passi di lato dritti nelle catene sottili.

**Dove si vede ancora qualcosa.** Due X che si toccano solo di spigolo lungo la gamba **sotto**: il filo esce dal centro
della X appena chiusa ripassando sulla sua mezza gamba sotto, e al centro sta sopra. È mezza gamba, sulla X stessa.

**Confini.** Vale per i fili di **sole croci**. Un filo con V e croci insieme si cuce come prima. Il Riempimento punto
croce non cambia: ha le sue strade (parametro `realCross`, acceso solo dal Punto croce).

**Come si applica:** la mezza gamba sotto è un *punto*, non un *passaggio*, anche quando il filo sta solo andando avanti:
altrimenti un salto a mano o un ridisegno la toglie e la X resta monca. E prima di dire che un vincolo è geometrico,
controllare che il reticolo abbia tutti i punti che la macchina può usare: qui mancava il centro.

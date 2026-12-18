---
titolo: Riempimento punto croce — una base piena e sopra i colori in percentuale, sparsi o ad agglomerati
tipo: tool
tool: [riempimento-croce]
data: 2026-12-15
---

**Stato: tool nuovo, in «In sviluppo». Non è ancora stato cucito su macchina.** Codice in `apps/riempimento-croce/`; il
motore dei passaggi è quello del Punto croce, in `packages/punto-croce`.

## Da dove nasce
Lorenzo, 2026-12-15: *«creare un'interfaccia a partire da questo che crei un riempimento di punto croce con percentuale di
colore. L'obiettivo è come sempre a partire da un dxf o svg di contorni, indicare i colori necessari, selezionare quale di
questi è base e quindi riempie tutto, poi indicare la percentuale di presenza dei colori sovrastanti, indicare se creare
più agglomerati o più spartizione omogenea, come sempre il numero di passaggi. Indicare anche se uno o più colori può
andare sopra ai colori già messi, esempio un colore finale che può ricamarsi ovunque senza tenere in considerazione sotto
c'è altro ricamo o meno. Inoltre su tutti indicare se si vuole una percentuale di sovrapposizione generale oppure se si
preferisce che i colori siano di partenza separati. Ovviamente rimane la gestione delle grandezze dei riquadri, la
possibilità di scegliere il tipo di punto e disegnare con pennello o eliminare con gomma.»*

## Come sono state lette le sue parole (scelte mie, da confermare)
- **La percentuale è sui punti della forma**: 20% = un riquadro su cinque, contati e non tirati a sorte. La base non ne ha
  una: sta sotto a tutto, anche sotto i colori.
- **La sovrapposizione generale** dice quanti punti *di ogni colore* vanno sopra i colori già messi (20 = uno su cinque);
  0 = separati, ed è il valore di partenza. La quota del colore resta esatta in tutti e due i casi.
- **«Sopra tutto»** è per singolo colore e non guarda cosa c'è sotto; la sovrapposizione generale per lui non conta.
- **Se i colori separati non ci stanno** (somma oltre il 100%) l'ultimo prende quello che resta, e il tool lo dice.
- **La gomma toglie i colori e lascia la base**; il pennello col colore di base fa lo stesso. Un buco nella base si fa con
  un'area vuota nel disegno.
- **I ritocchi restano** cambiando percentuali, variante o riquadri: stanno nello stesso posto del pezzo, in mm.

## Come si scelgono i punti
Ogni colore dà un punteggio ai riquadri e prende i più alti, quindi la quota è sempre esatta. Agglomerati = rumore sfumato
(macchie larghe circa quanto chiesto). Omogenei = si parte dal caso e si corregge: il punto più stretto si sposta nel vuoto
più largo finché conviene. In mezzo, la media dei due. La prima versione solo corretta a giri lasciava coppie attaccate e
vuoti; la seconda ammucchiava i punti sui bordi, perché lì di vicini ce n'è meno: oltre il bordo ora si conta la densità
media. Al 10% nessun punto ne tocca un altro di lato.

## I passaggi: sulle V, area per area (2026-12-16)
Lorenzo, dopo aver provato il tool: *«non stai gestendo i passaggi, sono tutti salti lunghi, deve muoversi sulle V ma
ricamare per aree il più possibile»*. Partire da «mai in vista» era sbagliato: qui fra un'area e l'altra spesso sotto c'è solo
la base, e il filo non poteva che saltare (168 salti sul pannello di serie, fino a 91 mm).

- **Di serie non si salta.** Il filo va da un'area all'altra sulle stanghette che ci sono davvero (della base, degli altri
  colori, sue), cambiando strada al centro delle croci. Preferisce i punti suoi e quelli che i colori dopo copriranno.
- **Un'area = i riquadri dello stesso colore che si toccano, anche di spigolo.** Si finisce prima di uscirne; l'ordine è
  quello che lascia meno filo fra una e l'altra. **Un colore alla volta** (Lorenzo, 2026-12-16: *«va bene
  un colore alla volta»*): non tutti i colori di una zona prima della prossima, che vorrebbe un cambio ago per zona.
- **Misure, stesso pannello, agglomerati 0 / 50 / 100**: salti da 339 / 168 / 26 a 0; filo in vista 1,4 / 0,7 / 0,2 m, tutto
  sulle stanghette. Lasciando fare al vecchio motore coi passaggi in vista erano 2,1 / 1,1 / 0,3 m, quasi tutti fuori.
- **Mai dritto in vista** (Lorenzo, 2026-12-16, su un pezzo a V: *«ora i passaggi sono orizzontali o verticali, evitiamoli se
  sono in vista (non coperti da ricamo), inseriamo delle V per eliminare i passaggi o dei movimenti in orizzontale (mezze
  V)»*). Lungo una riga il filo fa delle V. Fra una riga e l'altra non c'è una gamba in comune: si passa con una **mezza V
  lunga**, dalla cima di una V alla punta di quella sotto, parallela alle due gambe fra cui sta. Le V di passaggio si cuciono
  con le passate del colore (con un numero pari, una in meno: bisogna arrivare dall'altra parte).
  - Sul pannello 90 × 90 a V (sormonto 40%): da 355 mm orizzontali e 1.740 verticali a **zero**, sempre senza salti. In
    cambio più filo: circa il 25%, e qualche V in più delle percentuali chieste.
  - Le V di passaggio **non** contano nella percentuale. Se il colore risulta troppo presente, si può toglierle dalla quota.
  - Restano dritti solo: lo scalino del sormonto fra due croci (0,9 mm, sotto l'angolo) e la base di sole diagonali.
- **La zona di lavoro** (Lorenzo, 2026-12-18: *«nel nuovo tool inserisci la gestione del ricamo per aree, in modo da evitare
  che il ricamo torni su aree già ricamate troppe volte, ma finisca tutti i punti vicini e poi si sposti»*). Coi punti sparsi
  (al 40%) le celle che si toccano anche solo di spigolo fanno **un'area sola grande come il pezzo**: il motore la cuciva a
  righe da un lato all'altro e tornava di continuo dove era già passato. Ora un'area non esce da un quadrato di
  **Zona di lavoro** (di serie 12 mm, 0 = come prima): si finisce il quadrato, poi si va al più vicino.
  - Misura: quante volte l'ago rientra in un quadretto di 10 mm dopo aver cucito altrove almeno 150 mm. Base + 40% + 15% + 6%,
    pannelli 150 × 150 e 300 × 200, V (sormonto 40%) e croce: **da 14.300 a 6.100 ritorni** (punti sparsi: V 702 → 460,
    croce 796 → 300 sul 150 × 150), sempre 0 salti, filo totale **−3%**.
  - Provati 8, 10, 12, 15, 20 mm, e rettangoli più larghi che alti: 8–12 è il meglio, 20 già perde metà del guadagno.
  - Il prezzo: con la V a **macchie grandi** (agglomerati 100) il filo cresce del 14% (più cambi di riga con la mezza V).
    Se dà fastidio si alza la zona o si mette 0 per quel lavoro.
  - Un progetto salvato prima si riapre a 0, così il ricamo è lo stesso. **Lezione**: la prima versione metteva la
    distanza in linea d'aria nell'ordine delle aree anche a 0, e cambiava tutti i 26 lavori provati; la prova del DST
    riaperto non poteva accorgersene (confronta il codice nuovo con sé stesso). Ora a 0 la distanza non conta, e quei
    26 lavori sono identici byte per byte al ricamo di prima. Per dire «identico» si confronta col codice vecchio.
- **Il filo sopra la base si vede**: è del suo colore. Se a macchina dà fastidio: più agglomerati, o «mai in vista» coi tagli.
- Codice in `apps/riempimento-croce/src/strade.ts`. Il Punto croce non è cambiato.

## Cosa si era misurato prima, con «mai in vista» di serie (pezzo demo 160 × 110, riquadri di 3 mm, 30 + 20 + 8%)
- **Più i colori sono sparsi, più salti**: coi passaggi mai in vista, 533 salti omogenei, 296 misti, 46 ad agglomerati.
  Coi passaggi in vista i salti vanno a zero, ma restano in vista 3,6, 1,9 e 0,7 metri di filo.
- **Dentro una croce isolata il motore saltava** fra una diagonale e l'altra (sul demo 1702 salti omogenei e 1102 misti): qui il filo torna
  al centro sulla diagonale cucita e va all'altro angolo sotto quella che viene. È la regola di Lorenzo del 2026-10-07 (*«i
  passaggi del punto croce devono passare sulle stanghette della X»*). Nel Punto croce non è stato cambiato.
- **Cercare passaggi nascosti lunghissimi non conviene**: su 11.000 riquadri di 1,2 mm 50 secondi di calcolo. Dentro un'area ci si ferma a 60 mm.
- **La base a croci con «mai in vista» saltava** da un lato all'altro a ogni fascia: la base passa sul suo stesso filo, quindi
  per lei la regola non vale. Ora è un filo solo.

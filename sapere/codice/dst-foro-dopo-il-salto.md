---
titolo: Il foro all'arrivo del salto — il primo tratto di ogni blocco del DST non si cuciva
tipo: codice
tool: [tutti]
data: 2026-11-30
---

**Dove sta il foro dopo un salto in un DST.** Un record-salto sposta il telaio e **non buca**. Il record-punto che viene
dopo sposta il telaio e buca **alla fine** del suo spostamento. Quindi, dopo un salto, il primo foro di un blocco è alla
fine del primo tratto, non dove il salto è arrivato. Per cucire anche il primo tratto ci vuole un foro lì: un record-punto
lungo 0 subito dopo il salto (o dopo il cambio d'ago, o all'inizio del file).

**Cosa succedeva.** Fino al 2026-11-30 `buildDst` (`packages/core/src/dst.ts`) scriveva salto al primo punto, poi i
punti: il tratto dal primo al secondo punto di ogni blocco non era cucito, in macchina come in Stilista. Se ne è accorto
Lorenzo sul DST del Punto croce: «mancano parti delle V… su Stilista, ma sul tool ci sono» — la gamba prima di ogni
forbice, con al suo posto la linea blu del salto. Provato su Stilista con tre DST minuscoli (due V per file, porte
5373–5375): com'era, 2 punti letti per blocco (manca l'inizio), con o senza taglio e col salto lungo; con un punto (0, 0)
dopo il salto, 3. Il taglio non c'entra: capitava dopo ogni salto.

**Perché la nostra andata e ritorno non se ne accorgeva.** `readDst` metteva il punto d'arrivo del salto in testa al
blocco, come se lì l'ago bucasse: `readDst(buildDst(p))` tornava agli stessi punti, e riscrivendo si riottenevano gli
stessi byte. Lettore e scrittore sbagliavano allo stesso modo, quindi si davano ragione. E il referto contava i
record-punto, non i fori: nessun numero era diverso da quello atteso.

**Ora.** `buildDst` scrive un punto lungo 0 dopo il salto a ogni blocco, compreso il primo. Se il blocco comincia già con
un punto ripetuto (zone-pattern ne ha qualcuno), è quello il foro e non se ne aggiunge un altro. `readDst` non conta il
foro come un punto in più. Un blocco letto senza foro, come in tutti i DST di Stilista (61 blocchi su 62 nel file del
raso omogeneo) e nei nostri DST di prima, ha `foro: false`, e `buildDst` lo riscrive senza: passando dal Compositore un
ricamo di Stilista non cambia. `misuraDst` conta il foro fra i punti (è un record-punto, la macchina buca), ma non fra i
punti corti né come punto più corto.

**Le prove.** In `test/motore.mjs`, per ogni tool, `senzaForo` conta i blocchi del DST esportato che dopo un salto non
bucano all'arrivo: devono essere 0. In `test/smoke.mjs` un DST con tagli, salti, cambio d'ago e un blocco che comincia
già col punto ripetuto: un foro per blocco, mai due di fila, gli stessi punti riletti, andata e ritorno byte per byte. I
conteggi dei punti delle prove di prima crescono di uno per blocco: sono quelli misurati.

**Come si applica.** Per leggere davvero cosa cuce un DST, contare i fori: il primo tratto di un blocco conta solo se il
blocco comincia con un punto lungo 0. E le andate e ritorno vanno controllate anche contro chi legge il file da fuori
(Stilista), non solo contro il nostro lettore.

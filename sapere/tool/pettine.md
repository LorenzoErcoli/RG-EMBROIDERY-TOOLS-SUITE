---
titolo: Punto pettine sfrangiato — linee di base curve con un pettine di denti verso il chiaro
tipo: tool
tool: [pettine]
data: 2026-12-30
---

Codice in `apps/pettine/`. La storia fino al 2026-09 è in [`STATO.md`](../../STATO.md) (sezione del tool `pettine`); qui
le decisioni dal 2026-12-30 in poi e quello che serve sapere per preparare un file.

## Le decisioni di Lorenzo (2026-12-30)
- **Ogni filo può avere la sua densità**: *«aggiungi la possibilità di cambiare densità per ogni filo, di default tutto
  uguale»*. **Perché**: su una tomaia il grigio, colore nuovo, *«dovrebbe essere un po' più denso del bianco»*, e
  la densità era una sola. **Come si applica**: `passoPerFilo`; un filo senza numero usa la densità comune. Il sormonto lo
  cuce il filo più chiaro, quindi segue la densità del più chiaro. Mai sotto 1 mm.
- **L'ultima riga di un colore ha il dente anche all'indietro**: *«dove finisce il colore e rimane il dietro del punto
  pettine, quindi l'ultima riga, che faccia anche un piccolo dente al contrario, quindi che si spostasse un po' più su la
  linea e il dente è avanti e dietro, così magari si vede meno il finale della linea»*. **Perché**: il pettine punta al
  chiaro e il suo dietro lo copre la riga dopo; all'ultima riga resta una linea dritta. **Come si applica**:
  `denteDietroMm`; la linea si sposta verso il chiaro di metà del dente, mai più di mezzo passo fra le linee.
- **I vuoti si chiudono da soli, spostando sotto quello che sta sotto**: *«i vuoti possono essere gestiti meglio, anche
  spostando quello che sta sotto più sotto in quei punti in maniera automatica»*. **Perché**: con lo sconfinamento basso
  (0,5 mm, per avere bordi netti) sul confine fra due blocchi restava una striscia di tessuto; alzarlo dappertutto sporca
  i bordi, infittire tutto costa filo. **Come si applica**: `chiudiVuoti`.

## Come si chiudono i vuoti
- Un **vuoto** è tessuto a più di 0,6 mm da ogni filo, in macchie da 0,25 mm² in su. La misura vecchia («Scoperto», celle
  da mezzo millimetro) arrotonda per eccesso e una fessura larga 1,5 mm non la vedeva.
- **Prima si girano i denti**: la direzione di un dente è a caso dentro l'apertura, quindi fra due denti può restare un buco.
  Un dente vicino si punta sul buco, dentro l'apertura e il suo blocco, solo se copre più di quello che scopre.
- **Poi si allunga il blocco di sotto**, dove sul confine resta una macchia da 0,5 mm² in su: quello che si cuce prima (la
  tinta più chiara), di 1,5 mm, poi 2,5, poi 3,5 se non basta. Quello sopra non si tocca.
- Si prova al massimo tre volte e si tiene il risultato con meno vuoti. Sul pannello grande il tempo non cambia: la parte
  lenta è la cucitura, che si fa una volta sola.
- **Provato e lasciato**: allungare anche per i buchi piccoli (241 punti invece di 66) portava i salti da 9 a 15.
- Parte spento, come il dente all'indietro.

## Come decide il dente all'indietro
- Si guarda **punto per punto**, non riga per riga: una base è a vista dove nessun dente di una riga **cucita dopo** le
  passa vicino. Una riga può essere coperta per metà.
- I tratti a vista sotto i 4 mm non contano; ai capi di un tratto lo spostamento va a zero in 2 mm.
- Davanti la punta del dente resta dov'era: la copertura non cambia. A un bordo netto anche il dente all'indietro si ferma,
  ma non scende sotto 1,15 mm (1 mm di punto minimo più
  l'arrotondamento del DST: con 1,05 su una tomaia uscivano 4 punti a 0,98): lì può passare il bordo di qualche decimo.
- **Parte spento** (0), perché i progetti di prima e i valori di partenza diano lo stesso file di prima.

## Cosa vuole il file dei blocchi (visto preparando una tomaia)
- Conta solo `<g id="Livello_N">`: **un livello è un blocco con una direzione sola**, non un colore. Con un livello per colore
  il DST esce vuoto. Un gruppo con un altro nome finisce dentro il livello che lo precede.
- Dentro un livello, dove due forme si accavallano, vince la più scura.
- I fili vanno dal più chiaro al più scuro, secondo la tinta scritta nel file: è quella a decidere l'ordine degli aghi.
- Fuori dalle forme il motore riempie fino a 6 mm, ma non oltre la tavola: il margine della tavola decide quanto si sborda.
- La fotografia può essere un disegno fatto apposta: bordo netto dove il dente si deve fermare, sfumato dove deve passare.

## Da vedere cucendo
Niente di quanto sopra è ancora provato in macchina: né la densità diversa per filo, né se il dente all'indietro
nasconde davvero la linea, né se 2 mm è la misura giusta, né se i
vuoti chiusi a disegno lo sono anche sul tessuto, dove il filo tira.

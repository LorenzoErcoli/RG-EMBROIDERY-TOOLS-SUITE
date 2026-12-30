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
nasconde davvero la linea, né se 2 mm è la misura giusta.

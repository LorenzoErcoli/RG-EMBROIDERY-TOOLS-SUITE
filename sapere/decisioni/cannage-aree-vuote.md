---
titolo: Cannage rafia — nelle aree vuote non si cuce, e i passaggi camminano sul loro bordo
tipo: decisione
tool: [cannage-rafia]
data: 2026-12-15
---

Lorenzo, 2026-12-15: *«nel tool del cannage va inserita la possibilità di gestire le aree vuote con i passaggi sul
bordo delle aree»*.

**La regola.** Una tinta col ruolo **Area vuota (non ricamare)** è un buco (R5): dentro non si cuce, e il filo che
deve andare dall'altra parte non la attraversa, cammina sul suo bordo dalla parte più corta. Vale in tutti gli stop,
sul cartamodello dritto e su quello curvo. I fori presi da Stilista prendono il ruolo da soli.

**Non cambia la decisione del 16/09 sulla cornice** (*«devono sempre passare dentro»*, niente cammino sul contorno):
quella parla del bordo del **pezzo**. Il bordo del vuoto è un lato in più nella rete dei lati dei rombi, e la cornice
lo prende quando accorcia la strada. Nelle prove le due regole non si sono mai scontrate.

## Cosa succedeva prima

Misurato con quattro rombi tolti dal disegno a zone del cartamodello dritto di prova e nessun ruolo: contorno e
griglia giravano attorno al buco, ma basi, linee e cornice ci passavano sopra (225 e 111 mm di filo nelle basi, 66
nelle linee, 53 nella cornice). Un buco **senza** ruolo si comporta ancora così: i progetti salvati si riaprono
uguali.

## Come si applica (`apps/cannage-rafia/src/vuoti.ts`)

- **Il bordo da percorrere** è la curva a distanza costante dalle aree (`livello` e `incatena` del core): aree vicine,
  accavallate o concave danno da sole un anello giusto.
- **Griglia**: una passata per linea, il giro lo mette la rete di sicurezza (`fuoriDaiVuoti`), che è l'ultima a parlare
  su ogni stop: quello che cade dentro si toglie e al suo posto c'è il giro sul bordo.
- **Basi**: il rombo si **taglia** (`polygonDifference` nel core, `voids` in `buildZonePlan`) e il motivo si appoggia
  sul rombo intero, così resta in fase coi vicini. Passare il vuoto come buco al ritaglio non andava: il filo faceva
  il giro di tutto il vuoto, anche fuori dal rombo, con punti da 40-50 mm.
- **Linee**: quello che sta oltre il vuoto si cuce insieme, dall'ultima linea del gruppo che lo attraversa: due giri
  per gruppo invece di otto.
- **Punta di un vuoto dentro un rombo**: ogni colonna della base sta metà di qua e metà di là, e il filo girava attorno
  alla punta a ogni colonna (24 passate sullo stesso filo). Ora si cuce una parte, un giro, l'altra
  (`unGiroPerParte`): al massimo 5.
- **I fori del disegno coperti da un'area vuota si richiudono** (`senzaForiCoperti`): comanda l'area.
- **Il contorno a impunture** non si cuce attorno al vuoto.

## Da confermare con Lorenzo

- La **distanza dal bordo**: 0,5 mm di serie, come nella striatura (broccato 0,3, interlace 0,6, Generatore sul
  bordo). È un campo del pannello.
- Il **contorno a impunture** (stop 1) solo attorno al pezzo: serve anche attorno al vuoto, per il piazzamento?

// Cannage rafia — GLI STOP DIVISI PER IL CAMBIO SPOLINA (Lorenzo, 2026-12-15).
//
// «Dividere i vari blocchi filo in base al numero di punti per il cambio spolina … cercando sempre di finire l'oggetto,
// quindi lo stop si interrompe sempre ai lati del pannello, mai dentro e mai in mezzo.» Uno stop è fatto di RIGHE: le file
// di rombi nelle basi, i gruppi di quattro linee, le righe di giri nella cornice, le linee da bordare. Si interrompe solo
// alla fine di una riga; il passaggio che portava alla riga dopo non serve più e non si cuce. Il conto riparte a ogni
// stop: al cambio di stop la spolina si può sempre cambiare.
import type { Punto } from './linee';

/** Uno stop visto a righe: `parte(da, a)` sono i suoi tratti dalla riga `da` alla riga `a` comprese, coi passaggi in mezzo. */
export type Divisibile = { righe: number; parte: (da: number, a: number) => Punto[][] };

/** Un posto nel filo: quale tratto, quale punto. */
export type Posto = { tratto: number; punto: number };
/** Dove comincia e dove finisce una riga. */
export type Riga = { inizio: Posto; fine: Posto };

/** I tratti dalla riga `da` alla `a`. Quello che sta prima della prima riga e dopo l'ultima (le termogarze) va con loro. */
export function trattiDelleRighe(blocchi: Punto[][], righe: Riga[], da: number, a: number): Punto[][] {
  const i = da === 0 ? { tratto: 0, punto: 0 } : righe[da].inizio;
  const f = a === righe.length - 1 ? { tratto: blocchi.length - 1, punto: Infinity } : righe[a].fine;
  return blocchi.slice(i.tratto, f.tratto + 1).map((b, k) => {
    const t = i.tratto + k;
    return b.slice(t === i.tratto ? i.punto : 0, t === f.tratto ? f.punto + 1 : undefined);
  }).filter((b) => b.length > 1);
}

/** Uno stop fatto di tratti staccati, uno per oggetto (la bordatura: un tratto per linea). */
export const unaRigaPerTratto = (blocchi: Punto[][]): Divisibile => ({ righe: blocchi.length, parte: (da, a) => blocchi.slice(da, a + 1) });

/**
 * Come raggruppare le righe: il minor numero di pezzi in cui nessuno supera `massimo`, e a parità di pezzi i più simili
 * fra loro. Una riga che da sola lo supera resta intera, da sola. `passaggi[i]` sono i punti fra la riga i e la i+1.
 */
export function raggruppaRighe(punti: number[], passaggi: number[], massimo: number): [number, number][] {
  const n = punti.length;
  const migliore: { pezzi: number; scarto: number; da: number }[] = [{ pezzi: 0, scarto: 0, da: 0 }];
  for (let fine = 1; fine <= n; fine++) {
    let best = { pezzi: Infinity, scarto: Infinity, da: fine - 1 }, somma = 0;
    for (let da = fine - 1; da >= 0; da--) {
      somma += punti[da] + (da < fine - 1 ? passaggi[da] : 0);
      if (da < fine - 1 && somma > massimo) break;
      const prima = migliore[da], pezzi = prima.pezzi + 1, scarto = prima.scarto + somma * somma;
      if (pezzi < best.pezzi || (pezzi === best.pezzi && scarto < best.scarto)) best = { pezzi, scarto, da };
    }
    migliore.push(best);
  }
  const gruppi: [number, number][] = [];
  for (let fine = n; fine > 0; fine = migliore[fine].da) gruppi.unshift([migliore[fine].da, fine - 1]);
  return gruppi;
}

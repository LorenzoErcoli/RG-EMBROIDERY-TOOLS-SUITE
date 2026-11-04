// Un ricamo finto per provare la pagina senza Stilista: non viene da nessun file. Un rettangolo a righe con dentro i casi
// che la diagnosi deve riconoscere: una strada di andata e ritorno coperta dalle righe dopo, una riga cucita un'altra volta,
// un ritorno finale che non copre più niente, e una fermatura che non conta.
import { TAG_FERMATURA, type OggettoCucito } from './doppi';

const LARGHEZZA_UM = 60_000, RIGHE_UM = 500, PUNTO_UM = 3_200;

type Punto = readonly [number, number, number];

/** Una riga da x0 a x1 a quota y, con un punto ogni `PUNTO_UM` da una griglia fissa di fori (sfasata di `fase`). */
function riga(y: number, x0: number, x1: number, fase = 0): Punto[] {
  const verso = x1 >= x0 ? 1 : -1;
  const fori: number[] = [x0];
  const primo = Math.ceil((Math.min(x0, x1) - fase) / PUNTO_UM) * PUNTO_UM + fase;
  const interni: number[] = [];
  for (let x = primo; x < Math.max(x0, x1); x += PUNTO_UM) if (x !== x0 && x !== x1) interni.push(x);
  if (verso < 0) interni.reverse();
  fori.push(...interni, x1);
  return fori.map((x) => [x, y, 0]);
}

/** Tante righe a serpentina fra due quote. */
function righe(y0: number, y1: number): Punto[] {
  const out: Punto[] = [];
  let k = 0;
  for (let y = y0; y <= y1; y += RIGHE_UM, k++) {
    const fase = (k % 4) * 800;
    out.push(...(k % 2 ? riga(y, LARGHEZZA_UM, 0, fase) : riga(y, 0, LARGHEZZA_UM, fase)));
  }
  return out;
}

export interface OggettoEsempio extends OggettoCucito { colore: string; righeMm: number }

export function ricamoEsempio(): OggettoEsempio[] {
  // la fermatura: su e giù sullo stesso tratto, coi punti col tag che per ipotesi la riconosce
  const fermatura: Punto[] = [0, 1, 2, 3, 4].map((k) => [k % 2 ? 1_100 : 0, 10_000, TAG_FERMATURA]);
  // la strada lungo y = 10 mm, andata e ritorno sugli stessi fori: poi ci passano sopra le righe
  const strada = [...riga(10_000, 0, LARGHEZZA_UM), ...riga(10_000, LARGHEZZA_UM, 0).slice(1)];
  const primo: Punto[] = [...fermatura, ...strada, ...righe(0, 20_000)];
  // la riga y = 15 mm cucita un'altra volta nello stesso verso, un ritorno sull'ultima riga, a fine ricamo: dopo non passa più niente
  const secondo: Punto[] = [...riga(15_000, 0, LARGHEZZA_UM), ...riga(20_500, 0, LARGHEZZA_UM), ...righe(21_000, 26_000)];
  const fine = secondo[secondo.length - 1];
  secondo.push(...riga(fine[1], fine[0], fine[0] > 0 ? 0 : LARGHEZZA_UM).slice(1));
  return [
    { indice: 0, ago: 1, colore: '#2b6cb0', righeMm: RIGHE_UM / 1000, punti: primo },
    { indice: 1, ago: 2, colore: '#c05621', righeMm: RIGHE_UM / 1000, punti: secondo },
  ];
}

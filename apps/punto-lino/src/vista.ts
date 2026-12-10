// La vista «Tessuto»: il filo grosso come cucito, con l'orlo scuro, per vedere chi passa sopra. Solo a schermo (R15): gli
// strati che escono in SVG e DST restano quelli del motore. Puro, senza DOM.
import type { ExportLayer, Point } from '@rg/core';

/** Lo spessore di partenza e i limiti del cursore, in mm. */
export const FILO_VISTA_MM = 0.45, FILO_VISTA_MIN_MM = 0.1, FILO_VISTA_MAX_MM = 2;
/** Quanta parte dello spessore prende il filo dentro l'orlo, e quanto è scuro l'orlo. */
const DENTRO = 0.78, SCURO = 0.62;

const scuro = (colore: string): string => '#' + [1, 3, 5].map((i) => Math.round(parseInt(colore.slice(i, i + 2), 16) * SCURO).toString(16).padStart(2, '0')).join('');

/** I tratti dritti di un percorso, in ordine: si cambia tratto a ogni curva e a ogni ritorno. */
export function trattiDritti(pl: Point[]): Point[][] {
  const tratti: Point[][] = [];
  for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1], b = pl[i], dx = b.x - a.x, dy = b.y - a.y;
    if (!dx && !dy) continue;
    const t = tratti[tratti.length - 1];
    if (t) {
      const p = t[t.length - 2], q = t[t.length - 1], ex = q.x - p.x, ey = q.y - p.y;
      const storto = Math.abs(ex * dy - ey * dx) > 1e-6 * Math.hypot(ex, ey) * Math.hypot(dx, dy);
      if (!storto && ex * dx + ey * dy > 0) { t.push(b); continue; }
    }
    tratti.push([a, b]);
  }
  return tratti;
}

/**
 * Gli strati da guardare: ogni tratto dritto è l'orlo scuro e poi il filo, nell'ordine di cucitura. Così l'incrocio si legge
 * anche fra due fili dello stesso colore, e chi si cuce dopo copre davvero chi c'era.
 */
export function vistaTessuto(strati: ExportLayer[], filoMm: number): ExportLayer[] {
  return strati.flatMap((l) => l.polylines.flatMap((pl) => trattiDritti(pl)).flatMap((t, k): ExportLayer[] => {
    const linea = [[t[0], t[t.length - 1]]];
    return [
      { id: `${l.id}-orlo-${k}`, color: scuro(l.color), strokeMm: filoMm, polylines: linea },
      { id: `${l.id}-filo-${k}`, color: l.color, strokeMm: filoMm * DENTRO, polylines: linea },
    ];
  }));
}

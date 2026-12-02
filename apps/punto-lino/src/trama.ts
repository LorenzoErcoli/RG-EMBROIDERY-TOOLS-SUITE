// La trama: a quale passata tocca ogni riga e ogni colonna della griglia. Come nell'esempio di Lorenzo, ogni linea si
// cuce UNA volta sola e le passate si dividono la griglia: anche la ripetizione dei colori (×2) la divide, non la rifà
// (Lorenzo, 2026-12-02). Niente DOM.

/** Un numero a caso fra 0 e 1, sempre gli stessi per lo stesso seme (mulberry32). */
export function caso(seme: number): () => number {
  let a = (Math.round(seme) * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** La prima e l'ultima linea stanno SUL bordo, come nell'esempio: rientrano di un niente, meno di mezzo decimo del DST. */
const RIENTRO_MM = 0.01;

/** Dove cadono le linee: il passo si allarga di poco perché la griglia chiuda pari (come nell'esempio: 1,02 invece di 1). */
export function lineeGriglia(da: number, a: number, passoMm: number): { passo: number; quote: number[] } {
  const n = Math.max(1, Math.floor((a - da) / passoMm + 1e-6)), lungo = a - da - 2 * RIENTRO_MM;
  return { passo: (a - da) / n, quote: Array.from({ length: n + 1 }, (_, i) => da + RIENTRO_MM + (i * lungo) / n) };
}

/**
 * Una passata per ogni linea. Con casualità 0 i turni sono regolari e proporzionati alle quote (1 2 3 1 2 3…); con 100
 * le linee si mescolano tutte. In mezzo se ne mescola quella parte. Quante linee ha ogni passata non cambia mai.
 */
export function assegna(quante: number, quote: number[], casualitaPct: number, rnd: () => number): number[] {
  const tot = quote.reduce((s, q) => s + q, 0);
  const credito = quote.map(() => 0);
  const turni: number[] = [];
  for (let i = 0; i < quante; i++) {
    let scelta = 0;
    quote.forEach((q, k) => { credito[k] += q / tot; if (credito[k] > credito[scelta] + 1e-9) scelta = k; });
    credito[scelta] -= 1;
    turni.push(scelta);
  }
  const mossi = turni.map((_, i) => i).filter(() => rnd() * 100 < casualitaPct);
  for (let k = mossi.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [turni[mossi[k]], turni[mossi[j]]] = [turni[mossi[j]], turni[mossi[k]]];
  }
  return turni;
}

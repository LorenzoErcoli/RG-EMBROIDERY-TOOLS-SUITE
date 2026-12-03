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
export function lineeGriglia(da: number, a: number, passoMm: number, linee?: number): { passo: number; quote: number[] } {
  const n = linee && linee > 1 ? linee - 1 : Math.max(1, Math.floor((a - da) / passoMm + 1e-6)), lungo = a - da - 2 * RIENTRO_MM;
  return { passo: (a - da) / n, quote: Array.from({ length: n + 1 }, (_, i) => da + RIENTRO_MM + (i * lungo) / n) };
}

/** Mescola fra loro una parte degli elementi: quanti ce n'è di ogni tipo non cambia. */
function mescola(v: number[], pct: number, rnd: () => number): void {
  const mossi = v.map((_, i) => i).filter(() => rnd() * 100 < pct);
  for (let k = mossi.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [v[mossi[k]], v[mossi[j]]] = [v[mossi[j]], v[mossi[k]]];
  }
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
  mescola(turni, casualitaPct, rnd);
  return turni;
}

// ---------------------------------------------------------------- il check: un rapporto di fasce che si ripete

/** Una fascia del rapporto: tante linee di fila dello stesso colore (numero del filo, da 0). */
export interface Fascia { colore: number; linee: number }

/** Il rapporto intero: a specchio va e torna, senza ripetere la prima fascia e l'ultima (A B C → A B C B). */
export function rapportoIntero(fasce: Fascia[], specchio: boolean): Fascia[] {
  return specchio && fasce.length > 2 ? [...fasce, ...fasce.slice(1, -1).reverse()] : fasce;
}

export const lineeDelRapporto = (fasce: Fascia[]): number => fasce.reduce((n, f) => n + f.linee, 0);

/**
 * Quante linee servono perché sul bordo non resti una fascia tagliata: il numero più vicino a `ideale` che finisce a
 * fine fascia. `nonDiPiu`: solo meno linee, perché di più porterebbero il passo sotto il punto minimo.
 */
export function lineeIntere(ideale: number, fasce: Fascia[], nonDiPiu: (linee: number) => boolean): number {
  let meglio = 0, n = 0;
  for (let i = 0; n <= ideale * 2 + lineeDelRapporto(fasce); i++) {
    n += fasce[i % fasce.length].linee;
    if (n < 2 || (n > ideale && nonDiPiu(n) && meglio)) continue;
    if (!meglio || Math.abs(n - ideale) < Math.abs(meglio - ideale)) meglio = n;
  }
  return meglio;
}

/** Il colore di ogni linea. `inizio` è la linea del rapporto che cade sulla prima della griglia. */
export function coloriDelCheck(quante: number, fasce: Fascia[], inizio: number): number[] {
  const giro = fasce.flatMap((f) => Array.from({ length: f.linee }, () => f.colore)), R = giro.length;
  return Array.from({ length: quante }, (_, i) => giro[(((i + inizio) % R) + R) % R]);
}

/** Quale linea del rapporto cade sulla prima della griglia, se il centro della prima fascia sta nel mezzo del pezzo. */
export const inizioCentrato = (quante: number, fasce: Fascia[]): number => Math.floor(fasce[0].linee / 2) - Math.floor(quante / 2);

/**
 * Una passata per ogni linea, nel check: il colore lo dice il rapporto (il disturbo ne scambia una parte), e le linee di
 * un colore si dividono fra le sue passate (`passateDi`).
 */
export function assegnaCheck(colori: number[], passateDi: (colore: number) => number[], disturboPct: number, casualitaPct: number, rnd: () => number): number[] {
  const col = [...colori];
  mescola(col, disturboPct, rnd);
  const out = col.map(() => 0);
  for (const c of [...new Set(col)].sort((a, b) => a - b)) {
    const passate = passateDi(c), sue = col.map((_, i) => i).filter((i) => col[i] === c);
    assegna(sue.length, passate.map(() => 1), casualitaPct, rnd).forEach((k, i) => { out[sue[i]] = passate[k]; });
  }
  return out;
}

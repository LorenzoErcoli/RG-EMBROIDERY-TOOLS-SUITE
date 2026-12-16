// Cannage rafia — GLI STOP DIVISI PER IL CAMBIO SPOLINA (Lorenzo, 2026-12-15).
//
// I punti per spolina sono un MASSIMO. Uno stop è fatto di OGGETTI (un rombo della base, un giro di cornice, una linea
// andata e ritorno, una linea da bordare) e si interrompe solo fra un oggetto e l'altro, mai dentro. Le righe si possono
// tagliare: «poter tagliare le righe orizzontali ma sempre finire comunque l'unità oggetto». Il conto riparte a ogni stop.
//
// Al posto delle fermature ci sono gli SCARICHI: «impunture di 1 cm che poi devono essere nascoste dal ricamo successivo.
// Si mettono alla fine prima del cambio ago … e all'inizio del nuovo stop per permettere al filo di agganciarsi bene».
// Dove passano lo sa chi cuce l'oggetto: sul bordo del rombo (basi), sui lati da coprire (cornice), sul bordo del pezzo
// (linee, e la fine della cornice), dentro la fascia (bordatura). L'ultimo ricamo del programma, le linee della bordatura,
// non ha niente che copra uno scarico: lì una fermatura.
import type { Punto } from './linee';

/** Quanto è lungo uno scarico, mm (Lorenzo: 1 cm), e il suo punto. */
export const SCARICO_MM = 10;
export const PUNTO_SCARICO = 2;

/** Uno stop visto a oggetti: `parte(da, a)` sono i suoi tratti dall'oggetto `da` all'oggetto `a` compresi, scarichi compresi. */
export type Divisibile = {
  oggetti: number;
  parte: (da: number, a: number) => Punto[][];
  /** Vero se con l'oggetto `i` finisce una riga: a parità di cambi ci si ferma lì, sul lato del pezzo. */
  fineRiga: (i: number) => boolean;
};

/** Un posto nel filo: quale tratto, quale punto. */
export type Posto = { tratto: number; punto: number };
/** Dove comincia e dove finisce un oggetto, e i suoi scarichi: `attacco` arriva all'inizio, `stacco` parte dalla fine. */
export type Oggetto = { inizio: Posto; fine: Posto; fineRiga: boolean; attacco: Punto[]; stacco: Punto[] };

/** I punti a impunture da `da` lungo `strada`, per `mm` millimetri (`da` escluso). */
export function cammina(da: Punto, strada: Punto[], mm = SCARICO_MM, passo = PUNTO_SCARICO): Punto[] {
  const out: Punto[] = [];
  let a = da, fatti = 0, prossimo = passo;
  for (const b of strada) {
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    while (prossimo <= mm + 1e-9 && fatti + l >= prossimo - 1e-9) {
      const t = l ? (prossimo - fatti) / l : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      prossimo += passo;
    }
    fatti += l; a = b;
  }
  return out;
}

/**
 * Lo scarico sul bordo di una forma, da un suo punto: dei due versi quello con meno filo dove non conviene (`evita`).
 * A parità vince `primaGiu`: verso il basso se vero, verso l'alto se falso.
 */
export function scaricoSulBordo(anello: Punto[], da: Punto, evita?: (p: Punto) => boolean, primaGiu = true): Punto[] {
  const n = anello.length;
  if (n < 3) return [];
  let lato = 0, best = Infinity, q = da;
  for (let i = 0; i < n; i++) {
    const a = anello[i], b = anello[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((da.x - a.x) * dx + (da.y - a.y) * dy) / l2)), p = { x: a.x + dx * t, y: a.y + dy * t };
    const d = Math.hypot(p.x - da.x, p.y - da.y);
    if (d < best - 1e-9) { best = d; lato = i; q = p; }
  }
  const giro = Array.from({ length: n }, (_, k) => anello[(lato + 1 + k) % n]);
  const versi = [giro, giro.slice().reverse()].map((v) => cammina(q, v));
  const male = versi.map((v) => (evita ? v.filter(evita).length : 0));
  const scende = (v: Punto[]) => (v.length ? v[v.length - 1].y : 0);
  const primo = male[0] !== male[1] ? male[0] < male[1] : (scende(versi[0]) >= scende(versi[1])) === primaGiu;
  return versi[primo ? 0 : 1];
}

/** Fra gli anelli di un pezzo, quello più vicino a un punto. */
export function anelloVicino(anelli: Punto[][], p: Punto): Punto[] {
  let best: Punto[] = [], vicino = Infinity;
  for (const r of anelli) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
    if (d < vicino) { vicino = d; best = r; }
  }
  return best;
}

/** Una fermatura: quattro punti di 1 mm da `p` verso `q` e ritorno (`p` escluso, ci si finisce). */
export function fermatura(p: Punto, q: Punto): Punto[] {
  const l = Math.hypot(q.x - p.x, q.y - p.y) || 1, la = { x: p.x + (q.x - p.x) / l, y: p.y + (q.y - p.y) / l };
  return [la, { ...p }, { ...la }, { ...p }];
}

/** I tratti dall'oggetto `da` all'oggetto `a`, coi loro scarichi. Quello che sta prima del primo (le termogarze) va con lui. */
export function trattiDegliOggetti(blocchi: Punto[][], oggetti: Oggetto[], da: number, a: number): Punto[][] {
  const primo = oggetti[da], ultimo = oggetti[a];
  const tuttoPrima = da === 0 && (primo.inizio.tratto > 0 || primo.inizio.punto > 0);
  const i = tuttoPrima ? { tratto: 0, punto: 0 } : primo.inizio;
  const f = ultimo.fine;
  const tratti = blocchi.slice(i.tratto, f.tratto + 1).map((b, k) => {
    const t = i.tratto + k;
    return b.slice(t === i.tratto ? i.punto : 0, t === f.tratto ? f.punto + 1 : undefined);
  });
  if (tratti.length) {
    if (!tuttoPrima) tratti[0] = [...primo.attacco, ...tratti[0]];
    tratti[tratti.length - 1] = [...tratti[tratti.length - 1], ...ultimo.stacco];
  }
  return tratti.filter((b) => b.length > 1);
}

/** Gli scarichi di un tratto: `attacco` arriva al suo inizio, `stacco` parte dalla sua fine. */
export type Scarichi = { attacco: Punto[]; stacco: Punto[] };

/** Uno stop fatto di tratti staccati, uno per oggetto (la bordatura: un tratto per linea). */
export const unOggettoPerTratto = (blocchi: Punto[][], scarichi: Scarichi[]): Divisibile => ({
  oggetti: blocchi.length,
  parte: (da, a) => blocchi.slice(da, a + 1).map((b, k) => [...(k === 0 ? scarichi[da].attacco : []), ...b, ...(k === a - da ? scarichi[a].stacco : [])]),
  fineRiga: () => true,
});

/**
 * Come raggruppare gli oggetti: il minor numero di pezzi in cui nessuno supera `massimo`; a parità, meno tagli in mezzo a
 * una riga; a parità ancora, i pezzi più simili fra loro. Un oggetto che da solo lo supera resta intero, da solo.
 * `passaggi[i]` sono i punti fra l'oggetto i e il successivo, che tagliando lì non si cuciono.
 */
export function raggruppaOggetti(punti: number[], passaggi: number[], massimo: number, fineRiga: (i: number) => boolean = () => true): [number, number][] {
  const n = punti.length;
  type Stato = { pezzi: number; inMezzo: number; scarto: number; da: number };
  const meglio = (p: Stato, q: Stato) => p.pezzi - q.pezzi || p.inMezzo - q.inMezzo || p.scarto - q.scarto;
  const migliore: Stato[] = [{ pezzi: 0, inMezzo: 0, scarto: 0, da: 0 }];
  for (let fine = 1; fine <= n; fine++) {
    let best: Stato = { pezzi: Infinity, inMezzo: Infinity, scarto: Infinity, da: fine - 1 }, somma = 0;
    for (let da = fine - 1; da >= 0; da--) {
      somma += punti[da] + (da < fine - 1 ? passaggi[da] : 0);
      if (da < fine - 1 && somma > massimo) break;
      const prima = migliore[da];
      const stato = { pezzi: prima.pezzi + 1, inMezzo: prima.inMezzo + (da > 0 && !fineRiga(da - 1) ? 1 : 0), scarto: prima.scarto + somma * somma, da };
      if (meglio(stato, best) < 0) best = stato;
    }
    migliore.push(best);
  }
  const gruppi: [number, number][] = [];
  for (let fine = n; fine > 0; fine = migliore[fine].da) gruppi.unshift([migliore[fine].da, fine - 1]);
  return gruppi;
}

// QUALI CELLE PRENDE OGNI COLORE (Lorenzo, 2026-12-15): «un riempimento di punto croce con percentuale di colore…
// indicare i colori necessari, selezionare quale di questi è base e quindi riempie tutto, poi la percentuale di presenza
// dei colori sovrastanti, indicare se creare più agglomerati o più spartizione omogenea… se uno o più colori può andare
// sopra ai colori già messi… se si vuole una percentuale di sovrapposizione generale oppure i colori separati».
//
// - La percentuale è sulle celle della forma: 20% = una cella su cinque, ed è esatta (si contano le celle, non si tira a
//   sorte). La base non ha percentuale: sta sotto a tutto.
// - I colori si posano nell'ordine della lista, che è l'ordine degli aghi. Un colore va dove è libero; con una
//   sovrapposizione del s%, il s% delle sue celle va invece sopra i colori già posati. Un colore «Sopra tutto»
//   prende le sue celle ovunque, senza guardare cosa c'è sotto.
// - Dove: ogni cella ha un punteggio, e si prendono le più alte. Agglomerati = rumore sfumato (macchie della grandezza
//   chiesta); omogeneo = rumore corretto finché le celle scelte sono distanti fra loro; in mezzo, la media dei due.
//
// Nessun DOM. Stesso seme = stesse celle.
import { rowPitch, type CellMark, type Cells, type GridSpec, type Stitch } from '@rg/punto-croce';

/** Un colore della lista: l'ordine della lista è l'ordine degli aghi. */
export interface ColoreCroce {
  colore: string;
  /** % delle celle della forma. Per la base non conta: riempie tutto. */
  quota: number;
  punto: Stitch;
  passate: number;
  /** Si ricama ovunque, anche sopra i colori già posati. */
  sopra: boolean;
  /** Stop spento: non si vede e non si esporta. */
  spento?: boolean;
}

export interface ScelteCelle {
  /** 0 = omogeneo, 100 = agglomerati. */
  clusterPct: number;
  /** Quanto è grande un agglomerato, mm. */
  clusterMm: number;
  /** Quante celle di ogni colore vanno sopra i colori già posati, %. 0 = colori separati. */
  colorOverlapPct: number;
  seed: number;
}

/** I RITOCCHI a mano: cella → i punti che ci stanno sopra la base, in quest'ordine (vuoto = solo la base). */
export type Ritocchi = Map<number, CellMark[]>;
/** La chiave di un ritocco non dipende dalle colonne della griglia. */
export const RIGA = 100000;
export const chiave = (r: number, c: number): number => r * RIGA + c;

export interface EsitoCelle {
  /** Per colore, le sue celle (indice riga × colonne + colonna). Quella della base è vuota: la cuce il motore. */
  strati: Cells[];
  /** Le celle della forma. */
  celle: number;
  avvisi: string[];
}

/** Quanto lontano si guardano i punti omogenei: in parti della loro distanza media. */
const LARGO = 0.45;

/** Mulberry32: un numero fra 0 e 1, sempre gli stessi per lo stesso seme. */
function caso(seme: number): () => number {
  let a = seme >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Media pesata coi vicini (gaussiana, in celle), contando solo le celle accese di `dove`: ai bordi della forma non si scolorisce. */
function sfuma(v: Float64Array, dove: Uint8Array, cols: number, rows: number, sx: number, sy: number): Float64Array {
  const nucleo = (s: number): number[] => { const R = Math.max(1, Math.ceil(2.5 * s)); return Array.from({ length: R + 1 }, (_, i) => Math.exp((-i * i) / (2 * s * s))); };
  const passa = (src: Float64Array, k: number[], passo: number, n: number, altro: number, salto: number): Float64Array => {
    const out = new Float64Array(src.length);
    for (let q = 0; q < altro; q++) for (let i = 0; i < n; i++) {
      const o = q * salto + i * passo;
      let s = src[o] * k[0];
      for (let d = 1; d < k.length; d++) { if (i - d >= 0) s += src[o - d * passo] * k[d]; if (i + d < n) s += src[o + d * passo] * k[d]; }
      out[o] = s;
    }
    return out;
  };
  const kx = nucleo(sx), ky = nucleo(sy);
  const due = (src: Float64Array) => passa(passa(src, kx, 1, cols, rows, cols), ky, cols, rows, cols, 1);
  const num = due(Float64Array.from(v, (x, i) => (dove[i] ? x : 0))), den = due(Float64Array.from(dove));
  return num.map((x, i) => (den[i] > 1e-9 ? x / den[i] : 0));
}

/** I posti in classifica, da 0 (il più basso) a 1, fra le celle di `quali`. */
function classifica(v: Float64Array, quali: number[]): Float64Array {
  const ord = [...quali].sort((a, b) => v[a] - v[b] || a - b), out = new Float64Array(v.length);
  ord.forEach((k, i) => { out[k] = ord.length > 1 ? i / (ord.length - 1) : 1; });
  return out;
}

const primeN = (v: Float64Array, quali: number[], n: number): number[] => [...quali].sort((a, b) => v[b] - v[a] || a - b).slice(0, n);

/**
 * Sposta le celle scelte, una alla volta, da dove sono più fitte a dove c'è più vuoto (distanze gaussiane di larghezza
 * `sx` × `sy`, in celle). Fuori da `quali` (oltre il bordo, nelle aree vuote, sugli altri colori) si conta la densità media:
 * se no i punti si ammucchierebbero lungo i bordi, dove di vicini ce n'è meno.
 */
function rifinisci(scelte: number[], quali: number[], g: GridSpec, sx: number, sy: number): number[] {
  const { cols, rows } = g, E = new Float64Array(cols * rows), dentro = new Set(scelte);
  const RX = Math.ceil(2.5 * sx), RY = Math.ceil(2.5 * sy), nucleo: Array<[number, number, number]> = [];
  for (let y = -RY; y <= RY; y++) for (let x = -RX; x <= RX; x++) nucleo.push([x, y, Math.exp(-(x * x) / (2 * sx * sx) - (y * y) / (2 * sy * sy))]);
  const metti = (k: number, segno: number): void => {
    const r = Math.floor(k / cols), c = k - r * cols;
    for (const [x, y, w] of nucleo) if (c + x >= 0 && c + x < cols && r + y >= 0 && r + y < rows) E[k + y * cols + x] += segno * w;
  };
  for (const k of scelte) metti(k, 1);
  const buono = new Uint8Array(cols * rows), media = scelte.length / quali.length, tutto = nucleo.reduce((t, [, , w]) => t + w, 0);
  for (const k of quali) buono[k] = 1;
  for (const k of quali) {
    const r = Math.floor(k / cols), c = k - r * cols;
    let interno = 0;
    for (const [x, y, w] of nucleo) if (c + x >= 0 && c + x < cols && r + y >= 0 && r + y < rows && buono[k + y * cols + x]) interno += w;
    E[k] += media * (tutto - interno);
  }
  // ogni passo scorre tutte le celle: con pezzi enormi ci si ferma prima, è solo una rifinitura
  const passi = Math.min(2 * scelte.length, Math.ceil(1e8 / quali.length));
  for (let i = 0; i < passi; i++) {
    let stretta = -1, vuota = -1;
    for (const k of quali) { if (dentro.has(k)) { if (stretta < 0 || E[k] > E[stretta]) stretta = k; } else if (vuota < 0 || E[k] < E[vuota]) vuota = k; }
    // la cella stretta conta sé stessa (1): nel vuoto deve starci meglio davvero
    if (stretta < 0 || vuota < 0 || E[vuota] >= E[stretta] - 1 - 1e-9) break;
    metti(stretta, -1); dentro.delete(stretta);
    metti(vuota, 1); dentro.add(vuota);
  }
  return [...dentro];
}

/**
 * `n` celle fra `quali`. Il punteggio a macchie è `macchie` (già in classifica); quello omogeneo si corregge a giri: dove
 * le scelte sono fitte il punteggio scende, dove c'è un vuoto sale.
 */
function scegli(n: number, quali: number[], macchie: Float64Array, t: number, g: GridSpec, rnd: () => number): number[] {
  if (n <= 0 || !quali.length) return [];
  if (n >= quali.length) return quali;
  if (t >= 1) return primeN(macchie, quali, n);
  const N = g.cols * g.rows, dove = new Uint8Array(N);
  for (const k of quali) dove[k] = 1;
  let v: Float64Array = new Float64Array(N);
  for (const k of quali) v[k] = rnd();
  // la distanza media fra le scelte, in mm: in celle è diversa nei due versi, se la cella non è quadrata
  const pitch = rowPitch(g), passo = Math.sqrt((g.cellW * pitch * quali.length) / n);
  const sx = Math.max(0.5, (0.5 * passo) / g.cellW), sy = Math.max(0.5, (0.5 * passo) / pitch);
  const quota = n / quali.length;
  const giri = 14;
  for (let i = 0; i < giri; i++) {
    const acceso = new Float64Array(N);
    for (const k of primeN(v, quali, n)) acceso[k] = 1;
    const fitto = sfuma(acceso, dove, g.cols, g.rows, sx, sy);
    // a ogni giro un po' meno caso e un po' più distanza; la cella stessa pesa nel suo «fitto», quindi si toglie
    const proprio = 1 / (2 * Math.PI * sx * sy);
    const w = new Float64Array(N);
    for (const k of quali) w[k] = v[k] - (0.9 * (fitto[k] - acceso[k] * proprio)) / Math.max(quota, 0.02) * 0.35;
    v = classifica(w, quali);
  }
  // e infine si rifinisce: il punto più stretto va nel vuoto più largo, finché conviene
  const sparse = rifinisci(primeN(v, quali, n), quali, g, Math.max(0.6, (LARGO * passo) / g.cellW), Math.max(0.6, (LARGO * passo) / pitch));
  if (t <= 0) return sparse;
  for (const k of sparse) v[k] += 1;
  v = classifica(v, quali);
  const m = classifica(macchie, quali), w = new Float64Array(N);
  for (const k of quali) w[k] = (1 - t) * v[k] + t * m[k];
  return primeN(w, quali, n);
}

/** Le celle di ogni colore, coi ritocchi sopra. `mask`: le celle della forma (null = tutta la griglia). */
export function celleDeiColori(g: GridSpec, mask: Uint8Array | null, colori: ColoreCroce[], base: number, s: ScelteCelle, ritocchi: Ritocchi = new Map()): EsitoCelle {
  const N = g.cols * g.rows, tutte: number[] = [], forma = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (!mask || mask[k]) { tutte.push(k); forma[k] = 1; }
  const strati: Cells[] = colori.map(() => new Map()), avvisi: string[] = [];
  const preso = new Uint8Array(N);
  const t = Math.min(1, Math.max(0, s.clusterPct / 100)), sopraPct = Math.min(1, Math.max(0, s.colorOverlapPct / 100));
  const sigma = Math.max(1, s.clusterMm) / 2.6, sx = Math.max(0.6, sigma / g.cellW), sy = Math.max(0.6, sigma / rowPitch(g));
  colori.forEach((col, i) => {
    if (i === base) return;
    const n = Math.round((tutte.length * Math.min(100, Math.max(0, col.quota))) / 100);
    if (!n) return;
    // ogni colore il suo caso: cambiarne uno non sposta gli altri
    const rnd = caso(Math.imul(Math.round(s.seed) + 1, 7919) + (i + 1) * 104729);
    const grezzo = new Float64Array(N);
    for (const k of tutte) grezzo[k] = rnd();
    const macchie = t > 0 ? classifica(sfuma(grezzo, forma, g.cols, g.rows, sx, sy), tutte) : grezzo;
    let scelte: number[];
    if (col.sopra) scelte = scegli(n, tutte, macchie, t, g, rnd);
    else {
      const libere = tutte.filter((k) => !preso[k]), occupate = tutte.filter((k) => preso[k]);
      const su = Math.min(occupate.length, Math.round(n * sopraPct));
      const giu = Math.min(libere.length, n - su);
      scelte = [...scegli(giu, libere, macchie, t, g, rnd), ...scegli(su, occupate, macchie, t, g, rnd)];
      if (giu + su < n) avvisi.push(`colore ${i + 1}: ci sta solo il ${Math.round((100 * (giu + su)) / tutte.length)}% (chiesto ${Math.round(col.quota)}%). Alza la sovrapposizione o metti «Sopra tutto»`);
    }
    for (const k of scelte) { strati[i].set(k, { stitch: col.punto, color: i }); preso[k] = 1; }
  });
  applicaRitocchi(g, mask, strati, base, ritocchi);
  return { strati, celle: tutte.length, avvisi };
}

/** Mette i ritocchi sopra le celle calcolate (cambia `strati`). Fuori dalla forma un ritocco non conta. */
export function applicaRitocchi(g: GridSpec, mask: Uint8Array | null, strati: Cells[], base: number, ritocchi: Ritocchi): void {
  for (const [k, punti] of ritocchi) {
    const r = Math.floor(k / RIGA), c = k - r * RIGA, q = r * g.cols + c;
    if (r >= g.rows || c >= g.cols || (mask && !mask[q])) continue;
    for (const st of strati) st.delete(q);
    for (const p of punti) if (p.color !== base && strati[p.color]) strati[p.color].set(q, { ...p });
  }
}

/** I punti sopra la base in una cella, dal primo cucito all'ultimo. */
export const puntiIn = (strati: Cells[], q: number): CellMark[] => strati.flatMap((st) => { const m = st.get(q); return m ? [m] : []; });

/** Una griglia e dove comincia sul pezzo, mm. */
export interface GrigliaPosata { grid: GridSpec; x0: number; y0: number }

/**
 * I ritocchi portati su un'altra griglia: ognuno resta dov'è sul pezzo. `scala` = quanto è cresciuto il pezzo (cambia la
 * larghezza reale): allora resta nello stesso punto del disegno.
 */
export function riportaRitocchi(da: GrigliaPosata, a: GrigliaPosata, rit: Ritocchi, scala = 1): Ritocchi {
  const out: Ritocchi = new Map(), pa = rowPitch(da.grid), pb = rowPitch(a.grid);
  if (!rit.size) return out;
  for (let r = 0; r < a.grid.rows; r++) for (let c = 0; c < a.grid.cols; c++) {
    const px = (c + 0.5) * a.grid.cellW, py = r * pb + a.grid.cellH / 2;
    const x = scala === 1 ? px + a.x0 - da.x0 : px / scala, y = scala === 1 ? py + a.y0 - da.y0 : py / scala;
    const rr = Math.round((y - da.grid.cellH / 2) / pa), cc = Math.floor(x / da.grid.cellW + 1e-6);
    if (rr < 0 || cc < 0 || rr >= da.grid.rows || cc >= da.grid.cols) continue;
    const v = rit.get(chiave(rr, cc));
    if (v) out.set(chiave(r, c), v);
  }
  return out;
}

/** I ritocchi dopo aver tolto, spostato o cambiato di ruolo un colore: `nuovo(i)` = il suo posto di adesso, −1 = tolto. */
export function rinumeraRitocchi(rit: Ritocchi, nuovo: (i: number) => number): Ritocchi {
  return new Map([...rit].map(([k, punti]) => [k, punti.map((p) => ({ ...p, color: nuovo(p.color) })).filter((p) => p.color >= 0)]));
}

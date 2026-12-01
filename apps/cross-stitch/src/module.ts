// RICAVA MODULO (Lorenzo, 2026-10-01, sul Fair Isle: «in primis definire il modulo. Il programma deve
// muoversi realizzando moduli… dovremmo trovare il modo di creare un modulo che si ripete»).
//
// Da un'immagine di una maglia a motivo ripetuto: quanto è grande il motivo che si ripete (in pixel),
// quante V ci stanno, il colore di ogni V e i fili. Misurato sul Fair Isle di Lorenzo
// (sapere/decisioni/cross-stitch-fair-isle-strisce.md):
//
// 1. Il PERIODO del motivo, in x e in y: il minimo della differenza fra l'immagine e sé stessa
//    spostata. Sul Fair Isle 429 × 657 px.
// 2. Le COLONNE: i bordi di colore cadono sempre fra due V; il passo che li allinea meglio, fra quelli
//    che dividono il periodo in un numero intero di V (72; a pari merito il passo più largo, perché
//    metà passo allinea gli stessi bordi).
// 3. Le RIGHE: dai colori NON si trovano (provati: purezza delle celle, concordanza fra copie, bordi —
//    tutti indifferenti fra 84 e 132). Le dà la trama del filo, che in verticale si ripete a ogni
//    riga o a righe alterne: si prende il multiplo che fa la V più vicina a quadrata (112). Senza
//    trama, V quadrate.
// 4. Il COLORE di ogni V: il centro della cella, in tutte le copie del motivo; i colori in gruppi
//    nello spazio Lab (vicino a come vede l'occhio: in RGB l'azzurro e il verde poco saturi finivano
//    nei grigi); ogni V prende il gruppo della maggioranza delle sue copie.
// 5. Il modulo VERO: se le due metà (in x o in y) sono uguali, a meno del rumore sui bordi, il modulo
//    è la metà, per maggioranza (Fair Isle: 72 × 112 = 4 copie di 36 × 56).
// 6. I colori FINTI: un gruppo fatto quasi solo di V isolate (in media al più 2 V per pezzo) è il
//    bordo sfumato fra due colori, non un filo (Fair Isle: 127 pezzi, 106 V isolate, 1,3 V di media).
//    Le sue V prendono il colore che hanno intorno.
//
// Nessun DOM.

import type { CellEdit, CellMark, Cells, GridSpec, Pixels } from './model';

export interface ModuleOptions {
  /** Quanti colori cercare (prima di togliere quelli finti). */
  colors: number;
  /** Colonne e righe del modulo nell'immagine, se si vogliono imporre (0 = trovale). */
  cols?: number;
  rows?: number;
  /**
   * Il modulo a fascia: si ripete solo in larghezza. Il periodo si cerca solo in x; in altezza il modulo è tutto il
   * pezzo d'immagine, meno le righe di sola base sopra e sotto.
   */
  band?: boolean;
}

export interface FoundModule {
  /** Il modulo: colonne × righe di V, e il colore (indice in palette) di ogni V, riga per riga. */
  cols: number;
  rows: number;
  map: number[];
  /** I fili, '#rrggbb', nell'ordine: prima il più diffuso (la base), poi dal più chiaro al più scuro. */
  palette: string[];
  /** Quante V di ogni filo nel modulo. */
  counts: number[];
  /** Il motivo nell'immagine: periodo in px e V. */
  periodPx: { w: number; h: number };
  imageCells: { cols: number; rows: number };
  /** Colori finti tolti (bordi sfumati). */
  removed: number;
  /** V del modulo su cui le copie non erano d'accordo. */
  uncertain: number;
  /** Dove sta il modulo nell'immagine (px dell'immagine analizzata): la sua V (0, 0) e la sua misura. */
  guidePx: { x: number; y: number; w: number; h: number };
  /** Per la fascia: le righe di sola base tolte sopra e sotto. */
  trimmed?: { top: number; bottom: number };
}

// ------------------------------------------------------------ colore

type Lab = [number, number, number];
function toLab(r: number, g: number, b: number): Lab {
  const f = (u: number) => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; };
  const R = f(r), G = f(g), B = f(b);
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const h = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  X = h(X); Y = h(Y); Z = h(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
const d2 = (p: number[], q: number[]) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

// ------------------------------------------------------------ 1. il periodo

/** Il periodo del motivo lungo un asse: lo spostamento con la differenza media più bassa. */
function period(L: Float32Array, W: number, H: number, axis: 'x' | 'y'): number {
  const n = axis === 'x' ? W : H;
  const lo = Math.max(8, Math.round(n * 0.05)), hi = Math.round(n * 0.6);
  const diff = (d: number, step: number) => {
    let s = 0, k = 0;
    for (let y = 0; y + (axis === 'y' ? d : 0) < H; y += step) {
      for (let x = 0; x + (axis === 'x' ? d : 0) < W; x += step) {
        const i = y * W + x, j = axis === 'x' ? i + d : i + d * W;
        s += Math.abs(L[i] - L[j]); k++;
      }
    }
    return s / k;
  };
  // prima grossolana (uno spostamento su due, un pixel su sei), poi fine intorno ai tre migliori
  const coarse: Array<[number, number]> = [];
  for (let d = lo; d <= hi; d += 2) coarse.push([d, diff(d, 6)]);
  coarse.sort((a, b) => a[1] - b[1]);
  let best = 0, bestV = Infinity;
  for (const [c] of coarse.slice(0, 3)) for (let d = Math.max(lo, c - 3); d <= Math.min(hi, c + 3); d++) { const v = diff(d, 2); if (v < bestV) { bestV = v; best = d; } }
  return best;
}

// ------------------------------------------------------------ 2. le colonne (bordi di colore)

/** Il colore liscio (media 5×5, separabile): toglie la trama del filo. */
function smooth(data: ArrayLike<number>, W: number, H: number): Float32Array {
  const tmp = new Float32Array(W * H * 3), sm = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 2; x < W - 2; x++) for (let c = 0; c < 3; c++) {
    let s = 0; for (let b = -2; b <= 2; b++) s += data[4 * (y * W + x + b) + c];
    tmp[3 * (y * W + x) + c] = s / 5;
  }
  for (let y = 2; y < H - 2; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let s = 0; for (let a = -2; a <= 2; a++) s += tmp[3 * ((y + a) * W + x) + c];
    sm[3 * (y * W + x) + c] = s / 5;
  }
  return sm;
}

/** Bordi di colore netti lungo un asse: posizione e forza. */
/**
 * centroid: il bordo al baricentro della rampa (la variazione sopra soglia) invece che al massimo: con
 * la trama del filo la rampa è increspata e i massimi cadono ai suoi capi, ±2 px (in verticale).
 */
function colorEdges(sm: Float32Array, W: number, H: number, axis: 'x' | 'y', centroid = false): Array<[number, number]> {
  const dist = (i: number, j: number) => Math.hypot(sm[3 * i] - sm[3 * j], sm[3 * i + 1] - sm[3 * j + 1], sm[3 * i + 2] - sm[3 * j + 2]);
  const out: Array<[number, number]> = [];
  const along = axis === 'x' ? W : H, across = axis === 'x' ? H : W;
  const at = (line: number, t: number) => (axis === 'x' ? line * W + t : t * W + line);
  const g = new Float32Array(along);
  for (let line = 4; line < across - 4; line += 2) {
    for (let t = 1; t < along - 1; t++) g[t] = dist(at(line, t + 1), at(line, t - 1));
    if (centroid) {
      for (let t = 4; t < along - 4; t++) {
        if (g[t] <= 40) continue;
        // due bordi vicini (una V di 6 px, rampe di 5-6) fanno una rampa sola: si separano dove la
        // variazione scende sotto il 70% del massimo
        let sw = 0, st = 0, top = 0;
        for (; t < along - 4 && g[t] > 40; t++) {
          if (top && g[t] < g[t - 1] && g[t] <= g[t + 1] && g[t] < 0.7 * top) { out.push([st / sw + 0.5, top]); sw = 0; st = 0; top = 0; }
          sw += g[t]; st += g[t] * t; top = Math.max(top, g[t]);
        }
        out.push([st / sw + 0.5, top]);
      }
      continue;
    }
    // i massimi della variazione; su un pianoro (bordo netto dopo la media: la variazione è costante
    // per qualche pixel) un bordo solo, al centro — sull'immagine sintetica se ne contavano 3-5
    for (let t = 4; t < along - 4; t++) {
      if (g[t] <= 40 || g[t] <= g[t - 1]) continue;
      let e = t;
      while (e + 1 < along - 4 && Math.abs(g[e + 1] - g[t]) < 1e-3) e++;
      // +0,5: la posizione è contata al centro dei pixel, il bordo fra due pixel sta mezzo pixel più in là
      if (g[e + 1] < g[t]) out.push([(t + e) / 2 + 0.5, g[t]]);
      t = e;
    }
  }
  return out;
}

/** Quanto i bordi cadono a multipli di `p` (0..1), e dove (la fase, in px). */
function alignment(edges: Array<[number, number]>, p: number): { c: number; phase: number } {
  let cs = 0, sn = 0, w = 0;
  for (const [v, k] of edges) { const a = (2 * Math.PI * v) / p; cs += k * Math.cos(a); sn += k * Math.sin(a); w += k; }
  const phase = (((Math.atan2(sn, cs) / (2 * Math.PI)) * p) % p + p) % p;
  return { c: w ? Math.hypot(cs, sn) / w : 0, phase };
}

/** Le V in un periodo: il numero intero che allinea meglio i bordi (il passo più largo fra i quasi migliori). */
function cellsInPeriod(edges: Array<[number, number]>, per: number, minPx = 4, maxPx = 40): { n: number; phase: number; c: number } {
  const res: Array<{ n: number; c: number; phase: number }> = [];
  for (let n = Math.max(1, Math.ceil(per / maxPx)); per / n >= minPx; n++) { const a = alignment(edges, per / n); res.push({ n, c: a.c, phase: a.phase }); }
  if (!res.length) return { n: 1, phase: 0, c: 0 };
  const top = Math.max(...res.map((r) => r.c));
  // il migliore; a pari merito (metà passo allinea gli stessi bordi) il passo più largo
  return res.filter((r) => r.c >= 0.98 * top).sort((a, b) => a.n - b.n)[0];
}

// ------------------------------------------------------------ 3. le righe (la trama)

/** Il passo della trama del filo lungo y: il picco della luminosità passa-alto per riga. */
function texturePeriodY(L: Float32Array, W: number, H: number, minP: number, maxP: number): number | null {
  const pk = texturePeaks(L, W, H, minP, maxP);
  return pk.length ? pk[0].p : null;
}
/** I picchi della trama lungo y che spiccano sulla media (1,6 volte), dal più forte. */
function texturePeaks(L: Float32Array, W: number, H: number, minP: number, maxP: number): Array<{ p: number; pw: number }> {
  // passa-alto: luminosità meno la media 13×13
  const r = 6;
  const rowsum = new Float64Array(H);
  const tmp = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += L[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[y * W + x] = s / (2 * r + 1); s += L[y * W + Math.min(W - 1, x + r + 1)] - L[y * W + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { rowsum[y] += L[y * W + x] - s / (2 * r + 1); s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
  const spec: Array<{ p: number; pw: number }> = [];
  for (let p = minP; p <= maxP; p += 0.02) {
    let re = 0, im = 0;
    for (let y = 0; y < H; y++) { const a = (2 * Math.PI * y) / p; re += rowsum[y] * Math.cos(a); im += rowsum[y] * Math.sin(a); }
    spec.push({ p, pw: Math.hypot(re, im) });
  }
  if (!spec.length) return [];
  const mean = spec.reduce((a, q) => a + q.pw, 0) / spec.length;
  // un picco vero spicca sulla media
  return spec.filter((q, i) => q.pw > 1.6 * mean && (i === 0 || q.pw >= spec[i - 1].pw) && (i === spec.length - 1 || q.pw >= spec[i + 1].pw)).sort((a, b) => b.pw - a.pw);
}

/**
 * IL PASSO DELLE V IN UN PEZZO D'IMMAGINE (Lorenzo, 2026-10-02: «mi aspetto che posso selezionare il
 * perimetro che identifica il modulo»): quanti px è una V e una riga, e dove cade un bordo vicino al
 * centro del pezzo, dai bordi di colore. Su un passo continuo (il riquadro non è un multiplo esatto), stretto quanto basta
 * a non perdere la fase sull'ampiezza del pezzo; il passo più largo che allinea i bordi quasi quanto
 * il migliore (anche metà passo li allinea). null su un asse se i bordi non dicono niente.
 */
export function cellStep(px: Pixels, rowRatio = 1, minPx = 3, maxPx = 60): { x: { step: number; phase: number } | null; y: { step: number; phase: number } | null } {
  const { rgba, width: W, height: H } = px;
  if (W < 16 || H < 16) return { x: null, y: null };
  const sm = smooth(rgba, W, H);
  // i bordi raccolti per posizione (al mezzo pixel): poche posizioni, molto peso
  const edgesOf = (axis: 'x' | 'y') => {
    const bins = new Map<number, number>();
    for (const [v0, k] of colorEdges(sm, W, H, axis, true)) { const v = Math.round(v0 * 4) / 4; bins.set(v, (bins.get(v) ?? 0) + k); }
    return [...bins];
  };
  // la fase misurata dal centro del pezzo (dove sta il riquadro): con un passo appena sbagliato, dal
  // bordo del pezzo la fase scivolava di quasi un pixel
  const centered = (edges: Array<[number, number]>, step: number, n: number) => {
    const ph = alignment(edges.map(([v, k]) => [v - n / 2, k] as [number, number]), step).phase;
    return (((n / 2 + ph) % step) + step) % step;
  };
  /** Il passo che allinea meglio i bordi fra lo e hi (il più largo fra i quasi migliori). */
  const scan = (edges: Array<[number, number]>, n: number, lo: number, hi: number) => {
    if (edges.length < 6) return null;
    hi = Math.min(hi, n / 3);
    const res: Array<{ p: number; c: number; phase: number }> = [];
    const dp = (p: number) => Math.max(0.005, (p * p) / (6 * n));
    for (let p = lo; p <= hi; p += dp(p)) res.push({ p, ...alignment(edges, p) });
    // il picco è stretto: si affina intorno ai migliori e al loro doppio (senza, il passo vero preso
    // di lato perdeva contro la sua metà)
    for (const q0 of [...res].sort((q, r) => r.c - q.c).slice(0, 10)) for (const c0 of [q0.p, 2 * q0.p]) {
      if (c0 > hi) continue;
      const d = dp(c0);
      for (let p = c0 - 1.5 * d; p <= c0 + 1.5 * d; p += d / 12) res.push({ p, ...alignment(edges, p) });
    }
    const top = res.length ? Math.max(...res.map((r) => r.c)) : 0;
    // Fair Isle: il passo vero allinea 0,18, il resto sotto 0,15
    if (top < 0.1) return null;
    const best = res.filter((r) => r.c >= 0.95 * top).sort((q, r) => r.p - q.p)[0];
    return { step: best.p, phase: centered(edges, best.p, n) };
  };
  const x = scan(edgesOf('x'), W, minPx, maxPx);
  if (!x) return { x: null, y: null };
  // le righe dalla trama del filo, come in findModule: i bordi in verticale di una maglia vera sono a
  // zig-zag (la V) e davano 6,6 o 9,4 px invece di 5,87. La trama ha più picchi (Fair Isle: due righe,
  // 11,74 px, e uno finto a 7,15 che in certi pezzi è il più forte): una riga = un picco diviso 1..4,
  // entro il 15% di quanto la griglia si aspetta (rowRatio = altezza di una riga / larghezza di una V),
  // il picco più forte. Il più vicino e basta prendeva i lobi di fianco al picco vero.
  const L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = 0.3 * rgba[4 * i] + 0.59 * rgba[4 * i + 1] + 0.11 * rgba[4 * i + 2];
  const want = x.step * rowRatio;
  let ch: number | null = null;
  for (const pk of texturePeaks(L, W, H, want * 0.6, want * 4.2)) {
    for (let k = 1; k <= 4 && ch === null; k++) if (Math.abs(pk.p / k / want - 1) <= 0.15) ch = pk.p / k;
    if (ch !== null) break;
  }
  const y = ch ? { step: ch, phase: centered(edgesOf('y'), ch, H) } : null;
  return { x, y };
}

// ------------------------------------------------------------ il modulo

export function findModule(px: Pixels, opts: ModuleOptions): FoundModule {
  const { rgba: data, width: W, height: H } = px;
  const L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2];

  // 1. il periodo
  const MW = period(L, W, H, 'x'), MH = opts.band ? H : period(L, W, H, 'y');

  // 2. le colonne
  const sm = smooth(data, W, H);
  const ex = colorEdges(sm, W, H, 'x');
  const colsFound = cellsInPeriod(ex, MW);
  const MC = opts.cols && opts.cols > 0 ? opts.cols : colsFound.n;
  const cw = MW / MC;
  const ox = alignment(ex, cw).phase;

  // 3. le righe
  let MR = opts.rows && opts.rows > 0 ? opts.rows : 0;
  if (!MR) {
    const T = texturePeriodY(L, W, H, cw * 0.6, cw * 4.2);
    const cands: number[] = [];
    if (T) for (let k = 1; k <= 4; k++) cands.push(Math.round((MH / T) * k));
    else cands.push(Math.round(MH / cw));
    MR = cands.sort((a, b) => Math.abs(MH / a - cw) - Math.abs(MH / b - cw))[0];
  }
  const ch = MH / MR;
  const ey = colorEdges(sm, W, H, 'y');
  // la fascia con le righe date: il pezzo d'immagine è già la fascia, agganciata alle righe (niente fase)
  const oy = opts.band && opts.rows ? 0 : alignment(ey, ch).phase;

  // 4. il colore di ogni V, in tutte le copie
  const samples: Array<{ key: number; rgb: number[]; lab: Lab }> = [];
  const x0g = ox % cw, y0g = oy % ch;
  for (let j = 0; y0g + (j + 1) * ch <= H; j++) for (let i = 0; x0g + (i + 1) * cw <= W; i++) {
    const xa = Math.round(x0g + i * cw + cw * 0.25), xb = Math.max(xa + 1, Math.round(x0g + i * cw + cw * 0.75));
    const ya = Math.round(y0g + j * ch + ch * 0.25), yb = Math.max(ya + 1, Math.round(y0g + j * ch + ch * 0.75));
    const s = [0, 0, 0]; let n = 0;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const k = 4 * (y * W + x); s[0] += data[k]; s[1] += data[k + 1]; s[2] += data[k + 2]; n++; }
    const rgb = s.map((v) => v / n);
    // la V (j, i) dell'immagine è la V (j mod MR, i mod MC) del motivo, contando dalla prima V intera
    samples.push({ key: (j % MR) * MC + (i % MC), rgb, lab: toLab(rgb[0], rgb[1], rgb[2]) });
  }

  // colori in Lab: k-means++ con più avvii (generatore fisso: stesso risultato a ogni giro)
  const K = Math.max(2, Math.min(12, opts.colors));
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let best: { err: number; lbl: number[] } | null = null;
  for (let run = 0; run < 8; run++) {
    const cen: number[][] = [samples[Math.floor(rnd() * samples.length)].lab];
    while (cen.length < K) {
      const ds = samples.map((c) => Math.min(...cen.map((q) => d2(c.lab, q))));
      const tot = ds.reduce((a, b) => a + b, 0);
      let t = rnd() * tot, i = 0; while (i < ds.length - 1 && t > ds[i]) { t -= ds[i]; i++; }
      cen.push([...samples[i].lab]);
    }
    let lbl: number[] = new Array(samples.length).fill(-1);
    for (let it = 0; it < 30; it++) {
      let changed = 0;
      const acc = Array.from({ length: K }, () => [0, 0, 0, 0]);
      for (let i = 0; i < samples.length; i++) {
        const c = samples[i].lab; let b = 0, bd = d2(c, cen[0]);
        for (let k = 1; k < K; k++) { const dd = d2(c, cen[k]); if (dd < bd) { bd = dd; b = k; } }
        if (lbl[i] !== b) { lbl[i] = b; changed++; }
        const a = acc[b]; a[0] += c[0]; a[1] += c[1]; a[2] += c[2]; a[3]++;
      }
      for (let k = 0; k < K; k++) if (acc[k][3]) cen[k] = [acc[k][0] / acc[k][3], acc[k][1] / acc[k][3], acc[k][2] / acc[k][3]];
      if (!changed) break;
    }
    const err = samples.reduce((a, c, i) => a + d2(c.lab, cen[lbl[i]]), 0);
    if (!best || err < best.err) best = { err, lbl };
  }
  const lbl = best!.lbl;
  const med = (arr: number[]) => { const s = [...arr].sort((p, q) => p - q); return s[s.length >> 1]; };
  const rgbOf = Array.from({ length: K }, (_, k) => { const m = samples.filter((_, i) => lbl[i] === k); return m.length ? [0, 1, 2].map((q) => Math.round(med(m.map((c) => c.rgb[q])))) : [0, 0, 0]; });

  // ogni V del motivo: la maggioranza delle sue copie
  const votes = Array.from({ length: MR * MC }, () => new Map<number, number>());
  samples.forEach((c, i) => { const v = votes[c.key]; v.set(lbl[i], (v.get(lbl[i]) ?? 0) + 1); });
  let map = votes.map((v) => { let b = 0, bn = -1; for (const [k, n] of v) if (n > bn) { bn = n; b = k; } return b; });
  let cols = MC, rows = MR, uncertain = 0;
  // la fascia non si ripete in altezza: le righe sono solo quelle che stanno intere nell'immagine (l'ultima, a
  // metà fuori, non ha campioni e usciva di un colore a sé)
  if (opts.band) {
    const nj = Math.max(2, Math.floor((H - y0g) / ch));
    if (nj < rows) { map = map.slice(0, nj * cols); votes.length = nj * cols; rows = nj; }
  }

  // 5. il modulo vero: metà uguali (a meno del rumore) → la metà, per maggioranza
  const reduce = (axis: 'x' | 'y') => {
    const half = axis === 'x' ? cols / 2 : rows / 2;
    if (!Number.isInteger(half) || half < 2) return false;
    let same = 0;
    for (let r = 0; r < (axis === 'y' ? half : rows); r++) for (let c = 0; c < (axis === 'x' ? half : cols); c++) {
      const a = map[r * cols + c], b = axis === 'x' ? map[r * cols + c + half] : map[(r + half) * cols + c];
      if (a === b) same++;
    }
    const total = (axis === 'x' ? half * rows : half * cols);
    if (same / total < 0.85) return false;
    const nc = axis === 'x' ? half : cols, nr = axis === 'y' ? half : rows;
    const next: number[] = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const a = map[r * cols + c], b = axis === 'x' ? map[r * cols + c + half] : map[(r + half) * cols + c];
      // fra due copie diverse vince quella con più voti nell'immagine
      if (a === b) { next.push(a); continue; }
      const va = votes[r * cols + c]?.get(a) ?? 0, vb = (axis === 'x' ? votes[r * cols + c + half] : votes[(r + half) * cols + c])?.get(b) ?? 0;
      next.push(va >= vb ? a : b);
      uncertain++;
    }
    // i voti si sommano, per una riduzione successiva
    const nv: Array<Map<number, number>> = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const m = new Map(votes[r * cols + c]);
      for (const [k, n] of (axis === 'x' ? votes[r * cols + c + half] : votes[(r + half) * cols + c])) m.set(k, (m.get(k) ?? 0) + n);
      nv.push(m);
    }
    votes.length = 0; votes.push(...nv);
    map = next; cols = nc; rows = nr;
    return true;
  };
  for (let guard = 0; guard < 6; guard++) { const a = reduce('x'), b = opts.band ? false : reduce('y'); if (!a && !b) break; }

  // 6. i colori finti: solo pezzetti → prendono il colore intorno
  let removed = 0;
  const comps = (k: number) => {
    const seen = new Set<number>(); const sizes: number[] = [];
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== k || seen.has(i)) continue;
      const st = [i]; seen.add(i); let n = 0;
      while (st.length) { const x = st.pop()!; n++; const r = Math.floor(x / cols), c = x % cols; for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const y = ((r + dr + rows) % rows) * cols + ((c + dc + cols) % cols); if (!seen.has(y) && map[y] === k) { seen.add(y); st.push(y); } } }
      sizes.push(n);
    }
    return sizes;
  };
  const used = [...new Set(map)];
  for (const k of used) {
    const sizes = comps(k);
    if (!sizes.length || sizes.length < 6) continue;
    const singles = sizes.filter((s) => s === 1).length;
    // colore finto: quasi solo V isolate, pezzi in media minuscoli (Fair Isle: 83% isolate, 1,3 V di
    // media; i fili veri da 3 V in su). «Mai più di 5 V» era fragile: mezzo pixel di griglia ne faceva 7.
    const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    if (singles / sizes.length >= 0.7 && mean <= 2) {
      removed++;
      for (let pass = 0; pass < 6; pass++) {
        let left = 0; const next = [...map];
        for (let i = 0; i < map.length; i++) {
          if (map[i] !== k) continue;
          const r = Math.floor(i / cols), c = i % cols; const cnt = new Map<number, number>();
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const v = map[((r + dr + rows) % rows) * cols + ((c + dc + cols) % cols)]; if (v !== k) cnt.set(v, (cnt.get(v) ?? 0) + 1); }
          if (!cnt.size) { left++; continue; }
          next[i] = [...cnt].sort((a, b) => b[1] - a[1])[0][0];
        }
        map = next; if (!left) break;
      }
    }
  }

  // la fascia: via le righe di sola base sopra e sotto (il margine si sceglie poi sul pezzo); una riga è di base se
  // almeno il 95% delle sue V ha un colore vicino a quello più diffuso (ΔE < 12: la base di una foto di maglia esce
  // spesso in due gruppi quasi uguali, sulla fascia di prova #8e9cb6 e #7f8ea8)
  let trimmed: { top: number; bottom: number } | undefined;
  if (opts.band) {
    const cnt0 = new Map<number, number>(); for (const v of map) cnt0.set(v, (cnt0.get(v) ?? 0) + 1);
    const base0 = [...cnt0].sort((a, b) => b[1] - a[1])[0][0];
    const labOf = (k: number) => toLab(rgbOf[k][0], rgbOf[k][1], rgbOf[k][2]);
    const baseLab = labOf(base0);
    const near = new Set([...cnt0.keys()].filter((k) => d2(labOf(k), baseLab) < 12 * 12));
    const plain = (r: number) => { let n = 0; for (let c = 0; c < cols; c++) if (near.has(map[r * cols + c])) n++; return n >= 0.95 * cols; };
    let top = 0, bottom = 0;
    while (top < rows - 2 && plain(top)) top++;
    while (bottom < rows - top - 2 && plain(rows - 1 - bottom)) bottom++;
    if (top || bottom) { map = map.slice(top * cols, (rows - bottom) * cols); rows -= top + bottom; }
    trimmed = { top, bottom };
  }
  // i fili: prima il più diffuso (la base), poi dal più chiaro al più scuro
  const count = new Map<number, number>(); for (const v of map) count.set(v, (count.get(v) ?? 0) + 1);
  const lum = (k: number) => 0.3 * rgbOf[k][0] + 0.59 * rgbOf[k][1] + 0.11 * rgbOf[k][2];
  const baseK = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const order = [baseK, ...[...count.keys()].filter((k) => k !== baseK).sort((a, b) => lum(b) - lum(a))];
  const ni = new Map(order.map((o, i) => [o, i]));
  const hex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  return {
    cols, rows,
    map: map.map((k) => ni.get(k)!),
    palette: order.map((k) => hex(rgbOf[k])),
    counts: order.map((k) => count.get(k)!),
    periodPx: { w: MW, h: MH },
    imageCells: { cols: MC, rows: MR },
    removed,
    uncertain,
    guidePx: { x: x0g, y: y0g + (trimmed?.top ?? 0) * ch, w: cols * cw, h: rows * ch },
    trimmed,
  };
}

// ------------------------------------------------------------ il modulo nel ricamo

/**
 * Il modulo come sta nel ricamo: ogni V col suo punto e filo (null = vuota). `guide` = il pezzo
 * dell'immagine originale (px) che il modulo ricopia: si vede sopra il modulo per disegnarci sopra.
 * `drawn` = disegnato a mano (Nuovo modulo): cambiandone colonne e righe si allarga, non si ricava.
 */
export interface KnitModule {
  cols: number; rows: number; marks: Array<CellMark | null>; guide?: { x: number; y: number; w: number; h: number } | null; drawn?: boolean;
  /**
   * I PEZZI (Lorenzo, 2026-10-02: «quello che disegno dopo va dopo»): per V, il numero del tratto di
   * pennello o riempimento in cui è stata disegnata (0 = nessuno); il filo li cuce in ordine.
   */
  seq?: number[];
  /** Per pezzo: la sua prima V (dove ha cominciato il tratto): il primo pezzo di un filo ne dà l'ingresso. */
  starts?: Record<number, number>;
  /** Salti a mano del modulo: passaggi (vertici del reticolo del modulo) che diventano salti in ogni copia. */
  cuts?: Array<[number, number]>;
  /** Passaggi ridisegnati a mano del modulo: da, a, e i vertici da cui deve passare. */
  forced?: Array<{ from: number; to: number; via: number[] }>;
  /**
   * LE FASCE A MANO (Lorenzo, 2026-10-02: «fasce automatiche ma dammi un modo per modificarle»): per
   * filo, le righe dove comincia una fascia nuova. Se manca, le fasce sono automatiche (bandsOf).
   */
  bands?: Record<number, number[]>;
  /**
   * LE FORME SPOSTATE DI FASCIA (Lorenzo, 2026-10-02: «va spezzata la fascia perché io vorrei che
   * prendesse solo il sopra e invece prende sopra e sotto» — e le due parti condividono righe): per
   * filo, V del modulo → la riga a cui è agganciata: la V si cuce con la fascia che contiene quella riga.
   * Una riga e non un numero di fasce (bandMove, «una fascia più giù»): aggiungendo un confine le fasce
   * si rinumeravano e la forma spostata finiva altrove (Lorenzo: «metto una linea nuova e a quel punto
   * quello rimane diverso»).
   */
  bandAt?: Record<number, Record<number, number>>;
  /**
   * LE FASCE TENUTE INTERE (Lorenzo, 2026-11-30: «il 2 e il 3 dovrebbero essere uno solo»): il tool divide da solo
   * una fascia in andata e ritorno (strips.ts, routeBands) quando costa meno; per filo, la prima riga delle fasce
   * che invece restano una passata sola.
   */
  whole?: Record<number, number[]>;
  /**
   * IL PUNTO DI UNIONE SCELTO A MANO (Lorenzo, 2026-12-01: «io devo poter disegnare tutto il passaggio che si muove tra
   * due moduli, e quindi anche il punto di unione»): una fascia unita fra le copie entra da un bordo del modulo ed esce
   * dall'altro alla stessa riga, e quel punto è l'uscita di una copia e l'ingresso della copia accanto; il tool lo mette
   * alla riga più in alto del motivo sul bordo (strips.ts). Per filo, la prima riga della fascia → la riga del reticolo
   * (0…righe) dove il filo passa il bordo.
   */
  joins?: Record<number, Record<number, number>>;
  /**
   * I fili coi pezzi messi in ordine a mano (Ordine pezzi). Solo per loro l'ordine dei pezzi vale nelle
   * fasce; per gli altri decide il tool (Lorenzo, 2026-10-02: «decide il tool dentro le fasce»).
   */
  ordered?: number[];
  /**
   * SPOSTA PATTERN (Lorenzo, 2026-10-07: «spostare dx/sx alto/basso il pattern composto dei moduli per fare
   * i centraggi»): dove sta il modulo sul ricamo, la sua V (0, 0) è la V (dr, dc) del ricamo. Il modulo non
   * cambia (a differenza di Inizio, che lo ruota): si sposta la griglia delle copie.
   */
  offset?: { dr: number; dc: number };
  /**
   * IL MODULO A FASCIA (Lorenzo, 2026-11-24: «il modulo è un modulo intero per altezza che si replica solo in
   * orizzontale… si ricama su una base più grande che viene ricamata intera»). 'x' = le copie solo a destra e a
   * sinistra: sopra e sotto c'è la base. `offset.dr` è allora dove sta la fascia (la sua prima riga è la riga dr
   * del ricamo), senza giri: può anche uscire dal pezzo. Senza, o 'xy', il modulo si ripete anche in verticale.
   */
  repeat?: ModuleRepeat;
}

/** Come si ripete il modulo: 'xy' in orizzontale e in verticale (di sempre), 'x' solo in orizzontale (fascia). */
export type ModuleRepeat = 'xy' | 'x';
/** Il modulo è una fascia (si ripete solo in orizzontale)? */
export const isBand = (m: { repeat?: ModuleRepeat } | null | undefined): boolean => m?.repeat === 'x';

/**
 * La riga del modulo per la riga `r` del ricamo (offset `dr`): in giro per il modulo che si ripete in verticale,
 * -1 fuori dalla fascia per il modulo a fascia.
 */
export function moduleRowOf(m: { rows: number; repeat?: ModuleRepeat }, r: number, dr: number): number {
  const R = m.rows;
  if (isBand(m)) { const mr = r - dr; return mr >= 0 && mr < R ? mr : -1; }
  return (((r - dr) % R) + R) % R;
}

/**
 * LE FASCE DI UN FILO (Lorenzo, 2026-10-02: «dello stop di questo colore prima fai la parte alta del
 * modulo di tutti i moduli consecutivi, poi passiamo al blocco sotto»): le righe del modulo dove il
 * filo compare, a gruppi orizzontali [prima riga, ultima riga]. Automatiche: un gruppo finisce dove
 * il filo lascia una riga vuota. A mano (bands[filo]): la fascia comincia a ogni riga della lista, e
 * ogni fascia si stringe alle righe dove il filo c'è (le fasce vuote spariscono).
 */
export function bandsOf(mod: { cols: number; rows: number; marks: Array<{ color: number } | null>; bands?: Record<number, number[]> }, color: number): Array<[number, number]> {
  const has: boolean[] = [];
  for (let r = 0; r < mod.rows; r++) { let h = false; for (let c = 0; c < mod.cols && !h; c++) { const m = mod.marks[r * mod.cols + c]; if (m && m.color === color) h = true; } has.push(h); }
  const out: Array<[number, number]> = [];
  const manual = mod.bands?.[color];
  if (manual) {
    const breaks = new Set(manual.filter((r) => r > 0 && r < mod.rows));
    let a = -1, b = -1;
    for (let r = 0; r <= mod.rows; r++) {
      if (r === mod.rows || breaks.has(r)) { if (a >= 0) out.push([a, b]); a = -1; b = -1; }
      if (r < mod.rows && has[r]) { if (a < 0) a = r; b = r; }
    }
    return out;
  }
  let a = -1;
  for (let r = 0; r <= mod.rows; r++) {
    if (r < mod.rows && has[r]) { if (a < 0) a = r; }
    else if (a >= 0) { out.push([a, r - 1]); a = -1; }
  }
  return out;
}

/**
 * Cambia le fasce a mano di un filo: `row` diventa l'inizio di una fascia nuova, o smette di esserlo
 * (le due fasce si uniscono). La prima volta si parte dalle fasce automatiche. Torna vero se è cambiato.
 */
export function toggleBandBreak(mod: KnitModule, color: number, row: number): boolean {
  if (row <= 0 || row >= mod.rows) return false;
  // gli inizi delle fasce come si vedono: le stesse fasce di qualunque lista di confini
  const starts = new Set(bandsOf(mod, color).slice(1).map(([a]) => a));
  if (starts.has(row)) starts.delete(row); else starts.add(row);
  mod.bands = { ...(mod.bands ?? {}), [color]: [...starts].sort((x, y) => x - y) };
  return true;
}

/** Sposta il confine che comincia a `from` alla riga `to`. */
export function moveBandBreak(mod: KnitModule, color: number, from: number, to: number): boolean {
  if (from === to || to <= 0 || to >= mod.rows) return false;
  const starts = new Set(bandsOf(mod, color).slice(1).map(([a]) => a));
  if (!starts.delete(from)) return false;
  starts.add(to);
  mod.bands = { ...(mod.bands ?? {}), [color]: [...starts].sort((x, y) => x - y) };
  return true;
}

/** La fascia che comincia alla riga `row` resta una passata sola (il tool non la divide in andata e ritorno). */
export function keepBandWhole(mod: KnitModule, color: number, row: number): boolean {
  const now = mod.whole?.[color] ?? [];
  if (now.includes(row)) return false;
  mod.whole = { ...(mod.whole ?? {}), [color]: [...now, row].sort((x, y) => x - y) };
  return true;
}

/** La fascia che comincia alla riga `band` passa da una copia all'altra alla riga `row` del reticolo (0…righe). */
export function setBandJoin(mod: KnitModule, color: number, band: number, row: number): boolean {
  const r = Math.max(0, Math.min(mod.rows, Math.round(row)));
  if (mod.joins?.[color]?.[band] === r) return false;
  mod.joins = { ...(mod.joins ?? {}), [color]: { ...(mod.joins?.[color] ?? {}), [band]: r } };
  return true;
}

type BandModule = { cols: number; rows: number; marks: Array<{ color: number } | null>; bands?: Record<number, number[]>; bandAt?: Record<number, Record<number, number>> };

/** Per ogni riga del modulo, la fascia (di righe) del filo che la contiene; le righe vuote fra due fasce vanno a quella sotto. */
function bandOfRows(mod: BandModule, color: number): { rowBands: Array<[number, number]>; bandOfRow: Int16Array } {
  const rowBands = bandsOf(mod, color);
  const bandOfRow = new Int16Array(mod.rows).fill(-1);
  rowBands.forEach(([a, b], i) => { for (let rr = a; rr <= b; rr++) bandOfRow[rr] = i; });
  for (let rr = mod.rows - 2; rr >= 0; rr--) if (bandOfRow[rr] < 0) bandOfRow[rr] = bandOfRow[rr + 1];
  for (let rr = 1; rr < mod.rows; rr++) if (bandOfRow[rr] < 0) bandOfRow[rr] = bandOfRow[rr - 1];
  return { rowBands, bandOfRow };
}

/**
 * Le fasce di un filo come insiemi di V: la fascia della sua riga (bandsOf), o per le forme spostate a
 * mano la fascia della riga a cui sono agganciate (bandAt). Per ogni fascia: le righe che tocca e le
 * sue V, dall'alto; le fasce rimaste vuote spariscono.
 */
export function bandCells(mod: BandModule, color: number): Array<{ rows: [number, number]; cells: number[] }> {
  const { rowBands, bandOfRow } = bandOfRows(mod, color);
  const n = rowBands.length;
  if (!n) return [];
  const anchor = mod.bandAt?.[color] ?? {};
  const groups: number[][] = Array.from({ length: n }, () => []);
  mod.marks.forEach((m, i) => {
    if (!m || m.color !== color) return;
    const rr = anchor[i] !== undefined ? Math.max(0, Math.min(mod.rows - 1, anchor[i])) : Math.floor(i / mod.cols);
    groups[Math.max(0, bandOfRow[rr])].push(i);
  });
  return groups.filter((cs) => cs.length).map((cs) => {
    const rs = cs.map((i) => Math.floor(i / mod.cols));
    return { rows: [Math.min(...rs), Math.max(...rs)] as [number, number], cells: cs };
  });
}

/** La forma di una V: le V dello stesso filo che si toccano, anche in diagonale (dentro il modulo). */
export function shapeOf(mod: BandModule, color: number, cell: number): number[] {
  const at = (i: number) => { const m = mod.marks[i]; return !!m && m.color === color; };
  if (!at(cell)) return [];
  const seen = new Set([cell]), stack = [cell];
  while (stack.length) {
    const i = stack.pop()!, r0 = Math.floor(i / mod.cols), c0 = i % mod.cols;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r0 + dr, cc = c0 + dc;
      if ((!dr && !dc) || rr < 0 || rr >= mod.rows || cc < 0 || cc >= mod.cols) continue;
      const j = rr * mod.cols + cc;
      if (!seen.has(j) && at(j)) { seen.add(j); stack.push(j); }
    }
  }
  return [...seen];
}

/**
 * Sposta la forma della V `cell` nella fascia sotto (dir = 1) o sopra (−1) di quella dove sta adesso.
 * Falso se non c'è una fascia là.
 */
export function moveShapeBand(mod: KnitModule, color: number, cell: number, dir: 1 | -1): boolean {
  const shape = shapeOf(mod, color, cell);
  if (!shape.length) return false;
  const { rowBands, bandOfRow } = bandOfRows(mod, color);
  const anchor = { ...(mod.bandAt?.[color] ?? {}) };
  // la fascia dove sta adesso la V cliccata, e quella d'arrivo
  const rowOf = (i: number) => (anchor[i] !== undefined ? Math.max(0, Math.min(mod.rows - 1, anchor[i])) : Math.floor(i / mod.cols));
  const target = Math.max(0, bandOfRow[rowOf(cell)]) + dir;
  if (target < 0 || target >= rowBands.length) return false;
  // tutta la forma agganciata alla prima riga della fascia d'arrivo: resta intera anche se poi un confine
  // nuovo la attraversa
  const at = rowBands[target][0];
  for (const i of shape) anchor[i] = at;
  mod.bandAt = { ...(mod.bandAt ?? {}), [color]: anchor };
  return true;
}

/** Il ricamo = il modulo ripetuto su tutta la griglia, a partire dall'angolo in alto a sinistra. */
export function tileModule(g: GridSpec, mod: KnitModule, offset: { dr: number; dc: number } | null = mod.offset ?? null): Cells {
  const out: Cells = new Map();
  const C = mod.cols, dr = offset?.dr ?? 0, dc = offset?.dc ?? 0;
  for (let r = 0; r < g.rows; r++) {
    const mr = moduleRowOf(mod, r, dr);
    if (mr < 0) continue; // fuori dalla fascia: solo la base
    for (let c = 0; c < g.cols; c++) {
      const m = mod.marks[mr * C + ((((c - dc) % C) + C) % C)];
      if (m) out.set(r * g.cols + c, { ...m });
    }
  }
  return out;
}

/** La V del modulo ripetuto nella cella (r, c) del ricamo (null = base, o fuori dalla fascia). */
export function moduleMarkAt(mod: KnitModule, r: number, c: number, offset: { dr: number; dc: number } | null = mod.offset ?? null): CellMark | null {
  const mr = moduleRowOf(mod, r, offset?.dr ?? 0);
  if (mr < 0) return null;
  return mod.marks[mr * mod.cols + ((((c - (offset?.dc ?? 0)) % mod.cols) + mod.cols) % mod.cols)] ?? null;
}

/** Le celle dove il ricamo non è il modulo ripetuto (i ritocchi): riga, colonna e la V che c'è (null = vuota). */
export function tileDiff(g: GridSpec, cells: Cells, mod: KnitModule): CellEdit[] {
  const out: CellEdit[] = [];
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    const a = cells.get(r * g.cols + c) ?? null, b = moduleMarkAt(mod, r, c);
    if ((a?.color ?? -1) !== (b?.color ?? -1) || (a && b && a.stitch !== b.stitch)) out.push({ r, c, mark: a ? { ...a } : null });
  }
  return out;
}

/**
 * Una modifica a mano su tutte le copie del modulo (Lorenzo: si disegna e si modifica una volta
 * sola): ogni cella toccata si ripete in ogni copia, e il modulo stesso cambia, così resta vero anche
 * se poi si cambiano le misure del ricamo.
 */
export function editsOnAllCopies(g: GridSpec, mod: KnitModule, edits: CellEdit[], piece = 0, offset: { dr: number; dc: number } | null = mod.offset ?? null): CellEdit[] {
  const out: CellEdit[] = [];
  const seen = new Set<number>();
  const dr = offset?.dr ?? 0, dc = offset?.dc ?? 0;
  const band = isBand(mod);
  for (const e of edits) {
    const mr = moduleRowOf(mod, e.r, dr), mc = (((e.c - dc) % mod.cols) + mod.cols) % mod.cols;
    if (mr < 0) continue; // fuori dalla fascia non c'è modulo: lì c'è la base
    if (seen.has(mr * mod.cols + mc)) continue;
    seen.add(mr * mod.cols + mc);
    mod.marks[mr * mod.cols + mc] = e.mark ? { ...e.mark } : null;
    // il pezzo: la V appartiene al tratto che l'ha disegnata (la gomma la toglie da ogni pezzo)
    if (piece > 0 || !e.mark) {
      if (!mod.seq) mod.seq = new Array(mod.cols * mod.rows).fill(0);
      mod.seq[mr * mod.cols + mc] = e.mark ? piece : 0;
      if (e.mark && piece > 0) { if (!mod.starts) mod.starts = {}; if (mod.starts[piece] === undefined) mod.starts[piece] = mr * mod.cols + mc; }
    }
    const r0 = band ? mr + dr : ((((mr + dr) % mod.rows) + mod.rows) % mod.rows), rStep = band ? Infinity : mod.rows;
    for (let r = r0; r >= 0 && r < g.rows; r += rStep) for (let c = (((mc + dc) % mod.cols) + mod.cols) % mod.cols; c < g.cols; c += mod.cols) out.push({ r, c, mark: e.mark ? { ...e.mark } : null });
  }
  return out;
}

/** Il modulo con l'inizio spostato: la V (dr, dc) di prima diventa la prima (0, 0). */
export function shiftModule(mod: KnitModule, dr: number, dc: number): KnitModule {
  const R = mod.rows, C = mod.cols;
  const sr = ((dr % R) + R) % R, sc = ((dc % C) + C) % C;
  const marks: Array<CellMark | null> = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const m = mod.marks[((r + sr) % R) * C + ((c + sc) % C)];
    marks.push(m ? { ...m } : null);
  }
  // la guida scorre col modulo: la sua prima V è la V (sr, sc) di prima
  const guide = mod.guide ? { ...mod.guide, x: mod.guide.x + (sc * mod.guide.w) / C, y: mod.guide.y + (sr * mod.guide.h) / R } : mod.guide;
  // i pezzi scorrono con le loro V
  const newIdx = (i: number) => { const r0 = Math.floor(i / C), c0 = i % C; return (((r0 - sr) % R + R) % R) * C + (((c0 - sc) % C + C) % C); };
  const seq = mod.seq ? marks.map((_, i) => mod.seq![((Math.floor(i / C) + sr) % R) * C + ((i % C) + sc) % C]) : mod.seq;
  const starts = mod.starts ? Object.fromEntries(Object.entries(mod.starts).map(([k, v]) => [k, newIdx(v)])) : mod.starts;
  // le fasce a mano non si spostano (una fascia scavalcherebbe il bordo): tornano automatiche
  return { cols: C, rows: R, marks, guide, drawn: mod.drawn, seq, starts, ordered: mod.ordered, offset: mod.offset, repeat: mod.repeat };
}

/**
 * Il modulo disegnato a mano con altre colonne e righe: quello che c'era resta in alto a sinistra,
 * il nuovo si riempie con `fill` (la base). La guida resta lo stesso pezzo d'immagine.
 */
export function resizeModule(mod: KnitModule, cols: number, rows: number, fill: CellMark | null): KnitModule {
  const marks: Array<CellMark | null> = [];
  const seq: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const inside = r < mod.rows && c < mod.cols;
    const m = inside ? mod.marks[r * mod.cols + c] : fill;
    marks.push(m ? { ...m } : null);
    seq.push(inside && mod.seq ? mod.seq[r * mod.cols + c] : 0);
  }
  const starts = mod.starts ? Object.fromEntries(Object.entries(mod.starts).filter(([, v]) => Math.floor(v / mod.cols) < rows && v % mod.cols < cols).map(([k, v]) => [k, Math.floor(v / mod.cols) * cols + (v % mod.cols)])) : mod.starts;
  const bands = mod.bands ? Object.fromEntries(Object.entries(mod.bands).map(([k, v]) => [k, v.filter((r) => r < rows)])) : mod.bands;
  const bandAt = mod.bandAt ? Object.fromEntries(Object.entries(mod.bandAt).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([i, rr]) => Math.floor(Number(i) / mod.cols) < rows && Number(i) % mod.cols < cols && rr < rows).map(([i, rr]) => [Math.floor(Number(i) / mod.cols) * cols + (Number(i) % mod.cols), rr]))])) : mod.bandAt;
  const whole = mod.whole ? Object.fromEntries(Object.entries(mod.whole).map(([k, v]) => [k, v.filter((r) => r < rows)])) : mod.whole;
  const joins = mod.joins ? Object.fromEntries(Object.entries(mod.joins).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([b, r]) => Number(b) < rows && r <= rows))])) : mod.joins;
  return { cols, rows, marks, guide: mod.guide, drawn: mod.drawn, seq: mod.seq ? seq : undefined, starts, bands, bandAt, whole, joins, ordered: mod.ordered, offset: mod.offset, repeat: mod.repeat };
}

/**
 * Dove far cominciare il modulo perché le giunture cadano sulla base: il bordo del modulo è
 * arbitrario, e se taglia un motivo il motivo finisce in due copie (e, coi passaggi per modulo,
 * cucito in due pezzi). Si cerca la colonna e la riga di giuntura che separano meno coppie di V
 * fuori dalla base (una V vuota conta come base). Restituisce lo spostamento per shiftModule.
 */
export function seamShift(mod: KnitModule, baseColor: number): { dr: number; dc: number; cutCols: number; cutRows: number } {
  const R = mod.rows, C = mod.cols;
  const design = (r: number, c: number) => { const m = mod.marks[((r + R) % R) * C + ((c + C) % C)]; return !!m && m.color !== baseColor; };
  // giuntura verticale prima della colonna c: coppie (c-1, c) entrambe di disegno, su tutte le righe
  let dc = 0, cutCols = Infinity;
  for (let c = 0; c < C; c++) {
    let n = 0; for (let r = 0; r < R; r++) if (design(r, c - 1) && design(r, c)) n++;
    if (n < cutCols) { cutCols = n; dc = c; }
  }
  // la fascia non gira in verticale: la giuntura orizzontale resta dov'è
  let dr = 0, cutRows = Infinity;
  if (isBand(mod)) { cutRows = 0; return { dr, dc, cutCols, cutRows }; }
  for (let r = 0; r < R; r++) {
    let n = 0; for (let c = 0; c < C; c++) if (design(r - 1, c) && design(r, c)) n++;
    if (n < cutRows) { cutRows = n; dr = r; }
  }
  return { dr, dc, cutCols, cutRows };
}

/**
 * RIORDINARE I PEZZI (Lorenzo: «un modo più pratico per modificarlo successivamente»): il pezzo che
 * contiene la V `cell` diventa il `position`-esimo del suo filo (1 = il primo); gli altri pezzi del filo
 * restano nell'ordine che avevano, dopo. Restituisce i numeri nuovi (1, 2, 3… per filo).
 */
export function movePiece(mod: KnitModule, cell: number, position: number): boolean {
  const seq = mod.seq, m = mod.marks[cell];
  if (!seq || !m || !(seq[cell] > 0)) return false;
  const color = m.color, moved = seq[cell];
  // i pezzi di questo filo, nell'ordine attuale
  const pieces = [...new Set(mod.marks.map((x, i) => (x && x.color === color && seq[i] > 0 ? seq[i] : 0)).filter((v) => v > 0))].sort((a, b) => a - b);
  const rest = pieces.filter((v) => v !== moved);
  const pos = Math.max(0, Math.min(rest.length, position - 1));
  const order = [...rest.slice(0, pos), moved, ...rest.slice(pos)];
  // i numeri nuovi: dopo tutti i pezzi esistenti (di ogni filo), così non si scontrano con gli altri fili
  const top = Math.max(0, ...seq);
  const renum = new Map(order.map((v, k) => [v, top + 1 + k]));
  for (let i = 0; i < seq.length; i++) { const x = mod.marks[i]; if (x && x.color === color && renum.has(seq[i])) seq[i] = renum.get(seq[i])!; }
  if (mod.starts) {
    const next: Record<number, number> = {};
    for (const [k, v] of Object.entries(mod.starts)) next[renum.get(Number(k)) ?? Number(k)] = v;
    mod.starts = next;
  }
  return true;
}

/** I pezzi di un filo in ordine: numero, posizione (1…), prima V. */
export function piecesOf(mod: KnitModule, color: number): Array<{ piece: number; position: number; start: number }> {
  const seq = mod.seq;
  if (!seq) return [];
  const pieces = [...new Set(mod.marks.map((x, i) => (x && x.color === color && seq[i] > 0 ? seq[i] : 0)).filter((v) => v > 0))].sort((a, b) => a - b);
  return pieces.map((piece, k) => ({ piece, position: k + 1, start: mod.starts?.[piece] ?? seq.findIndex((v, i) => v === piece && mod.marks[i]?.color === color) }));
}

// ------------------------------------------------------------ il modulo letto da un file

/** Il modulo come sta in un file (progetto o file del modulo), controllato: null se non è un modulo. */
export function parseKnitModule(raw: unknown): KnitModule | null {
  const m = raw as KnitModule | null | undefined;
  if (!(m && Number.isInteger(m.cols) && Number.isInteger(m.rows) && m.cols > 0 && m.rows > 0 && Array.isArray(m.marks) && m.marks.length === m.cols * m.rows)) return null;
  return {
    cols: m.cols, rows: m.rows, marks: m.marks.map((x) => (x && typeof x === 'object' ? { stitch: x.stitch, color: Number(x.color) } : null)),
    guide: m.guide && typeof m.guide === 'object' && [m.guide.x, m.guide.y, m.guide.w, m.guide.h].every((v) => Number.isFinite(Number(v))) ? { x: Number(m.guide.x), y: Number(m.guide.y), w: Number(m.guide.w), h: Number(m.guide.h) } : null,
    drawn: !!m.drawn,
    seq: Array.isArray(m.seq) && m.seq.length === m.cols * m.rows ? m.seq.map((v) => Math.max(0, Math.round(Number(v) || 0))) : undefined,
    starts: m.starts && typeof m.starts === 'object' ? Object.fromEntries(Object.entries(m.starts).map(([k, v]) => [Number(k), Number(v)])) : undefined,
    cuts: Array.isArray(m.cuts) ? m.cuts.filter((q) => Array.isArray(q) && q.length === 2).map((q) => [Number(q[0]), Number(q[1])] as [number, number]) : undefined,
    forced: Array.isArray(m.forced) ? m.forced.filter((q) => q && Array.isArray(q.via)).map((q) => ({ from: Number(q.from), to: Number(q.to), via: q.via.map(Number) })) : undefined,
    bands: m.bands && typeof m.bands === 'object' ? Object.fromEntries(Object.entries(m.bands).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [Number(k), (v as unknown[]).map(Number)])) : undefined,
    whole: m.whole && typeof m.whole === 'object' ? Object.fromEntries(Object.entries(m.whole).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [Number(k), (v as unknown[]).map(Number)])) : undefined,
    joins: m.joins && typeof m.joins === 'object' ? Object.fromEntries(Object.entries(m.joins).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [Number(k), Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([b, r]) => [Number(b), Number(r)]).filter(([, r]) => Number.isFinite(r)))])) : undefined,
    ordered: Array.isArray(m.ordered) ? m.ordered.map(Number) : undefined,
    offset: m.offset && typeof m.offset === 'object' ? { dr: Math.round(Number(m.offset.dr) || 0), dc: Math.round(Number(m.offset.dc) || 0) } : undefined,
    repeat: m.repeat === 'x' ? 'x' : undefined,
    bandAt: m.bandAt && typeof m.bandAt === 'object' ? Object.fromEntries(Object.entries(m.bandAt).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [Number(k), Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([i, d]) => [Number(i), Number(d)]))])) : undefined,
  };
}

/**
 * IL MODULO IN UN FILE A SÉ (Lorenzo, 2026-11-24: «il modulo dovrò poterlo usare anche in altre parti dove i margini
 * sopra e sotto cambiano»). Il modulo con quello che serve a rimetterlo uguale in un altro pezzo: i fili (colori,
 * passate), la base e la misura della cella (così il modulo resta degli stessi mm). Non ci sono la posizione sul
 * pezzo (si sceglie in ogni pezzo) né la guida (sta su un'immagine che l'altro progetto non ha).
 */
export interface ModuleFile {
  rgModule: 'cross-stitch';
  version: 1;
  module: KnitModule;
  threads: Array<{ hex: string; passes?: number }>;
  base: { color: number; stitch: CellMark['stitch'] } | null;
  cell: { cellW: number; cellH: number; overlapPct: number };
}

export function moduleFile(mod: KnitModule, threads: Array<{ hex: string; passes?: number }>, base: ModuleFile['base'], g: Pick<GridSpec, 'cellW' | 'cellH' | 'overlapPct'>): ModuleFile {
  const { guide: _guide, offset: _offset, ...rest } = mod;
  return {
    rgModule: 'cross-stitch', version: 1,
    module: JSON.parse(JSON.stringify(rest)) as KnitModule,
    threads: threads.map((t) => ({ hex: t.hex, passes: t.passes })),
    base: base ? { color: base.color, stitch: base.stitch } : null,
    cell: { cellW: g.cellW, cellH: g.cellH, overlapPct: g.overlapPct ?? 0 },
  };
}

/**
 * Il modulo da un file: un file del modulo (`rgModule`) o un progetto del tool che ne ha uno (`rgProject` con
 * `module`, cioè un DST o un SVG esportati da qui). null se nel file non c'è un modulo.
 */
export function readModuleFile(meta: Record<string, unknown> | null | undefined): ModuleFile | null {
  if (!meta || typeof meta !== 'object') return null;
  const fromProject = meta.rgProject === 'cross-stitch';
  if (meta.rgModule !== 'cross-stitch' && !fromProject) return null;
  const mod = parseKnitModule(meta.module);
  if (!mod) return null;
  mod.guide = null;
  mod.offset = undefined;
  const hex6 = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v).toLowerCase() : '#000000');
  const threads = Array.isArray(meta.threads) ? (meta.threads as Array<{ hex?: unknown; passes?: unknown }>).map((t) => ({ hex: hex6(t?.hex), passes: Math.max(1, Math.round(Number(t?.passes) || 1)) })) : [];
  const used = Math.max(-1, ...mod.marks.map((x) => (x ? x.color : -1)));
  if (threads.length <= used) return null; // un modulo con fili che il file non ha
  const rawBase = fromProject ? (meta.route as { base?: unknown } | undefined)?.base : meta.base;
  const b = rawBase as { color?: unknown; stitch?: unknown } | null | undefined;
  const base = b && Number.isInteger(Number(b.color)) && Number(b.color) >= 0 && Number(b.color) < threads.length && typeof b.stitch === 'string'
    ? { color: Number(b.color), stitch: b.stitch as CellMark['stitch'] } : null;
  const cg = (fromProject ? meta.grid : meta.cell) as { cellW?: unknown; cellH?: unknown; overlapPct?: unknown } | undefined;
  const cellW = Number(cg?.cellW), cellH = Number(cg?.cellH);
  if (!(cellW > 0 && cellH > 0)) return null;
  return { rgModule: 'cross-stitch', version: 1, module: mod, threads, base, cell: { cellW, cellH, overlapPct: Math.min(90, Math.max(0, Number(cg?.overlapPct) || 0)) } };
}

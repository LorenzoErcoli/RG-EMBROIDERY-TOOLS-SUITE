// LE STRADE FRA UN'AREA E L'ALTRA (Lorenzo, 2026-12-16: «non stai gestendo i passaggi, sono tutti salti lunghi, deve
// muoversi sulle V ma ricamare per aree il più possibile»).
//
// Il motore del Punto croce (@rg/punto-croce) cuce bene DENTRO un'area: lì il filo passa sotto i suoi punti. Fra un'area
// e l'altra, dove sotto c'è solo la base, tagliava dritto in vista o saltava. Qui il filo ha una rete sua: le stanghette
// delle croci e delle V che ci sono davvero in ogni riquadro (della base, degli altri colori, sue), più il centro della
// croce, dove si cambia stanghetta. Un passaggio così sta sopra un filo che c'è già e sembra ricamo, non un filo di traverso.
//
// - `lista`: le aree di un colore (celle che si toccano, anche di spigolo), nell'ordine che lascia meno filo in vista.
//   Ogni area si finisce prima di passare alla successiva.
// - `strada`: la via da un punto a un altro, preferendo i punti suoi e quelli che i colori dopo copriranno.
//
// Nessun DOM.
import type { Point } from '@rg/core';
import { rowPitch, stitchLegs, latticeWidth, type Cells, type GridSpec, type Stitch } from '@rg/punto-croce';

/**
 * Quanto costa un mm di filo. `nascosto`: su un punto suo o di un colore che viene dopo. `rifatto`: dove il filo è già
 * passato in vista. `base`: sopra una stanghetta della base. `colore`: sopra un colore già cucito. Il resto non segue
 * nessun punto: serve solo a non restare bloccati (fra due righe di V si scende da punta a punta: `verticale`).
 */
const COSTO = { nascosto: 0.1, rifatto: 0.4, base: 1, colore: 1.2, verticale: 1.3, vuoto: 2.5, lato: 2.5, bordo: 3 } as const;

/** Quante aree vicine si guardano per ognuna nel mettere in ordine. */
const VICINE = 10;

interface Coda { push(n: number, d: number): void; pop(): number; vuota(): boolean; svuota(): void }

/** Una coda di priorità (heap binario) di nodi. */
function coda(): Coda {
  const nodi: number[] = [], costi: number[] = [];
  return {
    vuota: () => !nodi.length, svuota: () => { nodi.length = 0; costi.length = 0; },
    push(n, d) {
      let i = nodi.length;
      nodi.push(n); costi.push(d);
      while (i) { const p = (i - 1) >> 1; if (costi[p] <= d) break; nodi[i] = nodi[p]; costi[i] = costi[p]; i = p; }
      nodi[i] = n; costi[i] = d;
    },
    pop() {
      const n = nodi[0], ultimoN = nodi.pop()!, ultimoD = costi.pop()!;
      if (nodi.length) {
        let i = 0;
        for (;;) {
          let k = 2 * i + 1;
          if (k >= nodi.length) break;
          if (k + 1 < nodi.length && costi[k + 1] < costi[k]) k++;
          if (costi[k] >= ultimoD) break;
          nodi[i] = nodi[k]; costi[i] = costi[k]; i = k;
        }
        nodi[i] = ultimoN; costi[i] = ultimoD;
      }
      return n;
    },
  };
}

/** Che tratto è, per sapere quanto costa. */
const STANGHETTA = 0, VERTICALE = 1, LATO = 2, BORDO = 3, GIUNTA = 4;

/** La rete sul pezzo: uguale per tutti i colori, cambiano solo i costi. */
export interface Rete {
  g: GridSpec;
  x: Float64Array; y: Float64Array;
  /** I tratti di ogni nodo: `tratti[inizio[n] … inizio[n + 1]]`. */
  inizio: Int32Array; tratti: Int32Array;
  a: Int32Array; b: Int32Array; lungo: Float64Array; tipo: Uint8Array;
  /** I tratti delle stanghette di un punto in una cella. */
  stanghette(r: number, c: number, s: Stitch): number[];
  /** Il nodo di un punto della griglia, o il più vicino sulla stessa verticale; -1 = fuori dalla forma. */
  nodoDi(p: Point): number;
}

export function reteDi(g: GridSpec, mask: Uint8Array | null): Rete {
  const J = 2 * g.cols + 1, PASSO = 2 * J + g.cols, N = g.rows * PASSO, p = rowPitch(g), mezza = g.cellW / 2;
  // per ogni riga di punti: i capi in alto, quelli in basso, i centri. Con le righe sormontate i capi in basso di una
  // riga non stanno dove comincia la riga sotto: li unisce una giunta
  const alto = (r: number, j: number): number => r * PASSO + j, basso = (r: number, j: number): number => r * PASSO + J + j, centro = (r: number, c: number): number => r * PASSO + 2 * J + c;
  const x = new Float64Array(N), y = new Float64Array(N);
  for (let r = 0; r < g.rows; r++) {
    for (let j = 0; j < J; j++) { x[alto(r, j)] = x[basso(r, j)] = j * mezza; y[alto(r, j)] = r * p; y[basso(r, j)] = r * p + g.cellH; }
    for (let c = 0; c < g.cols; c++) { x[centro(r, c)] = (2 * c + 1) * mezza; y[centro(r, c)] = r * p + g.cellH / 2; }
  }
  const dentro = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < g.rows && c < g.cols && (!mask || !!mask[r * g.cols + c]);
  const A: number[] = [], B: number[] = [], T: number[] = [];
  const metti = (a: number, b: number, t: number): number => { A.push(a); B.push(b); T.push(t); return A.length - 1; };
  /** Cella → primo dei suoi 4 tratti di croce e dei suoi 4 di V e Λ. */
  const primo = new Int32Array(g.rows * g.cols).fill(-1);
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    if (!dentro(r, c)) continue;
    const j = 2 * c, m = centro(r, c);
    primo[r * g.cols + c] = metti(alto(r, j), m, STANGHETTA); metti(m, basso(r, j + 2), STANGHETTA);
    metti(basso(r, j), m, STANGHETTA); metti(m, alto(r, j + 2), STANGHETTA);
    metti(alto(r, j), basso(r, j + 1), STANGHETTA); metti(basso(r, j + 1), alto(r, j + 2), STANGHETTA);
    metti(basso(r, j), alto(r, j + 1), STANGHETTA); metti(alto(r, j + 1), basso(r, j + 2), STANGHETTA);
    metti(alto(r, j), alto(r, j + 1), BORDO); metti(alto(r, j + 1), alto(r, j + 2), BORDO);
    metti(basso(r, j), basso(r, j + 1), BORDO); metti(basso(r, j + 1), basso(r, j + 2), BORDO);
    metti(alto(r, j), basso(r, j), LATO);
    if (!dentro(r, c + 1)) metti(alto(r, j + 2), basso(r, j + 2), LATO);
    if (dentro(r + 1, c)) {
      metti(basso(r, j + 1), basso(r + 1, j + 1), VERTICALE); metti(alto(r, j + 1), alto(r + 1, j + 1), VERTICALE);
      metti(basso(r, j + 1), alto(r + 1, j + 1), GIUNTA);
    }
    // gli spigoli toccano anche le celle in diagonale
    for (const [q, vicine] of [[j, [c - 1, c]], [j + 2, [c, c + 1]]] as Array<[number, number[]]>) if (vicine.some((v) => dentro(r + 1, v))) metti(basso(r, q), alto(r + 1, q), GIUNTA);
  }
  const E = A.length, a = Int32Array.from(A), b = Int32Array.from(B), lungo = new Float64Array(E), inizio = new Int32Array(N + 1), tratti = new Int32Array(2 * E);
  for (let e = 0; e < E; e++) { lungo[e] = Math.hypot(x[a[e]] - x[b[e]], y[a[e]] - y[b[e]]); inizio[a[e] + 1]++; inizio[b[e] + 1]++; }
  for (let n = 0; n < N; n++) inizio[n + 1] += inizio[n];
  const pieno = inizio.slice();
  for (let e = 0; e < E; e++) { tratti[pieno[a[e]]++] = e; tratti[pieno[b[e]]++] = e; }
  const W = latticeWidth(g);
  const QUALI: Partial<Record<Stitch, number[]>> = { down: [0, 1], up: [2, 3], cross: [0, 1, 2, 3], v: [4, 5], lambda: [6, 7] };
  return {
    g, x, y, inizio, tratti, a, b, lungo, tipo: Uint8Array.from(T),
    stanghette(r, c, s) {
      const quali = QUALI[s];
      if (quali) return primo[r * g.cols + c] < 0 ? [] : quali.map((k) => primo[r * g.cols + c] + k);
      // a metà griglia: le due gambe stanno in due celle vicine
      return stitchLegs(g, r, c, s, 'down').flatMap((l) => {
        const nodo = (v: number): number => { const i = Math.floor(v / W), j = v - i * W; return i === r ? alto(r, j) : basso(r, j); };
        const na = nodo(l.a), nb = nodo(l.b);
        for (let k = inizio[na]; k < inizio[na + 1]; k++) { const e = tratti[k]; if (a[e] + b[e] - na === nb) return [e]; }
        return [];
      });
    },
    nodoDi(q) {
      const j = Math.round(q.x / mezza), r0 = Math.round(q.y / p);
      if (j < 0 || j >= J) return -1;
      // il capo più vicino sulla stessa verticale: con le righe sormontate, al bordo della forma il motore si ferma dove
      // comincerebbe la riga sotto, che lì non c'è
      let meglio = -1, dm = g.cellH;
      for (let r = Math.max(0, r0 - Math.ceil(g.cellH / p) - 1); r <= Math.min(g.rows - 1, r0 + 1); r++) for (const n of [alto(r, j), basso(r, j)]) {
        const d = Math.abs(y[n] - q.y);
        if (inizio[n + 1] > inizio[n] && d < dm - 1e-9) { meglio = n; dm = d; }
      }
      return meglio;
    },
  };
}

/** `vista[i]`: il tratto fra `punti[i]` e `punti[i + 1]` resta in vista. */
export interface Strada { punti: Point[]; vista: boolean[]; inVistaMm: number; lungaMm: number }

/** La rete vista da un colore. */
export interface Strade {
  /** Cella → numero dell'area (1, 2, 3… nell'ordine in cui si cuciono), per `RouteParams.pieceOf`. */
  lista: number[];
  aree: number;
  /** La via da un punto a un altro, capi compresi. null = non ci si arriva, o servono più di `maxVista` mm in vista. */
  strada(da: Point, a: Point, maxVista: number): Strada | null;
}

/**
 * Le strade di un colore. `sue` = le sue celle; `prima` e `dopo` = quelle dei colori già cuciti e di quelli che verranno;
 * `base` = il punto della base, o null se non c'è. Con `maiInVista` si va solo dove il filo resta coperto.
 */
export function stradeDi(rete: Rete, mask: Uint8Array | null, sue: Cells, prima: Cells[], dopo: Cells[], base: Stitch | null, maiInVista: boolean): Strade {
  const { g, a, b, lungo, tipo, inizio, tratti, x, y } = rete, E = a.length, N = x.length;
  const costo = new Float64Array(E), vista = new Uint8Array(E).fill(1);
  for (let e = 0; e < E; e++) costo[e] = lungo[e] * (tipo[e] === STANGHETTA ? COSTO.vuoto : tipo[e] === VERTICALE ? COSTO.verticale : tipo[e] === BORDO ? COSTO.bordo : COSTO.lato);
  const segna = (celle: Iterable<[number, Stitch]>, per: number, inVista: 0 | 1): void => {
    for (const [k, s] of celle) for (const e of rete.stanghette(Math.floor(k / g.cols), k % g.cols, s)) { costo[e] = lungo[e] * per; vista[e] = inVista; }
  };
  const punti = function* (c: Cells): Generator<[number, Stitch]> { for (const [k, m] of c) yield [k, m.stitch]; };
  if (base) segna((function* () { for (let k = 0; k < g.rows * g.cols; k++) if (!mask || mask[k]) yield [k, base] as [number, Stitch]; })(), COSTO.base, 1);
  for (const c of prima) segna(punti(c), COSTO.colore, 1);
  for (const c of [...dopo, sue]) segna(punti(c), COSTO.nascosto, 0);
  // da punta a punta in mezzo a due punti coperti il filo è coperto (le V una sopra l'altra)
  const coperto = (n: number): boolean => { for (let k = inizio[n]; k < inizio[n + 1]; k++) if (tipo[tratti[k]] === STANGHETTA && !vista[tratti[k]]) return true; return false; };
  for (let e = 0; e < E; e++) if ((tipo[e] === VERTICALE && coperto(a[e]) && coperto(b[e])) || lungo[e] < 1e-9) { costo[e] = lungo[e] * 3 * COSTO.nascosto; vista[e] = 0; }
  const aperto = (e: number): boolean => !maiInVista || !vista[e];

  // ---- le aree: le celle che si toccano, anche di spigolo
  const area = new Int32Array(g.rows * g.cols).fill(-1), celle: number[][] = [];
  for (const k0 of sue.keys()) {
    if (area[k0] >= 0) continue;
    const q = [k0];
    area[k0] = celle.length;
    for (let i = 0; i < q.length; i++) {
      const r = Math.floor(q[i] / g.cols), c = q[i] % g.cols;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r2 = r + dr, c2 = c + dc, k = r2 * g.cols + c2;
        if (r2 >= 0 && c2 >= 0 && r2 < g.rows && c2 < g.cols && area[k] < 0 && sue.has(k)) { area[k] = celle.length; q.push(k); }
      }
    }
    celle.push(q);
  }

  // ---- la ricerca
  const dist = new Float64Array(N).fill(Infinity), da = new Int32Array(N).fill(-1), chiuso = new Int32Array(N), toccati: number[] = [], Q = coda();
  let giro = 0;
  const pulisci = (): void => { for (const n of toccati) { dist[n] = Infinity; da[n] = -1; } toccati.length = 0; Q.svuota(); };
  const parti = (n: number): void => { if (dist[n] !== 0) { if (dist[n] === Infinity) toccati.push(n); dist[n] = 0; Q.push(n, 0); } };
  /** Dijkstra: chiama `arrivo` a ogni nodo chiuso, e si ferma quando ritorna true. */
  const cerca = (arrivo: (n: number, d: number) => boolean): number => {
    while (!Q.vuota()) {
      const n = Q.pop(), d = dist[n];
      if (chiuso[n] === giro) continue;
      chiuso[n] = giro;
      if (arrivo(n, d)) return n;
      for (let k = inizio[n]; k < inizio[n + 1]; k++) {
        const e = tratti[k];
        if (!aperto(e)) continue;
        const v = a[e] + b[e] - n, nd = d + costo[e];
        if (nd < dist[v] - 1e-12) { if (dist[v] === Infinity) toccati.push(v); dist[v] = nd; da[v] = e; Q.push(v, nd); }
      }
    }
    return -1;
  };

  // ---- l'ordine
  const areaDelNodo = new Int32Array(N).fill(-1), nodiArea: number[][] = celle.map(() => []);
  for (const [k, m] of sue) for (const e of rete.stanghette(Math.floor(k / g.cols), k % g.cols, m.stitch)) for (const n of [a[e], b[e]]) if (areaDelNodo[n] < 0) { areaDelNodo[n] = area[k]; nodiArea[area[k]].push(n); }
  const ordine = ordinaAree(celle, nodiArea, g, (i, basta) => {
    pulisci(); giro++;
    for (const n of nodiArea[i]) parti(n);
    const viste = new Set([i]);
    cerca((n, d) => { const v = areaDelNodo[n]; if (v < 0 || viste.has(v)) return false; viste.add(v); return basta(v, d); });
  });
  const lista = new Array<number>(g.rows * g.cols).fill(0);
  ordine.forEach((i, n) => { for (const k of celle[i]) lista[k] = n + 1; });

  return {
    lista, aree: celle.length,
    strada(p, q, maxVista) {
      const na = rete.nodoDi(p), nb = rete.nodoDi(q);
      if (na < 0 || nb < 0) return null;
      pulisci(); giro++;
      parti(na);
      if (cerca((n) => n === nb) < 0) return null;
      const via: number[] = [], nodi = [nb];
      for (let n = nb; n !== na;) { const e = da[n]; via.push(e); n = a[e] + b[e] - n; nodi.push(n); }
      let inVistaMm = 0, lungaMm = 0;
      for (const e of via) { lungaMm += lungo[e]; if (vista[e]) inVistaMm += lungo[e]; }
      if (inVistaMm > maxVista + 1e-9) return null;
      // dove è già passato in vista, la volta dopo conviene ripassare
      for (const e of via) if (vista[e]) costo[e] = Math.min(costo[e], lungo[e] * COSTO.rifatto);
      return { punti: nodi.reverse().map((n) => ({ x: x[n], y: y[n] })), vista: via.reverse().map((e) => !!vista[e]), inVistaMm, lungaMm };
    },
  };
}

/**
 * L'ordine delle aree: dalla prima in alto a sinistra sempre alla più vicina, poi si raddrizza (si girano tratti interi e
 * si spostano aree) finché il filo fra un'area e l'altra si accorcia. `vicine(i, basta)` chiama `basta(area, distanza)`
 * dalla più vicina in su, finché non ritorna true.
 */
function ordinaAree(celle: number[][], nodi: number[][], g: GridSpec, vicine: (i: number, basta: (v: number, d: number) => boolean) => void): number[] {
  const n = celle.length;
  if (n < 2 || nodi.some((q) => !q.length)) return celle.map((_, i) => i);
  const note: Array<Map<number, number>> = celle.map(() => new Map());
  for (let i = 0; i < n; i++) { let viste = 0; vicine(i, (v, d) => { note[i].set(v, d); note[v].set(i, Math.min(d, note[v].get(i) ?? Infinity)); return ++viste >= VICINE; }); }
  // quelle non guardate si stimano in linea d'aria, di più
  const p = rowPitch(g), cx = celle.map((q) => q.reduce((t, k) => t + (k % g.cols), 0) / q.length * g.cellW), cy = celle.map((q) => q.reduce((t, k) => t + Math.floor(k / g.cols), 0) / q.length * p);
  const D = (i: number, j: number): number => note[i].get(j) ?? 2 * Math.hypot(cx[i] - cx[j], cy[i] - cy[j]) + 2 * g.cellW;

  const fatta = new Uint8Array(n), giro: number[] = [];
  let ora = 0;
  for (let i = 1; i < n; i++) if (cx[i] + cy[i] < cx[ora] + cy[ora]) ora = i;
  for (;;) {
    fatta[ora] = 1; giro.push(ora);
    if (giro.length === n) break;
    let poi = -1, dm = Infinity;
    for (const [v, d] of note[ora]) if (!fatta[v] && d < dm) { poi = v; dm = d; }
    if (poi < 0) for (let v = 0; v < n; v++) if (!fatta[v] && D(ora, v) < dm) { poi = v; dm = D(ora, v); }
    ora = poi;
  }
  const posto = new Int32Array(n);
  giro.forEach((v, i) => { posto[v] = i; });
  const passo = (i: number): number => (i < 0 || i + 1 >= n ? 0 : D(giro[i], giro[i + 1]));
  const gira = (i: number, j: number): void => { while (i < j) { const t = giro[i]; giro[i] = giro[j]; giro[j] = t; posto[giro[i]] = i; posto[giro[j]] = j; i++; j--; } };
  const raddrizza = (): void => { for (let volta = 0, meglio = true; meglio && volta < 40; volta++) {
    meglio = false;
    for (let v = 0; v < n; v++) for (const [w, d] of note[v]) {
      // si gira il tratto fra v e w, così restano uno accanto all'altro
      const i = posto[v], j = posto[w];
      if (Math.abs(i - j) < 2) continue;
      const lo = Math.min(i, j), hi = Math.max(i, j);
      const dopo = passo(lo) + passo(hi) - d - (hi + 1 < n ? D(giro[lo + 1], giro[hi + 1]) : 0);
      if (dopo > 1e-9) { gira(lo + 1, hi); meglio = true; continue; }
      const prima = passo(lo - 1) + passo(hi - 1) - d - (lo > 0 ? D(giro[lo - 1], giro[hi - 1]) : 0);
      if (prima > 1e-9) { gira(lo, hi - 1); meglio = true; continue; }
      // oppure si porta v accanto a w
      const togli = passo(i - 1) + passo(i) - (i > 0 && i + 1 < n ? D(giro[i - 1], giro[i + 1]) : 0);
      for (const k of [j - 1, j]) {
        if (k === i || k === i - 1) continue;
        const l = k >= 0 ? giro[k] : -1, r = k + 1 < n ? giro[k + 1] : -1;
        const aggiungi = (l >= 0 ? D(l, v) : 0) + (r >= 0 ? D(v, r) : 0) - (l >= 0 && r >= 0 ? D(l, r) : 0);
        if (togli - aggiungi > 1e-9) {
          giro.splice(i, 1); giro.splice(k >= i ? k : k + 1, 0, v);
          for (let q = Math.min(i, Math.max(0, k)); q <= Math.max(i, Math.min(n - 1, k + 1)); q++) posto[giro[q]] = q;
          meglio = true;
          break;
        }
      }
      if (posto[v] !== i) break;
    }
  } };
  // I GRUPPI LASCIATI INDIETRO: qualche area saltata strada facendo e ripresa alla fine, con un viaggio lungo. Si prende
  // il pezzo di giro fra due viaggi lunghi e lo si prova in ogni altro posto, nei due versi
  const riprendi = (): boolean => {
    let totale = 0;
    for (let i = 0; i + 1 < n; i++) totale += passo(i);
    const lunghi = [-1];
    for (let i = 0; i + 1 < n; i++) if (passo(i) > (4 * totale) / n) lunghi.push(i);
    lunghi.push(n - 1);
    for (let u = 0; u + 1 < lunghi.length; u++) for (let w = u + 1; w <= Math.min(u + 3, lunghi.length - 1); w++) {
      const i = lunghi[u] + 1, j = lunghi[w];
      if (i === 0 && j === n - 1) continue;
      const togli = passo(i - 1) + passo(j) - (i > 0 && j + 1 < n ? D(giro[i - 1], giro[j + 1]) : 0);
      let dove = -2, girato = false, risparmio = 1e-6;
      for (let k = -1; k < n; k++) {
        if (k >= i - 1 && k <= j) continue;
        const l = k >= 0 ? giro[k] : -1, q = k + 1 < n ? giro[k + 1] : -1, via = l >= 0 && q >= 0 ? D(l, q) : 0;
        for (const v of [false, true]) {
          const t = togli + via - (l >= 0 ? D(l, giro[v ? j : i]) : 0) - (q >= 0 ? D(giro[v ? i : j], q) : 0);
          if (t > risparmio) { risparmio = t; dove = k; girato = v; }
        }
      }
      if (dove < -1) continue;
      const pezzo = giro.splice(i, j - i + 1);
      if (girato) pezzo.reverse();
      const at = dove < i ? dove + 1 : dove + 1 - pezzo.length;
      const nuovo = giro.slice(0, at).concat(pezzo, giro.slice(at));
      nuovo.forEach((v, q) => { giro[q] = v; posto[v] = q; });
      giro.length = n;
      return true;
    }
    return false;
  };
  raddrizza();
  for (let volta = 0; volta < 200 && riprendi(); volta++);
  raddrizza();
  return giro;
}

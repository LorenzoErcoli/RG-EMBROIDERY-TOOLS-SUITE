// IL MOTORE DEL RIEMPIMENTO A PUNTO CROCE: dalla forma e dai colori alle celle (celle.ts), ai passaggi (@rg/punto-croce,
// lo stesso motore del Punto croce) e alle tracce da cucire. Nessun DOM: lo usano il tool, il worker e i test.
//
// UN COLORE ALLA VOLTA. Nel Punto croce ogni cella ha un punto solo; qui due colori possono stare nella stessa cella
// (la sovrapposizione), quindi ogni colore ha le sue celle e il suo percorso. I colori che vengono dopo gli si danno
// come `cover`: il filo sa che lì sotto può passare nascosto.
import { refertoDaStrati, isGeometricallyClosed, type Contour, type ExportLayer, type Point } from '@rg/core';
import type { Ingresso, Motore } from '@rg/cervello';
import {
  DEFAULT_COSTS, DEFAULT_ROUTE, DEFAULT_STITCH, autoRoles, cellMask, colorPolylinesTrim, gridForSize, gridHeight, reliefMask, routeAll, routeCells, segmentPoints,
  rowPitch, type CellMark, type Cells, type ColorRoute, type GridSpec, type PieceShape, type RouteParams, type RouteSeg, type ShapeRole, type Stitch, type StitchParams,
} from '@rg/punto-croce';
import { celleDeiColori, type ColoreCroce, type Ritocchi } from './celle';
import { reteDi, stradeDi, type Strada, type Strade } from './strade';

export interface ParametriRiempimento {
  realWidthMm: number;
  /** Senza cartamodello si riempie un pannello a misure. */
  panelWidthMm: number;
  panelHeightMm: number;
  cellWidthMm: number;
  cellHeightMm: number;
  rowOverlapPct: number;
  clusterPct: number;
  clusterMm: number;
  colorOverlapPct: number;
  seed: number;
  /** Mai passaggi in vista: dove il filo non può passare nascosto, salta. Spento: cammina sulle stanghette (strade.ts). */
  noVisible: boolean;
  /** Il passaggio più lungo: oltre questi mm in vista (o di filo, se non si può vedere) si salta. */
  maxTravelMm: number;
  maxStitchMm: number;
  travelStitchMm: number;
}

export const PARAMETRI_RIEMPIMENTO: ParametriRiempimento = {
  realWidthMm: 0, panelWidthMm: 120, panelHeightMm: 80, cellWidthMm: 3, cellHeightMm: 3, rowOverlapPct: 0,
  clusterPct: 50, clusterMm: 15, colorOverlapPct: 0, seed: 1, noVisible: false, maxTravelMm: 300, maxStitchMm: DEFAULT_STITCH.maxStitchMm, travelStitchMm: DEFAULT_STITCH.travelStitchMm,
};

/** I limiti di ogni numero: li usano i campi e la rilettura di un progetto. */
export const LIMITI: Record<{ [K in keyof ParametriRiempimento]: ParametriRiempimento[K] extends number ? K : never }[keyof ParametriRiempimento], { passo: number; min: number; max: number; intero?: boolean }> = {
  realWidthMm: { passo: 1, min: 0, max: 5000 }, panelWidthMm: { passo: 1, min: 5, max: 3000 }, panelHeightMm: { passo: 1, min: 5, max: 3000 },
  cellWidthMm: { passo: 0.1, min: 0.8, max: 30 }, cellHeightMm: { passo: 0.1, min: 0.8, max: 30 }, rowOverlapPct: { passo: 5, min: 0, max: 90 },
  clusterPct: { passo: 10, min: 0, max: 100 }, clusterMm: { passo: 1, min: 2, max: 300 }, colorOverlapPct: { passo: 5, min: 0, max: 100 },
  seed: { passo: 1, min: 0, max: 99999, intero: true }, maxTravelMm: { passo: 5, min: 0, max: 300 },
  maxStitchMm: { passo: 0.5, min: 1, max: 12 }, travelStitchMm: { passo: 0.5, min: 0.5, max: 12 },
};

export const COLORI_MAX = 12;
export const PASSATE_MAX = 9;
export const COLORI_DI_PARTENZA: ColoreCroce[] = [
  { colore: '#f3ead7', quota: 100, punto: 'cross', passate: 1, sopra: false },
  { colore: '#8fa3a0', quota: 30, punto: 'cross', passate: 1, sopra: false },
  { colore: '#2f4858', quota: 20, punto: 'cross', passate: 1, sopra: false },
  { colore: '#c8553d', quota: 8, punto: 'cross', passate: 1, sopra: true },
];

export type RuoliCroce = Record<string, ShapeRole | ''>;

export interface LavoroCroce {
  contorni: Contour[];
  ruoli: RuoliCroce;
  colori: ColoreCroce[];
  base: number;
  ritocchi: Ritocchi;
  params: ParametriRiempimento;
}

/** La griglia sul pezzo: dove comincia (mm, nelle coordinate del file) e quali celle sono dentro la forma. */
export interface Campo { grid: GridSpec; x0: number; y0: number; mask: Uint8Array | null; relief: Uint8Array | null }

/** I contorni chiusi, anche quelli che un DXF lascia «aperti» col capo sopra l'inizio. */
export const contorniChiusi = (contorni: Contour[]): Contour[] => contorni.map((c) => (c.closed || !isGeometricallyClosed(c.points) ? c : { ...c, closed: true }));

/** La griglia sulla forma, centrata (le celle sono intere). Senza un perimetro si riempie il pannello a misure. */
export function campoDi(l: Pick<LavoroCroce, 'contorni' | 'ruoli' | 'params'>): Campo {
  const p = l.params, chiusi = contorniChiusi(l.contorni).filter((c) => c.closed && c.points.length > 2);
  const perimetri = chiusi.filter((c) => l.ruoli[c.color] === 'outline');
  const riquadro = (cs: Contour[]) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const c of cs) for (const q of c.points) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    return { x0, y0, x1, y1 };
  };
  let b = { x0: 0, y0: 0, x1: p.panelWidthMm, y1: p.panelHeightMm };
  if (perimetri.length) b = riquadro(perimetri);
  else if (chiusi.length) { const q = riquadro(chiusi), cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2; b = { x0: cx - p.panelWidthMm / 2, y0: cy - p.panelHeightMm / 2, x1: cx + p.panelWidthMm / 2, y1: cy + p.panelHeightMm / 2 }; }
  const grid = gridForSize(b.x1 - b.x0, b.y1 - b.y0, p.cellWidthMm, p.cellHeightMm, p.rowOverlapPct);
  const x0 = (b.x0 + b.x1) / 2 - (grid.cols * grid.cellW) / 2, y0 = (b.y0 + b.y1) / 2 - gridHeight(grid) / 2;
  if (!chiusi.length) return { grid, x0, y0, mask: null, relief: null };
  const contours = chiusi.map((c) => ({ ...c, points: c.points.map((q) => ({ x: q.x - x0, y: q.y - y0 })) }));
  if (!perimetri.length) {
    // le aree vuote valgono anche sul pannello: il pannello stesso fa da perimetro
    const W = grid.cols * grid.cellW, H = gridHeight(grid), colore = '__pannello__';
    contours.push({ color: colore, closed: true, points: [{ x: -1, y: -1 }, { x: W + 1, y: -1 }, { x: W + 1, y: H + 1 }, { x: -1, y: H + 1 }] });
    const shape: PieceShape = { contours, roles: { ...l.ruoli, [colore]: 'outline' } };
    return { grid, x0, y0, mask: cellMask(grid, shape), relief: reliefMask(grid, shape) };
  }
  const shape: PieceShape = { contours, roles: l.ruoli };
  return { grid, x0, y0, mask: cellMask(grid, shape), relief: reliefMask(grid, shape) };
}

/** `strade`: per ogni colore sopra la base, come si va da un'area all'altra. */
export interface Percorso { colors: ColorRoute[]; strade: Map<number, Strade> }

/** Dentro un'area il motore passa sotto i suoi punti fino a qui (mm): oltre, ci pensano le strade. */
const NASCOSTO_MAX = 60;

/**
 * I passaggi di tutti i colori, la base per prima. Gli stop spenti non ci sono, e non coprono. Ogni colore si cuce AREA PER
 * AREA, nell'ordine di strade.ts: il motore lavora dentro l'area e fra una e l'altra si ferma; lì il filo va sulle strade.
 */
export function percorsoDi(campo: Campo, strati: Cells[], l: Pick<LavoroCroce, 'colori' | 'base' | 'params'>): Percorso {
  const { grid } = campo, p = l.params, out: Percorso = { colors: [], strade: new Map() };
  const params: RouteParams = {
    ...DEFAULT_ROUTE, jumpMm: NASCOSTO_MAX * DEFAULT_COSTS.hidden, noVisible: true, mask: campo.mask, relief: campo.relief,
    passesByColor: Object.fromEntries(l.colori.map((c, i) => [i, c.passate])),
  };
  const base = l.colori[l.base];
  // la base è piena: passa sul suo stesso filo, quindi niente limite e niente «mai in vista» (a croci, con quella regola,
  // saltava da un lato all'altro a ogni fascia)
  const rete = reteDi(grid, campo.mask);
  if (base && !base.spento) {
    const piena: Cells = new Map();
    for (let k = 0; k < grid.cols * grid.rows; k++) if (!campo.mask || campo.mask[k]) piena.set(k, { stitch: base.punto, color: l.base });
    out.strade.set(l.base, stradeDi(rete, campo.mask, piena, [], [], null, false));
    out.colors.push(...routeAll(grid, new Map(), { ...params, noVisible: false, jumpMm: DEFAULT_ROUTE.jumpMm, base: { color: l.base, stitch: base.punto } }).colors);
  }
  const accesi = l.colori.map((_, i) => i).filter((i) => i !== l.base && !l.colori[i].spento && strati[i]?.size);
  accesi.forEach((i, n) => {
    const cover: Cells = new Map();
    for (const dopo of accesi.slice(n + 1)) for (const [k, m] of strati[dopo]) cover.set(k, m);
    const strade = stradeDi(rete, campo.mask, strati[i], accesi.slice(0, n).map((k) => strati[k]), [cover], base && !base.spento ? base.punto : null, p.noVisible);
    out.strade.set(i, strade);
    out.colors.push(...routeCells(grid, strati[i], { ...params, base: null, cover, pieceOf: strade.lista }).colors);
  });
  return out;
}

const puntoDi = (p: ParametriRiempimento): StitchParams => ({ ...DEFAULT_STITCH, maxStitchMm: p.maxStitchMm, travelStitchMm: p.travelStitchMm });

/** Lo spessore del filo in mm (anteprima e SVG): circa mezza cella, di più con più passate. */
export const spessore = (g: GridSpec, passate: number): number => Math.min(g.cellW / 2, g.cellH) * Math.min(0.9, 0.5 * (1 + 0.15 * (passate - 1)));

const CORTO = 1e-6;

/**
 * DENTRO UNA CROCE IL FILO PASSA SULLE STANGHETTE. Finita la prima diagonale, la seconda comincia sull'altro angolo: il
 * motore ci arriverebbe in vista lungo il lato della cella o, coi passaggi in vista spenti, con un salto e un taglio in
 * ogni croce isolata. Qui si torna al centro sulla diagonale già cucita e si va all'angolo sotto quella che viene: resta
 * tutto sotto la X (Lorenzo, 2026-10-07: «i passaggi del punto croce devono passare sulle stanghette della X»).
 * Ritorna il centro della croce che ha `a` e `b` per angoli vicini, o null.
 */
function centroDellaCroce(g: GridSpec, eCroce: (q: number) => boolean, a: Point, b: Point): Point | null {
  const p = rowPitch(g), stessaRiga = Math.abs(a.y - b.y) < CORTO, stessaColonna = Math.abs(a.x - b.x) < CORTO;
  const righe: number[] = [], colonne: number[] = [];
  if (stessaRiga && Math.abs(Math.abs(a.x - b.x) - g.cellW) < CORTO) {
    colonne.push(Math.round(Math.min(a.x, b.x) / g.cellW));
    for (const y of [a.y, a.y - g.cellH]) { const r = Math.round(y / p); if (Math.abs(r * p - y) < CORTO) righe.push(r); }
  } else if (stessaColonna && Math.abs(Math.abs(a.y - b.y) - g.cellH) < CORTO) {
    const y = Math.min(a.y, b.y), r = Math.round(y / p), c = Math.round(a.x / g.cellW);
    if (Math.abs(r * p - y) < CORTO) righe.push(r);
    colonne.push(c, c - 1);
  }
  for (const r of righe) for (const c of colonne) {
    if (r < 0 || c < 0 || r >= g.rows || c >= g.cols || !eCroce(r * g.cols + c)) continue;
    return { x: (c + 0.5) * g.cellW, y: r * p + g.cellH / 2 };
  }
  return null;
}

/** Le tracce della base (mm sulla griglia), coi passaggi dentro le croci sulle stanghette, e quanto filo resta in vista. */
function tracceDellaBase(g: GridSpec, cr: ColorRoute, eCroce: (q: number) => boolean, sp: StitchParams): { polylines: Point[][]; inVistaMm: number } {
  // i tratti in vista lungo il lato di una croce diventano un salto: lo chiude poi il passaggio dal centro
  const segs: RouteSeg[] = [];
  let inVistaMm = 0;
  for (let q = 0; q < cr.segs.length; q++) {
    if (cr.segs[q].kind !== 'visible') { segs.push(cr.segs[q]); continue; }
    let fine = q;
    while (fine + 1 < cr.segs.length && cr.segs[fine + 1].kind === 'visible') fine++;
    const capi = (s: RouteSeg) => segmentPoints(g, s.from, s.to);
    const da = capi(cr.segs[q])[0], a = capi(cr.segs[fine])[1];
    if (centroDellaCroce(g, eCroce, da, a)) segs.push({ kind: 'jump', from: cr.segs[q].from, to: cr.segs[fine].to });
    else for (const s of cr.segs.slice(q, fine + 1)) { const [x, y] = capi(s); inVistaMm += Math.hypot(x.x - y.x, x.y - y.y); segs.push(s); }
    q = fine;
  }
  const polylines: Point[][] = [];
  for (const pl of colorPolylinesTrim(g, { ...cr, segs }, sp).polylines) {
    const prima = polylines[polylines.length - 1], centro = prima && centroDellaCroce(g, eCroce, prima[prima.length - 1], pl[0]);
    if (prima && centro) prima.push(centro, ...pl); else polylines.push([...pl]);
  }
  return { polylines, inVistaMm };
}

/** I punti di un passaggio: da spigolo a spigolo dove si vede (sembra una stanghetta cucita), corti dove è coperto. */
function cammina(pl: Point[], s: Strada, sp: StitchParams): void {
  for (let i = 0; i + 1 < s.punti.length;) {
    let j = i + 1;
    const a = s.punti[i], dritto = (q: Point): boolean => Math.abs((s.punti[j].x - a.x) * (q.y - a.y) - (s.punti[j].y - a.y) * (q.x - a.x)) < CORTO && (q.x - s.punti[j].x) * (s.punti[j].x - a.x) + (q.y - s.punti[j].y) * (s.punti[j].y - a.y) > 0;
    // le due metà di una stanghetta sono un tratto solo: si passa oltre il centro, non oltre lo spigolo
    if (j + 1 < s.punti.length && s.vista[j] === s.vista[i] && dritto(s.punti[j + 1]) && Math.hypot(s.punti[j + 1].x - a.x, s.punti[j + 1].y - a.y) <= sp.maxStitchMm) j++;
    const b = s.punti[j], lungo = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(lungo / (s.vista[i] ? sp.maxStitchMm : sp.travelStitchMm) - CORTO));
    if (lungo > CORTO) for (let k = 1; k <= n; k++) pl.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    i = j;
  }
}

/** Dove il motore si è fermato si va sulle stanghette; si salta solo se è troppo lungo. */
function unisci(pezzi: Point[][], strade: Strade, p: ParametriRiempimento): { polylines: Point[][]; inVistaMm: number } {
  const polylines: Point[][] = [], sp = puntoDi(p);
  let inVistaMm = 0;
  for (const pl of pezzi) {
    const prima = polylines[polylines.length - 1];
    const s = prima && strade.strada(prima[prima.length - 1], pl[0], p.noVisible ? 0 : p.maxTravelMm);
    if (!prima || !s || (p.noVisible && s.lungaMm > p.maxTravelMm)) { polylines.push([...pl]); continue; }
    inVistaMm += s.inVistaMm;
    cammina(prima, s, sp);
    const f = prima[prima.length - 1];
    prima.push(...(Math.hypot(f.x - pl[0].x, f.y - pl[0].y) < CORTO ? pl.slice(1) : pl));
  }
  return { polylines, inVistaMm };
}

/** `inVistaMm`: il filo in vista dei colori sopra; quello della base (lungo i bordi, sul suo stesso colore) è a parte. */
export interface Tracce { strati: ExportLayer[]; salti: number; inVistaMm: number; baseInVistaMm: number }

/** Le tracce da esportare, in ordine d'ago, nelle coordinate del file di partenza. Ogni salto porta il taglio. */
export function tracce(campo: Campo, percorso: Percorso, l: Pick<LavoroCroce, 'colori' | 'base' | 'params'>): Tracce {
  const out: Tracce = { strati: [], salti: 0, inVistaMm: 0, baseInVistaMm: 0 };
  for (const cr of percorso.colors) {
    const c = l.colori[cr.color], base = cr.color === l.base;
    const sp = puntoDi(l.params), strade = percorso.strade.get(cr.color)!;
    const b = base ? tracceDellaBase(campo.grid, cr, (q) => c.punto === 'cross' && (!campo.mask || !!campo.mask[q]), sp) : { polylines: colorPolylinesTrim(campo.grid, cr, sp).polylines, inVistaMm: 0 };
    const t = unisci(b.polylines, strade, base ? { ...l.params, noVisible: false } : l.params);
    t.inVistaMm += b.inVistaMm;
    if (!t.polylines.length) continue;
    out.salti += t.polylines.length - 1;
    if (base) out.baseInVistaMm += t.inVistaMm; else out.inVistaMm += t.inVistaMm;
    out.strati.push({
      id: base ? 'base' : `colore-${cr.color + 1}`, color: c.colore, strokeMm: spessore(campo.grid, c.passate),
      polylines: t.polylines.map((pl) => pl.map((q) => ({ x: q.x + campo.x0, y: q.y + campo.y0 }))),
      trims: t.polylines.map((_, k) => k > 0),
    });
  }
  return out;
}

export interface EsitoRiempimento { campo: Campo; strati: Cells[]; celle: number; avvisi: string[]; tracce: ExportLayer[]; salti: number; inVistaMm: number }

/** Tutto il lavoro, dalla forma alle tracce. */
export function costruisci(l: LavoroCroce): EsitoRiempimento {
  const campo = campoDi(l);
  const c = celleDeiColori(campo.grid, campo.mask, l.colori, l.base, l.params, l.ritocchi);
  const avvisi = [...c.avvisi];
  if (!c.celle) avvisi.unshift('nessuna cella nella forma: celle più piccole, o un perimetro chiuso');
  const t = tracce(campo, percorsoDi(campo, c.strati, l), l);
  if (t.baseInVistaMm > 1000) avvisi.push(`la base lascia ${(t.baseInVistaMm / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} m di filo in vista fra un punto e l'altro: con la croce o la V quasi niente`);
  return { campo, strati: c.strati, celle: c.celle, avvisi, tracce: t.strati, salti: t.salti, inVistaMm: t.inVistaMm };
}

// ---------------------------------------------------------------- il contratto dei motori (K1b)

export interface IngressoRiempimento extends Ingresso {
  contorni?: Contour[];
  ruoliForma?: RuoliCroce;
  colori?: ColoreCroce[];
  base?: number;
  ritocchi?: Ritocchi;
}

export const motore: Motore<IngressoRiempimento, ParametriRiempimento> = {
  id: 'riempimento-croce',
  async genera(ingresso, params) {
    const contorni = ingresso.contorni ?? [];
    const e = costruisci({ contorni, ruoli: ingresso.ruoliForma ?? autoRoles(contorni), colori: ingresso.colori ?? COLORI_DI_PARTENZA, base: ingresso.base ?? 0, ritocchi: ingresso.ritocchi ?? new Map(), params });
    return { strati: e.tracce, avvisi: e.avvisi, misure: refertoDaStrati(e.tracce) };
  },
};

// ---------------------------------------------------------------- i file

const PUNTI: Stitch[] = ['v', 'lambda', 'cross', 'down', 'up', 'vL', 'vR', 'lambdaL', 'lambdaR'];

/** Quello che si scrive nel file: i parametri, i colori, la forma (R9) e i ritocchi. */
export function progetto(l: LavoroCroce): Record<string, unknown> {
  const tondo = (v: number): number => Math.round(v * 1000) / 1000;
  return {
    rgProject: 'riempimento-croce', version: '0.1.0', params: { ...l.params }, colori: l.colori, base: l.base, ruoli: l.ruoli,
    sagoma: l.contorni.map((c) => ({ colore: c.color, chiuso: c.closed, punti: c.points.flatMap((q) => [tondo(q.x), tondo(q.y)]) })),
    ritocchi: [...l.ritocchi].map(([k, m]) => [k, ...m.flatMap((x) => [x.stitch, x.color])]),
  };
}

/** Rilegge un progetto: null se non è di questo tool. I numeri fuori dai limiti si riportano dentro. */
export function leggiProgetto(meta: Record<string, unknown> | null | undefined): LavoroCroce | null {
  if (!meta || meta.rgProject !== 'riempimento-croce') return null;
  const params = { ...PARAMETRI_RIEMPIMENTO }, scritti = (meta.params ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(params) as Array<keyof ParametriRiempimento>) {
    const v = scritti[k];
    if (k === 'noVisible') { if (typeof v === 'boolean') params.noVisible = v; continue; }
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const q = LIMITI[k], x = Math.min(q.max, Math.max(q.min, v));
    params[k] = q.intero ? Math.round(x) : x;
  }
  const tra = (v: unknown, lo: number, hi: number, di: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : di);
  let colori = Array.isArray(meta.colori) ? (meta.colori as Array<Partial<ColoreCroce>>).slice(0, COLORI_MAX).filter((c) => /^#[0-9a-f]{6}$/i.test(String(c?.colore))).map((c): ColoreCroce => ({
    colore: c.colore!.toLowerCase(), quota: tra(c.quota, 0, 100, 10), punto: PUNTI.includes(c.punto as Stitch) ? c.punto as Stitch : 'cross', passate: Math.round(tra(c.passate, 1, PASSATE_MAX, 1)), sopra: c.sopra === true, ...(c.spento ? { spento: true } : {}),
  })) : [];
  if (!colori.length) colori = COLORI_DI_PARTENZA.map((c) => ({ ...c }));
  const contorni: Contour[] = Array.isArray(meta.sagoma) ? (meta.sagoma as Array<{ colore: string; chiuso: boolean; punti: number[] }>).map((c) => ({
    color: c.colore, closed: c.chiuso, points: Array.from({ length: Math.floor(c.punti.length / 2) }, (_, i) => ({ x: c.punti[2 * i], y: c.punti[2 * i + 1] })),
  })) : [];
  const ritocchi: Ritocchi = new Map();
  if (Array.isArray(meta.ritocchi)) for (const r of meta.ritocchi as unknown[][]) {
    const punti: CellMark[] = [];
    for (let i = 1; i + 1 < r.length; i += 2) if (PUNTI.includes(r[i] as Stitch) && Number(r[i + 1]) < colori.length) punti.push({ stitch: r[i] as Stitch, color: Number(r[i + 1]) });
    if (Number.isInteger(r[0])) ritocchi.set(r[0] as number, punti);
  }
  return { params, colori, base: Math.round(tra(meta.base, 0, colori.length - 1, 0)), ruoli: meta.ruoli && typeof meta.ruoli === 'object' ? { ...(meta.ruoli as RuoliCroce) } : {}, contorni, ritocchi };
}

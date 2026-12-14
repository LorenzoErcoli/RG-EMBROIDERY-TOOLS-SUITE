// Il motore del Punto lino: una griglia di impunture orizzontali e verticali, a più colori, cucite in sequenza non
// lineare. Misure dell'esempio di Lorenzo e decisioni: sapere/tool/punto-lino.md. Niente DOM.
//
//   contorni o pannello → aree (aree.ts) → griglia e turni (trama.ts) → un filo per passata (percorso.ts) → punti
//
// I punti escono già sui decimi di millimetro del DST: il punto minimo si misura dov'è davvero (sapere/decisioni/
// punto-minimo-per-ultimo.md), e il file è uguale all'anteprima.
import {
  bounds as ingombro, decimiDst, isGeometricallyClosed, measureContours, refertoDaStrati, simplifyPolyline, stratiSullaGrigliaDst, THREAD_STROKE_MM,
  type Bounds, type Contour, type ExportLayer, type Point, type Polyline, type Role,
} from '@rg/core';
import type { Ingresso, Motore } from '@rg/cervello';
import { areeDaRicamare, piuVicino, puntoSuAnello, tagliaLinea, type Area, type SulBordo, type Verso } from './aree';
import { corsieDelBordo } from './corsie';
import { percorri, type Tratto } from './percorso';
import {
  assegna, assegnaCheck, caso, cellaDi, coloriDelCheck, inizioCentrato, lineeDelMotivo, lineeGriglia, lineeIntere, postiNellaFascia, rapportoIntero,
  type Fascia, type OrdineSopra, type Passata,
} from './trama';

export interface ParametriLino {
  /** Misura del pannello, quando nessun contorno fa da perimetro. */
  panelWidthMm: number;
  panelHeightMm: number;
  realWidthMm: number;
  /** Densità della griglia: distanza fra due righe, e fra due colonne. */
  rowSpacingMm: number;
  columnSpacingMm: number;
  stitchLengthMm: number;
  /** Quanto cambia la lunghezza del punto da una passata all'altra (più o meno). */
  stitchVariationMm: number;
  minStitchMm: number;
  colorCount: number;
  /** Quante volte si ripete la sequenza dei colori. */
  repeats: number;
  /** La sequenza va e torna (A B C B A): nessun colore resta sempre sopra. */
  roundTrip: boolean;
  /** Dentro ogni passata di colore, quante volte si alternano righe e colonne. */
  alternations: number;
  randomnessPct: number;
  /** Chi decide il colore di ogni linea: il caso (il lino) o un rapporto di fasce che si ripete (il check). */
  design: 'caso' | 'check';
  /** Check: le colonne hanno lo stesso rapporto delle righe. */
  sameColumns: boolean;
  /** Check: il rapporto va e torna. */
  mirror: boolean;
  /** Check: il passo si aggiusta perché sul bordo non resti una fascia tagliata; si comincia dalla prima fascia. */
  wholeBands: boolean;
  /** Check: spostamento del disegno dal centro del pezzo, arrotondato alla linea. */
  checkOffsetXMm: number;
  checkOffsetYMm: number;
  /** Check: quante linee si scambiano di colore (0 = quadri esatti). */
  disturbPct: number;
  /** Check: chi sta sopra e chi sotto. A caso, o un motivo uguale in ogni quadro. */
  weave: OrdineSopra;
  order: 'righe' | 'colonne' | 'vario';
  ties: boolean;
  seed: number;
  /** Quanti fili uno sopra l'altro al più su ogni corsia del bordo (0 = senza limite, tutto sul contorno). */
  borderLimit: number;
  /** Quanto fuori dal contorno possono andare le corsie, mm. */
  borderShiftMm: number;
  /** Il livello sopra (Lorenzo, 2026-12-10): un colore in più che non si divide la griglia con gli altri, ma prende questa
   *  parte delle righe e delle colonne, scelte a caso. 0 = non c'è. */
  overlayPct: number;
  /** Il livello sopra si cuce dopo tante passate (0 = per primo; oltre l'ultima = in fondo, sopra a tutto). */
  overlayAfter: number;
  /** Sotto il livello la griglia resta vuota: quelle linee le cuce solo lui (2026-12-04: «lasciare vuoto il sotto»). */
  overlayEmptyUnder: boolean;
  overlayColor: string;
}

export const PARAMETRI_LINO: ParametriLino = {
  panelWidthMm: 100, panelHeightMm: 100, realWidthMm: 0,
  rowSpacingMm: 1, columnSpacingMm: 1,
  stitchLengthMm: 3.2, stitchVariationMm: 0.4, minStitchMm: 1,
  colorCount: 2, repeats: 1, roundTrip: false, alternations: 2, randomnessPct: 100,
  design: 'caso', sameColumns: true, mirror: false, wholeBands: false, checkOffsetXMm: 0, checkOffsetYMm: 0, disturbPct: 0, weave: 'caso',
  order: 'righe', ties: true, seed: 1,
  borderLimit: 2, borderShiftMm: 1,
  overlayPct: 0, overlayAfter: 99, overlayEmptyUnder: true, overlayColor: '#b03a2e',
};

/** Un filo: il colore e la sua quota di righe e colonne (conta la proporzione, non la somma). */
export interface Filo { colore: string; quota: number }
export const COLORI_MAX = 12;
/** Oltre questo il bordo si carica troppo, e si avvisa (R20): l'esempio sta a 5,6. Soglia da confermare cucendo. */
export const BORDO_MAX = 7;
/** I fili di partenza: i primi due sono il tessuto a due colori dell'esempio, in tinte inventate. */
export const FILI_LINO: Filo[] = ['#8a6f4d', '#d8c7a3', '#4f6b7a', '#a8543e', '#6f7f56', '#c79a4a', '#3d3a36', '#9aa5a8', '#7a4d63', '#b8b09c', '#2f4a63', '#d9a78b']
  .map((colore) => ({ colore, quota: 50 }));

/** Il rapporto del check: le fasce delle righe (dall'alto) e delle colonne (da sinistra), in numero di linee. */
export interface Rapporto { righe: Fascia[]; colonne: Fascia[] }
export const FASCE_MAX = 24, LINEE_FASCIA_MAX = 500;
export const RAPPORTO_LINO: Rapporto = {
  righe: [{ colore: 0, linee: 10 }, { colore: 1, linee: 10 }],
  colonne: [{ colore: 0, linee: 10 }, { colore: 1, linee: 10 }],
};

export type RuoliLino = Record<string, Role | undefined>;

/** Oltre alla sagoma, quello che si sceglie a mano: il ruolo dei colori (R12) e i fili. */
export interface IngressoLino extends Ingresso {
  ruoli?: RuoliLino;
  fili?: Filo[];
  rapporto?: Rapporto;
}

export interface EsitoLino {
  strati: ExportLayer[];
  aree: Area[];
  riquadro: Bounds;
  avvisi: string[];
  righe: number;
  colonne: number;
  passoRighe: number;
  passoColonne: number;
  /** Quante righe + colonne ha ogni strato cucito, nell'ordine degli strati. */
  lineePerStrato: number[];
  /** Filo camminato sul bordo per andare da una linea all'altra, mm. */
  bordoMm: number;
  /** Quante volte, in media, il filo ripassa su un punto del bordo. Nell'esempio di Lorenzo sono 5,6. */
  passateBordo: number;
  /** Check ordinato: ogni quante linee ricomincia il motivo sopra-sotto (0 = non c'è). */
  motivo: number;
  /** Quanti fili al più uno sopra l'altro nello stesso posto del bordo, su una corsia. */
  bordoMassimo: number;
  /** Quanti pezzi di bordo sono andati su una corsia più fuori dal contorno. */
  bordoSpostati: number;
  /** I nomi delle passate dei colori, in ordine di cucitura (senza il livello sopra): dove il livello si può mettere. */
  sequenza: string[];
}

const tra = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));

/** I parametri dentro i loro limiti: il motore non si fida del pannello né di un file. */
export function parametriPuliti(p: ParametriLino): ParametriLino {
  const minimo = tra(p.minStitchMm, 0.3, 3), passo = Math.max(minimo, tra(p.stitchLengthMm, 1, 8));
  return {
    ...p,
    panelWidthMm: tra(p.panelWidthMm, 5, 3000), panelHeightMm: tra(p.panelHeightMm, 5, 3000),
    rowSpacingMm: tra(p.rowSpacingMm, 0.3, 20), columnSpacingMm: tra(p.columnSpacingMm, 0.3, 20),
    stitchLengthMm: passo, stitchVariationMm: Math.min(passo - minimo, tra(p.stitchVariationMm, 0, 2)), minStitchMm: minimo,
    colorCount: Math.round(tra(p.colorCount, 1, COLORI_MAX)), repeats: Math.round(tra(p.repeats, 1, 10)), alternations: Math.round(tra(p.alternations, 1, 6)),
    randomnessPct: tra(p.randomnessPct, 0, 100),
    roundTrip: Boolean(p.roundTrip), weave: p.weave === 'scala' || p.weave === 'spina' || p.weave === 'sparsa' ? p.weave : 'caso',
    design: p.design === 'check' ? 'check' : 'caso', sameColumns: Boolean(p.sameColumns), mirror: Boolean(p.mirror), wholeBands: Boolean(p.wholeBands),
    checkOffsetXMm: tra(p.checkOffsetXMm, -3000, 3000), checkOffsetYMm: tra(p.checkOffsetYMm, -3000, 3000), disturbPct: tra(p.disturbPct, 0, 100),
    order: p.order === 'colonne' || p.order === 'vario' ? p.order : 'righe',
    ties: Boolean(p.ties), seed: Math.round(tra(p.seed, 0, 99999)),
    borderLimit: Math.round(tra(p.borderLimit, 0, 10)), borderShiftMm: tra(p.borderShiftMm, 0, 3),
    overlayPct: tra(p.overlayPct, 0, 100), overlayAfter: Math.round(tra(p.overlayAfter, 0, 99)), overlayEmptyUnder: p.overlayEmptyUnder !== false,
    overlayColor: /^#[0-9a-f]{6}$/i.test(String(p.overlayColor)) ? String(p.overlayColor).toLowerCase() : PARAMETRI_LINO.overlayColor,
  };
}

/** Le fasce in ordine: numeri interi, almeno una linea, un colore che c'è. Un rapporto vuoto torna quello di serie. */
export function fascePulite(f: unknown, colori = COLORI_MAX): Fascia[] {
  const out = (Array.isArray(f) ? f : []).slice(0, FASCE_MAX)
    .map((x) => ({ colore: Math.round(tra(Number(x?.colore), 0, colori - 1)), linee: Math.round(tra(Number(x?.linee), 0, LINEE_FASCIA_MAX)) }))
    .filter((x) => x.linee > 0);
  return out.length ? out : RAPPORTO_LINO.righe.map((x) => ({ colore: Math.min(x.colore, colori - 1), linee: x.linee }));
}

// ---------------------------------------------------------------- dai contorni alle aree

/** Le aree: i perimetri scelti, oppure il pannello a misure; meno le aree vuote (che valgono anche da sole). */
export function areeLino(contorni: Contour[], ruoli: RuoliLino, par: ParametriLino): { aree: Area[]; avvisi: string[] } {
  const avvisi: string[] = [];
  const chiusi = contorni.filter((c) => c.points.length >= 3 && (c.closed || isGeometricallyClosed(c.points)));
  const con = (r: Role): Polyline[] => chiusi.filter((c) => ruoli[c.color] === r).map((c) => c.points);
  const aperti = contorni.filter((c) => ruoli[c.color] && !chiusi.includes(c)).length;
  if (aperti) avvisi.push(aperti === 1 ? 'Un contorno con un ruolo è aperto: non conta.' : `${aperti} contorni con un ruolo sono aperti: non contano.`);
  let perimetri = con('MASTER_OUTLINE');
  const vuoti = con('EXCLUSION');
  if (!perimetri.length) {
    // senza perimetro c'è il pannello: se ci sono aree vuote, centrato sul disegno
    const b = contorni.length ? ingombro(contorni.flatMap((c) => c.points)) : { minX: 0, minY: 0, maxX: par.panelWidthMm, maxY: par.panelHeightMm };
    const x = (b.minX + b.maxX - par.panelWidthMm) / 2, y = (b.minY + b.maxY - par.panelHeightMm) / 2;
    perimetri = [[{ x, y }, { x: x + par.panelWidthMm, y }, { x: x + par.panelWidthMm, y: y + par.panelHeightMm }, { x, y: y + par.panelHeightMm }]];
  }
  const aree = areeDaRicamare(perimetri, vuoti);
  if (!aree.length) avvisi.push('Niente da ricamare: le aree vuote coprono tutto.');
  return { aree, avvisi };
}

// ---------------------------------------------------------------- i punti

/** Un punto del filo e quanto conta: 0 divide una linea, 1 sta sul bordo curvo, 2 capo di una linea, 3 spigolo del bordo. */
interface Cucito { x: number; y: number; peso: number }

const sulNodo = (p: Point, peso: number): Cucito => ({ x: decimiDst(p.x) / 10, y: decimiDst(p.y) / 10, peso });

/** In quante parti uguali si divide un tratto: vicino al passo, mai molto più lunghe, mai sotto il minimo. */
export function quantiPunti(lunghezza: number, passo: number, minimo: number): number {
  const n = Math.max(Math.round(lunghezza / passo), Math.ceil(lunghezza / (passo * 1.25) - 1e-9));
  return Math.max(1, Math.min(n, Math.floor(lunghezza / minimo + 1e-6)));
}

function puntiDelTratto(t: Tratto, passo: number, minimo: number): Cucito[] {
  const P = t.tipo === 'bordo' ? simplifyPolyline(t.punti, 0.1) : t.punti;
  const out: Cucito[] = [];
  P.forEach((p, i) => {
    let peso = 2;
    if (i > 0 && i < P.length - 1) {
      const a = P[i - 1], b = P[i + 1], ang = Math.abs(Math.atan2((p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x), (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)));
      peso = ang > 0.6 ? 3 : 1;
    }
    if (i > 0) {
      const a = P[i - 1], n = quantiPunti(Math.hypot(p.x - a.x, p.y - a.y), passo, minimo);
      for (let k = 1; k < n; k++) out.push(sulNodo({ x: a.x + ((p.x - a.x) * k) / n, y: a.y + ((p.y - a.y) * k) / n }, 0));
    }
    out.push(sulNodo(p, peso));
  });
  return out;
}

const dist = (a: Cucito, b: Cucito): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Il punto minimo, per ultimo (R3), misurato sui nodi del DST. Fra due punti troppo vicini resta il più importante; due
 * capi di linea vicini diventano uno a metà. Lo spigolo del bordo vince sul capo: il filo non taglia l'angolo di un buco.
 */
export function conPuntoMinimo(punti: Cucito[], minimo: number): Cucito[] {
  const min = minimo - 1e-6;
  const out: Cucito[] = [];
  const cambia = (p: Cucito): void => {
    // `p` al posto dell'ultimo, togliendo prima di lui i punti meno importanti che gli stanno troppo vicini
    const salvato = out.pop()!;
    while (out.length > 1 && dist(out[out.length - 1], p) < min && out[out.length - 1].peso < p.peso) out.pop();
    if (out.length && dist(out[out.length - 1], p) < min) { if (dist(out[out.length - 1], salvato) >= min) out.push(salvato); return; }
    out.push(p);
  };
  for (const p of punti) {
    const u = out[out.length - 1];
    if (!u || dist(u, p) >= min) { out.push(p); continue; }
    if (dist(u, p) < 1e-9) { u.peso = Math.max(u.peso, p.peso); continue; }
    if (out.length === 1) continue; // il primo punto del filo resta
    if (p.peso > u.peso) cambia(p);
    else if (p.peso === 2 && u.peso === 2) cambia(sulNodo({ x: (p.x + u.x) / 2, y: (p.y + u.y) / 2 }, 2));
  }
  return out;
}

/** La fermatura dell'esempio: tre punti corti avanti e indietro, all'inizio e alla fine. */
function conFermature(p: Polyline, minimo: number): Polyline {
  if (p.length < 2) return p;
  const verso = (a: Point, b: Point): Point => {
    const d = Math.hypot(b.x - a.x, b.y - a.y), l = Math.ceil(minimo * 10 - 1e-6) / 10, dritto = Math.abs(a.x - b.x) < 1e-9 || Math.abs(a.y - b.y) < 1e-9;
    const k = (dritto ? l : l + 0.1) / d;
    return { x: decimiDst(a.x + (b.x - a.x) * k) / 10, y: decimiDst(a.y + (b.y - a.y) * k) / 10 };
  };
  const a = verso(p[0], p[1]), z = verso(p[p.length - 1], p[p.length - 2]), fine = p[p.length - 1];
  return [a, p[0], a, ...p, z, fine, z];
}

// ---------------------------------------------------------------- tutto insieme

/** Cosa dire del motivo sopra-sotto: se non c'è niente da ordinare, o se le fasce lo tagliano. */
function avvisiMotivo(motivo: number, passate: boolean, fasce: Fascia[]): string[] {
  if (!passate) return ['Con una passata sola per colore non c\'è un sopra e sotto da ordinare: accendi l\'andata e ritorno o ripeti la sequenza dei colori.'];
  const storte = [...new Set(fasce.map((f) => f.linee))].filter((n) => n % motivo).sort((a, b) => a - b);
  if (!storte.length) return [];
  const vicine = storte.map((n) => { const giu = Math.floor(n / motivo) * motivo; return giu ? `${n} → ${giu} o ${giu + motivo}` : `${n} → ${motivo}`; });
  return [`Il motivo sopra e sotto è di ${motivo} linee e qualche fascia non ne è multipla: lì l'ultimo resta tagliato (${vicine.join(', ')}).`];
}

export function costruisciLino(contorni: Contour[], ruoli: RuoliLino, fili: Filo[], parametri: ParametriLino, rapporto: Rapporto = RAPPORTO_LINO): EsitoLino {
  const par = parametriPuliti(parametri);
  const { aree, avvisi } = areeLino(contorni, ruoli, par);
  const vuoto: EsitoLino = { strati: [], aree, riquadro: { minX: 0, minY: 0, maxX: par.panelWidthMm, maxY: par.panelHeightMm }, avvisi, righe: 0, colonne: 0, passoRighe: par.rowSpacingMm, passoColonne: par.columnSpacingMm, lineePerStrato: [], bordoMm: 0, passateBordo: 0, motivo: 0, bordoMassimo: 0, bordoSpostati: 0, sequenza: [] };
  if (!aree.length) return vuoto;
  const riquadro = ingombro(aree.flatMap((a) => a.anelli[0].punti));
  const check = par.design === 'check';
  const fasceRighe = rapportoIntero(fascePulite(rapporto.righe, par.colorCount), par.mirror);
  const fasceColonne = par.sameColumns ? fasceRighe : rapportoIntero(fascePulite(rapporto.colonne, par.colorCount), par.mirror);
  const griglia = (da: number, a: number, passo: number, fasce: Fascia[]): ReturnType<typeof lineeGriglia> => lineeGriglia(da, a, passo, check && par.wholeBands
    ? lineeIntere((a - da) / passo + 1, fasce, (n) => (a - da) / (n - 1) < par.minStitchMm - 1e-6) : undefined);
  const righe = griglia(riquadro.minY, riquadro.maxY, par.rowSpacingMm, fasceRighe), colonne = griglia(riquadro.minX, riquadro.maxX, par.columnSpacingMm, fasceColonne);

  // ---- le passate: A B C, ripetute, e dentro ognuna righe e colonne alternate. Un colore solo non cambia ago: le sue
  // ripetizioni sono altre alternanze dello stesso strato.
  const scelti = Array.from({ length: par.colorCount }, (_, i) => fili[i] ?? FILI_LINO[i % FILI_LINO.length]);
  // nel ciclo entrano solo i colori che hanno qualcosa da cucire: uno vuoto lascerebbe due passate uguali di fila
  const nelRapporto = new Set([...fasceRighe, ...fasceColonne].map((f) => f.colore));
  const pieni = scelti.map((_, i) => i).filter((i) => (check ? nelRapporto.has(i) : !par.roundTrip || scelti[i].quota > 0));
  const usati = pieni.length ? pieni : scelti.map((_, i) => i);
  scelti.forEach((_, i) => { if (!usati.includes(i)) avvisi.push(`colore-${i + 1}: ${check ? 'nessuna fascia gli dà' : 'con questa quota non ha'} righe né colonne, non si cuce.`); });
  const giri = usati.length === 1 ? 1 : par.repeats, alterne = usati.length === 1 ? par.alternations * par.repeats : par.alternations;
  const andataRitorno = par.roundTrip && usati.length > 1, primo = usati[0], ultimo = usati[usati.length - 1];
  // andata e ritorno: A B C B, A B C B… e in fondo A. Le due A dei capi prendono metà delle altre, i colori di mezzo
  // passano due volte per ciclo: così ogni colore ha le stesse linee e la sequenza è uguale letta nei due versi
  const ciclo = andataRitorno ? [...usati, ...usati.slice(1, -1).reverse()] : usati;
  const sequenza = [...Array.from({ length: giri }, () => ciclo).flat(), ...(andataRitorno ? [primo] : [])];
  const visti = scelti.map(() => 0);
  const strati = sequenza.map((colore, is) => {
    const giro = ++visti[colore], capo = is === 0 || is === sequenza.length - 1;
    return {
      filo: scelti[colore], colore, nome: sequenza.length > usati.length ? `colore-${colore + 1}-giro-${giro}` : `colore-${colore + 1}`,
      peso: !andataRitorno ? 1 : colore === ultimo || (colore === primo && !capo) ? 2 : 1,
    };
  });
  const quote = strati.flatMap((s) => Array.from({ length: alterne }, () => Math.max(0, s.filo.quota) * s.peso));
  if (!quote.some((q) => q > 0)) quote.fill(1);
  const rnd = caso(par.seed);
  const passateDi = (colore: number): Passata[] => strati.flatMap((s, strato) => (s.colore === colore ? Array.from({ length: alterne }, (_, al) => ({ turno: strato * alterne + al, strato, peso: s.peso })) : []));
  const turni = (g: ReturnType<typeof lineeGriglia>, fasce: Fascia[], spostaMm: number): number[] => {
    const n = g.quote.length;
    if (!check) return assegna(n, quote, par.randomnessPct, rnd);
    const inizio = par.wholeBands ? 0 : inizioCentrato(n, fasce) - Math.round(spostaMm / g.passo);
    return assegnaCheck(coloriDelCheck(n, fasce, inizio), postiNellaFascia(n, fasce, inizio), passateDi, { ordine: par.weave, disturboPct: par.disturbPct, casualitaPct: par.randomnessPct }, rnd);
  };
  const turniRighe = turni(righe, fasceRighe, par.checkOffsetYMm);
  const turniColonne = turni(colonne, fasceColonne, par.checkOffsetXMm);

  // ---- il livello sopra: le sue linee a caso, con un caso suo (la griglia degli altri non cambia); se il sotto resta
  // vuoto, quelle linee gli altri non le cuciono
  const rndSopra = caso(par.seed * 7919 + 17);
  const scegli = (n: number): Set<number> => {
    const tutte = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rndSopra() * (i + 1)); [tutte[i], tutte[j]] = [tutte[j], tutte[i]]; }
    return new Set(tutte.slice(0, Math.round((n * par.overlayPct) / 100)));
  };
  const sopraRighe = par.overlayPct > 0 ? scegli(righe.quote.length) : new Set<number>();
  const sopraColonne = par.overlayPct > 0 ? scegli(colonne.quote.length) : new Set<number>();
  if (par.overlayEmptyUnder) { for (const i of sopraRighe) turniRighe[i] = -1; for (const i of sopraColonne) turniColonne[i] = -1; }

  const motivo = check && par.weave !== 'caso' ? lineeDelMotivo(par.weave, cellaDi(passateDi(primo)).length) : 0;
  if (motivo) avvisi.push(...avvisiMotivo(motivo, strati.length > usati.length || alterne > 1, [...fasceRighe, ...fasceColonne]));

  // si comincia dall'angolo in alto a sinistra; poi ogni pezzo comincia dove il filo è più vicino
  let qui: Point = { x: riquadro.minX, y: riquadro.minY };
  const uscita: ExportLayer[] = [];
  const lineePerStrato: number[] = [];
  let bordoMm = 0;
  // le corsie del bordo valgono per tutte le passate: contano i fili di tutti i colori
  const corsie = aree.map((a) => {
    const c = corsieDelBordo(a, par.borderLimit, par.borderShiftMm);
    c.riserva([...righe.quote.flatMap((q) => tagliaLinea(a, 'riga', q)), ...colonne.quote.flatMap((q) => tagliaLinea(a, 'colonna', q))]);
    return c;
  });
  // la sequenza da cucire: le passate dei colori, e il livello sopra al suo posto
  type DaCucire = { nome: string; colore: string; is: number };
  const fila: DaCucire[] = strati.map((st, is) => ({ nome: st.nome, colore: st.filo.colore, is }));
  if (sopraRighe.size || sopraColonne.size) fila.splice(Math.min(par.overlayAfter, fila.length), 0, { nome: 'livello-sopra', colore: par.overlayColor, is: -1 });
  fila.forEach((strato, pos) => {
    const is = strato.is;
    const punto = (): number => Math.round((par.stitchLengthMm + (rnd() * 2 - 1) * par.stitchVariationMm) * 10) / 10;
    // la lunghezza del punto e l'ordine dei due versi si scelgono prima, uguali per tutte le aree
    const blocchi = is < 0 ? (() => {
      const riga = { verso: 'riga' as Verso, quote: righe.quote.filter((_, i) => sopraRighe.has(i)), punto: punto() };
      const colonna = { verso: 'colonna' as Verso, quote: colonne.quote.filter((_, i) => sopraColonne.has(i)), punto: punto() };
      return par.order === 'colonne' ? [colonna, riga] : [riga, colonna];
    })() : Array.from({ length: alterne }, (_, al) => {
      // nel ritorno si invertono anche righe e colonne: nessuno dei due versi resta sempre sopra
      const ritorno = andataRitorno && is > (strati.length - 1) / 2;
      const primaRighe = par.order === 'vario' ? rnd() < 0.5 : (par.order === 'righe') !== ritorno;
      const turno = is * alterne + al;
      const riga = { verso: 'riga' as Verso, quote: righe.quote.filter((_, i) => turniRighe[i] === turno), punto: punto() };
      const colonna = { verso: 'colonna' as Verso, quote: colonne.quote.filter((_, i) => turniColonne[i] === turno), punto: punto() };
      return primaRighe ? [riga, colonna] : [colonna, riga];
    }).flat();
    // i pezzi al contrario una passata sì e una no: il colore dopo comincia dove finisce quello prima
    const perArea = (pos % 2 ? [...aree].reverse() : aree).map((area): Polyline => {
      const corsia = corsie[aree.indexOf(area)];
      const cuciti: Cucito[] = [];
      const s0 = piuVicino(area.anelli[0], qui);
      let penna: SulBordo = { anello: 0, s: s0, p: puntoSuAnello(area.anelli[0], s0) };
      for (const b of blocchi) {
        const corse = b.quote.flatMap((q) => tagliaLinea(area, b.verso, q))
          // un tratto più corto del punto minimo non si cuce, se i suoi capi stanno sullo stesso anello (altrimenti è un passaggio)
          .filter(([u, v]) => u.anello !== v.anello || Math.hypot(u.p.x - v.p.x, u.p.y - v.p.y) >= par.minStitchMm);
        if (!corse.length) continue;
        const giro = percorri(area, corse, penna);
        penna = giro.fine;
        bordoMm += giro.bordoMm;
        for (const t of corsia.metti(giro.tratti)) cuciti.push(...puntiDelTratto(t, b.punto, par.minStitchMm));
      }
      if (cuciti.length) qui = penna.p;
      const filo = conPuntoMinimo(cuciti, par.minStitchMm).map(({ x, y }) => ({ x, y }));
      return par.ties ? conFermature(filo, par.minStitchMm) : filo;
    });
    const polylines = perArea.filter((p) => p.length >= 2);
    if (!polylines.length) { avvisi.push(`${strato.nome}: con questa quota non ha righe né colonne, non si cuce.`); return; }
    uscita.push({ id: strato.nome, color: strato.colore, polylines, strokeMm: THREAD_STROKE_MM });
    lineePerStrato.push(blocchi.reduce((n, b) => n + b.quote.length, 0));
  });
  if (Math.min(righe.passo, colonne.passo) < par.minStitchMm - 1e-6) avvisi.push('Il passo della griglia è sotto il punto minimo: dove una passata cuce due linee vicine, i loro capi si uniscono.');
  const passateBordo = bordoMm / aree.reduce((s, a) => s + a.anelli.reduce((k, x) => k + x.lunghezza, 0), 0);
  if (passateBordo > BORDO_MAX) avvisi.push(`Sul bordo il filo ripassa in media ${Math.round(passateBordo)} volte: meno colori, meno ripetizioni o meno alternanze lo alleggeriscono.`);
  const bordoMassimo = Math.max(0, ...corsie.map((c) => c.massimo())), bordoSpostati = corsie.reduce((n, c) => n + c.spostati(), 0);
  if (par.borderLimit && bordoMassimo > par.borderLimit) avvisi.push(`Sul bordo restano fino a ${bordoMassimo} fili uno sopra l'altro: le corsie non bastano. Più spostamento dal contorno, o meno colori, ripetizioni o alternanze.`);
  return { strati: uscita, aree, riquadro, avvisi, righe: righe.quote.length, colonne: colonne.quote.length, passoRighe: righe.passo, passoColonne: colonne.passo, lineePerStrato, bordoMm, passateBordo, motivo, bordoMassimo, bordoSpostati, sequenza: strati.map((st) => st.nome) };
}

// ---------------------------------------------------------------- i file

/** Gli strati come vanno nel DST: l'origine su un nodo della griglia, così i decimi restano quelli del motore. */
export const stratiPerDst = (strati: ExportLayer[]): ExportLayer[] => stratiSullaGrigliaDst(strati).layers;

export const motore: Motore<IngressoLino, ParametriLino> = {
  id: 'punto-lino',
  async genera(ingresso, params) {
    const e = costruisciLino(ingresso.sagoma ?? [], ingresso.ruoli ?? {}, ingresso.fili ?? FILI_LINO, params, ingresso.rapporto);
    return { strati: e.strati, avvisi: e.avvisi, misure: refertoDaStrati(stratiPerDst(e.strati), { centra: false }) };
  },
};

/** Quello che si scrive nel file di progetto, oltre ai parametri: ruoli, fili e il disegno di partenza (R9). */
export interface ProgettoLino { params: ParametriLino; ruoli: RuoliLino; fili: Filo[]; sagoma: Contour[]; rapporto: Rapporto }

export function progetto(p: ProgettoLino): Record<string, unknown> {
  const tondo = (v: number): number => Math.round(v * 1000) / 1000;
  return {
    rgProject: 'punto-lino', version: '0.1.0', params: { ...p.params }, ruoli: p.ruoli, colori: p.fili, rapporto: p.rapporto,
    sagoma: p.sagoma.map((c) => ({ colore: c.color, chiuso: c.closed, punti: c.points.flatMap((q) => [tondo(q.x), tondo(q.y)]) })),
  };
}

/** Rilegge un progetto: null se non è di questo tool. Quello che manca resta com'era di serie. */
export function leggiProgettoLino(meta: Record<string, unknown>): ProgettoLino | null {
  if (meta.rgProject !== 'punto-lino') return null;
  const params = { ...PARAMETRI_LINO };
  const scritti = (meta.params ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(params) as Array<keyof ParametriLino>) if (typeof scritti[k] === typeof params[k]) (params as unknown as Record<string, unknown>)[k] = scritti[k];
  // un progetto di prima delle corsie (2026-12-10) si riapre uguale: tutto sul contorno
  if (typeof scritti.borderLimit !== 'number') params.borderLimit = 0;
  const fili = FILI_LINO.map((f) => ({ ...f }));
  if (Array.isArray(meta.colori)) (meta.colori as Filo[]).slice(0, COLORI_MAX).forEach((f, i) => {
    if (/^#[0-9a-f]{6}$/i.test(String(f?.colore))) fili[i] = { colore: f.colore.toLowerCase(), quota: tra(Number(f.quota), 0, 100) };
  });
  const sagoma: Contour[] = Array.isArray(meta.sagoma)
    ? (meta.sagoma as Array<{ colore: string; chiuso: boolean; punti: number[] }>).map((c) => {
      const points: Polyline = [];
      for (let i = 0; i + 1 < c.punti.length; i += 2) points.push({ x: c.punti[i], y: c.punti[i + 1] });
      return { points, closed: c.chiuso, color: c.colore };
    })
    : [];
  const ruoli = meta.ruoli && typeof meta.ruoli === 'object' ? { ...(meta.ruoli as RuoliLino) } : {};
  const scritto = (meta.rapporto ?? {}) as Partial<Rapporto>;
  const rapporto = { righe: fascePulite(scritto.righe), colonne: fascePulite(scritto.colonne) };
  return { params: parametriPuliti(params), ruoli, fili, sagoma, rapporto };
}

/** I ruoli di partenza: il colore del contorno chiuso più grande è il perimetro, gli altri si scelgono a mano. */
export function ruoliDiPartenza(contorni: Contour[]): RuoliLino {
  let grande = 0, colore = '';
  for (const c of contorni) {
    if (c.points.length < 3 || !(c.closed || isGeometricallyClosed(c.points))) continue;
    const m = measureContours([c]);
    if (m.widthMm * m.heightMm > grande) { grande = m.widthMm * m.heightMm; colore = c.color; }
  }
  return colore ? { [colore]: 'MASTER_OUTLINE' } : {};
}

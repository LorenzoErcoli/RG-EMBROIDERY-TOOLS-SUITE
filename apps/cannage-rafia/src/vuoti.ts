// Cannage rafia — le AREE VUOTE (R5).
//
// Lorenzo, 2026-12-15: «nel tool del cannage va inserita la possibilità di gestire le aree vuote con i
// passaggi sul bordo delle aree». Dentro un'area vuota non si ricama, e il filo che deve andare dall'altra
// parte non la attraversa: cammina sul suo bordo, dalla parte più corta.
//
// Qui c'è quello che serve a tutti gli stop:
// - gli ANELLI su cui il filo cammina: il bordo delle aree allargato della distanza scelta. Le aree che si
//   toccano o si accavallano diventano un anello solo (R28: una risposta sola a «dove non si ricama»);
// - il GIRO fra due punti di un anello, dalla parte più corta, a punti che non tagliano la curva;
// - la rete di sicurezza `fuoriDaiVuoti`: prende il filo di uno stop, butta quello che cade dentro e al suo
//   posto mette il giro. Vale per ogni stop, anche per quelli che dei vuoti non sanno niente (griglia,
//   contorno, bordatura) e per i passaggi sui lati dei rombi delle basi.
// Linee e cornice invece i vuoti li conoscono mentre si generano (linee.ts, cornice.ts): lì il filo è
// ripassato tante volte sullo stesso tratto, e girarci attorno dopo vorrebbe dire nove giri invece di uno.
//
// Il giro attorno a un vuoto c'è anche nel core (`avoidVoids`), ma lavora su una retta alla volta e stacca dal
// bordo solo i vertici: su un cerchio con 0,5 mm di distanza le corde fra un vertice e l'altro ci rientrano.
import { incatena, livello, pointInPolygon, segmentPolygonIntersections, simplifyPolyline } from '@rg/core';
import type { Punto } from './linee';
import type { Warp } from './curvo';
import { sagomaDaAnello, sagomaDaLati, type Sagoma } from './sagoma';
import { anelloPercorribile, ascissa, puntoAd, type Anello } from './stop';

/** Il bordo di un'area vuota (o di più aree che si toccano), pronto da percorrere. */
export type BordoVuoto = Anello & {
  ingombro: { x0: number; y0: number; x1: number; y1: number };
  /** Dove il bordo fa uno spigolo: lì il filo mette sempre un punto. */
  spigolo: boolean[];
};

export type Vuoti = {
  /** Dove cammina il filo: le aree allargate della distanza. */
  bordi: BordoVuoto[];
  /** Oltre questi (un poco più dentro dei bordi) il filo è «entrato»: fra gli uni e gli altri c'è la tolleranza. */
  limiti: BordoVuoto[];
  /** Quanto una corda può staccarsi dal bordo mentre lo segue, mm. */
  corda: number;
  /** La distanza chiesta fra il filo e l'area, mm. */
  distanza: number;
  /** Il pezzo di ricamo più corto che si cuce davanti a un'area vuota, mm: un soffio più del punto minimo. */
  pezzoMinimo: number;
};

/** Anche con la distanza a zero il bordo si tiene di un soffio fuori: agli spigoli la corda taglia di tanto. */
const DISTANZA_MINIMA = 0.1;
/** Sotto questa svolta, in gradi, un vertice è curva e non spigolo. */
const SPIGOLO_GRADI = 25;
/** Quanto è lungo al massimo uno smusso nato dalla griglia, mm. */
const SMUSSO = 0.6;
/** Il passo della griglia su cui si disegna il bordo allargato, mm, e il numero di celle oltre cui si allarga. */
const CELLA = 0.25, CELLE_MAX = 3_000_000;

/** Dal punto minimo del programma al pezzo più corto: il decimo in più copre la deformazione del cartamodello curvo. */
export const pezzoMinimoDa = (puntoMinimo: number) => Math.max(0.5, puntoMinimo || 0) + 0.1;

const dist = (p: Punto, q: Punto) => Math.hypot(q.x - p.x, q.y - p.y);
const lerp = (p: Punto, q: Punto, t: number): Punto => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });

function distanzaDaLato(p: Punto, a: Punto, b: Punto): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
}

function bordo(punti: Punto[]): BordoVuoto | null {
  const anello = anelloPercorribile(punti);
  if (!anello) return null;
  const P = anello.punti, n = P.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const spigolo = P.map((p, i) => {
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    let svolta = Math.abs(Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x));
    if (svolta > Math.PI) svolta = 2 * Math.PI - svolta;
    return (svolta * 180) / Math.PI > SPIGOLO_GRADI;
  });
  return { ...anello, ingombro: { x0, y0, x1, y1 }, spigolo };
}

/**
 * Gli spigoli tornano vivi. La curva di livello li smussa di una cella (due o tre latucci in mezzo millimetro): il
 * filo ci metterebbe punti troppo corti e taglierebbe l'angolo. Lo smusso si toglie prolungando i due lati lunghi che
 * ha accanto fino a dove si incontrano.
 */
function spigoliVivi(anello: Punto[]): Punto[] {
  const n = anello.length, lungo = (i: number) => dist(anello[i % n], anello[(i + 1) % n]);
  const grandi = anello.map((_, i) => i).filter((i) => lungo(i) > 2 * SMUSSO);
  if (grandi.length < 3) return anello;
  const out: Punto[] = [];
  grandi.forEach((i, k) => {
    const j = grandi[(k + 1) % grandi.length] + (k + 1 === grandi.length ? n : 0);
    // dal capo del lato i (p) all'inizio del lato j (q): quello che c'è in mezzo, se è corto, era uno spigolo
    const a = anello[i], p = anello[(i + 1) % n], q = anello[j % n], b = anello[(j + 1) % n];
    const mezzo = Array.from({ length: j - i }, (_, h) => anello[(i + 1 + h) % n]);
    const u = { x: p.x - a.x, y: p.y - a.y }, w = { x: q.x - b.x, y: q.y - b.y }, m = { x: q.x - p.x, y: q.y - p.y };
    const croce = u.x * w.y - u.y * w.x;
    const corsa = mezzo.slice(1).reduce((t, z, h) => t + dist(mezzo[h], z), 0);
    if (corsa > 0 && corsa < SMUSSO && Math.abs(croce) > 1e-9) {
      const t = (m.x * w.y - m.y * w.x) / croce, r = (m.x * u.y - m.y * u.x) / croce; // p + t·u = q + r·w
      const punta = { x: p.x + t * u.x, y: p.y + t * u.y };
      if (t > 0 && r > 0 && dist(punta, p) < SMUSSO && dist(punta, q) < SMUSSO) { out.push(punta); return; }
    }
    out.push(...mezzo);
  });
  return out;
}

/**
 * Le aree vuote pronte da usare, o null se non ce ne sono. Il bordo allargato si legge come curva di livello
 * della distanza dalle aree (le primitive del core: `livello`, `incatena`): così più aree vicine, accavallate
 * o concave danno da sole l'anello giusto, senza incroci.
 */
export function creaVuoti(aree: Punto[][], distanzaMm: number, puntoMinimo = 0.5): Vuoti | null {
  const buone = aree.filter((r) => r.length >= 3);
  if (!buone.length) return null;
  const distanza = Math.max(DISTANZA_MINIMA, Number.isFinite(distanzaMm) ? distanzaMm : 0);
  const dentro = 0.6 * (distanza - DISTANZA_MINIMA);
  const banda = distanza + 4 * CELLA;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of buone) for (const p of r) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const cella = Math.max(CELLA, Math.sqrt(((x1 - x0) * (y1 - y0)) / CELLE_MAX));
  x0 -= banda + cella; y0 -= banda + cella;
  const cols = Math.ceil((x1 + banda - x0) / cella) + 2, rows = Math.ceil((y1 + banda - y0) / cella) + 2;
  const LONTANO = 1e6;
  const campo = new Float32Array(cols * rows).fill(LONTANO);
  for (const r of buone) {
    // la distanza da QUESTA area, positiva fuori: vera vicino al bordo, «lontana» altrove. Fra più aree vince la
    // più piccola: il lato di un'area che sta dentro un'altra non conta.
    const sua = new Float32Array(cols * rows).fill(LONTANO);
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length];
      const c0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - banda - x0) / cella)), c1 = Math.min(cols - 1, Math.ceil((Math.max(a.x, b.x) + banda - x0) / cella));
      const r0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - banda - y0) / cella)), r1 = Math.min(rows - 1, Math.ceil((Math.max(a.y, b.y) + banda - y0) / cella));
      for (let j = r0; j <= r1; j++) for (let c = c0; c <= c1; c++) {
        const d = distanzaDaLato({ x: x0 + (c + 0.5) * cella, y: y0 + (j + 0.5) * cella }, a, b), k = j * cols + c;
        if (d < sua[k]) sua[k] = d;
      }
    });
    for (let j = 0; j < rows; j++) {
      const y = y0 + (j + 0.5) * cella, xs: number[] = [];
      r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a.y > y) !== (b.y > y)) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)); });
      xs.sort((p, q) => p - q);
      let k = 0;
      for (let c = 0; c < cols; c++) {
        const x = x0 + (c + 0.5) * cella;
        while (k < xs.length && xs[k] <= x) k++;
        const i = j * cols + c, d = k % 2 ? -sua[i] : sua[i];
        if (d < campo[i]) campo[i] = d;
      }
    }
  }
  const tutto = new Uint8Array(cols * rows).fill(1);
  const anelli = (quota: number): BordoVuoto[] => incatena(livello(campo, tutto, cols, rows, x0, y0, cella, quota), cella * 0.2)
    .map((c) => bordo(spigoliVivi(simplifyPolyline(c, 0.02)))).filter((b): b is BordoVuoto => !!b);
  // un anello dentro un altro è un'isola chiusa in mezzo a un'area fatta a ciambella: il filo non ci arriva senza
  // attraversarla, quindi è vuota anche lei
  const esterni = (tutti: BordoVuoto[]) => tutti.filter((b) => !tutti.some((o) => o !== b && o.L > b.L && pointInPolygon(b.punti[0], o.punti)));
  const bordi = esterni(anelli(distanza));
  if (!bordi.length) return null;
  return { bordi, limiti: esterni(anelli(dentro)), corda: distanza - dentro - 0.02, distanza, pezzoMinimo: pezzoMinimoDa(puntoMinimo) };
}

/** Gli stessi bordi sul reticolo ideale di un cartamodello curvo: linee e cornice lavorano lì (curvo.ts). */
export function vuotiIdeali(v: Vuoti, warp: Warp): Vuoti {
  const porta = (b: BordoVuoto): BordoVuoto | null => {
    const fitto: Punto[] = [];
    b.punti.forEach((p, i) => {
      const q = b.punti[(i + 1) % b.punti.length], n = Math.max(1, Math.ceil(dist(p, q) / 2));
      for (let k = 0; k < n; k++) fitto.push(warp.indietro(lerp(p, q, k / n)));
    });
    return bordo(fitto);
  };
  const tutti = (l: BordoVuoto[]) => l.map(porta).filter((b): b is BordoVuoto => !!b);
  return { ...v, bordi: tutti(v.bordi), limiti: tutti(v.limiti) };
}

// ---------------------------------------------------------------------------------------------------
// Il giro sul bordo.

const nelRiquadro = (b: BordoVuoto, p: Punto, q: Punto = p) => Math.max(p.x, q.x) >= b.ingombro.x0 && Math.min(p.x, q.x) <= b.ingombro.x1
  && Math.max(p.y, q.y) >= b.ingombro.y0 && Math.min(p.y, q.y) <= b.ingombro.y1;

/** Vero se il punto sta dentro il bordo. */
export const dentroBordo = (b: BordoVuoto, p: Punto): boolean => nelRiquadro(b, p) && pointInPolygon(p, b.punti);

/** I punti della strada sul bordo da `u0` a `u1` nel verso dato (+1 = avanti), capi compresi, con la loro distanza da `u0`. */
function strada(b: BordoVuoto, u0: number, u1: number, verso: 1 | -1): { p: Punto; s: number; spigolo: boolean }[] {
  const corsa = (((verso * (u1 - u0)) % b.L) + b.L) % b.L;
  const mezzo: { p: Punto; s: number; spigolo: boolean }[] = [];
  b.punti.forEach((p, i) => {
    const s = (((verso * (b.cum[i] - u0)) % b.L) + b.L) % b.L;
    if (s > 1e-6 && s < corsa - 1e-6) mezzo.push({ p, s, spigolo: b.spigolo[i] });
  });
  mezzo.sort((p, q) => p.s - q.s);
  return [{ p: puntoAd(b.punti, b.cum, b.L, u0), s: 0, spigolo: true }, ...mezzo, { p: puntoAd(b.punti, b.cum, b.L, u1), s: corsa, spigolo: true }];
}

/**
 * Il giro sul bordo da un punto all'altro, dalla parte più corta: i punti dopo quello di partenza, l'ultimo è
 * l'arrivo. Ogni punto è lungo al massimo `passo`, si ferma agli spigoli e non taglia la curva più di `corda`.
 * `evita` dice dove non conviene camminare (fuori dal pezzo): quel tratto si conta dieci volte.
 */
export function giroSulBordo(
  b: BordoVuoto, da: Punto, a: Punto, passo: number, corda: number, minimo = 0.5, evita?: (p: Punto) => boolean,
): { punti: Punto[]; mm: number } {
  const u0 = ascissa(b.punti, b.cum, da), u1 = ascissa(b.punti, b.cum, a);
  const strade = ([1, -1] as const).map((v) => strada(b, u0, u1, v));
  const lunga = (s: (typeof strade)[0]) => s[s.length - 1].s;
  const costo = (s: (typeof strade)[0]) => {
    if (!evita) return lunga(s);
    let c = lunga(s);
    for (let i = 1; i < s.length; i++) if (evita(lerp(s[i - 1].p, s[i].p, 0.5))) c += 9 * (s[i].s - s[i - 1].s);
    return c;
  };
  const via = costo(strade[0]) <= costo(strade[1]) ? strade[0] : strade[1];
  const fine = lunga(via);
  if (fine < 1e-6) return { punti: [], mm: 0 };
  const puntoA = (s: number): Punto => {
    let i = 1;
    while (i < via.length - 1 && via[i].s < s) i++;
    const l = via[i].s - via[i - 1].s;
    return lerp(via[i - 1].p, via[i].p, l > 0 ? (s - via[i - 1].s) / l : 1);
  };
  const tiene = (s0: number, s1: number) => {
    const p = puntoA(s0), q = puntoA(s1);
    return via.every((v) => v.s <= s0 || v.s >= s1 || distanzaDaLato(v.p, p, q) <= corda);
  };
  const min = Math.max(0.1, minimo), max = Math.max(min, passo);
  const punti: Punto[] = [];
  for (let s = 0; s < fine - 1e-6;) {
    // il punto più corto: a cavallo di uno spigolo la strada fa angolo, e quello che conta è il punto dritto
    let primo = s + min;
    while (primo < fine && dist(puntoA(s), puntoA(primo)) < min) primo += 0.05;
    const spigolo = via.find((v) => v.spigolo && v.s >= primo - 1e-9)?.s ?? fine;
    let t = Math.min(Math.max(s + max, primo), spigolo);
    while (t > primo && !tiene(s, t)) t = Math.max(primo, s + (t - s) * 0.85);
    // l'ultimo pezzo non resta più corto del minimo: si divide con quello prima
    if (t < fine && dist(puntoA(t), puntoA(fine)) < min) {
      const corto = (z: number) => Math.min(dist(puntoA(s), puntoA(z)), dist(puntoA(z), puntoA(fine)));
      const meglio = Array.from({ length: 19 }, (_, k) => s + ((fine - s) * (k + 1)) / 20).reduce((p, z) => (corto(z) > corto(p) ? z : p), s + (fine - s) / 2);
      t = (fine - s <= max && tiene(s, fine)) || corto(meglio) < min ? fine : meglio;
    }
    punti.push(t >= fine ? via[via.length - 1].p : puntoA(t));
    s = t;
  }
  return { punti, mm: fine };
}

// ---------------------------------------------------------------------------------------------------
// Il pezzo senza i vuoti.

/**
 * I fori del disegno (dove le zone mancano) che un'area vuota copre si richiudono: lì comanda l'area vuota, che
 * sa come girarci attorno, e il pezzo resta uno. Un foro che nessuno ha segnato, o coperto solo a metà, resta
 * com'era. Si guarda ai LATI e non agli anelli: dove i rombi si toccano di punta un anello può portarsi dietro una
 * coda fino al bordo del pezzo.
 */
export function senzaForiCoperti(sagoma: Sagoma, aree: Punto[][]): Sagoma {
  if (sagoma.anello || sagoma.anelli.length < 2) return sagoma;
  const vicino = (p: Punto, anello: Punto[], d: number) => anello.some((a, i) => distanzaDaLato(p, a, anello[(i + 1) % anello.length]) <= d);
  const coperto = (p: Punto) => aree.some((r) => pointInPolygon(p, r) || vicino(p, r, 1));
  const interni = sagoma.lati.filter(([a, b]) => ![a, lerp(a, b, 0.5), b].every((p) => vicino(p, sagoma.anelli[0], 0.6)));
  // i lati che si toccano per un capo sono lo stesso foro
  const capo = interni.map((_, i) => i);
  const cima = (i: number): number => (capo[i] === i ? i : (capo[i] = cima(capo[i])));
  interni.forEach(([a, b], i) => {
    for (let j = 0; j < i; j++) if (interni[j].some((q) => dist(a, q) < 0.3 || dist(b, q) < 0.3)) capo[cima(i)] = cima(j);
  });
  const scoperti = new Set(interni.flatMap(([a, b], i) => ([a, lerp(a, b, 0.5), b].every(coperto) ? [] : [cima(i)])));
  const via = new Set(interni.filter((_, i) => !scoperti.has(cima(i))));
  return via.size ? sagomaDaLati(sagoma.lati.filter((l) => !via.has(l))) : sagoma;
}

/**
 * Quello che resta di un segmento fuori dalle aree vuote: i pezzi da `a` a `b`, nell'ordine, senza quelli più corti
 * del minimo. Davanti a un'area vuota il ricamo arriva fino al suo bordo (Lorenzo, 2026-12-15: «anche a zero la
 * cornice dei rombi rimane davvero troppo distante»): un pezzo che non ci sta si accorcia, non si toglie.
 */
export function fuoriDalBordo(v: Vuoti, a: Punto, b: Punto): [Punto, Punto][] {
  const tagli = v.bordi.flatMap((o) => (nelRiquadro(o, a, b) ? segmentPolygonIntersections(a, b, o.punti).map((h) => h.t) : [])).sort((p, q) => p - q);
  if (!tagli.length) return v.bordi.some((o) => dentroBordo(o, a)) ? [] : [[a, b]];
  const out: [number, number][] = [];
  [...tagli, 1].forEach((t1, i) => {
    const t0 = i ? tagli[i - 1] : 0;
    if (t1 - t0 < 1e-9 || v.bordi.some((o) => dentroBordo(o, lerp(a, b, (t0 + t1) / 2)))) return;
    const ultimo = out[out.length - 1];
    if (ultimo && t0 - ultimo[1] < 1e-9) ultimo[1] = t1; else out.push([t0, t1]);
  });
  return out.filter(([t0, t1]) => (t1 - t0) * dist(a, b) >= v.pezzoMinimo).map(([t0, t1]) => [lerp(a, b, t0), lerp(a, b, t1)]);
}

/** Il pezzo con le aree vuote tolte dai tagli delle rette. `distanza` resta quella dal bordo del pezzo: i margini
 *  pensati per lui (rientro della cornice, margine verticale delle linee) verso un'area vuota non valgono. */
export function sagomaMenoVuoti(sagoma: Sagoma, v: Vuoti): Sagoma {
  const buchi = v.bordi.map((b) => sagomaDaAnello(b.punti));
  const meno = (tratti: [number, number][], via: [number, number][]) => {
    let out = tratti;
    for (const [v0, v1] of via) out = out.flatMap(([a, b]): [number, number][] => (v1 <= a || v0 >= b ? [[a, b]] : [[a, v0], [v1, b]].filter(([p, q]) => q - p > 1e-6) as [number, number][]));
    return out;
  };
  return {
    ...sagoma,
    estensioniX: (y) => meno(sagoma.estensioniX(y), buchi.flatMap((b) => b.estensioniX(y))),
    estensioniY: (x) => meno(sagoma.estensioniY(x), buchi.flatMap((b) => b.estensioniY(x))),
  };
}

/** I tratti di una riga orizzontale occupati da ogni bordo: [da, a, quale bordo], da sinistra a destra. */
export function vuotiSullaRiga(v: Vuoti, y: number): { x0: number; x1: number; bordo: number }[] {
  const out: { x0: number; x1: number; bordo: number }[] = [];
  v.bordi.forEach((b, bordo) => {
    if (y < b.ingombro.y0 || y > b.ingombro.y1) return;
    const xs = segmentPolygonIntersections({ x: b.ingombro.x0 - 1, y }, { x: b.ingombro.x1 + 1, y }, b.punti).map((h) => h.point.x);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) out.push({ x0: xs[i], x1: xs[i + 1], bordo });
  });
  return out.sort((p, q) => p.x0 - q.x0);
}

/** Vero se il segmento entra in un bordo più della tolleranza. */
export const attraversa = (v: Vuoti, p: Punto, q: Punto): boolean => v.limiti.some((b) => nelRiquadro(b, p, q)
  && (pointInPolygon(p, b.punti) || pointInPolygon(q, b.punti) || segmentPolygonIntersections(p, q, b.punti).length > 0));

// ---------------------------------------------------------------------------------------------------
// La rete di sicurezza.

/** Un pezzo di filo fuori dai vuoti, o un giro sul bordo fra due pezzi. */
type Pezzo = { punti: Punto[]; giro: boolean };

/** Un andirivieni più largo di così non è un ripasso dello stesso punto, mm. */
const RIPASSO = 14;

/**
 * Il filo di uno stop senza quello che cade nelle aree vuote. Dove entra si ferma sul bordo, lo percorre dalla
 * parte più corta e riprende dove il filo usciva; quello che sta tutto dentro sparisce. Un cordoncino ripassato
 * a cavallo di un vuoto stretto non gira nove volte: si finisce prima una parte, poi un giro solo, poi l'altra.
 */
export function fuoriDaiVuoti(
  blocchi: Punto[][], v: Vuoti, passo: number, minimo = 0.5, evita?: (p: Punto) => boolean,
): { blocchi: Punto[][]; giri: number; giriMm: number } {
  const conto = { giri: 0, giriMm: 0 };
  const uscita: Punto[][] = [];
  for (const blocco of blocchi) {
    if (blocco.length < 2 || !blocco.some((p, i) => i > 0 && attraversa(v, blocco[i - 1], p))) { uscita.push(blocco); continue; }
    const pezzi: Pezzo[] = [];
    let fuori: Punto[] = [];
    /** Il vuoto in cui si è, e da dove ci si è entrati (null se il filo comincia lì dentro). */
    let qui: { k: number; da: Punto | null } | null = null;
    const chiudi = () => { if (fuori.length) pezzi.push({ punti: fuori, giro: false }); fuori = []; };
    const esci = (a: Punto) => {
      const b = v.bordi[bordoDi(v, qui!.k)];
      if (qui!.da) {
        const g = giroSulBordo(b, qui!.da, a, passo, v.corda, minimo, evita);
        pezzi.push({ punti: [qui!.da, ...g.punti], giro: true });
      }
      fuori = [a];
      qui = null;
    };
    const primo = v.limiti.findIndex((b) => dentroBordo(b, blocco[0]));
    if (primo >= 0) qui = { k: primo, da: null }; else fuori = [blocco[0]];
    for (let i = 1; i < blocco.length; i++) {
      const p = blocco[i - 1], q = blocco[i];
      // dove il segmento taglia i limiti, in ordine: ogni taglio è un'entrata o un'uscita
      const tagli = v.limiti.flatMap((b, k) => (nelRiquadro(b, p, q) ? segmentPolygonIntersections(p, q, b.punti).map((h) => ({ t: h.t, k })) : []))
        .sort((m, n) => m.t - n.t);
      let prima = 0;
      for (const { t, k } of tagli) {
        const b = v.bordi[bordoDi(v, k)];
        if (!qui) {
          // si entra: il punto sul bordo è l'ultimo passaggio prima del taglio (o il più vicino, se si era già a filo)
          const sul = segmentPolygonIntersections(p, q, b.punti).filter((h) => h.t <= t + 1e-9 && h.t >= prima - 1e-9).pop()?.point
            ?? puntoAd(b.punti, b.cum, b.L, ascissa(b.punti, b.cum, lerp(p, q, t)));
          const ultimo = fuori[fuori.length - 1];
          if (ultimo && dist(ultimo, sul) < minimo && fuori.length > 1) fuori.pop();
          if (!fuori.length || dist(fuori[fuori.length - 1], sul) > 0.05) fuori.push(sul);
          chiudi();
          qui = { k, da: sul };
        } else if (qui.k === k) {
          const sul = segmentPolygonIntersections(p, q, b.punti).find((h) => h.t >= t - 1e-9)?.point
            ?? puntoAd(b.punti, b.cum, b.L, ascissa(b.punti, b.cum, lerp(p, q, t)));
          esci(sul);
        }
        prima = t;
      }
      if (!qui && (!fuori.length || dist(fuori[fuori.length - 1], q) >= (fuori.length === 1 && pezzi.length && i < blocco.length - 1 ? minimo : 1e-6))) fuori.push(q);
    }
    if (!qui) chiudi();
    const ordinati = senzaRipassi(pezzi, v.distanza);
    const out: Punto[] = [];
    for (const z of ordinati) {
      if (z.giro) { conto.giri++; for (let i = 1; i < z.punti.length; i++) conto.giriMm += dist(z.punti[i - 1], z.punti[i]); }
      for (const p of z.punti) if (!out.length || dist(out[out.length - 1], p) > 0.05) out.push(p);
    }
    const netto = senzaCorti(out, v, minimo);
    if (netto.length > 1) uscita.push(netto);
  }
  return { blocchi: uscita, ...conto };
}

/** Su uno spigolo un punto troppo corto vale più di un angolo tagliato di così poco (un quarto del filo), mm. */
const ANGOLO = 0.12;
/** Quanto un segmento entra nei limiti, mm (0 = resta fuori). */
function affondo(v: Vuoti, p: Punto, q: Punto): number {
  let fondo = 0;
  const n = Math.max(2, Math.ceil(dist(p, q) / 0.1));
  for (const b of v.limiti) if (nelRiquadro(b, p, q)) for (let k = 0; k <= n; k++) {
    const z = lerp(p, q, k / n);
    if (dentroBordo(b, z)) fondo = Math.max(fondo, dist(z, puntoAd(b.punti, b.cum, b.L, ascissa(b.punti, b.cum, z))));
  }
  return fondo;
}

/**
 * Il punto minimo, dopo i giri: dove il filo riprende dal bordo può nascere un punto corto. Si toglie se quello che
 * resta non taglia il vuoto (a uno spigolo può sfiorarlo). Se no si allunga: uno dei suoi due capi scivola sul filo da cui
 * arriva, o su quello che segue, quanto basta. Il primo e l'ultimo punto del tratto restano dove sono.
 */
function senzaCorti(punti: Punto[], v: Vuoti, minimo: number): Punto[] {
  const netto: Punto[] = [];
  const resto = punti.slice();
  /** `da` spostato verso `verso` finché dista il minimo da `fermo`; null se non ci si arriva, o se il punto prima diventa corto. */
  const scivola = (da: Punto, verso: Punto, fermo: Punto): Punto | null => {
    const lungo = dist(da, verso);
    for (let mm = 0.02; mm <= lungo - minimo; mm += 0.02) {
      const q = lerp(da, verso, mm / lungo);
      if (dist(q, fermo) >= minimo) return affondo(v, q, fermo) <= Math.max(ANGOLO, affondo(v, da, fermo)) + 0.05 ? q : null;
    }
    return null;
  };
  for (let i = 0; i < resto.length; i++) {
    const u = netto[netto.length - 1], dopo = resto[i + 1];
    let p = resto[i];
    if (u && dopo && dist(u, p) < minimo) {
      if (affondo(v, u, dopo) <= ANGOLO) continue;
      const indietro = netto.length > 1 ? scivola(u, netto[netto.length - 2], p) : null;
      if (indietro) netto[netto.length - 1] = indietro;
      else p = scivola(p, dopo, u) ?? p;
    }
    netto.push(p);
  }
  return netto;
}

/**
 * L'ULTIMO PUNTO di ogni tratto non è più corto del minimo (Lorenzo, 2026-12-16). La pulizia del core tiene sempre il primo
 * e l'ultimo punto, e toglie quelli vicini a chi viene prima: così l'ultimo poteva restare a un decimo dal penultimo. Qui si
 * toglie il penultimo, e il ricamo finisce dove finiva. Se però il filo taglierebbe un'area vuota, resta com'è.
 */
export function ultimoPuntoLungo(blocchi: Punto[][], minimo: number, v: Vuoti | null = null): Punto[][] {
  return blocchi.map((b) => {
    const fine = b[b.length - 1];
    let n = b.length - 1;
    while (n > 1 && dist(b[n - 1], fine) < minimo && (!v || affondo(v, b[n - 2], fine) <= ANGOLO)) n--;
    return n === b.length - 1 ? b : [...b.slice(0, n), fine];
  });
}

/** Un cammino sul bordo più lungo di così, mm, è un giro; sotto è il passo da una colonna all'altra. */
const GIRO = 10;
/** Due colonne vicine della stessa parte: fra l'una e l'altra sul bordo non c'è più di così, mm. */
const COLONNA = 8;

/**
 * Le basi si cuciono a colonne, e dove un vuoto finisce in mezzo a un rombo ogni colonna sta metà di qua e metà di
 * là: il motivo girerebbe attorno alla punta del vuoto a ogni colonna, venti volte sullo stesso filo. Qui si cuce
 * prima tutta una parte, poi un giro, poi l'altra (e un giro per tornare, se il rombo continua di qua). I cammini
 * sul bordo prendono il punto dei passaggi.
 */
export function unGiroPerParte(blocco: Punto[], v: Vuoti, passo: number, minimo = 0.5): Punto[] {
  const sul = (b: BordoVuoto, p: Punto) => p.x > b.ingombro.x0 - 0.3 && p.x < b.ingombro.x1 + 0.3 && p.y > b.ingombro.y0 - 0.3 && p.y < b.ingombro.y1 + 0.3
    && dist(p, puntoAd(b.punti, b.cum, b.L, ascissa(b.punti, b.cum, p))) < 0.25;
  // i giri: i tratti di filo che restano su un bordo per più di GIRO
  type Giro = { i: number; j: number; b: BordoVuoto };
  const giri: Giro[] = [];
  for (let i = 1; i < blocco.length;) {
    const b = v.bordi.find((c) => sul(c, blocco[i - 1]) && sul(c, blocco[i]) && sul(c, lerp(blocco[i - 1], blocco[i], 0.5)));
    if (!b) { i++; continue; }
    let j = i, mm = dist(blocco[i - 1], blocco[i]);
    while (j + 1 < blocco.length && sul(b, blocco[j + 1]) && sul(b, lerp(blocco[j], blocco[j + 1], 0.5))) { j++; mm += dist(blocco[j - 1], blocco[j]); }
    // il primo e l'ultimo punto del giro possono partire da appena fuori dal bordo: un punto lungo che ci corre accanto
    const accanto = (k: number, h: number) => !!blocco[h] && dist(blocco[k], blocco[h]) > 4 && dist(blocco[h], puntoAd(b.punti, b.cum, b.L, ascissa(b.punti, b.cum, blocco[h]))) < 1.5
      && !attraversa(v, blocco[k], blocco[h]) && giroSulBordo(b, blocco[k], blocco[h], passo, v.corda, minimo).mm < dist(blocco[k], blocco[h]) + 2;
    const inizio = i - 1 > (giri[giri.length - 1]?.j ?? 0) && accanto(i - 1, i - 2) ? i - 2 : i - 1;
    if (inizio < i - 1) mm += dist(blocco[inizio], blocco[i - 1]);
    if (accanto(j, j + 1)) { j++; mm += dist(blocco[j - 1], blocco[j]); }
    if (mm > GIRO) giri.push({ i: inizio, j, b });
    i = j + 1;
  }
  if (!giri.length) return blocco;
  const parti = [...giri, null].map((g, k) => blocco.slice(k ? giri[k - 1].j : 0, g ? g.i + 1 : undefined));
  const cammino = (b: BordoVuoto, da: Punto, a: Punto) => giroSulBordo(b, da, a, passo, v.corda, minimo);
  const fine = (p: Punto[]) => p[p.length - 1];
  // la parte k+2 comincia accanto a dove finisce la k: stanno dalla stessa parte del vuoto
  const accanto = (k: number) => k + 1 < giri.length && giri[k].b === giri[k + 1].b && cammino(giri[k].b, fine(parti[k]), parti[k + 2][0]).mm <= COLONNA;
  const out: Punto[] = [...parti[0]];
  const vai = (b: BordoVuoto, parte: Punto[]) => { for (const p of [...cammino(b, fine(out), parte[0]).punti, ...parte.slice(1)]) out.push(p); };
  for (let k = 0; k < giri.length;) {
    let n = k;
    while (accanto(n)) n++;
    const b = giri[k].b;
    // parti k … n+1: una sì e una no dalla stessa parte. L'ultima va per ultima, così il filo riprende da dove doveva
    const ultima = n + 1, qua: number[] = [], la: number[] = [];
    for (let m = k + 1; m < ultima; m++) ((m - k) % 2 ? la : qua).push(m);
    for (const m of [...qua, ...la, ultima]) vai(b, parti[m]);
    k = ultima;
  }
  return senzaCorti(out, v, minimo);
}

/** Il bordo da percorrere per uscire da un limite: due limiti separati possono stare nello stesso bordo. */
const casa = new WeakMap<Vuoti, number[]>();
function bordoDi(v: Vuoti, limite: number): number {
  let m = casa.get(v);
  if (!m) { m = v.limiti.map((l) => Math.max(0, v.bordi.findIndex((b) => dentroBordo(b, l.punti[0])))); casa.set(v, m); }
  return m[limite];
}

/**
 * Tre giri di fila sullo stesso arco — avanti, indietro, avanti — con in mezzo solo un punto corto: è un pezzo
 * ripassato a cavallo del vuoto. Si cuce prima tutto di qua, poi si gira una volta, poi tutto di là.
 */
function senzaRipassi(pezzi: Pezzo[], distanza: number): Pezzo[] {
  const out: Pezzo[] = [];
  const capi = (z: Pezzo) => [z.punti[0], z.punti[z.punti.length - 1]] as const;
  const corto = (z: Pezzo) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of z.punti) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return Math.hypot(x1 - x0, y1 - y0) <= RIPASSO;
  };
  const vicini = 1 + distanza;
  const inverso = (g: Pezzo, h: Pezzo) => { const [a, b] = capi(g), [c, d] = capi(h); return dist(a, d) <= vicini && dist(b, c) <= vicini; };
  // due pezzi fuori di fila sono uno solo
  const metti = (z: Pezzo) => {
    const u = out[out.length - 1];
    if (u && !u.giro && !z.giro) out[out.length - 1] = { giro: false, punti: [...u.punti, ...z.punti] };
    else out.push(z);
  };
  for (const z of pezzi) {
    metti(z);
    const n = out.length;
    if (n < 5 || !z.giro) continue;
    const [g1, diLa, g2, diQua, g3] = out.slice(n - 5);
    if (!g1.giro || diLa.giro || !g2.giro || diQua.giro || !inverso(g1, g2) || !inverso(g2, g3) || !corto(diLa) || !corto(diQua)) continue;
    // di qua, poi il giro, poi di là: il giro di ritorno e quello di nuovo avanti non servono
    out.length = n - 5;
    metti(diQua); metti(g1); metti(diLa);
  }
  return out;
}

// Le aree da riempire: dai contorni (perimetri e aree vuote) agli anelli PULITI. Un perimetro e un'area vuota possono
// accavallarsi o toccarsi; il percorso invece cammina sul bordo, e il bordo deve essere uno solo: quello fra dove si
// ricama e dove no (R5). Niente DOM.
import { pointInPolygon, type Point, type Polyline } from '@rg/core';

/** Un anello del bordo, aperto (l'ultimo punto non ripete il primo), con l'interno a sinistra. */
export interface Anello {
  punti: Polyline;
  /** Distanza lungo l'anello di ogni punto dal primo. */
  s: number[];
  lunghezza: number;
}
/** Un pezzo da riempire: `anelli[0]` è il contorno di fuori, gli altri sono i buchi. */
export interface Area { anelli: Anello[] }

const MICRON = 1000; // gli anelli stanno su una griglia di 1 µm: gli stessi punti hanno le stesse coordinate
const sulMicron = (v: number): number => Math.round(v * MICRON) / MICRON;
const chiave = (p: Point): string => `${Math.round(p.x * MICRON)},${Math.round(p.y * MICRON)}`;

export function areaConSegno(p: Polyline): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].y - p[i].x * p[j].y;
  return a / 2;
}

function anello(punti: Polyline): Anello {
  const s: number[] = [];
  let tot = 0;
  for (let i = 0; i < punti.length; i++) {
    s.push(tot);
    const q = punti[(i + 1) % punti.length];
    tot += Math.hypot(q.x - punti[i].x, q.y - punti[i].y);
  }
  return { punti, s, lunghezza: tot };
}

/** Toglie i punti ripetuti di fila (e l'ultimo se ripete il primo). */
function senzaDoppi(p: Polyline): Polyline {
  const out: Polyline = [];
  for (const q of p) {
    const r = { x: sulMicron(q.x), y: sulMicron(q.y) };
    const u = out[out.length - 1];
    if (!u || u.x !== r.x || u.y !== r.y) out.push(r);
  }
  while (out.length > 1 && out[0].x === out[out.length - 1].x && out[0].y === out[out.length - 1].y) out.pop();
  return out;
}

interface Lato { a: Point; b: Point; tagli: Array<{ t: number; p: Point }> }

/** Segna su `u` il punto `p` se ci cade sopra (non sui capi). */
function segna(u: Lato, p: Point): void {
  const dx = u.b.x - u.a.x, dy = u.b.y - u.a.y, l2 = dx * dx + dy * dy;
  const t = ((p.x - u.a.x) * dx + (p.y - u.a.y) * dy) / l2;
  if (t <= 0 || t >= 1) return;
  if (Math.hypot(u.a.x + t * dx - p.x, u.a.y + t * dy - p.y) > 1.5 / MICRON) return;
  if (chiave(p) !== chiave(u.a) && chiave(p) !== chiave(u.b)) u.tagli.push({ t, p });
}

/** Spezza i lati dove si incrociano o si toccano. */
function spezza(lati: Lato[]): void {
  const ordine = lati
    .map((l) => ({ l, x0: Math.min(l.a.x, l.b.x), x1: Math.max(l.a.x, l.b.x), y0: Math.min(l.a.y, l.b.y), y1: Math.max(l.a.y, l.b.y) }))
    .sort((p, q) => p.x0 - q.x0);
  for (let i = 0; i < ordine.length; i++) {
    const A = ordine[i], u = A.l;
    for (let j = i + 1; j < ordine.length && ordine[j].x0 <= A.x1 + 0.002; j++) {
      const B = ordine[j], v = B.l;
      if (A.y1 < B.y0 - 0.002 || B.y1 < A.y0 - 0.002) continue;
      segna(u, v.a); segna(u, v.b); segna(v, u.a); segna(v, u.b);
      const ux = u.b.x - u.a.x, uy = u.b.y - u.a.y, vx = v.b.x - v.a.x, vy = v.b.y - v.a.y, den = ux * vy - uy * vx;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((v.a.x - u.a.x) * vy - (v.a.y - u.a.y) * vx) / den, w = ((v.a.x - u.a.x) * uy - (v.a.y - u.a.y) * ux) / den;
      if (t < 0 || t > 1 || w < 0 || w > 1) continue;
      const p = { x: sulMicron(u.a.x + t * ux), y: sulMicron(u.a.y + t * uy) };
      for (const [l, k] of [[u, t], [v, w]] as Array<[Lato, number]>) if (chiave(p) !== chiave(l.a) && chiave(p) !== chiave(l.b)) l.tagli.push({ t: k, p });
    }
  }
}

/**
 * Gli anelli fra dove si ricama e dove no. Dentro = dentro un numero dispari di perimetri (un perimetro dentro un
 * altro è un buco, R12) e fuori da tutte le aree vuote (R5).
 */
export function areeDaRicamare(perimetri: Polyline[], vuoti: Polyline[]): Area[] {
  const per = perimetri.map(senzaDoppi).filter((p) => p.length >= 3), vuo = vuoti.map(senzaDoppi).filter((p) => p.length >= 3);
  const dentro = (p: Point): boolean => {
    if (vuo.some((v) => pointInPolygon(p, v))) return false;
    let n = 0;
    for (const q of per) if (pointInPolygon(p, q)) n++;
    return n % 2 === 1;
  };
  const lati: Lato[] = [];
  for (const q of [...per, ...vuo]) q.forEach((a, i) => lati.push({ a, b: q[(i + 1) % q.length], tagli: [] }));
  spezza(lati);

  // i pezzi di lato che dividono il dentro dal fuori, col dentro a sinistra
  const daPunto = new Map<string, Array<{ a: Point; b: Point; usato: boolean }>>();
  const visti = new Set<string>();
  for (const l of lati) {
    const capi = [l.a, ...l.tagli.sort((p, q) => p.t - q.t).map((x) => x.p), l.b];
    for (let i = 1; i < capi.length; i++) {
      const a = capi[i - 1], b = capi[i], ka = chiave(a), kb = chiave(b);
      if (ka === kb) continue;
      const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (visti.has(k)) continue;
      visti.add(k);
      const d = Math.hypot(b.x - a.x, b.y - a.y), nx = (-(b.y - a.y) / d) * 0.003, ny = ((b.x - a.x) / d) * 0.003;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const sin = dentro({ x: mx + nx, y: my + ny }), des = dentro({ x: mx - nx, y: my - ny });
      if (sin === des) continue;
      const [da, verso] = sin ? [a, b] : [b, a];
      const lista = daPunto.get(chiave(da)) ?? [];
      lista.push({ a: da, b: verso, usato: false });
      daPunto.set(chiave(da), lista);
    }
  }
  const anelli: Anello[] = [];
  for (const [inizio, lista0] of daPunto) for (const primo of lista0) {
    if (primo.usato) continue;
    primo.usato = true;
    const punti: Polyline = [primo.b];
    let prima = primo.a, qui = primo.b;
    for (let guardia = 0; chiave(qui) !== inizio && guardia <= visti.size; guardia++) {
      const uscite = (daPunto.get(chiave(qui)) ?? []).filter((x) => !x.usato);
      if (!uscite.length) break;
      // dove due anelli si toccano in un punto si gira il più possibile verso l'interno: restano due anelli, non uno incrociato
      const base = Math.atan2(qui.y - prima.y, qui.x - prima.x);
      const giro = (u: { b: Point }): number => {
        let g = Math.atan2(u.b.y - qui.y, u.b.x - qui.x) - base;
        while (g <= -Math.PI) g += 2 * Math.PI;
        while (g > Math.PI) g -= 2 * Math.PI;
        return g;
      };
      const scelta = uscite.reduce((m, u) => (giro(u) > giro(m) ? u : m));
      scelta.usato = true;
      prima = qui; qui = scelta.b;
      punti.push(qui);
    }
    if (punti.length >= 3 && Math.abs(areaConSegno(punti)) > 0.05) anelli.push(anello(punti));
  }
  const fuori = anelli.filter((a) => areaConSegno(a.punti) > 0).sort((a, b) => a.punti[0].y - b.punti[0].y || a.punti[0].x - b.punti[0].x);
  const aree: Area[] = fuori.map((f) => ({ anelli: [f] }));
  for (const b of anelli.filter((a) => areaConSegno(a.punti) < 0)) {
    const m = { x: (b.punti[0].x + b.punti[1].x) / 2, y: (b.punti[0].y + b.punti[1].y) / 2 };
    const casa = aree.filter((a) => pointInPolygon(m, a.anelli[0].punti))
      .sort((p, q) => areaConSegno(p.anelli[0].punti) - areaConSegno(q.anelli[0].punti))[0];
    casa?.anelli.push(b);
  }
  return aree;
}

/** Un punto del bordo: su quale anello e a che distanza lungo l'anello. */
export interface SulBordo { anello: number; s: number; p: Point }
export type Verso = 'riga' | 'colonna';

/** I tratti di una linea orizzontale (`riga`) o verticale dentro l'area, coi capi sul bordo. */
export function tagliaLinea(area: Area, verso: Verso, quota: number): Array<[SulBordo, SulBordo]> {
  const capi: SulBordo[] = [];
  area.anelli.forEach((an, ia) => {
    const P = an.punti, n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      const qa = verso === 'riga' ? a.y : a.x, qb = verso === 'riga' ? b.y : b.x;
      if ((qa > quota) === (qb > quota)) continue;
      const t = (quota - qa) / (qb - qa);
      const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (verso === 'riga') p.y = quota; else p.x = quota;
      capi.push({ anello: ia, s: an.s[i] + t * Math.hypot(b.x - a.x, b.y - a.y), p });
    }
  });
  capi.sort((u, v) => (verso === 'riga' ? u.p.x - v.p.x : u.p.y - v.p.y));
  const out: Array<[SulBordo, SulBordo]> = [];
  for (let i = 0; i + 1 < capi.length; i += 2) out.push([capi[i], capi[i + 1]]);
  return out;
}

/** Il punto dell'anello a distanza `s` dal primo. */
export function puntoSuAnello(an: Anello, s: number): Point {
  let i = 0;
  for (let lo = 0, hi = an.punti.length - 1; lo <= hi;) {
    const m = (lo + hi) >> 1;
    if (an.s[m] <= s) { i = m; lo = m + 1; } else hi = m - 1;
  }
  const a = an.punti[i], b = an.punti[(i + 1) % an.punti.length];
  const l = (i + 1 < an.punti.length ? an.s[i + 1] : an.lunghezza) - an.s[i], t = l > 0 ? (s - an.s[i]) / l : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Il pezzo di anello da `s0` a `s1` andando avanti (gira oltre l'inizio), capi compresi. */
export function pezzoDiAnello(an: Anello, s0: number, s1: number): Polyline {
  const fine = s1 < s0 ? s1 + an.lunghezza : s1;
  const out: Polyline = [puntoSuAnello(an, s0)];
  for (let giro = 0; giro < 2; giro++) an.punti.forEach((p, i) => {
    const s = an.s[i] + giro * an.lunghezza;
    if (s > s0 + 1e-6 && s < fine - 1e-6) out.push(p);
  });
  out.push(puntoSuAnello(an, fine >= an.lunghezza ? fine - an.lunghezza : fine));
  return out;
}

/** Dove l'anello passa più vicino a `p` (distanza lungo l'anello). */
export function piuVicino(an: Anello, p: Point): number {
  let best = Infinity, s = 0;
  an.punti.forEach((a, i) => {
    const b = an.punti[(i + 1) % an.punti.length], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    const d = Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
    if (d < best) { best = d; s = an.s[i] + t * Math.sqrt(l2); }
  });
  return s >= an.lunghezza ? 0 : s;
}

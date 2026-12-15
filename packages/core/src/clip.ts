// Clipping di linee/polilinee su un poligono (sagoma). Regola R5 (perimetro + void).
import type { Point, Polyline } from './types';
import { lerp, pointInPolygon, segmentPolygonIntersections } from './geometry';

/** Taglia il segmento a-b sul poligono: ritorna i tratti (coppie di punti) INTERNI. */
export function clipSegmentToPolygon(a: Point, b: Point, polygon: Polyline): [Point, Point][] {
  const hits = segmentPolygonIntersections(a, b, polygon).map((h) => h.t);
  const ts = [0, ...hits, 1].sort((x, y) => x - y);
  const runs: [Point, Point][] = [];
  for (let i = 0; i < ts.length - 1; i++) {
    if (ts[i + 1] - ts[i] < 1e-6) continue;
    const mid = lerp(a, b, (ts[i] + ts[i + 1]) / 2);
    if (pointInPolygon(mid, polygon)) {
      runs.push([lerp(a, b, ts[i]), lerp(a, b, ts[i + 1])]);
    }
  }
  return runs;
}

/** Come sopra ma sottrae anche le esclusioni (void interni): un tratto è tenuto se dentro `polygon` e fuori da ogni `exclusion`. */
export function clipSegment(
  a: Point, b: Point, polygon: Polyline, exclusions: Polyline[] = [],
): [Point, Point][] {
  let runs = clipSegmentToPolygon(a, b, polygon);
  for (const ex of exclusions) {
    const next: [Point, Point][] = [];
    for (const [ra, rb] of runs) {
      // sottrai i tratti dentro l'esclusione
      const hits = segmentPolygonIntersections(ra, rb, ex).map((h) => h.t);
      const ts = [0, ...hits, 1].sort((x, y) => x - y);
      for (let i = 0; i < ts.length - 1; i++) {
        if (ts[i + 1] - ts[i] < 1e-6) continue;
        const mid = lerp(ra, rb, (ts[i] + ts[i + 1]) / 2);
        if (!pointInPolygon(mid, ex)) next.push([lerp(ra, rb, ts[i]), lerp(ra, rb, ts[i + 1])]);
      }
    }
    runs = next;
  }
  return runs;
}

/**
 * Un poligono meno un altro: i pezzi che restano di `subject` fuori da `cut` (R5, un vuoto a cavallo del bordo).
 * Anelli semplici, aperti o chiusi; i pezzi escono aperti, col bordo del taglio compreso. Niente incroci: torna
 * `subject` intero (anche se `cut` ci sta tutto dentro: è un buco, non un taglio), o nessun pezzo se sta tutto sotto.
 */
export function polygonDifference(subject: Polyline, cut: Polyline): Polyline[] {
  const aperto = (r: Polyline): Polyline => {
    const a = r[0], z = r[r.length - 1];
    return r.length > 1 && Math.hypot(a.x - z.x, a.y - z.y) < 1e-9 ? r.slice(0, -1) : r;
  };
  const area = (r: Polyline) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p.x * q.y - q.x * p.y; }, 0);
  const S = aperto(subject), C = aperto(cut);
  if (S.length < 3 || C.length < 3) return [S];
  // i due anelli coi punti d'incrocio infilati al loro posto: `incrocio` è il numero dell'incrocio, lo stesso nei due
  type Nodo = { p: Point; incrocio: number };
  const suS: { t: number; n: Nodo }[][] = S.map(() => []), suC: { t: number; n: Nodo }[][] = C.map(() => []);
  let incroci = 0;
  S.forEach((a, i) => C.forEach((c, j) => {
    const b = S[(i + 1) % S.length], d = C[(j + 1) % C.length];
    const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return;
    const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
    if (t < 0 || t >= 1 || u < 0 || u >= 1) return;
    const n = { p: { x: a.x + rx * t, y: a.y + ry * t }, incrocio: incroci++ };
    suS[i].push({ t, n }); suC[j].push({ t: u, n });
  }));
  const infila = (r: Polyline, su: { t: number; n: Nodo }[][]): Nodo[] => r.flatMap((p, i) => [{ p, incrocio: -1 }, ...su[i].sort((m, n) => m.t - n.t).map((h) => h.n)]);
  const s = infila(S, suS), c = infila(C, suC);
  const fuori = s.map((n, i) => !pointInPolygon(lerp(n.p, s[(i + 1) % s.length].p, 0.5), C));
  if (!incroci || fuori.every(Boolean)) return fuori[0] ? [S] : [];
  // si cammina su `subject` finché sta fuori; dove entra nel taglio si segue il suo bordo fino a dove si esce. Il
  // bordo del taglio si percorre al contrario, così quello che resta sta sempre dalla stessa parte
  const passo = Math.sign(area(S)) === Math.sign(area(C)) ? -1 : 1;
  const inC = new Map(c.map((n, i) => [n.incrocio, i] as const).filter(([k]) => k >= 0));
  const inS = new Map(s.map((n, i) => [n.incrocio, i] as const).filter(([k]) => k >= 0));
  const visto = new Set<number>();
  const out: Polyline[] = [];
  for (let k = 0; k < s.length; k++) {
    if (s[k].incrocio < 0 || !fuori[k] || fuori[(k - 1 + s.length) % s.length] || visto.has(k)) continue;
    const pezzo: Polyline = [];
    let i = k;
    for (let giri = 0; giri <= incroci && !visto.has(i); giri++) {
      visto.add(i);
      do { pezzo.push(s[i].p); i = (i + 1) % s.length; } while (fuori[i]);
      pezzo.push(s[i].p);
      let j = inC.get(s[i].incrocio);
      if (j === undefined) break;
      do { j = (j + passo + c.length) % c.length; if (c[j].incrocio < 0) pezzo.push(c[j].p); } while (c[j].incrocio < 0);
      i = inS.get(c[j].incrocio)!;
    }
    if (pezzo.length >= 3) out.push(pezzo);
  }
  return out;
}

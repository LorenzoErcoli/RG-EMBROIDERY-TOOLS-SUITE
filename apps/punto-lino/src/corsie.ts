// Le corsie del bordo (Lorenzo, 2026-12-10): con tante passate il filo cammina sullo stesso pezzo di contorno molte
// volte, e dal terzo filo uno sopra l'altro non scorre più e si rompe. Qui si tiene il conto di quanti fili sono già
// passati su ogni pezzo di bordo; quando una corsia è piena il passaggio va su una corsia accanto, un po' più fuori
// dall'area (dentro il vuoto, per un'area vuota), mai oltre lo spostamento massimo. La riga che arriva si allunga fino
// alla corsia, così non nasce un punto storto. Niente DOM.
import { pointInPolygon, type Point, type Polyline } from '@rg/core';
import { piuVicino, puntoSuAnello, type Anello, type Area, type SulBordo } from './aree';
import type { Tratto } from './percorso';

/** Da una corsia alla successiva: circa un filo. */
export const CORSIA_MM = 0.4;
/** Il bordo si conta a caselle di questa lunghezza. */
const CASELLA_MM = 0.5;
/** Una riga che arriva più storta di così (coseno con la normale del bordo) non si allunga: un passo corto la porta alla corsia. */
const DRITTA = 0.7;

export interface Corsie {
  /** Le linee della griglia che corrono proprio sul contorno (la prima e l'ultima di un pannello): occupano la corsia 0
   *  prima di tutto, perché non si possono spostare. Da chiamare una volta con tutte le linee, prima di cucire. */
  riserva(linee: Array<[SulBordo, SulBordo]>): void;
  /** I tratti di un giro, coi pezzi di bordo spostati sulle corsie libere e le righe allungate fino a lì. */
  metti(tratti: Tratto[]): Tratto[];
  /** Quanti fili al più nello stesso posto del bordo, su una corsia. */
  massimo(): number;
  /** Quanti pezzi di bordo sono andati su una corsia più fuori. */
  spostati(): number;
}

/** Quante corsie oltre il contorno ci stanno nello spostamento massimo. */
export const quanteCorsie = (spostamentoMm: number): number => Math.max(0, Math.floor(spostamentoMm / CORSIA_MM + 1e-6));

/**
 * `limite` fili uno sopra l'altro al più su ogni corsia (0 = senza limite: tutto sul contorno, come prima);
 * `spostamentoMm` = quanto si può andare fuori dal contorno.
 */
export function corsieDelBordo(area: Area, limite: number, spostamentoMm: number): Corsie {
  const K = limite > 0 ? quanteCorsie(spostamentoMm) : 0;
  const passaggi = area.anelli.map((an) => Array.from({ length: K + 1 }, () => new Uint16Array(Math.max(1, Math.ceil(an.lunghezza / CASELLA_MM)))));
  const fuori = area.anelli.map((_, ia) => versoFuori(area, ia));
  const spostate = area.anelli.map(() => new Map<number, Polyline>());
  let quantiSpostati = 0;

  /** I vertici dell'anello `ia` spostati fuori di `d`, a spigolo limitato. */
  const anelloSpostato = (ia: number, k: number): Polyline => {
    const fatto = spostate[ia].get(k);
    if (fatto) return fatto;
    const P = area.anelli[ia].punti, n = P.length, d = k * CORSIA_MM;
    const out = P.map((p, i) => {
      const a = normale(P[(i - 1 + n) % n], p, fuori[ia]), b = normale(p, P[(i + 1) % n], fuori[ia]);
      let mx = a.x + b.x, my = a.y + b.y;
      const l = Math.hypot(mx, my);
      if (l < 1e-9) { mx = a.x; my = a.y; } else { mx /= l; my /= l; }
      // sulla bisettrice a distanza d: agli spigoli la corsia si stringe un po' invece di uscire oltre lo spostamento
      return { x: p.x + mx * d, y: p.y + my * d };
    });
    spostate[ia].set(k, out);
    return out;
  };
  /** Il punto a distanza `s` lungo la corsia `k`, e la normale verso fuori lì. */
  const sullaCorsia = (ia: number, k: number, s: number): { p: Point; n: Point } => {
    const an = area.anelli[ia], i = lato(an, s), j = (i + 1) % an.punti.length;
    const n = normale(an.punti[i], an.punti[j], fuori[ia]);
    if (!k) return { p: puntoSuAnello(an, s), n };
    const Q = anelloSpostato(ia, k), l = (i + 1 < an.punti.length ? an.s[i + 1] : an.lunghezza) - an.s[i], t = l > 0 ? (s - an.s[i]) / l : 0;
    return { p: { x: Q[i].x + (Q[j].x - Q[i].x) * t, y: Q[i].y + (Q[j].y - Q[i].y) * t }, n };
  };
  /** Le caselle del pezzo da `s0` a `s1` andando avanti. */
  const caselle = (ia: number, s0: number, s1: number): number[] => {
    const L = area.anelli[ia].lunghezza, nb = passaggi[ia][0].length;
    let da = s0, fine = s1 < s0 ? s1 + L : s1;
    // i capi non contano: lì il filo entra nella riga, e il pezzo prima o dopo è di un'altra riga
    if (fine - da > CASELLA_MM) { da += CASELLA_MM / 2; fine -= CASELLA_MM / 2; }
    const out: number[] = [];
    for (let b = Math.floor(da / CASELLA_MM); b * CASELLA_MM < fine - 1e-9 && out.length < nb; b++) out.push(((b % nb) + nb) % nb);
    return out;
  };
  const conta = (ia: number, k: number, cs: number[]): void => { for (const c of cs) passaggi[ia][k][c]++; };

  return {
    riserva(linee) {
      for (const [u, v] of linee) {
        if (u.anello !== v.anello) continue;
        const ia = u.anello, an = area.anelli[ia], m = { x: (u.p.x + v.p.x) / 2, y: (u.p.y + v.p.y) / 2 }, sm = piuVicino(an, m), q = puntoSuAnello(an, sm);
        if (Math.hypot(q.x - m.x, q.y - m.y) > 0.02) continue;
        const dentro = (a: number, b: number): boolean => (a <= b ? sm >= a && sm <= b : sm >= a || sm <= b);
        conta(ia, 0, dentro(u.s, v.s) ? caselle(ia, u.s, v.s) : caselle(ia, v.s, u.s));
      }
    },
    metti(tratti) {
      const out = tratti.map((t) => ({ ...t, punti: [...t.punti] }));
      out.forEach((t, it) => {
        if (t.anello === undefined || t.s0 === undefined || t.s1 === undefined) return;
        const ia = t.anello;
        if (t.tipo !== 'bordo') return;
        const cs = caselle(ia, t.s0, t.s1);
        let k = 0;
        if (K > 0) {
          const piu = (kk: number): number => cs.reduce((m, c) => Math.max(m, passaggi[ia][kk][c]), 0);
          let meglio = 0, valore = piu(0);
          for (k = 0; k <= K; k++) {
            const v = piu(k);
            if (v < limite) break;
            if (v < valore) { valore = v; meglio = k; }
          }
          if (k > K) k = meglio;
        }
        conta(ia, k, cs);
        if (!k) return;
        quantiSpostati++;
        // il pezzo sulla corsia k, nel verso in cui si cammina
        const s0 = t.s0, an = area.anelli[ia], Q = anelloSpostato(ia, k), L = an.lunghezza, fine = t.s1 < s0 ? t.s1 + L : t.s1;
        const pezzo: Polyline = [sullaCorsia(ia, k, s0).p];
        for (let giro = 0; giro < 2; giro++) an.punti.forEach((_, i) => {
          const s = an.s[i] + giro * L;
          if (s > s0 + 1e-6 && s < fine - 1e-6) pezzo.push(Q[i]);
        });
        pezzo.push(sullaCorsia(ia, k, fine >= L ? fine - L : fine).p);
        if (t.indietro) pezzo.reverse();
        // le righe prima e dopo arrivano fino alla corsia, nel loro verso se il bordo lo permette
        const attacca = (capo: Point, riga: Tratto | undefined, inFondo: boolean, s: number): Point => {
          const { p, n } = sullaCorsia(ia, k, s);
          if (!riga || riga.tipo !== 'riga') return p;
          // il verso della riga dal suo punto vicino: l'altro capo può avere già il passo corto verso un'altra corsia
          const altro = inFondo ? riga.punti[riga.punti.length - 2] : riga.punti[1];
          const dx = capo.x - altro.x, dy = capo.y - altro.y, l = Math.hypot(dx, dy);
          const c = l > 0 ? (dx * n.x + dy * n.y) / l : 0;
          // dritta: la riga si allunga nel suo verso, fino alla corsia (non oltre lo spostamento); storta: resta com'è e
          // un passo corto la porta alla corsia, così la riga non si inclina
          if (c >= DRITTA) {
            const q = { x: capo.x + (dx / l) * Math.min(spostamentoMm, (k * CORSIA_MM) / c), y: capo.y + (dy / l) * Math.min(spostamentoMm, (k * CORSIA_MM) / c) };
            if (inFondo) riga.punti[riga.punti.length - 1] = q; else riga.punti[0] = q;
            return q;
          }
          if (inFondo) riga.punti.push(p); else riga.punti.unshift(p);
          return p;
        };
        const sInizio = t.indietro ? t.s1 : t.s0, sFine = t.indietro ? t.s0 : t.s1;
        const prima = out[it - 1], dopo = out[it + 1];
        const capoPrima = t.punti[0], capoDopo = t.punti[t.punti.length - 1];
        const attaccaPrima = prima && samePoint(prima.punti[prima.punti.length - 1], capoPrima);
        const attaccaDopo = dopo && samePoint(dopo.punti[0], capoDopo);
        pezzo[0] = attacca(capoPrima, attaccaPrima ? prima : undefined, true, sInizio);
        pezzo[pezzo.length - 1] = attacca(capoDopo, attaccaDopo ? dopo : undefined, false, sFine);
        t.punti = pezzo;
      });
      return out;
    },
    massimo() {
      let m = 0;
      for (const perAnello of passaggi) for (const c of perAnello) for (const v of c) if (v > m) m = v;
      return m;
    },
    spostati: () => quantiSpostati,
  };
}

const samePoint = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

/** Il lato dell'anello dove cade `s`. */
function lato(an: Anello, s: number): number {
  let i = 0;
  for (let lo = 0, hi = an.punti.length - 1; lo <= hi;) {
    const m = (lo + hi) >> 1;
    if (an.s[m] <= s) { i = m; lo = m + 1; } else hi = m - 1;
  }
  return i;
}

/** La normale del lato da `a` a `b`, girata verso fuori dall'area (`segno` = da che parte sta il fuori). */
function normale(a: Point, b: Point, segno: number): Point {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  return { x: (segno * dy) / l, y: (-segno * dx) / l };
}

/** Da che parte del verso dell'anello sta il fuori: +1 o -1, provato sul lato più lungo. */
function versoFuori(area: Area, ia: number): number {
  const P = area.anelli[ia].punti;
  let best = 0, lung = -1;
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q.x - p.x, q.y - p.y); if (l > lung) { lung = l; best = i; } });
  const a = P[best], b = P[(best + 1) % P.length], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const n = normale(a, b, 1), eps = Math.min(0.05, lung / 4);
  return dentroArea(area, { x: m.x + n.x * eps, y: m.y + n.y * eps }) ? -1 : 1;
}

function dentroArea(area: Area, p: Point): boolean {
  if (!pointInPolygon(p, area.anelli[0].punti)) return false;
  return !area.anelli.slice(1).some((h) => pointInPolygon(p, h.punti));
}

// IL PUNTO CROCE A X VERE (Lorenzo, 2026-12-28: «qui il punto croce in realtà non lavora veramente creando delle X ma si
// muove riempiendo lo spazio in modo che alla fine sembrino delle X. Non è corretto, bisogna costruire delle X con i
// passaggi nascosti… sfruttando le mezze diagonali»). Il metodo è letto da un suo programma cucito e buono: vedi
// sapere/decisioni/punto-croce-x-vere.md.
//
// La chiave è il CENTRO della X. Le due gambe intere di una croce stanno su due reti di angoli diverse e non si toccano
// mai; ma tutte e due passano dal centro, e da lì il filo cambia gamba. Quindi si muove solo per MEZZE GAMBE, da un angolo
// al centro e dal centro a un angolo: ogni passaggio sta esattamente dove poi ci sarà una X, mai in orizzontale o in
// verticale.
//
// Una X si chiude in una volta sola: le due metà della gamba sotto, dal centro mezza gamba sopra, e poi la gamba sopra
// intera avanti e indietro. Dopo, sotto quella X non si passa più.
//
// L'ordine. Le X che si toccano sono un albero: si va avanti nascosti fino in fondo e si torna chiudendo una X alla volta,
// così davanti all'ago c'è sempre una X ancora da chiudere sotto cui passare. Riga per riga, come nel programma di
// Lorenzo: dentro la riga, poi giù. In un gruppo di X che si toccano non c'è mai un salto né un filo in vista.
//
// Nessun DOM.

import type { Cells, GridSpec, Leg, Stitch } from './model';
import { cellCentre, latticeWidth, segmentPoints, stitchLegs, vertexIndex } from './model';
import type { ColorRoute, RouteSeg, SegKind, TravelCosts } from './routing';

export interface CrociInput {
  color: number;
  /** Le celle di questo filo: tutte croci. */
  cells: number[];
  topLeg: Leg;
  /** Le passate chieste per il filo. */
  passes: number;
  /** I punti che si cuciono dopo (altri fili): sotto ci si passa nascosti. */
  later: Cells[];
  /** Punti di questo filo già cuciti prima: ci si ripassa. */
  sewn?: Cells;
  /** Per cella: l'ordine del suo pezzo o gruppo; più basso prima. */
  rank?: (cell: number) => number;
  mask?: Uint8Array | null;
  relief?: Uint8Array | null;
  noVisible: boolean;
  jumpMm: number;
  costs: TravelCosts;
  startAt?: number;
  endAt?: number;
  cuts?: Array<[number, number]>;
}

/**
 * Le passate INTERE della gamba sopra. Devono essere dispari: si parte da un angolo e si finisce in quello opposto, dove
 * comincia la X dopo. Con le mezze gambe dei passaggi, che ci finiscono sotto, 5 passate intere diventano 6 ovunque.
 */
export const fullPasses = (passes: number): number => Math.max(1, passes % 2 ? passes : passes - 1);

/** Tutte le celle sono croci? Solo allora il filo si cuce a X vere. */
export const allCrosses = (marks: Iterable<{ stitch: Stitch }>): boolean => { let n = 0; for (const m of marks) { if (m.stitch !== 'cross') return false; n++; } return n > 0; };

interface Run { r: number; c0: number; c1: number; }

export function routeCroci(g: GridSpec, inp: CrociInput): ColorRoute {
  const C = g.cols, W = latticeWidth(g);
  const segs: RouteSeg[] = [];
  const mine = new Uint8Array(g.rows * C); // 0 = non mia, 1 = da cucire, 2 = cucita
  for (const k of inp.cells) mine[k] = 1;
  const corner = (k: number, n: number): number => { const r = Math.floor(k / C), c = k % C; return vertexIndex(g, r + (n >> 1), 2 * (c + (n & 1))); }; // 0 TL, 1 TR, 2 BL, 3 BR
  const centre = (k: number): number => cellCentre(g, Math.floor(k / C), k % C);
  const topOf = (k: number): [number, number] => (inp.topLeg === 'down' ? [corner(k, 0), corner(k, 3)] : [corner(k, 1), corner(k, 2)]);
  const underOf = (k: number): [number, number] => (inp.topLeg === 'down' ? [corner(k, 1), corner(k, 2)] : [corner(k, 0), corner(k, 3)]);
  const has = (q: [number, number], v: number): boolean => q[0] === v || q[1] === v;
  const shared = (a: number, b: number): number[] => { const q = [0, 1, 2, 3].map((n) => corner(b, n)); return [0, 1, 2, 3].map((n) => corner(a, n)).filter((v) => q.includes(v)); };
  /** Da `a`, appena chiusa, a `b`: l'angolo in comune che sta in cima alla gamba sopra di `a`; se non c'è, un altro. */
  const exitTo = (a: number, b: number): number => { const s = shared(a, b), t = topOf(a); return s.find((v) => has(t, v)) ?? s[0]; };
  /** Si va da `a` a `b` senza ripassare sulla X chiusa? No solo per due X in fila lungo la gamba sotto. */
  const clean = (a: number, b: number): boolean => has(topOf(a), exitTo(a, b));

  let pos = -1;
  const go = (v: number, kind: SegKind): void => { if (pos >= 0 && pos !== v) segs.push({ kind, from: pos, to: v }); pos = v; };
  /** Le metà della gamba sotto già passate: bit 0 e bit 1, nell'ordine di underOf. */
  const under = new Uint8Array(g.rows * C);
  /**
   * Mezza gamba di `k`, fra il suo centro e l'angolo `at`. Sulla gamba sotto è un PUNTO della X, anche se il filo sta solo
   * andando avanti: come «passaggio» un salto a mano o un ridisegno la toglierebbe, e la X resterebbe monca.
   */
  const halfLeg = (k: number, to: number, at: number): void => {
    const u = underOf(k), n = u[0] === at ? 1 : u[1] === at ? 2 : 0;
    under[k] |= n;
    go(to, n ? 'stitch' : 'hidden');
  };

  const sewCell = (k: number, exit: number | null): void => {
    const m = centre(k), u = underOf(k), t = topOf(k);
    for (const n of [0, 1]) if (!(under[k] & (n + 1))) { go(u[n], 'stitch'); go(m, 'stitch'); under[k] |= n + 1; }
    const b = exit !== null && has(t, exit) ? exit : t[1], a = b === t[0] ? t[1] : t[0];
    go(a, 'hidden');
    const full = inp.relief?.[k] === 1 ? 1 : fullPasses(inp.passes);
    for (let q = 0; q < full; q++) go(pos === a ? b : a, 'stitch');
    mine[k] = 2;
    if (exit !== null && exit !== b) { go(m, 'retrace'); go(exit, 'retrace'); }
  };

  // ---- i gruppi di X che si toccano, anche di spigolo, dentro lo stesso pezzo
  const rank = inp.rank ?? (() => 0);
  const compOf = new Int32Array(g.rows * C).fill(-1), comps: Array<{ cells: number[]; rank: number; done: boolean }> = [];
  for (const k0 of [...inp.cells].sort((a, b) => a - b)) {
    if (compOf[k0] >= 0) continue;
    const q = [k0], rk = rank(k0); compOf[k0] = comps.length;
    for (let i = 0; i < q.length; i++) {
      const r = Math.floor(q[i] / C), c = q[i] % C;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r2 = r + dr, c2 = c + dc, k = r2 * C + c2;
        if (r2 >= 0 && c2 >= 0 && r2 < g.rows && c2 < C && mine[k] === 1 && compOf[k] < 0 && rank(k) === rk) { compOf[k] = comps.length; q.push(k); }
      }
    }
    comps.push({ cells: q, rank: rk, done: false });
  }

  /** Cuce un gruppo: l'ago è al centro di `start`; torna quando ha chiuso l'ultima X (quella che tocca `endAt`, se c'è). */
  const sewComp = (cells: number[], start: number, endAt: number | undefined): void => {
    // i tratti di riga
    const runs: Run[] = [], runOf = new Map<number, number>();
    for (const k of [...cells].sort((a, b) => a - b)) {
      const r = Math.floor(k / C), c = k % C, l = runs[runs.length - 1];
      if (l && l.r === r && l.c1 === c - 1) l.c1 = c; else runs.push({ r, c0: c, c1: c });
      runOf.set(k, runs.length - 1);
    }
    const near = runs.map((a) => { const s = new Set<number>(); for (const r of [a.r + 1, a.r - 1]) for (let c = a.c0 - 1; c <= a.c1 + 1; c++) { const n = c >= 0 && c < C ? runOf.get(r * C + c) : undefined; if (n !== undefined) s.add(n); } return [...s]; });
    /** Dove si passa da un tratto all'altro: vicino all'estremità da cui si è entrati, così la riga si fa andata e ritorno. */
    const link = (ai: number, bi: number, entry: number): [number, number, boolean] => {
      const a = runs[ai], b = runs[bi], end = entry - a.c0 <= a.c1 - entry ? a.c0 : a.c1;
      let best: [number, number, boolean] = [-1, -1, false], bc = Infinity;
      for (let c = Math.max(a.c0, b.c0 - 1); c <= Math.min(a.c1, b.c1 + 1); c++) for (let d = Math.max(b.c0, c - 1); d <= Math.min(b.c1, c + 1); d++) {
        const x = a.r * C + c, y = b.r * C + d, ok = clean(x, y) && clean(y, x);
        const cost = Math.abs(c - end) + 0.1 * Math.min(d - b.c0, b.c1 - d) + (ok ? 0 : 1000);
        if (cost < bc) { bc = cost; best = [x, y, ok]; }
      }
      return best;
    };
    // l'albero dei tratti, in profondità: lunghe catene di righe, una dopo l'altra. Prima i passaggi puliti.
    const parent = new Int32Array(runs.length).fill(-2), depth = new Int32Array(runs.length), links: Array<[number, number]> = [];
    const grow = (from: number): void => {
      const stack = [{ i: from, n: 0 }];
      const entry = new Map<number, number>([[from, entryOf.get(from) ?? runs[from].c0]]);
      while (stack.length) {
        const f = stack[stack.length - 1], nb = near[f.i];
        if (f.n >= nb.length) { stack.pop(); continue; }
        const j = nb[f.n++];
        if (parent[j] !== -2) continue;
        const l = link(f.i, j, entry.get(f.i)!);
        if (!l[2]) continue;
        parent[j] = f.i; depth[j] = depth[f.i] + 1; links.push([l[0], l[1]]);
        entry.set(j, l[1] % C); entryOf.set(j, l[1] % C); stack.push({ i: j, n: 0 });
      }
    };
    const entryOf = new Map<number, number>([[runOf.get(start)!, start % C]]);
    parent[runOf.get(start)!] = -1;
    grow(runOf.get(start)!);
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < runs.length && !again; i++) if (parent[i] !== -2) for (const j of near[i]) if (parent[j] === -2) {
        const l = link(i, j, entryOf.get(i)!);
        parent[j] = i; depth[j] = depth[i] + 1; links.push([l[0], l[1]]); entryOf.set(j, l[1] % C); grow(j); again = true; break;
      }
    }
    const adj = new Map<number, number[]>(); for (const k of cells) adj.set(k, []);
    for (const a of runs) for (let c = a.c0; c < a.c1; c++) { const k = a.r * C + c; adj.get(k)!.push(k + 1); adj.get(k + 1)!.push(k); }
    for (const [x, y] of links) { adj.get(x)!.push(y); adj.get(y)!.push(x); }
    // l'ultima X: quella che tocca l'uscita chiesta, altrimenti in fondo alla catena più lunga
    let last = -1;
    if (endAt !== undefined) last = cells.find((k) => has(topOf(k), endAt)) ?? cells.find((k) => has(underOf(k), endAt)) ?? -1;
    if (last < 0) {
      let far = runOf.get(start)!;
      for (let i = 0; i < runs.length; i++) if (depth[i] > depth[far]) far = i;
      const a = runs[far], e = entryOf.get(far)!;
      last = a.r * C + (e - a.c0 <= a.c1 - e ? a.c0 : a.c1);
    }
    // la strada maestra da `start` a `last`: le sue X si chiudono andando avanti, tutti i rami prima
    const from = new Map<number, number>([[start, -1]]), q = [start];
    for (let i = 0; i < q.length; i++) for (const n of adj.get(q[i])!) if (!from.has(n)) { from.set(n, q[i]); q.push(n); }
    const trunk: number[] = []; for (let k = last; k >= 0; k = from.get(k)!) trunk.push(k); trunk.reverse();
    const main = new Set(trunk);
    trunk.forEach((p, i) => {
      const exit = i + 1 < trunk.length ? exitTo(p, trunk[i + 1]) : endAt !== undefined && (has(topOf(p), endAt) || has(underOf(p), endAt)) ? endAt : null;
      // i rami: avanti nascosti sotto le X da chiudere, indietro chiudendole
      const stack = [{ k: p, up: -1, kids: adj.get(p)!.filter((n) => !main.has(n)), n: 0 }];
      while (stack.length) {
        const f = stack[stack.length - 1];
        if (f.n < f.kids.length) {
          const kid = f.kids[f.n++], v = exitTo(kid, f.k);
          halfLeg(f.k, v, v); halfLeg(kid, centre(kid), v);
          stack.push({ k: kid, up: f.k, kids: adj.get(kid)!.filter((n) => n !== f.k && !main.has(n)), n: 0 });
          continue;
        }
        stack.pop();
        if (f.up < 0) { sewCell(f.k, exit); break; }
        const v = exitTo(f.k, f.up);
        sewCell(f.k, v); halfLeg(f.up, centre(f.up), v);
      }
      if (i + 1 < trunk.length) halfLeg(trunk[i + 1], centre(trunk[i + 1]), exit!);
    });
  };

  // ---- fra un gruppo e l'altro: la strada più economica, sempre sulle stanghette
  const mmOf = (a: number, b: number): number => { const [p, q] = segmentPoints(g, a, b); return Math.hypot(p.x - q.x, p.y - q.y); };
  type Via = { to: number; cost: number; kind: SegKind };
  /** Cosa verrà cucito dopo su una cella: la prima che la copre bene. */
  const laterAt = (k: number): Stitch[] => { const o: Stitch[] = []; for (const l of inp.later) { const m = l.get(k); if (m) o.push(m.stitch); } return o; };
  const waysOf = (v: number): Via[] => {
    const out = new Map<number, Via>();
    const add = (to: number, rate: number, kind: SegKind): void => { const cost = rate * mmOf(v, to), o = out.get(to); if (!o || cost < o.cost) out.set(to, { to, cost, kind }); };
    const inCell = (r: number, c: number): void => {
      if (r < 0 || c < 0 || r >= g.rows || c >= C) return;
      const k = r * C + c, m = centre(k), four = [0, 1, 2, 3].map((n) => corner(k, n));
      const cv = laterAt(k), old = inp.sewn?.get(k)?.stitch === 'cross';
      const rateOf = (at: number): [number, SegKind] | null => {
        if (mine[k] === 1 || cv.includes('cross')) return [inp.costs.hidden, 'hidden'];
        const down = at === four[0] || at === four[3];
        if (cv.includes(down ? 'down' : 'up')) return [inp.costs.hidden, 'hidden'];
        // su una X già chiusa: sulla gamba sopra è una passata in più, su quella sotto il filo resta sopra
        if (mine[k] === 2 || old) return [has(topOf(k), at) ? inp.costs.retrace : 5 * inp.costs.retrace, 'retrace'];
        if (inp.noVisible || (inp.mask && !inp.mask[k])) return null;
        return [inp.costs.open, 'visible'];
      };
      if (v === m) for (const at of four) { const q = rateOf(at); if (q) add(at, ...q); }
      if (four.includes(v)) { const q = rateOf(v); if (q) add(m, ...q); }
      // le gambe delle V che verranno, e la verticale al centro delle V
      for (const s of cv) if (s === 'v' || s === 'lambda') {
        for (const l of stitchLegs(g, r, c, s, inp.topLeg)) { if (l.a === v) add(l.b, inp.costs.hidden, 'hidden'); if (l.b === v) add(l.a, inp.costs.hidden, 'hidden'); }
        const hi = vertexIndex(g, r, 2 * c + 1), lo = vertexIndex(g, r + 1, 2 * c + 1);
        if (v === hi) add(lo, inp.costs.vertical, 'vertical'); if (v === lo) add(hi, inp.costs.vertical, 'vertical');
      }
    };
    const whole = Number.isInteger(v), i = Math.floor(v / W), j = Math.floor(v - i * W);
    if (!whole) inCell(i - 1, (j - 1) / 2); // un centro: sta nella cella sopra la sua riga del reticolo
    else for (const r of [i - 1, i]) if (j % 2) inCell(r, (j - 1) / 2); else { inCell(r, j / 2 - 1); inCell(r, j / 2); }
    return [...out.values()];
  };
  /** La strada più economica fino a un punto dove `arrived`; null se costa più di un salto o non c'è. */
  const travel = (arrived: (v: number) => boolean): RouteSeg[] | null => {
    const dist = new Map<number, number>([[pos, 0]]), back = new Map<number, RouteSeg>(), done = new Set<number>();
    const heap: Array<[number, number]> = [[0, pos]];
    const up = (i: number): void => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) return; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = (): [number, number] => {
      const t = heap[0], l = heap.pop()!;
      if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i; for (const s of [2 * i + 1, 2 * i + 2]) if (s < heap.length && heap[s][0] < heap[m][0]) m = s; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return t;
    };
    while (heap.length) {
      const [d, v] = pop();
      if (done.has(v)) continue;
      done.add(v);
      if (d > inp.jumpMm) return null;
      if (arrived(v)) { const out: RouteSeg[] = []; for (let x = v; x !== pos;) { const s = back.get(x)!; out.push(s); x = s.from; } return out.reverse(); }
      for (const w of waysOf(v)) { const nd = d + w.cost; if (nd < (dist.get(w.to) ?? Infinity) - 1e-9) { dist.set(w.to, nd); back.set(w.to, { kind: w.kind, from: v, to: w.to }); heap.push([nd, w.to]); up(heap.length - 1); } }
    }
    return null;
  };
  const jump = (v: number): void => { if (pos >= 0 && pos !== v) segs.push({ kind: 'jump', from: pos, to: v }); pos = v; };

  if (inp.startAt !== undefined) pos = inp.startAt;
  const byCorner = new Map<number, number[]>();
  for (const k of inp.cells) for (const n of [0, 1, 2, 3]) { const v = corner(k, n), l = byCorner.get(v); if (l) l.push(k); else byCorner.set(v, [k]); }
  const touches = (q: number[], v: number): boolean => q.some((k) => [0, 1, 2, 3].some((n) => corner(k, n) === v));
  let left = comps.length;
  for (const lv of [...new Set(comps.map((c) => c.rank))].sort((x, y) => x - y)) {
    const todo = comps.filter((c) => c.rank === lv);
    // l'uscita chiesta: il gruppo che la tocca si tiene per ultimo
    const keep = inp.endAt !== undefined ? todo.find((q) => touches(q.cells, inp.endAt!)) : undefined;
    for (let n = todo.length; n > 0; n--) {
      /** La X da cui si comincia arrivando all'angolo `v`, o -1. */
      const at = (v: number): number => byCorner.get(v)?.find((k) => { const q = comps[compOf[k]]; return !q.done && q.rank === lv && (n === 1 || q !== keep); }) ?? -1;
      if (pos < 0) { const k = Math.min(...todo.filter((q) => n === 1 || q !== keep)[0].cells); pos = underOf(k)[inp.topLeg === 'down' ? 1 : 0]; }
      else if (at(pos) < 0) {
        const way = travel((v) => at(v) >= 0);
        if (way) { segs.push(...way); pos = way[way.length - 1].to; }
        else {
          const [p] = segmentPoints(g, pos, pos); let best = Infinity, to = -1;
          for (const q of todo) if (!q.done && (n === 1 || q !== keep)) for (const k of q.cells) for (const m of [0, 1, 2, 3]) { const v = corner(k, m), [z] = segmentPoints(g, v, v), d = Math.hypot(p.x - z.x, p.y - z.y); if (d < best - 1e-9) { best = d; to = v; } }
          jump(to);
        }
      }
      const cell = at(pos), q = comps[compOf[cell]];
      halfLeg(cell, centre(cell), pos);
      left--;
      sewComp(q.cells, cell, left === 0 ? inp.endAt : undefined);
      q.done = true;
    }
  }
  if (inp.endAt !== undefined && pos >= 0 && pos !== inp.endAt) { const way = travel((v) => v === inp.endAt); if (way) { segs.push(...way); pos = inp.endAt; } else jump(inp.endAt); }

  // i salti a mano: un passaggio fra due punti, riconosciuto dai suoi due capi, diventa un salto col taglio
  if (!inp.cuts?.length) return { color: inp.color, segs };
  const out: RouteSeg[] = [];
  for (let i = 0; i < segs.length;) {
    if (segs[i].kind === 'stitch') { out.push(segs[i++]); continue; }
    let j = i + 1; if (segs[i].kind !== 'jump') while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
    const a = segs[i].from, b = segs[j - 1].to;
    if (inp.cuts.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) out.push({ kind: 'jump', from: a, to: b, trim: true }); else out.push(...segs.slice(i, j));
    i = j;
  }
  return { color: inp.color, segs: out };
}

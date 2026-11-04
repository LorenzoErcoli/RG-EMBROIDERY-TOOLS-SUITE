// Le prove con Lorenzo. Lui: «Tu suggerisci come sposteresti o aggiusteresti per evitare il doppio passaggio, io convalido o faccio a
// mano delle correzioni e tu valuti le correzioni». Qui c'è il suggerimento (`proponi`) e la valutazione (`valuta`), senza DOM e senza
// Stilista: niente di quello che esce da qui va nel documento. Le correzioni le fa Lorenzo, e poi si rileggono.
//
// La regola viene dalle sue decisioni (sapere/tool/assistenti-stilista.md): il doppio non si accetta; «c'è da capire se il filo dopo poi
// riesce ad essere coperto da qualcosa. se non si può allora si sposta il primo»; lo zig zag sta sotto il filo che passa dopo e deve essere
// coperto interamente; quando non si riesce, va cambiata la strada, e quello lo decide lui. La forma dello zig zag viene dalle strade di
// produzione. Il «verso complessivo» del ricamo (decisione 2) qui non si guarda ancora.
import { diagnosi, griglia, vicini, distanzaFilo, coppieDoppie, type Diagnosi, type Doppio, type OggettoCucito, type Passaggio, type Riepilogo, type Sequenza, type Soglie } from './doppi';

const UM = 1000;

/** Le oscillazioni da provare oltre a quella delle soglie: il primo e il terzo quarto delle strade di produzione. */
const BANDE_ALTRE = [{ da: 0.7, a: 3.6 }, { da: 3.2, a: 6.9 }];
/** Vicino agli estremi lo zig zag si riattacca alla linea: lì non si guarda se è coperto. */
const ATTACCO_UM = 1000;

export interface Spostamento {
  /** Il punto nella sequenza letta. */
  indice: number;
  /** Lo stesso punto contato dentro il suo oggetto, come in Stilista. */
  oggetto: number;
  puntoOggetto: number;
  da: [number, number];
  a: [number, number];
  scostoMm: number;
}

export interface Proposta {
  doppio: number;
  esito: 'coperto' | 'non coperto' | 'un punto';
  /** Il perché, a parole. */
  perche: string;
  quale: 'primo' | 'secondo' | null;
  /** Dove va lo zig zag, sulla mappa. */
  lato: string;
  banda: { da: number; a: number };
  gambaMm: number;
  /** Quanto dello zig zag ha sopra un filo cucito dopo (0-1). */
  copertura: number;
  /** Il meglio trovato per ognuno dei due passaggi. */
  coperture: { primo: number; secondo: number };
  punti: Spostamento[];
  puntoMinMm: number;
  puntoMaxMm: number;
  fuoriLimite: number;
}

const griglie = new WeakMap<Sequenza, Map<number, number[]>>();
/** La griglia di tutto il filo vero: la proposta si prova a ogni clic, e il ricamo non cambia. */
function grigliaDi(s: Sequenza, so: Soglie): Map<number, number[]> {
  let g = griglie.get(s);
  if (!g) {
    const salto = so.saltoMm * UM;
    g = griglia(s, (i) => Math.hypot(s.x[i + 1] - s.x[i], s.y[i + 1] - s.y[i]) < salto);
    griglie.set(s, g);
  }
  return g;
}

/** La normale al filo nel punto i (la media dei due fili che ci arrivano). */
function normale(s: Sequenza, i: number): [number, number] {
  const ax = s.x[i] - s.x[i - 1], ay = s.y[i] - s.y[i - 1], bx = s.x[i + 1] - s.x[i], by = s.y[i + 1] - s.y[i];
  const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
  const ux = ax / la + bx / lb, uy = ay / la + by / lb, l = Math.hypot(ux, uy) || 1;
  return [-uy / l, ux / l];
}

interface Prova { copertura: number; fuori: number; min: number; max: number; nuovi: Array<[number, number, number]>; segno: number; banda: { da: number; a: number } }

/** Un tratto spostato: gli estremi restano dove sono (lì il filo si riattacca), i punti in mezzo vanno sullo zig zag. */
function provaZigzag(s: Sequenza, g: Map<number, number[]>, p: Passaggio, banda: { da: number; a: number }, segno: number, fase: number, so: Soglie): Prova {
  const { x, y } = s;
  const gamba = Math.max(1, so.zigzagGambaMm * UM);
  const nuovi: Array<[number, number, number]> = [];
  let lungo = 0;
  for (let i = p.da + 1; i <= p.a; i++) {
    lungo += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    const q = (lungo / gamba + fase) % 2;
    const d = (banda.da + (banda.a - banda.da) * (q <= 1 ? q : 2 - q)) * UM * segno;
    const [nx, ny] = normale(s, i);
    nuovi.push([i, x[i] + nx * d, y[i] + ny * d]);
  }
  const linea: Array<[number, number]> = [[x[p.da], y[p.da]], ...nuovi.map((n): [number, number] => [n[1], n[2]]), [x[p.a + 1], y[p.a + 1]]];
  const entro = so.coperturaEntroMm * UM;
  let tot = 0, ok = 0, fuori = 0, min = Infinity, max = 0;
  const inizio = linea[0], fine = linea[linea.length - 1];
  for (let k = 0; k + 1 < linea.length; k++) {
    const dx = linea[k + 1][0] - linea[k][0], dy = linea[k + 1][1] - linea[k][1], l = Math.hypot(dx, dy);
    min = Math.min(min, l); max = Math.max(max, l);
    if (l < so.limiteMinMm * UM || l > so.limiteMaxMm * UM) fuori++;
    const c = Math.max(1, Math.round(l / 500));
    for (let t = 0; t < c; t++) {
      const qx = linea[k][0] + dx * (t + 0.5) / c, qy = linea[k][1] + dy * (t + 0.5) / c;
      if (Math.hypot(qx - inizio[0], qy - inizio[1]) < ATTACCO_UM || Math.hypot(qx - fine[0], qy - fine[1]) < ATTACCO_UM) continue;
      tot++;
      let si = false;
      vicini(g, qx, qy, (j) => { if (!si && j > p.a && distanzaFilo(s, j, qx, qy) <= entro) si = true; });
      if (si) ok++;
    }
  }
  return { copertura: tot ? ok / tot : 0, fuori, min, max, nuovi, segno, banda };
}

/** La prova migliore per un passaggio. Meglio senza punti fuori limite, poi più coperta; a parità, la prima banda provata. */
function migliore(s: Sequenza, g: Map<number, number[]>, p: Passaggio, so: Soglie): Prova | null {
  if (p.a <= p.da) return null;
  let top: Prova | null = null;
  for (const banda of [{ da: so.zigzagDaMm, a: so.zigzagAMm }, ...BANDE_ALTRE]) {
    for (const segno of [1, -1]) {
      for (const fase of [0, 1]) {
        const v = provaZigzag(s, g, p, banda, segno, fase, so);
        const meglio = !top || (v.fuori === 0 && top.fuori > 0) || (Boolean(v.fuori) === Boolean(top.fuori) && v.copertura > top.copertura);
        if (meglio) top = v;
        if (top && top.copertura >= 1 && top.fuori === 0) return top;
      }
    }
  }
  return top;
}

/** Il punto dentro il suo oggetto: Stilista li conta così. */
function dentroOggetto(s: Sequenza, i: number): { oggetto: number; punto: number } {
  const oggetto = s.oggetto[i];
  let primo = i;
  while (primo > 0 && s.oggetto[primo - 1] === oggetto) primo--;
  return { oggetto, punto: i - primo };
}

/** Dove va lo zig zag rispetto alla mappa. */
function latoSullaMappa(s: Sequenza, p: Passaggio, segno: number): string {
  const nx = -(s.y[p.a + 1] - s.y[p.da]) * segno, ny = (s.x[p.a + 1] - s.x[p.da]) * segno;
  return Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'a destra' : 'a sinistra') : (ny > 0 ? 'in basso' : 'in alto');
}

/** Come sposterei io questo doppio. Si sposta un passaggio solo: gli altri, se la linea ne ha di più, restano da rivedere dopo. */
export function proponi(d: Diagnosi, doppio: Doppio): Proposta {
  const s = d.sequenza, so = d.soglie;
  const g = grigliaDi(s, so);
  const p1 = migliore(s, g, doppio.primo, so), p2 = migliore(s, g, doppio.secondo, so);
  const c1 = p1?.copertura ?? 0, c2 = p2?.copertura ?? 0;
  const vuota = { doppio: doppio.id, lato: '', banda: { da: so.zigzagDaMm, a: so.zigzagAMm }, gambaMm: so.zigzagGambaMm, copertura: 0, coperture: { primo: c1, secondo: c2 }, punti: [] as Spostamento[], puntoMinMm: 0, puntoMaxMm: 0, fuoriLimite: 0 };
  if (!p1 && !p2) {
    return { ...vuota, esito: 'un punto', quale: null, perche: 'Tutti e due i passaggi sono un punto solo: senza aggiungere un punto non si possono portare a zig zag.' };
  }
  const pieno1 = c1 >= 1 && p1 !== null, pieno2 = c2 >= 1 && p2 !== null;
  let quale: 'primo' | 'secondo';
  let perche: string;
  // «c'è da capire se il filo dopo poi riesce ad essere coperto da qualcosa. se non si può allora si sposta il primo»
  if (pieno2) {
    quale = 'secondo';
    perche = 'Il secondo riesce a essere coperto: si sposta lui e il primo resta dov’è.';
  } else if (pieno1) {
    quale = 'primo';
    perche = 'Il secondo non riesce a essere coperto del tutto: si sposta il primo.';
  } else if (!p1 || (p2 && c2 > c1)) {
    quale = 'secondo';
    perche = 'Nessuno dei due si copre del tutto: questa è la prova migliore, ma va vista una strada diversa.';
  } else {
    quale = 'primo';
    perche = 'Nessuno dei due si copre del tutto: questa è la prova migliore, ma va vista una strada diversa.';
  }
  const p = quale === 'primo' ? doppio.primo : doppio.secondo;
  const prova = (quale === 'primo' ? p1 : p2)!;
  if (doppio.passaggiLinea > 2) perche += ` La linea ha ${doppio.passaggiLinea} passaggi: dopo questo restano da rivedere gli altri.`;
  const punti = prova.nuovi.map(([i, nx, ny]): Spostamento => {
    const dov = dentroOggetto(s, i);
    return { indice: i, oggetto: dov.oggetto, puntoOggetto: dov.punto, da: [s.x[i] / UM, s.y[i] / UM], a: [nx / UM, ny / UM], scostoMm: Math.hypot(nx - s.x[i], ny - s.y[i]) / UM };
  });
  return {
    ...vuota,
    esito: prova.copertura >= 1 && prova.fuori === 0 ? 'coperto' : 'non coperto',
    perche,
    quale,
    lato: latoSullaMappa(s, p, prova.segno),
    banda: prova.banda,
    copertura: prova.copertura,
    punti,
    puntoMinMm: prova.min / UM,
    puntoMaxMm: prova.max / UM,
    fuoriLimite: prova.fuori,
  };
}

/** Gli oggetti con la proposta applicata: serve solo per valutarla, non va in Stilista. */
export function applica(oggetti: OggettoCucito[], p: Proposta): OggettoCucito[] {
  const nuovi = new Map(p.punti.map((q) => [q.indice, q.a]));
  let k = 0;
  return oggetti.map((o) => ({
    ...o,
    punti: o.punti.map((q) => {
      const a = nuovi.get(k++);
      return a ? [Math.round(a[0] * UM), Math.round(a[1] * UM), q[2]] as const : q;
    }),
  }));
}

// ---- la valutazione: cos'è cambiato fra due letture, e cosa ne viene --------------------------------------------------------

export interface GruppoCambiato {
  /** I punti cambiati nella lettura «dopo» (compresi). */
  da: number;
  a: number;
  spostati: number;
  aggiunti: number;
  tolti: number;
  /** Quanto si è mosso al massimo un punto, in mm. */
  maxMm: number;
  /** Quanto del tratto cambiato ha sopra un filo cucito dopo (0-1). */
  copertura: number;
}

export interface Valutazione {
  /** Il ricamo è stato riordinato: la maggior parte dei punti non corrisponde più. Valgono i totali, non il confronto punto per punto. */
  riordinato: boolean;
  /** Lo spostamento fra le due letture, se la correzione è stata fatta su una copia a fianco, in mm. */
  traslazione: [number, number];
  spostati: number;
  aggiunti: number;
  tolti: number;
  gruppi: GruppoCambiato[];
  prima: Riepilogo;
  dopo: Riepilogo;
  /** I doppi che prima non c'erano: quelli di un filo cambiato. */
  nuoviMm: number;
  nuovi: number;
  /** La copertura di tutti i tratti cambiati, pesata sui mm. */
  copertura: number;
  puntiCorti: [number, number];
  puntiLunghi: [number, number];
}

/** Lo spostamento più frequente fra i punti di pari posizione: una copia a fianco ce l'ha uguale su quasi tutti. */
function traslazioneDi(a: Sequenza, b: Sequenza): [number, number] {
  const n = Math.min(a.x.length, b.x.length);
  const conta = new Map<string, number>();
  const passo = Math.max(1, Math.floor(n / 2000));
  for (let i = 0; i < n; i += passo) {
    const c = `${b.x[i] - a.x[i]},${b.y[i] - a.y[i]}`;
    conta.set(c, (conta.get(c) ?? 0) + 1);
  }
  let top = '0,0', max = 0;
  for (const [c, v] of conta) if (v > max) { max = v; top = c; }
  // una copia ha lo stesso spostamento su quasi tutti i punti: se non è così, non è una copia
  if (max * 2 < Math.ceil(n / passo)) return [0, 0];
  const [dx, dy] = top.split(',').map(Number);
  return [dx, dy];
}

const FINESTRA_ALLINEA = 4000;
const PARI = 3;
const POCHI = 8;

/** I tratti diversi fra due letture. Si riallinea su tre punti uguali di fila: così si riconoscono anche i punti aggiunti o tolti. */
function tratti(a: Sequenza, b: Sequenza, tx: number, ty: number): Array<{ i0: number; i1: number; j0: number; j1: number }> {
  const out: Array<{ i0: number; i1: number; j0: number; j1: number }> = [];
  const uguale = (i: number, j: number): boolean => a.x[i] + tx === b.x[j] && a.y[i] + ty === b.y[j];
  const na = a.x.length, nb = b.x.length;
  let i = 0, j = 0;
  while (i < na && j < nb) {
    if (uguale(i, j)) { i++; j++; continue; }
    // dove si ritrovano: tre punti di fila uguali, col passo più corto. Si guarda per primo lo stesso numero di punti (punti spostati):
    // un passaggio dopo può cadere sugli stessi fori, e il primo riscontro lontano sarebbe sbagliato.
    const pari = (u: number, v: number): boolean => uguale(u, v) && uguale(u + 1, v + 1) && uguale(u + 2, v + 2);
    let ri = -1, rj = -1, costo = Infinity;
    for (let t = 1; t < FINESTRA_ALLINEA && i + t + PARI <= na && j + t + PARI <= nb; t++) {
      if (pari(i + t, j + t)) { ri = i + t; rj = j + t; costo = 2 * t; break; }
    }
    const dove = new Map<string, number>();
    for (let v = j; v < Math.min(nb - PARI + 1, j + FINESTRA_ALLINEA); v++) {
      const c = `${b.x[v]},${b.y[v]},${b.x[v + 1]},${b.y[v + 1]},${b.x[v + 2]},${b.y[v + 2]}`;
      if (!dove.has(c)) dove.set(c, v);
    }
    for (let u = i; u < Math.min(na - PARI + 1, i + FINESTRA_ALLINEA) && u - i < costo; u++) {
      const c = `${a.x[u] + tx},${a.y[u] + ty},${a.x[u + 1] + tx},${a.y[u + 1] + ty},${a.x[u + 2] + tx},${a.y[u + 2] + ty}`;
      const v = dove.get(c);
      // pochi punti aggiunti o tolti battono i punti spostati; molti no: sarebbe un passaggio dopo sugli stessi fori
      const passo = v === undefined ? Infinity : (u - i) + (v - j);
      if (passo < costo && (ri < 0 || passo <= POCHI)) { ri = u; rj = v!; costo = passo; }
    }
    if (ri < 0) { out.push({ i0: i, i1: na - 1, j0: j, j1: nb - 1 }); return out; }
    out.push({ i0: i, i1: ri - 1, j0: j, j1: rj - 1 });
    i = ri; j = rj;
  }
  if (i < na || j < nb) out.push({ i0: i, i1: na - 1, j0: j, j1: nb - 1 });
  return out;
}

/** Cos'è cambiato fra `prima` e `dopo`, e se è andata bene: doppi tolti e nuovi, copertura dei tratti cambiati, punti fuori limite. */
export function valuta(prima: OggettoCucito[], dopo: OggettoCucito[], soglie: Partial<Soglie> = {}): Valutazione {
  const dp = diagnosi(prima, soglie), dd = diagnosi(dopo, soglie);
  const so = dd.soglie;
  const a = dp.sequenza, b = dd.sequenza;
  const [tx, ty] = traslazioneDi(a, b);
  const g = grigliaDi(b, so);
  const cambiato = new Uint8Array(b.x.length);
  const gruppi: GruppoCambiato[] = tratti(a, b, tx, ty).map((t) => {
    const na = t.i1 - t.i0 + 1, nb = t.j1 - t.j0 + 1;
    let maxMm = 0;
    for (let k = 0; k < Math.min(na, nb); k++) maxMm = Math.max(maxMm, Math.hypot(b.x[t.j0 + k] - a.x[t.i0 + k] - tx, b.y[t.j0 + k] - a.y[t.i0 + k] - ty) / UM);
    for (let v = Math.max(0, t.j0 - 1); v <= Math.min(b.x.length - 1, Math.max(t.j1, t.j0)); v++) cambiato[v] = 1;
    return { da: t.j0, a: t.j1, spostati: Math.min(na, nb), aggiunti: Math.max(0, nb - na), tolti: Math.max(0, na - nb), maxMm, copertura: 0 };
  });

  // la copertura: i fili che entrano e che escono dal tratto, sotto un filo cucito dopo il tratto
  let totale = 0, coperti = 0;
  const entro = so.coperturaEntroMm * UM;
  for (const gr of gruppi) {
    let tot = 0, ok = 0;
    for (let i = Math.max(0, gr.da - 1); i <= gr.a && i + 1 < b.x.length; i++) {
      const dx = b.x[i + 1] - b.x[i], dy = b.y[i + 1] - b.y[i], l = Math.hypot(dx, dy);
      if (!l) continue;
      const c = Math.max(1, Math.round(l / 500));
      for (let t = 0; t < c; t++) {
        const qx = b.x[i] + dx * (t + 0.5) / c, qy = b.y[i] + dy * (t + 0.5) / c;
        tot++;
        let si = false;
        vicini(g, qx, qy, (k) => { if (!si && k > gr.a && distanzaFilo(b, k, qx, qy) <= entro) si = true; });
        if (si) ok++;
      }
    }
    gr.copertura = tot ? ok / tot : 0;
    totale += tot; coperti += ok;
  }

  // i doppi nuovi: quelli in cui entra un filo cambiato
  let nuoviUm = 0, nuovi = 0;
  for (const [i, j, l] of coppieDoppie(b, so)) {
    if (cambiato[i] && cambiato[i + 1] || cambiato[j] && cambiato[j + 1]) { nuoviUm += l; nuovi++; }
  }

  const fuoriLimite = (s: Sequenza): [number, number] => {
    let corti = 0, lunghi = 0;
    for (let i = 0; i + 1 < s.x.length; i++) {
      const l = Math.hypot(s.x[i + 1] - s.x[i], s.y[i + 1] - s.y[i]);
      if (l < so.limiteMinMm * UM) corti++;
      else if (l > so.limiteMaxMm * UM && l < so.saltoMm * UM) lunghi++;
    }
    return [corti, lunghi];
  };
  const fp = fuoriLimite(a), fd = fuoriLimite(b);
  return {
    riordinato: gruppi.reduce((v, x) => v + x.spostati + x.aggiunti + x.tolti, 0) * 2 > Math.max(a.x.length, b.x.length),
    traslazione: [tx / UM, ty / UM],
    spostati: gruppi.reduce((v, x) => v + x.spostati, 0),
    aggiunti: gruppi.reduce((v, x) => v + x.aggiunti, 0),
    tolti: gruppi.reduce((v, x) => v + x.tolti, 0),
    gruppi,
    prima: dp.riepilogo,
    dopo: dd.riepilogo,
    nuoviMm: nuoviUm / UM,
    nuovi,
    copertura: totale ? coperti / totale : 0,
    puntiCorti: [fp[0], fd[0]],
    puntiLunghi: [fp[1], fd[1]],
  };
}

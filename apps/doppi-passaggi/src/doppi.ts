// Il motore della diagnosi dei doppi passaggi: dai punti cuciti ai doppi, senza DOM e senza Stilista.
// Non cambia niente: legge una sequenza di punti e dice dove il filo ripassa sulla stessa linea.
//
// Le parole e le decisioni di Lorenzo sono in sapere/tool/assistenti-stilista.md. Le soglie di serie NON sono sue:
// le ha scelte chi ha misurato, per questo stanno tutte in `SOGLIE_DI_SERIE` e la pagina le fa cambiare.
//
// I punti arrivano da Stilista in µm, e in µm si calcola. Quello che esce per la pagina è in mm.

/** Il tag delle fermature (confermato da Lorenzo il 2026-11-04): non contano come doppi. */
export const TAG_FERMATURA = 33554432;

export interface Soglie {
  /** Due fili sono «quasi paralleli» entro questo angolo. */
  angoloGradi: number;
  /** Due fili sono «vicini» entro questa distanza, agli estremi del tratto comune. */
  distanzaMm: number;
  /** Sovrapposti almeno per tanto. Un punto più corto non può fare un doppio. */
  sovrappostiMm: number;
  /** Quanti punti ci devono stare in mezzo fra i due fili. Lorenzo: il ritorno al punto subito dopo non si conta. */
  puntiInMezzo: number;
  /** Un punto più lungo non è filo che resta sul tessuto: è uno spostamento. Non entra nel filo totale e non copre. */
  saltoMm: number;
  /** Un punto più lungo non si guarda come doppio. */
  puntoMaxMm: number;
  /** Lo zig zag con cui si prova a coprire un passaggio: oscilla di lato fra queste due distanze dalla linea... */
  zigzagDaMm: number;
  zigzagAMm: number;
  /** ...e a ogni gamba avanza di tanto lungo la linea. I valori di serie sono le mediane delle strade di produzione. */
  zigzagGambaMm: number;
  /** Il punto più corto e il più lungo ammessi quando si sposta qualcosa: `PIFillMinStitchLength` e `PIMaxLunghezzaCasuale` del primo caso. */
  limiteMinMm: number;
  limiteMaxMm: number;
  /** Un filo cucito dopo copre un punto se gli passa così vicino. */
  coperturaEntroMm: number;
  /** Due punti di due passaggi cadono «sullo stesso foro» entro questa distanza. */
  stessoForoMm: number;
  /** La larghezza in cui si contano i fili nelle zone doppie. */
  larghezzaFiliMm: number;
}

export const SOGLIE_DI_SERIE: Soglie = {
  angoloGradi: 8,
  distanzaMm: 0.15,
  sovrappostiMm: 0.8,
  puntiInMezzo: 2,
  saltoMm: 12,
  puntoMaxMm: 20,
  zigzagDaMm: 1.7,
  zigzagAMm: 4.3,
  zigzagGambaMm: 7.8,
  limiteMinMm: 1,
  limiteMaxMm: 6.5,
  coperturaEntroMm: 0.3,
  stessoForoMm: 0.05,
  larghezzaFiliMm: 2,
};

/** Un oggetto di Stilista come lo legge `GET /punti-cuciti`: `[x, y, tag]` in µm. */
export interface OggettoCucito {
  /** La posizione nel documento di Stilista. */
  indice: number;
  ago: number | null;
  punti: ReadonlyArray<readonly [number, number, number]>;
}

/** Tutti gli oggetti in fila, nell'ordine di cucitura. */
export interface Sequenza {
  x: Float64Array;
  y: Float64Array;
  tag: Int32Array;
  /** Di quale oggetto (indice nel documento) è ogni punto. */
  oggetto: Int32Array;
  oggetti: OggettoCucito[];
}

export function sequenzaDi(oggetti: OggettoCucito[]): Sequenza {
  const n = oggetti.reduce((s, o) => s + o.punti.length, 0);
  const x = new Float64Array(n), y = new Float64Array(n), tag = new Int32Array(n), oggetto = new Int32Array(n);
  let k = 0;
  for (const o of oggetti) {
    for (const p of o.punti) { x[k] = p[0]; y[k] = p[1]; tag[k] = p[2]; oggetto[k] = o.indice; k++; }
  }
  return { x, y, tag, oggetto, oggetti };
}

/** Il passaggio: un tratto di filo, dal punto cucito `da` al punto cucito `a` compreso (il filo `i` va dal punto i al punto i+1). */
export interface Passaggio {
  da: number;
  a: number;
  /** Quanti punti cuciti ha il tratto. */
  punti: number;
  mm: number;
  /** Quanto del tratto ha un filo cucito dopo di fianco, sul lato migliore (0-1). Non si arrotonda mai a pieno: vedi `percentuale`. */
  copertura: number;
  /** La stessa misura sui due lati. */
  coperturaLati: [number, number];
  /** Gli oggetti del documento in cui sta il tratto. */
  oggetti: number[];
}

/** Un doppio: due passaggi sulla stessa linea. */
export interface Doppio {
  id: number;
  verso: 'andata e ritorno' | 'stesso verso';
  /** La lunghezza sovrapposta (somma dei tratti comuni fra un punto e l'altro). */
  mm: number;
  primo: Passaggio;
  secondo: Passaggio;
  /** Quanti passaggi diversi ha la linea su cui sta questo doppio. */
  passaggiLinea: number;
  /** Il numero della linea (i doppi sulla stessa linea hanno lo stesso). */
  linea: number;
  /** Uno dei due passaggi è un punto solo: uno zig zag con lo stesso numero di punti non lo muove. */
  unPunto: boolean;
  /** Quanti punti del secondo passaggio cadono su un punto del primo (0-1). */
  stessiFori: number;
  /** Quanti punti ci sono in mezzo fra i due passaggi. */
  puntiInMezzo: number;
  /** I fili che passano nella larghezza scelta, lungo il doppio. */
  fili: { max: number; mediana: number };
  /** Il centro del doppio e il suo riquadro, in mm. */
  centro: [number, number];
  riquadro: { minX: number; minY: number; maxX: number; maxY: number };
  /** Le coppie di fili che lo fanno: [i, j, lunghezza in mm]. */
  coppie: Array<[number, number, number]>;
}

export interface Riepilogo {
  punti: number;
  /** Il filo in metri, senza gli spostamenti (i punti oltre `saltoMm`). */
  filoM: number;
  /** I doppi in mm: per ogni coppia di fili il tratto comune. Una linea a tre passaggi conta tre coppie. */
  doppiMm: number;
  /** Sul filo, in percentuale. */
  percento: number;
  doppi: number;
  linee: number;
  andataRitornoMm: number;
  stessoVersoMm: number;
  fraOggettiMm: number;
  unPunto: number;
  /** I doppi secondo chi si può coprire del tutto. «Del tutto» vuol dire al 100%: vedi la decisione 7 di Lorenzo. */
  primoCopribileMm: number;
  secondoCopribileMm: number;
  nessunoCopribileMm: number;
  /** Fili contati nelle zone doppie: il massimo trovato e la mediana dei massimi. Solo una misura, nessun limite è stato deciso. */
  filiMax: number;
  filiMediana: number;
  /** Quanti punti hanno il tag delle fermature, e quanti un altro tag che non si sa cosa sia. */
  puntiFermatura: number;
  puntiAltriTag: number;
  /** Quanti spostamenti (punti oltre `saltoMm`) non sono entrati nel filo. */
  salti: number;
}

export interface Diagnosi {
  soglie: Soglie;
  sequenza: Sequenza;
  doppi: Doppio[];
  riepilogo: Riepilogo;
}

const UM = 1000;

// ---- la griglia: per ogni cella i fili che le passano vicino ----------------------------------------------------

const CELLA_UM = 1500;
const chiave = (cx: number, cy: number): number => (cx + 1_000_000) * 2_097_152 + (cy + 1_000_000);

export function griglia(s: Sequenza, tiene: (i: number) => boolean): Map<number, number[]> {
  const g = new Map<number, number[]>();
  const { x, y } = s;
  for (let i = 0; i + 1 < x.length; i++) {
    if (!tiene(i)) continue;
    const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i];
    // un campione ogni mezza cella: due fili che si toccano finiscono per forza in celle vicine
    const k = Math.floor(Math.hypot(dx, dy) / (CELLA_UM / 2)) + 1;
    let ultima = NaN;
    for (let t = 0; t <= k; t++) {
      const c = chiave(Math.floor((x[i] + dx * t / k) / CELLA_UM), Math.floor((y[i] + dy * t / k) / CELLA_UM));
      if (c === ultima) continue;
      ultima = c;
      const v = g.get(c);
      if (!v) g.set(c, [i]);
      else if (v[v.length - 1] !== i) v.push(i);
    }
  }
  return g;
}

export function vicini(g: Map<number, number[]>, xq: number, yq: number, f: (i: number) => void): void {
  const cx = Math.floor(xq / CELLA_UM), cy = Math.floor(yq / CELLA_UM);
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      const v = g.get(chiave(cx + a, cy + b));
      if (v) for (const i of v) f(i);
    }
  }
}

// ---- le coppie di fili ------------------------------------------------------------------------------------------

/** La fermatura è un bit del tag (0x2000000): altri bit accesi non la nascondono. */
const eFermatura = (tag: number): boolean => (tag & TAG_FERMATURA) !== 0;

/** Ogni coppia di fili (i < j) che fa un doppio, con la lunghezza del tratto comune in µm. */
export function coppieDoppie(s: Sequenza, so: Soglie): Array<[number, number, number]> {
  const { x, y, tag } = s;
  const n = x.length - 1;
  if (n < 1) return [];
  const minUm = so.sovrappostiMm * UM, maxUm = so.puntoMaxMm * UM, tolUm = so.distanzaMm * UM;
  const L = new Float64Array(n), ux = new Float64Array(n), uy = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i];
    L[i] = Math.hypot(dx, dy);
    if (L[i] > 0) { ux[i] = dx / L[i]; uy[i] = dy / L[i]; }
  }
  const utile = (i: number): boolean => L[i] >= minUm && L[i] <= maxUm && !eFermatura(tag[i]) && !eFermatura(tag[i + 1]);
  const g = griglia(s, utile);
  const cosMin = Math.cos(so.angoloGradi * Math.PI / 180);
  const visto = new Int32Array(n).fill(-1);
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < n; i++) {
    if (!utile(i)) continue;
    const k = Math.floor(L[i] / (CELLA_UM / 2)) + 1;
    for (let t = 0; t <= k; t++) {
      vicini(g, x[i] + (x[i + 1] - x[i]) * t / k, y[i] + (y[i + 1] - y[i]) * t / k, (j) => {
        // «almeno N punti in mezzo»: fra il filo i e il filo j ce ne sono j - i - 1
        if (j - i - 1 < so.puntiInMezzo || visto[j] === i) return;
        visto[j] = i;
        if (Math.abs(ux[i] * ux[j] + uy[i] * uy[j]) < cosMin) return;
        const t0 = (x[j] - x[i]) * ux[i] + (y[j] - y[i]) * uy[i];
        const t1 = (x[j + 1] - x[i]) * ux[i] + (y[j + 1] - y[i]) * uy[i];
        const lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(L[i], Math.max(t0, t1));
        if (hi - lo < minUm) return;
        for (const tq of [lo, hi]) {
          const px = x[i] + ux[i] * tq, py = y[i] + uy[i] * tq;
          const tj = Math.min(L[j], Math.max(0, (px - x[j]) * ux[j] + (py - y[j]) * uy[j]));
          if (Math.hypot(px - x[j] - ux[j] * tj, py - y[j] - uy[j] * tj) > tolUm) return;
        }
        out.push([i, j, hi - lo]);
      });
    }
  }
  return out;
}

// ---- dalle coppie ai doppi --------------------------------------------------------------------------------------

/** Due coppie fanno parte dello stesso doppio se i fili avanzano insieme di poco: un punto corto in mezzo non spezza. */
const SALTO_CORSA = 2;

class Insiemi {
  private p: Int32Array;
  constructor(n: number) { this.p = new Int32Array(n); for (let i = 0; i < n; i++) this.p[i] = i; }
  trova(a: number): number { while (this.p[a] !== a) { this.p[a] = this.p[this.p[a]]; a = this.p[a]; } return a; }
  unisci(a: number, b: number): void { this.p[this.trova(a)] = this.trova(b); }
}

interface Grezzo { coppie: Array<[number, number, number]>; i0: number; i1: number; j0: number; j1: number; andata: boolean }

function corse(s: Sequenza, coppie: Array<[number, number, number]>): Grezzo[] {
  const { x, y } = s;
  const stesso = (i: number, j: number): boolean =>
    (x[i + 1] - x[i]) * (x[j + 1] - x[j]) + (y[i + 1] - y[i]) * (y[j + 1] - y[j]) > 0;
  const dove = new Map<string, number>();
  coppie.forEach(([i, j], k) => dove.set(`${i},${j}`, k));
  const u = new Insiemi(coppie.length);
  coppie.forEach(([i, j], k) => {
    const verso = stesso(i, j) ? 1 : -1;
    for (let di = 0; di <= SALTO_CORSA; di++) {
      for (let dj = 0; dj <= SALTO_CORSA; dj++) {
        if (!di && !dj) continue;
        const altra = dove.get(`${i + di},${j + verso * dj}`);
        if (altra !== undefined && stesso(i + di, j + verso * dj) === (verso === 1)) u.unisci(k, altra);
      }
    }
  });
  const gruppi = new Map<number, Array<[number, number, number]>>();
  coppie.forEach((c, k) => {
    const r = u.trova(k);
    const v = gruppi.get(r);
    if (v) v.push(c); else gruppi.set(r, [c]);
  });
  return [...gruppi.values()].map((cc) => {
    let i0 = Infinity, i1 = -1, j0 = Infinity, j1 = -1;
    for (const [i, j] of cc) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
    return { coppie: cc, i0, i1, j0, j1, andata: !stesso(cc[0][0], cc[0][1]) };
  });
}

/** La distanza di un punto da un filo. */
export function distanzaFilo(s: Sequenza, i: number, px: number, py: number): number {
  const ax = s.x[i], ay = s.y[i], dx = s.x[i + 1] - ax, dy = s.y[i + 1] - ay;
  const q = dx * dx + dy * dy;
  const t = q > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / q)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

const PASSO_CAMPIONE_UM = 500;

/**
 * Il passaggio si può coprire? Lo zig zag che Lorenzo ha messo in produzione sul blocco grande sta da un lato solo della linea
 * (28 strade su 35) e oscilla senza tornare sulla linea: si prova quello, su ogni lato, e si guarda quanto ne ha sopra un filo
 * cucito dopo la fine del tratto. Le oscillazioni si provano in due fasi, opposte, e vale la migliore: la fase si può scegliere.
 * Le due estremità, dove la strada si riattacca alla linea, non si guardano: lì il primo passaggio è coperto dal secondo.
 */
function coperturaTratto(s: Sequenza, g: Map<number, number[]>, da: number, a: number, so: Soglie): [number, number] {
  const { x, y } = s;
  const entro = so.coperturaEntroMm * UM;
  const coperto = (xq: number, yq: number): boolean => {
    let si = false;
    vicini(g, xq, yq, (k) => { if (!si && k > a && distanzaFilo(s, k, xq, yq) <= entro) si = true; });
    return si;
  };
  const basso = so.zigzagDaMm * UM, ampiezza = (so.zigzagAMm - so.zigzagDaMm) * UM;
  const gamba = Math.max(1, so.zigzagGambaMm * UM);
  /** Di quanto si scosta lo zig zag dopo `lungo` µm di linea: su e giù fra le due distanze, a fase 0 parte dal basso. */
  const scosto = (lungo: number, fase: number): number => {
    const q = (lungo / gamba + fase) % 2;
    return basso + ampiezza * (q <= 1 ? q : 2 - q);
  };
  const lato = (segno: number, fase: number): number => {
    let tot = 0, ok = 0, lungo = 0;
    for (let i = da; i <= a; i++) {
      const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], l = Math.hypot(dx, dy);
      if (l === 0) continue;
      const nx = -dy / l, ny = dx / l;
      const k = Math.max(1, Math.round(l / PASSO_CAMPIONE_UM));
      // al centro di ogni pezzetto, così i campioni pesano la lunghezza
      for (let t = 0; t < k; t++) {
        const d = scosto(lungo + l * (t + 0.5) / k, fase) * segno;
        tot++;
        if (coperto(x[i] + dx * (t + 0.5) / k + nx * d, y[i] + dy * (t + 0.5) / k + ny * d)) ok++;
      }
      lungo += l;
    }
    return tot ? ok / tot : 0;
  };
  const migliore = (segno: number): number => {
    const prima = lato(segno, 0);
    return prima >= 1 ? prima : Math.max(prima, lato(segno, 1));
  };
  return [migliore(1), migliore(-1)];
}

/** Quanti fili attraversano la riga lunga `larghezza` messa di traverso in (px, py). Ogni passaggio del filo conta una volta. */
function filiDiTraverso(s: Sequenza, g: Map<number, number[]>, px: number, py: number, nx: number, ny: number, larghezza: number): number {
  const { x, y } = s;
  const mezza = larghezza / 2;
  // la riga può essere più lunga di una cella: si guarda lungo tutta la riga, senza contare due volte
  const visti = new Set<number>();
  let conta = 0;
  const passi = Math.max(1, Math.ceil(larghezza / CELLA_UM));
  for (let q = 0; q <= passi; q++) {
    const d = -mezza + larghezza * q / passi;
    vicini(g, px + nx * d, py + ny * d, (k) => {
      if (visti.has(k)) return;
      visti.add(k);
      // di qua e di là della riga, con un lato chiuso e uno aperto: due punti che si toccano sulla riga fanno un filo solo
      const a = (x[k] - px) * -ny + (y[k] - py) * nx;
      const b = (x[k + 1] - px) * -ny + (y[k + 1] - py) * nx;
      if ((a >= 0) === (b >= 0)) return;
      const t = a / (a - b);
      const lungoRiga = ((x[k] + (x[k + 1] - x[k]) * t) - px) * nx + ((y[k] + (y[k + 1] - y[k]) * t) - py) * ny;
      if (Math.abs(lungoRiga) <= mezza) conta++;
    });
  }
  return conta;
}

const mediana = (v: number[]): number => {
  if (!v.length) return 0;
  const o = [...v].sort((a, b) => a - b);
  return o[Math.floor(o.length / 2)];
};

function lunghezza(s: Sequenza, da: number, a: number): number {
  let l = 0;
  for (let i = da; i <= a; i++) l += Math.hypot(s.x[i + 1] - s.x[i], s.y[i + 1] - s.y[i]);
  return l / UM;
}

function oggettiDi(s: Sequenza, da: number, a: number): number[] {
  const o = new Set<number>();
  for (let i = da; i <= a + 1; i++) o.add(s.oggetto[i]);
  return [...o].sort((p, q) => p - q);
}

/** Quanti punti del secondo tratto cadono su un punto del primo. */
function quotaStessiFori(s: Sequenza, r: Grezzo, entroUm: number): number {
  const { x, y } = s;
  let dentro = 0;
  const tot = r.j1 - r.j0 + 2;
  for (let j = r.j0; j <= r.j1 + 1; j++) {
    for (let i = r.i0; i <= r.i1 + 1; i++) {
      if (Math.abs(x[i] - x[j]) <= entroUm && Math.abs(y[i] - y[j]) <= entroUm && Math.hypot(x[i] - x[j], y[i] - y[j]) <= entroUm) { dentro++; break; }
    }
  }
  return dentro / tot;
}

/** Le linee: i tratti che si toccano sono un passaggio solo, i passaggi legati da un doppio sono la stessa linea. */
function linee(r: Grezzo[]): { linea: number[]; passaggi: Map<number, number> } {
  const tratti: Array<[number, number, number]> = [];
  r.forEach((c, k) => { tratti.push([c.i0, c.i1, k * 2]); tratti.push([c.j0, c.j1, k * 2 + 1]); });
  tratti.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const u = new Insiemi(r.length * 2);
  const passaggioDi = new Int32Array(r.length * 2);
  let quanti = 0, fine = -Infinity, ultimo = -1;
  for (const [a, b, id] of tratti) {
    if (a <= fine) u.unisci(id, ultimo);
    else quanti++;
    passaggioDi[id] = quanti - 1;
    fine = Math.max(fine, b);
    ultimo = id;
  }
  r.forEach((_, k) => u.unisci(k * 2, k * 2 + 1));
  const insiemi = new Map<number, Set<number>>();
  for (let id = 0; id < r.length * 2; id++) {
    const c = u.trova(id);
    const v = insiemi.get(c);
    if (v) v.add(passaggioDi[id]); else insiemi.set(c, new Set([passaggioDi[id]]));
  }
  const numero = new Map<number, number>();
  const passaggi = new Map<number, number>();
  const linea = r.map((_, k) => {
    const c = u.trova(k * 2);
    if (!numero.has(c)) { numero.set(c, numero.size); passaggi.set(numero.get(c)!, insiemi.get(c)!.size); }
    return numero.get(c)!;
  });
  return { linea, passaggi };
}

// ---- la diagnosi ------------------------------------------------------------------------------------------------

export function diagnosi(oggetti: OggettoCucito[], soglie: Partial<Soglie> = {}): Diagnosi {
  const so: Soglie = { ...SOGLIE_DI_SERIE, ...soglie };
  const s = sequenzaDi(oggetti);
  const { x, y, tag } = s;
  const n = x.length;

  const saltoUm = so.saltoMm * UM;
  let filoUm = 0, salti = 0, puntiFermatura = 0, puntiAltriTag = 0;
  for (let i = 0; i < n; i++) {
    if (eFermatura(tag[i])) puntiFermatura++;
    else if (tag[i] !== 0) puntiAltriTag++;
    if (i + 1 < n) {
      const l = Math.hypot(x[i + 1] - x[i], y[i + 1] - y[i]);
      if (l < saltoUm) filoUm += l; else salti++;
    }
  }

  const coppie = coppieDoppie(s, so);
  const grezzi = corse(s, coppie);
  const { linea, passaggi } = linee(grezzi);
  // la copertura e i fili guardano tutto il filo vero, anche i punti corti; gli spostamenti no
  const g = griglia(s, (i) => Math.hypot(x[i + 1] - x[i], y[i + 1] - y[i]) < saltoUm);

  const passaggio = (da: number, a: number): Passaggio => {
    const lati = coperturaTratto(s, g, da, a, so);
    return { da, a, punti: a - da + 1, mm: lunghezza(s, da, a), copertura: Math.max(lati[0], lati[1]), coperturaLati: lati, oggetti: oggettiDi(s, da, a) };
  };

  const doppi: Doppio[] = grezzi.map((r, k) => {
    let mm = 0;
    for (const c of r.coppie) mm += c[2];
    mm /= UM;
    const primo = passaggio(r.i0, r.i1), secondo = passaggio(r.j0, r.j1);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [da, a] of [[r.i0, r.i1], [r.j0, r.j1]]) {
      for (let i = da; i <= a + 1; i++) {
        minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]); minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]);
      }
    }

    // i fili di traverso, ogni millimetro lungo il primo passaggio
    const conteggi: number[] = [];
    for (let i = r.i0; i <= r.i1; i++) {
      const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], l = Math.hypot(dx, dy);
      if (!l) continue;
      const q = Math.max(1, Math.round(l / UM));
      for (let t = 0; t < q; t++) {
        conteggi.push(filiDiTraverso(s, g, x[i] + dx * (t + 0.5) / q, y[i] + dy * (t + 0.5) / q, -dy / l, dx / l, so.larghezzaFiliMm * UM));
      }
    }

    return {
      id: k,
      verso: r.andata ? 'andata e ritorno' : 'stesso verso',
      mm,
      primo,
      secondo,
      linea: linea[k],
      passaggiLinea: passaggi.get(linea[k])!,
      unPunto: r.i0 === r.i1 || r.j0 === r.j1,
      stessiFori: quotaStessiFori(s, r, so.stessoForoMm * UM),
      puntiInMezzo: r.j0 - r.i1 - 1,
      fili: { max: conteggi.length ? conteggi.reduce((m, v) => Math.max(m, v), 0) : 0, mediana: mediana(conteggi) },
      centro: [(minX + maxX) / 2 / UM, (minY + maxY) / 2 / UM],
      riquadro: { minX: minX / UM, minY: minY / UM, maxX: maxX / UM, maxY: maxY / UM },
      coppie: r.coppie.map(([i, j, l]) => [i, j, l / UM]),
    };
  });
  doppi.sort((a, b) => b.mm - a.mm);
  doppi.forEach((d, k) => { d.id = k; });

  const somma = (f: (d: Doppio) => boolean): number => doppi.reduce((t, d) => t + (f(d) ? d.mm : 0), 0);
  const doppiMm = somma(() => true);
  const filoM = filoUm / 1e6;
  const fraOggettiMm = coppie.reduce((t, [i, j, l]) => t + (s.oggetto[i] !== s.oggetto[j] ? l : 0), 0) / UM;
  return {
    soglie: so,
    sequenza: s,
    doppi,
    riepilogo: {
      punti: n,
      filoM,
      doppiMm,
      percento: filoM > 0 ? doppiMm / (filoM * 1000) * 100 : 0,
      doppi: doppi.length,
      linee: passaggi.size,
      andataRitornoMm: somma((d) => d.verso === 'andata e ritorno'),
      stessoVersoMm: somma((d) => d.verso === 'stesso verso'),
      fraOggettiMm,
      unPunto: doppi.filter((d) => d.unPunto).length,
      primoCopribileMm: somma((d) => d.primo.copertura >= 1),
      secondoCopribileMm: somma((d) => d.secondo.copertura >= 1),
      nessunoCopribileMm: somma((d) => d.primo.copertura < 1 && d.secondo.copertura < 1),
      filiMax: doppi.reduce((m, d) => Math.max(m, d.fili.max), 0),
      filiMediana: mediana(doppi.map((d) => d.fili.max)),
      puntiFermatura,
      puntiAltriTag,
      salti,
    },
  };
}

/**
 * Una quota come percentuale da scrivere, per difetto: Lorenzo vuole il passaggio coperto interamente (decisione 7), quindi
 * il 99,96% non deve mai leggersi 100%. Il pieno si scrive solo se è pieno davvero.
 */
export function percentuale(quota: number): string {
  if (quota >= 1) return '100%';
  const decimi = Math.floor(quota * 1000) / 10;
  return `${decimi.toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
}

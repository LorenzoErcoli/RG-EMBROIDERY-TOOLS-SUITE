// I PASSAGGI del Cross-Stitch: in che ordine si cuciono le diagonali, e da dove passa il filo fra
// una e l'altra.
//
// Nella vecchia app questo era un mucchio di eccezioni — connettori verticali, a L, di contatto,
// coperti, di ripasso — ognuna con un premio o una penalità scritti a mano (-14, -18, +25…), e
// ogni nuovo caso ne aggiungeva un'altra. Qui c'è UNA regola, quella della suite (R16-R18): **il
// filo di passaggio deve finire sotto il ricamo**. Il resto è una mappa di costo sul reticolo.
//
// Il reticolo. Il filo si muove fra gli angoli delle celle e le metà dei loro lati (la punta della
// V: un punto per colonna, model.ts), in orizzontale, in verticale, lungo le diagonali di mezza
// cella (le gambe della V) e lungo le gambe di cella intera (croce, diagonale). Quanto costa un
// tratto dipende da cosa c'è lì:
//
//   - una diagonale che verrà cucita DOPO (dello stesso colore o di un colore successivo):
//     il passaggio ci finisce sotto e sparisce → quasi gratis (`hidden`);
//   - una diagonale dello stesso colore GIÀ cucita: ci si ripassa sopra, si vede poco ma il
//     punto si ingrossa → poco (`retrace`);
//   - in VERTICALE, da vertice a vertice (la punta di una V e quella sotto, o angolo e angolo):
//     il passaggio che Lorenzo ha scelto al posto di quelli orizzontali (`vertical`); se passa
//     dentro una V di un colore già cucito si vede, e costa come un filo sopra un altro colore;
//   - in ORIZZONTALE, sul bordo della cella: da evitare, solo se non c'è altra strada (`border`);
//   - una diagonale in una cella dove non c'è quella gamba: un filo storto nel vuoto → di più;
//   - una diagonale di un colore PRECEDENTE, già cucita: un filo di un altro colore sopra → il
//     massimo.
//
// L'ordine. Da dove si trova l'ago, si cerca (Dijkstra sul reticolo) la diagonale ancora da fare
// che costa meno raggiungere; si cuce; si riparte da dove è finita. Se niente è raggiungibile
// sotto la soglia del salto, si salta (taglio) alla più vicina. È un'avida — ma con la mappa di
// costo giusta i passaggi "buoni" (sotto il ricamo) sono gratis, e l'avida li trova da sola.
// Fra due scelte che costano uguale si prende quella che lascia meno strade aperte all'uscita
// (regola di Warnsdorff): così non restano diagonali isolate da andare a prendere alla fine.
//
// La croce: la gamba sopra si fa solo dopo quella sotto della stessa cella (model.stitchLegs).
// Le ripetizioni: ogni passata è un'unità a sé, e l'ordine le sceglie come le altre.
//
// Nessun DOM.

import type { CellMark, Cells, GridSpec, Leg, Stitch } from './model';
import { cellCentre, freeCoords, isFreePoint, isHalfStitch, latticeWidth, pointInRow, rowPitch, segmentPoints, stitchLegs, vertexCount, vertexIndex } from './model';
import { allCrosses, routeCroci } from './croci';
import { groupOfCell, zonesOf, type ZoneGroup, type ZoneOptions } from './zones';

export interface TravelCosts {
  /** Sotto una diagonale che verrà cucita dopo. */
  hidden: number;
  /** Sopra una diagonale dello stesso colore già cucita. */
  retrace: number;
  /** In orizzontale, lungo il bordo della cella: da evitare. */
  border: number;
  /** In verticale, da vertice a vertice, al centro della cella: dalla punta di una V alla punta della V sotto. */
  vertical: number;
  /**
   * In verticale sul LATO della cella, da angolo ad angolo: resta fuori dal punto e si vede. Più
   * caro della strada dai vertici (Lorenzo, 2026-09-24: «mi aspetterei che i passaggi siano nei
   * vertici, a costo di avere metà della V con un passaggio in più perché deve tornare indietro»):
   * ripassare mezza V fino alla punta, scendere al centro e risalire costa meno di questo.
   */
  verticalSide: number;
  /** Lungo una diagonale dove quella gamba non c'è. */
  open: number;
  /** Sopra una diagonale di un colore precedente. */
  over: number;
  /**
   * Moltiplicatore per ogni passaggio IN PIÙ sulla stessa diagonale (sopra o sotto che sia): una
   * volta in più non si nota, due e tre ingrossano il punto e si vedono.
   */
  extra: number;
}

/**
 * Costi per mm di filo. `border` = 1: la soglia del salto si legge quindi in "mm di passaggio in vista".
 *
 * Il ripasso è quasi gratis (0,1) da quando Lorenzo l'ha visto sul giornale Dior: «se si passa una
 * volta in più sulle diagonali del punto non si nota» — e i passaggi devono usare gli stessi punti
 * invece di saltare a caso. Con 0,4 il filo sopra faceva 186 salti su quel disegno, con 0,1 e la
 * soglia a 30 ne fa 18. Una volta sola però: vedi `extra`.
 */
export const DEFAULT_COSTS: TravelCosts = { hidden: 0.05, retrace: 0.1, border: 12, vertical: 0.3, verticalSide: 1.5, open: 1.6, over: 3, extra: 1 };

/**
 * RIPASSI O FILO IN VISTA (Lorenzo, 2026-09-25: «meno ripassi»). Il ripasso lungo è quasi tutto
 * strutturale: il filo finisce un tratto dal capo sbagliato e torna sopra la riga appena cucita.
 * Per ripassare meno bisogna accettare scorciatoie in vista sopra gli altri colori: è un
 * compromesso, e si sceglie qui (il costo di un mm di ripasso). Sul giornale Dior (450 mm, 3 passate,
 * base bianca): 0,1 → ripassi 25,1 m, in vista 0,90 m; 0,25 → 20,7 e 1,21; 0,4 → 18,8 e 1,46.
 * In tutti e tre i casi zero salti e nessun ritorno in un pezzo lasciato a metà.
 * Provati e scartati (peggio in ripassi o nell'ordine): guardare avanti un tratto; celle a
 * bustrofedico (−1,3 m ma 32 ritorni in pezzi lasciati a metà); ordine delle celle pianificato in
 * linea d'aria.
 */
export const RETRACE_PRESETS = { vista: 0.1, equilibrio: 0.25, ripassi: 0.4 } as const;
export type RetracePreset = keyof typeof RETRACE_PRESETS;

export interface RouteParams {
  /** Passate su ogni diagonale (avanti e indietro). */
  repetitions: number;
  /**
   * Passate per filo (Lorenzo, 2026-09-25: «un colore voglio 3 passaggi e quello sopra 5»): indice
   * del filo → passate. Dove manca vale `repetitions`.
   */
  passesByColor?: Record<number, number>;
  /** Vero = ogni diagonale si cuce solo nel suo verso (\ dall'alto, / dal basso), come nella vecchia app. */
  fixedDirection: boolean;
  /**
   * Come si distribuiscono le passate. `row` = ogni passata è un pezzo a sé: la riga si fa
   * all'andata e si ripassa al ritorno. `stitch` = tutte le passate sullo stesso punto prima del
   * successivo, come il punto triplo delle macchine (avanti, indietro, avanti sugli stessi fori).
   * Con la V e un numero DISPARI di passate si finisce nell'angolo dove comincia la V dopo, e una
   * riga si cuce di filato senza passaggi (Lorenzo, 2026-09-24). `auto` = filo per filo: dispari sulla
   * stessa V, pari lungo la riga (Lorenzo, 2026-10-02: «se metto pari di passate può essere lungo la riga,
   * se è dispari tutte sulla stessa V; così posso mettere diverse passate per stop, e la base pari»).
   */
  passOrder?: 'row' | 'stitch' | 'auto';
  /** La gamba che sta sopra nella croce. */
  topLeg: Leg;
  /** Oltre questo costo di passaggio (≈ mm in vista) si salta: taglio e ripartenza. */
  jumpMm: number;
  costs?: Partial<TravelCosts>;
  /**
   * La BASE (Lorenzo, 2026-09-25): un filo che riempie TUTTA la griglia col suo punto, cucito per
   * primo e con il suo ago; il disegno degli altri fili si ricama sopra. Le celle del disegno che
   * hanno già il colore della base non si cuciono una seconda volta.
   */
  base?: { color: number; stitch: Stitch } | null;
  /**
   * Per BLOCCHI di colore (default vero; Lorenzo, 2026-09-25: «lavorare per blocchi colore»): un
   * blocco è un gruppo di celle dello stesso colore che si toccano (sopra, sotto, di lato); la base
   * è un blocco solo. Il filo finisce il blocco in cui si trova prima di passare a un altro, invece
   * di andare sempre sulla cosa più vicina: sul giornale Dior il nero (139 blocchi) cambiava blocco
   * 471 volte e rientrava 332 volte in blocchi lasciati a metà.
   */
  blocks?: boolean;
  /**
   * Dentro un blocco, per TRATTI DI RIGA (default vero, con i blocchi): celle consecutive dello
   * stesso colore sulla stessa riga. Il filo finisce il tratto in cui si trova e ne comincia uno
   * nuovo solo da un'estremità, così lo percorre tutto in una volta. Sul giornale Dior, a blocchi il
   * filo faceva 2,5 volte il ripasso minimo: entrava nei tratti a metà e ci tornava.
   */
  runs?: boolean;
  /**
   * OTTIMIZZA L'ORDINE (spento di partenza: è lento). Rilettura del percorso di ogni filo: catene di gruppi di punti
   * andati a prendere con un giro lungo si spostano dove l'ago passava vicino. relocateMm: sotto questo giro (mm)
   * non si sposta niente (default 40); relocateMax: gruppi per catena (8); relocateMs: tempo per filo e blocco (2500).
   */
  relocate?: boolean;
  /**
   * PRIMA IL PASSAGGIO, POI LE V (Lorenzo, 2026-11-27: «deve ragionare al contrario, se deve fare un passaggio deve
   * capire di farlo prima il passaggio e poi muoversi con le V»). Il percorso di un filo di sole V si cerca anche
   * all'indietro, dall'ultimo punto al primo: quello che all'indietro è un passaggio sopra le V già fatte, nel ricamo
   * vero è un passaggio sotto le V che si cuciono dopo. Si tiene il verso che passa meno sopra le V già cucite (a
   * parità di salti e di filo in vista). Solo con `noVisible`. Default vero; false = solo in avanti.
   */
  backward?: boolean;
  /** Toglie i va-e-torna sulla stessa diagonale dove le passate (punti + ripassi) sono almeno due più di quelle chieste (default vero). */
  exactPasses?: boolean;
  relocateMm?: number;
  relocateMax?: number;
  relocateMs?: number;
  /** Le isole vicine: un blocco di al più islandMax unità, a meno di islandMm dall'ago, si cuce subito se ci si arriva con costo ≤ islandCost (default 120, 15 mm, 6; islandMax 0 = no). */
  islandMax?: number;
  islandMm?: number;
  islandCost?: number;
  /**
   * Le ZONE (zones.ts): il disegno di ogni colore tagliato lungo le strisce vuote, come
   * l'impaginazione di un giornale. Il filo finisce la zona prima di passare alla più vicina; dentro
   * la zona, i pezzi che si toccano e i tratti di riga come sopra. null = niente zone.
   */
  zones?: Partial<ZoneOptions> | null;
  /**
   * I GRUPPI disegnati a mano (zones.ts): dentro ogni rettangolo, ogni colore è una zona sola e il
   * filo la finisce tutta prima di uscire. Valgono con *blocks*, anche senza zone automatiche.
   */
  groups?: ZoneGroup[];
  /**
   * L'ORDINE DEI PEZZI (Lorenzo, 2026-10-02: «se disegno a mano… quello che disegno dopo va dopo»):
   * per cella (r * cols + c) il numero del pezzo in cui è stata disegnata (0 = nessuno). Ogni pezzo di
   * un colore è una zona, cucita in ordine crescente, prima delle celle senza pezzo.
   */
  pieceOf?: number[];
  /**
   * INGRESSO E USCITA per filo (vertice del reticolo): il filo parte da `startAt` e, finiti i suoi
   * punti, va a `endAt` con un passaggio. Per il modulo: ingresso sul lato sinistro, uscita sul lato
   * destro alla stessa altezza — l'ingresso della copia accanto (Lorenzo: «il percorso del filo inizia
   * dal lato sinistro e deve finire nel lato destro alla stessa altezza»).
   */
  startAt?: Record<number, number>;
  endAt?: Record<number, number>;
  /**
   * PASSAGGI RIDISEGNATI A MANO (Lorenzo, 2026-10-02: «gestire i passaggi, modificandoli a mano dove
   * passano»): il passaggio da `from` a `to` (i due vertici che collega) passa per i vertici `via`, in
   * ordine; fra un punto e l'altro la strada più economica. Il resto del percorso non cambia.
   */
  forced?: Array<{ from: number; to: number; via: number[] }>;
  /**
   * LA FORMA DEL PEZZO (shape.ts): per cella, riga per riga, 1 = dentro. Fuori non si cuce niente, base
   * compresa. Null o assente = tutta la griglia.
   */
  mask?: Uint8Array | null;
  /**
   * LE AREE DI SCARICO (Lorenzo, 2026-12-10: «un sistema per le aree di scarico come in pattern, dove il ricamo passa a
   * 1 passaggio automaticamente nelle aree indicate come scarico»): per cella, riga per riga, 1 = dentro un'area di
   * scarico. Lì ogni V di ogni filo, base compresa, si cuce una volta sola, e il filo non ci ripassa sopra. Stessa
   * griglia della maschera; null o assente = nessuna.
   */
  relief?: Uint8Array | null;
  /** Il percorso del modulo ripetuto (strips.ts, routeModuleTiled): con questo il ricamo è il modulo ripetuto. */
  modulePath?: { cols: number; rows: number; marks: Array<{ stitch: Stitch; color: number } | null>; pieceOf?: number[]; entryRow: Record<number, number>; cuts?: Array<[number, number]>; forced?: Array<{ from: number; to: number; via: number[] }> } | null;
  /** Il ricamo a strisce (strips.ts): righe per striscia e compensazione del ritiro. null = tutto insieme. */
  strips?: { rows: number; shiftMm?: number } | null;
  /**
   * LA BASE IN UN SOLO STOP (Lorenzo, 2026-10-12: «quando esporto un DST la base, se è tutta piena, viene
   * divisa come gli altri stop; invece voglio che la base sia tutta piena unica»). A strisce, la base si
   * cuce una volta sola su tutto il ricamo, prima di tutte le strisce (default); false = una per striscia.
   */
  baseWhole?: boolean;
  /**
   * IL TAGLIO A OGNI SALTO (Lorenzo, 2026-10-12, sul suo DST: «ancora sono uniti, vorrei oggetti separati»):
   * nel DST ogni salto, anche quelli del tool (fra copie, fasce, strisce), porta il taglio, e nel programma
   * di ricamo i pezzi arrivano staccati (default). false = solo i salti messi a mano. Lo usa solo l'export.
   */
  trimJumps?: boolean;
  /**
   * I BLOCCHI DI RICAMO (Lorenzo, 2026-10-12: «ogni blocco deve lavorare tutti i colori prima di passare al
   * successivo»), in ordine: rettangoli o contorni disegnati. Si cuce la base unica, poi blocco per blocco
   * tutti i fili, poi il resto. Diversi dai gruppi, che ordinano le zone dentro un filo.
   */
  areas?: ZoneGroup[] | null;
  /** Righe per fascia della base unica, cucita dall'alto in basso (default strips.BASE_BAND_ROWS). */
  baseBandRows?: number;
  /** Mai passaggi sopra un gruppo già finito, se c'è un'altra strada (default vero). */
  avoidDone?: boolean;
  /** Il recinto della zona: i passaggi restano nella zona finché non è finita (default vero). */
  fence?: boolean;
  /**
   * SALTI A MANO (Lorenzo, 2026-09-25: «eliminare i passaggi, farli diventare salti»): ogni coppia
   * è un passaggio, riconosciuto dai due vertici che collega (dove finisce un punto e dove comincia
   * il successivo, in qualunque ordine). Quel passaggio non si cuce: diventa un salto col taglio.
   * Il percorso non cambia, cambia solo come si va da un punto all'altro.
   */
  cuts?: Array<[number, number]>;
  /**
   * LE V DEI FILI CUCITI DOPO, che qui non si cuciono (Lorenzo, 2026-11-26, nel modulo: «vorrei che il bianco
   * passasse sotto il rosso e sotto il marrone»): nel modulo a fasce ogni filo si calcola da solo, e senza queste
   * non sapeva che sopra di lui verranno altri fili: passava in vista, sopra tutto. Coprono come gli altri fili
   * che vengono dopo (il passaggio sotto è nascosto) e non entrano nel percorso.
   */
  cover?: Cells;
  /**
   * LE V DI QUESTO FILO GIÀ CUCITE PRIMA, che qui non si cuciono (i blocchi prima, quando si rifà un blocco alla
   * volta per i salti corti): ci si ripassa sopra come sui propri punti fatti, e un verticale lì sopra è sopra V già
   * cucite. Prima si contavano fra quelle che coprono, anche se erano già fatte.
   */
  sewn?: Cells;
  /**
   * MAI PASSAGGI IN VISTA (Lorenzo, 2026-11-26: «i passaggi a vista non devono esistere»): il filo va da un punto
   * all'altro solo nascosto (sotto i punti ancora da cucire, suoi o dei fili che vengono dopo), sui punti già cuciti
   * del suo colore, o in verticale al centro delle V che lo coprono; dove una strada così non c'è, salta (col
   * taglio). Il tool lo accende di base; assente = come prima (in vista se costa meno del salto).
   */
  noVisible?: boolean;
  /**
   * SALTI PIÙ CORTI nel modulo a fasce (strips.ts, `shortenJumps`): ogni blocco fra due salti entra vicino a dove è
   * finito il blocco prima ed esce, con un passaggio nascosto, vicino al blocco dopo. Il tool lo accende di base.
   */
  shortJumps?: boolean;
  /**
   * LE X VERE (croci.ts; Lorenzo, 2026-12-28): le croci si cuciono una X alla volta, coi passaggi per mezze gambe sotto le
   * X ancora da chiudere; in un filo misto prima gli altri punti, poi le croci. Assente = come prima (lo usa ancora il
   * Riempimento, che ha le sue strade).
   */
  realCross?: boolean;
}

// Salti quasi mai: a macchina un salto lascia un filo che attraversa gli altri colori (Lorenzo).
// Le passate tutte sulla stessa V: la partenza scelta da Lorenzo (2026-09-24), che lavora a passate dispari.
export const DEFAULT_ROUTE: RouteParams = { repetitions: 1, fixedDirection: false, topLeg: 'down', jumpMm: 400, passOrder: 'auto' };

/** Un tratto del percorso fra due vertici del reticolo. */
export type SegKind = 'stitch' | 'hidden' | 'retrace' | 'vertical' | 'visible' | 'jump';
/** `trim`: un salto messo a mano (strumento Salti): nel DST col taglio, senza collegamento. */
/** `free`: un passaggio del ricamo che il modulo ripetuto non ha (fra due fasce, ai lati): si ridisegna sul ricamo. */
export interface RouteSeg { kind: SegKind; from: number; to: number; trim?: boolean; free?: boolean; }

/** I passaggi di un filo; con le strisce (strips.ts), quale striscia. */
export interface ColorRoute { color: number; segs: RouteSeg[]; strip?: number; }

export interface RouteMetrics {
  /** Diagonali (gambe) da cucire. */
  legs: number;
  /** mm di passaggio per tipo. */
  hiddenMm: number;
  verticalMm: number;
  retraceMm: number;
  visibleMm: number;
  /** Salti (tagli): fra due colori non si conta, lì il taglio c'è comunque. */
  jumps: number;
  jumpMm: number;
  /** Il massimo di passaggi in più finiti su una stessa diagonale. */
  maxExtra: number;
}

export interface RouteResult { colors: ColorRoute[]; metrics: RouteMetrics; }

interface LegState {
  color: number;
  a: number;
  b: number;
  /** Passate ancora da fare su questa gamba. */
  remaining: number;
  /** Passaggi (non punti) che le sono già passati sopra o sotto. */
  extra: number;
  /** La gamba che va finita prima (la gamba sotto della croce), o -1. */
  prereq: number;
  /** Il blocco di colore a cui appartiene (-1 = la base). */
  block: number;
  /** La zona a cui appartiene (-1 = la base). */
  zone: number;
  /** Il tratto di riga a cui appartiene. */
  run: number;
  /** Una V di un filo cucito dopo, che qui non si cuce (`RouteParams.cover`): copre e basta. */
  cover?: boolean;
  /** Una V di questo filo già cucita prima (`RouteParams.sewn`): non copre, ci si ripassa. */
  before?: boolean;
  /** In un'area di scarico (`RouteParams.relief`): una passata sola, e il filo non ci ripassa sopra. */
  relief?: boolean;
}

/**
 * L'unità che l'ordine sceglie. Con `passOrder: 'row'` è UNA passata su una gamba; con
 * `'stitch'` sono TUTTE le passate di un punto: di una gamba, o di una V intera (due gambe della
 * stessa riga che si toccano, `pair`).
 */
interface Unit {
  leg: number;
  /** Con la direzione fissa: l'unico capo da cui si può entrare. -1 = tutti e due. */
  fixedEntry: number;
  /** Quante passate cuce l'unità. */
  passes: number;
  /** La V: la seconda gamba, il vertice in comune (la punta) e i due capi liberi. */
  pair?: { leg2: number; mid: number; a: number; b: number };
  done: boolean;
  /** Croce: la fase (0, 1, 2) in cui si può cucire, dentro il suo blocco (vedi LE CROCI A FASI). */
  phase?: number;
  /** Un punto col filo della base sopra la base: si cuce dopo tutta la base (sta sopra). */
  overBase?: boolean;
}

// ------------------------------------------------------------
// Heap minimo (costo, vertice) — il Dijkstra lo usa migliaia di volte, meglio senza oggetti.
// ------------------------------------------------------------
class MinHeap {
  private d: number[] = [];
  private v: number[] = [];
  get size(): number { return this.d.length; }
  clear(): void { this.d.length = 0; this.v.length = 0; }
  push(d: number, v: number): void {
    const { d: D, v: V } = this;
    let i = D.length;
    D.push(d); V.push(v);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (D[p] <= d) break;
      D[i] = D[p]; V[i] = V[p]; i = p;
    }
    D[i] = d; V[i] = v;
  }
  /** Toglie il minimo; restituisce il vertice, il costo va letto prima con `peekD`. */
  peekD(): number { return this.d[0]; }
  pop(): number {
    const { d: D, v: V } = this;
    const top = V[0];
    const lastD = D.pop()!, lastV = V.pop()!;
    const n = D.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, md = lastD;
        if (l < n && D[l] < md) { m = l; md = D[l]; }
        if (r < n && D[r] < md) { m = r; md = D[r]; }
        if (m === i) break;
        D[i] = D[m]; V[i] = V[m]; i = m;
      }
      D[i] = lastD; V[i] = lastV;
    }
    return top;
  }
}

/**
 * Calcola i passaggi di tutte le celle, colore per colore nell'ordine della tavolozza (= ordine
 * degli aghi). `colorOrder` permette un ordine diverso; i colori senza celle si saltano.
 */
export function routeCells(g: GridSpec, cells: Cells, params: RouteParams, colorOrder?: number[]): RouteResult {
  return params.realCross ? routeWithCroci(g, cells, params, colorOrder) : routeThreads(g, cells, params, colorOrder);
}

/**
 * Le croci a X vere (croci.ts), gli altri punti col motore di sempre; ognuno sa cosa si cuce dopo di lui. Un filo può averli
 * tutti e due (mixedThread): prima una V sola riportava tutto il filo al motore di prima, senza dirlo (2026-12-29).
 */
function routeWithCroci(g: GridSpec, cells: Cells, params: RouteParams, colorOrder?: number[]): RouteResult {
  const size = g.rows * g.cols, base = params.base ?? null;
  const mask = params.mask && params.mask.length === size ? params.mask : null;
  const relief = params.relief && params.relief.length === size ? params.relief : null;
  const inside = (k: number): boolean => !mask || mask[k] === 1;
  const byColor = new Map<number, Cells>();
  if (base) { const b: Cells = new Map(); for (let k = 0; k < size; k++) if (inside(k)) b.set(k, { stitch: base.stitch, color: base.color }); byColor.set(base.color, b); }
  const over: Cells = new Map(); // i punti col filo della base sopra una base che non è a croce: due punti nella stessa cella
  for (const [k, m] of cells) {
    if (!inside(k)) continue;
    if (base && m.color === base.color) { if (base.stitch !== 'cross' && (m.stitch === 'cross' || isHalfStitch(m.stitch))) over.set(k, m); continue; }
    if (!byColor.has(m.color)) byColor.set(m.color, new Map());
    byColor.get(m.color)!.set(k, m);
  }
  const order = colorOrder ?? [...byColor.keys()].sort((a, b) => (base ? (b === base.color ? 1 : 0) - (a === base.color ? 1 : 0) : 0) || a - b);
  const hasX = (m: Cells | undefined): boolean => !!m && [...m.values()].some((x) => x.stitch === 'cross');
  const isX = (c: number): boolean => !!byColor.get(c) && allCrosses(byColor.get(c)!.values());
  const isMixed = (c: number): boolean => !isX(c) && (hasX(byColor.get(c)) || (base?.color === c && hasX(over)));
  if (!order.some((c) => isX(c) || isMixed(c))) return routeThreads(g, cells, params, colorOrder);
  // i fili senza croci si calcolano sul disegno intero, come sempre; quelli con le croci si sostituiscono
  const rest = order.filter((c) => byColor.get(c) && !isX(c) && !isMixed(c));
  const old = rest.length ? routeThreads(g, cells, params, colorOrder) : null;
  const metrics: RouteMetrics = { legs: 0, hiddenMm: 0, verticalMm: 0, retraceMm: 0, visibleMm: 0, jumps: 0, jumpMm: 0, maxExtra: old?.metrics.maxExtra ?? 0 };
  const colors: ColorRoute[] = [];
  const groups = params.groups ?? [];
  const rank = (k: number): number => {
    const gi = groups.length ? groupOfCell(g, Math.floor(k / g.cols), k % g.cols, groups) : -1;
    if (gi >= 0) return gi;
    const pc = params.pieceOf?.[k] ?? 0;
    return groups.length + (pc > 0 ? pc : 1e9);
  };
  order.forEach((color, n) => {
    const own = byColor.get(color);
    if (!own?.size) return;
    let route: ColorRoute | null;
    const later = order.slice(n + 1).flatMap((c) => (byColor.get(c) ? [byColor.get(c)!] : []));
    if (params.cover) later.push(params.cover);
    if (isMixed(color)) {
      const isBase = base?.color === color;
      route = mixedThread(g, color, own, isBase ? over : null, later, { ...params, base: isBase ? base : null }, isBase || params.blocks === false ? null : rank, { mask, relief });
      for (const m of [...own.values(), ...(isBase ? over.values() : [])]) metrics.legs += m.stitch === 'down' || m.stitch === 'up' ? 1 : 2;
    } else if (isX(color)) {
      route = routeCroci(g, {
        color, cells: [...own.keys()], topLeg: params.topLeg, passes: Math.max(1, Math.round(params.passesByColor?.[color] ?? params.repetitions)),
        later, sewn: params.sewn, rank: params.blocks === false || (base && color === base.color) ? undefined : rank, mask, relief, noVisible: params.noVisible === true, jumpMm: params.jumpMm,
        costs: { ...DEFAULT_COSTS, ...(params.costs ?? {}) }, startAt: params.startAt?.[color], endAt: params.endAt?.[color], topDown: base?.color === color, cuts: params.cuts,
      });
      metrics.legs += 2 * own.size;
    } else {
      route = old!.colors.find((x) => x.color === color) ?? null;
      metrics.legs += [...own.values()].reduce((t, m) => t + (m.stitch === 'down' || m.stitch === 'up' ? 1 : 2), 0);
    }
    if (!route) return;
    colors.push(route);
    for (const sg of route.segs) {
      if (sg.kind === 'stitch') continue;
      const [p, q] = segmentPoints(g, sg.from, sg.to), mm = Math.hypot(q.x - p.x, q.y - p.y);
      if (sg.kind === 'jump') { metrics.jumps++; metrics.jumpMm += mm; } else metrics[`${sg.kind}Mm` as 'hiddenMm'] += mm;
    }
  });
  return { colors, metrics };
}

/** I punti di un pezzo divisi in croci e resto. */
function splitCross(cells: Iterable<[number, CellMark]>): { rest: Cells; cross: Cells } {
  const o = { rest: new Map() as Cells, cross: new Map() as Cells };
  for (const [k, m] of cells) (m.stitch === 'cross' ? o.cross : o.rest).set(k, m);
  return o;
}

/**
 * I pezzi di un filo misto, nell'ordine in cui si cuciono: i pezzi staccati senza croci tutti insieme (l'ordine lo sceglie il
 * motore), poi uno alla volta quelli con croci e altri punti, dal più vicino, poi quelli di sole croci tutti insieme.
 */
function mixedPieces(g: GridSpec, cells: Cells): Array<{ rest: Cells; cross: Cells }> {
  const seen = new Set<number>(), plain: Cells = new Map(), only: Cells = new Map(), both: Array<Array<[number, CellMark]>> = [];
  for (const k0 of [...cells.keys()].sort((a, b) => a - b)) {
    if (seen.has(k0)) continue;
    const q = [k0]; seen.add(k0);
    for (let i = 0; i < q.length; i++) {
      const r = Math.floor(q[i] / g.cols), c = q[i] % g.cols;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const k = (r + dr) * g.cols + c + dc;
        if (c + dc >= 0 && c + dc < g.cols && cells.has(k) && !seen.has(k)) { seen.add(k); q.push(k); }
      }
    }
    const x = q.filter((k) => cells.get(k)!.stitch === 'cross').length;
    if (x && x < q.length) both.push(q.map((k) => [k, cells.get(k)!])); else for (const k of q) (x ? only : plain).set(k, cells.get(k)!);
  }
  const out = plain.size ? [splitCross(plain)] : [];
  // tantissimi pezzetti sparsi: uno alla volta ci vorrebbe troppo tempo, si fanno insieme
  if (both.length > MAX_MIXED_PIECES) out.push(splitCross(both.flat()));
  else {
    const mid = both.map((q) => { let r = 0, c = 0; for (const [k] of q) { r += Math.floor(k / g.cols); c += k % g.cols; } return { x: (c / q.length) * g.cellW, y: (r / q.length) * rowPitch(g) }; });
    const todo = new Set(both.keys());
    for (let at = 0; todo.size;) { out.push(splitCross(both[at])); todo.delete(at); let best = -1, d = Infinity; for (const j of todo) { const e = Math.hypot(mid[j].x - mid[at].x, mid[j].y - mid[at].y); if (e < d) { d = e; best = j; } } at = best; }
  }
  if (only.size) out.push(splitCross(only));
  return out;
}
const MAX_MIXED_PIECES = 60;

/** Da un vertice all'altro per mezze gambe, solo sotto le croci di `cover`; null se non ci si arriva entro `maxMm`. */
function underCrosses(g: GridSpec, cover: Cells, from: number, to: number, maxMm: number): RouteSeg[] | null {
  const W = latticeWidth(g), step = Math.hypot(g.cellW, g.cellH) / 2, back = new Map<number, number>([[from, from]]);
  let front = [from];
  for (let mm = step; front.length && !back.has(to) && mm <= maxMm; mm += step) {
    const next: number[] = [];
    const go = (a: number, b: number): void => { if (!back.has(b)) { back.set(b, a); next.push(b); } };
    for (const v of front) {
      const i = Math.floor(v / W), j = v - i * W;
      if (!Number.isInteger(v)) { // un centro: la sua cella sta nella riga sopra
        const c = (Math.floor(j) - 1) / 2;
        for (const q of [vertexIndex(g, i - 1, 2 * c), vertexIndex(g, i - 1, 2 * c + 2), vertexIndex(g, i, 2 * c), vertexIndex(g, i, 2 * c + 2)]) go(v, q);
      } else if (j % 2 === 0) for (const r of [i - 1, i]) for (const c of [j / 2 - 1, j / 2]) {
        if (r >= 0 && c >= 0 && r < g.rows && c < g.cols && cover.get(r * g.cols + c)?.stitch === 'cross') go(v, cellCentre(g, r, c));
      }
    }
    front = next;
  }
  if (!back.has(to)) return null;
  const out: RouteSeg[] = [];
  for (let v = to; v !== from; v = back.get(v)!) out.push({ kind: 'hidden', from: back.get(v)!, to: v });
  return out.reverse();
}

/**
 * UN FILO CON LE CROCI E ALTRI PUNTI (Lorenzo, 2026-12-29: bastava una V a pennello e tutto il filo tornava al modo di
 * prima). Prima gli altri punti, col motore di sempre: i loro passaggi si nascondono sotto le croci, che vengono dopo. Poi le
 * croci a X vere, da dove è arrivato il filo. Coi gruppi o i pezzi (`rank`) si finisce un gruppo prima di passare al
 * successivo, e così i pezzi staccati che hanno tutti e due (se no il filo fa due volte il giro). `over`: i punti col filo della base sopra la base (`own` è la base intera).
 */
function mixedThread(g: GridSpec, color: number, own: Cells, over: Cells | null, later: Cells[], params: RouteParams, rank: ((k: number) => number) | null, area: { mask: Uint8Array | null; relief: Uint8Array | null }): ColorRoute | null {
  const design = over ?? own, base = params.base ?? null;
  const parts = new Map<number, Cells>();
  for (const [k, m] of design) {
    const n = rank ? rank(k) : 0, p = parts.get(n);
    if (p) p.set(k, m); else parts.set(n, new Map([[k, m]]));
  }
  const list = [...parts].sort((a, b) => a[0] - b[0]).flatMap(([, p]) => (base ? [splitCross(p)] : mixedPieces(g, p)));
  const segs: RouteSeg[] = [], sewn: Cells = new Map(params.sewn ?? []);
  const cover: Cells = new Map();
  for (const l of [...later].reverse()) for (const [k, m] of l) cover.set(k, m);
  for (const p of list) for (const [k, m] of [...p.rest, ...p.cross]) cover.set(k, m);
  let at = params.startAt?.[color];
  /** Attacca un pezzo di percorso; se non comincia dove è finito quello prima, un salto. */
  const add = (r: ColorRoute | undefined | null): void => {
    if (!r?.segs.length) return;
    if (at !== undefined && r.segs[0].from !== at) segs.push({ kind: 'jump', from: at, to: r.segs[0].from });
    for (const sg of r.segs) segs.push(sg); // uno alla volta: con decine di migliaia di tratti la copia in blocco si rompe
    at = segs[segs.length - 1].to;
  };
  list.forEach((p, i) => {
    const last = i === list.length - 1, out = params.endAt?.[color];
    const end = (yes: boolean): Record<number, number> | undefined => (yes && out !== undefined ? { [color]: out } : undefined);
    for (const k of p.rest.keys()) cover.delete(k);
    if (p.rest.size || base) {
      const r = routeThreads(g, p.rest, {
        ...params, cover, sewn, groups: undefined, pieceOf: undefined, startAt: at !== undefined ? { [color]: at } : undefined, endAt: end(last && !p.cross.size),
      }).colors.find((x) => x.color === color);
      // le gambe di questo pezzo: chi ripassa su un punto cucito in un pezzo di prima è un ripasso, non un punto
      const legs = new Set<string>(), legKey = (a: number, b: number): string => Math.min(a, b) + '_' + Math.max(a, b);
      for (const [k, m] of p.rest) for (const l of stitchLegs(g, Math.floor(k / g.cols), k % g.cols, m.stitch, params.topLeg)) legs.add(legKey(l.a, l.b));
      // dove il motore di sempre salta, sotto le croci ancora da fare di solito si passa: dal centro si va ovunque
      if (r) add({ color, segs: r.segs.flatMap((sg) => {
        if (!base && sg.kind === 'stitch' && !legs.has(legKey(sg.from, sg.to))) return [{ ...sg, kind: 'retrace' as const }];
        if (sg.kind !== 'jump' || sg.trim) return [sg];
        const way = underCrosses(g, cover, sg.from, sg.to, params.jumpMm / ({ ...DEFAULT_COSTS, ...(params.costs ?? {}) }).hidden);
        if (!way) return [sg];
        return params.cuts?.some(([a, b]) => (a === sg.from && b === sg.to) || (a === sg.to && b === sg.from)) ? [{ ...sg, trim: true }] : way;
      }) });
    }
    for (const [k, m] of p.rest) sewn.set(k, m);
    if (!p.cross.size) return;
    for (const k of p.cross.keys()) cover.delete(k);
    add(routeCroci(g, {
      color, cells: [...p.cross.keys()], topLeg: params.topLeg, passes: Math.max(1, Math.round(params.passesByColor?.[color] ?? params.repetitions)),
      later: [cover], sewn, ...area, noVisible: params.noVisible === true, jumpMm: params.jumpMm, costs: { ...DEFAULT_COSTS, ...(params.costs ?? {}) },
      startAt: at, endAt: end(last)?.[color], cuts: params.cuts,
    }));
    for (const [k, m] of p.cross) sewn.set(k, m);
  });
  return segs.length ? { color, segs } : null;
}

function routeThreads(g: GridSpec, cells: Cells, params: RouteParams, colorOrder?: number[]): RouteResult {
  const fw = routeCellsOnce(g, cells, params, colorOrder, null);
  // con «mai in vista» (di base): coi passaggi in vista permessi un verticale sopra le proprie V non si conta in vista
  if (params.backward === false || !params.noVisible || params.fixedDirection) return fw;
  // i fili dove in avanti il filo passa in verticale sopra le V già cucite: per loro si prova all'indietro
  const bad = fw.colors.map((cr) => overSewnMm(g, cells, params.cover, fw.colors, cr));
  // (con passaggi o salti a mano, sempre: possono stare sulla strada all'indietro)
  const hand = !!(params.forced?.length || params.cuts?.length);
  const tryK = new Set(fw.colors.filter((cr, i) => (bad[i] > 0 || hand) && !(params.base && cr.color === params.base.color)).map((cr) => cr.color));
  if (!tryK.size) return fw;
  const bw = routeCellsOnce(g, cells, params, colorOrder, tryK);
  const colors = fw.colors.map((cr, i) => {
    const alt = bw.colors.find((x) => x.color === cr.color);
    if (!alt || !bw.reversed?.has(cr.color)) return cr;
    const a = fw.perColor![cr.color], b = bw.perColor![cr.color];
    // all'indietro solo se non aggiunge salti né filo in vista, e passa meno sopra le V già cucite
    // i passaggi e i salti fatti a mano valgono sulla strada dove sono stati disegnati: si tiene il verso dove ce ne sono di più
    const hf = handHits(params, cr), hb = handHits(params, alt);
    if (hf !== hb) return hb > hf ? alt : cr;
    const badB = overSewnMm(g, cells, params.cover, fw.colors.map((x) => (x.color === cr.color ? alt : x)), alt);
    return b.jumps <= a.jumps && b.visibleMm <= a.visibleMm + 0.01 && badB < bad[i] - 0.01 ? alt : cr;
  });
  if (colors.every((cr, i) => cr === fw.colors[i])) return fw;
  const metrics: RouteMetrics = { legs: fw.metrics.legs, hiddenMm: 0, verticalMm: 0, retraceMm: 0, visibleMm: 0, jumps: 0, jumpMm: 0, maxExtra: Math.max(fw.metrics.maxExtra, bw.metrics.maxExtra) };
  for (const cr of colors) {
    const m = (cr === fw.colors.find((x) => x.color === cr.color) ? fw : bw).perColor![cr.color];
    for (const key of ['hiddenMm', 'verticalMm', 'retraceMm', 'visibleMm', 'jumps', 'jumpMm'] as const) metrics[key] += m[key];
  }
  return { colors, metrics };
}

/** Quanti passaggi a mano (`forced`) e salti a mano (`cuts`) si ritrovano nel percorso del filo. */
function handHits(params: RouteParams, cr: ColorRoute): number {
  let n = 0;
  const pair = (s: RouteSeg, a: number, b: number) => (s.from === a && s.to === b) || (s.from === b && s.to === a);
  for (const f of params.forced ?? []) if (cr.segs.some((s) => s.kind !== 'stitch' && pair(s, f.from, f.via.length ? f.via[0] : f.to))) n++;
  for (const [a, b] of params.cuts ?? []) if (cr.segs.some((s) => s.kind === 'jump' && s.trim && pair(s, a, b))) n++;
  return n;
}

/**
 * Quanti mm di passaggio in verticale di `cr` corrono sopra V già cucite: nessuna V intorno (di questo filo) si cuce
 * dopo, né c'è una V di un filo che viene dopo (o che copre, `cover`). Il conto in ordine di tempo, sul percorso vero.
 */
export function overSewnMm(g: GridSpec, cells: Cells, cover: Cells | undefined, all: ColorRoute[], cr: ColorRoute): number {
  return overSewnOf(g, cells, cover, new Set(all.slice(all.indexOf(cr) + 1).map((x) => x.color)), cr.color, cr.segs);
}

function overSewnOf(g: GridSpec, cells: Cells, cover: Cells | undefined, after: Set<number>, color: number, segs: RouteSeg[]): number {
  const W = latticeWidth(g), C = g.cols, pitch = rowPitch(g);
  const isV = (m: { stitch: Stitch } | undefined) => !!m && (m.stitch === 'v' || isHalfStitch(m.stitch));
  const cr = { color, segs };
  // quando si cuce, per l'ultima volta, ogni cella di questo filo (indice del tratto)
  const last = new Map<number, number>();
  cr.segs.forEach((sg, n) => {
    if (sg.kind !== 'stitch' || isFreePoint(sg.from) || isFreePoint(sg.to)) return;
    const i = Math.min(Math.floor(sg.from / W), Math.floor(sg.to / W)), jj = Math.min(sg.from % W, sg.to % W);
    const c = Math.floor(jj / 2);
    if (c < C && cells.get(i * C + c)?.color === cr.color) last.set(i * C + c, n);
  });
  let mm = 0;
  cr.segs.forEach((sg, n) => {
    if (sg.kind !== 'vertical' || isFreePoint(sg.from) || isFreePoint(sg.to)) return;
    const i = Math.min(Math.floor(sg.from / W), Math.floor(sg.to / W)), j = sg.from % W;
    const around = (j % 2 === 1 ? [(j - 1) / 2] : [j / 2 - 1, j / 2]).filter((c) => c >= 0 && c < C);
    const later = (c: number) => {
      const k = i * C + c, m = cells.get(k), cv = cover?.get(k);
      if (isV(cv)) return true;
      if (!isV(m)) return false;
      return m!.color === cr.color ? (last.get(k) ?? -1) > n : after.has(m!.color);
    };
    if (around.length && !around.every(later)) mm += pitch;
  });
  return mm;
}

function routeCellsOnce(g: GridSpec, cells: Cells, params: RouteParams, colorOrder: number[] | undefined, backwardColors: Set<number> | null): RouteResult & { perColor?: Record<number, RouteMetrics>; reversed?: Set<number> } {
  const costs: TravelCosts = { ...DEFAULT_COSTS, ...(params.costs ?? {}) };
  const repsOf = (color: number) => Math.max(1, Math.round(params.passesByColor?.[color] ?? params.repetitions));
  const W = latticeWidth(g);            // vertici per riga: angoli e metà dei lati
  const JMAX = W - 1;                   // ultima mezza colonna
  const half = g.cellW / 2;

  // --- le gambe, e per ogni gamba le sue passate ---
  // Una gamba è una coppia di vertici del reticolo: mezza cella in orizzontale (le due gambe
  // della V) o una cella intera (croce, diagonale).
  const legs: LegState[] = [];
  const units: Unit[] = [];
  /** Tutte le passate sulla stessa V (o lungo la riga) per questo filo. */
  const perStitchOf = (color: number) => params.passOrder === 'stitch' || (params.passOrder === 'auto' && repsOf(color) % 2 === 1);
  const edgeKey = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  /**
   * coppia di vertici → gambe. Possono essere più d'una: una V del disegno ricamata sopra la V
   * della base usa le stesse diagonali.
   */
  const legAt = new Map<number, number[]>();
  /** vertice → gambe lunghe (cella intera) che lo toccano: sono tratti che il reticolo fine non ha. */
  const longAt = new Map<number, number[]>();
  /** cella → le sue gambe (per sapere cosa c'è intorno a un passaggio verticale). */
  const cellLegs = new Map<number, number[]>();
  // I punti da cucire: prima la base su ogni cella, poi il disegno (senza le celle del colore
  // della base, che sono già coperte).
  const base = params.base ?? null;
  const entries: Array<[number, { stitch: Stitch; color: number }]> = [];
  /** Una cella col filo della base che la base copre (tutte, salvo la croce sopra una base non a croce). */
  const coveredByBase = (m: { stitch: Stitch; color: number }) => !!base && m.color === base.color && !(m.stitch === 'cross' && base.stitch !== 'cross') && !isHalfStitch(m.stitch);
  const mask = params.mask && params.mask.length === g.rows * g.cols ? params.mask : null;
  const relief = params.relief && params.relief.length === g.rows * g.cols ? params.relief : null;
  if (base) for (let k = 0; k < g.rows * g.cols; k++) if (!mask || mask[k]) entries.push([k, { stitch: base.stitch, color: base.color }]);
  const nBase = entries.length; // le prime nBase voci sono la base
  for (const k of [...cells.keys()].sort((x, y) => x - y)) {
    if (mask && !mask[k]) continue;
    const m = cells.get(k)!;
    // col filo della base è coperta dalla base, salvo una croce sopra una base che non è a croce: si cuce,
    // sopra (Lorenzo, 2026-10-07: «sistemiamo il punto croce con il filo della base»). Solo la croce: una V
    // col filo della base sopra una base a croce, o la maglia dall'immagine con la base a un altro punto,
    // si cucirebbero due volte
    if (coveredByBase(m)) continue;
    entries.push([k, m]);
  }
  // le zone di ogni colore del disegno (un numero unico per tutta la griglia)
  const zoneOfCell = new Map<number, number>();
  /** Zona di un gruppo → la sua posizione nella lista dei gruppi (si cuciono in quest'ordine). */
  const zoneRank = new Map<number, number>();
  const groups = params.groups ?? [];
  /** Cella → gruppo (-1 = nessuno), per tenere i passaggi fuori dai gruppi già finiti. */
  const cellGroup = new Int16Array(g.rows * g.cols).fill(-1);
  if (groups.length) for (let rr = 0; rr < g.rows; rr++) for (let cc = 0; cc < g.cols; cc++) cellGroup[rr * g.cols + cc] = groupOfCell(g, rr, cc, groups);
  if (params.blocks !== false && (params.zones !== null || groups.length || params.pieceOf)) {
    let offset = 0;
    const colorsInDesign = [...new Set([...cells.values()].map((m) => m.color))].filter((c) => !(base && c === base.color));
    for (const col of colorsInDesign) {
      // prima i gruppi: ogni gruppo è una zona del colore; il resto al taglio automatico
      const free: Cells = new Map();
      const inGroup = new Map<number, number>();
      for (const [k, m] of cells) {
        if (m.color !== col) continue;
        const gi = groups.length ? groupOfCell(g, Math.floor(k / g.cols), k % g.cols, groups) : -1;
        if (gi >= 0) inGroup.set(k, gi); else free.set(k, m);
      }
      const used = [...new Set(inGroup.values())];
      for (const [k, gi] of inGroup) zoneOfCell.set(k, offset + used.indexOf(gi));
      used.forEach((gi, n) => zoneRank.set(offset + n, gi));
      offset += used.length;
      // i pezzi disegnati: in ordine di numero, dopo i gruppi (rango = gruppi + numero d'ordine)
      if (params.pieceOf) {
        const pieceCells = new Map<number, number>();
        for (const k of [...free.keys()]) { const pc = params.pieceOf[k] ?? 0; if (pc > 0) { pieceCells.set(k, pc); free.delete(k); } }
        const order = [...new Set(pieceCells.values())].sort((a, b) => a - b);
        for (const [k, pc] of pieceCells) zoneOfCell.set(k, offset + order.indexOf(pc));
        order.forEach((_, n) => zoneRank.set(offset + n, groups.length + n));
        offset += order.length;
      }
      if (params.zones === null) { for (const k of free.keys()) zoneOfCell.set(k, offset); offset++; continue; }
      const z = zonesOf(g, free, col, params.zones ?? {});
      let top = -1;
      for (const [k, v] of z) { zoneOfCell.set(k, offset + v); if (v > top) top = v; }
      offset += top + 1;
    }
  }
  const blockOfCell = new Map<number, number>();
  {
    let nb = 0;
    for (const [k0, m0] of cells) {
      if (blockOfCell.has(k0) || coveredByBase(m0)) continue;
      const stack = [k0];
      blockOfCell.set(k0, nb);
      while (stack.length) {
        const x = stack.pop()!;
        const rr = Math.floor(x / g.cols), cc = x - rr * g.cols;
        for (const [r2, c2] of [[rr - 1, cc], [rr + 1, cc], [rr, cc - 1], [rr, cc + 1]]) {
          if (r2 < 0 || c2 < 0 || r2 >= g.rows || c2 >= g.cols) continue;
          const y = r2 * g.cols + c2;
          if (blockOfCell.has(y) || cells.get(y)?.color !== m0.color || zoneOfCell.get(y) !== zoneOfCell.get(k0)) continue;
          if (coveredByBase(cells.get(y)!)) continue; // la base non fa blocco
          blockOfCell.set(y, nb);
          stack.push(y);
        }
      }
      nb++;
    }
  }
  // Tratti di riga: per il disegno, celle consecutive dello stesso colore; per la base, la riga
  // intera. Le estremità sono i quattro angoli esterni del tratto.
  const runOfCell = new Map<number, number>();
  const runEnds: Array<Set<number>> = [];
  const addRun = (row: number, c0: number, c1: number) => {
    runEnds.push(new Set([vertexIndex(g, row, 2 * c0), vertexIndex(g, row + 1, 2 * c0), vertexIndex(g, row, 2 * c1 + 2), vertexIndex(g, row + 1, 2 * c1 + 2)]));
    return runEnds.length - 1;
  };
  for (let row = 0; row < g.rows; row++) {
    let c = 0;
    while (c < g.cols) {
      const m0 = cells.get(row * g.cols + c);
      if (!m0 || coveredByBase(m0)) { c++; continue; }
      let c1 = c;
      while (c1 + 1 < g.cols) { const n = cells.get(row * g.cols + c1 + 1); if (!n || n.color !== m0.color || zoneOfCell.get(row * g.cols + c1 + 1) !== zoneOfCell.get(row * g.cols + c)) break; c1++; }
      const id = addRun(row, c, c1);
      for (let x = c; x <= c1; x++) runOfCell.set(row * g.cols + x, id);
      c = c1 + 1;
    }
  }
  const baseRun: number[] = [];
  if (base) for (let row = 0; row < g.rows; row++) baseRun.push(addRun(row, 0, g.cols - 1));
  // LE CROCI A FASI (Lorenzo, 2026-10-07: «i passaggi del punto croce devono passare sulle stanghette
  // della X, non possono andare in verticale, si vedrebbe»). Gli angoli delle celle stanno su due reti
  // (riga + colonna pari o dispari) e le due gambe di una X stanno una per rete: passando solo per
  // diagonali non si va da una rete all'altra, e il filo fa un passo di lato (verticale, sul bordo della
  // cella). Cucendo croce per croce lo faceva circa due volte per riga. Per blocco di croci, in tre fasi:
  // 0 le gambe sotto di una rete, 1 tutte le gambe dell'altra (sotto e sopra: le loro gambe sotto sono
  // della prima), 2 le gambe sopra rimaste. Dentro ogni fase il filo passa sulle stanghette (sotto
  // quelle da fare o sopra quelle fatte) e cambia rete solo due volte per blocco.
  const netOf = (v: number) => (Math.floor(v / W) + (v % W) / 2) % 2;
  /** Blocco → la rete delle gambe che si cuciono per prime (quella della gamba sotto della prima croce). */
  const firstNet = new Map<number, number>();
  /** Blocco · 3 + fase → unità di croce ancora da fare. */
  const phaseLeft = new Map<number, number>();
  let entryIndex = -1;
  for (const [k, m] of entries) {
    entryIndex++;
    const unit0 = units.length;
    const block = entryIndex < nBase ? -1 : (blockOfCell.get(k) ?? -2);
    const run = entryIndex < nBase ? baseRun[Math.floor(k / g.cols)] : (runOfCell.get(k) ?? -2);
    const zone = entryIndex < nBase ? -1 : (zoneOfCell.get(k) ?? -2);
    // un filo che ha già una passata sola è uguale dentro e fuori: lo scarico non cambia niente, neanche i passaggi
    const inRelief = !!relief && relief[k] === 1 && repsOf(m.color) > 1;
    const reps = inRelief ? 1 : repsOf(m.color);
    const r = Math.floor(k / g.cols), c = k - r * g.cols;
    const mine: number[] = [];
    let prev = -1;
    const isCross = m.stitch === 'cross';
    const perStitch = perStitchOf(m.color);
    // A METÀ GRIGLIA: i passaggi come per la V intera, sotto le V disegnate (Lorenzo, 2026-11-25: il filo forzato
    // a entrare e uscire dal centro della cella accanto spezzava i passaggi: «ripristina la gestione dei passaggi
    // come era all'inizio… i passaggi passano sotto le V disegnate come sempre»)
    for (const { a, b } of stitchLegs(g, r, c, m.stitch, params.topLeg)) {
      const id = legs.length;
      // nella croce la gamba sopra aspetta quella sotto; nella V le due gambe sono libere
      legs.push({ color: m.color, a, b, remaining: reps, extra: 0, prereq: isCross ? prev : -1, block, zone, run, ...(inRelief ? { relief: true } : {}) });
      const ek = edgeKey(a, b);
      const onEdge = legAt.get(ek);
      if (onEdge) onEdge.push(id); else legAt.set(ek, [id]);
      const ja = a % W, jb = b % W;
      if (Math.abs(ja - jb) === 2) for (const v of [a, b]) { const l = longAt.get(v); if (l) l.push(id); else longAt.set(v, [id]); }
      mine.push(id);
      // Direzione fissa: le passate vanno avanti e indietro (a→b, b→a, …) come nella vecchia app.
      if (!perStitch) for (let p = 0; p < reps; p++) units.push({ leg: id, fixedEntry: params.fixedDirection ? (p % 2 === 0 ? a : b) : -1, passes: 1, done: false });
      prev = id;
    }
    const inCell = cellLegs.get(k);
    if (inCell) inCell.push(...mine); else cellLegs.set(k, mine);
    if (perStitch) {
      // Tutte le passate sullo stesso punto: la V (e la Λ) è UNA unità, angolo → punta → angolo;
      // croce e diagonale una unità per gamba.
      if (m.stitch === 'v' || m.stitch === 'lambda' || isHalfStitch(m.stitch)) {
        const [l1, l2] = mine, L1 = legs[l1], L2 = legs[l2];
        units.push({ leg: l1, fixedEntry: params.fixedDirection ? L1.a : -1, passes: reps, pair: { leg2: l2, mid: L1.b, a: L1.a, b: L2.b }, done: false });
      } else {
        for (const id of mine) units.push({ leg: id, fixedEntry: params.fixedDirection ? legs[id].a : -1, passes: reps, done: false });
      }
    }
    if (base && entryIndex >= nBase && m.color === base.color) for (let u = unit0; u < units.length; u++) units[u].overBase = true;
    if (isCross && block >= 0 && mine.length === 2) {
      const net = netOf(legs[mine[0]].a);
      if (!firstNet.has(block)) firstNet.set(block, net);
      const first = net === firstNet.get(block);
      for (let u = unit0; u < units.length; u++) {
        const ph = units[u].leg === mine[0] ? (first ? 0 : 1) : (first ? 1 : 2);
        units[u].phase = ph;
        phaseLeft.set(block * 3 + ph, (phaseLeft.get(block * 3 + ph) ?? 0) + 1);
      }
    }
  }

  // le V dei fili cuciti dopo (`cover`): gambe che coprono, senza passate da fare
  const nSewn = legs.length;
  const fixedLegs: Array<[number, { stitch: Stitch; color: number }, boolean]> = [];
  if (params.cover) for (const [k, m] of params.cover) fixedLegs.push([k, m, false]);
  if (params.sewn) for (const [k, m] of params.sewn) fixedLegs.push([k, m, true]);
  for (const [k, m, before] of fixedLegs) {
    if ((mask && !mask[k]) || cells.has(k)) continue;
    const r = Math.floor(k / g.cols), c = k - r * g.cols, mine: number[] = [];
    for (const { a, b } of stitchLegs(g, r, c, m.stitch, params.topLeg)) {
      const id = legs.length;
      legs.push({ color: m.color, a, b, remaining: before ? 0 : 1, extra: 0, prereq: -1, block: -3, zone: -3, run: -3, cover: true, before });
      const ek = edgeKey(a, b);
      const onEdge = legAt.get(ek);
      if (onEdge) onEdge.push(id); else legAt.set(ek, [id]);
      if (Math.abs((a % W) - (b % W)) === 2) for (const v of [a, b]) { const l = longAt.get(v); if (l) l.push(id); else longAt.set(v, [id]); }
      mine.push(id);
    }
    const inCell = cellLegs.get(k);
    if (inCell) inCell.push(...mine); else cellLegs.set(k, mine);
  }

  const present = [...new Set(legs.slice(0, nSewn).map((l) => l.color))];
  // la base è sempre il primo ago: sta sotto a tutto
  const sorted = colorOrder ?? [...present].sort((x, y) => x - y);
  const order = (base ? [base.color, ...sorted.filter((c) => c !== base.color)] : sorted).filter((c) => present.includes(c));
  const rank = new Map<number, number>(order.map((c, i) => [c, i]));
  // i fili che coprono vengono dopo tutti quelli che si cuciono qui
  for (const l of legs.slice(nSewn)) if (!rank.has(l.color)) rank.set(l.color, order.length + l.color);

  const metrics: RouteMetrics = { legs: nSewn, hiddenMm: 0, verticalMm: 0, retraceMm: 0, visibleMm: 0, jumps: 0, jumpMm: 0, maxExtra: 0 };
  const colors: ColorRoute[] = [];

  // --- stato del Dijkstra, riusato ---
  const V = vertexCount(g);
  const dist = new Float64Array(V).fill(Infinity);
  const prevV = new Int32Array(V).fill(-1);
  const touched: number[] = [];
  const heap = new MinHeap();

  /**
   * Il costo per mm e la classe di un tratto lungo una diagonale, per il colore `k`: nel vuoto se
   * non c'è nessuna gamba, altrimenti la migliore fra quelle che ci stanno (basta che UNA la copra).
   */
  /**
   * La gamba di questo filo si cuce DOPO, nel ricamo vero? In avanti: se resta da fare. All'indietro (`backNow`, vedi
   * `backward`): se all'indietro è già fatta, perché il percorso si rovescia alla fine.
   */
  let backNow = false;
  const ownLater = (leg: LegState) => (leg.cover ? !leg.before : backNow ? leg.remaining === 0 : leg.remaining > 0);
  const legClass = (ids: number[] | undefined, k: number): { w: number; kind: SegKind } => {
    if (!ids || !ids.length) return { w: costs.open, kind: 'visible' };
    let best = oneLegClass(ids[0], k);
    for (let q = 1; q < ids.length; q++) { const c = oneLegClass(ids[q], k); if (c.w < best.w) best = c; }
    return best;
  };
  const oneLegClass = (id: number, k: number): { w: number; kind: SegKind } => {
    const leg = legs[id];
    const more = leg.extra > 0 ? costs.extra * leg.extra : 1;
    // in un'area di scarico ripassare una V già cucita è una passata in più: costa come il filo in vista sopra un altro colore
    if (leg.color === k) return ownLater(leg) ? { w: costs.hidden * more, kind: 'hidden' } : { w: (leg.relief ? costs.over : costs.retrace) * more, kind: 'retrace' };
    return (rank.get(leg.color) ?? 0) > (rank.get(k) ?? 0)
      ? { w: costs.hidden * more, kind: 'hidden' }
      : { w: costs.over, kind: 'visible' };
  };

  const pitch = g.cellH * (1 - Math.min(90, Math.max(0, g.overlapPct ?? 0)) / 100);
  /**
   * Il tratto verticale dal vertice (i, j) a (i+1, j) sta nella riga i: a metà cella (j dispari)
   * passa al centro della cella (la punta della V), sull'angolo (j pari) fra le due celle vicine.
   * Se lì c'è un punto di un colore già cucito, il filo ci passerebbe sopra e si vede; se è tutto
   * vuoto, è un filo nel vuoto.
   */
  const verticalClass = (i: number, j: number, k: number): { w: number; kind: SegKind } => {
    // Con la base, sotto ogni cella c'è un punto già cucito: il verticale si vede solo se intorno
    // NON c'è nessun punto di questo filo o di uno che viene dopo (che lo copre o lo accompagna).
    // PRIMA IL PASSAGGIO, POI LE V (Lorenzo, 2026-11-27: «a volte i passaggi passano lateralmente alle V… rischia di
    // vedersi, soprattutto se viene fatto dopo che le V sotto sono state realizzate… i passaggi vengano fatti prima e
    // le V sempre dopo. Niente passaggio in verticale sopra le V, altrimenti conviene replicare il punto delle V»): il
    // verticale è nascosto solo sotto V che si cuciono DOPO (di questo filo, ancora da fare, o di un filo che viene
    // dopo); sopra una V già cucita, anche dello stesso filo, è in vista, e la strada buona è ripassare le gambe della
    // V. Sul lato della cella le V devono venire dopo da tutte e due le parti: con una già cucita il filo le corre accanto
    let covered = true, mineOrLater = false, earlier = false;
    const around = (j % 2 === 1 ? [(j - 1) / 2] : [j / 2 - 1, j / 2]).filter((c) => c >= 0 && c < g.cols);
    for (const c of around) {
      let later = false;
      for (const id of cellLegs.get(i * g.cols + c) ?? []) {
        const leg = legs[id];
        // copre il verticale solo una V (gambe di mezza cella): la croce e la diagonale no, il filo
        // attraverserebbe la X e si vedrebbe (Lorenzo, 2026-10-07: «i passaggi del punto croce devono
        // passare sulle stanghette della X, non possono andare in verticale»)
        if (Math.abs((leg.a % W) - (leg.b % W)) !== 1) continue;
        const mine = leg.color === k;
        if (mine || (rank.get(leg.color) ?? 0) > (rank.get(k) ?? 0)) mineOrLater = true; else earlier = true;
        if (mine ? ownLater(leg) : (rank.get(leg.color) ?? 0) > (rank.get(k) ?? 0)) later = true;
      }
      if (!later) covered = false;
    }
    if (!mineOrLater) return earlier ? { w: costs.over, kind: 'visible' } : { w: costs.open, kind: 'visible' };
    // Con «mai in vista» (`noVisible`, di base): sopra V già cucite costa come un passaggio in vista, ma resta una strada
    // (in un disegno di sole V per scendere di riga a volte non c'è altro). Coi passaggi in vista permessi resta come
    // prima: lì un verticale sopra le proprie V costa meno del filo in vista sul bianco (misurato: 17 mm di verticali
    // contro 11 mm in vista)
    if (!covered && params.noVisible) return { w: costs.over, kind: 'vertical' };
    return { w: j % 2 === 1 ? costs.vertical : costs.verticalSide, kind: 'vertical' };
  };

  const shortDiag = Math.hypot(half, g.cellH), longDiag = Math.hypot(g.cellW, g.cellH);

  /** I vicini di `v` nel reticolo, col costo del tratto. */
  const noVisible = !!params.noVisible;
  const forEachNeighbour = (v: number, k: number, fn0: (w: number, cost: number) => void): void => {
    const i = Math.floor(v / W), j = v - i * W;
    // un tratto in vista, con `noVisible`, non è una strada
    const fn = (w: number, len: number, cl: { w: number; kind: SegKind }) => { if (!(noVisible && cl.kind === 'visible')) fn0(w, len * cl.w); };
    // orizzontali (da evitare: sul bordo della cella, in vista) e verticali (vertice-vertice)
    if (!noVisible && j > 0) fn0(v - 1, half * costs.border);
    if (!noVisible && j < JMAX) fn0(v + 1, half * costs.border);
    if (i > 0) fn(v - W, pitch, verticalClass(i - 1, j, k));
    if (i < g.rows) fn(v + W, pitch, verticalClass(i, j, k));
    // diagonali di mezza cella (le gambe della V, o un filo storto nel vuoto)
    if (i < g.rows && j < JMAX) fn(v + W + 1, shortDiag, legClass(legAt.get(edgeKey(v, v + W + 1)), k));
    if (i > 0 && j > 0) fn(v - W - 1, shortDiag, legClass(legAt.get(edgeKey(v, v - W - 1)), k));
    if (i < g.rows && j > 0) fn(v + W - 1, shortDiag, legClass(legAt.get(edgeKey(v, v + W - 1)), k));
    if (i > 0 && j < JMAX) fn(v - W + 1, shortDiag, legClass(legAt.get(edgeKey(v, v - W + 1)), k));
    // diagonali di cella intera: solo dove c'è una gamba (croce, diagonale)
    for (const id of longAt.get(v) ?? []) {
      const l = legs[id];
      fn(l.a === v ? l.b : l.a, longDiag, legClass(legAt.get(edgeKey(l.a, l.b)), k));
    }
  };

  /** La classe e la lunghezza di un singolo tratto fra due vertici (per il disegno e le misure). */
  const edgeKind = (v: number, w: number, k: number): { kind: SegKind; mm: number } => {
    const i1 = Math.floor(v / W), j1 = v - i1 * W, i2 = Math.floor(w / W), j2 = w - i2 * W;
    if (i1 === i2) return { kind: 'visible', mm: half * Math.abs(j2 - j1) };
    if (j1 === j2) return { kind: verticalClass(Math.min(i1, i2), j1, k).kind, mm: pitch };
    return { kind: legClass(legAt.get(edgeKey(v, w)), k).kind, mm: Math.hypot(half * Math.abs(j2 - j1), g.cellH) };
  };

  /** Segna il passaggio in più sulla gamba fra due vertici, se ce n'è una. */
  const markExtra = (v: number, w: number) => {
    for (const id of legAt.get(edgeKey(v, w)) ?? []) legs[id].extra++;
  };

  const pt = (v: number) => {
    if (isFreePoint(v)) { const c = freeCoords(g, v); return { x: c.j * half, y: c.i * g.cellH }; } // un pallino libero
    const i = Math.floor(v / W); return { x: (v - i * W) * half, y: i * g.cellH };
  };
  /** Un tratto dritto fra due vertici qualunque (i passaggi a mano): la sua lunghezza, mm, come la cuce il DST. */
  const straightMm = (a: number, b: number) => { const [p, q] = segmentPoints(g, a, b); return Math.hypot(q.x - p.x, q.y - p.y); };
  /**
   * Nascosto o in vista, un tratto dritto: nascosto se ogni cella che attraversa ha un punto ancora da cucire (di questo
   * filo) o di un filo che viene dopo, che lo copre; altrimenti in vista.
   */
  const straightKind = (a: number, b: number, k: number): SegKind => {
    const pa = pt(a), pb = pt(b);
    const n = Math.max(1, Math.ceil(Math.hypot(pb.x - pa.x, pb.y - pa.y) / (half / 2)));
    for (let s = 1; s < n; s++) {
      const x = pa.x + ((pb.x - pa.x) * s) / n, y = pa.y + ((pb.y - pa.y) * s) / n;
      const c = Math.min(g.cols - 1, Math.max(0, Math.floor(x / g.cellW))), r = Math.min(g.rows - 1, Math.max(0, Math.floor(y / g.cellH)));
      const ids = cellLegs.get(r * g.cols + c);
      const covered = !!ids && ids.some((id) => (legs[id].color === k ? ownLater(legs[id]) : (rank.get(legs[id].color) ?? -1) > (rank.get(k) ?? 0)));
      if (!covered) return 'visible';
    }
    return 'hidden';
  };
  /** Le unità della base ancora da fare: i punti col filo della base sopra la base aspettano. */
  let baseLeft = 0;
  for (const u of units) if (legs[u.leg].block === -1) baseLeft++;
  const available = (id: number) => {
    const u = units[id];
    if (u.done) return false;
    if (u.overBase && baseLeft > 0) return false;
    if (u.phase) { const b = legs[u.leg].block; for (let q = 0; q < u.phase; q++) if ((phaseLeft.get(b * 3 + q) ?? 0) > 0) return false; }
    const pre = legs[u.leg].prereq;
    return pre < 0 || legs[pre].remaining === 0;
  };
  /** I due capi da cui si entra in un'unità (della V: gli angoli liberi, non la punta). */
  const endsOf = (id: number): [number, number] => {
    const u = units[id];
    return u.pair ? [u.pair.a, u.pair.b] : [legs[u.leg].a, legs[u.leg].b];
  };
  const entriesOf = (id: number) => {
    const u = units[id];
    return u.fixedEntry >= 0 ? [u.fixedEntry] : endsOf(id);
  };
  /** Con un numero dispari di passate si esce dall'altro capo, con uno pari da dove si è entrati. */
  const exitOf = (id: number, entry: number) => {
    const [a, b] = endsOf(id);
    if (units[id].passes % 2 === 0) return entry;
    return entry === a ? b : a;
  };
  const topLeft = (id: number) => Math.min(...endsOf(id));

  /** Il passaggio fra due vertici: i suoi tratti, la lunghezza e il filo in vista (mm). null = nessuna strada. */
  const travelPath = (a: number, b: number, k: number): { segs: RouteSeg[]; mm: number; vis: number } | null => {
    if (a === b) return { segs: [], mm: 0, vis: 0 };
    const p = shortestPath(a, b, k);
    if (!p) return null;
    const out: RouteSeg[] = [];
    let from = a, mm = 0, vis = 0;
    for (const v of p) { const e = edgeKind(from, v, k); out.push({ kind: e.kind, from, to: v }); mm += e.mm; if (e.kind === 'visible') vis += e.mm; from = v; }
    return { segs: out, mm, vis };
  };
  // il passaggio più CORTO fra due vertici (non il più economico), senza filo in vista se c'è un'altra strada: A*
  // in mm, il filo in vista pesa 200 volte; per la rilettura del percorso, che misura proprio i mm di passaggio
  const dist2 = new Float64Array(V).fill(Infinity), prev2 = new Int32Array(V).fill(-1), touched2: number[] = [], heap2 = new MinHeap();
  const shortPath = (a: number, b: number, k: number): { segs: RouteSeg[]; mm: number; vis: number } | null => {
    if (a === b) return { segs: [], mm: 0, vis: 0 };
    for (const t of touched2) { dist2[t] = Infinity; prev2[t] = -1; }
    touched2.length = 0; heap2.clear();
    const pb = pt(b), hh = (v: number) => { const p = pt(v); return Math.hypot(p.x - pb.x, p.y - pb.y); };
    dist2[a] = 0; touched2.push(a); heap2.push(hh(a), a);
    // oltre questo (mm) non si cerca: un giro così lungo non serve a nessuno spostamento
    const bound = 2.5 * hh(a) + 40;
    let found = false;
    while (heap2.size) {
      if (heap2.peekD() > bound) break;
      const v = heap2.pop();
      if (v === b) { found = true; break; }
      const dv = dist2[v];
      forEachNeighbour(v, k, (w) => {
        const e = edgeKind(v, w, k);
        const nd = dv + (e.kind === 'visible' ? e.mm * 200 : e.mm);
        if (nd < dist2[w]) { if (dist2[w] === Infinity) touched2.push(w); dist2[w] = nd; prev2[w] = v; heap2.push(nd + hh(w), w); }
      });
    }
    if (!found) return null;
    const p: number[] = []; for (let v = b; v !== a && v >= 0; v = prev2[v]) p.push(v); p.reverse();
    const out: RouteSeg[] = []; let from = a, mm = 0, vis = 0;
    for (const v of p) { const e = edgeKind(from, v, k); out.push({ kind: e.kind, from, to: v }); mm += e.mm; if (e.kind === 'visible') vis += e.mm; from = v; }
    return { segs: out, mm, vis };
  };
  const segMm = (s: RouteSeg) => { if (s.kind === 'jump') return 0; const [p, q] = segmentPoints(g, s.from, s.to); return Math.hypot(q.x - p.x, q.y - p.y); };
  /** Vedi «I PEZZI ANDATI A PRENDERE» qui sotto, nel giro dei fili. */
  const relocateDetours = (segs: RouteSeg[], k: number): void => {
    if (params.fixedDirection) return;
    // i gruppi di punti (in ordine) e i passaggi fra l'uno e l'altro
    type Grp = { body: RouteSeg[] };
    const grps: Grp[] = [];
    const between: RouteSeg[][] = []; // between[i] = il passaggio dopo il gruppo i (fino al gruppo i+1)
    const head: RouteSeg[] = [];
    let i = 0;
    while (i < segs.length && segs[i].kind !== 'stitch') head.push(segs[i++]);
    while (i < segs.length) {
      let j = i; while (j < segs.length && segs[j].kind === 'stitch') j++;
      grps.push({ body: segs.slice(i, j) });
      let a = j; while (a < segs.length && segs[a].kind !== 'stitch') a++;
      between.push(segs.slice(j, a));
      i = a;
    }
    const n = grps.length;
    if (n < 3) return;
    // solo i gruppi di V e mezze diagonali (niente croci: hanno un ordine fra le gambe)
    const movable = grps.map((gp) => gp.body.every((s) => Math.abs((s.from % W) - (s.to % W)) === 1));
    const st = (gp: Grp) => gp.body[0].from, en = (gp: Grp) => gp.body[gp.body.length - 1].to;
    const flip = (gp: Grp): Grp => ({ body: [...gp.body].reverse().map((s) => ({ ...s, from: s.to, to: s.from })) });
    const hasJump = (t: RouteSeg[]) => t.some((s) => s.kind === 'jump');
    const lenOf = (t: RouteSeg[]) => { let mm = 0, vis = 0; for (const s of t) { const m = segMm(s); mm += m; if (s.kind === 'visible') vis += m; } return { mm, vis }; };
    const cache = new Map<string, { segs: RouteSeg[]; mm: number; vis: number } | null>();
    const path = (a: number, b: number) => { const key = a + ':' + b; if (!cache.has(key)) cache.set(key, shortPath(a, b, k)); return cache.get(key)!; };
    const pt2 = (v: number) => { const ii = Math.floor(v / W); return { x: (v - ii * W) * (g.cellW / 2), y: ii * g.cellH }; };
    const eu = (a: number, b: number) => { const p = pt2(a), q = pt2(b); return Math.hypot(p.x - q.x, p.y - q.y); };
    // L'OR-OPT: una catena di 1..maxChain gruppi si toglie dal suo posto (prima e dopo si ricollegano) e si
    // inserisce fra due gruppi vicini a lei, anche al rovescio. Si tiene se il filo dei passaggi si accorcia
    // (almeno 5 mm) e non aumenta quello in vista. Le distanze in linea d'aria scartano i tentativi inutili.
    const maxChain = params.relocateMax ?? 8, near = params.relocateMm ?? 40;
    const t0 = Date.now(), budget = params.relocateMs ?? 2500;
    let improved = true;
    let order = grps.map((_, q) => q); // l'ordine corrente dei gruppi (indici in grps), e per ognuno il verso
    let rev = grps.map(() => false);
    const g_ = (q: number) => (rev[q] ? flip(grps[q]) : grps[q]);
    // il passaggio corrente fra la posizione p e p+1 (ricalcolato se cambiato)
    const link = new Map<string, { segs: RouteSeg[]; mm: number; vis: number }>();
    for (let p = 0; p + 1 < n; p++) link.set(order[p] + '>' + order[p + 1], { segs: between[order[p]], ...lenOf(between[order[p]]) });
    // per i conti sempre il passaggio più corto (così ogni spostamento accorcia davvero e non si gira in tondo);
    // nella lista finale, dove due gruppi restano vicini come prima, il passaggio di prima
    // senza una strada corta: il passaggio di prima, se i due gruppi erano vicini così; altrimenti niente (nei conti
    // lo spostamento non si fa; nella lista finale il passaggio più economico del motore)
    const linkOf = (a: number, b: number) => {
      const l = !rev[a] && !rev[b] ? link.get(a + '>' + b) : undefined;
      if (l && hasJump(l.segs)) return l;
      return path(en(g_(a)), st(g_(b))) ?? l ?? null;
    };
    const linkOut = (a: number, b: number) => linkOf(a, b) ?? travelPath(en(g_(a)), st(g_(b)), k);
    // dove finiscono i gruppi, a caselle di 10 mm: i posti dove inserire una catena si cercano lì vicino
    const CELL = 10;
    let posOf: number[] = [], bucket = new Map<number, number[]>();
    const keyOf = (v: number) => { const p0 = pt2(v); return Math.floor(p0.x / CELL) * 100000 + Math.floor(p0.y / CELL); };
    const reindex = () => {
      posOf = []; bucket = new Map();
      order.forEach((q, p0) => { posOf[q] = p0; const kk = keyOf(en(g_(q))); const l = bucket.get(kk); if (l) l.push(q); else bucket.set(kk, [q]); });
    };
    const around = (v: number, r: number): number[] => {
      const p0 = pt2(v), out: number[] = [], rc = Math.ceil(r / CELL), bx = Math.floor(p0.x / CELL), by = Math.floor(p0.y / CELL);
      for (let dx = -rc; dx <= rc; dx++) for (let dy = -rc; dy <= rc; dy++) for (const q of bucket.get((bx + dx) * 100000 + by + dy) ?? []) out.push(posOf[q]);
      return out;
    };
    reindex();
    // la lista dei punti, ricostruita dall'ordine corrente
    const build = (): RouteSeg[] => {
      const out: RouteSeg[] = [...head];
      for (let p = 0; p < order.length; p++) {
        const q = order[p];
        for (const sg of g_(q).body) out.push(sg);
        if (p + 1 < order.length) { const l = linkOut(q, order[p + 1]); if (l) for (const sg of l.segs) out.push(sg); else out.push({ kind: 'jump', from: en(g_(q)), to: st(g_(order[p + 1])) }); }
        else for (const sg of between[q].filter(() => !rev[q] && q === grps.length - 1)) out.push(sg);
      }
      return out;
    };
    while (improved && Date.now() - t0 < budget) {
      improved = false;
      for (let p = 1; p + 1 < order.length && Date.now() - t0 < budget; p++) {
        for (let L = 1; L <= maxChain && p + L < order.length; L++) {
          const chain = order.slice(p, p + L);
          if (!chain.every((q) => movable[q])) break;
          const before = linkOf(order[p - 1], order[p]), after = linkOf(order[p + L - 1], order[p + L]);
          if (!before || !after || hasJump(before.segs) || hasJump(after.segs)) continue;
          if (before.mm + after.mm < near) continue; // vicino a dove sta: niente da guadagnare
          const bridge = linkOf(order[p - 1], order[p + L]);
          if (!bridge || hasJump(bridge.segs)) continue;
          const remGain = before.mm + after.mm - bridge.mm, remVis = before.vis + after.vis - bridge.vis;
          if (remGain < 5) continue;
          const cs0 = st(g_(chain[0])), ce0 = en(g_(chain[L - 1]));
          let best: { at: number; flipped: boolean; add: number; vis: number } | null = null;
          const R0 = Math.min(remGain, 80);
          const cand = new Set([...around(cs0, R0), ...around(ce0, R0)]);
          for (const q of cand) {
            if (q + 1 >= order.length || (q >= p - 1 && q <= p + L - 1)) continue;
            const a = order[q], b = order[q + 1];
            const ea = en(g_(a)), sb = st(g_(b));
            for (const fl of [false, true]) {
              const s0 = fl ? ce0 : cs0, e0 = fl ? cs0 : ce0;
              if (eu(ea, s0) + eu(e0, sb) - eu(ea, sb) >= remGain - 5) continue; // in linea d'aria già non conviene
              const cur = linkOf(a, b); if (!cur || hasJump(cur.segs)) continue;
              const x = path(ea, s0), y = path(e0, sb); if (!x || !y) continue;
              const add = x.mm + y.mm - cur.mm, vis = x.vis + y.vis - cur.vis;
              if (remGain - add >= 5 && vis <= remVis + 0.01 && (!best || add < best.add)) best = { at: q, flipped: fl, add, vis };
            }
          }
          if (!best) continue;
          // lo spostamento
          const moved = best.flipped ? [...chain].reverse() : chain;
          if (best.flipped) for (const q of chain) rev[q] = !rev[q];
          const rest = [...order.slice(0, p), ...order.slice(p + L)];
          const at = best.at < p ? best.at : best.at - L;
          order = [...rest.slice(0, at + 1), ...moved, ...rest.slice(at + 1)];
          reindex();
          improved = true;
          break;
        }
      }
    }
    const out = build();
    // le misure dei passaggi: via le vecchie, dentro le nuove
    const tally = (list: RouteSeg[], sign: number) => { for (const t of list) { const mm = segMm(t) * sign; if (t.kind === 'hidden') metrics.hiddenMm += mm; else if (t.kind === 'vertical') metrics.verticalMm += mm; else if (t.kind === 'retrace') metrics.retraceMm += mm; else if (t.kind === 'visible') metrics.visibleMm += mm; } };
    tally(segs, -1); tally(out, 1);
    segs.length = 0;
    for (const s of out) segs.push(s);
  };

  /** Vedi «IL NUMERO GIUSTO DI PASSATE» qui sotto, nel giro dei fili. */
  /** Le passate di una gamba di questo filo: una sola in un'area di scarico (RouteParams.relief), altrimenti quelle del filo. */
  const passesAt = (key: number, k: number): number => (relief && legAt.get(key)?.some((id) => legs[id].color === k && legs[id].relief) ? 1 : repsOf(k));
  const trimExtraPasses = (segs: RouteSeg[], k: number): void => {
    const onLeg = (x: RouteSeg) => (x.kind === 'stitch' || x.kind === 'retrace') && Math.abs((x.from % W) - (x.to % W)) === 1 && Math.floor(x.from / W) !== Math.floor(x.to / W);
    const key = (x: RouteSeg) => (x.from < x.to ? x.from * 4194304 + x.to : x.to * 4194304 + x.from);
    const count = new Map<number, number>();
    for (const x of segs) if (onLeg(x)) count.set(key(x), (count.get(key(x)) ?? 0) + 1);
    const out: RouteSeg[] = [];
    for (const x of segs) {
      const y = out[out.length - 1];
      if (y && onLeg(x) && onLeg(y) && y.from === x.to && y.to === x.from && (count.get(key(x)) ?? 0) >= passesAt(key(x), k) + 2) {
        out.pop();
        count.set(key(x), count.get(key(x))! - 2);
        for (const z of [x, y]) if (z.kind === 'retrace') { const [p, q] = segmentPoints(g, z.from, z.to); metrics.retraceMm -= Math.hypot(q.x - p.x, q.y - p.y); }
        continue;
      }
      out.push(x);
    }
    if (out.length !== segs.length) { segs.length = 0; for (const x of out) segs.push(x); }
    // tolti i va-e-torna, su una gamba poteva restare solo il ripasso (il punto era fra quelli tolti): si rinomina
    relabelPasses(segs, k);
  };

  /**
   * I NOMI DEI TRATTI DOPO IL ROVESCIO (Lorenzo, 2026-11-30: «in alcune parti mancano parti delle V come se non sono
   * state riportate su Stilista, ma sul tool ci sono»). Togliendo un va-e-torna in più (`trimExtraPasses`) poteva andar
   * via proprio il passaggio nominato «stitch», e sulla gamba restava solo «retrace» (anche all'indietro, dove i nomi si
   * danno nel tempo rovescio). Chi taglia il percorso dopo l'ultimo punto o prima del primo (la fascia del modulo finisce
   * all'ultimo «stitch», `trimLongTravel` toglie i passaggi ai capi) prendeva quel ripasso per un passaggio, e i salti
   * corti rifanno il blocco con le sole V che hanno un punto: la gamba spariva dal DST (sul dietro: 3 gambe del filo 6, una per
   * copia del modulo; su 80 disegni a caso 77 gambe). Qui si rinominano nel tempo vero: su ogni gamba le prime
   * `passate` volte sono punti, le altre ripassi.
   */
  const relabelPasses = (segs: RouteSeg[], k: number): void => {
    const onLeg = (x: RouteSeg) => (x.kind === 'stitch' || x.kind === 'retrace') && Math.abs((x.from % W) - (x.to % W)) === 1 && Math.floor(x.from / W) !== Math.floor(x.to / W);
    const key = (x: RouteSeg) => (x.from < x.to ? x.from * 4194304 + x.to : x.to * 4194304 + x.from);
    const seen = new Map<number, number>();
    for (let i = 0; i < segs.length; i++) {
      const x = segs[i];
      if (!onLeg(x)) continue;
      const n = (seen.get(key(x)) ?? 0) + 1;
      seen.set(key(x), n);
      const kind = n <= passesAt(key(x), k) ? 'stitch' : 'retrace';
      if (kind === x.kind) continue;
      const [p, q] = segmentPoints(g, x.from, x.to), mm = Math.hypot(q.x - p.x, q.y - p.y);
      metrics.retraceMm += kind === 'retrace' ? mm : -mm;
      segs[i] = { ...x, kind };
    }
  };

  let at = -1; // vertice dove si trova l'ago (-1 = non ancora partito)
  /** La strada più economica da a a b (i vertici dopo a, fino a b compreso); null se non c'è. */
  const shortestPath = (a: number, b: number, k: number): number[] | null => {
    if (a === b) return [];
    for (const t of touched) { dist[t] = Infinity; prevV[t] = -1; }
    touched.length = 0;
    heap.clear();
    dist[a] = 0; touched.push(a); heap.push(0, a);
    while (heap.size) {
      const d = heap.peekD();
      const v = heap.pop();
      if (d > dist[v]) continue;
      if (v === b) break;
      forEachNeighbour(v, k, (w, cost) => {
        const nd = d + cost;
        if (nd < dist[w]) { if (dist[w] === Infinity) touched.push(w); dist[w] = nd; prevV[w] = v; heap.push(nd, w); }
      });
    }
    if (!(dist[b] < Infinity)) return null;
    const path: number[] = [];
    for (let v = b; v !== a && v >= 0; v = prevV[v]) path.push(v);
    return path.reverse();
  };
  const cutKey = (a: number, b: number) => (a < b ? a + ':' + b : b + ':' + a);
  const cutKeys = new Set((params.cuts ?? []).map(([a, b]) => cutKey(a, b)));

  const perColor: Record<number, RouteMetrics> = {};
  const reversed = new Set<number>();
  for (const k of order) {
    if (backwardColors && !backwardColors.has(k)) continue;
    const m0 = { ...metrics };
    const mine: number[] = [];
    /** vertice → unità di questo colore che lo toccano. */
    const byVertex = new Map<number, number[]>();
    units.forEach((u, id) => {
      const l = legs[u.leg];
      if (l.color !== k) return;
      mine.push(id);
      for (const v of endsOf(id)) {
        const list = byVertex.get(v);
        if (list) list.push(id); else byVertex.set(v, [id]);
      }
    });
    let left = mine.length;
    const byBlocks = params.blocks !== false;
    const blockLeft = new Map<number, number>();
    for (const id of mine) { const b = legs[units[id].leg].block; blockLeft.set(b, (blockLeft.get(b) ?? 0) + 1); }
    // LE ISOLE VICINE (Lorenzo, 2026-10-15: «il blu delle finestre della casa a sinistra: potrebbe farle quando fa
    // la casa, invece torna in un punto già disegnato per finire delle cose e poi ritorna giù»). Un blocco grande (il
    // blu scuro dell'alpino è quasi tutto un blocco solo) si finiva prima di passare a un altro: le croci delle
    // finestre, staccate di un soffio, restavano per la fine e il filo ci tornava. Ora, cucendo un blocco grande,
    // un'isola (un blocco piccolo) a meno di islandMm dall'ago si cuce subito, se ci si arriva quasi gratis (sui
    // propri punti già fatti o sotto i fili dopo); poi si torna al blocco grande, lì accanto.
    const islandMax = Math.max(0, params.islandMax ?? 120), islandMm = params.islandMm ?? 15, islandCost = params.islandCost ?? 6;
    const blockSize = new Map(blockLeft);
    const islandBox = new Map<number, [number, number, number, number]>();
    if (byBlocks && islandMax > 0) for (const id of mine) {
      const b = legs[units[id].leg].block;
      if ((blockSize.get(b) ?? 0) > islandMax) continue;
      for (const e of endsOf(id)) { const p = pt(e), bx = islandBox.get(b); if (!bx) islandBox.set(b, [p.x, p.y, p.x, p.y]); else { bx[0] = Math.min(bx[0], p.x); bx[1] = Math.min(bx[1], p.y); bx[2] = Math.max(bx[2], p.x); bx[3] = Math.max(bx[3], p.y); } }
    }
    let current = -3; // nessun blocco ancora
    let suspended = -3; // il blocco grande lasciato a metà per un'isola
    /** Si può prendere: se il blocco corrente non è finito, solo le sue unità. */
    const zoneLeft = new Map<number, number>();
    for (const id of mine) { const z = legs[units[id].leg].zone; zoneLeft.set(z, (zoneLeft.get(z) ?? 0) + 1); }
    let currentZone = -3;
    /** Nella zona corrente finché non è finita; dentro la zona, nel blocco corrente finché non è finito. */
    // I GRUPPI IN ORDINE (Lorenzo: «l'ordine dei gruppi»): finita la zona corrente, se restano
    // gruppi di questo colore si passa al primo della lista; il resto dopo, per vicinanza.
    const groupZones = [...new Set(mine.map((id) => legs[units[id].leg].zone))].filter((z) => zoneRank.has(z)).sort((a, b) => zoneRank.get(a)! - zoneRank.get(b)!);
    const nextGroupZone = () => {
      while (groupZones.length && !(zoneLeft.get(groupZones[0]) ?? 0)) groupZones.shift();
      return groupZones[0];
    };
    const inZone = (id: number) => {
      const leg = legs[units[id].leg];
      if ((zoneLeft.get(currentZone) ?? 0) > 0 && leg.zone !== currentZone) return false;
      if ((zoneLeft.get(currentZone) ?? 0) === 0) { const gz = nextGroupZone(); if (gz !== undefined && leg.zone !== gz) return false; }
      return true;
    };
    const inBlock = (id: number) => {
      if (!byBlocks) return true;
      const leg = legs[units[id].leg];
      if (!inZone(id)) return false;
      if ((blockLeft.get(current) ?? 0) > 0) return leg.block === current;
      // finita un'isola presa di passaggio, si torna al blocco lasciato a metà
      if (suspended >= 0 && (blockLeft.get(suspended) ?? 0) > 0) return leg.block === suspended;
      return true;
    };
    const byRuns = byBlocks && params.runs !== false;
    const runLeft = new Map<number, number>();
    for (const id of mine) { const rn = legs[units[id].leg].run; runLeft.set(rn, (runLeft.get(rn) ?? 0) + 1); }
    let currentRun = -3;
    /** Nel tratto corrente finché non è finito; un tratto nuovo solo da un'estremità. */
    const inRun = (id: number, v: number) => {
      if (!byRuns) return true;
      const rn = legs[units[id].leg].run;
      if ((runLeft.get(currentRun) ?? 0) > 0) return rn === currentRun;
      return runEnds[rn]?.has(v) ?? true;
    };
    const segs: RouteSeg[] = [];
    // IL RECINTO DELLA ZONA (Lorenzo, 2026-09-25, sul titolo del Dior: «scende di continuo verso il
    // sotto quando io vorrei che facesse tutta la scritta e poi si spostasse sotto»). Il titolo era
    // cucito tutto prima della riga sotto, ma per andare da una lettera all'altra il filo scendeva
    // sulla riga sotto (cucita dopo, quindi lo nasconde) e risaliva, attraversando il bianco in
    // vista. Mentre la zona non è finita, anche i passaggi restano nel suo riquadro, allargato di
    // una cella; solo se da lì non c'è strada si esce.
    const zoneBox = new Map<number, [number, number, number, number]>();
    for (const id of mine) {
      const l = legs[units[id].leg];
      for (const v of [l.a, l.b]) {
        const i = Math.floor(v / W), j = v - i * W;
        const bx = zoneBox.get(l.zone);
        if (!bx) zoneBox.set(l.zone, [i, j, i, j]);
        else { if (i < bx[0]) bx[0] = i; if (j < bx[1]) bx[1] = j; if (i > bx[2]) bx[2] = i; if (j > bx[3]) bx[3] = j; }
      }
    }
    const fenceOn = byBlocks && params.fence !== false;
    // I GRUPPI GIÀ FINITI (Lorenzo, 2026-09-30: «essere più precisi nell'evitare che, essendoci i
    // gruppi, si creino passaggi su gruppi precedenti»). Un passaggio non attraversa un gruppo che
    // questo filo ha già finito: né dentro una zona, né nel cambio da un gruppo all'altro, né fra le
    // celle fuori dai gruppi. Solo se non c'è nessun'altra strada.
    const groupZoneOf = new Map<number, number>(); // gruppo → la sua zona per questo filo
    for (const z of zoneLeft.keys()) { const gi = zoneRank.get(z); if (gi !== undefined) groupZoneOf.set(gi, z); }
    const finishedGroups = (): Set<number> | null => {
      if (!groups.length || !byBlocks || params.avoidDone === false) return null;
      const out = new Set<number>();
      for (const [gi, z] of groupZoneOf) if (!((zoneLeft.get(z) ?? 0) > 0) && z !== currentZone) out.add(gi);
      return out.size ? out : null;
    };
    /** Il tratto v→w passa sopra un gruppo in `avoid`? (le celle che attraversa o che lo affiancano) */
    const overGroup = (v: number, w: number, avoid: Set<number>): boolean => {
      const i1 = Math.floor(v / W), j1 = v - i1 * W, i2 = Math.floor(w / W), j2 = w - i2 * W;
      const hit = (rr: number, cc: number) => rr >= 0 && cc >= 0 && rr < g.rows && cc < g.cols && avoid.has(cellGroup[rr * g.cols + cc]);
      if (i1 === i2) { const cc = Math.floor(Math.min(j1, j2) / 2); return hit(i1 - 1, cc) && hit(i1, cc); }
      const i = Math.min(i1, i2);
      if (j1 === j2) return j1 % 2 === 1 ? hit(i, (j1 - 1) / 2) : hit(i, j1 / 2 - 1) && hit(i, j1 / 2);
      return hit(i, Math.floor(Math.min(j1, j2) / 2));
    };
    // Fuori dal recinto si passa solo sui propri punti GIÀ CUCITI: ripasso sulle diagonali, o
    // vertice-vertice dentro V di questo filo già finite. Lorenzo (2026-09-28, due pezzi sotto una
    // riga, collegati a lei): il filo attraversava il bianco fra i due pezzi, invece di risalire da
    // dove era entrato, ripassare la riga (già cucita, di un altro gruppo) e riscendere nell'altro.
    // Resta vietato nascondersi sotto punti che verranno dopo (il titolo che scendeva sotto la riga).
    const settled = (v: number, w: number): boolean => {
      const i1 = Math.floor(v / W), j1 = v - i1 * W, i2 = Math.floor(w / W), j2 = w - i2 * W;
      if (i1 === i2) return false;
      if (j1 !== j2) return edgeKind(v, w, k).kind === 'retrace';
      const i = Math.min(i1, i2);
      const around = j1 % 2 === 1 ? [(j1 - 1) / 2] : [j1 / 2 - 1, j1 / 2];
      let mineDone = false;
      for (const c of around) {
        if (c < 0 || c >= g.cols) continue;
        for (const id of cellLegs.get(i * g.cols + c) ?? []) {
          const leg = legs[id];
          if (leg.color !== k) continue;
          if (leg.remaining > 0) return false;
          mineDone = true;
        }
      }
      return mineDone;
    };
    /** Il recinto corrente (null = nessuno): la zona in cui si lavora, se non è finita. */
    /**
     * Il recinto corrente (null = nessuno): la zona in cui si lavora, se non è finita. Per un GRUPPO
     * (disegnato da Lorenzo) il riquadro è stretto, senza margine e senza eccezioni: per lui il
     * gruppo è un confine (2026-09-29, sul suo file: «nonostante sia diviso a gruppi sale e scende
     * più volte tra gruppi diversi» — col margine di una cella e il ripasso fuori, il filo risaliva
     * sulla riga del gruppo sopra e riscendeva). Per le zone automatiche: margine di una cella e,
     * fuori, i propri punti già cuciti.
     */
    const fence = (): { box: [number, number, number, number]; strict: boolean } | null => {
      if (!fenceOn || currentZone < -1 || !((zoneLeft.get(currentZone) ?? 0) > 0)) return null;
      const bx = zoneBox.get(currentZone);
      if (!bx) return null;
      if (zoneRank.has(currentZone)) return { box: [bx[0], bx[1], bx[2], bx[3]], strict: true };
      return { box: [bx[0] - 1, bx[1] - 2, bx[2] + 1, bx[3] + 2], strict: false };
    };

    /** Quante unità si possono prendere gratis all'uscita dopo aver preso `id` (Warnsdorff). */
    const onward = (id: number, exit: number) => {
      const leg = units[id].leg;
      let n = 0;
      for (const o of byVertex.get(exit) ?? []) {
        if (o === id || units[o].done) continue;
        const pre = legs[units[o].leg].prereq;
        // la gamba sopra si libera se questa è l'ultima passata della gamba sotto
        if (pre >= 0 && legs[pre].remaining > (pre === leg ? units[id].passes : 0)) continue;
        if (entriesOf(o).includes(exit)) n++;
      }
      return n;
    };

    const take = (id: number, entry: number) => {
      const u = units[id];
      const [a, b] = endsOf(id);
      const other = entry === a ? b : a;
      let cur = entry;
      for (let q = 0; q < u.passes; q++) {
        const to = cur === entry ? other : entry;
        if (u.pair) {
          // la V: angolo → punta → angolo, avanti e indietro
          segs.push({ kind: 'stitch', from: cur, to: u.pair.mid });
          segs.push({ kind: 'stitch', from: u.pair.mid, to });
        } else {
          segs.push({ kind: 'stitch', from: cur, to });
        }
        cur = to;
      }
      u.done = true;
      if (legs[u.leg].block === -1) baseLeft--;
      if (u.phase !== undefined) { const key = legs[u.leg].block * 3 + u.phase; phaseLeft.set(key, (phaseLeft.get(key) ?? 1) - 1); }
      current = legs[u.leg].block;
      currentZone = legs[u.leg].zone;
      zoneLeft.set(currentZone, (zoneLeft.get(currentZone) ?? 1) - 1);
      blockLeft.set(current, (blockLeft.get(current) ?? 1) - 1);
      currentRun = legs[u.leg].run;
      runLeft.set(currentRun, (runLeft.get(currentRun) ?? 1) - 1);
      legs[u.leg].remaining -= u.passes;
      if (u.pair) legs[u.pair.leg2].remaining -= u.passes;
      left--;
      at = cur;
    };

    // Da dove parte il filo. Il primo: dalla diagonale più in alto a sinistra. Gli altri: dopo il
    // cambio colore la macchina si sposta a vuoto, quindi dal capo libero più vicino a dove ha
    // finito il filo di prima — non con un passaggio cucito che ci arriva (era il difetto visto
    // in anteprima: 10 mm di filo rosso in vista solo per raggiungere il suo inizio).
    // E in tutti e due i casi da un capo DISPARI, se c'è (Eulero): un vertice dove si incontrano
    // due gambe è il mezzo di un percorso, e partendo da lì una metà resta da riprendere con un
    // salto. Visto in anteprima sulla riga di Λ rossa, che partiva dal centro.
    // ALL'INDIETRO (vedi `backward`): solo un filo di V e mezze V, una passata, non la base; si parte dall'uscita e si
    // arriva all'ingresso, i gruppi in ordine rovescio, poi il percorso si rovescia
    backNow = !!backwardColors && !(base && k === base.color) && mine.every((id) => {
      const u = units[id], l = legs[u.leg], l2 = u.pair ? legs[u.pair.leg2] : l;
      return u.passes === 1 && u.fixedEntry < 0 && !u.overBase && !u.phase && l.prereq < 0 && l.remaining === 1 && l2.remaining === 1
        && Math.abs((l.a % W) - (l.b % W)) === 1 && Math.abs((l2.a % W) - (l2.b % W)) === 1;
    });
    if (backwardColors && !backNow) continue;
    if (backNow) groupZones.reverse();
    const startK = backNow ? params.endAt?.[k] : params.startAt?.[k];
    const endK = backNow ? params.startAt?.[k] : params.endAt?.[k];
    if (left > 0 && startK !== undefined) {
      at = startK;
    } else if (left > 0) {
      const degree = new Map<number, number>();
      for (const id of mine) if (available(id) && inBlock(id)) for (const e of entriesOf(id)) degree.set(e, (degree.get(e) ?? 0) + 1);
      const ends = [...degree].filter(([, n]) => n % 2 === 1).map(([v]) => v);
      const pool = ends.length ? ends : [...degree.keys()];
      const here = at >= 0 ? pt(at) : { x: 0, y: 0 };
      let bestD = Infinity, bestV = -1;
      for (const v of pool) {
        const p = pt(v), d = Math.hypot(p.x - here.x, p.y - here.y);
        if (d < bestD - 1e-9 || (Math.abs(d - bestD) <= 1e-9 && v < bestV)) { bestD = d; bestV = v; }
      }
      at = bestV;
    }

    while (left > 0) {
      // --- Dijkstra dal vertice dell'ago, fermo alla soglia del salto ---
      const limit = params.jumpMm;
      const search = (accept: (id: number, v: number) => boolean, box: { box: [number, number, number, number]; strict: boolean } | null = null, avoid: Set<number> | null = null, maxD = limit) => {
        for (const t of touched) { dist[t] = Infinity; prevV[t] = -1; }
        touched.length = 0;
        heap.clear();
        dist[at] = 0; touched.push(at); heap.push(0, at);
        let best = Infinity;
        const found: Array<{ id: number; entry: number; d: number }> = [];
        while (heap.size) {
          const d = heap.peekD();
          const v = heap.pop();
          if (d > dist[v]) continue;
          if (d > best + 1e-6 || d > maxD) break;
          for (const id of byVertex.get(v) ?? []) {
            if (!available(id) || !accept(id, v) || !entriesOf(id).includes(v)) continue;
            found.push({ id, entry: v, d });
            if (d < best) best = d;
          }
          forEachNeighbour(v, k, (w, cost) => {
            if (avoid && overGroup(v, w, avoid)) return;
            if (box) { const wi = Math.floor(w / W), wj = w - wi * W; if ((wi < box.box[0] || wi > box.box[2] || wj < box.box[1] || wj > box.box[3]) && (box.strict || !settled(v, w))) return; }
            const nd = d + cost;
            if (nd < dist[w] && nd <= maxD) {
              if (dist[w] === Infinity) touched.push(w);
              dist[w] = nd; prevV[w] = v; heap.push(nd, w);
            }
          });
        }
        return { found, best };
      };
      // le isole vicine, se ci si arriva quasi gratis
      let islandCands: Array<{ id: number; entry: number; d: number }> = [], islandBest = Infinity;
      if (islandBox.size && (blockSize.get(current) ?? 0) > islandMax && (blockLeft.get(current) ?? 0) > 0) {
        const here = pt(at), near = new Set<number>();
        for (const [b, bx] of islandBox) {
          if (!((blockLeft.get(b) ?? 0) > 0)) continue;
          const dx = Math.max(bx[0] - here.x, 0, here.x - bx[2]), dy = Math.max(bx[1] - here.y, 0, here.y - bx[3]);
          if (Math.hypot(dx, dy) <= islandMm) near.add(b);
        }
        if (near.size) ({ found: islandCands, best: islandBest } = search((id) => near.has(legs[units[id].leg].block) && inZone(id), null, null, islandCost));
      }
      // prima dentro il tratto (o da un'estremità di uno nuovo); se non si trova niente, il blocco
      const box = fence();
      const avoid = finishedGroups();
      // in ordine: nel recinto e fuori dai gruppi finiti; fuori dal recinto ma sempre fuori dai
      // gruppi finiti; solo se non c'è strada, anche sopra i gruppi finiti
      const tries: Array<[typeof box, Set<number> | null]> = [[box, avoid]];
      if (box) tries.push([null, avoid]);
      if (avoid) tries.push([null, null]);
      let cands: Array<{ id: number; entry: number; d: number }> = islandCands, bestD = islandBest;
      if (cands.length) suspended = current;
      if (!cands.length) for (const [b, a] of tries) {
        ({ found: cands, best: bestD } = search((id, v) => inBlock(id) && inRun(id, v), b, a));
        if (!cands.length && byRuns) ({ found: cands, best: bestD } = search((id) => inBlock(id), b, a));
        if (cands.length) break;
      }

      if (cands.length) {
        // A parità di costo, in quest'ordine:
        //  1. non chiudersi in un vicolo (all'uscita resta qualcosa da prendere gratis);
        //  2. prima le gambe con più passate da fare: con 2 passate si va avanti sulle prime e si
        //     torna sulle seconde, invece di tornare subito indietro a finire la gamba di prima;
        //  3. meno strade aperte all'uscita (Warnsdorff): così non restano gambe isolate;
        //  4. la più in alto a sinistra, per avere un ordine stabile.
        let pick = cands[0];
        let pickKey: number[] = [Infinity];
        for (const cnd of cands) {
          if (cnd.d > bestD + 1e-6) continue;
          const on = onward(cnd.id, exitOf(cnd.id, cnd.entry));
          const key = [on === 0 ? 1 : 0, -legs[units[cnd.id].leg].remaining, on, topLeft(cnd.id), cnd.entry];
          let better = false;
          for (let q = 0; q < key.length; q++) {
            if (key[q] !== pickKey[q]) { better = key[q] < (pickKey[q] ?? Infinity); break; }
          }
          if (better) { pick = cnd; pickKey = key; }
        }
        // il passaggio, tratto per tratto (ricostruito all'indietro)
        const path: number[] = [];
        for (let v = pick.entry; v !== at && v >= 0; v = prevV[v]) path.push(v);
        path.reverse();
        let from = at;
        for (const v of path) {
          const { kind, mm } = edgeKind(from, v, k);
          if (kind === 'hidden' || kind === 'retrace') markExtra(from, v);
          segs.push({ kind, from, to: v });
          if (kind === 'hidden') metrics.hiddenMm += mm;
          else if (kind === 'vertical') metrics.verticalMm += mm;
          else if (kind === 'retrace') metrics.retraceMm += mm;
          else metrics.visibleMm += mm;
          from = v;
        }
        take(pick.id, pick.entry);
        continue;
      }

      // --- niente sotto soglia: salto all'unità disponibile più vicina ---
      const here = pt(at);
      let best: { id: number; entry: number; d: number } | null = null;
      for (const id of mine) {
        if (!available(id) || !inBlock(id)) continue;
        for (const e of entriesOf(id)) {
          const p = pt(e);
          const d = Math.hypot(p.x - here.x, p.y - here.y);
          if (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) <= 1e-9 && e < best.entry)) best = { id, entry: e, d };
        }
      }
      if (!best) break; // non succede: la gamba sotto di una croce ha sempre lo stesso colore
      if (segs.length) { metrics.jumps++; metrics.jumpMm += best.d; }
      segs.push({ kind: 'jump', from: at, to: best.entry });
      take(best.id, best.entry);
    }

    // I PEZZI ANDATI A PRENDERE (Lorenzo, 2026-10-15: «un oggetto viene fatto in parte, poi il filo si sposta da
    // un'altra parte per poi tornare lì… è un sacco di filo e di punti in più non necessari»). Il filo sceglie il
    // pezzo dopo un passo alla volta: a volte lascia indietro una V (una croce di finestra, un dente di muro) e alla
    // fine fa un giro lungo per tornarci. Rilettura del percorso: un gruppo di punti con un passaggio lungo prima e
    // dopo si sposta in un momento in cui l'ago passava proprio dal suo capo (anche al rovescio); lì si cuce, si
    // torna indietro sopra di lui, e il giro lungo sparisce. Si tiene lo spostamento solo se il filo dei passaggi
    // si accorcia e non ne aggiunge in vista.
    if (params.relocate === true && !backNow && segs.length && !(base && k === base.color)) relocateDetours(segs, k);

    // IL NUMERO GIUSTO DI PASSATE (Lorenzo, 2026-10-15: «se un colore ripassa sopra se stesso può togliere un
    // passaggio del sotto, così rimane sempre il numero giusto»). Contando punti e ripassi, una diagonale può avere
    // più passate di quelle chieste. Dove il filo va e torna subito sulla stessa diagonale (avanti-indietro, nei
    // punti o fra un passaggio e un punto) e lì le passate sono almeno due in più, quel va-e-torna si toglie: il
    // filo resta continuo e la diagonale torna al numero giusto. Una passata sola in più non si può togliere così
    // (il filo finirebbe dall'altra parte).
    if (params.exactPasses !== false && !backNow && segs.length && !(base && k === base.color)) trimExtraPasses(segs, k);

    // l'arrivo: dall'ultimo punto all'uscita data (il percorso più economico; senza strada, salto)
    const endV = endK;
    if (endV !== undefined && at >= 0 && at !== endV && segs.length) {
      for (const t of touched) { dist[t] = Infinity; prevV[t] = -1; }
      touched.length = 0;
      heap.clear();
      dist[at] = 0; touched.push(at); heap.push(0, at);
      while (heap.size) {
        const d = heap.peekD();
        const v = heap.pop();
        if (d > dist[v]) continue;
        if (v === endV) break;
        forEachNeighbour(v, k, (w, cost) => {
          const nd = d + cost;
          if (nd < dist[w]) { if (dist[w] === Infinity) touched.push(w); dist[w] = nd; prevV[w] = v; heap.push(nd, w); }
        });
      }
      if (dist[endV] < Infinity) {
        const path: number[] = [];
        for (let v = endV; v !== at && v >= 0; v = prevV[v]) path.push(v);
        path.reverse();
        let from = at;
        for (const v of path) {
          const { kind, mm } = edgeKind(from, v, k);
          segs.push({ kind, from, to: v });
          if (kind === 'hidden') metrics.hiddenMm += mm;
          else if (kind === 'vertical') metrics.verticalMm += mm;
          else if (kind === 'retrace') metrics.retraceMm += mm;
          else metrics.visibleMm += mm;
          from = v;
        }
      } else {
        const a = pt(at), b = pt(endV);
        metrics.jumps++; metrics.jumpMm += Math.hypot(b.x - a.x, b.y - a.y);
        segs.push({ kind: 'jump', from: at, to: endV });
      }
      at = endV;
    }

    // all'indietro: il percorso si rovescia (e un salto in testa, che all'indietro non si contava, ora conta: è l'arrivo)
    if (backNow && segs.length) {
      if (segs[0].kind === 'jump') { const a = pt(segs[0].from), b = pt(segs[0].to); metrics.jumps++; metrics.jumpMm += Math.hypot(b.x - a.x, b.y - a.y); }
      segs.reverse();
      for (let q = 0; q < segs.length; q++) segs[q] = { ...segs[q], from: segs[q].to, to: segs[q].from };
      if (params.exactPasses !== false) trimExtraPasses(segs, k);
      relabelPasses(segs, k);
      reversed.add(k);
    }

    // i passaggi ridisegnati a mano: la strada passa per i punti dati, in ordine
    if (params.forced && params.forced.length) {
      const out: RouteSeg[] = [];
      let i = 0;
      const forcedOf = (from: number, to: number) => params.forced!.find((q) => (q.from === from && q.to === to) || (q.from === to && q.to === from));
      while (i < segs.length) {
        // UN SALTO RIDISEGNATO A MANO (Lorenzo, 2026-11-26: «come posso rimuovere un salto? vorrei provare a toglierne
        // alcuni»): coi passaggi mai in vista il filo salta dove non c'è strada nascosta; un salto del tool che ha un
        // passaggio a mano diventa quel passaggio, dritto da un pallino all'altro (anche se va in vista: l'ha voluto lui)
        // il primo salto no, è il posizionamento; ma se il filo parte da un punto dato (la fascia del modulo entra dal bordo:
        // `startAt`) il primo salto va da lì alla prima V, e si ridisegna come gli altri (Lorenzo, 2026-11-30: «è lo stop
        // con il bianco che non posso modificare»)
        if ((i > 0 || params.startAt?.[k] !== undefined) && segs[i].kind === 'jump' && !segs[i].trim && forcedOf(segs[i].from, segs[i].to)) {
          const sg = segs[i], f = forcedOf(sg.from, sg.to)!;
          const pts = [sg.from, ...(f.from === sg.from ? f.via : [...f.via].reverse()), sg.to];
          const a = pt(sg.from), b = pt(sg.to);
          metrics.jumps--; metrics.jumpMm -= Math.hypot(b.x - a.x, b.y - a.y);
          for (let q = 1; q < pts.length; q++) {
            const t: RouteSeg = { kind: straightKind(pts[q - 1], pts[q], k), from: pts[q - 1], to: pts[q] };
            const mm = straightMm(t.from, t.to);
            if (t.kind === 'hidden') metrics.hiddenMm += mm; else metrics.visibleMm += mm;
            out.push(t);
          }
          i++;
          continue;
        }
        if (segs[i].kind === 'stitch' || segs[i].kind === 'jump') { out.push(segs[i]); i++; continue; }
        let j = i;
        while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
        const from = segs[i].from, to = segs[j - 1].to;
        const f = forcedOf(from, to);
        const pts = f ? [from, ...(f.from === from ? f.via : [...f.via].reverse()), to] : null;
        let route: RouteSeg[] | null = null;
        // DRITTO DA UN PALLINO ALL'ALTRO (Lorenzo, 2026-11-25: «ma perché fa tutti questi scalini»; scelta: «dritto»):
        // prima fra due punti la strada più nascosta sul reticolo, a gradini dove sotto non c'era niente; ora il filo
        // va in linea retta, a punti di impuntura, ed è nascosto solo se sotto ha punti ancora da cucire
        if (pts) route = pts.slice(1).map((v, q) => ({ kind: straightKind(pts[q], v, k), from: pts[q], to: v }));
        if (route) {
          const tally = (list: RouteSeg[], sign: number) => {
            for (const t of list) {
              const mm = straightMm(t.from, t.to) * sign;
              if (t.kind === 'hidden') metrics.hiddenMm += mm; else if (t.kind === 'vertical') metrics.verticalMm += mm; else if (t.kind === 'retrace') metrics.retraceMm += mm; else metrics.visibleMm += mm;
            }
          };
          tally(segs.slice(i, j), -1);
          tally(route, 1);
          out.push(...route);
        } else for (let q = i; q < j; q++) out.push(segs[q]);
        i = j;
      }
      segs.length = 0;
      for (const sg of out) segs.push(sg);
    }

    // i salti a mano: il passaggio fra quei due vertici diventa un salto
    if (cutKeys.size) {
      const out: RouteSeg[] = [];
      let i = 0;
      while (i < segs.length) {
        if (segs[i].kind === 'stitch' || segs[i].kind === 'jump') { out.push(segs[i]); i++; continue; }
        let j = i;
        while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
        const from = segs[i].from, to = segs[j - 1].to;
        if (cutKeys.has(cutKey(from, to))) {
          for (let q = i; q < j; q++) {
            const mm = edgeKind(segs[q].from, segs[q].to, k).mm;
            const kind = segs[q].kind;
            if (kind === 'hidden') metrics.hiddenMm -= mm;
            else if (kind === 'vertical') metrics.verticalMm -= mm;
            else if (kind === 'retrace') metrics.retraceMm -= mm;
            else metrics.visibleMm -= mm;
          }
          const a = pt(from), b = pt(to);
          metrics.jumps++;
          metrics.jumpMm += Math.hypot(b.x - a.x, b.y - a.y);
          out.push({ kind: 'jump', from, to, trim: true }); // a mano: col taglio
        } else for (let q = i; q < j; q++) out.push(segs[q]);
        i = j;
      }
      segs.length = 0;
      for (const sg of out) segs.push(sg); // (non push(...out): sui ricami grandi supera lo stack)
    }
    // il primo tratto di un colore che parte con un salto non è un salto: è il cambio colore
    if (segs.length && segs[0].kind === 'jump' && !(params.startAt && params.startAt[k] !== undefined)) {
      if (backNow) { const a = pt(segs[0].from), b = pt(segs[0].to); metrics.jumps--; metrics.jumpMm -= Math.hypot(b.x - a.x, b.y - a.y); }
      segs.shift();
    }
    colors.push({ color: k, segs });
    const mk = { ...metrics };
    for (const key of ['hiddenMm', 'verticalMm', 'retraceMm', 'visibleMm', 'jumps', 'jumpMm'] as const) mk[key] -= m0[key];
    perColor[k] = mk;
  }

  for (const l of legs.slice(0, nSewn)) if (l.extra > metrics.maxExtra) metrics.maxExtra = l.extra;
  return { colors, metrics, perColor, reversed };
}

// ------------------------------------------------------------
// Dal percorso ai punti in mm
// ------------------------------------------------------------

export interface StitchParams {
  /** Il punto più lungo che la macchina fa: le diagonali più lunghe si spezzano in punti uguali. */
  maxStitchMm: number;
  /** Il punto dei passaggi (corsa sotto il ricamo). */
  travelStitchMm: number;
  /**
   * I PASSAGGI NASCOSTI DRITTI (Lorenzo, 2026-10-19, una prova: «invece dello zig zag, linee a impuntura che passano
   * perfettamente al centro delle V che passano sopra in copertura, al centro rispetto all'altezza; soprattutto i
   * movimenti orizzontali»). Un passaggio nascosto che corre lungo una riga (a zig zag sulle gambe delle V che lo
   * coprono) diventa una linea dritta a metà altezza della riga, coi punti al centro di ogni V. Solo il disegno dei
   * punti cambia (anteprima, SVG, DST): il percorso no.
   */
  straightHidden?: boolean;
}

export const DEFAULT_STITCH: StitchParams = { maxStitchMm: 7, travelStitchMm: 2.5 };

function subdivide(out: { x: number; y: number }[], a: { x: number; y: number }, b: { x: number; y: number }, step: number): void {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / step - 1e-9));
  for (let s = 1; s <= n; s++) out.push({ x: a.x + ((b.x - a.x) * s) / n, y: a.y + ((b.y - a.y) * s) / n });
}

/**
 * Le polilinee cucite di un colore: una per tratto continuo (un salto la interrompe). Le
 * diagonali sono spezzate al punto massimo, i passaggi al punto dei passaggi.
 */
export function colorPolylines(g: GridSpec, route: ColorRoute, sp: StitchParams): { x: number; y: number }[][] {
  return colorPolylinesTrim(g, route, sp).polylines;
}

/**
 * Le polilinee di un filo e, per ognuna, se prima di lei c'è un salto a mano (Lorenzo, 2026-10-12: «i salti
 * messi a mano non devono avere collegamento»): l'export DST ci mette il taglio.
 */
/**
 * I tratti di passaggio nascosto che corrono lungo una riga, rifatti dritti (vedi `StitchParams.straightHidden`):
 * indice del primo tratto → i punti in mm (dal capo di partenza a quello d'arrivo, passando per il centro di ogni V
 * a metà altezza) e l'indice dopo l'ultimo tratto. Una corsa: almeno due tratti nascosti di fila, tutti diagonali
 * di mezza V nella stessa riga e nello stesso verso.
 */
export function straightHiddenRuns(g: GridSpec, segs: RouteSeg[]): Map<number, { pts: { x: number; y: number }[]; end: number }> {
  const W = latticeWidth(g), half = g.cellW / 2, out = new Map<number, { pts: { x: number; y: number }[]; end: number }>();
  const info = (sg: RouteSeg) => {
    if (sg.kind !== 'hidden' || isFreePoint(sg.from) || isFreePoint(sg.to)) return null; // un pallino libero: dritto com'è
    const i1 = Math.floor(sg.from / W), i2 = Math.floor(sg.to / W), j1 = sg.from - i1 * W, j2 = sg.to - i2 * W;
    if (Math.abs(i1 - i2) !== 1 || Math.abs(j1 - j2) !== 1) return null;
    return { r: Math.min(i1, i2), dir: Math.sign(j2 - j1) };
  };
  let i = 0;
  while (i < segs.length) {
    const a = info(segs[i]);
    if (!a) { i++; continue; }
    let j = i + 1;
    while (j < segs.length) { const b = info(segs[j]); if (!b || b.r !== a.r || b.dir !== a.dir) break; j++; }
    // LE V AI DUE CAPI (Lorenzo, 2026-11-26: «il primo V destra e sinistra lo facciamo a V, altrimenti rischio di
    // vedere il passaggio, ma quando ci sono una serie di V orizzontali coperte allora mettiamo una linea»): la prima V
    // e l'ultima della corsa (due tratti ciascuna) restano sulle gambe; dritta solo la parte in mezzo, di almeno due
    // tratti
    const s0 = i + 2, e0 = j - 2;
    if (e0 - s0 >= 2) {
      const r = a.r, ymid = r * rowPitch(g) + g.cellH / 2;
      const j0 = segs[s0].from % W, j1 = segs[e0 - 1].to % W;
      const pts = [pointInRow(g, segs[s0].from, r)];
      for (let jj = j0; a.dir > 0 ? jj <= j1 : jj >= j1; jj += a.dir) if (jj % 2 === 1) pts.push({ x: jj * half, y: ymid });
      pts.push(pointInRow(g, segs[e0 - 1].to, r));
      out.set(s0, { pts, end: e0 });
    }
    i = j;
  }
  return out;
}

export function colorPolylinesTrim(g: GridSpec, route: ColorRoute, sp: StitchParams): { polylines: { x: number; y: number }[][]; trims: boolean[] } {
  const out: { x: number; y: number }[][] = [];
  const trims: boolean[] = [];
  let cur: { x: number; y: number }[] = [];
  let trimNext = false, curTrim = false;
  const straight = sp.straightHidden ? straightHiddenRuns(g, route.segs) : null;
  for (let q = 0; q < route.segs.length; q++) {
    const s = route.segs[q];
    const run = straight?.get(q);
    if (run) {
      // la corsa dritta: dal capo di partenza al centro di ogni V, a metà altezza, al capo d'arrivo
      if (!cur.length) { curTrim = trimNext; trimNext = false; }
      const last = cur[cur.length - 1];
      if (!last || Math.hypot(last.x - run.pts[0].x, last.y - run.pts[0].y) > 1e-9) cur.push(run.pts[0]);
      for (let k = 1; k < run.pts.length; k++) subdivide(cur, run.pts[k - 1], run.pts[k], sp.travelStitchMm);
      q = run.end - 1;
      continue;
    }
    if (s.kind === 'jump') {
      if (cur.length > 1) { out.push(cur); trims.push(curTrim); }
      cur = [];
      trimNext = trimNext || !!s.trim;
      continue;
    }
    if (!cur.length) { curTrim = trimNext; trimNext = false; }
    const [a, b] = segmentPoints(g, s.from, s.to);
    // col sormonto un tratto può partire un filo più in là di dove è finito il precedente
    const last = cur[cur.length - 1];
    if (!last || Math.hypot(last.x - a.x, last.y - a.y) > 1e-9) cur.push(a);
    subdivide(cur, a, b, s.kind === 'stitch' ? sp.maxStitchMm : sp.travelStitchMm);
  }
  if (cur.length > 1) { out.push(cur); trims.push(curTrim); }
  return { polylines: out, trims };
}

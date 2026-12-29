// I PASSAGGI: come il filo va da una zona alla successiva.
//
// Lorenzo: «sarebbe incredibile se si riuscisse anche a prevedere i passaggi, cioè impunture
// che si muovono sui bordi dei rombi o all'esterno delle forme». Non un salto a filo alzato:
// una IMPUNTURA vera, che cammina dove non dà fastidio — sul bordo dei rombi, dove il filo
// sparisce nella riga di giunzione, invece che tagliare in mezzo al ricamo.
//
// Il core sa già costeggiare UN contorno (`routeAlongBorder`, R5). Qui la domanda è un'altra:
// i bordi di tutte le zone formano una RETE, e si cerca la strada più corta dentro quella rete.
// È un problema di grafo, non di poligono: sta qui in locale finché non lo chiede un secondo
// tool (regola di crescita 2), e allora si promuove nel core.
import type { Point } from '../grammar/types.ts';
import type { Zone } from './engine.ts';

// La "pulizia punti" NON si riscrive qui: `enforceMinStitch` sta nel core e risponde già a
// questa domanda (R28 — stessa domanda, stessa risposta). Riscriverla avrebbe creato la
// seconda implementazione di R3 nel repo, che è precisamente quello che la Costituzione vieta.
// Scoperto sbattendoci: la mia copia oscurava quella del core e ne rompeva il test.
export { enforceMinStitch } from '@rg/core';

type NodeId = number;
type Edge = { to: NodeId; cost: number };

export type EdgeGraph = {
  points: Point[];
  adjacency: Edge[][];
  /** Passo della griglia con cui i vertici vicini vengono considerati lo stesso nodo. */
  weldMm: number;
  /** La stessa rete con le giunture a metà lato: si calcola solo se serve (vedi `conGiunture`). */
  giunta?: { graph: EdgeGraph; pezzo: Int32Array };
};

const key = (p: Point, weld: number) => `${Math.round(p.x / weld)}|${Math.round(p.y / weld)}`;

/**
 * La rete dei bordi: ogni lato di ogni zona è un arco, i vertici che coincidono (a meno di
 * `weldMm`) sono lo stesso nodo. Due rombi che si toccano condividono così i loro vertici, ed
 * è quello che rende la rete percorribile da una parte all'altra del disegno.
 */
export function buildEdgeGraph(zones: Zone[], weldMm = 0.15): EdgeGraph {
  const points: Point[] = [];
  const adjacency: Edge[][] = [];
  const index = new Map<string, NodeId>();

  const node = (p: Point): NodeId => {
    const k = key(p, weldMm);
    const found = index.get(k);
    if (found !== undefined) return found;
    const id = points.length;
    points.push(p);
    adjacency.push([]);
    index.set(k, id);
    return id;
  };

  const link = (a: NodeId, b: NodeId) => {
    if (a === b) return;
    const cost = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
    if (!adjacency[a].some((e) => e.to === b)) adjacency[a].push({ to: b, cost });
    if (!adjacency[b].some((e) => e.to === a)) adjacency[b].push({ to: a, cost });
  };

  for (const zone of zones) {
    for (let i = 1; i < zone.points.length; i++) link(node(zone.points[i - 1]), node(zone.points[i]));
  }
  return { points, adjacency, weldMm };
}

/** A quale pezzo della rete appartiene ogni nodo: due nodi dello stesso pezzo sono collegati. */
function pezziDiRete(graph: EdgeGraph): Int32Array {
  const pezzo = new Int32Array(graph.points.length).fill(-1);
  for (let i = 0, n = 0; i < pezzo.length; i++) {
    if (pezzo[i] >= 0) continue;
    const daVedere = [i];
    pezzo[i] = n;
    while (daVedere.length) {
      for (const { to } of graph.adjacency[daVedere.pop()!]) if (pezzo[to] < 0) { pezzo[to] = n; daVedere.push(to); }
    }
    n++;
  }
  return pezzo;
}

/**
 * La rete con i pezzi che SI TOCCANO collegati anche quando il vertice di uno cade a metà del lato dell'altro (a meno
 * di `weldMm`): il filo ci passa, ma senza un vertice in comune `buildEdgeGraph` non lo sa. Con lei, a quale pezzo
 * della rete di partenza appartiene ogni nodo.
 */
function conGiunture(graph: EdgeGraph): { graph: EdgeGraph; pezzo: Int32Array } {
  if (graph.giunta) return graph.giunta;
  const { points, weldMm } = graph;
  const adjacency = graph.adjacency.map((edges) => edges.slice());
  const pezzo = pezziDiRete(graph);
  const link = (a: NodeId, b: NodeId) => {
    const cost = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
    adjacency[a].push({ to: b, cost });
    adjacency[b].push({ to: a, cost });
  };
  graph.adjacency.forEach((edges, a) => {
    for (const { to: b } of edges) {
      if (b < a) continue;                             // ogni lato una volta sola
      points.forEach((p, i) => {
        if (pezzo[i] === pezzo[a]) return;
        const at = suLato(p, points[a], points[b]);
        if (Math.hypot(p.x - at.x, p.y - at.y) <= weldMm) { link(i, a); link(i, b); }
      });
    }
  });
  graph.giunta = { graph: { points, adjacency, weldMm }, pezzo };
  return graph.giunta;
}

/** Il punto del lato `a`-`b` più vicino a `p`. */
function suLato(p: Point, a: Point, b: Point): Point {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}

/** Dove si sale sulla rete: il punto su un lato, e i due nodi del lato. */
type Ingresso = { at: Point; ends: NodeId[] };

/**
 * Il punto della rete più vicino a `p`, e i due nodi del lato su cui cade.
 *
 * Si entra nella rete DOVE SI È, non dal vertice più vicino: puntare al vertice fa tagliare
 * l'angolo del rombo (misurato: fino a 1.05mm dentro il ricamo). Proiettando sul lato, il filo
 * sale sul bordo lì dove si trova e poi cammina — che è quello che fa una mano.
 */
function enterNetwork(graph: EdgeGraph, p: Point): Ingresso | undefined {
  let best: Ingresso | undefined;
  let bestDistance = Infinity;
  for (let a = 0; a < graph.adjacency.length; a++) {
    for (const edge of graph.adjacency[a]) {
      if (edge.to < a) continue;                       // ogni lato una volta sola
      const at = suLato(p, graph.points[a], graph.points[edge.to]);
      const d = Math.hypot(p.x - at.x, p.y - at.y);
      if (d < bestDistance) { bestDistance = d; best = { at, ends: [a, edge.to] }; }
    }
  }
  return best;
}

/**
 * Gli ingressi possibili quando dal bordo più vicino non si arriva: il punto più vicino di OGNI pezzo di rete, purché
 * non sia oltre `extraMm` più lontano del primo. Il bordo più vicino può essere quello di una zona appoggiata sopra le
 * altre (una fascia senza ruolo, a 1 mm dal bordo dei rombi) che non porta da nessuna parte, o ci porta dal lato lungo.
 */
function ingressiVicini(graph: EdgeGraph, pezzo: Int32Array, p: Point, extraMm: number): Ingresso[] {
  const perPezzo = new Map<number, Ingresso & { d: number }>();
  graph.adjacency.forEach((edges, a) => {
    for (const { to: b } of edges) {
      if (b < a) continue;                             // ogni lato una volta sola
      const at = suLato(p, graph.points[a], graph.points[b]);
      const d = Math.hypot(p.x - at.x, p.y - at.y);
      const finora = perPezzo.get(pezzo[a]);
      if (!finora || d < finora.d) perPezzo.set(pezzo[a], { at, ends: [a, b], d });
    }
  });
  const tutti = [...perPezzo.values()];
  const vicino = Math.min(...tutti.map((i) => i.d));
  return tutti.filter((i) => i.d <= vicino + extraMm);
}

/** Dijkstra sulla rete dei bordi. Grafo piccolo (qualche centinaio di archi): basta e avanza. */
function shortestPath(graph: EdgeGraph, from: NodeId, to: NodeId): NodeId[] | undefined {
  const distance = new Float64Array(graph.points.length).fill(Infinity);
  const previous = new Int32Array(graph.points.length).fill(-1);
  const visited = new Uint8Array(graph.points.length);
  distance[from] = 0;
  for (;;) {
    let current = -1;
    let best = Infinity;
    for (let i = 0; i < distance.length; i++) {
      if (!visited[i] && distance[i] < best) { best = distance[i]; current = i; }
    }
    if (current < 0) break;
    if (current === to) break;
    visited[current] = 1;
    for (const edge of graph.adjacency[current]) {
      const candidate = distance[current] + edge.cost;
      if (candidate < distance[edge.to]) { distance[edge.to] = candidate; previous[edge.to] = current; }
    }
  }
  if (distance[to] === Infinity) return undefined;
  const path: NodeId[] = [];
  for (let at: number = to; at >= 0; at = previous[at]) {
    path.push(at);
    if (at === from) break;
  }
  return path.reverse();
}

/** Spezza i tratti lunghi: un passaggio è fatto di punti, non di un salto (R4). */
export function resample(points: Point[], stitchMm: number): Point[] {
  if (stitchMm <= 0 || points.length < 2) return points;
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const parts = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / stitchMm);
    for (let k = 1; k <= parts; k++) {
      out.push({ x: a.x + (b.x - a.x) * (k / parts), y: a.y + (b.y - a.y) * (k / parts) });
    }
  }
  return out;
}

/**
 * Il passaggio da `from` a `to` che cammina SUI BORDI.
 *
 * Si entra nella rete dal nodo più vicino alla partenza, si esce da quello più vicino
 * all'arrivo, e in mezzo si va per la strada più corta fra i lati dei rombi. I due tratti
 * agli estremi (dal punto al nodo) sono gli unici che attraversano, e sono corti per
 * costruzione: partenza e arrivo stanno già sul bordo della propria zona.
 *
 * Se da lì la rete non collega i due punti si riprova con le giunture a metà lato e con i bordi accanto, a meno di un
 * punto (`conGiunture`, `ingressiVicini`): sul cartamodello curvo del Cannage rafia il filo tirava dritto fuori dal
 * pezzo per 18 mm (2026-12-23). Solo allora: i passaggi che una strada ce l'hanno già restano quelli. Se nemmeno così
 * si arriva (zone davvero staccate) si torna alla linea dritta: meglio un passaggio onesto che nessun passaggio.
 */
export function travelAlongEdges(graph: EdgeGraph, from: Point, to: Point, stitchMm: number): Point[] {
  const start = enterNetwork(graph, from);
  const end = enterNetwork(graph, to);
  if (!start || !end) return resample([from, to], stitchMm);

  let way = stradaPiuCorta(graph, from, to, [start], [end]);
  if (!way) {
    const { graph: giunta, pezzo } = conGiunture(graph);
    way = stradaPiuCorta(giunta, from, to,
      ingressiVicini(graph, pezzo, from, stitchMm), ingressiVicini(graph, pezzo, to, stitchMm));
  }
  return resample(way ? dedupe(way) : [from, to], stitchMm);
}

/** La strada che costa meno filo, fra tutti gli ingressi, le uscite e i due estremi del lato su cui cadono. */
function stradaPiuCorta(graph: EdgeGraph, from: Point, to: Point, ingressi: Ingresso[], uscite: Ingresso[]): Point[] | undefined {
  const span = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  let best: { cost: number; way: Point[] } | undefined;
  for (const start of ingressi) for (const end of uscite) {
    for (const a of start.ends) {
      for (const b of end.ends) {
        const middle = a === b ? [a] : shortestPath(graph, a, b);
        if (!middle) continue;
        const way = [from, start.at, ...middle.map((id) => graph.points[id]), end.at, to];
        let cost = 0;
        for (let i = 1; i < way.length; i++) cost += span(way[i - 1], way[i]);
        if (!best || cost < best.cost) best = { cost, way };
      }
    }
  }
  return best?.way;
}

function dedupe(points: Point[], tolerance = 1e-4): Point[] {
  const out: Point[] = [];
  for (const point of points) {
    const last = out.at(-1);
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) > tolerance) out.push(point);
  }
  return out;
}

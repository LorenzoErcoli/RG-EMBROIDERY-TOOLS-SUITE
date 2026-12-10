// Il filo continuo di una passata: cuce tutti i suoi tratti (righe o colonne) e va dall'uno all'altro camminando sul
// bordo (contorno e aree vuote), senza salti. È come l'esempio di Lorenzo: riga, passo sul bordo, riga dopo al contrario.
//
// I tratti sono archi da fare una volta; i pezzi di bordo fra un capo e il successivo si fanno zero, una o due volte.
// Ogni capo ha un tratto solo, quindi su ogni anello i pezzi «dispari» si alternano: restano due scelte per anello, e
// una in più per dove si finisce. Se il risultato è a pezzi staccati si ripassano (due volte) i pezzi di bordo più corti
// che li uniscono. Poi si percorre tutto in fila (Hierholzer). Niente DOM.
import type { Point, Polyline } from '@rg/core';
import { pezzoDiAnello, type Area, type SulBordo } from './aree';

export interface Tratto {
  tipo: 'riga' | 'bordo';
  punti: Polyline;
  /** Dove sta sul bordo (per le corsie, corsie.ts): l'anello e i due capi lungo l'anello; per una riga solo se i capi
   *  sono sullo stesso anello. `indietro`: il pezzo di bordo si cammina da `s1` a `s0`. */
  anello?: number;
  s0?: number;
  s1?: number;
  indietro?: boolean;
}
export interface Percorso {
  tratti: Tratto[];
  /** Dove finisce il filo: sul contorno di fuori. */
  fine: SulBordo;
  /** Filo camminato sul bordo, mm. */
  bordoMm: number;
}

interface Pezzo { anello: number; da: number; a: number; len: number }

/** Al massimo tanti posti provati per la fine del filo (l'ottimo sta quasi sempre fra le prime e le ultime linee). */
const FINI_PROVATE = 96;

export function percorri(area: Area, corse: Array<[SulBordo, SulBordo]>, penna: SulBordo): Percorso {
  // ---- i nodi: la penna (0) e i capi dei tratti (2i+1, 2i+2)
  const nodi: SulBordo[] = [penna];
  for (const [a, b] of corse) nodi.push(a, b);
  const N = nodi.length;
  const perAnello: number[][] = area.anelli.map(() => []);
  nodi.forEach((n, i) => perAnello[n.anello].push(i));
  const pezzi: Pezzo[] = [];
  const primoPezzo: number[] = [];
  perAnello.forEach((lista, ia) => {
    lista.sort((u, v) => nodi[u].s - nodi[v].s || u - v);
    primoPezzo.push(pezzi.length);
    if (lista.length < 2) return;
    const L = area.anelli[ia].lunghezza;
    lista.forEach((u, k) => {
      const v = lista[(k + 1) % lista.length];
      pezzi.push({ anello: ia, da: u, a: v, len: k + 1 < lista.length ? nodi[v].s - nodi[u].s : L - nodi[u].s + nodi[v].s });
    });
  });
  const P = pezzi.length;
  const perLunghezza = pezzi.map((_, i) => i).sort((a, b) => pezzi[a].len - pezzi[b].len || a - b);

  // ---- le scelte: pari/dispari per anello, e il nodo dove si finisce
  const volte = new Uint8Array(P);
  const padre = new Int32Array(N);
  const radice = (i: number): number => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
  const costo = (fine: number, parita: number[], scrivi: boolean): number => {
    let tot = 0;
    perAnello.forEach((lista, ia) => {
      if (lista.length < 2) return;
      let m = parita[ia];
      lista.forEach((u, k) => {
        // la penna comincia il filo (un pezzo solo), la fine lo chiude (nessuno): gli altri capi ne vogliono uno
        if (k > 0 && u !== fine) m ^= 1;
        const i = primoPezzo[ia] + k;
        volte[i] = m;
        if (m) tot += pezzi[i].len;
      });
    });
    for (let i = 0; i < N; i++) padre[i] = i;
    let gruppi = N;
    const unisci = (a: number, b: number): boolean => {
      const ra = radice(a), rb = radice(b);
      if (ra === rb) return false;
      padre[ra] = rb; gruppi--;
      return true;
    };
    for (let c = 0; c < corse.length; c++) unisci(2 * c + 1, 2 * c + 2);
    for (let i = 0; i < P; i++) if (volte[i]) unisci(pezzi[i].da, pezzi[i].a);
    for (const i of perLunghezza) {
      if (gruppi === 1) break;
      if (volte[i] || !unisci(pezzi[i].da, pezzi[i].a)) continue;
      tot += 2 * pezzi[i].len;
      if (scrivi) volte[i] = 2;
    }
    return gruppi > 1 ? Infinity : tot;
  };
  // Il primo nodo di ogni lista non cambia la parità: il conto torna da solo chiudendo il giro se la somma dei nodi che
  // vogliono un pezzo è pari, e sul contorno lo è (la penna ne vuole uno, la fine nessuno).
  const capi = perAnello[0].filter((u) => u !== 0);
  let fini = capi;
  if (capi.length > FINI_PROVATE) {
    const ordinati = [...capi].sort((a, b) => a - b), q = FINI_PROVATE / 6, scelti = new Set<number>([...ordinati.slice(0, q), ...ordinati.slice(-q), ...capi.slice(0, q), ...capi.slice(-q)]);
    for (let k = 0; k < 2 * q; k++) scelti.add(capi[Math.floor((k * capi.length) / (2 * q))]);
    fini = [...scelti];
  }
  const corto = (ia: number): number => {
    let pari = 0, dispari = 0;
    perAnello[ia].forEach((_, k) => { if (perAnello[ia].length > 1) { if (k % 2) dispari += pezzi[primoPezzo[ia] + k].len; else pari += pezzi[primoPezzo[ia] + k].len; } });
    return pari <= dispari ? 1 : 0;
  };
  let parita = area.anelli.map((_, ia) => (ia === 0 ? 0 : corto(ia))), fine = fini[0], meglio = Infinity;
  for (const f of fini) for (const p0 of [0, 1]) {
    const prova = [p0, ...parita.slice(1)], c = costo(f, prova, false);
    if (c < meglio - 1e-9) { meglio = c; fine = f; parita = prova; }
  }
  for (let ia = 1; ia < area.anelli.length; ia++) {
    const prova = [...parita];
    prova[ia] ^= 1;
    const c = costo(fine, prova, false);
    if (c < meglio - 1e-9) { meglio = c; parita = prova; }
  }
  const bordoMm = costo(fine, parita, true);

  // ---- il giro
  const archi: Array<{ u: number; v: number; corsa: number; pezzo: number }> = [];
  const vicini: number[][] = nodi.map(() => []);
  const metti = (u: number, v: number, corsa: number, pezzo: number): void => { vicini[u].push(archi.length); vicini[v].push(archi.length); archi.push({ u, v, corsa, pezzo }); };
  corse.forEach((_, c) => metti(2 * c + 1, 2 * c + 2, c, -1));
  pezzi.forEach((z, i) => { for (let k = 0; k < volte[i]; k++) metti(z.da, z.a, -1, i); });
  const fatto = new Uint8Array(archi.length), prossimo = new Int32Array(N);
  const pila: Array<{ nodo: number; arco: number }> = [{ nodo: 0, arco: -1 }], giro: Array<{ nodo: number; arco: number }> = [];
  while (pila.length) {
    const qui = pila[pila.length - 1].nodo;
    while (prossimo[qui] < vicini[qui].length && fatto[vicini[qui][prossimo[qui]]]) prossimo[qui]++;
    if (prossimo[qui] >= vicini[qui].length) { giro.push(pila.pop()!); continue; }
    const e = vicini[qui][prossimo[qui]];
    fatto[e] = 1;
    pila.push({ nodo: archi[e].u === qui ? archi[e].v : archi[e].u, arco: e });
  }
  giro.reverse();
  const tratti: Tratto[] = [];
  for (let i = 1; i < giro.length; i++) {
    const e = archi[giro[i].arco], da = giro[i - 1].nodo, a = giro[i].nodo;
    if (e.corsa >= 0) {
      tratti.push({ tipo: 'riga', punti: [nodi[da].p, nodi[a].p], ...(nodi[da].anello === nodi[a].anello ? { anello: nodi[da].anello, s0: nodi[da].s, s1: nodi[a].s } : {}) });
      continue;
    }
    const z = pezzi[e.pezzo];
    if (z.len < 1e-6) continue;
    const punti: Point[] = pezzoDiAnello(area.anelli[z.anello], nodi[z.da].s, nodi[z.a].s);
    // un pezzo fra due soli nodi: `da` dice il verso, e i due pezzi dello stesso anello hanno `da` diversi
    tratti.push({ tipo: 'bordo', punti: da === z.da ? punti : punti.reverse(), anello: z.anello, s0: nodi[z.da].s, s1: nodi[z.a].s, indietro: da !== z.da });
  }
  return { tratti, fine: nodi[giro[giro.length - 1].nodo], bordoMm };
}

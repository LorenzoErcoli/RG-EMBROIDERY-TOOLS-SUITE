// Quello che la diagnosi chiede a Stilista: SOLO LETTURE. Qui non deve mai entrare una richiesta che cambia il documento
// (lo sorveglia test/smoke.mjs). Le strade sono quelle del plugin già installato: /stato, /selezione.json, /punti-cuciti.
//
// Una trappola del plugin: `/selezione.json` numera gli oggetti DENTRO la richiesta, non nel documento, e la selezione
// arriva nell'ordine in cui Stilista la tiene. Il documento invece si cuce nel suo ordine. Per questo si legge l'elenco di
// tutto il documento e la selezione si riconosce lì dentro: vedi `indiciDellaSelezione`.
import { portaDaIndirizzo, type FinestraStilista } from '@rg/ui/stilista';
import type { OggettoCucito } from './doppi';

const PRIMA_PORTA = 5370;
const QUANTE_PORTE = 10;
/** Quanti oggetti per richiesta: ogni richiesta ferma Stilista finché non ha risposto, così respira fra l'una e l'altra. */
const OGGETTI_PER_RICHIESTA = 20;

/** Un oggetto del documento come serve qui: dalla risposta di `/selezione.json`. */
export interface OggettoDocumento {
  indice: number;
  ago: number | null;
  colore: string;
  punti: number;
  /** La distanza fra le righe del riempimento in mm (`PIThreadDistance`), se c'è. */
  righeMm: number | null;
  /** Serve a riconoscere lo stesso oggetto in due risposte. */
  impronta: string;
}

interface OggettoJson {
  needle?: number | null;
  thread_color?: string | null;
  stitch_count?: number;
  source_point_count?: number;
  parameters?: Array<{ Key: string; Value: string }>;
  stitching_path?: { point_count?: number; bounds?: Record<string, number> };
  source_path?: { point_count?: number; bounds?: Record<string, number> };
}

function aOggetto(o: OggettoJson, indice: number): OggettoDocumento {
  const riquadro = (b?: Record<string, number>): string => (b ? [b.min_x_um, b.min_y_um, b.max_x_um, b.max_y_um].join(',') : '');
  const righe = Number(o.parameters?.find((p) => p.Key === 'PIThreadDistance')?.Value);
  return {
    indice,
    ago: o.needle ?? null,
    colore: o.thread_color ?? '#808080',
    punti: o.stitch_count ?? 0,
    righeMm: Number.isFinite(righe) && righe > 0 ? righe / 1000 : null,
    impronta: [o.needle, o.stitch_count, o.source_path?.point_count, riquadro(o.stitching_path?.bounds), riquadro(o.source_path?.bounds)].join('|'),
  };
}

async function leggi<T>(porta: number, strada: string, attesaMs?: number): Promise<T> {
  const r = await fetch(`http://127.0.0.1:${porta}${strada}`, attesaMs ? { signal: AbortSignal.timeout(attesaMs) } : {});
  const corpo = await r.json().catch(() => null) as (T & { errore?: string }) | null;
  if (!r.ok || !corpo) throw new Error(corpo?.errore ?? `Stilista ha risposto ${r.status}`);
  return corpo;
}

/** Le finestre di Stilista aperte, la più probabile per prima (la stessa regola di `trovaStilista`). */
export async function finestreAperte(): Promise<FinestraStilista[]> {
  const stato = (porta: number): Promise<FinestraStilista | null> =>
    leggi<FinestraStilista>(porta, '/stato', 1500).then((s) => ({ ...s, porta })).catch(() => null);
  const tutte = (await Promise.all(Array.from({ length: QUANTE_PORTE }, (_, i) => stato(PRIMA_PORTA + i))))
    .filter((s): s is FinestraStilista => !!s);
  const indicata = portaDaIndirizzo();
  tutte.sort((a, b) =>
    Number(b.porta === indicata) - Number(a.porta === indicata)
    || Number(b.selezionati > 0) - Number(a.selezionati > 0)
    || Number(b.oggetti > 0) - Number(a.oggetti > 0)
    || b.attiva_alle - a.attiva_alle);
  return tutte;
}

/** A pezzi, per non tenere ferma Stilista tutta insieme. */
function aPezzi(indici: number[]): number[][] {
  const pezzi: number[][] = [];
  for (let i = 0; i < indici.length; i += OGGETTI_PER_RICHIESTA) pezzi.push(indici.slice(i, i + OGGETTI_PER_RICHIESTA));
  return pezzi;
}

/** L'elenco di tutti gli oggetti del documento, nell'ordine di cucitura. */
export async function elencoDocumento(f: FinestraStilista, avanzamento?: (fatti: number) => void): Promise<OggettoDocumento[]> {
  const tutti = Array.from({ length: f.oggetti }, (_, i) => i);
  const out: OggettoDocumento[] = [];
  for (const pezzo of aPezzi(tutti)) {
    const r = await leggi<{ oggetti: OggettoJson[] }>(f.porta, `/selezione.json?oggetti=${pezzo.join(',')}`);
    if (r.oggetti.length !== pezzo.length) throw new Error('il documento è cambiato mentre lo leggevo: riprova');
    r.oggetti.forEach((o, k) => out.push(aOggetto(o, pezzo[k])));
    avanzamento?.(out.length);
  }
  return out;
}

/** Le impronte degli oggetti selezionati adesso in Stilista. */
export async function improntePrescelte(f: FinestraStilista): Promise<string[]> {
  const r = await leggi<{ oggetti: OggettoJson[] }>(f.porta, '/selezione.json');
  return r.oggetti.map((o, i) => aOggetto(o, i).impronta);
}

/**
 * Dove stanno nel documento gli oggetti selezionati, in ordine di cucitura. Due oggetti con la stessa impronta (stesso ago,
 * stessi punti, stesso riquadro) sono copie sovrapposte: si prendono nell'ordine. Quelli che non si trovano si contano.
 */
export function indiciDellaSelezione(
  documento: ReadonlyArray<Pick<OggettoDocumento, 'indice' | 'impronta'>>,
  selezionati: readonly string[],
): { indici: number[]; nonTrovati: number } {
  const liberi = new Map<string, number[]>();
  for (const o of documento) {
    const v = liberi.get(o.impronta);
    if (v) v.push(o.indice); else liberi.set(o.impronta, [o.indice]);
  }
  const indici: number[] = [];
  let nonTrovati = 0;
  for (const impronta of selezionati) {
    const i = liberi.get(impronta)?.shift();
    if (i === undefined) nonTrovati++; else indici.push(i);
  }
  return { indici: indici.sort((a, b) => a - b), nonTrovati };
}

/** I punti cuciti degli oggetti chiesti, nello stesso ordine. */
export async function puntiCuciti(f: FinestraStilista, indici: number[], avanzamento?: (fatti: number) => void): Promise<OggettoCucito[]> {
  const out: OggettoCucito[] = [];
  for (const pezzo of aPezzi(indici)) {
    const r = await leggi<{ oggetti: Array<{ ago: number | null; punti: Array<[number, number, number]> }> }>(f.porta, `/punti-cuciti?oggetti=${pezzo.join(',')}`);
    if (r.oggetti.length !== pezzo.length) throw new Error('il documento è cambiato mentre lo leggevo: riprova');
    r.oggetti.forEach((o, k) => out.push({ indice: pezzo[k], ago: o.ago, punti: o.punti }));
    avanzamento?.(out.length);
  }
  return out;
}

/** «0-28, 30» → [0, 1, …, 28, 30], in ordine e senza doppioni. Quello che non è un numero o sta fuori dal documento si scarta. */
export function leggiElenco(testo: string, quanti: number): number[] {
  const si = new Set<number>();
  for (const parte of testo.split(/[,;\s]+/)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(parte);
    if (!m) continue;
    const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]);
    for (let i = Math.min(a, b); i <= Math.min(Math.max(a, b), quanti - 1); i++) si.add(i);
  }
  return [...si].sort((p, q) => p - q);
}

/** Il contrario di `leggiElenco`: [0, 1, 2, 5] → «0-2, 5». */
export function scriviElenco(indici: readonly number[]): string {
  const o = [...indici].sort((a, b) => a - b);
  const parti: string[] = [];
  for (let i = 0; i < o.length; i++) {
    let j = i;
    while (j + 1 < o.length && o[j + 1] === o[j] + 1) j++;
    parti.push(i === j ? String(o[i]) : `${o[i]}-${o[j]}`);
    i = j;
  }
  return parti.join(', ');
}

/**
 * I punti da un file JSON fatto come la risposta di `/punti-cuciti`: per guardare una prova fatta al calcolatore, che in Stilista non c'è.
 * Se un oggetto dice il suo `indice` si tiene, altrimenti conta la posizione nel file. Un file che non è questo si dice, non si indovina.
 */
export function oggettiDaFile(testo: string): OggettoCucito[] {
  let dati: { oggetti?: Array<{ indice?: number; ago?: number | null; punti?: unknown }> };
  try { dati = JSON.parse(testo); } catch { throw new Error('non è un file JSON'); }
  if (!Array.isArray(dati.oggetti) || !dati.oggetti.length) throw new Error('nel file non ci sono oggetti');
  return dati.oggetti.map((o, i) => {
    if (!Array.isArray(o.punti) || o.punti.some((q) => !Array.isArray(q) || q.length < 2 || !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) {
      throw new Error(`i punti dell'oggetto ${i} non sono [x, y, tag]`);
    }
    return { indice: o.indice ?? i, ago: o.ago ?? null, punti: (o.punti as number[][]).map((q) => [q[0], q[1], q[2] ?? 0] as const) };
  });
}

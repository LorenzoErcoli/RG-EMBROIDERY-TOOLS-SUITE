// I pattern delle basi (stop 3 e 4): da dove vengono e quanto si ingrandiscono. Senza DOM.
// Vengono dal Generatore pattern: la libreria condivisa, i preset salvati lì su questo browser, e quelli di un file
// esportato da lì (Lorenzo, 2026-12-16: «poter caricare preset pattern creati su generatore di pattern»).
import type { PatternConfig } from '@rg/pattern-grammar';

export type Libreria = Record<string, PatternConfig>;

/** Dove il Generatore pattern tiene i preset Locali (le app non si importano: la chiave la confronta una prova). */
export const PRESET_LOCALI_KEY = 'pattern-grammar-engine-presets';

/** Le chiavi di chi non sta nella libreria condivisa: due preset con lo stesso nome restano due preset. */
export const LOCALE = 'locale:', AGGIUNTO = 'aggiunto:';
export const nomePattern = (chiave: string) => (chiave.startsWith(LOCALE) ? chiave.slice(LOCALE.length) : chiave.startsWith(AGGIUNTO) ? chiave.slice(AGGIUNTO.length) : chiave);

/** Un preset è il pattern, non il pezzo: formato e sagoma li dà la zona, e la sagoma importata peserebbe nel progetto. */
function soloPattern(config: PatternConfig): PatternConfig {
  const { totalWidth: _w, totalHeight: _h, columns: _c, rows: _r, shapeType: _s, importedBoundary: _b, reliefAreas: _a, ...pattern } = config;
  return pattern;
}

/** I preset di un testo JSON `{ nome: valori }`: un preset esportato dal Generatore, o i suoi Locali. Quello che non è un pattern si salta. */
export function leggiPreset(testo: string | null): Libreria {
  let letto: unknown;
  try { letto = JSON.parse(testo || '{}'); } catch { return {}; }
  if (!letto || typeof letto !== 'object' || Array.isArray(letto)) return {};
  return Object.fromEntries(Object.entries(letto as Record<string, unknown>)
    .filter(([, c]) => !!c && typeof c === 'object' && ['horizontalZigzagWidth', 'horizontalZigzagSpacing', 'verticalZigzagWidth'].some((k) => k in (c as object)))
    .map(([nome, c]) => [nome, soloPattern(c as PatternConfig)]));
}

export const conPrefisso = (prefisso: string, l: Libreria): Libreria => Object.fromEntries(Object.entries(l).map(([n, c]) => [prefisso + n, c]));

/** Sotto la metà i punti delle basi si moltiplicano e la pagina resta ferma (al 20% un milione di punti e 11 secondi sul davanti). */
export const INGRANDIMENTO_MIN = 50;

/**
 * Il pattern come lo cuce una base: ingrandito della percentuale scelta, che si moltiplica per quella del preset. È lo
 * stesso «Ingrandisci tutti i parametri» del Generatore: crescono le misure, non l'interlinea del filo. L'impuntura
 * nelle aree vuote si spegne: qui in un'area vuota non si ricama niente.
 */
export function patternBase(config: PatternConfig, ingrandimento: number): PatternConfig {
  const percento = Number.isFinite(ingrandimento) && ingrandimento > 0 ? Math.max(INGRANDIMENTO_MIN, ingrandimento) : 100;
  return { ...config, voidStitchMm: 0, parameterScalePercent: ((config.parameterScalePercent ?? 100) * percento) / 100 };
}

type Basi = { p1: string; p2: string };

/** Quello che il progetto salva: i nomi, e per intero i pattern che fuori da questo browser non ci sono. */
export function salvaBasi(basi: Basi, libreria: Libreria, condivisi: Libreria): { basi: Basi; basiPattern?: Partial<Record<keyof Basi, PatternConfig>> } {
  const propri = (['p1', 'p2'] as const).filter((k) => !(basi[k] in condivisi) && libreria[basi[k]]);
  return {
    basi: { p1: nomePattern(basi.p1), p2: nomePattern(basi.p2) },
    ...(propri.length ? { basiPattern: Object.fromEntries(propri.map((k) => [k, libreria[basi[k]]])) } : {}),
  };
}

/**
 * Le basi di un progetto riaperto. Un pattern salvato per intero torna com'era: se i Locali di questo browser hanno
 * ancora lo stesso è quello, altrimenti si aggiunge all'elenco. Un nome che non c'è più lascia la base com'è.
 */
export function riapriBasi(
  salvate: { basi?: Partial<Basi>; basiPattern?: Partial<Record<keyof Basi, PatternConfig>> }, attuali: Basi, condivisi: Libreria, locali: Libreria,
): { basi: Basi; aggiunti: Libreria } {
  const basi = { ...attuali }, aggiunti: Libreria = {};
  for (const k of ['p1', 'p2'] as const) {
    const nome = salvate.basi?.[k], config = salvate.basiPattern?.[k];
    if (!nome) continue;
    if (config && typeof config === 'object') {
      if (JSON.stringify(locali[nome]) === JSON.stringify(config)) { basi[k] = LOCALE + nome; continue; }
      // le due basi possono avere due pattern diversi con lo stesso nome
      let chiave = AGGIUNTO + nome;
      for (let i = 2; aggiunti[chiave] && JSON.stringify(aggiunti[chiave]) !== JSON.stringify(config); i++) chiave = `${AGGIUNTO}${nome} (${i})`;
      aggiunti[chiave] = config;
      basi[k] = chiave;
    } else if (nome in condivisi) basi[k] = nome;
  }
  return { basi, aggiunti };
}

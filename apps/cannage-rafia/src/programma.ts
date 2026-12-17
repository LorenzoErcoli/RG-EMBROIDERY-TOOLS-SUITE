// Cannage rafia — il programma completo, stop per stop, come esce in DST (Lorenzo, 15/09):
//   1. contorno a impunture
//   2. griglia che blocca i materiali, col suo contorno
//   3. base del pattern 1
//   4. base del pattern 2
//   5. linee orizzontali e verticali
//   6. cornice nei rombi
//   7-10. la bordatura, sui lati scelti (Lorenzo, 16/09): raso obliquo, raso dritto, cordoncino, linee
// Le basi le fa il motore delle zone di @rg/pattern-grammar (lo stesso di Pattern a zone), con angolo 0:
// nel cannage rafia i rombi sono dritti e le colonne del pattern verticali.
import { buildZonePlan, makeZone, PATTERN_INKS, RELIEF_ROLE, type PatternConfig, type ZoneRole } from '@rg/pattern-grammar';
import { enforceMinStitch, type ExportLayer } from '@rg/core';
import { generaLinee, type Ingombro, type ParametriLinee, type Punto, type Reticolo, type RisultatoLinee } from './linee';
import { contornoImpunture, grigliaBloccaggio, type ParametriStop } from './stop';
import { generaCornice, type ParametriCornice, type RisultatoCornice } from './cornice';
import { generaBordatura, type LineaBordo, type ParametriBordatura, type RisultatoBordatura } from './bordatura';
import { sagomaDaAnello, type Sagoma } from './sagoma';
import { anelliIdeali, mappaBlocchi, sagomaIdeale, type Warp } from './curvo';
import { dentroBordo, fuoriDaiVuoti, unGiroPerParte, ultimoPuntoLungo, vuotiIdeali, type Vuoti } from './vuoti';
import { raggruppaOggetti, scaricoSulBordo, trattiDegliOggetti, unOggettoPerTratto, type Divisibile, type Oggetto } from './spoline';
import type { Zona } from './reticolo';

export type Stop = {
  numero: number; nome: string; blocchi: Punto[][]; punti: number;
  /** Gli oggetti dello stop, per interromperlo al cambio spolina. Parla dei tratti appena generati, non di quelli già puliti. */
  divisibile?: Divisibile;
  /** Il pezzo di uno stop diviso: il secondo di cinque. Uno stop intero non ce l'ha. */
  parte?: { indice: number; su: number };
};

const conta = (blocchi: Punto[][]) => blocchi.reduce((s, b) => s + Math.max(0, b.length - 1), 0);

export function stopContorno(contorno: Punto[] | Sagoma, par: ParametriStop): Stop {
  const blocchi = contornoImpunture(contorno, par.puntoContorno);
  return { numero: 1, nome: 'Contorno a impunture', blocchi, punti: conta(blocchi) };
}

/**
 * Il pezzo e i suoi accessori (aree di scarico, contorno delle termogarze) come li vede il motore: sul
 * cartamodello curvo il motore lavora sul reticolo ideale, quindi tutto ci viene riportato (curvo.ts).
 */
function sulIdeale(contorno: Punto[] | Sagoma, warp: Warp | undefined): Punto[] | Sagoma {
  if (!warp) return contorno;
  return sagomaIdeale(Array.isArray(contorno) ? sagomaDaAnello(contorno) : contorno, warp);
}

export function stopGriglia(ret: Reticolo, contorno: Punto[] | Sagoma, par: ParametriStop, warp?: Warp, vuoti: Vuoti | null = null): Stop & { linee: number } {
  const v = vuoti && warp ? vuotiIdeali(vuoti, warp) : vuoti;
  const g = grigliaBloccaggio(ret, sulIdeale(contorno, warp), par, v ? (p) => v.bordi.some((b) => dentroBordo(b, p)) : undefined);
  if (warp) {
    g.contorno = mappaBlocchi(g.contorno, warp);
    g.griglia = mappaBlocchi([g.griglia], warp)[0] ?? [];
  }
  const blocchi = [...g.contorno, g.griglia].filter((b) => b.length > 1);
  // dal contorno alla griglia il filo non si stacca: pochi millimetri di impuntura sul bordo
  if (g.contorno.length === 1 && g.griglia.length > 1 && blocchi.length === 2) {
    const [bordo, griglia] = blocchi;
    const da = bordo[bordo.length - 1], a = griglia[0];
    const n = Math.max(1, Math.ceil(Math.hypot(a.x - da.x, a.y - da.y) / par.puntoGriglia));
    const passaggio = Array.from({ length: n }, (_, i) => ({ x: da.x + ((a.x - da.x) * (i + 1)) / n, y: da.y + ((a.y - da.y) * (i + 1)) / n }));
    blocchi.splice(0, 2, [...bordo, ...passaggio.slice(0, -1), ...griglia]);
  }
  return { numero: 2, nome: 'Griglia che blocca i materiali', blocchi, punti: conta(blocchi), linee: g.linee };
}

/** Il punto dei passaggi fra un rombo e l'altro nelle basi, mm. */
export const PASSO_PASSAGGI_BASE = 3;

/** Le aree di scarico: le tinte che le segnano e quanto alleggerire (50 = metà delle passate). */
export type Scarico = { colori: string[]; percento: number };

/**
 * Una base: le zone di una tinta riempite col suo pattern, a righe da sinistra, coi passaggi sui bordi
 * dei rombi — esattamente come Pattern a zone con quella tinta su un ago solo. Con le AREE DI SCARICO
 * (Lorenzo, 15/09: «come in Pattern a zone») dentro i loro contorni i zig-zag hanno meno passate: è lo
 * stesso ruolo e lo stesso motore, non una copia. Le AREE VUOTE (`vuoti`) sono buchi del ritaglio, come nel
 * Generatore pattern: il motivo si ferma sul loro bordo e i raccordi ci camminano sopra.
 */
export function stopBase(
  numero: 3 | 4, zone: Zona[], colore: string, config: PatternConfig, scarico?: Scarico, vuoti: Vuoti | null = null,
  /** Per il cambio spolina: la fila di rombi di un punto, e dove non conviene mettere uno scarico (sul bordo del pezzo). */
  spolina?: { filaDi: (p: Punto) => number; aFile: boolean; evita: (p: Punto) => boolean },
): Stop & { zone: number } {
  const nome = numero === 3 ? 'Base pattern 1' : 'Base pattern 2';
  if (!colore) return { numero, nome, blocchi: [], punti: 0, zone: 0 };
  const zz = zone.map((z, i) => makeZone({ id: `z${i}`, color: z.color ?? '', points: z.points }));
  const roles: Record<string, ZoneRole> = { [colore]: { pattern: 'A', angleDeg: 0 } };
  const alleggerisci = scarico && scarico.percento > 0 && scarico.colori.length > 0;
  if (alleggerisci) for (const c of scarico.colori) if (c !== colore) roles[c] = { pattern: RELIEF_ROLE, angleDeg: 0 };
  const piano = buildZonePlan(zz, {
    roles,
    patterns: { A: alleggerisci ? { ...config, reliefPercent: scarico.percento } : config },
    marginMm: 2,
    rowHeightMm: 0,
    travelMode: 'edges',
    travelStitchMm: PASSO_PASSAGGI_BASE,
    cleanupMinStitchMm: 0,
    outerMarginMm: 0,
    ...(vuoti ? { voids: vuoti.bordi.map((b) => b.punti) } : {}),
    ...(spolina?.aFile ? { rowOf: (z) => spolina.filaDi(z.centroid) } : {}),
  });
  const blocchi = (piano.layers[0]?.polylines ?? []).map((pl) => pl.map((p) => ({ x: p.x, y: p.y })));
  if (!spolina) return { numero, nome, blocchi, punti: conta(blocchi), zone: piano.stitches.length };
  // gli oggetti: i rombi. Ognuno comincia e finisce sul suo bordo, e lì cammina lo scarico: lo copre la cornice
  const pezzi = new Map(piano.sequence.map((s) => [s, s.polylines.map((pl): Punto[] => pl.map((p) => ({ x: p.x, y: p.y })))]));
  // un'area vuota può tagliare un rombo in più pezzi (`z5-1`, `z5-2`): ognuno è un oggetto, e lo scarico cammina sul bordo del rombo intero
  const pezzoDi = new Map(piano.stitches.map((s) => [s.zone.id, s.zone]));
  const interi = new Map(zz.map((z) => [z.id, z]));
  const rombi = piano.sequence.flatMap((pezzo, posto) => {
    if (pezzo.kind !== 'zona') return [];
    const parte = pezzoDi.get(pezzo.zoneId!)!, zona = interi.get(parte.id) ?? interi.get(parte.id.replace(/-\d+$/, ''))!, tratti = pezzi.get(pezzo)!, inizio = tratti[0][0], ultimo = tratti[tratti.length - 1], fine = ultimo[ultimo.length - 1];
    return [{
      posto, fila: spolina.filaDi(parte.centroid),
      attacco: () => [...scaricoSulBordo(zona.points, inizio, spolina.evita).reverse(), inizio],
      stacco: () => [fine, ...scaricoSulBordo(zona.points, fine, spolina.evita)],
    }];
  });
  const divisibile: Divisibile = {
    oggetti: rombi.length,
    parte: (da, a) => [rombi[da].attacco(), ...piano.sequence.slice(rombi[da].posto, rombi[a].posto + 1).flatMap((s) => pezzi.get(s)!), rombi[a].stacco()],
    fineRiga: (i) => rombi[i].fila !== rombi[i + 1]?.fila,
  };
  return { numero, nome, blocchi, punti: conta(blocchi), zone: piano.stitches.length, divisibile };
}

/** Gli oggetti di linee e cornice: si tagliano dove nascono, sul reticolo ideale, e poi si portano sul pezzo vero. */
const aOggetti = (ris: { blocchi: Punto[][]; oggetti: Oggetto[] }, warp?: Warp): Divisibile => ({
  oggetti: ris.oggetti.length,
  parte: (da, a) => { const t = trattiDegliOggetti(ris.blocchi, ris.oggetti, da, a); return warp ? mappaBlocchi(t, warp) : t; },
  fineRiga: (i) => ris.oggetti[i].fineRiga,
});

export function stopLinee(
  ret: Reticolo, contorno: Punto[] | Sagoma, par: ParametriLinee,
  scarico: Punto[][] = [], contornoTermogarze: Punto[][] = [], warp?: Warp, vuoti: Vuoti | null = null,
): Stop & { risultato: RisultatoLinee } {
  const ideali = (aree: Punto[][]) => (warp ? anelliIdeali(aree, warp) : aree);
  const ideale = generaLinee(ret, sulIdeale(contorno, warp), par, ideali(scarico), ideali(contornoTermogarze), vuoti && warp ? vuotiIdeali(vuoti, warp) : vuoti);
  let risultato = ideale;
  // Sul cartamodello curvo i tratti nascono sul reticolo ideale e si portano sul disegno vero; gli ingombri
  // di fermi e barre restano ideali, perché la cornice (che lavora lì) li vuole lì.
  if (warp) risultato = { ...risultato, blocchi: mappaBlocchi(risultato.blocchi, warp) };
  return { numero: 5, nome: 'Linee orizzontali e verticali', blocchi: risultato.blocchi, punti: risultato.conteggi.punti, risultato, divisibile: aOggetti(ideale, warp) };
}

/** Lo stop 6. `ingombri` sono fermi e barre dello stop 5: la cornice non ci passa sopra. */
export function stopCornice(
  ret: Reticolo, contorno: Punto[] | Sagoma, par: ParametriCornice, ingombri: Ingombro[] = [], scarico: Punto[][] = [], warp?: Warp, vuoti: Vuoti | null = null,
): Stop & { risultato: RisultatoCornice } {
  const ideale = generaCornice(ret, sulIdeale(contorno, warp), par, ingombri, warp ? anelliIdeali(scarico, warp) : scarico, vuoti && warp ? vuotiIdeali(vuoti, warp) : vuoti);
  let risultato = ideale;
  if (warp) risultato = { ...risultato, blocchi: mappaBlocchi(risultato.blocchi, warp) };
  return { numero: 6, nome: 'Cornice nei rombi', blocchi: risultato.blocchi, punti: risultato.conteggi.punti, risultato, divisibile: aOggetti(ideale, warp) };
}

/** I nomi degli stop della bordatura, nell'ordine in cui si cuciono. */
export const NOMI_BORDATURA: Record<number, string> = {
  7: 'Bordatura — raso obliquo',
  8: 'Bordatura — raso dritto',
  9: 'Bordatura — cordoncino',
  10: 'Bordatura — linee',
};

/**
 * Gli stop 7-10, la bordatura sulle linee date. `sagoma` dice da che parte è il pezzo; `passoFermiStop5` è
 * il pezzo di cordoncino più lungo delle linee orizzontali, da cui partono i fermi.
 */
export function stopBordatura(
  linee: LineaBordo[], par: ParametriBordatura, sagoma?: Sagoma, passoFermiStop5?: number,
): { stop: Stop[]; risultato: RisultatoBordatura } {
  const risultato = generaBordatura(linee, par, sagoma, passoFermiStop5);
  const parti = [risultato.obliquo, risultato.dritto, risultato.cordoncino, risultato.linee];
  const stop = parti.map((blocchi, i) => ({ numero: 7 + i, nome: NOMI_BORDATURA[7 + i], blocchi, punti: conta(blocchi), divisibile: unOggettoPerTratto(blocchi, risultato.scarichi[i]) }));
  return { stop, risultato };
}

/**
 * Il PUNTO MINIMO di tutto il programma (Lorenzo, 16/09: «un vincolo globale che evita i passaggi sotto
 * un tot di millimetri, di default 0,5»): nessun punto più corto, in nessuno stop. È la pulizia del core
 * (R3), la stessa degli altri tool: il primo e l'ultimo punto di ogni tratto restano.
 */
export function conPuntoMinimo(s: Stop, minimoMm: number): Stop {
  if (!(minimoMm > 0)) return s;
  const blocchi = s.blocchi.map((b) => enforceMinStitch(b, minimoMm) as Punto[]);
  return { ...s, blocchi, punti: conta(blocchi) };
}

/** L'ultimo punto di ogni tratto, che la pulizia qui sopra lascia stare: non più corto del minimo, e arriva dove arrivava. */
export function conUltimoLungo(s: Stop, minimoMm: number, vuoti: Vuoti | null): Stop {
  const blocchi = ultimoPuntoLungo(s.blocchi, minimoMm, vuoti);
  return { ...s, blocchi, punti: conta(blocchi) };
}

/**
 * Lo stop senza il filo che cade nelle aree vuote: dove il filo le attraversava ora cammina sul loro bordo, dalla
 * parte più corta (Lorenzo, 2026-12-15). `evita` dice dove non conviene passare (fuori dal pezzo).
 */
export function conVuoti(s: Stop, vuoti: Vuoti | null, passoMm: number, minimoMm: number, evita?: (p: Punto) => boolean): Stop {
  if (!vuoti) return s;
  // le basi (stop 3 e 4) si cuciono a colonne: attorno alla punta di un vuoto un giro per parte, non uno per colonna
  const base = s.numero === 3 || s.numero === 4;
  const { blocchi } = fuoriDaiVuoti(base ? s.blocchi.map((b) => unGiroPerParte(b, vuoti, passoMm, minimoMm)) : s.blocchi, vuoti, passoMm, minimoMm, evita);
  return { ...s, blocchi, punti: conta(blocchi) };
}

/**
 * I tratti che si toccano diventano un tratto solo. Le basi escono dal motore delle zone a pezzi (una zona,
 * un passaggio), attaccati capo a capo; ma nel DST ogni pezzo nuovo è un SALTO, anche se lungo 0 mm: sul
 * dietro M3641 erano 315 salti fra base 1 e base 2 (Lorenzo, 16/09: «fa ancora tanti salti»).
 */
export function unisciTratti(s: Stop, tolleranzaMm = 0.05): Stop {
  const blocchi: Punto[][] = [];
  for (const b of s.blocchi) {
    if (b.length < 2) continue;
    const prima = blocchi[blocchi.length - 1];
    const fine = prima?.[prima.length - 1];
    if (prima && Math.hypot(b[0].x - fine.x, b[0].y - fine.y) <= tolleranzaMm) prima.push(...b.slice(1));
    else blocchi.push(b.slice());
  }
  return { ...s, blocchi, punti: conta(blocchi) };
}

/**
 * Lo stop diviso per il cambio spolina: ogni pezzo finisce alla fine di un oggetto, con gli scarichi compresi non supera
 * `massimo`, e comincia e finisce con uno scarico. Uno stop che ci sta intero prende solo gli scarichi. `finisci` è la
 * pulizia di sempre (tratti uniti, punto minimo, aree vuote), che vale per ogni pezzo come per uno stop intero.
 * `oggettoPiuLungo` sono i punti dell'oggetto più lungo, quando da solo supera il massimo.
 */
export function dividiStop(s: Stop, massimo: number, finisci: (s: Stop) => Stop): { stop: Stop[]; oggettoPiuLungo: number } {
  const d = s.divisibile;
  if (!d || !d.oggetti) {
    const intero = finisci(s);
    return { stop: [intero], oggettoPiuLungo: intero.punti > massimo ? intero.punti : 0 };
  }
  const grezzo = (da: number, a: number): Stop => { const blocchi = d.parte(da, a); return { numero: s.numero, nome: s.nome, blocchi, punti: conta(blocchi) }; };
  const intero = finisci(grezzo(0, d.oggetti - 1));
  if (intero.punti <= massimo) return { stop: [intero], oggettoPiuLungo: 0 };

  const soli = Array.from({ length: d.oggetti }, (_, i) => grezzo(i, i)), puliti = soli.map((o) => finisci(o).punti);
  const passaggi = soli.slice(1).map((o, i) => Math.max(0, conta(d.parte(i, i + 1)) - soli[i].punti - o.punti));
  // la somma dei singoli non è il pezzo al punto (la pulizia lavora anche sulle giunte): se un pezzo sfora, si rifà più stretto
  for (let limite = massimo; ; ) {
    const gruppi = raggruppaOggetti(puliti, passaggi, limite, d.fineRiga);
    const pezzi = gruppi.map(([da, a]) => finisci(grezzo(da, a)));
    const troppo = Math.max(0, ...pezzi.map((p, i) => (gruppi[i][0] < gruppi[i][1] ? p.punti - massimo : 0)));
    if (troppo > 0) { limite -= troppo; continue; }
    return {
      stop: pezzi.map((p, i) => (pezzi.length > 1 ? { ...p, parte: { indice: i + 1, su: pezzi.length } } : p)),
      oggettoPiuLungo: Math.max(0, ...pezzi.map((p) => p.punti).filter((n) => n > massimo)),
    };
  }
}

/** Il nome corto di uno stop: 4, o 4.2 se è il secondo pezzo del quarto. */
export const siglaStop = (s: Stop) => (s.parte ? `${s.numero}.${s.parte.indice}` : `${s.numero}`);

/** Colore d'anteprima e d'export dello stop: la palette categoriale del DS, uno per stop. */
export const coloreStop = (numero: number) => PATTERN_INKS[(numero - 1) % PATTERN_INKS.length];

/** Gli stop in ordine, uno strato per stop: in DST ogni strato è un cambio-colore (R31). */
export function stratiProgramma(stop: Stop[]): ExportLayer[] {
  return stop
    .slice()
    .sort((a, b) => a.numero - b.numero)
    .filter((s) => s.blocchi.some((b) => b.length > 1))
    .map((s) => ({ id: `stop-${siglaStop(s).replace('.', '-')}`, color: coloreStop(s.numero), polylines: s.blocchi }));
}

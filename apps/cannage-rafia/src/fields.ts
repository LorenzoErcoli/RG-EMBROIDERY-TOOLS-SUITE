// Schema del pannello di "Cannage rafia".
// Struttura canonica DS (patterns/workspace.md, Testa A "sorgente-guidata"): la misura nasce dal disegno.
//   TESTA sempre aperta → 01 Cartamodello (sezioneSorgente di @rg/ui/anatomia) · 02 Colori e ruoli (le costruisce tool.ts).
//   CORPO in accordion → 03 Programma · 04 Stop 1 e 2 · 05 Stop 3 e 4 · 06 Stop 5 · 07 Stop 6 · 08 Stop 7-10.
// Etichette e unità come in REVISIONE-PARAMETRI.md: unità sempre nello slot, mai nel testo.
import { PARAMETRI_DAVANTI, PARAMETRI_LATO, type ParametriLinee } from './linee';
import { PARAMETRI_STOP, type ParametriStop } from './stop';
import { PARAMETRI_CORNICE, type ParametriCornice } from './cornice';
import { PARAMETRI_BORDATURA, type ParametriBordatura } from './bordatura';

export type NumField = { kind: 'num'; name: string; label: string; unit?: string; min?: number; step: number; help?: string };
export type CheckField = { kind: 'check'; name: string; label: string; help?: string };
export type Field = NumField | CheckField;

export type Valori = Record<string, number | boolean>;

/**
 * I parametri dello stop 5 (le linee). La soglia degli oggetti nel pannello è in %, nel motore è una
 * frazione: la conversione sta SOLO in `valoriDa` e `parametriDa`, così non si sbaglia da due parti.
 */
export const LINEE_FIELDS: Field[] = [
  { kind: 'num', name: 'passateCordoncino', label: 'Passate del cordoncino', min: 1, step: 2 },
  { kind: 'num', name: 'puntoMaxCordoncino', label: 'Punto massimo nel cordoncino', unit: 'mm', min: 0, step: 0.1, help: '0 = un punto per passata' },
  { kind: 'num', name: 'passateVerticali', label: 'Passate di scalette e meandri', min: 1, step: 2 },
  { kind: 'num', name: 'puntoMaxCorsa', label: 'Punto massimo del filo singolo', unit: 'mm', min: 0.5, step: 0.5 },
  { kind: 'num', name: 'lunghezzaPezzo', label: 'Lunghezza di un pezzo di cordoncino', unit: 'mm', min: 1, step: 0.1, help: 'oltre questa, più la soglia, il pezzo diventa due (con un fermo in più)' },
  { kind: 'num', name: 'lunghezzaMattoncino', label: 'Lunghezza di un mattoncino', unit: 'mm', min: 1, step: 0.1, help: 'lo stesso, per scalette e meandri' },
  { kind: 'num', name: 'sogliaOggetti', label: 'Soglia per aggiungere oggetti', unit: '%', min: 0, step: 5, help: 'di quanto un oggetto può allungarsi col rombo prima di dividersi' },
  { kind: 'num', name: 'sporgenzaSinistra', label: 'Sporgenza a sinistra', unit: 'mm', min: 0, step: 0.5, help: 'le linee partono fuori dal pezzo di tanto' },
  { kind: 'num', name: 'sporgenzaDestra', label: 'Sporgenza a destra', unit: 'mm', min: 0, step: 0.5, help: 'le linee arrivano fino in fondo e finiscono fuori dal pezzo di tanto, come a sinistra' },
  { kind: 'num', name: 'allargamentoFinestre', label: 'Allargamento delle finestre', unit: 'mm', min: 0, step: 0.5, help: 'dove la cornice attraversa la linea la finestra si allarga di tanto per parte: i fermi si allontanano e gli uncini ci stanno in mezzo; 0 = come nel DST M1404' },
  { kind: 'num', name: 'margineVerticale', label: 'Margine in alto e in basso', unit: 'mm', min: 0, step: 0.5, help: 'scalette, meandri e barre si fermano a questa distanza dal bordo' },
  { kind: 'num', name: 'puntoPassaggioBordo', label: 'Punto dei passaggi sul bordo', unit: 'mm', min: 0.5, step: 0.5 },
  { kind: 'num', name: 'passateScarico', label: 'Passate nelle aree di scarico', min: 0, step: 1, help: 'dentro le tinte marcate «Area di scarico» cordoncini, scalette, meandri e zig-zag (fermi e barre) si cuciono con queste passate invece di quelle sopra; 0 = come sopra' },
  { kind: 'check', name: 'termogarze', label: 'Contorno per le termogarze' },
  { kind: 'num', name: 'puntoTermogarze', label: 'Punto del contorno termogarze', unit: 'mm', min: 0.5, step: 0.5 },
];

/**
 * Quello che vale per tutto il programma. Il punto minimo (Lorenzo, 16/09): nessun punto sotto questa misura, in nessuno stop.
 * Stesso nome ed etichetta dei preset del Generatore pattern: è la stessa domanda.
 */
export const PROGRAMMA_FIELDS: Field[] = [
  { kind: 'num', name: 'puntoMinimo', label: 'Punto minimo', unit: 'mm', min: 0, step: 0.1, help: 'vale per tutti gli stop: i punti più corti di così si tolgono; 0 = niente' },
  { kind: 'num', name: 'distanzaVuoti', label: 'Distanza dalle aree vuote', unit: 'mm', min: 0, step: 0.1, help: 'dentro le tinte marcate «Area vuota» non si ricama; il ricamo si ferma, e i passaggi camminano, a questa distanza dal loro bordo; 0 = fino al bordo' },
  { kind: 'check', name: 'dividiSpolina', label: 'Dividi gli stop per il cambio spolina', help: 'ogni stop si interrompe solo a oggetto finito (un rombo, un giro di cornice, una linea), con uno scarico di 1 cm alla fine e all’inizio' },
  { kind: 'num', name: 'puntiSpolina', label: 'Punti per spolina', min: 1000, step: 1000, help: 'il massimo di uno stop, scarichi compresi; conta solo se la divisione è accesa, e riparte a ogni stop' },
];

/**
 * I valori di partenza di quello che vale per tutto il programma: il punto minimo e la distanza dalle aree vuote
 * (0: il ricamo arriva al bordo; Lorenzo, 2026-12-15). La divisione per il cambio spolina è spenta; i 25.000 punti sono
 * la sua misura (*«facciamo 25»*), e sono un massimo: nessuno stop li supera.
 */
export const PROGRAMMA_VALORI: Valori = { puntoMinimo: 0.5, distanzaVuoti: 0, dividiSpolina: false, puntiSpolina: 25000 };

/** I parametri degli stop 1 (contorno a impunture) e 2 (griglia che blocca i materiali). */
export const STOP_FIELDS: Field[] = [
  { kind: 'num', name: 'puntoContorno', label: 'Punto del contorno a impunture', unit: 'mm', min: 1, step: 0.5, help: 'stop 1, e il contorno all’inizio dello stop 2' },
  { kind: 'num', name: 'puntoGriglia', label: 'Punto della griglia', unit: 'mm', min: 1, step: 0.5 },
  { kind: 'num', name: 'rientroGriglia', label: 'Rientro della griglia dal contorno', unit: 'mm', min: 0, step: 0.5, help: 'la griglia si ferma a questa distanza dal bordo del pezzo; lì il filo passa da una linea all’altra' },
  { kind: 'num', name: 'lineaMinima', label: 'Linea di griglia più corta', unit: 'mm', min: 0, step: 1, help: 'i pezzi di linea più corti di così, negli angoli, non si cuciono' },
];

/**
 * Le basi: quanto scaricare nelle aree di scarico. Stesso nome, etichetta e unità di Generatore pattern
 * e Pattern a zone (R28): è la stessa domanda.
 */
export const BASI_FIELDS: Field[] = [
  { kind: 'num', name: 'reliefPercent', label: 'Scarico nelle aree', unit: '%', min: 0, step: 5, help: 'dentro le tinte marcate «Area di scarico» le basi hanno meno passate: 50 = metà; 0 = niente' },
  { kind: 'num', name: 'ingrandimento1', label: 'Ingrandisci il pattern della base 1', unit: '%', min: 50, step: 5, help: 'tutte le misure del pattern in proporzione, come nel Generatore pattern; la distanza fra i fili resta quella; 100 = com’è' },
  { kind: 'num', name: 'ingrandimento2', label: 'Ingrandisci il pattern della base 2', unit: '%', min: 50, step: 5, help: 'lo stesso per la base 2' },
];

/** I valori di partenza delle basi (scarico del 50% nelle aree di scarico, pattern alla loro misura). */
export const BASI_VALORI: Valori = { reliefPercent: 50, ingrandimento1: 100, ingrandimento2: 100 };

/**
 * Lo stop 6, la cornice. Anche qui la soglia è in % nel pannello e frazione nel motore: la conversione
 * sta SOLO in `valoriCorniceDa` e `parametriCorniceDa`.
 */
export const CORNICE_FIELDS: Field[] = [
  { kind: 'num', name: 'passateOrizzontale', label: 'Passate dell’orizzontale', min: 1, step: 2 },
  { kind: 'num', name: 'passateVerticale', label: 'Passate della verticale', min: 1, step: 1 },
  { kind: 'num', name: 'lunghezzaOrizzontale', label: 'Lunghezza dell’orizzontale', unit: 'mm', min: 0.5, step: 0.1, help: 'metà nel pattern 1 e metà nel pattern 2: il centro sta sempre sul lato del rombo' },
  { kind: 'num', name: 'lunghezzaVerticale', label: 'Lunghezza della verticale', unit: 'mm', min: 0.5, step: 0.1 },
  { kind: 'num', name: 'irregolarita', label: 'Irregolarità', unit: 'mm', min: 0, step: 0.1, help: 'di quanto al massimo un uncino è più lungo o più corto degli altri; 0 = tutti uguali' },
  { kind: 'num', name: 'rientro', label: 'Rientro dal bordo', unit: 'mm', min: 0, step: 0.5, help: 'distanza minima dal bordo del pezzo: un’orizzontale che ci arriva più vicino non si cuce, una verticale si accorcia' },
  { kind: 'num', name: 'sogliaUncini', label: 'Soglia per aggiungere uncini', unit: '%', min: 0, step: 5, help: 'di quanto il passo può allungarsi col rombo prima che gli uncini aumentino' },
  { kind: 'num', name: 'puntoPassaggio', label: 'Punto dei passaggi', unit: 'mm', min: 0.5, step: 0.5 },
  { kind: 'num', name: 'passateScarico', label: 'Passate nelle aree di scarico', min: 0, step: 1, help: 'dentro le tinte marcate «Area di scarico» gli uncini si cuciono con queste passate invece di quelle sopra; 0 = come sopra' },
];

/**
 * La bordatura, stop 7-10 (Lorenzo, 16/09). I valori sono quelli del DST M1424 (doppio passaggio). Singola o
 * doppia non è qui: si sceglie linea per linea, col ruolo nel disegno o col clic in anteprima.
 */
export const BORDATURA_FIELDS: Field[] = [
  { kind: 'num', name: 'uscita', label: 'Uscita oltre la linea', unit: 'mm', min: 0, step: 0.1, help: 'la linea disegnata o scelta è il lato esterno: la bordatura esce di tanto verso fuori e cresce verso dentro' },
  { kind: 'num', name: 'sporgenzaEstremi', label: 'Sporgenza ai capi', unit: 'mm', min: 0, step: 0.5, help: 'di quanto va oltre i capi di una linea aperta' },
  { kind: 'num', name: 'passoObliquo', label: 'Passo del raso obliquo', unit: 'mm', min: 0.2, step: 0.1, help: 'distanza fra due punti sullo stesso lato: densità bassa' },
  { kind: 'num', name: 'angoloObliquo', label: 'Inclinazione del raso obliquo', unit: '°', min: 10, step: 5 },
  { kind: 'num', name: 'sbordoDritto', label: 'Sbordo del raso dritto', unit: 'mm', min: 0, step: 0.1, help: 'di quanto il raso dritto esce oltre l’obliquo, verso fuori' },
  { kind: 'num', name: 'passoDritto', label: 'Passo del raso dritto', unit: 'mm', min: 0.2, step: 0.05 },
  { kind: 'num', name: 'altezzaCordoncino', label: 'Altezza del cordoncino', unit: 'mm', min: 0.3, step: 0.1, help: 'a liscio sul bordo esterno' },
  { kind: 'num', name: 'passoCordoncino', label: 'Passo del cordoncino', unit: 'mm', min: 0.2, step: 0.05 },
  { kind: 'num', name: 'primaLinea', label: 'Prima linea dal bordo esterno', unit: 'mm', min: 0, step: 0.1 },
  { kind: 'num', name: 'distanzaLinee', label: 'Distanza fra le due linee', unit: 'mm', min: 0.5, step: 0.1, help: 'solo nella doppia: i fermi della seconda sono a metà passo' },
  { kind: 'num', name: 'passoFermi', label: 'Passo dei fermi', unit: 'mm', min: 0, step: 0.5, help: '0 = il pezzo più lungo delle linee orizzontali (stop 5); più alto per allargarli' },
  { kind: 'num', name: 'passateLinea', label: 'Passate delle linee', min: 1, step: 2 },
  { kind: 'num', name: 'altezzaFermo', label: 'Altezza dei fermi', unit: 'mm', min: 0.5, step: 0.1 },
];

export function parametriBordaturaDa(v: Valori): ParametriBordatura {
  const p: Record<string, unknown> = { ...PARAMETRI_BORDATURA };
  for (const f of BORDATURA_FIELDS) {
    const x = v[f.name];
    if (f.kind === 'check') { if (typeof x === 'boolean') p[f.name] = x; }
    else if (typeof x === 'number' && Number.isFinite(x)) p[f.name] = x;
  }
  return p as ParametriBordatura;
}

export function valoriCorniceDa(par: ParametriCornice): Valori {
  const src = par as unknown as Record<string, number>;
  const out: Valori = {};
  for (const f of CORNICE_FIELDS) out[f.name] = f.name === 'sogliaUncini' ? Math.round(par.sogliaUncini * 1000) / 10 : src[f.name];
  return out;
}

export function parametriCorniceDa(v: Valori): ParametriCornice {
  const p: Record<string, unknown> = { ...PARAMETRI_CORNICE };
  for (const f of CORNICE_FIELDS) {
    const x = v[f.name];
    if (typeof x === 'number' && Number.isFinite(x)) p[f.name] = f.name === 'sogliaUncini' ? x / 100 : x;
  }
  return p as ParametriCornice;
}

export function valoriDa(par: ParametriLinee): Valori {
  const src = par as unknown as Record<string, number | boolean>;
  const out: Valori = {};
  for (const f of LINEE_FIELDS) out[f.name] = f.name === 'sogliaOggetti' ? Math.round(par.sogliaOggetti * 1000) / 10 : src[f.name];
  return out;
}

export function parametriDa(v: Valori): ParametriLinee {
  const p: Record<string, unknown> = { ...PARAMETRI_DAVANTI };
  for (const f of LINEE_FIELDS) {
    const x = v[f.name];
    if (f.kind === 'check') p[f.name] = Boolean(x);
    else if (typeof x === 'number' && Number.isFinite(x)) p[f.name] = f.name === 'sogliaOggetti' ? x / 100 : x;
  }
  return p as ParametriLinee;
}

export function parametriStopDa(v: Valori): ParametriStop {
  const p: Record<string, unknown> = { ...PARAMETRI_STOP };
  for (const f of STOP_FIELDS) { const x = v[f.name]; if (typeof x === 'number' && Number.isFinite(x)) p[f.name] = x; }
  return p as ParametriStop;
}

/** I due modi di cucire le linee visti nei DST: il davanti è il riferimento (Lorenzo), il lato un'alternativa. */
export const PRESET_LINEE: { id: string; label: string; parametri: ParametriLinee }[] = [
  { id: 'davanti', label: 'Davanti — riferimento', parametri: PARAMETRI_DAVANTI },
  { id: 'lato', label: 'Lato — alternativa (punto corto)', parametri: PARAMETRI_LATO },
];

/**
 * I pattern di partenza delle basi. Nel DST M1404 la base del pattern 1 ha un punto mediano di 1,87 mm
 * e quella del pattern 2 di 2,5: sono il passo delle colonne dei due cannage di riferimento.
 */
export const BASI_PREDEFINITE = { p1: 'CANNAGE BASE — LEGGERO', p2: 'CANNAGE BASE — PIENA' };

/** Le stesse modalità di scala del Generatore pattern (è lo stesso importer). */
export const SCALE_MODES: [string, string][] = [
  ['illustrator-72dpi', 'Illustrator 72 dpi'],
  ['auto', 'Auto: unità fisiche, altrimenti ViewBox = mm'],
  ['viewbox-mm', 'ViewBox = mm'],
  ['custom-size', 'Dimensione reale custom'],
];

// PATTERN A MACCHIE (Lorenzo, 2026-10-08): un pannello col suo pattern di base — anche quello che cambia dal
// bordo al centro — e dentro le macchie del disegno un raso, con sopra lo STESSO punto della base.
//
// Le sue decisioni:
// - «ogni macchia riempita con il proprio punto autonomo»; tre stop: la base, il raso di tutte le macchie, il
//   punto sopra di tutte («ho bisogno che le macchie siano divise in 2 stop, lo stop del raso e lo stop del
//   punto sopra»);
// - il raso è verticale, e si può SFRANGIARE (le righe finiscono a lunghezze diverse: niente bordo netto);
// - lo stesso filo; i passaggi nascosti dove si può, altrimenti salti «che puliamo dopo»;
// - «per ora non bucare la base, lasciala tutta intera»;
// - (2026-10-08, dopo la prima prova) «non ricamare tra una macchia e l'altra»: fra due macchie si salta, mai un
//   passaggio sulla base; «puoi gestire tu ingresso e uscita»: si entra dove conviene (un passaggio SOTTO il raso
//   porta all'inizio delle righe) e si esce dal lato della macchia che viene dopo;
// - il punto sopra «fuori dalla macchia non deve mai andare: piuttosto si elimina una parte più corposa»;
// - «si potrebbero provare ad alterare le macchie per farle avvicinare»: i PONTI, facoltativi.
//
// Il punto sopra le macchie NON è un pattern nuovo: è la base stessa, generata una volta sola su tutto il
// pannello e tagliata sul contorno di ogni macchia. Così dentro la macchia il punto riprende esattamente il
// disegno di fuori, al millesimo.
import { buildParallelFill, clipSegmentToPolygon, distanceToBoundary, enforceMinStitch, pointInPolygon, polygonArea, simplifyPolyline, type Point, type Polyline } from '@rg/core';
import { generateFinalPatternPoints, type ImportedBoundary, type PatternConfig } from '@rg/pattern-grammar';

/** I parametri che ogni riempimento ha per sé. Il 1° livello li ha con questi nomi, il 2° e il 3° con un 2 o un 3 in fondo. */
export const DEL_LIVELLO = ['daSinistra', 'rasoAngolo', 'rasoInterlinea', 'rasoPuntoMax', 'rasoFase', 'sfrangiatura', 'sfrangiaturaFuori', 'riempimento', 'frangiaMin', 'frangiaMax'] as const;
type DelLivello = {
  daSinistra: boolean; rasoAngolo: number; rasoInterlinea: number; rasoPuntoMax: number; rasoFase: number;
  sfrangiatura: number; sfrangiaturaFuori: number; riempimento: Riempimento; frangiaMin: number; frangiaMax: number;
};
/** Di chi sono i parametri: il livello (niente, 2, 3) e, per il suo secondo riempimento, una B. */
export type Suffisso = '' | '2' | '3' | 'B' | '2B' | '3B';
type ConSuffisso<S extends string> = { [K in keyof DelLivello as `${K}${S}`]: DelLivello[K] };

/**
 * LE STESSE MACCHIE, DUE RIEMPIMENTI (Lorenzo, 2026-12-29: «una macchia venga usata per fare due riempimenti sovrapposti, uno
 * sfrangiato e uno normale… vorrei usare una sola due volte per avere anche più controllo»): con `doppia` (`doppia2`,
 * `doppia3`) le macchie del livello si cuciono due volte, una dopo l'altra, in due stop. Il primo riempimento ha i parametri
 * del livello, il secondo i suoi (gli stessi nomi con una B in fondo).
 */
type SecondiRiempimenti = { doppia: boolean; doppia2: boolean; doppia3: boolean } & ConSuffisso<'B'> & ConSuffisso<'2B'> & ConSuffisso<'3B'>;

export type ParametriMacchie = SecondiRiempimenti & {
  /**
   * LA BASE E IL PUNTO SOPRA SOLO SE RICHIESTI (Lorenzo, 2026-11-03: «il punto speciale sopra deve essere qualcosa che non
   * deve esserci per forza, ma solo se richiesto e lo stesso vale per la base. magari io chiedo solo di fare le macchie»).
   * Spenti tutti e due, solo il raso: niente pattern, e il pannello non serve. I progetti di prima li riaprono accesi.
   */
  conBase: boolean;
  conSopra: boolean;
  /**
   * IL SECONDO LIVELLO DI MACCHIE (Lorenzo, 2026-11-03): dove una macchia del primo livello sta sotto una del secondo si
   * ferma, ed entra sotto il secondo solo di tanti mm (Lorenzo: il chiaro si ferma sotto lo scuro).
   */
  secondoMargine: number;
  /**
   * I LIVELLI SOVRAPPOSTI (Lorenzo, 2026-11-06: «il livello 2 non deve bucare il livello 1 ma deve sovrapporsi»; scelto
   * «tutti interi»): ogni livello si cuce intero e quelli sopra gli si cuciono sopra. Spento: ognuno si ferma sotto quelli
   * sopra, di `secondoMargine` (com'era dal 2026-11-03).
   */
  sovrapposti: boolean;
  /**
   * L'ORDINE DEI RIEMPIMENTI (Lorenzo, 2026-12-29: «se volessi per esempio che uno della doppia macchia andasse in cima? insomma
   * come posso muovere i vari livelli come pare a me?»): dal primo che si cuce all'ultimo, il livello (1, 2, 3) e, per il suo
   * secondo riempimento, una B. Chi sta dopo si cuce sopra. Si legge con `ordineDeiRiempimenti`.
   */
  ordineRiempimenti: string;
  /**
   * IL TAGLIO SUI SALTI LUNGHI (Lorenzo, 2026-11-06: «Manca la gestione dei salti sui passaggi sopra un tot, sia un dst che
   * nel rimandalo a stilista»; scelto «salto lungo → taglio»): nel DST un salto più lungo di tanti mm porta il taglio del
   * filo. Non cambia il ricamo: lo usa l'export (`tagliDeiSalti`). 0 = mai.
   */
  tagliaOltre: number;
  /**
   * OGGETTI STACCATI IN STILISTA (Lorenzo, 2026-12-30: «vorrei che i salti fossero fatti in stilista e che quindi le macchie
   * siano isolate oggetti in sequenza»): col ritorno in Stilista ogni stop si divide in più oggetti, sullo stesso ago, dove
   * il DST taglierebbe il filo (`tagliaOltre`). Non cambia il ricamo: lo usa l'invio (`staccaAiTagli`).
   */
  staccaInStilista: boolean;
  /**
   * ZERO SALTI NEL PRIMO LIVELLO (Lorenzo, 2026-11-03: «deve passare sotto il raso che c'è sopra, andando a zero di salti»;
   * misurato il suo disegno, le macchie del secondo livello quasi non si toccano, e ha scelto «punti corti a vista»): dove
   * il filo fra due macchie non può restare coperto attraversa lo spazio a vista, al più di tanti mm per volta. 0 = si salta.
   */
  secondoVista: number;
  /**
   * I PARAMETRI DEL SECONDO LIVELLO (Lorenzo, 2026-11-03: «ogni livello di macchia deve avere il suo pannellino dei
   * parametri»): gli stessi del raso, del primo livello (`daSinistra`, `rasoAngolo`, …) e del secondo.
   */
  daSinistra2: boolean;
  rasoAngolo2: number;
  rasoInterlinea2: number;
  rasoPuntoMax2: number;
  rasoFase2: number;
  sfrangiatura2: number;
  sfrangiaturaFuori2: number;
  riempimento2: Riempimento;
  frangiaMin2: number;
  frangiaMax2: number;
  /**
   * IL TERZO LIVELLO (Lorenzo, 2026-11-05: «3 livelli di macchia. in cui il 3 è il più alto il due il medio e l'1 il primo.
   * ovviamente a cascata si distribuiscono i passaggi nascosti»): gli stessi parametri del raso, per il terzo.
   */
  daSinistra3: boolean;
  rasoAngolo3: number;
  rasoInterlinea3: number;
  rasoPuntoMax3: number;
  rasoFase3: number;
  sfrangiatura3: number;
  sfrangiaturaFuori3: number;
  riempimento3: Riempimento;
  frangiaMin3: number;
  frangiaMax3: number;
  /**
   * I PASSAGGI A VISTA VICINI FRA LORO (Lorenzo, 2026-11-05: «se ci sono a vista farli passare tutti più o meno vicino, così
   * il rifilo a mano è più veloce»), mm: attraversare lo spazio entro tanto da un passaggio a vista già cucito costa meno, e
   * il filo ci va se la strada coperta per arrivarci c'è. Non è forzato. 0 = ognuno dove è più corto.
   */
  vistaVicini: number;
  /**
   * Se la base si buca sotto le macchie (fermandosi `margineBase` dentro). Lorenzo, 2026-10-08: «per ora non
   * bucare la base, lasciala tutta intera» — spento; il taglio resta pronto per quando servirà.
   */
  bucaLaBase: boolean;
  /** Di quanto la base entra nella macchia quando si buca, mm: il raso la copre. */
  margineBase: number;
  /** Direzione delle righe del raso, gradi (90 = verticale). */
  rasoAngolo: number;
  /** Distanza fra le righe del raso, mm. */
  rasoInterlinea: number;
  /** Punto massimo del raso, mm: le macchie larghe non fanno punti da bordo a bordo. */
  rasoPuntoMax: number;
  /**
   * LA FASE DEL RASO, % del punto (Lorenzo, 2026-10-29: «la fase tra i punti ricamo dovrebbe essere 30, ma vorrei
   * poterla controllare»; «sì, 30% del punto»): nelle righe più lunghe del punto massimo, gli aghi di una riga cadono
   * spostati di tanto rispetto a quelli della riga accanto. 0 = gli aghi di tutte le righe alla stessa altezza.
   */
  rasoFase: number;
  /**
   * IL RASO FATTO DA STILISTA (Lorenzo, 2026-10-29: «avere il riempimento raso di stilista ma gestito dal programma»):
   * con «Invia a Stilista» ogni macchia torna come una copia del riempimento selezionato in Stilista (il modello),
   * nella direzione del raso, con l'ingresso e l'uscita del nostro raso e nel nostro ordine. Vale solo per Stilista:
   * l'anteprima e il DST restano col nostro raso.
   */
  rasoDiStilista: boolean;
  /** Sfrangiatura del raso, mm: di quanto, a caso, ogni riga finisce prima o dopo il bordo. 0 = bordo netto. */
  sfrangiatura: number;
  /** Quanta parte della sfrangiatura va oltre il bordo (sulla base), %: il resto resta dentro. */
  sfrangiaturaFuori: number;
  /**
   * IL RIEMPIMENTO SFRANGIATO (Lorenzo, 2026-11-06: «vorrei poter scegliere il riempimento o raso o riempimento con punto
   * sfrangiato, quello che usiamo appunto nel tools punto sfrangiato, ma che segua e riempia le macchie»; «è fondamentalmente
   * un andata e ritorno con il centro al centro della macchia ma sempre in verticale, con spostamento orizzontale»). Con
   * 'sfrangiato' ogni riga del raso diventa due andate e ritorno dal suo centro: su fino oltre il bordo e giù al centro,
   * giù fino oltre il bordo e su al centro, nello stesso buco, come la frangia del Punto sfrangiato. Il filo corre lungo i
   * centri; le righe, l'ordine e i passaggi sono quelli del raso. Vedi `rigaSfrangiata`.
   */
  riempimento: Riempimento;
  /** Di quanto la punta di ogni andata e ritorno va oltre il capo della riga, mm: a caso fra questi due (come nel Punto sfrangiato). */
  frangiaMin: number;
  frangiaMax: number;
  /** (Dal 2026-10-28 il punto sopra va sulle linee della base senza limite: vedi `sopraComeLaBase`. Non usato.) */
  passaggioMax: number;
  /** I gruppi di linee del punto sopra staccati dal resto con meno filo di tanto, mm, non si cuciono. */
  pezzoMinimo: number;
  /**
   * IL PUNTO MINIMO DEL PUNTO SOPRA, mm (Lorenzo, 2026-10-26: «ci sono davvero troppi punti corti e tanti che rischiano
   * di non lavorare bene con fili più spessi»). Al bordo della macchia la linea tagliata si ferma all'ago prima invece di
   * lasciare un puntino; dentro, gli aghi si ridistribuiscono lungo la stessa linea. Come la base: 1 mm.
   */
  sopraPuntoMin: number;
  /**
   * LO SPOSTAMENTO DEL PUNTO SOPRA, mm, verso destra (Lorenzo, 2026-10-29: «ricreare sì quel punto della grandezza come
   * la base, ma lo sfasiamo un po', in modo che non corrisponda ed il filo del punto speciale della macchia non batte
   * sul filo della base»). Il punto sopra è la base intera spostata di tanto, poi tagliata sulla macchia: non ne esce.
   * 0 e 0 = a registro con la base, come fino al 2026-10-28. Di serie 1 mm (Lorenzo: «io farei anche 1 mm a destra»).
   */
  sopraSfasaX: number;
  /**
   * Lo spostamento del punto sopra verso il basso, mm (Lorenzo, stesso giorno: «ma anche spostamento verticale in
   * realtà»). Di serie 1 mm: con 1 mm a destra, sul punto 2e4 gli aghi sul filo della base sono il 12% (verticale 0: 50%).
   */
  sopraSfasaY: number;
  /**
   * I PONTI: due macchie che si seguono e sono più vicine di tanto, mm, si uniscono con un ponte di raso — il filo
   * passa dall'una all'altra senza salto. 0 = mai: le macchie restano come nel disegno. Con due livelli solo sul secondo,
   * anche dove il filo del primo ci può passare sotto (`pontiDelSecondo`).
   */
  ponti: number;
  /** La larghezza del ponte, mm. */
  pontiLarghezza: number;
  /**
   * LE ZONE (Lorenzo, 2026-10-12): il raso e il punto sopra si dividono in zone, cucite una dopo l'altra — con 2,
   * base · raso della prima metà · punto sopra della prima metà · raso della seconda · punto sopra della seconda.
   * 1 = nessuna divisione. Ogni macchia sta nella zona del suo centro.
   */
  zone: number;
  /** Come si divide: 'verticale' = strisce da sinistra a destra, 'orizzontale' = dall'alto in basso. */
  zoneVerso: 'verticale' | 'orizzontale';
  /**
   * LA FASCIA PRIMA DELLA DIVISIONE (Lorenzo, 2026-11-05: «a livello di programma devo poter scegliere quanto è alta la
   * fascia delle macchie dove il punto speciale si sposta nella divisione successiva»), mm prima del confine con la zona
   * dopo. Una macchia che ci entra ha il raso nella sua zona e tutto il punto sopra in quella dopo. 0 = nessuna.
   */
  sopraFascia: number;
  /**
   * Le macchie da sinistra a destra, e il raso dentro le macchie da sinistra a destra dove può (Lorenzo, 2026-10-09,
   * per provare). Spento di serie dal 2026-10-12: «conviene lavorare autonomamente sinistra-destra e viceversa
   * (serpentina o qualsiasi altra forma) che permetta alle macchie di muoversi meglio» — l'ordine coi salti più corti.
   */
  daSinistra: boolean;
};

/** Il punto più corto del raso, mm: fra una riga e l'altra il punto è l'interlinea. */
const RASO_PUNTO_MIN = 0.3;

/** Il riempimento di un livello: il raso, o il raso fatto di andate e ritorno dal centro (`rigaSfrangiata`). */
export type Riempimento = 'raso' | 'sfrangiato';

const SECONDO_DI_SERIE: DelLivello = {
  daSinistra: false, rasoAngolo: 90, rasoInterlinea: 0.4, rasoPuntoMax: 4, rasoFase: 30, sfrangiatura: 1, sfrangiaturaFuori: 50,
  riempimento: 'raso', frangiaMin: 2, frangiaMax: 6,
};
const conSuffisso = <S extends string>(suf: S) =>
  Object.fromEntries(Object.entries(SECONDO_DI_SERIE).map(([k, v]) => [k + suf, v])) as ConSuffisso<S>;

export const PARAMETRI_MACCHIE: ParametriMacchie = {
  doppia: false,
  doppia2: false,
  doppia3: false,
  ...conSuffisso('B'),
  ...conSuffisso('2B'),
  ...conSuffisso('3B'),
  conBase: false,
  conSopra: false,
  secondoMargine: 1,
  sovrapposti: true,
  ordineRiempimenti: '1 1B 2 2B 3 3B',
  tagliaOltre: 10,
  secondoVista: 12,
  daSinistra2: false,
  rasoAngolo2: 90,
  rasoInterlinea2: 0.4,
  rasoPuntoMax2: 4,
  rasoFase2: 30,
  sfrangiatura2: 1,
  sfrangiaturaFuori2: 50,
  riempimento2: 'raso',
  frangiaMin2: 2,
  frangiaMax2: 6,
  daSinistra3: false,
  rasoAngolo3: 90,
  rasoInterlinea3: 0.4,
  rasoPuntoMax3: 4,
  rasoFase3: 30,
  sfrangiatura3: 1,
  sfrangiaturaFuori3: 50,
  riempimento3: 'raso',
  frangiaMin3: 2,
  frangiaMax3: 6,
  vistaVicini: 0,
  bucaLaBase: false,
  margineBase: 2,
  rasoAngolo: 90,
  rasoInterlinea: 0.4,
  rasoPuntoMax: 4,
  rasoFase: 30,
  rasoDiStilista: false,
  staccaInStilista: true,
  sfrangiatura: 1,
  sfrangiaturaFuori: 50,
  riempimento: 'raso',
  frangiaMin: 2,
  frangiaMax: 6,
  passaggioMax: 100,
  pezzoMinimo: 2,
  sopraPuntoMin: 1,
  sopraSfasaX: 1,
  sopraSfasaY: 1,
  ponti: 0,
  pontiLarghezza: 2,
  daSinistra: false,
  zone: 1,
  zoneVerso: 'verticale',
  sopraFascia: 0,
};

export type Livello = {
  /** I tratti cuciti, in ordine; fra un tratto e il successivo c'è un salto. */
  tratti: Polyline[];
  punti: number;
  salti: number;
};

/** I livelli di macchie (ognuno un colore del disegno). Di serie il 3 è il più alto e si cuce per ultimo; se no, `ordineRiempimenti`. */
export type Strato = 1 | 2 | 3;
/** Quale riempimento delle stesse macchie: il primo, o il secondo cucito sopra (`doppia`). */
export type Passata = 1 | 2;
export type ChiaveRaso = 'raso' | 'raso2' | 'raso3' | 'rasoB' | 'raso2B' | 'raso3B';
export const suffissoDi = (strato: Strato, passata: Passata) => `${strato > 1 ? strato : ''}${passata === 2 ? 'B' : ''}` as Suffisso;
export const chiaveRaso = (strato: Strato, passata: Passata): ChiaveRaso => `raso${suffissoDi(strato, passata)}`;
/** Se le macchie di un livello si cuciono con due riempimenti. */
export const doppiaDi = (par: ParametriMacchie, strato: Strato): boolean => (strato === 3 ? par.doppia3 : strato === 2 ? par.doppia2 : par.doppia) === true;

/** Un riempimento: di quali macchie, e quale dei due. */
export type Riempimenti = { strato: Strato; passata: Passata };
/** Il nome di un riempimento in `ordineRiempimenti`: 1, 1B, 2, 2B, 3, 3B. */
export const siglaDi = (strato: Strato, passata: Passata) => `${strato}${passata === 2 ? 'B' : ''}`;
const DI_SERIE: Riempimenti[] = ([1, 2, 3] as const).flatMap((strato) => ([1, 2] as const).map((passata) => ({ strato, passata })));
/**
 * I sei riempimenti possibili nell'ordine scelto, dal primo che si cuce (anche quelli che il disegno non usa: tengono il posto).
 * Uno che nella scritta manca va subito sopra quello che di serie lo precede: un ordine rovinato non fa mai sparire un raso.
 */
export function ordineDeiRiempimenti(par: Pick<ParametriMacchie, 'ordineRiempimenti'>): Riempimenti[] {
  const scritte = [...new Set(String(par.ordineRiempimenti ?? '').split(/[\s,]+/))];
  const out = scritte.flatMap((s) => DI_SERIE.filter((x) => siglaDi(x.strato, x.passata) === s));
  DI_SERIE.forEach((x, i) => { if (!out.includes(x)) out.splice(i ? out.indexOf(DI_SERIE[i - 1]) + 1 : 0, 0, x); });
  return out;
}

export type RisultatoMacchie = {
  /** Stop 1: la base su tutto il pannello. */
  base: Livello;
  /**
   * Gli stop dopo la base, in ordine: per ogni zona il raso delle sue macchie (una alla volta, col passaggio sotto il
   * raso per arrivare all'inizio delle righe) e poi il punto sopra, nello stesso ordine.
   */
  stop: Array<{
    tipo: 'raso' | 'sopra'; zona: number; livello: Livello;
    /** Il livello di macchie: 1, 2 o 3 (gli stop sono in ordine di cucitura: `ordineRiempimenti`). */
    strato: Strato;
    /** Con due riempimenti sulle stesse macchie, quale: il primo o il secondo, sopra. Il punto sopra sta dopo l'ultimo. */
    passata: Passata;
    /** Le macchie dello stop nel loro ordine, indici di `forme`. */
    indici: number[];
    /** Solo nel raso, per ogni macchia di `indici`: dove comincia a cucire e dove finisce (null se non cuce niente). */
    capi: Array<{ inizio: Point; fine: Point } | null>;
  }>;
  /** Tutto il raso e tutto il punto sopra, zone insieme (per i conti e l'anteprima). */
  raso: Livello;
  sopra: Livello;
  /** Le zone: per ognuna le macchie nel loro ordine (con più livelli, dal primo in su). */
  zone: number[][];
  /** Per vedere i fili coi loro colori: il raso, il punto sopra, i passaggi sotto il raso e (`fra`) il filo fra le macchie del primo livello (sono già in `macchie`). */
  vista: Record<ChiaveRaso, Polyline[]> & { sopra: Polyline[]; sotto: Polyline[]; fra: Polyline[]; aVista: Polyline[] };
  /**
   * Quante macchie dei livelli sotto ne raggiungono un'altra col filo invece che col salto, e con quanto filo (mm); di
   * quel filo, quanto resta a vista (mm) e in quanti attraversamenti. `giro`: per rifilarli a mano, quanta strada dall'uno
   * al più vicino (mm).
   */
  sottoIlSecondo: { collegate: number; mm: number; aVista: number; attraversamenti: number; giro: number;
    /** Dove una strada tutta coperta fino alla macchia non c'è: quante volte il filo ci arriva coperto dove può e coi salti (`conSalti`), e di quanti mm in tutto si accorciano i salti. */
    versoIlSalto: number; saltoAccorciato: number };
  /** Le macchie come si cuciono (coi ponti, se ci sono): con più livelli dal primo in su, ognuno già fermato sotto quelli sopra. */
  forme: Polyline[];
  /** L'ordine delle macchie. */
  ordine: number[];
  /** Quanti ponti, e i salti: fra una macchia e l'altra (nel raso e nel punto sopra, in mm), e dentro (punto sopra in gruppi staccati). */
  ponti: number;
  saltiFra: Record<ChiaveRaso | 'sopra', number[]>;
  saltiDentro: number;
  /**
   * I salti dentro le macchie nel raso: dove da una parte all'altra non c'è strada SOTTO il raso (passare sopra
   * quello già cucito è un errore, Lorenzo 2026-10-09), si salta.
   */
  passaggiScoperti: number;
  /** Le spezzature rimaste, da guardare sempre (Lorenzo, 2026-12-29): pieghe dei passaggi nascosti sotto `PIEGA_MIN_DEG` gradi, punti del raso sotto `RASO_PUNTO_MIN` mm. */
  spezzature: { pieghe: number; punti: number };
  /** Filo del punto sopra tolto (i gruppi staccati più corti di `pezzoMinimo`), mm. */
  tolto: number;
  /** I buchi della base: le macchie ristrette del margine (una macchia con un collo stretto ne può dare più d'uno). */
  buchi: Polyline[];
  tempoMs: number;
};

// ---------------------------------------------------------------------------------------------------
// La macchia ristretta: su una griglia fine, perché le macchie hanno colli stretti e un restringimento
// geometrico (`insetPolygon`, buono per le forme convesse) lì si ripiega su sé stesso. Si riempie la macchia,
// si toglie la fascia del margine con la distanza dal bordo e si ritraccia il contorno. Dove la macchia è più
// stretta di due margini il buco sparisce: lì la base resta sotto il raso, ed è quello che serve.

const PASSO_GRIGLIA = 0.1;

export function restringi(macchia: Polyline, margine: number): Polyline[] {
  if (!(margine > 0)) return [macchia];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of macchia) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const g = PASSO_GRIGLIA, W = Math.ceil((x1 - x0) / g) + 3, H = Math.ceil((y1 - y0) / g) + 3;
  const ox = x0 - g, oy = y0 - g;
  // dentro la macchia, riga per riga (pari-dispari sulle intersezioni)
  const dentro = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const y = oy + (j + 0.5) * g, xs: number[] = [];
    for (let i = 0, k = macchia.length - 1; i < macchia.length; k = i++) {
      const a = macchia[i], b = macchia[k];
      if ((a.y > y) !== (b.y > y)) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((p, q) => p - q);
    for (let t = 0; t + 1 < xs.length; t += 2) {
      for (let i = Math.max(0, Math.ceil((xs[t] - ox) / g - 0.5)); i < W && ox + (i + 0.5) * g < xs[t + 1]; i++) dentro[j * W + i] = 1;
    }
  }
  // tenuta solo la parte più lontana del margine dal bordo: la distanza di ogni cella dentro dalla cella fuori
  // più vicina, con la trasformata esatta (due passate da una dimensione). Confrontare ogni cella con ogni lato
  // della macchia costava 6 s sul pannello di prova; così è una passata sola sulla griglia.
  const d2 = distanzeAlQuadrato(dentro, W, H);
  const soglia = (margine / g) ** 2;
  const tieni = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) if (dentro[k] && d2[k] > soglia) tieni[k] = 1;
  return contorni(tieni, W, H, ox, oy, g)
    .map((r) => simplifyPolyline(r, 0.05))
    .filter((r) => r.length >= 4 && polygonArea(r) > 0.5);
}

/** Per ogni cella dentro, il quadrato della distanza (in celle) dalla cella fuori più vicina (Felzenszwalb). */
function distanzeAlQuadrato(dentro: Uint8Array, W: number, H: number): Float64Array {
  const INF = 1e20;
  const f = new Float64Array(W * H);
  for (let k = 0; k < W * H; k++) f[k] = dentro[k] ? INF : 0;
  const riga = (get: (i: number) => number, set: (i: number, v: number) => void, n: number) => {
    const v = new Int32Array(n), z = new Float64Array(n + 1), val = new Float64Array(n);
    for (let i = 0; i < n; i++) val[i] = get(i);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s2 = ((val[q] + q * q) - (val[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s2 <= z[k]) { k--; s2 = ((val[q] + q * q) - (val[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s2; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + val[v[k]]); }
  };
  for (let i = 0; i < W; i++) riga((j) => f[j * W + i], (j, x) => { f[j * W + i] = x; }, H);
  for (let j = 0; j < H; j++) riga((i) => f[j * W + i], (i, x) => { f[j * W + i] = x; }, W);
  return f;
}

/** I contorni chiusi di una maschera (marching squares sui centri delle celle, segmenti incatenati capo a capo). */
function contorni(m: Uint8Array, W: number, H: number, ox: number, oy: number, g: number): Polyline[] {
  const v = (i: number, j: number) => (i >= 0 && j >= 0 && i < W && j < H ? m[j * W + i] : 0);
  const P = (x: number, y: number): Point => ({ x: ox + (x + 0.5) * g, y: oy + (y + 0.5) * g });
  const segmenti = new Map<string, Point[]>();
  const chiave = (p: Point) => `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)}`;
  const add = (a: Point, b: Point) => { segmenti.set(chiave(a), [a, b]); };
  for (let j = -1; j < H; j++) for (let i = -1; i < W; i++) {
    const c = (v(i, j) << 3) | (v(i + 1, j) << 2) | (v(i + 1, j + 1) << 1) | v(i, j + 1);
    const t = P(i + 0.5, j), r = P(i + 1, j + 0.5), b = P(i + 0.5, j + 1), l = P(i, j + 0.5);
    switch (c) {
      case 1: add(b, l); break; case 2: add(r, b); break; case 3: add(r, l); break;
      case 4: add(t, r); break; case 5: add(t, l); add(b, r); break; case 6: add(t, b); break;
      case 7: add(t, l); break; case 8: add(l, t); break; case 9: add(b, t); break;
      case 10: add(l, b); add(r, t); break; case 11: add(r, t); break; case 12: add(l, r); break;
      case 13: add(b, r); break; case 14: add(l, b); break;
    }
  }
  const anelli: Polyline[] = [];
  while (segmenti.size) {
    const [k0, s0] = segmenti.entries().next().value as [string, Point[]];
    segmenti.delete(k0);
    const anello = [s0[0], s0[1]];
    for (let guardia = 0; guardia < 1e6; guardia++) {
      const k = chiave(anello[anello.length - 1]);
      const s = segmenti.get(k);
      if (!s) break;
      segmenti.delete(k);
      anello.push(s[1]);
    }
    if (anello.length > 3) anelli.push(anello);
  }
  return anelli;
}

// ---------------------------------------------------------------------------------------------------
// L'ordine delle macchie: la distanza vera fra i contorni, la catena del più vicino, poi migliorie 2-opt e
// or-opt (si sposta un gruppo di 1–3 macchie in un altro punto della fila). Ogni passaggio da una macchia
// all'altra è un salto, salvo dove si toccano (o le unisce un ponte): il costo è la distanza più una penale per
// ogni salto, così l'ordine cerca prima le macchie che si toccano.

const distanzaSegmento = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l));
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
};

type Ingombro = { x0: number; y0: number; x1: number; y1: number };
const ingombro = (m: Polyline): Ingombro => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of m) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1 };
};

/**
 * Col livello sopra (`costiNascosti`): quanto costa in più un salto. Con 1.000 (prima i salti, poi il resto) l'ordine metteva
 * in fila gruppi lontani con salti lunghi: sul disegno a tre livelli stessi salti (15) ma 599 mm invece di 343, sul pannello di
 * prova 9 salti e 376 mm invece di 11 e 79.
 */
const SALTO_COL_SOPRA = 20;

export function ordinaMacchie(macchie: Polyline[], partenza?: Point, senzaSalto = 0.05, daSinistra = false,
  /** Col livello sopra: quanto costa collegare due macchie col filo nascosto sotto di lui (`costiNascosti`), se si può. */
  nascosto?: (a: number, b: number) => number | undefined): number[] {
  const N = macchie.length;
  if (N < 2) return macchie.map((_, i) => i);
  const bb = macchie.map(ingombro);
  // (le distanze sul contorno semplificato a un decimo di millimetro, i due punti più vicini una volta sola per coppia:
  // su un pannello di 500 macchie, duecento vertici l'una e tremila coppie vicine, era quasi metà del calcolo)
  const sem = macchie.map((m) => simplifyPolyline(m, 0.1));
  const D = Array.from({ length: N }, () => new Float64Array(N));
  /** Col livello sopra: le coppie che si passano senza salto (si toccano, o il filo va nascosto). */
  const legate: number[][] = macchie.map(() => []);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const a = bb[i], b = bb[j];
    let d = Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
    // (fra due macchie con un'altra in mezzo il filo del salto passerebbe sopra quella, e il suo ricamo lo imprigiona:
    // Lorenzo, 2026-10-26 — metterle in fila costa come 200 mm di salto in più)
    let inMezzo = false;
    if (d < 25) {
      const [p, q, dd] = piuVicini(sem[i], sem[j]);
      if (d === 0 && (pointInPolygon(sem[i][0], sem[j]) || pointInPolygon(sem[j][0], sem[i]))) d = 0;
      else {
        d = dd;
        inMezzo = sopraAltre(p, q, sem, sem[i], sem[j]);
      }
    } else d += 5;
    // ogni salto costa; e un salto lungo (oltre 8 mm, il filo resta lungo sul ricamo) costa il triplo per il di più
    D[i][j] = D[j][i] = d + (d > senzaSalto ? 5 : 0) + 2 * Math.max(0, d - 8) + (inMezzo ? 200 : 0);
    // (dove il filo può andare nascosto sotto il livello sopra non è un salto: costa il passaggio; e allora ogni salto
    // costa di più, perché si salti solo dove il filo nascosto non arriva)
    if (nascosto) {
      const h = d > senzaSalto ? nascosto(i, j) : undefined;
      if (d > senzaSalto) D[i][j] = D[j][i] = h !== undefined ? Math.min(h, D[i][j] + SALTO_COL_SOPRA) : D[i][j] + SALTO_COL_SOPRA;
      if (d <= senzaSalto || h !== undefined) { legate[i].push(j); legate[j].push(i); }
    }
  }
  // DA SINISTRA A DESTRA (Lorenzo, 2026-10-09): tornare indietro verso sinistra costa quanto si torna indietro,
  // in più della distanza. Il costo non è più lo stesso nei due versi: si confrontano gli ordini interi.
  const cx = bb.map((q) => (q.x0 + q.x1) / 2);
  const C = (a: number, b: number) => D[a][b] + (daSinistra ? Math.max(0, cx[a] - cx[b]) : 0);
  const asimmetrico = daSinistra;
  // si parte dalla macchia più vicina a dove finisce la base (o la prima a sinistra)
  let primo = 0;
  if (daSinistra) { for (let i = 1; i < N; i++) if (bb[i].x0 < bb[primo].x0) primo = i; }
  else if (partenza) { let best = Infinity; for (let i = 0; i < N; i++) { const d = Math.hypot(Math.max(0, bb[i].x0 - partenza.x, partenza.x - bb[i].x1), Math.max(0, bb[i].y0 - partenza.y, partenza.y - bb[i].y1)); if (d < best) { best = d; primo = i; } } }
  else for (let i = 1; i < N; i++) if (bb[i].x0 < bb[primo].x0) primo = i;
  const vicinoDopo = (u: number, liberi: (v: number) => boolean) => {
    let best = -1, bd = Infinity;
    for (let v = 0; v < N; v++) if (liberi(v) && C(u, v) < bd) { bd = C(u, v); best = v; }
    return best;
  };
  const ord0 = [primo];
  const visti = new Set(ord0);
  while (ord0.length < N) { const v = vicinoDopo(ord0[ord0.length - 1], (q) => !visti.has(q)); ord0.push(v); visti.add(v); }
  const c = (a: number | undefined, b: number | undefined) => (a === undefined || b === undefined ? 0 : C(a, b));
  /** Il costo dentro un tratto della fila, nel verso dato. */
  const dentro = (t: number[]) => { let x = 0; for (let k = 1; k < t.length; k++) x += C(t[k - 1], t[k]); return x; };
  const migliorato = migliora(ord0);
  if (!nascosto) return migliorato;
  // COL LIVELLO SOPRA: la fila del più vicino lascia spezzati i gruppi di macchie che il filo nascosto collega. Un'altra
  // partenza: le file di macchie legate (ognuna allungata dai due capi verso la macchia che ha meno legami ancora liberi,
  // così le macchie in fondo a un ramo non restano fuori), le meno file possibile su più tentativi, poi le file messe in
  // fila col più vicino. Si tiene la fila che costa meno delle due, dopo le migliorie. (Il caso è fisso: lo stesso
  // disegno dà sempre lo stesso ordine.)
  let seme = 0x9e3779b9 ^ N;
  const caso = () => { seme = (seme + 0x6d2b79f5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let file: number[][] = [], quante = Infinity, costoFile = Infinity;
  for (let prova = 0, prove = Math.min(400, Math.max(30, Math.round(20000 / N))); prova < prove; prova++) {
    const libera = new Array<boolean>(N).fill(true);
    const liberi = (u: number) => { let n = 0; for (const v of legate[u]) if (libera[v]) n++; return n; };
    const partenze = [...Array(N).keys()].map((i) => [i, legate[i].length + (caso() - 0.5) * 3]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
    const qui: number[][] = [];
    for (const s of partenze) {
      if (!libera[s]) continue;
      libera[s] = false;
      const fila = [s];
      for (const lato of [1, 0]) for (;;) {
        const u = lato ? fila[fila.length - 1] : fila[0];
        let best = -1, bv = Infinity;
        for (const v of legate[u]) if (libera[v]) { const x = liberi(v) + caso() * 0.9; if (x < bv) { bv = x; best = v; } }
        if (best < 0) break;
        libera[best] = false;
        if (lato) fila.push(best); else fila.unshift(best);
      }
      qui.push(fila);
    }
    const costo = qui.reduce((x, f) => x + dentro(f), 0);
    if (qui.length < quante || (qui.length === quante && costo < costoFile)) { file = qui; quante = qui.length; costoFile = costo; }
  }
  // le file in fila: si comincia da quella con la prima macchia, poi la più vicina (dal capo che conviene)
  const ord1: number[] = [];
  const restano = file.slice();
  const daPrimo = restano.findIndex((f) => f.includes(primo));
  const prima = restano.splice(daPrimo, 1)[0];
  ord1.push(...(prima[prima.length - 1] === primo ? prima.slice().reverse() : prima));
  while (restano.length) {
    const u = ord1[ord1.length - 1];
    let k = 0, giro = false, bd = Infinity;
    restano.forEach((f, q) => {
      if (C(u, f[0]) < bd) { bd = C(u, f[0]); k = q; giro = false; }
      if (C(u, f[f.length - 1]) < bd) { bd = C(u, f[f.length - 1]); k = q; giro = true; }
    });
    const f = restano.splice(k, 1)[0];
    ord1.push(...(giro ? f.slice().reverse() : f));
  }
  const seguito = migliora(ord1);
  return dentro(seguito) < dentro(migliorato) - 1e-6 ? seguito : migliorato;

  /** Le migliorie 2-opt e or-opt su una fila, finché ce n'è. */
  function migliora(inizio: number[]): number[] {
  let ord = inizio.slice();
  for (let giro = 0, meglio = true; meglio && giro < 100; giro++) {
    meglio = false;
    // 2-opt: si gira un tratto della fila (la prima macchia resta la prima)
    for (let i = 1; i < N - 1; i++) for (let j = i + 1; j < N; j++) {
      const a = ord[i - 1], b = ord[i], cc = ord[j], d = ord[j + 1];
      const tratto = ord.slice(i, j + 1), girato = asimmetrico ? dentro(tratto.slice().reverse()) - dentro(tratto) : 0;
      if (c(a, cc) + c(b, d) + girato < c(a, b) + c(cc, d) - 1e-6) { ord = [...ord.slice(0, i), ...ord.slice(i, j + 1).reverse(), ...ord.slice(j + 1)]; meglio = true; }
    }
    // or-opt: un gruppo di 1–3 macchie tolto da dov'è e messo dove costa meno (anche girato)
    for (let L = 1; L <= 3; L++) for (let i = 1; i + L <= N; i++) {
      const gruppo = ord.slice(i, i + L), prima = ord[i - 1], dopo = ord[i + L];
      const togli = c(prima, gruppo[0]) + c(gruppo[L - 1], dopo) - c(prima, dopo);
      const resto = [...ord.slice(0, i), ...ord.slice(i + L)];
      let bestGain = 1e-6, bestJ = -1, bestRev = false;
      for (let j = 0; j < resto.length; j++) {           // dopo resto[j]
        const a = resto[j], b = resto[j + 1];
        for (const rev of [false, true]) {
          const g0 = rev ? gruppo[L - 1] : gruppo[0], g1 = rev ? gruppo[0] : gruppo[L - 1];
          const metti = c(a, g0) + c(g1, b) - c(a, b) + (rev && asimmetrico ? dentro(gruppo.slice().reverse()) - dentro(gruppo) : 0);
          if (togli - metti > bestGain) { bestGain = togli - metti; bestJ = j; bestRev = rev; }
        }
      }
      if (bestJ >= 0) {
        const g = bestRev ? gruppo.slice().reverse() : gruppo;
        ord = [...resto.slice(0, bestJ + 1), ...g, ...resto.slice(bestJ + 1)];
        meglio = true;
      }
    }
  }
  return ord;
  }
}

/**
 * Se il filo dritto da `p` a `q` (tolti 0,8 mm ai capi) passa sopra una delle `tutte` le macchie (della zona: quelle
 * delle altre zone si cuciono dopo uno stop, quando il filo del salto è già tagliato) diversa da `a` e da `b`.
 */
function sopraAltre(p: Point, q: Point, tutte: Polyline[], a: Polyline, b: Polyline): boolean {
  if (!ingombri.has(tutte)) ingombri.set(tutte, tutte.map(ingombro));
  const bt = ingombri.get(tutte)!;
  const L = Math.hypot(q.x - p.x, q.y - p.y);
  if (L <= 1.6) return false;
  const x0 = Math.min(p.x, q.x), x1 = Math.max(p.x, q.x), y0 = Math.min(p.y, q.y), y1 = Math.max(p.y, q.y);
  const altre = tutte.filter((f, i) => {
    if (f === a || f === b) return false;
    const k = bt[i];
    return k.x1 >= x0 && k.x0 <= x1 && k.y1 >= y0 && k.y0 <= y1;
  });
  if (!altre.length) return false;
  for (let s = 0.8; s <= L - 0.8; s += 0.2) {
    const r = { x: p.x + ((q.x - p.x) * s) / L, y: p.y + ((q.y - p.y) * s) / L };
    for (const f of altre) if (pointInPolygon(r, f) && distanceToBoundary(r, f) > 0.2) return true;
  }
  return false;
}

/** Gli ingombri di una lista di macchie, tenuti (`sopraAltre` li chiede per ogni coppia). */
const ingombri = new WeakMap<Polyline[], Ingombro[]>();

/** La distanza fra i contorni di due macchie (0 se si toccano o si sovrappongono). */
function distanzaFra(a: Polyline, b: Polyline): number {
  if (pointInPolygon(a[0], b) || pointInPolygon(b[0], a)) return 0;
  let d = Infinity;
  for (const p of a) for (let k = 0; k < b.length; k++) d = Math.min(d, distanzaSegmento(p, b[k], b[(k + 1) % b.length]));
  for (const p of b) for (let k = 0; k < a.length; k++) d = Math.min(d, distanzaSegmento(p, a[k], a[(k + 1) % a.length]));
  return d;
}

/** I due punti più vicini fra i contorni di due macchie: [su a, su b]. */
function piuVicini(a: Polyline, b: Polyline): [Point, Point, number] {
  let best: [Point, Point, number] = [a[0], b[0], Infinity];
  const sul = (p: Point, q: Point, r: Point): Point => {
    const dx = r.x - q.x, dy = r.y - q.y, l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / l));
    return { x: q.x + dx * t, y: q.y + dy * t };
  };
  for (const p of a) for (let k = 0; k < b.length; k++) {
    const q = sul(p, b[k], b[(k + 1) % b.length]), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < best[2]) best = [p, q, d];
  }
  for (const p of b) for (let k = 0; k < a.length; k++) {
    const q = sul(p, a[k], a[(k + 1) % a.length]), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < best[2]) best = [q, p, d];
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------
// I passaggi.

/** La strada più corta SUL contorno dell'anello da `a` a `b` (tutti e due vicini al bordo), coi vertici in mezzo. */
function sulBordo(anello: Polyline, a: Point, b: Point): Polyline {
  const n = anello.length;
  const cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(anello[i % n].x - anello[i - 1].x, anello[i % n].y - anello[i - 1].y));
  const L = cum[n];
  const pos = (p: Point) => {
    let best = { s: 0, d: Infinity, i: 0 };
    for (let i = 0; i < n; i++) {
      const q = anello[i], r = anello[(i + 1) % n], dx = r.x - q.x, dy = r.y - q.y, l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / l2));
      const d = Math.hypot(q.x + dx * t - p.x, q.y + dy * t - p.y);
      if (d < best.d) best = { s: cum[i] + t * (cum[i + 1] - cum[i]), d, i };
    }
    return best;
  };
  const pa = pos(a), pb = pos(b);
  const avanti = ((pb.s - pa.s) % L + L) % L;
  const out: Polyline = [a];
  if (avanti <= L - avanti) for (let k = 0, i = pa.i; k < n && i !== pb.i; k++) { i = (i + 1) % n; out.push(anello[i]); }
  else for (let k = 0, i = pa.i; k < n && i !== pb.i; k++) { out.push(anello[i]); i = (i - 1 + n) % n; }
  out.push(b);
  return out;
}

const lunghezza = (l: Polyline) => { let t = 0; for (let i = 1; i < l.length; i++) t += Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y); return t; };

/** Una strada da cucire, divisa in punti non più lunghi di `passo`. */
function apasso(via: Polyline, passo: number): Polyline {
  const out: Polyline = [via[0]];
  for (let i = 1; i < via.length; i++) {
    const a = via[i - 1], b = via[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / passo));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

const restaDentro = (a: Point, b: Point, poly: Polyline) => {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.3));
  for (let k = 1; k < n; k++) if (!pointInPolygon({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, poly)) return false;
  return true;
};

/**
 * Cuce dei pezzi in fila dentro un livello: si attacca il pezzo al tratto corrente con `passaggio(da, a)` se
 * dà una strada, altrimenti si salta (tratto nuovo).
 */
function inFila(pezzi: Polyline[], passaggio: (da: Point, a: Point) => Polyline | null, tratti: Polyline[]): void {
  let cur = tratti.length ? tratti[tratti.length - 1] : null;
  for (const p of pezzi) {
    if (p.length < 2) continue;
    const via = cur ? passaggio(cur[cur.length - 1], p[0]) : null;
    if (cur && via) { for (const q of via.slice(1)) cur.push(q); for (const q of p.slice(1)) cur.push(q); }
    else { cur = p.slice(); tratti.push(cur); }
  }
}

const contaPunti = (t: Polyline[]) => t.reduce((s, l) => s + l.length, 0);

/**
 * LA RETE DEL PUNTO: tutte le linee della base intera, spezzate dove si incrociano e dove entrano nelle macchie.
 * Il punto sopra le macchie è cucito su queste stesse linee, e fuori dalle macchie ci sono quelle della base:
 * passare da un pezzo all'altro SOPRA una linea che c'è già, collo stesso filo, non si vede — è un filo in più
 * su una linea cucita. Così si raggiunge anche la punta di un tratto che entra nella macchia da fuori: dentro
 * la macchia è isolata, ma fuori continua nella base.
 *
 * `capi[s]` sono i punti in più sul segmento `s` (nell'ordine delle linee, poi dei segmenti): i capi dei pezzi.
 * Restituisce, da un punto, le strade più corte verso ogni altro punto della rete entro `max` mm.
 */
export type Rete = {
  /** Da un punto, le strade più corte verso gli altri punti della rete entro `max` mm (valide fino alla prossima chiamata). */
  strade: (da: Point, max: number) => (a: Point) => Polyline | null;
  /** Il gruppo di linee collegate a cui appartiene un punto della rete (-1 se non ci sta). */
  gruppo: (p: Point) => number;
};

export function reteDelPunto(linee: Polyline[], capi: Point[][] = [], aggancio = 0): Rete {
  const segs: Array<[Point, Point]> = [];
  const tagli: Array<Array<{ t: number; p: Point }>> = [];
  const proietta = (a: Point, b: Point, p: Point) => { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1; return ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2; };
  let n = 0;
  for (const l of linee) for (let k = 1; k < l.length; k++, n++) {
    const a = l[k - 1], b = l[k];
    if (Math.hypot(b.x - a.x, b.y - a.y) <= 1e-6) continue;
    segs.push([a, b]);
    tagli.push([{ t: 0, p: a }, { t: 1, p: b }, ...(capi[n] ?? []).map((p) => ({ t: proietta(a, b, p), p }))]);
  }
  // gli incroci, cercati solo fra i segmenti nella stessa cella di una griglia
  const G = 2, celle = new Map<string, number[]>();
  segs.forEach(([a, b], i) => {
    for (let gx = Math.floor(Math.min(a.x, b.x) / G); gx <= Math.floor(Math.max(a.x, b.x) / G); gx++)
      for (let gy = Math.floor(Math.min(a.y, b.y) / G); gy <= Math.floor(Math.max(a.y, b.y) / G); gy++) {
        const k = `${gx},${gy}`, c = celle.get(k);
        if (c) c.push(i); else celle.set(k, [i]);
      }
  });
  const visti = new Set<number>();
  for (const c of celle.values()) for (let x = 0; x < c.length; x++) for (let y = x + 1; y < c.length; y++) {
    const i = c[x], j = c[y], chiaveCoppia = i * segs.length + j;
    if (visti.has(chiaveCoppia)) continue;
    visti.add(chiaveCoppia);
    const [a, b] = segs[i], [cc, d] = segs[j];
    const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - cc.x, sy = d.y - cc.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((cc.x - a.x) * sy - (cc.y - a.y) * sx) / den, u = ((cc.x - a.x) * ry - (cc.y - a.y) * rx) / den;
    if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) continue;
    const p = { x: a.x + rx * t, y: a.y + ry * t };
    tagli[i].push({ t, p });
    tagli[j].push({ t: u, p });
  }
  const chiave = (p: Point) => `${Math.round(p.x * 1e3)},${Math.round(p.y * 1e3)}`;
  const nodi = new Map<string, number>(), pos: Point[] = [], adj: Array<Array<[number, number]>> = [];
  const nodo = (p: Point) => {
    const k = chiave(p);
    let m = nodi.get(k);
    if (m === undefined) { m = pos.length; nodi.set(k, m); pos.push(p); adj.push([]); }
    return m;
  };
  for (const ts of tagli) {
    ts.sort((x, y) => x.t - y.t);
    for (let k = 1; k < ts.length; k++) {
      const u = nodo(ts[k - 1].p), v = nodo(ts[k].p);
      if (u === v) continue;
      const w = Math.hypot(ts[k].p.x - ts[k - 1].p.x, ts[k].p.y - ts[k - 1].p.y);
      adj[u].push([v, w]); adj[v].push([u, w]);
    }
  }
  // un punto che non sta sulla rete (i capi delle righe del raso, sul bordo della macchia) ci si aggancia col
  // nodo più vicino entro `aggancio` mm: un punto dritto e corto, sul bordo della macchia
  const GN = 2, griglia = new Map<string, number[]>();
  pos.forEach((p, i) => { const k = `${Math.floor(p.x / GN)},${Math.floor(p.y / GN)}`, c = griglia.get(k); if (c) c.push(i); else griglia.set(k, [i]); });
  const aggancia = (p: Point): number | undefined => {
    const esatto = nodi.get(chiave(p));
    if (esatto !== undefined || aggancio <= 0) return esatto;
    let best: number | undefined, bd = aggancio;
    for (let gx = Math.floor((p.x - aggancio) / GN); gx <= Math.floor((p.x + aggancio) / GN); gx++)
      for (let gy = Math.floor((p.y - aggancio) / GN); gy <= Math.floor((p.y + aggancio) / GN); gy++)
        for (const i of griglia.get(`${gx},${gy}`) ?? []) { const d = Math.hypot(pos[i].x - p.x, pos[i].y - p.y); if (d <= bd) { bd = d; best = i; } }
    return best;
  };
  // i gruppi collegati
  const padre = new Int32Array(pos.length).map((_, i) => i);
  const radice = (i: number): number => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
  adj.forEach((vicini, u) => { for (const [v] of vicini) padre[radice(u)] = radice(v); });
  const gruppo = (p: Point) => { const n = aggancia(p); return n === undefined ? -1 : radice(n); };
  // da un punto: Dijkstra (coda a heap) fino a `max`, poi la strada verso ogni capo
  const dist = new Float64Array(pos.length).fill(Infinity), prev = new Int32Array(pos.length).fill(-1);
  let toccati: number[] = [];
  const strade = (da: Point, max: number) => {
    for (const v of toccati) { dist[v] = Infinity; prev[v] = -1; }
    toccati = [];
    const s0 = aggancia(da);
    if (s0 === undefined) return (): Polyline | null => null;
    dist[s0] = 0; toccati.push(s0);
    const heap: Array<[number, number]> = [[0, s0]];
    const su = (i: number) => { while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const giu = (i: number) => {
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) return;
        [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    };
    while (heap.length) {
      const [du, u] = heap[0];
      const last = heap.pop()!;
      if (heap.length) { heap[0] = last; giu(0); }
      if (du > dist[u]) continue;
      if (du > max) break;
      for (const [v, w] of adj[u]) {
        const nd = du + w;
        if (nd < dist[v]) {
          if (dist[v] === Infinity) toccati.push(v);
          dist[v] = nd; prev[v] = u;
          heap.push([nd, v]); su(heap.length - 1);
        }
      }
    }
    // (valida fino alla prossima chiamata: le distanze si riusano)
    return (a: Point): Polyline | null => {
      const t0 = aggancia(a);
      if (t0 === undefined || !(dist[t0] <= max)) return null;
      const nodiVia: Point[] = [];
      for (let v = t0; v !== -1; v = prev[v]) nodiVia.push(pos[v]);
      nodiVia.reverse();
      // i capi veri al posto dei nodi (uguali al millesimo, o agganciati entro `aggancio`)
      const stesso = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-3;
      const via: Polyline = [da, ...nodiVia.filter((p, k) => !(k === 0 && stesso(p, da)) && !(k === nodiVia.length - 1 && stesso(p, a))), a];
      return via.length > 2 ? pulisci(via) : via;
    };
  };
  return { strade, gruppo };
}

/**
 * Una strada sulla rete, da cucire: via i punti in mezzo a un tratto dritto (gli incroci con le altre linee),
 * finché il punto che ne viene non supera `PASSAGGIO_PUNTO_MAX` — un passaggio lungo una spina dritta resta a
 * punti corti, che tengono il filo sulla linea. I punti troppo corti li toglie poi il punto minimo del livello.
 */
const PASSAGGIO_PUNTO_MAX = 4;
function pulisci(via: Polyline): Polyline {
  const out: Polyline = [via[0]];
  for (let k = 1; k < via.length - 1; k++) {
    const a = out[out.length - 1], b = via[k], c = via[k + 1];
    const dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy);
    const fuori = l < 1e-9 ? Math.hypot(b.x - a.x, b.y - a.y) : Math.abs((b.x - a.x) * dy - (b.y - a.y) * dx) / l;
    if (fuori > 0.02 || l > PASSAGGIO_PUNTO_MAX) out.push(b);
  }
  out.push(via[via.length - 1]);
  return out;
}

/**
 * La base tagliata sui buchi e ricucita: dove la base entra in un buco si gira attorno al buco, sul suo
 * contorno, fino a dove ne esce. I pezzi restano quelli della base intera, al millesimo.
 */
function tagliaSuiBuchi(linee: Polyline[], buchi: Polyline[]): Polyline[] {
  const bb = buchi.map(ingombro);
  const fuori: Polyline[] = [];
  for (const l of linee) {
    let cur: Polyline | null = null;
    let buco = -1;                                   // in quale buco si è entrati, se ci si è
    for (let k = 1; k < l.length; k++) {
      const a = l[k - 1], b = l[k];
      const sx0 = Math.min(a.x, b.x), sx1 = Math.max(a.x, b.x), sy0 = Math.min(a.y, b.y), sy1 = Math.max(a.y, b.y);
      // i tratti del segmento fuori da tutti i buchi, coi buchi che lo tagliano
      let tratti: Array<[Point, Point]> = [[a, b]];
      const tocca: number[] = [];
      for (let i = 0; i < buchi.length; i++) {
        const q = bb[i];
        if (sx1 < q.x0 || sx0 > q.x1 || sy1 < q.y0 || sy0 > q.y1) continue;
        const prossimi: Array<[Point, Point]> = [];
        for (const [p, r] of tratti) prossimi.push(...meno(p, r, buchi[i]));
        if (prossimi.length !== tratti.length || prossimi.some(([p, r], z) => p !== tratti[z]?.[0] || r !== tratti[z]?.[1])) tocca.push(i);
        tratti = prossimi;
      }
      if (!tocca.length && tratti.length === 1 && tratti[0][0] === a) {
        if (!cur) { cur = [a]; fuori.push(cur); }
        cur.push(b);
        continue;
      }
      for (const [p, r] of tratti) {
        if (cur && Math.hypot(cur[cur.length - 1].x - p.x, cur[cur.length - 1].y - p.y) < 1e-9) { cur.push(r); continue; }
        if (cur && buco >= 0) {
          // si era entrati in un buco: si gira sul suo contorno fino a qui
          const via = sulBordo(buchi[buco], cur[cur.length - 1], p);
          for (const q of apasso(via, 3).slice(1)) cur.push(q);
          cur.push(r);
        } else { cur = [p, r]; fuori.push(cur); }
        buco = -1;
      }
      // il segmento finisce dentro un buco? allora il prossimo pezzo si raggiunge girandoci attorno
      const ultimo = tratti[tratti.length - 1];
      if (!ultimo || Math.hypot(ultimo[1].x - b.x, ultimo[1].y - b.y) > 1e-9) {
        buco = buco >= 0 ? buco : tocca.find((i) => pointInPolygon(b, buchi[i]) || (ultimo && distanceToBoundary(ultimo[1], buchi[i]) < 1e-6)) ?? tocca[0];
      }
    }
  }
  return fuori;
}

/** I tratti del segmento a-b FUORI dal poligono. */
function meno(a: Point, b: Point, poly: Polyline): Array<[Point, Point]> {
  const dentro = clipSegmentToPolygon(a, b, poly);
  if (!dentro.length) return [[a, b]];
  const ts: number[] = [];
  const t = (p: Point) => { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1; return ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2; };
  for (const [p, q] of dentro) ts.push(t(p), t(q));
  const out: Array<[Point, Point]> = [];
  const at = (u: number): Point => (u <= 0 ? a : u >= 1 ? b : { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  let da = 0;
  for (let i = 0; i < ts.length; i += 2) {
    if (ts[i] - da > 1e-6) out.push([at(da), at(ts[i])]);
    da = ts[i + 1];
  }
  if (1 - da > 1e-6) out.push([at(da), b]);
  return out;
}

// ---------------------------------------------------------------------------------------------------
// L'interno di una macchia, su una griglia: i passaggi SOTTO il raso (dall'ingresso all'inizio delle righe)
// stanno lontani dal bordo più della sfrangiatura, così il raso che viene dopo li copre tutti.

/** Le celle dentro uno o più poligoni (pari-dispari per poligono, unite), su una griglia di passo `g`. */
function rasterizza(poligoni: Polyline[], g: number, ox: number, oy: number, W: number, H: number): Uint8Array {
  const dentro = new Uint8Array(W * H);
  for (const poly of poligoni) for (let j = 0; j < H; j++) {
    const y = oy + (j + 0.5) * g, xs: number[] = [];
    for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
      const a = poly[i], b = poly[k];
      if ((a.y > y) !== (b.y > y)) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((p, q) => p - q);
    for (let t = 0; t + 1 < xs.length; t += 2) {
      for (let i = Math.max(0, Math.ceil((xs[t] - ox) / g - 0.5)); i < W && ox + (i + 0.5) * g < xs[t + 1]; i++) dentro[j * W + i] = 1;
    }
  }
  return dentro;
}

/** Quanto costa, per ogni passo della griglia dei passaggi, ogni millimetro di distanza dal bordo (fino a 2 mm). */
const PESO_BORDO = 5;

/**
 * I PASSAGGI NASCOSTI A LINEA SPEZZATA, E DAVVERO DENTRO (Costituzione R17; sapere/decisioni/passaggi-linea-spezzata.md;
 * Lorenzo, 2026-11-17: «queste regole di passaggi devono essere globali nella suite, in particolare è importante ritrovarle
 * in pattern a macchie»). Dalle sue 18 correzioni a mano in Stilista: sotto non va dritto (*«un po' a scalini mi sembrava
 * che potesse mascherarsi meglio»*) e sta almeno un millimetro dentro quello che lo copre (*«si deve entrare per essere
 * nascosto»*). Rifatta qui dalla Ricetta a livelli (apps/ricetta/src/motore/cammini.ts: `zigzag`, `COSTO.bordo`): niente
 * import fra un'app e l'altra.
 */
const ZIGZAG = { passoMin: 1.8, passoMax: 2.6, scostMin: 0.6, scostMax: 1.2 };
/** Quanto dentro quello che lo copre deve stare il passaggio, mm; nella fascia lungo il bordo un passo costa tanto. */
const MARGINE_COPERTURA = 1;
const COSTO_FASCIA_COPERTURA = 4;
/**
 * I PASSAGGI ORDINATI (Lorenzo, 2026-12-29: «i passaggi sotto sono ordinati?»). Quanto le righe possono uscire dal bordo, mm,
 * senza che un passaggio fra le loro punte conti come fuori; quanto costa, a cella, un passaggio fuori (fra le punte distanti
 * si vede) e uno sopra un passaggio già cucito (il filo si ammucchia).
 */
const FUORI_LIBERO = 0.6;
const COSTO_FUORI = 60;
const COSTO_SOPRA_PASSATO = 12;
/** Le spezzature di un passaggio (`senzaSpezzature`): il tratto più corto, mm, e la piega più stretta, gradi. */
const SPEZZATURA_MIN = 1;
const PIEGA_MIN_DEG = 60;
/**
 * I DENTI (Lorenzo, 2026-12-29: «il passaggio dovrebbe essere al centro vicino all'origine dei denti»). Con la sfrangiatura
 * grande la fascia lungo il bordo è fatta di denti, e lì copre solo una parte delle righe: se la sfrangiatura entra più di
 * `DENTI_MIN` mm il passaggio non costeggia il bordo, sta da dove i denti nascono in dentro (o al centro, dove la macchia è
 * più stretta). `PESO_DENTI`: quanto costa in più un passo sul bordo, a scalare fino all'origine dei denti.
 */
const DENTI_MIN = 1.5;
const PESO_DENTI = 6;
/**
 * LE TACCHE (`senzaTacche`), con la stessa sfrangiatura: larghe al più, mm, e di area al più, mm². Una rientranza più larga
 * o più grande è forma, e resta.
 */
const TACCA_LARGA = 3.2;
const TACCA_AREA = 4;
/** Sotto quest'angolo col verso del raso che copre, gradi, un tratto resta dritto: va nel verso dei punti (regola 2). */
const ZIGZAG_DRITTO_DEG = 15;

/**
 * LA LINEA SPEZZATA: lungo ogni tratto della strada un punto ogni 1,8–2,6 mm, spostato di lato di 0,6–1,2 mm, una volta da
 * una parte e una dall'altra; lo spostamento si dimezza o si annulla dove `va` (il filo dal punto prima, e da lì al capo
 * del tratto) direbbe di no. Restano dritti i tratti corti e quelli nel `verso` dei punti che li coprono. Stesso disegno,
 * stessa strada (`seme`).
 */
function lineaSpezzata(via: Polyline, va: (p: Point, q: Point) => boolean, verso: Point | null, seme: number): Polyline {
  if (via.length < 2) return via;
  const out: Polyline = [via[0]];
  const sinDritto = Math.sin((ZIGZAG_DRITTO_DEG * Math.PI) / 180);
  let n = 0, lato = caso(seme, 0, 7) < 0.5 ? 1 : -1;
  for (let k = 1; k < via.length; k++) {
    const a = via[k - 1], b = via[k], L = Math.hypot(b.x - a.x, b.y - a.y);
    const u = L > 1e-9 ? { x: (b.x - a.x) / L, y: (b.y - a.y) / L } : { x: 0, y: 0 };
    const dritto = L < ZIGZAG.passoMin * 1.5 || (!!verso && Math.abs(u.x * verso.y - u.y * verso.x) < sinDritto);
    if (!dritto) {
      for (let s = 0; ;) {
        s += ZIGZAG.passoMin + caso(seme, ++n, 1) * (ZIGZAG.passoMax - ZIGZAG.passoMin);
        if (s > L - ZIGZAG.passoMin * 0.6) break;
        const base = { x: a.x + u.x * s, y: a.y + u.y * s }, sc = ZIGZAG.scostMin + caso(seme, n, 2) * (ZIGZAG.scostMax - ZIGZAG.scostMin);
        const prec = out[out.length - 1];
        for (const f of [1, 0.5, 0]) {
          const p = { x: base.x - u.y * sc * f * lato, y: base.y + u.x * sc * f * lato };
          if (va(prec, p) && va(p, b)) { out.push(p); break; }
        }
        lato = -lato;
      }
    }
    out.push(b);
  }
  return out;
}

const piegaDi = (a: Point, b: Point, c: Point): number => {
  const l = Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(c.x - b.x, c.y - b.y);
  return l < 1e-9 ? 180 : (Math.acos(Math.max(-1, Math.min(1, ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / l))) * 180) / Math.PI;
};
/** Un tratto del raso, a stop finito, senza punti sotto `RASO_PUNTO_MIN`: nemmeno dove un pezzo si attacca al dopo, né in fondo. */
const senzaPuntini = (t: Polyline): Polyline => {
  const o = enforceMinStitch(t, RASO_PUNTO_MIN);
  while (o.length > 2 && Math.hypot(o[o.length - 1].x - o[o.length - 2].x, o[o.length - 1].y - o[o.length - 2].y) < RASO_PUNTO_MIN) o.splice(o.length - 2, 1);
  return o;
};
/**
 * LE SPEZZATURE (Lorenzo, 2026-12-29: «controlliamo sempre che non ci siano spezzature troppo piccole e acute»): in un
 * passaggio nessun tratto sotto `SPEZZATURA_MIN` mm e nessuna piega più stretta di `PIEGA_MIN_DEG` gradi, dove si può restando
 * coperti (`va`). Un vertice di troppo si toglie; se no si sposta il gomito a metà del tratto corto; una piega stretta che
 * non si può togliere si smussa. I due capi non si toccano.
 */
export function senzaSpezzature(via: Polyline, va: (p: Point, q: Point) => boolean): Polyline {
  const t = via.slice(), d = (p: Point, q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
  /** Quanto è brutta la strada: quanto manca ai tratti corti e alle pieghe strette. */
  const male = (l: Polyline) => {
    let m = 0;
    for (let k = 1; k < l.length; k++) {
      m += Math.max(0, SPEZZATURA_MIN - d(l[k - 1], l[k])) / SPEZZATURA_MIN;
      if (k > 1) m += Math.max(0, PIEGA_MIN_DEG - piegaDi(l[k - 2], l[k - 1], l[k])) / PIEGA_MIN_DEG;
    }
    return m;
  };
  for (let giro = 0; giro < 200; giro++) {
    const ora = male(t);
    if (ora < 1e-6) break;
    let meglio: { da: number; via: number; metti: Polyline; m: number } | null = null;
    // (si prova un cambio per volta attorno a ogni difetto, e si tiene quello che toglie di più)
    const prova = (da: number, quanti: number, metti: Polyline) => {
      const pezzo = [t[da - 1], ...metti, t[da + quanti]];
      const nuova = [...t.slice(0, da), ...metti, ...t.slice(da + quanti)], m = male(nuova);
      if (m >= ora - 1e-3 || (meglio && m >= meglio.m)) return;
      for (let k = 1; k < pezzo.length; k++) if (!va(pezzo[k - 1], pezzo[k])) return;
      meglio = { da, via: quanti, metti, m };
    };
    for (let k = 1; k < t.length - 1; k++) {
      const a = t[k - 1], b = t[k], c = t[k + 1], g = piegaDi(a, b, c);
      if (d(a, b) >= SPEZZATURA_MIN && d(b, c) >= SPEZZATURA_MIN && g >= PIEGA_MIN_DEG) continue;
      prova(k, 1, []);
      if (k + 1 < t.length - 1) { prova(k, 2, []); prova(k, 2, [{ x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 }]); }
      if (g < PIEGA_MIN_DEG) {
        const s = (SPEZZATURA_MIN * 0.55) / Math.max(0.02, Math.sin((g * Math.PI) / 360)), la = d(a, b), lc = d(b, c);
        const su = (p: Point, l: number, q: number) => ({ x: b.x + ((p.x - b.x) * q) / l, y: b.y + ((p.y - b.y) * q) / l });
        if (s < la - SPEZZATURA_MIN && s < lc - SPEZZATURA_MIN) prova(k, 1, [su(a, la, s), su(c, lc, s)]);
      }
    }
    if (!meglio) break;
    const { da, via: quanti, metti } = meglio as { da: number; via: number; metti: Polyline };
    t.splice(da, quanti, ...metti);
  }
  return t;
}

/**
 * DOVE IL RASO COPRIRÀ: una griglia fine sulla macchia, e per ogni cella quante righe di raso ANCORA DA CUCIRE ci
 * passano sopra (la riga e una fascia di due decimi per parte: a 0,4 mm d'interlinea le fasce si toccano). Un
 * passaggio può andare solo dove questo numero non è zero — il raso che viene dopo lo coprirà, sfrangiatura
 * compresa — più il solco dell'ultima riga appena cucita, da cui si parte. Mai attraverso il raso già fatto
 * (Lorenzo, 2026-10-09: «i passaggi devono sempre essere coperti… ripassare sopra il raso già fatto è un errore»).
 */
export class SottoIlRaso {
  private readonly g = 0.2;
  private readonly W: number;
  private readonly H: number;
  private readonly ox: number;
  private readonly oy: number;
  /** Quante righe da cucire coprono la cella. */
  private readonly daCucire: Int32Array;
  /** Quale riga cucita ha coperto la cella per ultima (1, 2, …); 0 = nessuna. */
  private readonly marca: Int32Array;
  private righeCucite = 0;

  /** Quante celle attorno ai capi della strada vale anche il raso fuori dal bordo: quanto la sfrangiatura va fuori. */
  private readonly capi: number;

  /** Il verso delle righe del raso che coprirà i passaggi: lì il passaggio resta dritto (R17, regola 2). */
  private readonly verso: Point | null;

  /**
   * Quanto la fascia di una riga si allarga ai suoi lati, mm. Una riga copre una cella per parte (0,6 mm in tutto): con le
   * righe più distanti restavano strisce che nessuna copriva, le strade sotto il raso si chiudevano e il filo saltava
   * (Lorenzo, 2026-12-29: «fanno dei salti tanto lunghi quando invece potrebbero passare sotto»; le sue erano a 0,7).
   */
  private readonly allarga: number;

  /** Quanto dentro il bordo nascono i denti, mm: i passaggi stanno da lì in dentro. 0 con la sfrangiatura piccola: costeggiano il bordo. */
  private readonly denti: number;

  constructor(macchia: Polyline, righe: Polyline[], fuori = 0, verso: Point | null = null, interlinea = 0, dentroSfr = 0) {
    this.denti = dentroSfr > DENTI_MIN ? dentroSfr : 0;
    this.allarga = interlinea > 0.5 ? (interlinea - 0.5) / 2 : 0;
    this.verso = verso;
    const b = ingombro([...macchia, ...righe.flat()]), g = this.g;
    this.capi = Math.max(5, Math.ceil((fuori + 0.4) / g));
    this.W = Math.ceil((b.x1 - b.x0) / g) + 5; this.H = Math.ceil((b.y1 - b.y0) / g) + 5;
    this.ox = b.x0 - 2 * g; this.oy = b.y0 - 2 * g;
    this.daCucire = new Int32Array(this.W * this.H);
    this.marca = new Int32Array(this.W * this.H);
    // solo dentro la macchia: dove la sfrangiatura porta il raso oltre il bordo, il passaggio non ci va
    const dentro = rasterizza([macchia], g, this.ox, this.oy, this.W, this.H);
    this.dentro = dentro;
    const d2 = distanzeAlQuadrato(dentro, this.W, this.H);
    this.bordo = new Float32Array(this.W * this.H);
    for (let k = 0; k < d2.length; k++) this.bordo[k] = dentro[k] ? Math.max(0, Math.sqrt(d2[k]) - 0.5) * g : 0;
    this.passati = new Uint8Array(this.W * this.H);
    // (quanto una cella fuori dalla macchia è lontana dal bordo: si guarda solo se le righe escono più di `FUORI_LIBERO`)
    if (fuori > FUORI_LIBERO) {
      const fuoriDa = new Uint8Array(this.W * this.H);
      for (let k = 0; k < fuoriDa.length; k++) fuoriDa[k] = dentro[k] ? 0 : 1;
      const f2 = distanzeAlQuadrato(fuoriDa, this.W, this.H);
      this.esce = new Uint8Array(this.W * this.H);
      for (let k = 0; k < f2.length; k++) this.esce[k] = fuoriDa[k] && (Math.sqrt(f2[k]) - 0.5) * g > FUORI_LIBERO ? 1 : 0;
    }
    this.ovunque = new Int32Array(this.W * this.H);
    this.fascia(righe, (k) => { if (dentro[k]) this.daCucire[k]++; this.ovunque[k]++; });
  }
  /** Come `daCucire` ma anche fuori dalla macchia (le punte sfrangiate in fuori): vale solo vicino ai capi della strada. */
  private readonly ovunque: Int32Array;
  private readonly dentro: Uint8Array;
  /** Quanto ogni cella è lontana dal bordo della macchia, mm (0 fuori). */
  private readonly bordo: Float32Array;

  /** Le celle fuori dalla macchia più di `FUORI_LIBERO`, fra le punte sfrangiate; null se le righe non escono tanto. */
  private readonly esce: Uint8Array | null = null;
  /** Quanti passaggi già cuciti in questa macchia corrono sulla cella (o su quella accanto). */
  private readonly passati: Uint8Array;

  /**
   * Un passaggio cucito: quelli dopo gli corrono accanto, non sopra (Lorenzo, 2026-12-29: «i passaggi sotto sono ordinati?» —
   * nelle strettoie si ammucchiavano fino a sei fili).
   */
  passato(via: Polyline): void {
    const qui = new Set<number>();
    for (let k = 1; k < via.length; k++) {
      const a = via[k - 1], b = via[k], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (this.g / 2)));
      for (let t = 0; t <= n; t++) {
        const c = this.qui({ x: a.x + ((b.x - a.x) * t) / n, y: a.y + ((b.y - a.y) * t) / n }), x = c % this.W, y = Math.floor(c / this.W);
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + dx >= 0 && x + dx < this.W && y + dy >= 0 && y + dy < this.H) qui.add((y + dy) * this.W + x + dx);
      }
    }
    for (const c of qui) if (this.passati[c] < 255) this.passati[c]++;
  }

  /**
   * Quanto è brutto far passare il filo da a a b in un punto (0 = va bene): sopra un passaggio già cucito, o fuori dal bordo fra
   * le punte sfrangiate. Fuori si va bene solo lungo la riga da cui si parte e quella a cui si arriva, che lo copre.
   */
  private brutto(a: Point, b: Point): (k: number) => number {
    const v = this.verso, R2 = 0.8 * 0.8;
    return (k) => {
      const p = this.passati[k], e = this.esce?.[k];
      if (!p && !e) return 0;
      const c = this.centro(k);
      let quanto = 0;
      if (p && (c.x - a.x) ** 2 + (c.y - a.y) ** 2 > R2 && (c.x - b.x) ** 2 + (c.y - b.y) ** 2 > R2) quanto += COSTO_SOPRA_PASSATO * p;
      if (e && !(v && [a, b].some((q) => Math.abs((c.x - q.x) * v.y - (c.y - q.y) * v.x) <= 0.25))) quanto += COSTO_FUORI;
      return quanto;
    };
  }

  /** Le celle della fascia di una riga (la riga e una cella per parte; con le righe distanti, fino a metà strada dalle accanto). */
  private fascia(righe: Polyline[], fai: (k: number, riga: number) => void): void {
    const g = this.g, lati = [0];
    for (let m = 1, n = Math.ceil(this.allarga / g); m <= n; m++) { const l = (this.allarga * m) / n; lati.push(-l, l); }
    righe.forEach((r, z) => {
      const viste = new Set<number>();
      for (let k = 1; k < r.length; k++) {
        const a = r[k - 1], b = r[k], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / (g / 2)));
        const nx = L ? -(b.y - a.y) / L : 0, ny = L ? (b.x - a.x) / L : 0;
        for (let t = 0; t <= n; t++) for (const l of lati) {
          const i = Math.floor((a.x + ((b.x - a.x) * t) / n + nx * l - this.ox) / g), j = Math.floor((a.y + ((b.y - a.y) * t) / n + ny * l - this.oy) / g);
          for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
            const x = i + di, y = j + dj;
            if (x < 0 || y < 0 || x >= this.W || y >= this.H) continue;
            const c = y * this.W + x;
            if (!viste.has(c)) { viste.add(c); fai(c, z); }
          }
        }
      }
    });
  }

  /** I tratti delle righe cucite, per il controllo esatto che un passaggio non le attraversi (griglia di 2 mm). */
  /** (`dalCapo`: dove comincia il tratto lungo la sua riga; `lunga`: la riga intera, mm) */
  private readonly cucite: Array<{ a: Point; b: Point; id: number; dalCapo: number; lunga: number }> = [];
  private readonly indice = new Map<string, number[]>();
  /**
   * Le righe delle macchie cucite prima (`giaCucite`, compresa quella da cui si è usciti) si possono scavalcare entro
   * tanto dalla loro punta, mm (di solito 0).
   */
  puntaAltrui = 0;

  /** Se il tratto p-q incrocia una riga già cucita (l'ultima, da cui si riparte, solo a metà: i capi si toccano). */
  attraversa(p: Point, q: Point): boolean {
    const G = 2, ultima = this.righeCucite, visti = new Set<number>();
    for (let gx = Math.floor(Math.min(p.x, q.x) / G); gx <= Math.floor(Math.max(p.x, q.x) / G); gx++)
      for (let gy = Math.floor(Math.min(p.y, q.y) / G); gy <= Math.floor(Math.max(p.y, q.y) / G); gy++)
        for (const z of this.indice.get(`${gx},${gy}`) ?? []) {
          if (visti.has(z)) continue;
          visti.add(z);
          const { a, b, id, dalCapo, lunga } = this.cucite[z];
          const rx = q.x - p.x, ry = q.y - p.y, sx = b.x - a.x, sy = b.y - a.y, den = rx * sy - ry * sx;
          if (Math.abs(den) < 1e-12) continue;
          const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / den, u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / den;
          if (!(t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6)) continue;
          // l'ultima riga cucita è il solco da cui si riparte: la si può toccare vicino ai suoi capi (da lì si esce), ma
          // non riattraversare a metà — sarebbe un filo sopra il raso appena fatto
          if (id === ultima || (id <= 0 && this.puntaAltrui > 0)) {
            const sulla = dalCapo + u * Math.hypot(sx, sy), tolto = id === ultima ? 0.05 : this.puntaAltrui;
            if (sulla < tolto || lunga - sulla < tolto) continue;
          }
          return true;
        }
    return false;
  }

  private registra(r: Polyline, id: number): void {
    let lunga = 0;
    for (let k = 1; k < r.length; k++) lunga += Math.hypot(r[k].x - r[k - 1].x, r[k].y - r[k - 1].y);
    let dalCapo = 0;
    for (let k = 1; k < r.length; k++) {
      const a = r[k - 1], b = r[k], n = this.cucite.length;
      this.cucite.push({ a, b, id, dalCapo, lunga });
      dalCapo += Math.hypot(b.x - a.x, b.y - a.y);
      for (let gx = Math.floor(Math.min(a.x, b.x) / 2); gx <= Math.floor(Math.max(a.x, b.x) / 2); gx++)
        for (let gy = Math.floor(Math.min(a.y, b.y) / 2); gy <= Math.floor(Math.max(a.y, b.y) / 2); gy++) {
          const c = this.indice.get(`${gx},${gy}`);
          if (c) c.push(n); else this.indice.set(`${gx},${gy}`, [n]);
        }
    }
  }

  /**
   * Il raso delle macchie cucite prima che entra in questa: il ponte della macchia prima ci arriva dentro di mezzo
   * millimetro (più la sfrangiatura), e il passaggio d'ingresso non deve tagliarne le punte. Solo per `attraversa`:
   * qui sopra il raso di questa macchia è ancora tutto da fare. La riga che finisce in `partenza` (dove la macchia
   * prima è uscita) è il solco da cui si parte, come l'ultima riga cucita: finché qui non si cuce, non si conta.
   */
  giaCucite(righe: Polyline[], partenza?: Point): void {
    const da = (r: Polyline) => !!partenza && [r[0], r[r.length - 1]].some((q) => Math.hypot(q.x - partenza.x, q.y - partenza.y) < 1e-6);
    for (const r of righe) this.registra(r, da(r) ? 0 : -1);
  }

  /** Le righe appena cucite: le loro celle non sono più da cucire; l'ultima resta il solco da cui si riparte. */
  occupa(righe: Polyline[]): void {
    const base = this.righeCucite;
    righe.forEach((r, z) => this.registra(r, base + z + 1));
    this.fascia(righe, (k, z) => { if (this.daCucire[k] > 0 && this.dentro[k]) this.daCucire[k]--; if (this.ovunque[k] > 0) this.ovunque[k]--; this.marca[k] = base + z + 1; });
    this.righeCucite = base + righe.length;
  }

  private qui(p: Point): number {
    const i = Math.min(this.W - 1, Math.max(0, Math.floor((p.x - this.ox) / this.g)));
    const j = Math.min(this.H - 1, Math.max(0, Math.floor((p.y - this.oy) / this.g)));
    return j * this.W + i;
  }
  private centro(k: number): Point { return { x: this.ox + ((k % this.W) + 0.5) * this.g, y: this.oy + (Math.floor(k / this.W) + 0.5) * this.g }; }

  /** Il punto più vicino a `p` dove il raso ancora da fare coprirà (l'ingresso nella macchia). */
  vicino(p: Point): Point {
    let best = -1, bd = Infinity;
    for (let k = 0; k < this.daCucire.length; k++) if (this.daCucire[k] > 0) {
      const c = this.centro(k), d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
      if (d < bd) { bd = d; best = k; }
    }
    return best < 0 ? p : this.centro(best);
  }

  /**
   * La strada più corta, coperta, da `a` a `b` (A* sulla griglia, poi tirata dritta dove resta coperta), cucita a linea
   * spezzata (`lineaSpezzata`); null se non c'è.
   */
  strada(a: Point, b: Point): Polyline | null {
    const via = this.stradaTesa(a, b);
    if (!via) return null;
    // (lo spostamento resta dove il raso coprirà, e non attraversa le righe già cucite; vicino ai due capi vale quello che
    // valeva per la strada: di lì si entra e si esce)
    const vicinoAiCapi = (s: Point) => Math.hypot(s.x - a.x, s.y - a.y) < 0.6 || Math.hypot(s.x - b.x, s.y - b.y) < 0.6;
    const brutto = this.brutto(a, b);
    const va = (p: Point, q: Point) => {
      if (this.cucite.length > 0 && this.attraversa(p, q)) return false;
      const m = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (this.g / 3)));
      for (let t = 0; t <= m; t++) {
        const s = { x: p.x + ((q.x - p.x) * t) / m, y: p.y + ((q.y - p.y) * t) / m };
        if (brutto(this.qui(s)) > 0) return false;
        if (!(this.daCucire[this.qui(s)] > 0) && !vicinoAiCapi(s)) return false;
      }
      return true;
    };
    // (per togliere una spezzatura un tratto vale se resta coperto; vicino ai capi, dove le punte escono dal bordo, come per la strada)
    const R = this.capi * this.g;
    const aiCapi = (s: Point) => [a, b].some((q) => Math.max(Math.abs(s.x - q.x), Math.abs(s.y - q.y)) <= R);
    const copre = (p: Point, q: Point) => {
      if (this.cucite.length > 0 && this.attraversa(p, q)) return false;
      const m = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (this.g / 3)));
      for (let t = 0; t <= m; t++) {
        const s = { x: p.x + ((q.x - p.x) * t) / m, y: p.y + ((q.y - p.y) * t) / m }, k = this.qui(s);
        if (brutto(k) > 0) return false;
        if (!(this.daCucire[k] > 0) && !vicinoAiCapi(s) && !(this.ovunque[k] > 0 && aiCapi(s))) return false;
      }
      return true;
    };
    return senzaSpezzature(lineaSpezzata(via, va, this.verso, Math.round(a.x * 100) * 31 + Math.round(a.y * 100)), copre);
  }

  /** Quanto costa un passo della strada in una cella, per quanto è lontana dal bordo (vedi `stradaTesa`). */
  private passo(k: number): number {
    const bv = this.bordo[k];
    if (bv < MARGINE_COPERTURA) return this.denti ? 1 + PESO_DENTI : COSTO_FASCIA_COPERTURA;
    return this.denti ? 1 + PESO_DENTI * Math.max(0, 1 - bv / this.denti) : 1 + PESO_BORDO * Math.min(2, bv - MARGINE_COPERTURA);
  }

  /** La strada più corta, coperta, da `a` a `b`, tirata dritta dove resta coperta; null se non c'è. */
  private stradaTesa(a: Point, b: Point): Polyline | null {
    const W = this.W, n = this.daCucire.length, ultima = this.righeCucite;
    const s0 = this.qui(a), t0 = this.qui(b);
    // vicino ai capi (le righe sfrangiate finiscono fino a quanto la sfrangiatura va fuori) vale anche il raso fuori dal
    // bordo
    const sx = s0 % W, sy = Math.floor(s0 / W), qx = t0 % W, qy = Math.floor(t0 / W), R = this.capi;
    const aiCapi = (v: number) => { const x = v % W, y = Math.floor(v / W); return Math.max(Math.abs(x - sx), Math.abs(y - sy)) <= R || Math.max(Math.abs(x - qx), Math.abs(y - qy)) <= R; };
    const passa = (v: number) => this.daCucire[v] > 0 || v === t0 || v === s0 || (ultima > 0 && this.marca[v] === ultima) || (this.ovunque[v] > 0 && aiCapi(v));
    /**
     * Se il filo dritto da p a q resta coperto, non attraversa righe cucite e non entra nella macchia più dei suoi due
     * capi (più tre decimi): tirando dritta una strada che costeggia il bordo, non si taglia per l'interno.
     */
    // (`alPiu`: quanto costa la strada fra i due punti; con la sfrangiatura grande il filo dritto, che taglierebbe fra i denti, non
    // deve costare di più)
    // (`concesso`: quanto di brutto c'è già sulla strada fra i due punti; il filo dritto non ne deve avere di più)
    const brutto = this.brutto(a, b);
    const libero = (p: Point, q: Point, concesso = 0, alPiu = Infinity) => {
      if (this.cucite.length > 0 && this.attraversa(p, q)) return false;
      let male = 0, costo = 0;
      // (fino alla fascia dove i passaggi devono stare, un millimetro dentro: R17)
      const limite = this.denti ? Infinity : Math.max(this.bordo[this.qui(p)], this.bordo[this.qui(q)], MARGINE_COPERTURA + 0.5) + 0.3;
      const m = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (this.g / 3))), lungo = Math.hypot(q.x - p.x, q.y - p.y) / (m + 1);
      for (let t = 0; t <= m; t++) {
        const k = this.qui({ x: p.x + ((q.x - p.x) * t) / m, y: p.y + ((q.y - p.y) * t) / m });
        if (!passa(k) || this.bordo[k] > limite) return false;
        costo += this.passo(k) * lungo;
        if (costo > alPiu) return false;
        if (t > 0) male += brutto(k);
      }
      return male <= 0 || (concesso > 0 && male / 3 <= concesso + COSTO_SOPRA_PASSATO);
    };
    // prima il filo dritto: la griglia va da centro a centro di cella (0,2 mm) e, fra righe fitte, può tagliare una
    // riga che il filo dritto non tocca (la volta di mezzo millimetro dal ponte della macchia prima alla riga dopo)
    if (libero(a, b)) return [a, b];
    const gcost = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), chiuso = new Uint8Array(n);
    const tx = t0 % W, ty = Math.floor(t0 / W);
    const h = (k: number) => { const dx = Math.abs((k % W) - tx), dy = Math.abs(Math.floor(k / W) - ty); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
    const heap: Array<[number, number]> = [[h(s0), s0]];
    gcost[s0] = 0;
    const su = (i: number) => { while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const giu = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) return; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
    // solo i quattro passi dritti: in diagonale si potrebbe scivolare fra due celle cucite che si toccano d'angolo
    const passi = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (heap.length) {
      const [, u] = heap[0];
      const last = heap.pop()!;
      if (heap.length) { heap[0] = last; giu(0); }
      if (chiuso[u]) continue;
      chiuso[u] = 1;
      if (u === t0) break;
      const ux = u % W, uy = Math.floor(u / W);
      for (const [dx, dy] of passi) {
        const vx = ux + dx, vy = uy + dy;
        if (vx < 0 || vy < 0 || vx >= W || vy >= this.H) continue;
        const v = vy * W + vx;
        if (!passa(v) || chiuso[v]) continue;
        if (this.cucite.length > 0 && this.attraversa(this.centro(u), this.centro(v))) continue;
        // (2026-10-26, dal DST di Stilista) I PASSAGGI COSTEGGIANO IL BORDO: un passo costa di più quanto più è lontano
        // dal bordo, così la strada non va in mezzo alla macchia. Ma almeno un millimetro dentro (R17, 2026-11-17): nella
        // fascia lungo il bordo, dove la sfrangiatura può non coprire, un passo costa `COSTO_FASCIA_COPERTURA`.
        // Con la sfrangiatura grande al contrario: costa di più sul bordo, e niente dall'origine dei denti in dentro
        const nd = gcost[u] + this.passo(v) + brutto(v);
        if (nd < gcost[v]) { gcost[v] = nd; prev[v] = u; heap.push([nd + h(v), v]); su(heap.length - 1); }
      }
    }
    if (prev[t0] < 0) return null;
    const celle: Point[] = [];
    for (let k = t0; k !== -1; k = prev[k]) celle.push(this.centro(k));
    celle.reverse();
    // tirata dritta: dall'ultimo punto tenuto, il più lontano che si raggiunge restando coperti
    const out: Polyline = [a];
    let i = 0;
    const tutte = [a, ...celle.slice(1, -1), b];
    const fin = [0];
    const costi = [0];
    for (let k = 1; k < tutte.length; k++) costi.push(costi[k - 1] + this.passo(this.qui(tutte[k])) * this.g);
    for (let k = 1; k < tutte.length; k++) fin.push(fin[k - 1] + brutto(this.qui(tutte[k])));
    while (i < tutte.length - 1) {
      let j = tutte.length - 1;
      while (j > i + 1 && !libero(tutte[i], tutte[j], fin[j] - fin[i], this.denti ? costi[j] - costi[i] : Infinity)) j--;
      if (j === i + 1 && this.cucite.length > 0 && this.attraversa(tutte[i], tutte[j])) return null;
      out.push(tutte[j]);
      i = j;
    }
    return out;
  }
}

/**
 * LA MACCHIA SENZA LE TACCHE DEL BORDO, per calcolare righe e parti (Lorenzo, 2026-12-29, sui grumi di passaggi: «vediamo come
 * possiamo risolverle»). Una rientranza di un paio di millimetri interrompe le righe: lì il raso si divideva in strisce di una,
 * due, tre righe, e ognuna voleva i suoi passaggi (sul suo disegno due parti su tre). La sfrangiatura grande la riempie comunque.
 * Si riempie dove un cerchio largo `TACCA_LARGA` non entra, un pezzo per volta, se è piccolo (`TACCA_AREA`) e ha una bocca sola:
 * con due bocche è il collo di un'apertura, e tapparlo la chiuderebbe. Il contorno resta quello, tranne lì: da una
 * sponda all'altra va l'arco di quel cerchio (con un filo dritto le sponde diventavano spigoli, e il raso si divideva di nuovo lì). Senza tacche torna la macchia com'è.
 */
export function senzaTacche(macchia: Polyline): Polyline {
  const g = PASSO_GRIGLIA, r = TACCA_LARGA / 2, b = ingombro(macchia), orlo = Math.ceil(r / g) + 4;
  const ox = b.x0 - orlo * g, oy = b.y0 - orlo * g, W = Math.ceil((b.x1 - b.x0) / g) + 2 * orlo + 1, H = Math.ceil((b.y1 - b.y0) / g) + 2 * orlo + 1;
  const m = rasterizza([macchia], g, ox, oy, W, H), n = W * H, R2 = (r / g) * (r / g);
  // allargata di r e ristretta di r: dove il cerchio non entra resta pieno
  const f2 = distanzeAlQuadrato(m.map((x) => (x ? 0 : 1)), W, H), largo = new Uint8Array(n);
  for (let k = 0; k < n; k++) largo[k] = m[k] || f2[k] <= R2 ? 1 : 0;
  const d2 = distanzeAlQuadrato(largo, W, H), visto = new Uint8Array(n);
  /** Di quale tacca è ogni cella (1, 2, …), e una cella attorno: per trovare il pezzo di contorno che la chiude. */
  const tacca = new Int32Array(n);
  let chiuse = 0;
  for (let k0 = 0; k0 < n; k0++) {
    if (m[k0] || visto[k0] || !(largo[k0] && d2[k0] > R2)) continue;
    const pezzo = [k0];
    visto[k0] = 1;
    for (let z = 0; z < pezzo.length; z++) for (const s of [1, -1, W, -W]) {
      const q = pezzo[z] + s;
      if (!m[q] && !visto[q] && largo[q] && d2[q] > R2) { visto[q] = 1; pezzo.push(q); }
    }
    if (pezzo.length * g * g < 0.02 || pezzo.length * g * g > TACCA_AREA) continue;
    // le bocche: le celle vuote tutt'attorno, a gruppi che si toccano
    const mio = new Set(pezzo), attorno = new Set<number>(), otto = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
    for (const c of pezzo) for (const s of otto) if (!m[c + s] && !mio.has(c + s)) attorno.add(c + s);
    let bocche = 0;
    while (attorno.size) {
      const coda = [attorno.values().next().value as number];
      attorno.delete(coda[0]);
      bocche++;
      while (coda.length) { const c = coda.pop()!; for (const s of otto) if (attorno.delete(c + s)) coda.push(c + s); }
    }
    if (bocche !== 1) continue;
    chiuse++;
    for (const c of pezzo) for (const s of [0, ...otto]) tacca[c + s] = chiuse;
  }
  if (!chiuse) return macchia;
  // il contorno a passi di un decimo: per ogni tacca, dal primo all'ultimo punto che la tocca
  const chiusa = Math.hypot(macchia[0].x - macchia[macchia.length - 1].x, macchia[0].y - macchia[macchia.length - 1].y) < 1e-9;
  const base = chiusa ? macchia.slice(0, -1) : macchia, fitto: Array<{ p: Point; vero: boolean }> = [];
  base.forEach((p, i) => {
    const q = base[(i + 1) % base.length], passi = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / g));
    for (let z = 0; z < passi; z++) fitto.push({ p: { x: p.x + ((q.x - p.x) * z) / passi, y: p.y + ((q.y - p.y) * z) / passi }, vero: z === 0 });
  });
  const N = fitto.length, tocca: number[][] = Array.from({ length: chiuse + 1 }, () => []);
  fitto.forEach(({ p }, i) => { const t = tacca[Math.floor((p.y - oy) / g) * W + Math.floor((p.x - ox) / g)]; if (t) tocca[t].push(i); });
  const tolti = new Uint8Array(N), archi = new Map<number, Polyline>(), segno = Math.sign(polygonArea(base));
  for (const l of tocca) {
    if (l.length < 2) continue;
    // (il giro è chiuso: la tacca va dal punto dopo il vuoto più lungo a quello prima)
    let z0 = 0, vuoto = -1;
    l.forEach((i, z) => { const v = ((i - l[(z + l.length - 1) % l.length] + N - 1) % N) + 1; if (v > vuoto) { vuoto = v; z0 = z; } });
    const da = l[z0], quanti = N - vuoto;
    let doppia = 0, corsa = 0;
    for (let k = 1; k <= quanti; k++) {
      const o = fitto[da].p, u = fitto[(da + k - 1) % N].p, q = fitto[(da + k) % N].p;
      doppia += (u.x - o.x) * (q.y - o.y) - (q.x - o.x) * (u.y - o.y); corsa += Math.hypot(q.x - u.x, q.y - u.y);
    }
    // (mai più di una tacca: il taglio che porta a un buco, `conBuco`, può cominciare proprio lì)
    if (quanti < 2 || corsa > 8 * TACCA_LARGA || Math.abs(doppia) / 2 > 2 * TACCA_AREA) continue;
    for (let k = 1; k < quanti; k++) tolti[(da + k) % N] = 1;
    // l'arco, che entra verso la macchia
    const p = fitto[da].p, q = fitto[(da + quanti) % N].p, c = Math.hypot(q.x - p.x, q.y - p.y) || 1e-9, R = Math.max(r, c / 2);
    const ux = (q.x - p.x) / c, uy = (q.y - p.y) / c, nx = -uy * segno, ny = ux * segno, h = Math.sqrt(Math.max(0, R * R - (c * c) / 4));
    const a0 = Math.asin(Math.min(1, c / 2 / R)), pezzi = Math.max(2, Math.ceil((2 * a0 * R) / 0.3)), arco: Polyline = [p];
    for (let z = 1; z < pezzi; z++) {
      const w = -a0 + (2 * a0 * z) / pezzi, l = R * Math.sin(w), f = R * Math.cos(w) - h;
      arco.push({ x: (p.x + q.x) / 2 + ux * l + nx * f, y: (p.y + q.y) / 2 + uy * l + ny * f });
    }
    archi.set(da, [...arco, q]);
  }
  const out = simplifyPolyline(fitto.flatMap((f, i) => (tolti[i] ? [] : archi.get(i) ?? (f.vero ? [f.p] : []))), 0.02);
  return out.length < 4 ? macchia : chiusa ? [...out, out[0]] : out;
}

/** Un numero a caso fra 0 e 1, sempre lo stesso per gli stessi tre interi: stesso disegno, stesso ricamo. */
function caso(a: number, b: number, c: number): number {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Le CELLE del raso: le righe in ordine di avanzamento; una riga continua la cella della riga di prima se si
 * sovrappongono e nessun'altra delle due righe ci si sovrappone (dove la macchia si divide o si riunisce, cella
 * nuova). `u` è il verso delle righe.
 */
function celleDelRaso(righe: Polyline[], u: Point, interlinea: number, macchia?: Polyline): { celle: Polyline[][]; lati: Array<[number, number]> } {
  const n = { x: -u.y, y: u.x };
  type Info = { r: Polyline; s: number; lo: number; hi: number };
  const info: Info[] = righe.filter((r) => r.length >= 2).map((r) => {
    const a = r[0], b = r[r.length - 1], t0 = a.x * u.x + a.y * u.y, t1 = b.x * u.x + b.y * u.y;
    // tutte nello stesso verso: la serpentina la fa chi le cuce
    return { r: t0 <= t1 ? r : r.slice().reverse(), s: a.x * n.x + a.y * n.y, lo: Math.min(t0, t1), hi: Math.max(t0, t1) };
  });
  info.sort((p, q) => p.s - q.s || p.lo - q.lo);
  const celle: Array<{ righe: Info[]; ultima: Info; n: number }> = [];
  /** I vicini: [a, b] = la cella a, dalla sua ultima riga, tocca la cella b dalla sua prima. */
  const lati: Array<[number, number]> = [];
  let aperte: typeof celle = [];
  for (let k = 0; k < info.length;) {
    let j = k;
    while (j < info.length && Math.abs(info[j].s - info[k].s) < interlinea * 0.25) j++;
    const livello = info.slice(k, j);
    const tocca = (a: Info, b: Info) => a.lo < b.hi && b.lo < a.hi && Math.abs(a.s - b.s) < interlinea * 1.6;
    // la volta fra due righe (da un capo dell'una allo stesso capo dell'altra) deve restare nella macchia: dove la
    // macchia rientra (una ∩, un dente) le righe accanto hanno lunghezze molto diverse e la volta uscirebbe — lì
    // comincia un'altra cella
    const voltaDentro = (a: Info, b: Info) => !macchia || [[a.r[0], b.r[0]], [a.r[a.r.length - 1], b.r[b.r.length - 1]]].every(([p, q]) => {
      for (const t of [0.25, 0.5, 0.75]) {
        const m = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
        if (!pointInPolygon(m, macchia) && distanceToBoundary(m, macchia) > 0.1) return false;
      }
      return true;
    });
    const nuove: typeof celle = [];
    for (const x of livello) {
      const sopra = aperte.filter((c) => tocca(c.ultima, x));
      const c0 = sopra.length === 1 ? sopra[0] : null;
      if (c0 && livello.filter((y) => tocca(c0.ultima, y)).length === 1 && voltaDentro(c0.ultima, x)) { c0.righe.push(x); c0.ultima = x; nuove.push(c0); }
      else {
        const c = { righe: [x], ultima: x, n: celle.length };
        celle.push(c); nuove.push(c);
        for (const a of sopra) lati.push([a.n, c.n]);
      }
    }
    aperte = nuove;
    k = j;
  }
  return { celle: celle.map((c) => c.righe.map((x) => x.r)), lati };
}

/**
 * LA STRADA VERA DI UN PASSAGGIO, per il piano: quanto è lungo andare da `a` a `b` dentro la macchia costeggiando il
 * bordo (lo stesso costo della griglia dei passaggi: vicino al bordo un millimetro vale uno, in mezzo alla macchia di
 * più). In linea d'aria il piano sbagliava: attorno al buco di una macchia a C quattro millimetri diventano dieci.
 * Una mappa delle distanze per ogni punto di partenza (Dijkstra su una griglia di un quarto di millimetro), tenuta.
 * (Griglie più grosse, da 0,4–0,5 mm, sono più svelte ma i passaggi crescevano di un sesto: provate e lasciate.)
 */
const STRADA_MAX = 150;
const STRADA_BANDA = 2;

function stradaVera(macchia: Polyline, dentroSfr = 0): (a: Point, b: Point) => number {
  // (con la sfrangiatura grande i passaggi non costeggiano: si misura su tutta la macchia, col costo che ha la loro griglia;
  // celle da mezzo millimetro, che tutta la macchia è grande)
  const denti = dentroSfr > DENTI_MIN ? dentroSfr : 0;
  const g = denti ? 0.5 : 0.25, b0 = ingombro(macchia);
  const W = Math.ceil((b0.x1 - b0.x0) / g) + 5, H = Math.ceil((b0.y1 - b0.y0) / g) + 5, ox = b0.x0 - 2 * g, oy = b0.y0 - 2 * g;
  const tutta = rasterizza([macchia], g, ox, oy, W, H);
  const d2 = distanzeAlQuadrato(tutta, W, H);
  // solo la fascia entro 2 mm dal bordo: i passaggi la costeggiano, e così le mappe costano un terzo (sul pannello di
  // prova stessi passaggi, 2.001 mm contro 1.989 con la macchia intera; 2,6 s invece di 7,9)
  const dentro = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) dentro[k] = tutta[k] && (denti > 0 || (Math.sqrt(d2[k]) - 0.5) * g <= STRADA_BANDA) ? 1 : 0;
  // (lo stesso costo della griglia dei passaggi, R17 compresa: un millimetro dentro costa uno)
  const peso = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) {
    const bv = Math.max(0, Math.sqrt(d2[k]) - 0.5) * g;
    peso[k] = dentro[k] ? (bv < MARGINE_COPERTURA ? COSTO_FASCIA_COPERTURA : denti ? 1 + PESO_DENTI * Math.max(0, 1 - bv / denti) : 1 + PESO_BORDO * Math.min(2, bv - MARGINE_COPERTURA)) : 0;
  }
  /** La cella dentro più vicina a p (i capi delle righe sfrangiate stanno anche mezzo millimetro fuori). */
  const cella = (p: Point): number => {
    const i0 = Math.floor((p.x - ox) / g), j0 = Math.floor((p.y - oy) / g);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= 3 && best < 0; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H || !dentro[j * W + i]) continue;
      const dd = (i - i0) ** 2 + (j - j0) ** 2;
      if (dd < bd) { bd = dd; best = j * W + i; }
    }
    return best;
  };
  const mappe = new Map<number, Float32Array>();
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];
  // la coda di priorità, una sola per tutte le mappe (array tipizzati: è la parte che conta nel tempo)
  let hk = new Float64Array(1024), hv = new Int32Array(1024), n = 0;
  const metti = (key: number, v: number) => {
    if (n === hk.length) { const k2 = new Float64Array(n * 2), v2 = new Int32Array(n * 2); k2.set(hk); v2.set(hv); hk = k2; hv = v2; }
    let i = n++;
    while (i > 0) { const q = (i - 1) >> 1; if (hk[q] <= key) break; hk[i] = hk[q]; hv[i] = hv[q]; i = q; }
    hk[i] = key; hv[i] = v;
  };
  const togli = () => {
    const key = hk[--n], v = hv[n];
    let i = 0;
    for (;;) { const l = 2 * i + 1; if (l >= n) break; const m = l + 1 < n && hk[l + 1] < hk[l] ? l + 1 : l; if (hk[m] >= key) break; hk[i] = hk[m]; hv[i] = hv[m]; i = m; }
    hk[i] = key; hv[i] = v;
  };
  const mappa = (s0: number): Float32Array => {
    let dist = mappe.get(s0);
    if (dist) return dist;
    dist = new Float32Array(W * H).fill(Infinity);
    dist[s0] = 0;
    n = 0; metti(0, s0);
    while (n) {
      const du = hk[0], u = hv[0];
      togli();
      if (du > dist[u]) continue;
      if (du > STRADA_MAX) break;        // (più lontano un passaggio non conviene mai: lì vale la linea d'aria per tre)
      const ux = u % W, uy = (u - ux) / W;
      for (let t = 0; t < 8; t++) {
        const vx = ux + DX[t], vy = uy + DY[t];
        if (vx < 0 || vy < 0 || vx >= W || vy >= H) continue;
        const v = vy * W + vx;
        if (!dentro[v]) continue;
        const esatto = du + DL[t] * g * (peso[u] + peso[v]) / 2;
        // (coi denti il costo in mezzo è tutto uguale: va arrotondato come lo tiene la mappa, se no a parità la stessa cella torna
        // in coda senza fine)
        const nd = denti ? Math.fround(esatto) : esatto;
        if (nd < dist[v]) { dist[v] = nd; metti(nd, v); }
      }
    }
    mappe.set(s0, dist);
    return dist;
  };
  return (a, b) => {
    const sa = cella(a), sb = cella(b);
    if (sa < 0 || sb < 0) return Math.hypot(b.x - a.x, b.y - a.y);
    // (dalla mappa della partenza o dell'arrivo, se è già pronta: la strada è la stessa nei due versi)
    const v = (mappe.get(sb) ?? mappa(sa))[mappe.has(sb) ? sa : sb];
    return Number.isFinite(v) ? v : Math.hypot(b.x - a.x, b.y - a.y) * 3;
  };
}

/** Il piano di riserva: dalla cella più vicina, poi la più vicina a dove si è finiti. */
function pianoVicino(celle: Polyline[][], ingresso: Point, meta: Point | null): Polyline[][] {
  const capiDi = (c: Polyline[]) => [c[0][0], c[0][c[0].length - 1], c[c.length - 1][0], c[c.length - 1][c[c.length - 1].length - 1]];
  const orienta = (c: Polyline[], angolo: number) => {
    const ordinate = angolo >= 2 ? c.slice().reverse() : c, primaGirata = angolo === 1 || angolo === 3;
    return ordinate.map((r, z) => ((z % 2 === 1) !== primaGirata ? r.slice().reverse() : r));
  };
  const restano = celle.map((_, z) => z), out: Polyline[][] = [];
  let qui = ingresso;
  while (restano.length) {
    let bz = 0, ba = 0, bd = Infinity;
    restano.forEach((z, w) => capiDi(celle[z]).forEach((q, a) => { const x = Math.hypot(q.x - qui.x, q.y - qui.y); if (x < bd) { bd = x; bz = w; ba = a; } }));
    const o = orienta(celle[restano.splice(bz, 1)[0]], ba);
    out.push(o);
    const r = o[o.length - 1];
    qui = r[r.length - 1];
  }
  void meta;
  return out;
}

/**
 * IL PIANO DEL RASO di una macchia: in che ordine e in che verso cucire le sue celle. Due regole di Lorenzo
 * (2026-10-09): il raso va **da sinistra a destra**; e i passaggi da una parte all'altra della macchia stanno
 * **sempre sotto il raso**, mai sopra quello già cucito. Il secondo è un vincolo: finita una cella, la prossima
 * deve essere raggiungibile passando solo per celle ancora da cucire, dal lato dove la cella è finita (il raso
 * che verrà copre il passaggio). Il primo è una preferenza, come finire dove si esce (col ponte: dentro il ponte).
 * Si cerca fra gli ordini possibili (sono poche celle) il migliore che rispetta il vincolo.
 *
 * Una U aperta a destra, per esempio: un braccio da destra verso la base, poi la base da sinistra (ci si
 * arriva sotto, attraverso la base stessa), poi l'altro braccio verso destra.
 */
/**
 * I pesi del piano (Lorenzo, 2026-10-12: «ancora troppi passaggi lunghi e rasafilo… gli ingressi e le uscite li
 * metterei nei punti più vicini alle macchie vicine»): FINIRE vicino alla macchia dopo conta più dell'andare da
 * sinistra a destra. Ogni millimetro fra la fine del raso e la macchia dopo costa come due celle cucite da destra.
 */
const PESO_USCITA = 100;
/**
 * (2026-10-26, dal DST di Stilista) CON LE PASSATE I PASSAGGI COSTANO: ogni millimetro di passaggio dentro la macchia,
 * misurato sulla strada vera lungo il bordo (`stradaVera`), costa 5; ogni millimetro di salto, all'ingresso e
 * all'uscita, 20 — non più 100 l'uscita e quasi niente i passaggi. Lorenzo: «accetto salti un po' più lunghi fra le
 * macchie». La macchia si cuce così in una passata dal lato d'ingresso a quello d'uscita, e dove la forma si divide si
 * torna all'altro ramo col passaggio più corto. Pesi scelti misurando sulle nove macchie tracciate con Stilista.
 */
const PESO_PASSAGGIO = 5;
const PESO_SALTO_MM = 80;
/**
 * IL FILO DI UN SALTO NON PASSA MAI SOPRA UNA MACCHIA (Lorenzo, 2026-10-26: «la freccia blu presenta un passaggio da
 * macchia a macchia, ma poi lì viene ricamata e quel filo si incastrerà sicuramente sotto il ricamo; questo è da
 * evitare, conviene spostare il punto di ingresso»): il raso o il punto sopra che vengono dopo lo imprigionano, e non
 * si taglia più. Un ingresso così costa quanto dieci metri di passaggio: si sceglie solo se non ce n'è un altro.
 */
const COSTO_SALTO_SOPRA = 5e4;
/** Un salto dentro la macchia, dove nessun passaggio coperto arriva: costa come 6 mm di uscita lontana. */
const COSTO_SALTO = 1e6;
const PENALE_SINISTRA = 50;
/** Quante mosse per passo provano le ricerche in più, quando la prima arriva al tetto (`pianoDelRaso`). */
const MOSSE_STRETTE = [2, 3];

function pianoDelRaso(
  celle: Polyline[][], lati: Array<[number, number]>, ingresso: Point, meta: Point | null, ponte: boolean, u: Point,
  daSinistra = false, passate = false, ingressoCucito = false, strada?: (a: Point, b: Point) => number,
  saltoSopra?: (a: Point, b: Point) => boolean, ingressoVicino?: Point, versoDopo?: Point, ingressoCosto?: (b: Point) => number,
  passoRighe = 0,
): Polyline[][] | null {
  // i passaggi dentro la macchia si misurano sulla strada vera (lungo il bordo); il salto d'ingresso in linea d'aria
  const lungo = (primo: boolean, a: Point, b: Point) => (strada && !(primo && !ingressoCucito) ? strada(a, b) : d(a, b));
  const PENALE_INDIETRO = daSinistra ? PENALE_SINISTRA : 0;
  // con le passate: l'uscita lontana costa come un salto più lungo, e ogni passaggio costa; si arriva alla prima riga
  // col salto (o, se la macchia è unita alla prima, con un passaggio)
  const pesoUscita = passate ? PESO_SALTO_MM : PESO_USCITA;
  const pesoVia = (primo: boolean) => (!passate ? 0.01 : primo && !ingressoCucito ? PESO_SALTO_MM : PESO_PASSAGGIO);
  // IL SALTO D'INGRESSO (con le passate): dritto all'inizio della prima riga, se il suo filo non passa sopra una macchia
  // (il ricamo che viene dopo lo imprigionerebbe); se no al punto del bordo più vicino all'uscita, e da lì un passaggio
  // sotto il raso fino alle righe. Il piano prende il meno caro dei due.
  const ingressoDiretto = (da: Point, b: Point) => {
    const dritto = PESO_SALTO_MM * d(da, b) + (saltoSopra?.(da, b) ? COSTO_SALTO_SOPRA : 0);
    const dalBordo = ingressoVicino ? PESO_SALTO_MM * d(da, ingressoVicino) + PESO_PASSAGGIO * (strada ? strada(ingressoVicino, b) : d(ingressoVicino, b)) : Infinity;
    return Math.min(dritto, dalBordo);
  };
  const conIngresso = (primo: boolean) => passate && primo && !ingressoCucito;
  const viaCosto = (primo: boolean, via: number, da: Point, b: Point) =>
    (conIngresso(primo) ? ingressoDiretto(da, b) : primo && ingressoCosto ? ingressoCosto(b) : via * lungo(primo, da, b));
  const N = celle.length;
  if (!N) return [];
  // il verso «da sinistra a destra»: perpendicolare alle righe, con la x che cresce
  let av = { x: u.y, y: -u.x };
  if (av.x < -1e-9 || (Math.abs(av.x) < 1e-9 && av.y < 0)) av = { x: -av.x, y: -av.y };
  const pos = (r: Polyline) => r[0].x * av.x + r[0].y * av.y;
  const vicini = celle.map(() => ({ fine: [] as number[], inizio: [] as number[] }));
  for (const [a, b] of lati) { vicini[a].fine.push(b); vicini[b].inizio.push(a); }
  const serp = (righe: Polyline[], primaGirata: boolean) => righe.map((r, z) => ((z % 2 === 1) !== primaGirata ? r.slice().reverse() : r));
  const fineDi = (b: Polyline[]) => { const r = b[b.length - 1]; return r[r.length - 1]; };
  const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const indietro = (righe: Polyline[]) => (righe.length > 1 && pos(righe[righe.length - 1]) < pos(righe[0]) - 0.5 ? 1 : 0);
  type Mossa = { blocchi: Polyline[][]; fine: Point; lato: 'fine' | 'inizio'; costo: number };
  const ultimaRiga = (m: Mossa) => { const b = m.blocchi[m.blocchi.length - 1]; return b[b.length - 1]; };

  // le mosse per una cella: il verso (dalla prima riga all'ultima, o al contrario) e da che capo cominciare
  // i blocchi girati si preparano una volta sola (la ricerca ne prova migliaia di combinazioni)
  const cache = new Map<string, Polyline[]>();
  const girato = (chiave: string, fai: () => Polyline[]) => { let b = cache.get(chiave); if (!b) { b = fai(); cache.set(chiave, b); } return b; };
  const mosse = (c: number, da: Point, ultima: boolean, primo: boolean): Mossa[] => {
    const via = pesoVia(primo);
    const out: Mossa[] = [];
    for (const dir of [0, 1]) {
      const righe = girato(`r${c}:${dir}`, () => (dir === 0 ? celle[c] : celle[c].slice().reverse()));
      const girate = [false, true].map((g) => girato(`s${c}:${dir}:${g}`, () => serp(righe, g)));
      for (const b of girate) out.push({ blocchi: [b], fine: fineDi(b), lato: dir === 0 ? 'fine' : 'inizio', costo: PENALE_INDIETRO * indietro(righe) + viaCosto(primo, via, da, b[0][0]) });
    }
    // l'ultima cella, col ponte: la riga del ponte per ultima — prima le righe da una parte, poi quelle
    // dall'altra partendo dal fondo, verso di lei (il passaggio fra le due parti corre dove il raso non c'è ancora)
    if (ultima && meta) {
      const c0 = celle[c];
      let br = 0, be = 1, bd = Infinity;
      c0.forEach((r, z) => [r[0], r[r.length - 1]].forEach((q, e) => { const x = d(q, meta); if (x < bd) { bd = x; br = z; be = e; } }));
      for (const variante of [0, 1]) {
        const A = girato(`a${c}:${variante}`, () => (variante === 0 ? c0.slice(0, br) : c0.slice(br + 1).reverse()));
        const B = girato(`b${c}:${variante}`, () => (variante === 0 ? [...c0.slice(br + 1).reverse(), c0[br]] : [...c0.slice(0, br), c0[br]]));
        const k = B.length - 1, girataB = (be === 0) !== (k % 2 === 1);
        const bB = girato(`B${c}:${variante}`, () => serp(B, girataB));
        const blocchi: Polyline[][] = [];
        let costo = PENALE_INDIETRO * indietro(B);
        if (A.length) {
          const g0 = girato(`A${c}:${variante}:0`, () => serp(A, false)), g1 = girato(`A${c}:${variante}:1`, () => serp(A, true));
          const bA = d(g0[0][0], da) <= d(g1[0][0], da) ? g0 : g1;      // dopo la parte A si attraversa la cella stessa
          blocchi.push(bA);
          costo += PENALE_INDIETRO * indietro(A) + viaCosto(primo, via, da, bA[0][0]) + (passate ? PESO_PASSAGGIO * lungo(false, fineDi(bA), bB[0][0]) : 0);
        } else costo += viaCosto(primo, via, da, bB[0][0]);
        blocchi.push(bB);
        out.push({ blocchi, fine: fineDi(bB), lato: 'fine', costo });
      }
    }
    return out;
  };

  const fatte = new Set<number>(celle.map((c, z) => (c.length ? -1 : z)).filter((z) => z >= 0));
  // le righe come segmenti, per sapere quali celle stanno subito accanto a un punto
  const segmenti = celle.map((c) => c.map((r) => [r[0], r[r.length - 1]] as [Point, Point]));
  // (un passaggio può scorrere lungo l'ultima riga cucita, nel suo stesso solco: si raggiunge ogni cella che ha una
  // riga subito accanto a quella, non solo al punto dove la riga finisce). «Accanto» è un'interlinea: era mezzo millimetro
  // fisso, e con le righe a 0,6 mm o più nessuna cella risultava raggiungibile — un salto a ogni cella (2026-12-29)
  const vicino = Math.max(0.55, passoRighe * 1.2);
  const accanto = (riga: Polyline, z: number) => {
    const p = riga[0], q = riga[riga.length - 1];
    return segmenti[z].some(([a, b]) => Math.min(distanzaSegmento(p, a, b), distanzaSegmento(q, a, b), distanzaSegmento(a, p, q), distanzaSegmento(b, p, q)) <= vicino);
  };
  /**
   * Le celle ancora da cucire raggiungibili da dove si è finiti passando solo da celle non cucite: si parte da quelle
   * che hanno una riga subito accanto all'ultima cucita (la volta del raso), fra i vicini della cella `c`.
   */
  const raggiungibili = (c: number, ultima: Polyline): Set<number> => {
    const visti = new Set<number>(), coda = [...vicini[c].fine, ...vicini[c].inizio].filter((z) => !fatte.has(z) && accanto(ultima, z));
    for (const z of coda) visti.add(z);
    while (coda.length) {
      const z = coda.pop()!;
      for (const w of [...vicini[z].fine, ...vicini[z].inizio]) if (!fatte.has(w) && !visti.has(w)) { visti.add(w); coda.push(w); }
    }
    return visti;
  };
  const BONUS = 3000;
  type Resto = { costo: number; blocchi: Polyline[][]; dopo: Resto } | null;
  // Ricerca esaustiva con memoria: lo stato è (celle già cucite, dove si è finiti). Il meglio da uno stato in
  // poi non dipende da come ci si è arrivati, quindi si calcola una volta sola. Oltre un tetto di stati (macchie
  // con più di una dozzina di parti) ci si ferma e si tiene il meglio trovato fin lì.
  const memo = new Map<string, Resto>();
  let stati = 0, troppi = false;
  /** Nella seconda ricerca, quante mosse si provano a ogni passo, dalle meno care; 0 = tutte. */
  let strette = 0;
  // (oltre le trenta parti provarle tutte non serve: al tetto ci si arriva sempre, e il piano buono lo trova la seconda)
  const tetto = () => (strette ? 12000 : N > 30 ? 5000 : 60000);
  // le celle cucite come maschera di bit (la chiave della memoria si calcola a ogni stato: dev'essere svelta)
  let maschera = 0n;
  for (const z of fatte) maschera |= 1n << BigInt(z);
  const chiaveFatte = () => maschera.toString(36);
  const risolvi = (cur: number, chiaveQui: string, qui: Point, riga: Polyline | null): Resto => {
    if (fatte.size === N) {
      if (!meta) return { costo: 0, blocchi: [], dopo: null };
      const x = d(qui, meta);
      // (e se da dove si finisce il salto verso la macchia dopo passa sopra una macchia — quasi sempre questa: si esce
      // dal lato lontano — costa come un ingresso così)
      const sopraUscendo = !ponte && versoDopo && saltoSopra?.(qui, versoDopo) ? COSTO_SALTO_SOPRA : 0;
      return { costo: pesoUscita * x - (ponte && x < 1 ? BONUS : 0) + sopraUscendo, blocchi: [], dopo: null };
    }
    const chiave = chiaveFatte() + '|' + chiaveQui;
    if (memo.has(chiave)) return memo.get(chiave)!;
    if (++stati > tetto()) { troppi = true; return null; }
    let libere = cur < 0 || !riga ? celle.map((_, z) => z).filter((z) => !fatte.has(z)) : [...raggiungibili(cur, riga)];
    // in un vicolo cieco (nessuna cella da cucire raggiungibile restando coperti) si salta: costa, ma il piano va
    // avanti invece di arrendersi
    const salto = cur >= 0 && !libere.length;
    // (col salto si provano solo le tre celle da cucire più vicine: saltare lontano non conviene mai)
    if (salto) libere = celle.map((_, z) => z).filter((z) => !fatte.has(z))
      .map((z) => ({ z, dd: Math.min(...segmenti[z].map(([a, b]) => distanzaSegmento(qui, a, b))) }))
      .sort((a, b) => a.dd - b.dd).slice(0, 3).map((x) => x.z);
    libere.sort((a, b) => pos(celle[a][0]) - pos(celle[b][0]));            // prima quelle a sinistra
    const ultima = fatte.size === N - 1;
    // Una cella che, cucita, divide in due il raso ancora da fare si sceglie solo se non c'è altro: i pezzi separati
    // si raggiungerebbero poi solo con un salto (si passa soltanto dove il raso non c'è ancora).
    const spezza = (t: number) => {
      const resto = celle.map((_, z) => z).filter((z) => !fatte.has(z) && z !== t);
      if (resto.length < 2) return false;
      const visti = new Set([resto[0]]), coda = [resto[0]];
      while (coda.length) {
        const z = coda.pop()!;
        for (const w of [...vicini[z].fine, ...vicini[z].inizio]) if (w !== t && !fatte.has(w) && !visti.has(w)) { visti.add(w); coda.push(w); }
      }
      return visti.size < resto.length;
    };
    if (!salto) { const intere = libere.filter((t) => !spezza(t)); if (intere.length) libere = intere; }
    // Le mosse che finiscono in un vicolo cieco (cucita la cella, nessuna cella da cucire accanto alla sua ultima riga)
    // costano un salto dopo: si provano solo se non ce n'è un'altra. Un piano senza salti c'è quasi sempre (si cuce
    // una cella che non divide il resto, finendo dal lato del resto), ma nelle macchie coi ponti, a 13–17 celle,
    // provando anche i vicoli ciechi la ricerca arrivava al tetto prima di trovarlo, e teneva un piano coi salti.
    let candidate = libere.flatMap((t) => mosse(t, qui, ultima, cur < 0).map((m, mi) => ({ t, m, mi })));
    if (!salto && !ultima) {
      const aperte = candidate.filter(({ t, m }) => {
        fatte.add(t);
        const ok = raggiungibili(t, ultimaRiga(m)).size > 0;
        fatte.delete(t);
        return ok;
      });
      if (aperte.length) candidate = aperte;
    }
    if (strette) candidate = candidate.sort((a, b) => a.m.costo - b.m.costo).slice(0, strette);
    let meglio: Resto = null;
    for (const { t, m, mi } of candidate) {
      fatte.add(t); maschera |= 1n << BigInt(t);
      const resto = risolvi(t, `${t}:${mi}`, m.fine, ultimaRiga(m));
      fatte.delete(t); maschera &= ~(1n << BigInt(t));
      const costo = m.costo + (salto ? COSTO_SALTO + 10 * d(qui, m.blocchi[0][0][0]) : 0);
      if (resto && (!meglio || costo + resto.costo < meglio.costo)) meglio = { costo: costo + resto.costo, blocchi: m.blocchi, dopo: resto };
    }
    if (!troppi) memo.set(chiave, meglio);
    return meglio;
  };
  let piano = risolvi(-1, 'ingresso', ingresso, null);
  // (2026-12-29) Arrivata al tetto (le macchie con più di venti parti) la ricerca ha provato a fondo solo le ultime scelte, e il
  // filo torna più volte per la stessa strettoia: si rifà provando a ogni passo solo le mosse meno care, e si tiene il meglio
  if (troppi) for (const n of MOSSE_STRETTE) {
    memo.clear(); stati = 0; troppi = false; strette = n;
    const altro = risolvi(-1, 'ingresso', ingresso, null);
    if (altro && (!piano || altro.costo < piano.costo)) piano = altro;
  }
  if (!piano) return null;
  const out: Polyline[][] = [];
  for (let r: Resto = piano; r; r = r.dopo) out.push(...r.blocchi);
  return out;
}

/**
 * LA SFRANGIATURA: ogni riga del raso finisce, a caso, un po' prima o un po' dopo il bordo — fino a `dentro` mm
 * prima, `fuori` mm dopo. Il bordo della macchia non è più una linea netta. Si spostano solo i capi della riga:
 * i punti in mezzo restano (via quelli che la riga accorciata non raggiunge più). Dentro, al più tre decimi della riga
 * per capo: dove la macchia è più stretta della sfrangiatura le righe non spariscono (con la sfrangiatura a 5 mm, nelle
 * strozzature larghe 2 mm restavano buchi senza raso, e il passaggio sotto il raso non passava più).
 */
function sfrangia(riga: Polyline, macchia: number, n: number, dentroMax: number, fuori: number): Polyline | null {
  if (dentroMax <= 0 && fuori <= 0) return riga;
  const a = riga[0], b = riga[riga.length - 1], L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 1e-6) return null;
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, dentro = Math.min(dentroMax, L * 0.3);
  const s0 = dentro - caso(macchia, n, 0) * (dentro + fuori);         // dove comincia, lungo la riga
  const s1 = L - dentro + caso(macchia, n, 1) * (dentro + fuori);     // dove finisce
  if (s1 - s0 < 0.4) return null;
  const at = (s: number): Point => ({ x: a.x + u.x * s, y: a.y + u.y * s });
  const mezzo = riga.slice(1, -1).filter((q) => { const s = (q.x - a.x) * u.x + (q.y - a.y) * u.y; return s > s0 + 0.3 && s < s1 - 0.3; });
  return [at(s0), ...mezzo, at(s1)];
}

/**
 * LA RIGA SFRANGIATA (`riempimento: 'sfrangiato'`): la riga del raso, da `a` a `b`, diventa due andate e ritorno dal suo
 * centro `c`: c → oltre b → c, poi c → oltre a → c. Ogni punta va oltre il suo capo di una lunghezza a caso fra `min` e
 * `max` (dal posto della riga: stesso disegno, stesso ricamo), e il ritorno ripassa negli stessi buchi dell'andata, come la
 * frangia del Punto sfrangiato. Gli aghi in mezzo sono quelli della riga (la fase), più fitti di `passo` dove serve. La
 * riga comincia e finisce nel centro: da una riga alla dopo il filo va di centro in centro, coperto.
 */
export function rigaSfrangiata(riga: Polyline, macchia: number, min: number, max: number, passo: number): Polyline {
  const a = riga[0], b = riga[riga.length - 1], L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 1e-6) return riga;
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const s = (q: Point) => (q.x - a.x) * u.x + (q.y - a.y) * u.y;
  const lo = Math.max(0, Math.min(min, max)), hi = Math.max(lo, min, max);
  const lunga = (k: number) => lo + (hi - lo) * caso(macchia, Math.round(c.x * 100), Math.round(c.y * 100) * 4 + k);
  const pb = lunga(1), pa = lunga(2);
  const punta = (q: Point, verso: number, l: number): Point => ({ x: q.x + u.x * verso * l, y: q.y + u.y * verso * l });
  // (via gli aghi a meno di tre decimi dal centro o dal capo: il punto più corto del raso)
  const versoB = [c, ...riga.slice(1, -1).filter((q) => s(q) > L / 2 + 0.35 && s(q) < L - 0.35), b, ...(pb > 0.05 ? [punta(b, 1, pb)] : [])];
  const versoA = [c, ...riga.slice(1, -1).filter((q) => s(q) < L / 2 - 0.35 && s(q) > 0.35).reverse(), a, ...(pa > 0.05 ? [punta(a, -1, pa)] : [])];
  const andataB = apasso(versoB, passo), andataA = apasso(versoA, passo);
  return [...andataB, ...andataB.slice(0, -1).reverse(), ...andataA.slice(1), ...andataA.slice(0, -1).reverse()];
}

/** Il punto più corto ai capi di una riga del raso con la fase, mm: un ago più vicino al capo non si mette. */
const RASO_FASE_MIN = 1;

/**
 * LA FASE DEL RASO (Lorenzo, 2026-10-29: «sì, 30% del punto»). Gli aghi di una riga stanno su una scala di passo
 * `passo`, la stessa per tutto il pannello, spostata di `fase`% del passo a ogni riga (la riga si conta
 * dall'interlinea, di traverso al raso): righe accanto non hanno gli aghi alla stessa altezza. Ai capi un ago a meno
 * di `RASO_FASE_MIN` non si mette; se così un punto supera il passo, quel punto si divide in parti uguali come prima.
 * `riga` è dritta (i capi bastano), `verso` il verso delle righe, `origine` dove sta (di traverso) la riga 0.
 */
function aFase(riga: Polyline, passo: number, fase: number, verso: Point, interlinea: number, origine: number): Polyline {
  const a = riga[0], b = riga[riga.length - 1];
  const sa = a.x * verso.x + a.y * verso.y, sb = b.x * verso.x + b.y * verso.y, L = Math.abs(sb - sa);
  if (L <= passo) return [a, b];
  const j = Math.round((-a.x * verso.y + a.y * verso.x - origine) / (interlinea || 1));
  const f = (((j * fase) / 100) % 1 + 1) % 1, s0 = Math.min(sa, sb), s1 = Math.max(sa, sb);
  const quote: number[] = [];
  for (let k = Math.ceil(s0 / passo - f); (k + f) * passo < s1; k++) {
    const s = (k + f) * passo;
    if (s - s0 >= RASO_FASE_MIN && s1 - s >= RASO_FASE_MIN) quote.push(s);
  }
  if (sb < sa) quote.reverse();
  const at = (s: number): Point => { const t = (s - sa) / (sb - sa); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
  const aghi = [a, ...quote.map(at), b];
  const out: Polyline = [a];
  for (let k = 1; k < aghi.length; k++) for (const q of apasso([aghi[k - 1], aghi[k]], passo).slice(1)) out.push(q);
  return out;
}

/**
 * IL PONTE: `b` allargata fino a toccare `a` con una striscia larga `larghezza` mm fra i loro punti più vicini
 * (dentro `a` di mezzo millimetro, così il passaggio dall'una all'altra resta tutto dentro). Su griglia, come il
 * restringimento: unire due poligoni a mano non regge le macchie con le insenature.
 */
function conPonte(a: Polyline, b: Polyline, larghezza: number): { forma: Polyline; da: Point; a: Point } {
  const [pa, pb, d] = piuVicini(a, b);
  if (d < 1e-6) return { forma: b, da: pa, a: pb };
  const u = { x: (pb.x - pa.x) / d, y: (pb.y - pa.y) / d }, n = { x: -u.y, y: u.x }, w = larghezza / 2, e = 0.5;
  const striscia: Polyline = [
    { x: pa.x - u.x * e + n.x * w, y: pa.y - u.y * e + n.y * w }, { x: pb.x + u.x * e + n.x * w, y: pb.y + u.y * e + n.y * w },
    { x: pb.x + u.x * e - n.x * w, y: pb.y + u.y * e - n.y * w }, { x: pa.x - u.x * e - n.x * w, y: pa.y - u.y * e - n.y * w },
  ];
  const tutti = [...b, ...striscia], q = ingombro(tutti), g = PASSO_GRIGLIA;
  const W = Math.ceil((q.x1 - q.x0) / g) + 3, H = Math.ceil((q.y1 - q.y0) / g) + 3, ox = q.x0 - g, oy = q.y0 - g;
  const anelli = contorni(rasterizza([b, striscia], g, ox, oy, W, H), W, H, ox, oy, g).map((r) => simplifyPolyline(r, 0.05));
  anelli.sort((x, y) => Math.abs(polygonArea(y)) - Math.abs(polygonArea(x)));
  return { forma: anelli[0] && anelli[0].length >= 4 ? anelli[0] : b, da: pa, a: pb };
}

/** Quanta parte della sfrangiatura fuori conta come «sotto la macchia»: fin lì arrivano almeno metà delle righe (misurato sul disegno vero). */
const PUNTE_COPRONO = 0.5;

/**
 * LA BASE A DUE PASSAGGI SOTTO LE MACCHIE (Lorenzo, 2026-10-29: «la base che lateralmente è a 2 passaggi e al centro è
 * a 4 passaggi, deve prevedere però dove ci saranno le macchie sopra. Dove vi sono le macchie i passaggi rimangono a 2
 * per non sovrapporre troppo filo»). Dove la base va e torna più volte sullo stesso tratto (a, b, a, b, a: le barrette a
 * 4 passaggi del centro), se il tratto passa sotto una macchia solo andata e ritorno, tutto intero, senza punti in mezzo
 * (Lorenzo, 2026-11-04, sulle barrette a cavallo del bordo: «quelle a cavallo toglile rendi tutto a 2»); tutto fuori resta
 * com'è. I capi della barretta restano quelli, e la base va avanti come prima.
 *
 * Sotto la macchia è anche dove arrivano le punte del suo raso (Lorenzo, 2026-11-04: «vengono messi dei punti in più
 * rispetto al normale passaggio singolo che dovrebbe avere sotto la macchia»): una rientranza stretta la sfrangiatura la
 * riempie, e lì una barretta non è fuori. `punte[i]`: fin dove, e in che direzione, la macchia i si allarga così.
 */
function dueSottoLeMacchie(base: Polyline[], forme: Polyline[], punte: Point[]): Polyline[] {
  const bb = forme.map(ingombro);
  const ug = (p: Point, q: Point) => Math.abs(p.x - q.x) < 1e-4 && Math.abs(p.y - q.y) < 1e-4;
  /** Se a→b passa sotto una macchia. */
  const sotto = (a: Point, b: Point) => forme.some((f, i) => {
    const q = bb[i], u = punte[i], ux = Math.abs(u.x), uy = Math.abs(u.y);
    if (Math.max(a.x, b.x) < q.x0 - ux || Math.min(a.x, b.x) > q.x1 + ux || Math.max(a.y, b.y) < q.y0 - uy || Math.min(a.y, b.y) > q.y1 + uy) return false;
    // (la barretta si sposta lungo il raso, invece di allargare la macchia: ogni quarto di millimetro fin dove arrivano le punte)
    const passi = Math.ceil(Math.hypot(u.x, u.y) / 0.25);
    for (let s = -passi; s <= passi; s++) {
      const dx = passi ? (u.x * s) / passi : 0, dy = passi ? (u.y * s) / passi : 0;
      if (clipSegmentToPolygon({ x: a.x + dx, y: a.y + dy }, { x: b.x + dx, y: b.y + dy }, f).length) return true;
    }
    return false;
  });
  return base.map((l) => {
    const out: Polyline = [];
    // (`dato`: l'ultimo punto della linea già messo, che è anche dove comincia la corsa dopo)
    let i = 0, dato = -1;
    while (i < l.length) {
      // la corsa a, b, a, b, …: quante volte il filo passa su a–b
      let j = i + 1;
      while (j + 1 < l.length && ug(l[j + 1], l[j - 1])) j++;
      const n = j - i, tieni = n % 2 ? 3 : 2;
      const a = l[i], b = l[i + 1];
      if (!(j < l.length && n > tieni && Math.hypot(b.x - a.x, b.y - a.y) > 1e-6 && sotto(a, b))) { if (i !== dato) out.push(a); i++; continue; }
      const via: Polyline = [a, b];
      for (let k = 1; k < tieni; k++) via.push(k % 2 ? a : b);
      for (const q of via) if (!out.length || !ug(out[out.length - 1], q)) out.push(q);
      i = dato = j;
    }
    return out;
  });
}

// ---------------------------------------------------------------------------------------------------
// IL SECONDO LIVELLO DI MACCHIE (Lorenzo, 2026-11-03: «la possibilità di generare 2 stop di macchie, in cui la prima i
// passaggi li fa sotto la seconda. come al solito»). Il primo livello si cuce prima: dove sta sotto il secondo si ferma,
// un margine dentro; e da una macchia all'altra passa col filo sotto il secondo, che lo coprirà.

/** Il buco `buco` entra nell'anello con un taglio nel verso delle righe, che così non ne attraversano nessuna. */
function conBuco(anello: Polyline, buco: Polyline, verso: Point): Polyline {
  const b = Math.hypot(buco[0].x - buco[buco.length - 1].x, buco[0].y - buco[buco.length - 1].y) < 1e-9 ? buco.slice(0, -1) : buco;
  let h = 0;
  b.forEach((p, i) => { if (p.x * verso.x + p.y * verso.y > b[h].x * verso.x + b[h].y * verso.y) h = i; });
  const o = b[h];
  let lato = -1, tBest = Infinity;
  for (let k = 0; k + 1 < anello.length; k++) {
    const p = anello[k], q = anello[k + 1], sx = q.x - p.x, sy = q.y - p.y, den = verso.x * sy - verso.y * sx;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((p.x - o.x) * sy - (p.y - o.y) * sx) / den, u = ((p.x - o.x) * verso.y - (p.y - o.y) * verso.x) / den;
    if (t > 1e-6 && t < tBest && u >= 0 && u <= 1) { tBest = t; lato = k; }
  }
  if (lato < 0) return anello;
  const x = { x: o.x + verso.x * tBest, y: o.y + verso.y * tBest };
  return [...anello.slice(0, lato + 1), x, ...b.slice(h), ...b.slice(0, h), o, x, ...anello.slice(lato + 1)];
}

/** Un contorno con meno area di così (mm²) non è una macchia né un buco: un punto, una scheggia lungo un bordo. */
const AREA_MINIMA_CONTORNO = 0.05;

/**
 * Il contorno `a` sta dentro `b` (ingombri dati): la maggior parte di alcuni suoi punti, non solo il primo, che può stare
 * proprio sul bordo dell'altro.
 */
function contornoDentro(a: Polyline, ia: Ingombro, b: Polyline, ib: Ingombro): boolean {
  if (ia.x0 < ib.x0 || ia.x1 > ib.x1 || ia.y0 < ib.y0 || ia.y1 > ib.y1) return false;
  const n = Math.min(9, a.length);
  let si = 0;
  for (let k = 0; k < n; k++) if (pointInPolygon(a[Math.floor((k * a.length) / n)], b)) si++;
  return si * 2 > n;
}

/**
 * LE MACCHIE DI «PROVA QUI», CON LE LORO AREE VUOTE (Lorenzo, 2026-11-23, su una macchia del 1° livello con un'area
 * vuota: «il nero deve bucare il nero. nel tool non succede»). Prima si prendevano i contorni con almeno un punto nel
 * riquadro: guardando da vicino l'area vuota il contorno della macchia restava fuori, e l'area vuota si cuciva come una
 * macchia; guardando la macchia lontano dall'area vuota, si cuciva piena. Ora un contorno conta se il suo ingombro tocca
 * il riquadro (anche guardando dentro una macchia grande, senza il suo bordo), e con lui vengono i contorni dello stesso
 * livello che stanno dentro uno preso: le sue aree vuote e le isole dentro di loro. `conIBuchi` fa il resto, come per
 * Genera.
 */
export function nelRiquadro(anelli: Polyline[], z: Ingombro): Polyline[] {
  const bb = anelli.map(ingombro);
  const presi = bb.map((b) => b.x1 >= z.x0 && b.x0 <= z.x1 && b.y1 >= z.y0 && b.y0 <= z.y1);
  for (let altri = true; altri;) {
    altri = false;
    anelli.forEach((a, i) => {
      if (presi[i] || !anelli.some((b, j) => presi[j] && contornoDentro(a, bb[i], b, bb[j]))) return;
      presi[i] = true;
      altri = true;
    });
  }
  return anelli.filter((_, i) => presi[i]);
}

/**
 * LE AREE VUOTE DI UN LIVELLO (Lorenzo, 2026-11-23: «Il livello 3 delle macchie aveva 2 oggetti con le aree vuote. il
 * sistema ha visto 2 contorni e ha disegnato 2 macchie, c'è quindi passato sopra»): da Stilista il contorno dell'area vuota
 * arriva come un contorno a sé. Come in un disegno vettoriale (pari e dispari): un contorno dentro un numero dispari di
 * altri dello stesso livello è un buco di quello che lo contiene più da vicino, ed entra nella macchia con `conBuco`; dentro
 * un numero pari (un'isola nel buco) è una macchia. Le macchie senza buchi restano com'erano, nel loro ordine.
 */
export function conIBuchi(anelli: Polyline[], verso: Point): Polyline[] {
  const r = anelli.filter((a) => a.length >= 3 && Math.abs(polygonArea(a)) >= AREA_MINIMA_CONTORNO);
  if (r.length < 2) return r;
  const area = r.map((a) => Math.abs(polygonArea(a))), bb = r.map(ingombro);
  const dentro = (i: number, j: number) => area[i] < area[j] && contornoDentro(r[i], bb[i], r[j], bb[j]);
  const padri = r.map((_, i) => r.map((_, j) => j).filter((j) => dentro(i, j)));
  const pezzi = new Map<number, Polyline>();
  r.forEach((a, i) => { if (padri[i].length % 2 === 0) pezzi.set(i, a); });
  if (pezzi.size === r.length) return r;
  r.map((_, i) => i).sort((p, q) => area[q] - area[p]).forEach((i) => {
    if (padri[i].length % 2 === 0) return;
    const padre = padri[i].reduce((m, j) => (area[j] < area[m] ? j : m));
    const prima = pezzi.get(padre);
    if (prima) pezzi.set(padre, conBuco(prima, r[i], verso));
  });
  return [...pezzi.values()];
}

/**
 * Una macchia del primo livello, fermata sotto quelle del secondo: entra sotto ognuna solo di `margine` mm (Lorenzo: il
 * chiaro si ferma sotto lo scuro). Una macchia che non ci finisce sotto resta esattamente com'è; una tagliata in due fa
 * due macchie; una tutta sotto non c'è più. Se la scura sta dentro la chiara, la chiara ha un buco (vedi `conBuco`).
 */
export function fermaSottoIlSecondo(macchia: Polyline, scure: Polyline[], margine: number, verso: Point): Polyline[] {
  const m = ingombro(macchia), g = PASSO_GRIGLIA, largo = Math.max(0, margine) + 1;
  const vicine = scure.filter((s) => { const q = ingombro(s); return q.x1 >= m.x0 && q.x0 <= m.x1 && q.y1 >= m.y0 && q.y0 <= m.y1; });
  if (!vicine.length) return [macchia];
  const ox = m.x0 - largo, oy = m.y0 - largo, W = Math.ceil((m.x1 - m.x0 + 2 * largo) / g) + 1, H = Math.ceil((m.y1 - m.y0 + 2 * largo) / g) + 1;
  const dentro = rasterizza([macchia], g, ox, oy, W, H), scura = rasterizza(vicine, g, ox, oy, W, H);
  const d2 = distanzeAlQuadrato(scura, W, H), soglia = (Math.max(0, margine) / g) ** 2;
  const tieni = new Uint8Array(W * H);
  let tolte = 0;
  for (let k = 0; k < W * H; k++) {
    if (!dentro[k]) continue;
    if (scura[k] && d2[k] > soglia) tolte++; else tieni[k] = 1;
  }
  if (!tolte) return [macchia];
  // gli anelli, dal più grande: quelli dentro un numero dispari di altri sono buchi di quello che li contiene più da vicino
  const anelli = contorni(tieni, W, H, ox, oy, g).map((r) => simplifyPolyline(r, 0.05)).filter((r) => r.length >= 4 && polygonArea(r) > 0.5)
    .sort((a, b) => polygonArea(b) - polygonArea(a));
  const padri = anelli.map((r, i) => anelli.slice(0, i).filter((p) => pointInPolygon(r[0], p)));
  const pezzi = new Map<Polyline, Polyline>();
  anelli.forEach((r, i) => { if (padri[i].length % 2 === 0) pezzi.set(r, r); });
  anelli.forEach((r, i) => {
    if (padri[i].length % 2 === 0) return;
    const padre = padri[i][padri[i].length - 1];
    pezzi.set(padre, conBuco(pezzi.get(padre) ?? padre, r, verso));
  });
  return [...pezzi.values()];
}

/** Il filo fra due macchie del primo livello: al più tanti mm; la griglia su cui si cerca, e quanto attorno alle due macchie. */
const SOTTO_SECONDO_MAX = 150;
const SOTTO_SECONDO_G = 0.2;
const SOTTO_SECONDO_ATTORNO = 12;
/** Da dove si è, o dalla macchia in arrivo: quanto si può stare lontani dalla zona coperta, mm. */
const SOTTO_SECONDO_CAPI = 0.6;
/** Un millimetro di filo a vista costa come tanti di filo coperto; vicino a un passaggio a vista già cucito, come tanti. */
const K_A_VISTA = 25;
const K_A_VISTA_VICINO = 2;
/**
 * L'appoggio di un salto fra una copertura e l'altra (Lorenzo, 2026-11-23: «1 mm dentro va bene»): si cerca lungo la strada
 * al più tanti mm dal tratto scoperto; in una copertura più stretta, il punto più dentro di quelli.
 */
const APPOGGIO_MAX = 3;
/** A salti (`conSalti`): un millimetro di salto sopra il raso già cucito costa come tanti di filo coperto (Swatch a stop: 80). */
const K_SOPRA_CUCITO = 80;

/** Per rifilare a mano i passaggi a vista: la strada dall'uno al più vicino ancora da fare, mm. */
function giroDelRifilo(punti: Point[]): number {
  const restano = punti.slice();
  let qui = restano.shift(), giro = 0;
  while (qui && restano.length) {
    let m = 0, d = Infinity;
    restano.forEach((p, i) => { const v = Math.hypot(p.x - qui!.x, p.y - qui!.y); if (v < d) { d = v; m = i; } });
    giro += d;
    qui = restano.splice(m, 1)[0];
  }
  return giro;
}

/**
 * Le strade del filo fra due macchie del primo livello. Coperte: dentro le macchie del secondo livello e dentro quelle del
 * primo ancora da cucire, a `dalBordo` mm dal contorno (la loro sfrangiatura può accorciare le righe: lì non coprirebbero).
 * Dove non si può restare coperti, se `vistaMax` lo permette (Lorenzo, 2026-11-03: «andando a zero di salti»; le macchie del
 * secondo livello quasi non si toccano) il filo attraversa lo spazio a vista, al più `vistaMax` mm per volta e il meno
 * possibile. Mai sopra il raso già cucito, di questo livello o di quelli sotto (`sotto`), se lì sopra non ne viene un altro.
 * Se no, si salta. `vicini`: i passaggi a vista già cuciti, dove attraversare costa meno.
 */
class SottoIlSecondo {
  private readonly bb: Ingombro[];
  /** Dell'ultima strada trovata: quanti mm a vista, in quanti attraversamenti, e i tratti a vista. */
  aVista = 0;
  attraversamenti = 0;
  trattiVista: Polyline[] = [];
  constructor(private readonly scure: Polyline[], private readonly dalBordo: number, private readonly vistaMax: number,
    private readonly sotto: Polyline[] = [], private readonly vicini?: { punti: Point[]; raggio: number },
    /** Il verso del raso dei livelli sopra, che copre il filo: lì il passaggio resta dritto (R17, regola 2). */
    private readonly verso: Point | null = null) { this.bb = scure.map(ingombro); }

  /**
   * Da un punto, o da una macchia (dal suo punto migliore), fino alla macchia `arrivo`: la strada, o null. `daCucire`: le
   * altre macchie del primo livello ancora da cucire; `cucite`: quelle già cucite (o che lo saranno, se si parte da lì).
   */
  strada(da: Point | Polyline, arrivo: Polyline, daCucire: Polyline[] = [], cucite: Polyline[] = []): Polyline | null {
    this.pezzi = null;
    // (se attraversare vicino agli altri porta oltre il massimo a vista, piuttosto che un salto ognuno dove è più corto)
    const accanto = this.vicini?.raggio && this.vicini.punti.length ? this.cerca(da, arrivo, daCucire, cucite, true) : null;
    return accanto ?? this.cerca(da, arrivo, daCucire, cucite, false);
  }

  /**
   * LA STRADA CON I SALTI, dove una tutta coperta non c'è (Lorenzo, 2026-11-20, sugli stop 4-5-6: «ci sono un sacco di salti
   * che passano sopra punti che poi verranno ricamati. inaccettabile ti ricordo che il filo deve seguire i passaggi»; come
   * Swatch a stop): fino ad `arrivo` sempre, coperto dove si può, a vista al più `vistaMax` mm per volta; il resto a salti,
   * ma un salto passa solo sopra il tessuto libero o sopra il già cucito, mai sopra quello che si cucirà dopo (lì il filo va
   * sotto). I pezzi cuciti, in ordine: fra uno e l'altro un salto. null se la strada non c'è nella finestra o è troppo lunga.
   * (Dal 2026-11-20 prende il posto di `finoAlSalto`, che andava coperto fin dove poteva e poi faceva un salto solo, dritto:
   * quel salto passava sopra il livello più alto, che si cuce dopo.)
   */
  conSalti(da: Point | Polyline, arrivo: Polyline, daCucire: Polyline[] = [], cucite: Polyline[] = []): Polyline[] | null {
    this.pezzi = null;
    const via = this.cerca(da, arrivo, daCucire, cucite, false, true);
    return via && this.pezzi;
  }
  /** Dell'ultima strada (`strada` o `conSalti`): i pezzi cuciti, separati dai salti (dal 2026-11-23 i ponti fra una
   * copertura e l'altra sono salti anche nella strada senza salti lunghi). */
  private pezzi: Polyline[] | null = null;
  get ultimiPezzi(): Polyline[] | null { return this.pezzi; }
  /** Dell'ultima strada: i mm di salto. */
  saltiMm = 0;

  private cerca(da: Point | Polyline, arrivo: Polyline, daCucire: Polyline[], cucite: Polyline[], conVicini: boolean, aSalti = false): Polyline | null {
    const g = SOTTO_SECONDO_G, daMacchia = Array.isArray(da), dalPunto = (daMacchia ? null : da) as Point | null;
    const b = ingombro([...(daMacchia ? da : [da]), ...arrivo]), A = SOTTO_SECONDO_ATTORNO;
    const ox = b.x0 - A, oy = b.y0 - A, W = Math.ceil((b.x1 - b.x0 + 2 * A) / g) + 1, H = Math.ceil((b.y1 - b.y0 + 2 * A) / g) + 1;
    if (W * H > 4_000_000) return null;
    const qui = (q: Ingombro) => q.x1 >= ox && q.x0 <= ox + W * g && q.y1 >= oy && q.y0 <= oy + H * g;
    const vicine = this.scure.filter((_, i) => qui(this.bb[i]));
    if (!vicine.length && !this.vistaMax && !aSalti) return null;
    const soglia = (this.dalBordo / g) ** 2;
    const coperta = new Uint8Array(W * H);
    const copre = (forme: Polyline[]) => {
      if (!forme.length) return;
      const r = rasterizza(forme, g, ox, oy, W, H), d2 = distanzeAlQuadrato(r, W, H);
      for (let k = 0; k < W * H; k++) if (r[k] && d2[k] > soglia) coperta[k] = 1;
    };
    copre(vicine);
    const sotto = this.vistaMax ? coperta.slice() : coperta; // (solo i livelli sopra coprono anche il raso già cucito)
    copre(daCucire.filter((m) => qui(ingombro(m))));
    const ok = new Uint8Array(W * H);
    if (this.vistaMax) {
      const giaFatte = cucite.filter((m) => qui(ingombro(m)));
      const fatte = giaFatte.length ? rasterizza(giaFatte, g, ox, oy, W, H) : null;
      // (il raso dei livelli sotto lo coprono anche le macchie di questo ancora da cucire: ci stanno sopra)
      const dabbasso = this.sotto.filter((m) => qui(ingombro(m)));
      const basse = dabbasso.length ? rasterizza(dabbasso, g, ox, oy, W, H) : null;
      for (let k = 0; k < W * H; k++) ok[k] = (fatte && fatte[k] && !sotto[k]) || (basse && basse[k] && !coperta[k]) ? 0 : 1;
    } else ok.set(sotto);
    // (le celle attorno ai passaggi a vista già cuciti)
    let vicina: Uint8Array | null = null;
    if (conVicini && this.vicini) {
      vicina = new Uint8Array(W * H);
      const R = Math.ceil(this.vicini.raggio / g);
      for (const p of this.vicini.punti) {
        const ci = Math.floor((p.x - ox) / g), cj = Math.floor((p.y - oy) / g);
        for (let j = Math.max(0, cj - R); j <= Math.min(H - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(W - 1, ci + R); i++) if (Math.hypot(i - ci, j - cj) <= R) vicina[j * W + i] = 1;
      }
    }
    /** Le celle buone dentro una macchia, o a pochi decimi dal suo contorno. */
    const accanto = (m: Polyline) => {
      const dentro = rasterizza([m], g, ox, oy, W, H), fuori = new Uint8Array(W * H);
      for (let k = 0; k < W * H; k++) fuori[k] = dentro[k] ? 0 : 1;
      const dd = distanzeAlQuadrato(fuori, W, H), s = (SOTTO_SECONDO_CAPI / g) ** 2, out = new Uint8Array(W * H);
      // (a salti: dentro la macchia si arriva sempre, anche sopra il già cucito: il suo raso lo copre subito)
      for (let k = 0; k < W * H; k++) if ((ok[k] || (aSalti && dentro[k])) && dd[k] <= s) out[k] = 1;
      return out;
    };
    const meta = accanto(arrivo);
    // (R17: almeno un millimetro dentro quello che copre: nella fascia lungo il suo bordo un passo costa di più)
    const fasciaCop = new Uint8Array(W * H);
    /** Quanto dentro quello che copre, in celle al quadrato. */
    const dc = distanzeAlQuadrato(coperta, W, H);
    {
      const s = (MARGINE_COPERTURA / g) ** 2;
      for (let k = 0; k < W * H; k++) if (coperta[k] && dc[k] <= s) fasciaCop[k] = 1;
    }
    const dist = new Float64Array(W * H).fill(Infinity), prima = new Int32Array(W * H).fill(-1);
    const coda: Array<[number, number]> = [];
    const metti = (c: number, k: number) => {
      coda.push([c, k]);
      for (let i = coda.length - 1; i > 0;) { const q = (i - 1) >> 1; if (coda[q][0] <= coda[i][0]) break; [coda[q], coda[i]] = [coda[i], coda[q]]; i = q; }
    };
    const togli = (): [number, number] => {
      const t = coda[0], u = coda.pop()!;
      if (coda.length) {
        coda[0] = u;
        for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < coda.length && coda[l][0] < coda[m][0]) m = l; if (r < coda.length && coda[r][0] < coda[m][0]) m = r; if (m === i) break; [coda[m], coda[i]] = [coda[i], coda[m]]; i = m; }
      }
      return t;
    };
    if (dalPunto) {
      // (la riga appena cucita può finire qualche decimo dentro il suo contorno, per la sfrangiatura: di lì si esce)
      const r = Math.ceil((this.vistaMax ? 2 * SOTTO_SECONDO_CAPI : SOTTO_SECONDO_CAPI) / g), ci = Math.floor((dalPunto.x - ox) / g), cj = Math.floor((dalPunto.y - oy) / g);
      for (let j = Math.max(0, cj - r); j <= Math.min(H - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(W - 1, ci + r); i++) {
        const k = j * W + i, c = Math.hypot(i - ci, j - cj);
        if (ok[k] && c <= r) { dist[k] = c; metti(c, k); }
      }
      // (a salti: chiusi dal raso già cucito, si parte da dove si è, saltando)
      if (aSalti && !coda.length && ci >= 0 && cj >= 0 && ci < W && cj < H) { dist[cj * W + ci] = 0; metti(0, cj * W + ci); }
    } else {
      const inizio = accanto(da as Polyline);
      for (let k = 0; k < W * H; k++) if (inizio[k]) { dist[k] = 0; metti(0, k); }
    }
    const P = (k: number): Point => ({ x: ox + ((k % W) + 0.5) * g, y: oy + (Math.floor(k / W) + 0.5) * g });
    const passi: Array<[number, number, number]> = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2]];
    let fine = -1;
    while (coda.length) {
      const [c, k] = togli();
      if (c > dist[k]) continue;
      if (meta[k]) { fine = k; break; }
      const i = k % W, j = Math.floor(k / W);
      for (const [di, dj, w] of passi) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        // (a salti: sopra il raso già cucito solo saltando, e costa di più)
        const n = y * W + x, nc = c + (!ok[n] ? w * K_SOPRA_CUCITO : coperta[n] ? w * (fasciaCop[n] ? COSTO_FASCIA_COPERTURA : 1) : w * (vicina && vicina[n] ? K_A_VISTA_VICINO : K_A_VISTA));
        if ((ok[n] || aSalti) && nc < dist[n]) { dist[n] = nc; prima[n] = k; metti(nc, n); }
      }
    }
    if (fine < 0) return null;
    const celle: number[] = [];
    for (let k = fine; k >= 0; k = prima[k]) celle.push(k);
    celle.reverse();
    // il filo dritto dove può (la strada sulla griglia ha uno scalino a ogni cella), un tratto coperto o a vista alla volta
    const vede = (p: Point, q: Point, buona: Uint8Array) => {
      const n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (g / 2));
      for (let t = 1; t < n; t++) {
        const i = Math.floor((p.x + ((q.x - p.x) * t) / n - ox) / g), j = Math.floor((p.y + ((q.y - p.y) * t) / n - oy) / g);
        if (!buona[j * W + i]) return false;
      }
      return true;
    };
    this.aVista = 0; this.attraversamenti = 0; this.trattiVista = []; this.saltiMm = 0;
    // (a salti: coperto vuol dire coperto e lecito; il resto è un salto)
    let cop = coperta;
    if (aSalti) {
      cop = new Uint8Array(W * H);
      for (let k = 0; k < W * H; k++) cop[k] = coperta[k] && ok[k] ? 1 : 0;
    }
    // I PONTI SENZA PUNTI (Lorenzo, 2026-11-23: «quando escono dai ricami coperti non devono avere punti sui "ponti". Il
    // punto deve rimanere nella macchia che poi viene ricamata sopra e essere libero come un salto, in modo da poter essere
    // tagliato dopo»; poi: «salto vero, 1 mm dentro va bene»): dove la strada esce da quello che copre, l'ultimo punto
    // resta almeno `MARGINE_COPERTURA` dentro (fuori dalla fascia lungo il bordo), il primo di là pure, e in mezzo un
    // salto. Un tratto coperto che non arriva a tanto dentro (una copertura stretta) sta dentro il salto.
    const fondo = (k: number) => !!cop[k] && !fasciaCop[k];
    const n = celle.length;
    const passo = (u: number) => Math.hypot(P(celle[u]).x - P(celle[u - 1]).x, P(celle[u]).y - P(celle[u - 1]).y);
    // l'appoggio di un salto: dal tratto scoperto indietro (o avanti) lungo la strada fino alla prima cella abbastanza dentro;
    // se entro `APPOGGIO_MAX` mm non c'è (una copertura stretta), la cella più dentro di quelle
    const appoggio = (da: number, verso: 1 | -1) => {
      let migliore = da, fatto = 0;
      for (let u = da; u >= 0 && u < n; u += verso) {
        if (!cop[celle[u]]) break;
        if (fondo(celle[u])) return u;
        if (dc[celle[u]] > dc[celle[migliore]] || !cop[celle[migliore]]) migliore = u;
        fatto += verso > 0 ? (u + 1 < n ? passo(u + 1) : 0) : (u > 0 ? passo(u) : 0);
        if (fatto > APPOGGIO_MAX) break;
      }
      return migliore;
    };
    // i salti: ogni tratto scoperto, dall'appoggio di qua a quello di là; quelli che si toccano diventano uno
    const salti0: Array<[number, number]> = [];
    for (let i = 0; i < n;) {
      if (cop[celle[i]]) { i++; continue; }
      let e = i;
      while (e + 1 < n && !cop[celle[e + 1]]) e++;
      const s = i === 0 ? 0 : appoggio(i - 1, -1), z = e === n - 1 ? n - 1 : appoggio(e + 1, 1);
      const u = salti0[salti0.length - 1];
      if (u && s <= u[1]) u[1] = Math.max(u[1], z); else salti0.push([s, z]);
      i = e + 1;
    }
    const tratti: Array<{ salto: boolean; a: number; z: number }> = [];
    let inizio = 0;
    for (const [s, z] of salti0) {
      if (s > inizio) tratti.push({ salto: false, a: inizio, z: s });
      if (z > s) tratti.push({ salto: true, a: s, z });
      inizio = Math.max(inizio, z);
    }
    if (inizio < n - 1) tratti.push({ salto: false, a: inizio, z: n - 1 });
    // il filo dritto dove può (la strada sulla griglia ha uno scalino a ogni cella)
    const corde = (a: number, z: number, buona: Uint8Array) => {
      let lungo = 0;
      for (let u = a; u < z;) {
        let w = z;
        while (w > u + 1 && !vede(P(celle[u]), P(celle[w]), buona)) w--;
        lungo += Math.hypot(P(celle[w]).x - P(celle[u]).x, P(celle[w]).y - P(celle[u]).y);
        via.push(P(celle[w]));
        u = w;
      }
      return lungo;
    };
    // (un salto non passa sopra il fondo di quello che copre: lì si cucirà sopra, e il filo resterebbe preso)
    const libero = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) libero[k] = fondo(k) ? 0 : 1;
    const via: Polyline = [P(celle[0])];
    /** Dove comincia ogni salto in `via` (da via[s] a via[s + 1]). */
    const salti: number[] = [];
    for (const tr of tratti) {
      const daQui = via.length - 1;
      if (tr.salto) {
        // quanto è scoperto (per la strada senza salti, come prima: al più `vistaMax` per volta)
        let scoperto = 0;
        for (let u = tr.a + 1; u <= tr.z; u++) if (!cop[celle[u]] || !cop[celle[u - 1]]) scoperto += Math.hypot(P(celle[u]).x - P(celle[u - 1]).x, P(celle[u]).y - P(celle[u - 1]).y);
        if (!aSalti && scoperto > this.vistaMax) return null;
        const ka = celle[tr.a], kz = celle[tr.z], la = libero[ka], lz = libero[kz];
        libero[ka] = 1; libero[kz] = 1;
        const lungo = corde(tr.a, tr.z, libero);
        libero[ka] = la; libero[kz] = lz;
        for (let s = daQui; s < via.length - 1; s++) salti.push(s);
        this.saltiMm += lungo;
        // (i salti corti fra una copertura e l'altra, quelli che prima si cucivano a vista, si contano a parte: si rifilano a
        // mano; quelli lunghi o sopra il già cucito sono salti come gli altri)
        let sopraCucito = false;
        for (let u = tr.a; u <= tr.z && !sopraCucito; u++) if (!ok[celle[u]]) sopraCucito = true;
        if (!sopraCucito && scoperto <= this.vistaMax) {
          this.aVista += scoperto; this.attraversamenti++;
          this.trattiVista.push(via.slice(daQui));
        }
      } else {
        corde(tr.a, tr.z, cop);
        // il tratto coperto a linea spezzata (R17): lo spostamento resta coperto
        const cella = (p: Point) => { const i = Math.floor((p.x - ox) / g), j = Math.floor((p.y - oy) / g); return i >= 0 && j >= 0 && i < W && j < H ? j * W + i : -1; };
        const va = (p: Point, q: Point) => { const kq = cella(q); return kq >= 0 && !!cop[kq] && vede(p, q, cop); };
        const pezzo = lineaSpezzata(via.slice(daQui), va, this.verso, celle[tr.a]);
        via.splice(daQui, via.length - daQui, ...pezzo);
      }
    }
    const tutta = dalPunto ? [dalPunto, ...via] : via, sposta = dalPunto ? 1 : 0;
    const pezzi: Polyline[] = [[tutta[0]]];
    for (let s = 1; s < tutta.length; s++) {
      if (salti.includes(s - 1 - sposta)) pezzi.push([tutta[s]]);
      else pezzi[pezzi.length - 1].push(tutta[s]);
    }
    // (coi salti nessun limite: al suo posto ci sarebbe un salto dritto, sopra quello che si cucirà dopo. Sul disegno di
    // Lorenzo, 2026-12-29, una strada coperta di 156 mm diventava un salto di 124)
    if (!aSalti && pezzi.reduce((t, p) => t + lunghezza(p), 0) > SOTTO_SECONDO_MAX) return null;
    this.pezzi = pezzi;
    return tutta;
  }
}

/** La griglia della stima dei passaggi nascosti per l'ordine (più grossa di quella dei passaggi veri: si fa per ogni macchia). */
const NASCOSTI_G = 0.5;

/**
 * L'ORDINE CHE SEGUE I LIVELLI SOPRA (Lorenzo, 2026-11-17: «scegli l'ordine delle rosse in base alle nere»). Per ogni coppia
 * di macchie di un livello, quanto costa andare dall'una all'altra col filo nascosto sotto quelle dei livelli sopra (`scure`),
 * con le regole di `SottoIlSecondo`: coperto a `dalBordo` mm dal loro contorno, a vista al più `vistaMax` mm per volta, mai
 * sopra il raso già cucito dei livelli sotto (`dabbasso`) che nessuno copre. Una stima, su una griglia di mezzo millimetro e
 * senza le altre macchie del livello (non si sa ancora quali saranno cucite prima): l'ordine la usa al posto del salto, così
 * mette in fila le macchie che il filo può collegare. `undefined`: una strada così non c'è, si salterà.
 */
function costiNascosti(macchie: Polyline[], scure: Polyline[], dabbasso: Polyline[], dalBordo: number, vistaMax: number): (a: number, b: number) => number | undefined {
  const N = macchie.length, g = NASCOSTI_G;
  const M = new Float64Array(N * N).fill(Infinity);
  if (N < 2 || !scure.length) return () => undefined;
  const bb = ingombro([...macchie, ...scure].flat());
  const ox = bb.x0 - 2, oy = bb.y0 - 2, W = Math.ceil((bb.x1 - bb.x0 + 4) / g) + 1, H = Math.ceil((bb.y1 - bb.y0 + 4) / g) + 1;
  if (W * H > 6_000_000) return () => undefined;
  /** Le celle dentro un poligono, solo nelle righe del suo ingombro. */
  const dentroDi = (poly: Polyline, fa: (k: number) => void) => {
    const b = ingombro(poly), j0 = Math.max(0, Math.floor((b.y0 - oy) / g)), j1 = Math.min(H - 1, Math.ceil((b.y1 - oy) / g));
    for (let j = j0; j <= j1; j++) {
      const y = oy + (j + 0.5) * g, xs: number[] = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const a = poly[i], c = poly[k];
        if ((a.y > y) !== (c.y > y)) xs.push(a.x + ((y - a.y) * (c.x - a.x)) / (c.y - a.y));
      }
      xs.sort((p, q) => p - q);
      for (let t = 0; t + 1 < xs.length; t += 2)
        for (let i = Math.max(0, Math.ceil((xs[t] - ox) / g - 0.5)); i < W && ox + (i + 0.5) * g < xs[t + 1]; i++) fa(j * W + i);
    }
  };
  const sc = new Uint8Array(W * H);
  for (const m of scure) dentroDi(m, (k) => { sc[k] = 1; });
  const d2 = distanzeAlQuadrato(sc, W, H), soglia = (dalBordo / g) ** 2;
  const coperta = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) if (sc[k] && d2[k] > soglia) coperta[k] = 1;
  const vietata = new Uint8Array(W * H);
  for (const m of dabbasso) dentroDi(m, (k) => { if (!coperta[k]) vietata[k] = 1; });
  /** Per ogni cella, la macchia del livello che la contiene (-1: nessuna). */
  const chi = new Int32Array(W * H).fill(-1);
  const proprie: number[][] = macchie.map(() => []);
  macchie.forEach((m, i) => {
    dentroDi(m, (k) => { if (chi[k] < 0) chi[k] = i; proprie[i].push(k); });
    if (!proprie[i].length) { const k = Math.floor((m[0].y - oy) / g) * W + Math.floor((m[0].x - ox) / g); proprie[i].push(k); if (chi[k] < 0) chi[k] = i; }
  });
  const limite = SOTTO_SECONDO_MAX + K_A_VISTA * vistaMax;
  const dist = new Float64Array(W * H), vis = new Float64Array(W * H), corsa = new Float64Array(W * H), visto = new Int32Array(W * H).fill(-1);
  // (l'ingombro della strada fino a ogni cella, in celle: la strada vera la cerca solo attorno alle due macchie)
  const bx0 = new Int32Array(W * H), by0 = new Int32Array(W * H), bx1 = new Int32Array(W * H), by1 = new Int32Array(W * H);
  const bbM = macchie.map(ingombro), A = SOTTO_SECONDO_ATTORNO - 1;
  const dentroAttorno = (k: number, s: number, t: number) => {
    const a = bbM[s], b = bbM[t];
    return ox + bx0[k] * g >= Math.min(a.x0, b.x0) - A && ox + (bx1[k] + 1) * g <= Math.max(a.x1, b.x1) + A
      && oy + by0[k] * g >= Math.min(a.y0, b.y0) - A && oy + (by1[k] + 1) * g <= Math.max(a.y1, b.y1) + A;
  };
  // la coda: un mucchio binario su array tipizzati (costo, cella)
  let cc = new Float64Array(1024), ck = new Int32Array(1024), n = 0;
  const metti = (c: number, k: number) => {
    if (n === cc.length) { const a = new Float64Array(n * 2); a.set(cc); cc = a; const b = new Int32Array(n * 2); b.set(ck); ck = b; }
    let i = n++;
    while (i > 0) { const q = (i - 1) >> 1; if (cc[q] <= c) break; cc[i] = cc[q]; ck[i] = ck[q]; i = q; }
    cc[i] = c; ck[i] = k;
  };
  let tolto = 0;
  const togli = () => {
    const k = ck[0], c = cc[n - 1], kk = ck[n - 1];
    tolto = cc[0];
    n--;
    let i = 0;
    for (;;) { const l = 2 * i + 1, r = l + 1; let m = -1, mc = c; if (l < n && cc[l] < mc) { m = l; mc = cc[l]; } if (r < n && cc[r] < mc) m = r; if (m < 0) break; cc[i] = cc[m]; ck[i] = ck[m]; i = m; }
    cc[i] = c; ck[i] = kk;
    return k;
  };
  const passi: Array<[number, number, number]> = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2]];
  for (let s = 0; s < N; s++) {
    n = 0;
    for (const k of proprie[s]) {
      visto[k] = s; dist[k] = 0; vis[k] = 0; corsa[k] = 0; metti(0, k);
      bx0[k] = bx1[k] = k % W; by0[k] = by1[k] = Math.floor(k / W);
    }
    while (n) {
      const k = togli(), c = tolto;
      if (c > dist[k]) continue;
      if (c > limite) break;
      const t = chi[k];
      if (t >= 0 && t !== s && c < M[s * N + t] && dentroAttorno(k, s, t)) {
        // (il costo per l'ordine: poco per il filo nascosto, di più per quello a vista; sempre meno di un salto)
        const L = c - K_A_VISTA * vis[k];
        M[s * N + t] = 0.5 + 0.1 * L + 0.6 * vis[k];
      }
      const i = k % W, j = (k - i) / W;
      for (const [di, dj, w] of passi) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const q = y * W + x;
        if (vietata[q] && chi[q] < 0) continue;
        // (dentro la macchia da cui si parte il filo lo copre il suo raso; fuori dai livelli sopra resta a vista, anche
        // sulle altre macchie del livello: non si sa se saranno già cucite)
        const sotto = coperta[q] || chi[q] === s;
        const passo = w * g, r = sotto ? 0 : corsa[k] + passo;
        if (r > vistaMax) continue;
        const nc = c + (sotto ? passo : passo * K_A_VISTA);
        if (visto[q] === s && nc >= dist[q]) continue;
        visto[q] = s; dist[q] = nc; vis[q] = vis[k] + (sotto ? 0 : passo); corsa[q] = r;
        bx0[q] = Math.min(bx0[k], x); bx1[q] = Math.max(bx1[k], x); by0[q] = Math.min(by0[k], y); by1[q] = Math.max(by1[k], y);
        metti(nc, q);
      }
    }
  }
  return (a, b) => { const v = Math.min(M[a * N + b], M[b * N + a]); return Number.isFinite(v) ? v : undefined; };
}

// ---------------------------------------------------------------------------------------------------

/**
 * Il programma: la base sul pannello (se richiesta), poi le macchie una alla volta. Per ogni macchia: si entra dal punto
 * più vicino a dove si è usciti dalla macchia di prima, si va SOTTO il raso fino all'inizio delle righe, il raso, e
 * sopra il punto della base (se richiesto); si esce dal lato della macchia che viene dopo. `secondo`, `terzo`: le macchie
 * dei livelli sopra, cucite dopo tutte quelle di `macchie`, nell'ordine.
 */
export function costruisciMacchie(
  pannello: Polyline, macchie: Polyline[], pattern: PatternConfig, par: ParametriMacchie = PARAMETRI_MACCHIE, secondo: Polyline[] = [], terzo: Polyline[] = [],
): RisultatoMacchie {
  const t0 = Date.now();
  // (le aree vuote: un contorno dentro un altro dello stesso livello è un buco, non un'altra macchia; il taglio nel verso del raso)
  const versoDi = (gradi: number) => ({ x: Math.cos((gradi * Math.PI) / 180), y: Math.sin((gradi * Math.PI) / 180) });
  macchie = conIBuchi(macchie, versoDi(par.rasoAngolo));
  secondo = conIBuchi(secondo, versoDi(par.rasoAngolo2));
  terzo = conIBuchi(terzo, versoDi(par.rasoAngolo3));
  // (solo le macchie, senza base né punto sopra, il pannello può mancare: basta il loro ingombro per le zone)
  const bbP = ingombro(pannello.length ? pannello : [...macchie, ...secondo, ...terzo].flat());
  const formato = { totalWidth: Math.ceil(bbP.x1) + 1, totalHeight: Math.ceil(bbP.y1) + 1 };
  const sagoma = (buchi: Polyline[]): ImportedBoundary => ({
    id: 'pannello', sourceFileName: 'pannello', sourceType: 'svg',
    paths: [{ id: 'pannello', points: pannello, closed: true }, ...buchi.map((b, i) => ({ id: `buco-${i}`, points: b, closed: true, hole: true }))],
    bounds: { minX: bbP.x0, minY: bbP.y0, maxX: bbP.x1, maxY: bbP.y1 },
  });
  const comune = { ...pattern, ...formato, shapeType: 'imported' as const, voidStitchMm: 0 };

  // 1. LA BASE INTERA, una volta sola: è la base E il punto sopra le macchie (dal 2026-10-29 spostato di
  //    `sopraSfasaX`, `sopraSfasaY`: lo stesso disegno, ma gli aghi fuori dal filo della base).
  const intera = par.conBase || par.conSopra ? generateFinalPatternPoints({ ...comune, importedBoundary: sagoma([]) }).visualPolylines
    .map((l) => l.map((p) => ({ x: p.x, y: p.y }))) : [];

  // 2. LA BASE: intera (o, se un giorno servirà, tagliata sulle macchie ristrette del margine).
  const buchi = par.conBase && par.bucaLaBase ? [...macchie, ...secondo, ...terzo].flatMap((m) => restringi(m, par.margineBase)) : [];
  const baseLinee = buchi.length ? tagliaSuiBuchi(intera, buchi) : intera;
  const fineBase = par.conBase && baseLinee.length ? baseLinee[baseLinee.length - 1].at(-1) : undefined;
  // IL PUNTO SOPRA SFASATO (Lorenzo, 2026-10-29: «ricreare sì quel punto della grandezza come la base, ma lo sfasiamo
  // un po', in modo che non corrisponda ed il filo del punto speciale della macchia non batte sul filo della base»): la
  // base intera spostata di (`sopraSfasaX`, `sopraSfasaY`), poi tagliata sulla macchia come prima: non ne esce.
  const sx = par.sopraSfasaX || 0, sy = par.sopraSfasaY || 0;
  const baseSopra = sx || sy ? baseLinee.map((l) => l.map((p) => ({ x: p.x + sx, y: p.y + sy }))) : baseLinee;

  const vista: RisultatoMacchie['vista'] = { raso: [], raso2: [], raso3: [], rasoB: [], raso2B: [], raso3B: [], sopra: [], sotto: [], fra: [], aVista: [] };
  const saltiFra: RisultatoMacchie['saltiFra'] = { raso: [], raso2: [], raso3: [], rasoB: [], raso2B: [], raso3B: [], sopra: [] };
  const sottoIlSecondo = { collegate: 0, mm: 0, aVista: 0, attraversamenti: 0, giro: 0, versoIlSalto: 0, saltoAccorciato: 0 };
  /** Dove il filo è già passato a vista: lì attraversare costa meno (`vistaVicini`). */
  const passatiAVista: Point[] = [];
  const contaAVista = (tratti: Polyline[]) => {
    for (const t of tratti) {
      vista.aVista.push(t);
      passatiAVista.push({ x: (t[0].x + t[t.length - 1].x) / 2, y: (t[0].y + t[t.length - 1].y) / 2 });
    }
  };
  let saltiDentro = 0, tolto = 0, passaggiScoperti = 0, ponti = 0, pieghe = 0;
  const contaPieghe = (via: Polyline) => { for (let k = 2; k < via.length; k++) if (piegaDi(via[k - 2], via[k - 1], via[k]) < PIEGA_MIN_DEG) pieghe++; };
  const stop: RisultatoMacchie['stop'] = [];
  const formeTutte: Polyline[] = [], ordiniTutti: number[][] = [], puntePer: Point[] = [];
  let fineStop: Point | undefined = fineBase;
  // (un tratto di un punto solo è un passaggio del salto, non un punto cucito: il DST lo salta, e con lui il suo taglio)
  const livello = (t: Polyline[]): Livello => { const v = t.filter((x) => x.length > 1); return { tratti: v, punti: contaPunti(v), salti: Math.max(0, v.length - 1) }; };
  /** I parametri di un riempimento, coi nomi del primo livello. */
  const delRiempimento = (strato: Strato, passata: Passata): ParametriMacchie => {
    const suf = suffissoDi(strato, passata), p = par as Record<string, unknown>;
    return suf ? { ...par, ...Object.fromEntries(DEL_LIVELLO.map((k) => [k, p[k + suf]])) } : par;
  };
  /** Dei due riempimenti delle stesse macchie, per coprire il filo conta quello che arriva più vicino al bordo. */
  const unoPerLivello = (l: Array<{ strato: Strato; par: ParametriMacchie }>): ParametriMacchie[] => l
    .filter((a, i) => !l.some((b, j) => j !== i && b.strato === a.strato && (sfrangiaturaDentro(b.par) < sfrangiaturaDentro(a.par) || (j > i && sfrangiaturaDentro(b.par) === sfrangiaturaDentro(a.par))))).map((x) => x.par);
  const sfrangiaturaDentro = (p: ParametriMacchie) => Math.max(0, p.sfrangiatura) * (1 - Math.min(1, Math.max(0, p.sfrangiaturaFuori / 100)));

  const ordineEPonti = (macchie: Polyline[], inizio: Point | undefined, par: ParametriMacchie, nascosto?: (a: number, b: number) => number | undefined) => {
    // 3. L'ORDINE, e i ponti fra macchie che si seguono e sono vicine: la macchia PRIMA si allarga fino a quella
    //    dopo (ci entra di mezzo millimetro). Nella macchia prima, perché così il suo raso e il suo punto sopra
    //    possono finire dentro il ponte, cioè già dentro la macchia dopo: si continua senza salto.
    // le zone: ogni macchia in quella del suo centro; ogni zona col suo ordine, che parte vicino a dove la zona prima finisce
    const nZone = Math.max(1, Math.min(8, Math.round(par.zone || 1)));
    const lungoX = par.zoneVerso !== 'orizzontale';
    const zone: number[][] = Array.from({ length: nZone }, () => []);
    macchie.forEach((m, i) => {
      const b = ingombro(m), c = lungoX ? (b.x0 + b.x1) / 2 : (b.y0 + b.y1) / 2;
      const a0 = lungoX ? bbP.x0 : bbP.y0, a1 = lungoX ? bbP.x1 : bbP.y1;
      zone[Math.min(nZone - 1, Math.max(0, Math.floor(((c - a0) / (a1 - a0 || 1)) * nZone)))].push(i);
    });
    const ordini: number[][] = [];
    let partenza = inizio;
    for (const z of zone) {
      if (!z.length) { ordini.push([]); continue; }
      const o = ordinaMacchie(z.map((i) => macchie[i]), partenza, Math.max(0.05, par.ponti), par.daSinistra === true,
        nascosto && ((a, b) => nascosto(z[a], z[b]))).map((k) => z[k]);
      ordini.push(o);
      const u = ingombro(macchie[o[o.length - 1]]);
      partenza = { x: (u.x0 + u.x1) / 2, y: (u.y0 + u.y1) / 2 };
    }
    const forme = macchie.slice();
    /** Per la macchia da cui parte un ponte: la macchia dove arriva. */
    const ponteVerso = new Map<number, number>();
    /** Per la macchia da cui parte un ponte: dove parte (sul suo bordo) e dove arriva (sul bordo dell'altra). */
    const asse = new Map<number, [Point, Point]>();
    // (i ponti solo dentro una zona: fra due zone c'è uno stop)
    if (par.ponti > 0) for (const ordine of ordini) for (let k = 1; k < ordine.length; k++) {
      const a = forme[ordine[k - 1]], b = forme[ordine[k]];
      const d = distanzaFra(a, b);
      if (d > 1e-6 && d <= par.ponti) {
        const pt = conPonte(b, a, par.pontiLarghezza);
        forme[ordine[k - 1]] = pt.forma;
        ponteVerso.set(ordine[k - 1], ordine[k]);
        asse.set(ordine[k - 1], [pt.a, pt.da]);
      }
    }
    return { ordini, forme, ponteVerso, asse };
  };

  // UN LIVELLO DI MACCHIE: i suoi stop, nel suo ordine. `scure`: le macchie dei livelli che verranno dopo, che copriranno i
  // passaggi di questo; `sopra`: i loro parametri; `dabbasso`: le macchie dei livelli già cuciti.
  const unLivello = (macchie: Polyline[], strato: Strato, passata: Passata, scure: Polyline[], sopra: ParametriMacchie[], dabbasso: Polyline[], par: ParametriMacchie, piano?: ReturnType<typeof ordineEPonti>) => {
  const off = formeTutte.length;
  const ang = (par.rasoAngolo * Math.PI) / 180, verso = { x: Math.cos(ang), y: Math.sin(ang) };
  const fuori = Math.max(0, par.sfrangiatura) * Math.min(1, Math.max(0, par.sfrangiaturaFuori / 100));
  const dentroSfr = Math.max(0, par.sfrangiatura) - fuori;
  // (il filo sta lontano dal bordo quanto le righe che lo copriranno possono accorciarsi: quelle dei livelli sopra e queste)
  const dalBordo = Math.max(dentroSfr, ...sopra.map(sfrangiaturaDentro)) + 0.3;
  const vicini = { punti: passatiAVista, raggio: Math.max(0, par.vistaVicini) };
  // (il raso che copre il filo è quello del livello subito sopra: nel suo verso il passaggio resta dritto)
  const versoSopra = sopra.length ? { x: Math.cos((sopra[0].rasoAngolo * Math.PI) / 180), y: Math.sin((sopra[0].rasoAngolo * Math.PI) / 180) } : null;
  // (anche il livello più alto, se ce ne sono sotto: il suo filo passa sotto le sue macchie ancora da cucire. Lorenzo,
  // 2026-11-20: «il filo deve seguire i passaggi»)
  const conFilo = scure.length > 0 || dabbasso.length > 0;
  const coperte = conFilo ? new SottoIlSecondo(scure, dalBordo, Math.max(0, par.secondoVista), dabbasso, vicini, versoSopra) : null;
  const vicineAlBordo = conFilo && par.secondoVista > 0 && dalBordo > 0.5 ? new SottoIlSecondo(scure, 0.5, par.secondoVista, dabbasso, vicini, versoSopra) : null;
  const saltiDelRaso = saltiFra[chiaveRaso(strato, passata)], vistaDelRaso = vista[chiaveRaso(strato, passata)];

  // (l'ordine segue i livelli sopra: prima le macchie che il filo può collegare sotto di loro)
  const { ordini, forme, ponteVerso, asse } = piano ?? ordineEPonti(macchie, fineStop, par,
    coperte ? costiNascosti(macchie, scure, dabbasso, dalBordo, Math.max(0, par.secondoVista)) : undefined);
  ponti += ponteVerso.size;

  // 4. LE MACCHIE: stop 2 il raso di tutte, stop 3 il punto sopra di tutte (Lorenzo, 2026-10-08: «ho bisogno che
  //    le macchie siano divise in 2 stop, lo stop del raso e lo stop del punto sopra»). Lo stesso ordine per tutti
  //    e due; in ognuno si entra dove conviene e si esce dal lato della macchia che viene dopo.

  /** Un livello che si costruisce attaccando catene: `nuovo` apre un tratto (cioè un salto). */
  const livelloCucito = () => {
    const tratti: Polyline[] = [];
    let cur: Polyline | null = null;
    const attacca = (catena: Polyline, nuovo: boolean) => {
      if (catena.length < 2 && !nuovo) return;
      if (nuovo || !cur) { cur = catena.slice(); tratti.push(cur); return; }
      const u = cur[cur.length - 1];
      for (let k = 0; k < catena.length; k++) if (k > 0 || Math.hypot(catena[0].x - u.x, catena[0].y - u.y) > 1e-6) cur.push(catena[k]);
    };
    return { tratti, attacca };
  };

  /**
   * Dove si esce dalla macchia: il suo punto più vicino alla prossima, appena dentro. Col ponte, la punta del
   * ponte: un quarto di millimetro dentro la macchia dopo.
   */
  /** I due punti più vicini fra due macchie, tenuti: servono all'uscita del raso, a quella del punto sopra e al piano. */
  const viciniTenuti = new Map<number, [Point, Point, number]>();
  const piuViciniFra = (i: number, j: number) => {
    const chiave = i * 100003 + j;
    let v = viciniTenuti.get(chiave);
    if (!v) { v = piuVicini(forme[i], forme[j]); viciniTenuti.set(chiave, v); }
    return v;
  };
  const uscitaVerso = (ordine: number[], k: number): Point | null => {
    if (k + 1 >= ordine.length) return null;
    const i = ordine[k], m = forme[i];
    const ponte = asse.get(i);
    if (ponte) {
      const [pa, pb] = ponte, l = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1;
      const punta = { x: pb.x + ((pb.x - pa.x) / l) * 0.25, y: pb.y + ((pb.y - pa.y) / l) * 0.25 };
      if (pointInPolygon(punta, m)) return punta;
    }
    const [pa, pb, dd] = piuViciniFra(i, ordine[k + 1]);
    const l = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    // appena dentro (un quarto di millimetro): sul bordo la corda nel verso del raso può non entrare nella macchia
    const dentroA = dd > 1e-6 && l > 1e-6 ? { x: pa.x - ((pb.x - pa.x) / l) * 0.25, y: pa.y - ((pb.y - pa.y) / l) * 0.25 } : pa;
    return pointInPolygon(dentroA, m) ? dentroA : pa;
  };
  /** Si passa dalla macchia di prima senza salto solo se il passaggio resta tutto dentro questa (si toccano, o c'è un ponte). */
  /**
   * Se il filo dritto di un salto da `a` a `b` passa sopra una macchia della zona (quella dove si entra, quella da cui
   * si esce, le altre: tutte avranno sopra il raso o il punto sopra della zona, prima dello stop; quelle delle altre
   * zone si cuciono dopo uno stop, quando il filo del salto è già tagliato): tolti 0,8 mm ai due capi, che stanno sul
   * bordo o appena dentro (le righe sfrangiate), nessun punto più di due decimi dentro una macchia.
   */
  const bbF = forme.map(ingombro);
  // (sul contorno semplificato a un decimo: per ogni salto si provano decine di punti, su pannelli di centinaia di macchie)
  const formeSem = forme.map((f) => simplifyPolyline(f, 0.1));
  const memoSopra = new Map<string, boolean>();
  let zonaOra = 0;
  const saltoSopra = (a: Point, b: Point): boolean => {
    const chiave = `${zonaOra}|${a.x.toFixed(3)},${a.y.toFixed(3)},${b.x.toFixed(3)},${b.y.toFixed(3)}`;
    const v0 = memoSopra.get(chiave);
    if (v0 !== undefined) return v0;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    let esito = false;
    if (L > 1.6) {
      const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
      const vicine = ordini[zonaOra].filter((k) => bbF[k].x1 >= x0 && bbF[k].x0 <= x1 && bbF[k].y1 >= y0 && bbF[k].y0 <= y1).map((k) => formeSem[k]);
      for (let s = 0.8; s <= L - 0.8 && !esito; s += 0.25) {
        const p = { x: a.x + ((b.x - a.x) * s) / L, y: a.y + ((b.y - a.y) * s) / L };
        for (const f of vicine) if (pointInPolygon(p, f) && distanceToBoundary(p, f) > 0.2) { esito = true; break; }
      }
    }
    memoSopra.set(chiave, esito);
    return esito;
  };
  const unitoA = (da: Point | undefined, a: Point, m: Polyline) =>
    !!da && (pointInPolygon(da, m) || distanceToBoundary(da, m) < 0.05) && restaDentro(da, a, m);

  // IL PUNTO SOPRA DI OGNI ZONA: prima quello delle macchie della zona prima entrate nella fascia, poi le sue. In
  // quest'ordine, perché la zona comincia vicino a dove finisce la zona prima. Solo una zona avanti, e nell'ultima zona no.
  const sopraDi: number[][] = ordini.map(() => []);
  ordini.forEach((ordine, zona) => {
    const dopo = ordini.findIndex((o, z) => z > zona && o.length > 0);
    const lungoX = par.zoneVerso !== 'orizzontale';
    const a0 = lungoX ? bbP.x0 : bbP.y0, a1 = lungoX ? bbP.x1 : bbP.y1;
    const confine = a0 + ((a1 - a0) * (zona + 1)) / ordini.length;
    const nellaFascia = (i: number) => par.sopraFascia > 0 && dopo >= 0 && (lungoX ? bbF[i].x1 : bbF[i].y1) >= confine - par.sopraFascia;
    if (dopo >= 0) sopraDi[dopo].push(...ordine.filter(nellaFascia));
    sopraDi[zona].push(...ordine.filter((i) => !nellaFascia(i)));
  });

  const ultimaRigaPer = new Map<number, Polyline>();
  ordini.forEach((ordine, zona) => {
  if (!ordine.length) return;
  zonaOra = zona;

  // ---- STOP 2: IL RASO (della zona) ----
  const stopRaso = livelloCucito();
  /** Le righe di raso già cucite in questo stop (per non tagliarle entrando nelle macchie dopo). */
  const rasoCucito: Polyline[] = [];
  const capi: RisultatoMacchie['stop'][number]['capi'] = [];
  let uscita: Point | undefined = fineStop;
  ordine.forEach((i, k) => {
    const m = forme[i];
    // (righe, parti e passaggi si calcolano senza le tacche del bordo, che la sfrangiatura grande riempie; il contorno resta m)
    const mRighe = dentroSfr > DENTI_MIN ? senzaTacche(m) : m;
    // (col secondo livello: si finisce dove comincia la strada sotto il secondo fino alla macchia dopo, se ce n'è una e
    // le due macchie non si toccano già)
    const dopoDi = k + 1 < ordine.length ? ordine[k + 1] : -1;
    const dalSecondo = coperte && dopoDi >= 0 && !asse.has(i) && piuViciniFra(i, dopoDi)[2] > 0.05
      ? (coperte.strada(m, forme[dopoDi], ordine.slice(k + 2).map((q) => forme[q]), [...ordine.slice(0, k + 1).map((q) => forme[q])])
        // (se una strada fino alla macchia dopo non c'è, si esce dove comincia quella coperta dove può e coi salti)
        ?? coperte.conSalti(m, forme[dopoDi], ordine.slice(k + 2).map((q) => forme[q]), [...ordine.slice(0, k + 1).map((q) => forme[q])])?.[0])?.[0] : undefined;
    const meta = dalSecondo ?? uscitaVerso(ordine, k);

    // A CELLE: nelle macchie a C, a S, una riga non può andare avanti e indietro fra un braccio e l'altro (il filo
    // resterebbe di traverso sopra il raso già cucito). Ogni cella è un tratto di macchia dove le righe si
    // seguono senza interruzioni: si cuce intera, in serpentina, poi la cella più vicina. Con quale cella e da
    // quale angolo cominciare: quello che fa FINIRE il raso più vicino alla macchia dopo (all'inizio si arriva
    // comunque sotto il raso, dove il filo non si vede).
    const grezze = buildParallelFill(mRighe, [], { angleDeg: par.rasoAngolo, spacingMm: par.rasoInterlinea, maxStitchMm: par.rasoPuntoMax, mode: 'serpentine',
      // (il secondo riempimento delle stesse macchie: le sue righe a metà fra quelle del primo, non negli stessi buchi)
      gridOriginMm: passata === 2 ? par.rasoInterlinea / 2 : 0 });
    let n = 0;
    // (la riga 0 della fase: la prima riga della macchia)
    const origine = grezze.length ? -grezze[0][0].x * verso.y + grezze[0][0].y * verso.x : 0;
    const divise = celleDelRaso(grezze, verso, par.rasoInterlinea, mRighe);
    const celle = divise.celle
      .map((c) => c.map((r) => sfrangia(r, i + off, n++, dentroSfr, fuori)).filter((r): r is Polyline => !!r && r.length >= 2).map((r) => aFase(r, par.rasoPuntoMax, par.rasoFase, verso, par.rasoInterlinea, origine)));
    const interno = new SottoIlRaso(mRighe, celle.flat(), fuori, verso, par.rasoInterlinea, dentroSfr);
    const bm = ingombro(m);
    interno.giaCucite(rasoCucito.filter((r) => { const b = ingombro(r); return b.x1 > bm.x0 - 1 && b.x0 < bm.x1 + 1 && b.y1 > bm.y0 - 1 && b.y0 < bm.y1 + 1; }), uscita);
    // L'INGRESSO: il punto più vicino a dove si è usciti fra quelli che il raso coprirà. Se il passaggio da lì resta
    // dentro la macchia (le macchie si toccano, o c'è un ponte) si continua; se no è un salto.
    // (con le PASSATE — sempre, salvo «da sinistra a destra»: se non si è uniti alla macchia prima si salta dritti
    // all'inizio della prima riga, che il piano mette dal lato da cui si arriva — nessun passaggio dentro la macchia
    // per arrivarci, se il filo del salto non passa sopra una macchia)
    const passate = par.daSinistra !== true;
    let vicino = uscita ? interno.vicino(uscita) : interno.vicino(m[0]);
    // SOTTO IL SECONDO LIVELLO (Lorenzo, 2026-11-03: «la prima i passaggi li fa sotto la seconda»): dalla macchia di prima
    // si arriva col filo, dentro una macchia che verrà cucita dopo. Dove una strada così non c'è, si salta.
    const cercaRotta = (c: SottoIlSecondo) => c.strada(uscita!, m, ordine.slice(k + 1).map((q) => forme[q]), ordine.slice(0, k).map((q) => forme[q]));
    // (con una sfrangiatura grande la zona sicura si restringe tanto da chiudere le strade: piuttosto che saltare, più vicino al bordo)
    let quale = coperte;
    /** La strada fino alla macchia comincia dopo un salto (`conSalti`). */
    let rottaConSalto = false;
    let rotta = coperte && k > 0 && uscita && !unitoA(uscita, vicino, m) ? cercaRotta(coperte) : null;
    if (coperte && vicineAlBordo && k > 0 && uscita && !rotta && !unitoA(uscita, vicino, m)) { rotta = cercaRotta(vicineAlBordo); quale = vicineAlBordo; }
    // (Lorenzo, 2026-11-20: «quando impossibile arrivano al limite della macchia livello 3 e fanno un salto fino alla macchia
    // successiva»): senza strada fino alla macchia, il filo va sotto i livelli sopra fin dove il salto è più corto, e salta da lì
    // (Lorenzo, 2026-11-20, sugli stop 4-5-6: «ci sono un sacco di salti che passano sopra punti che poi verranno ricamati.
    // inaccettabile»): fino alla macchia coperti dove si può, e i salti solo sopra il tessuto libero o il già cucito
    /**
     * Una strada a pezzi (fra uno e l'altro un salto): i pezzi prima dell'ultimo si cuciono subito, ognuno dopo il suo
     * salto, fino all'inizio dell'ultimo; l'ultimo arriva alla macchia come una strada qualsiasi, e lo ritorna.
     */
    const aPezzi = (pezzi: Polyline[], chi: SottoIlSecondo): Polyline => {
      pezzi.slice(0, -1).forEach((pz, z) => {
        const cucito = pz.length > 1 ? enforceMinStitch(apasso(pz, 3), RASO_PUNTO_MIN) : pz;
        if (z > 0) saltiDelRaso.push(Math.hypot(cucito[0].x - uscita!.x, cucito[0].y - uscita!.y));
        stopRaso.attacca(cucito, z > 0);
        if (cucito.length > 1) { vista.fra.push(cucito); sottoIlSecondo.mm += lunghezza(cucito); }
        uscita = cucito[cucito.length - 1];
      });
      const ultimo = pezzi[pezzi.length - 1];
      sottoIlSecondo.aVista += chi.aVista;
      sottoIlSecondo.attraversamenti += chi.attraversamenti;
      contaAVista(chi.trattiVista);
      if (pezzi.length > 1) {
        saltiDelRaso.push(Math.hypot(ultimo[0].x - uscita!.x, ultimo[0].y - uscita!.y));
        stopRaso.attacca([ultimo[0]], true);
        uscita = ultimo[0];
      }
      vicino = interno.vicino(uscita!);
      return ultimo;
    };
    // (Lorenzo, 2026-11-23: i ponti fra una copertura e l'altra sono salti, senza punti: anche la strada coperta può
    // arrivare a pezzi)
    if (rotta && quale && (quale.ultimiPezzi?.length ?? 0) > 1) { rotta = aPezzi(quale.ultimiPezzi!, quale); quale = null; }
    if (coperte && k > 0 && uscita && !rotta && !unitoA(uscita, vicino, m)) {
      const daCucire = ordine.slice(k + 1).map((q) => forme[q]), cucite = ordine.slice(0, k).map((q) => forme[q]);
      const prima = distanceToBoundary(uscita, m);
      let chi: SottoIlSecondo = coperte;
      let pezzi = coperte.conSalti(uscita, m, daCucire, cucite);
      if (!pezzi && vicineAlBordo) { chi = vicineAlBordo; pezzi = vicineAlBordo.conSalti(uscita, m, daCucire, cucite); }
      if (pezzi) {
        sottoIlSecondo.versoIlSalto++;
        sottoIlSecondo.saltoAccorciato += prima - chi.saltiMm;
        rotta = aPezzi(pezzi, chi); quale = null; rottaConSalto = pezzi.length > 1;
      }
    }
    const rottaVista = quale?.aVista ?? 0, rottaVolte = quale?.attraversamenti ?? 0, rottaTratti = quale?.trattiVista ?? [];
    const ingresso = rotta ? interno.vicino(rotta[rotta.length - 1]) : vicino;
    const unito = k > 0 && (!!rotta || unitoA(uscita, ingresso, m));
    const catenaRaso: Polyline = [];
    let sotto: Polyline = [ingresso];
    let senzaSotto = false;
    let fin: Point = ingresso;
    // IL PIANO: ogni passaggio sotto il raso che verrà (vedi `pianoDelRaso`). Se non ce n'è uno (non è mai successo
    // sul pannello di prova), il vecchio modo: la cella più vicina.
    const daDove = passate && uscita && !rotta ? uscita : ingresso;
    const pianifica = (ingressoCosto?: (b: Point) => number) => pianoDelRaso(celle, divise.lati, daDove, meta, asse.has(i) || !!dalSecondo, verso, par.daSinistra === true, passate, unito, passate ? stradaVera(mRighe, dentroSfr) : undefined, passate ? saltoSopra : undefined, uscita ? ingresso : undefined,
      passate && k + 1 < ordine.length ? piuViciniFra(i, ordine[k + 1])[1] : undefined, ingressoCosto, par.rasoInterlinea);
    // il passaggio sotto il raso dall'ingresso (o, unite, da dove la macchia prima è finita) fino a `b`, se c'è
    const sottoFino = (b: Point): Polyline | null => {
      const cerca = () => (unito && uscita && !rotta ? interno.strada(uscita, b) : null) ?? interno.strada(ingresso, b);
      let via = cerca();
      if (!via) { interno.puntaAltrui = 1.1; via = cerca(); interno.puntaAltrui = 0; }
      return via;
    };
    let pianoTrovato = pianifica();
    // (Lorenzo, 2026-10-28: «Il raso è facile, devi fare dei salti con il punto più vicino della macchia successiva. poi
    // fai un passaggio nascosto e ricami la macchia come preferisci») Il piano dà per scontato che dall'ingresso si
    // arrivi sotto il raso a ogni riga; dove la macchia si stringe e la sfrangiatura lascia un buco, no. Se alla prima
    // riga del piano non si arriva, si rifà il piano: una prima riga che non si raggiunge costa il salto fin lì.
    const primaDi = (p: Polyline[][] | null) => p?.find((b) => b.length)?.[0]?.[0];
    const p0 = primaDi(pianoTrovato);
    if (!passate && uscita && p0 && !sottoFino(p0)) {
      const visti = new Map<string, number>();
      const costo = (b: Point) => {
        const c = `${b.x},${b.y}`;
        let v = visti.get(c);
        if (v === undefined) {
          v = sottoFino(b) ? 0.01 * Math.hypot(b.x - ingresso.x, b.y - ingresso.y) : PESO_SALTO_MM * Math.hypot(b.x - uscita!.x, b.y - uscita!.y);
          visti.set(c, v);
        }
        return v;
      };
      pianoTrovato = pianifica(costo) ?? pianoTrovato;
    }
    /** Il passaggio coperto da `da` all'inizio delle righe: la volta accanto, o la strada dove il raso ancora manca. */
    const passaggioIn = (dove: SottoIlRaso, da: Point, righe: Polyline[]): Polyline | null => {
      const inizio = righe[0][0];
      // la prima riga del blocco è quella accanto all'ultima cucita: si passa di traverso (la volta del raso) e
      // poi lungo la riga da cucire, fino al suo inizio — la riga, subito dopo, copre il passaggio
      const r0 = righe[0], fineR0 = r0[r0.length - 1], L0 = Math.hypot(fineR0.x - inizio.x, fineR0.y - inizio.y) || 1;
      const ux = (fineR0.x - inizio.x) / L0, uy = (fineR0.y - inizio.y) / L0;
      const lungo = (da.x - inizio.x) * ux + (da.y - inizio.y) * uy, traverso = Math.abs((da.x - inizio.x) * uy - (da.y - inizio.y) * ux);
      const a2 = { x: inizio.x + ux * lungo, y: inizio.y + uy * lungo };
      if (traverso <= par.rasoInterlinea * 1.6 && lungo >= 0 && lungo <= L0 && !dove.attraversa(da, a2) && !dove.attraversa(a2, inizio)) return [da, a2, inizio];
      return dove.strada(da, inizio);
    };
    // (per finire dove comincia il filo fra i due livelli il piano può spezzare la macchia in due parti. Se fra le due non c'è
    // strada sotto il raso, costerebbe un salto dentro la macchia: meglio finire altrove, il filo la strada la trova lo stesso)
    if (dalSecondo && pianoTrovato) {
      const prova = new SottoIlRaso(mRighe, celle.flat(), fuori, verso, par.rasoInterlinea, dentroSfr);
      prova.giaCucite(rasoCucito.filter((r) => { const b = ingombro(r); return b.x1 > bm.x0 - 1 && b.x0 < bm.x1 + 1 && b.y1 > bm.y0 - 1 && b.y0 < bm.y1 + 1; }), uscita);
      let qui: Point | null = null, cucibile = true;
      for (const righe of pianoTrovato) {
        if (!righe.length) continue;
        if (qui && !passaggioIn(prova, qui, righe)) { cucibile = false; break; }
        const ult = righe[righe.length - 1];
        qui = ult[ult.length - 1];
        prova.occupa(righe);
      }
      if (!cucibile) pianoTrovato = pianoDelRaso(celle, divise.lati, daDove, uscitaVerso(ordine, k), asse.has(i), verso, par.daSinistra === true, passate, unito, passate ? stradaVera(mRighe, dentroSfr) : undefined, passate ? saltoSopra : undefined, uscita ? ingresso : undefined,
        passate && k + 1 < ordine.length ? piuViciniFra(i, ordine[k + 1])[1] : undefined, undefined, par.rasoInterlinea) ?? pianoTrovato;
    }
    let blocchi = pianoTrovato ?? pianoVicino(celle.filter((c) => c.length), daDove, meta);
    const primaRiga = blocchi.find((b) => b.length)?.[0]?.[0] ?? ingresso;
    // (dritti all'inizio della prima riga solo se il filo del salto non passa sopra una macchia: se no si entra dal punto
    // del bordo più vicino, e sotto il raso fino alle righe)
    const saltoDritto = passate && !unito && !(uscita && saltoSopra(uscita, primaRiga));
    if (k > 0 && uscita && !unito) { const a = saltoDritto ? primaRiga : ingresso; saltiDelRaso.push(Math.hypot(a.x - uscita.x, a.y - uscita.y)); }
    // i pezzi di raso separati da un salto (dove fra una parte e l'altra non c'è strada sotto il raso)
    const pezziRaso: Polyline[] = [catenaRaso];
    let catena = catenaRaso;
    const passaggio = (da: Point, righe: Polyline[]) => passaggioIn(interno, da, righe);
    /** Le righe di questa macchia già cucite, blocco per blocco: la loro sagoma (un'interlinea più larga). */
    const cuciteQui: Polyline[] = [];
    const sagomaDelBlocco = (righe: Polyline[]): Polyline => {
      const n = { x: -verso.y, y: verso.x }, lungo = (p: Point) => p.x * verso.x + p.y * verso.y, largo = (p: Point) => p.x * n.x + p.y * n.y;
      const capi = righe.map((r) => (lungo(r[0]) <= lungo(r[r.length - 1]) ? [r[0], r[r.length - 1]] : [r[r.length - 1], r[0]])).sort((a, b) => largo(a[0]) - largo(b[0]));
      const scosta = (p: Point, s: number) => ({ x: p.x + n.x * s, y: p.y + n.y * s }), l = par.rasoInterlinea / 2, u = capi[capi.length - 1];
      return [scosta(capi[0][0], -l), ...capi.map((c) => c[0]), scosta(u[0], l), scosta(u[1], l), ...capi.map((c) => c[1]).reverse(), scosta(capi[0][1], -l)];
    };
    // (col secondo livello sopra, dove sotto il raso non c'è strada: il filo passa dove questa macchia è ancora da cucire, o gira
    // fuori da lei come fra una macchia e l'altra, piuttosto che un salto. Lorenzo, 2026-11-03: «andando a zero di salti»)
    const giraFuori = (da: Point, a: Point): Polyline | null => {
      const r = 1.5, attorno = [{ x: a.x - r, y: a.y - r }, { x: a.x + r, y: a.y - r }, { x: a.x + r, y: a.y + r }, { x: a.x - r, y: a.y + r }];
      for (const c of [coperte, vicineAlBordo]) {
        const giro = c?.strada(da, attorno, [...ordine.slice(k + 1).map((q) => forme[q]), m], [...ordine.slice(0, k).map((q) => forme[q]), ...cuciteQui]);
        // (una strada con un ponte, cioè con un salto in mezzo, la cuce `giraASalti`)
        if (!c || !giro || (c.ultimiPezzi?.length ?? 0) > 1) continue;
        const cucito = [...giro, a];
        vista.fra.push(cucito);
        sottoIlSecondo.mm += lunghezza(cucito);
        sottoIlSecondo.aVista += c.aVista;
        sottoIlSecondo.attraversamenti += c.attraversamenti;
        contaAVista(c.trattiVista);
        return cucito;
      }
      return null;
    };
    /**
     * Come `giraFuori`, ma coi salti dove una strada senza non c'è (`conSalti`, Lorenzo 2026-11-20: i salti mai sopra quello
     * che si cucirà dopo): i pezzi cuciti, separati dai salti, l'ultimo finisce in `a`. null se non c'è nemmeno questa.
     */
    const giraASalti = (da: Point, a: Point): Polyline[] | null => {
      if (!coperte) return null;
      const r = 1.5, attorno = [{ x: a.x - r, y: a.y - r }, { x: a.x + r, y: a.y - r }, { x: a.x + r, y: a.y + r }, { x: a.x - r, y: a.y + r }];
      const pezzi = coperte.conSalti(da, attorno, [...ordine.slice(k + 1).map((q) => forme[q]), m], [...ordine.slice(0, k).map((q) => forme[q]), ...cuciteQui]);
      if (!pezzi) return null;
      pezzi[pezzi.length - 1] = [...pezzi[pezzi.length - 1], a];
      for (const pz of pezzi) if (pz.length > 1) { vista.fra.push(pz); sottoIlSecondo.mm += lunghezza(pz); }
      sottoIlSecondo.aVista += coperte.aVista;
      sottoIlSecondo.attraversamenti += coperte.attraversamenti;
      contaAVista(coperte.trattiVista);
      return pezzi;
    };
    /** I quattro modi di cucire un blocco in serpentina: com'è, girato tutto, ogni riga girata, l'ordine girato. */
    const modi = (b: Polyline[]) => [b, b.slice().reverse().map((r) => r.slice().reverse()), b.map((r) => r.slice().reverse()), b.slice().reverse()];
    const restano = blocchi.slice();
    while (restano.length) {
      let righe = restano.shift()!;
      if (pezziRaso.length === 1 && !catena.length) {
        // sotto il raso, fino alle righe; se una strada coperta non c'è, si salta direttamente all'inizio delle righe
        // (unite alla macchia prima, si parte da dove quella è finita: anche il primo tratto resta sotto)
        const via = saltoDritto ? [righe[0][0]] : sottoFino(righe[0][0]);
        if (via) { sotto = via; interno.passato(via); contaPieghe(via); }
        // (arrivati col filo fra i due livelli, un punto dritto fino alle righe piuttosto che un salto: Lorenzo vuole zero salti)
        else if (rotta && Math.hypot(righe[0][0].x - ingresso.x, righe[0][0].y - ingresso.y) <= Math.max(0, par.secondoVista)) sotto = [ingresso, righe[0][0]];
        else {
          const daQui = rotta ? ingresso : unito ? uscita : undefined;
          const giro = daQui ? giraFuori(daQui, righe[0][0]) : null;
          const pezzi = giro || !daQui ? null : giraASalti(daQui, righe[0][0]);
          if (giro) sotto = giro;
          else if (pezzi) {
            // (coi salti: il primo pezzo è il passaggio sotto, gli altri ognuno dopo il suo salto; le righe vanno dietro l'ultimo)
            sotto = pezzi[0];
            pezzi.slice(1).forEach((pz, z) => {
              const pp = pz.length > 1 ? apasso(pz, 3) : pz;
              catena = z === pezzi.length - 2 ? pp.slice(0, -1) : pp.slice();
              if (!catena.length) catena = [pp[0]];
              pezziRaso.push(catena);
              passaggiScoperti++;
            });
          } else { sotto = [righe[0][0]]; senzaSotto = true; }
        }
      } else {
        let via = passaggio(fin, righe);
        if (!via) {
          // il ponte della macchia prima entra in questa fino a un millimetro (mezzo di ponte, mezzo di sfrangiatura), e
          // le punte delle sue righe possono chiudere la strada verso il blocco previsto; il piano non le conosce. Prima
          // di cambiare blocco o verso le si scavalca, entro 1,1 mm dalla punta: stanno dentro questa macchia, e il suo
          // raso le copre subito dopo.
          interno.puntaAltrui = 1.1;
          via = passaggio(fin, righe);
          interno.puntaAltrui = 0;
        }
        if (!via) {
          // la strada coperta per il blocco previsto non c'è (la griglia è più severa del piano): un altro blocco, o
          // lo stesso in un altro verso, che si raggiunga coperto — prima di arrendersi al salto
          trova: for (let z = 0; z < restano.length + 1; z++) {
            const cand = z === 0 ? righe : restano[z - 1];
            for (const mm of modi(cand)) {
              const v = passaggio(fin, mm);
              if (!v) continue;
              if (z > 0) { restano.splice(z - 1, 1); restano.unshift(righe); }
              righe = mm; via = v;
              break trova;
            }
          }
        }
        const giro = via ? null : giraFuori(fin, righe[0][0]);
        if (via) {
          interno.passato(via); contaPieghe(via);
          for (const q of apasso(via, par.rasoPuntoMax).slice(1, -1)) catena.push(q);
        }
        else if (giro) for (const q of apasso(giro, 3).slice(1, -1)) catena.push(q);
        else {
          // mai sopra il raso: piuttosto un salto; ma non sopra quello che si cucirà dopo (lì il filo va sotto, a salti)
          const pezzi = giraASalti(fin, righe[0][0]);
          if (pezzi) {
            pezzi.forEach((pz, z) => {
              const pp = pz.length > 1 ? apasso(pz, 3) : pz;
              if (z === 0) { for (const q of pp.slice(1)) catena.push(q); return; }
              catena = z === pezzi.length - 1 ? pp.slice(0, -1) : pp.slice();
              if (!catena.length) catena = [pp[0]];
              pezziRaso.push(catena);
              passaggiScoperti++;
            });
          } else { catena = []; pezziRaso.push(catena); passaggiScoperti++; }
        }
      }
      const catenaRaso = catena;
      for (const riga of righe) {
        // (sfrangiato: la riga comincia dal centro; il filo ci arriva lungo la riga, che poi lo copre)
        const r = par.riempimento === 'sfrangiato' ? rigaSfrangiata(riga, i + off, par.frangiaMin, par.frangiaMax, par.rasoPuntoMax) : riga;
        // (il passaggio sotto il raso arriva al capo della prima riga: di lì al centro lungo la riga, a punti)
        if (!catenaRaso.length && r !== riga) catenaRaso.push(riga[0]);
        const u = catenaRaso[catenaRaso.length - 1];
        if (u && Math.hypot(r[0].x - u.x, r[0].y - u.y) > par.rasoPuntoMax) for (const q of apasso([u, r[0]], par.rasoPuntoMax).slice(1, -1)) catenaRaso.push(q);
        for (const q of r) catenaRaso.push(q);
      }
      // (sfrangiato: il blocco finisce nel centro; si torna lungo l'ultima riga, sotto i suoi punti, fino al suo capo, dove il
      // raso finirebbe: di lì partono le strade coperte verso il blocco dopo e la macchia dopo, come col raso)
      if (par.riempimento === 'sfrangiato' && righe.length) {
        const capo = righe[righe.length - 1][righe[righe.length - 1].length - 1];
        for (const q of apasso([catenaRaso[catenaRaso.length - 1], capo], par.rasoPuntoMax).slice(1)) catenaRaso.push(q);
      }
      ultimaRigaPer.set(i, righe[righe.length - 1]);
      fin = catenaRaso[catenaRaso.length - 1];
      interno.occupa(righe);
      if (coperte) cuciteQui.push(sagomaDelBlocco(righe));
    }
    rasoCucito.push(...celle.flat());
    const sottoCucito = enforceMinStitch(apasso(sotto, 3), RASO_PUNTO_MIN);
    const unisci = unito && !senzaSotto;
    if (unito && senzaSotto) passaggiScoperti++;      // (unita alla macchia prima, ma all'inizio delle righe si salta)
    const rottaCucita = rotta && unisci ? enforceMinStitch(apasso(rotta, 3), RASO_PUNTO_MIN) : null;
    if (rottaCucita) {
      vista.fra.push(rottaCucita);
      if (!rottaConSalto) sottoIlSecondo.collegate++;
      sottoIlSecondo.mm += lunghezza(rottaCucita);
      sottoIlSecondo.aVista += rottaVista;
      sottoIlSecondo.attraversamenti += rottaVolte;
      contaAVista(rottaTratti);
    }
    stopRaso.attacca(rottaCucita ? [...rottaCucita, ...sottoCucito] : unisci && uscita ? [uscita, ...sottoCucito] : sottoCucito, !unisci);
    vista.sotto.push(sottoCucito);
    let cucita = false;
    pezziRaso.forEach((pz, z) => {
      const raso = enforceMinStitch(pz, RASO_PUNTO_MIN);
      if (raso.length < 2 && !(z > 0 && raso.length === 1)) return;   // (un punto solo fra due salti: ci si ferma lì, il salto dopo riparte)
      stopRaso.attacca(raso, z > 0);
      vistaDelRaso.push(raso);
      uscita = raso[raso.length - 1];
      cucita = true;
    });
    if (!pezziRaso.some((pz) => pz.length >= 2)) uscita = sotto[sotto.length - 1];
    capi.push(cucita && uscita ? { inizio: sottoCucito[0], fine: uscita } : null);
  });
  const indici = ordine.map((i) => i + off);
  stop.push({ tipo: 'raso', zona, strato, passata, indici, capi, livello: livello(stopRaso.tratti.map(senzaPuntini)) });
  fineStop = stopRaso.tratti.length ? stopRaso.tratti[stopRaso.tratti.length - 1].at(-1) : uscita;
  const ordineSopra = sopraDi[zona];
  if (!par.conSopra || !ordineSopra.length) return;

  // ---- STOP 3: IL PUNTO SOPRA, che si muove come la base (vedi `sopraComeLaBase`) ----
  // Ogni macchia comincia vicino a dove è finita la prima; fra una macchia e l'altra si salta. Col ponte il punto sopra
  // sta anche sul ponte, ma non dove il ponte entra nella macchia dopo (lì è di quella).
  const stopSopra = livelloCucito();
  const minimo = Math.max(0.3, par.sopraPuntoMin);
  uscita = stopRaso.tratti.length ? stopRaso.tratti[stopRaso.tratti.length - 1].at(-1) : fineStop;
  ordineSopra.forEach((i, k) => {
    // (il salto d'ingresso: mai sopra una macchia ancora da cucire, questa compresa)
    const daCucire = ordineSopra.slice(k);
    const buonSalto = (a: Point, b: Point) => {
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      if (L <= 1.6) return true;
      const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
      const vicine = daCucire.filter((j) => bbF[j].x1 >= x0 && bbF[j].x0 <= x1 && bbF[j].y1 >= y0 && bbF[j].y0 <= y1).map((j) => formeSem[j]);
      for (let t = 0.8; t <= L - 0.8; t += 0.25) {
        const q = { x: a.x + ((b.x - a.x) * t) / L, y: a.y + ((b.y - a.y) * t) / L };
        for (const f of vicine) if (pointInPolygon(q, f) && distanceToBoundary(q, f) > 0.2) return false;
      }
      return true;
    };
    const dopo = ponteVerso.get(i);
    const r = sopraComeLaBase(baseSopra, forme[i], uscita, uscitaVerso(ordineSopra, k), minimo, par.pezzoMinimo, buonSalto, dopo === undefined ? null : macchie[dopo]);
    const tratti = r.tratti;
    tolto += r.tolto;
    // (col ponte dalla macchia prima si arriva sul ponte, accanto a questa: si continua senza salto, con un punto sul
    // ponte, se è corto e resta dentro)
    const prima = k > 0 ? ordineSopra[k - 1] : -1;
    const sulPonte = (t: Polyline) => !!uscita && ponteVerso.get(prima) === i && Math.hypot(t[0].x - uscita.x, t[0].y - uscita.y) <= PONTE_SOPRA
      && (cordaDentro(uscita, t[0], forme[prima]) || cordaDentro(uscita, t[0], forme[i]));
    tratti.forEach((t, n) => {
      const continua = n === 0 && sulPonte(t);
      if (n === 0 && k > 0 && uscita && !continua) saltiFra.sopra.push(Math.hypot(t[0].x - uscita.x, t[0].y - uscita.y));
      else if (n > 0) saltiDentro++;
      stopSopra.attacca(t, !continua);
      vista.sopra.push(continua ? [uscita!, ...t] : t);
    });
    if (tratti.length) uscita = tratti[tratti.length - 1].at(-1);
  });

  stop.push({ tipo: 'sopra', zona, strato, passata, indici: ordineSopra.map((i) => i + off), capi: [], livello: livello(stopSopra.tratti) });
  fineStop = stopSopra.tratti.length ? stopSopra.tratti[stopSopra.tratti.length - 1].at(-1) : uscita;
  });
  formeTutte.push(...forme);
  puntePer.push(...forme.map(() => ({ x: verso.x * fuori * PUNTE_COPRONO, y: verso.y * fuori * PUNTE_COPRONO })));
  ordiniTutti.push(...ordini.map((o) => o.map((i) => i + off)));
  };

  // I LIVELLI A CASCATA (Lorenzo, 2026-11-05: «il 3 è il più alto il due il medio e l'1 il primo. ovviamente a cascata si
  // distribuiscono i passaggi nascosti»): ognuno si ferma sotto tutti quelli sopra (un pezzo che resta staccato è una macchia
  // a sé), e il suo filo passa sotto tutti quelli sopra. Dal più alto in giù, perché ognuno copre quello dopo.
  // Con `doppia` le stesse macchie sono due livelli: il filo di quello sotto passa sotto l'altro. Il punto sopra solo dopo
  // l'ultimo dei due (sul primo resterebbe coperto). L'ordine è quello scelto: fra i due può starci dell'altro.
  const delLivello = { 1: macchie, 2: secondo, 3: terzo };
  const livelli = ordineDeiRiempimenti(par).filter((x) => delLivello[x.strato].length && (x.passata === 1 || doppiaDi(par, x.strato)))
    .map((x, i, tutti): Riempimenti & { macchie: Polyline[]; par: ParametriMacchie } => {
      const suoi = delRiempimento(x.strato, x.passata);
      return { ...x, macchie: delLivello[x.strato], par: tutti.slice(i + 1).some((y) => y.strato === x.strato) ? { ...suoi, conSopra: false } : suoi };
    });
  const cima = livelli[livelli.length - 1];
  const sottoLaCima = livelli.slice(0, -1);
  const aCascata = (forme: Polyline[]) => {
    const out: Array<Riempimenti & { par: ParametriMacchie; fermate: Polyline[]; scure: Polyline[] }> = [];
    /** Quelli sopra, dal più alto in giù. */
    const sopraDiLui: Array<{ strato: Strato; fermate: Polyline[] }> = [{ strato: cima.strato, fermate: forme }];
    let scure = forme;
    for (const l of sottoLaCima.slice().reverse()) {
      const a = (l.par.rasoAngolo * Math.PI) / 180;
      // (l'altro riempimento delle stesse macchie, se sta sopra: ha la stessa forma, coi suoi ponti, e questo non si ferma sotto di
      // lui ma solo sotto quelli che stanno in mezzo)
      const gemello = sopraDiLui.findIndex((x) => x.strato === l.strato);
      const intere = gemello < 0 ? l.macchie : sopraDiLui[gemello].fermate;
      const daCuiSiFerma = gemello < 0 ? scure : sopraDiLui.slice(gemello + 1).flatMap((x) => x.fermate);
      // (sovrapposti: la macchia resta intera; il filo passa lo stesso sotto quelli sopra)
      const fermate = par.sovrapposti || !daCuiSiFerma.length ? intere.slice() : intere.flatMap((m) => fermaSottoIlSecondo(m, daCuiSiFerma, par.secondoMargine, { x: Math.cos(a), y: Math.sin(a) }));
      out.unshift({ strato: l.strato, passata: l.passata, par: { ...l.par, ponti: 0 }, fermate, scure });
      if (gemello < 0) scure = [...fermate, ...scure];
      sopraDiLui.push({ strato: l.strato, fermate });
    }
    return out;
  };

  // I PONTI CON PIÙ LIVELLI (Lorenzo, 2026-11-04: «le macchie nere più grandi abbiano poi dei punti in cui si creano ponti
  // che possono essere sfruttati per i passaggi»; «i ponti li costruisce il sistema non è che vanno forzati per forza per far
  // passare il filo. Deve collaborare, se non ci sono rimarranno i salti»): solo sul livello più alto, mai oltre `ponti` mm.
  // Quelli fra le macchie che si seguono, più quelli dove il filo dei livelli sotto dovrebbe attraversare lo spazio fra due
  // macchie di quello più alto. Si decidono prima di cucire: i livelli sotto si fermano anche sotto i ponti, e il filo ci passa.
  const pontiDellaCima = () => {
    const alCentro = (m: Polyline): Point => { const u = ingombro(m); return { x: (u.x0 + u.x1) / 2, y: (u.y0 + u.y1) / 2 }; };
    // (ogni livello parte da dove finirà quello sotto: il centro della sua ultima macchia)
    const pianiSotto = (forme: Polyline[]) => {
      let inizio = fineStop;
      const piani = aCascata(forme).map((l) => {
        const piano = ordineEPonti(l.fermate, inizio, l.par), o = piano.ordini.flat();
        if (o.length) inizio = alCentro(piano.forme[o[o.length - 1]]);
        return { ...l, piano };
      });
      return { piani, fine: inizio };
    };
    const bbSec = cima.macchie.map(ingombro);
    /** La macchia del livello più alto accanto a un punto, a meno di 1,5 mm: -1 se non c'è. */
    const accanto = (p: Point) => {
      let quale = -1, d = 1.5;
      cima.macchie.forEach((m, i) => {
        const b = bbSec[i];
        if (Math.max(b.x0 - p.x, p.x - b.x1, b.y0 - p.y, p.y - b.y1) > d) return;
        const v = pointInPolygon(p, m) ? 0 : distanceToBoundary(p, m);
        if (v < d) { d = v; quale = i; }
      });
      return quale;
    };
    /** I tratti di una strada fuori da tutte le `forme`: dove il filo resterebbe a vista. */
    const aVista = (strada: Polyline, forme: Polyline[]) => {
      const bb = forme.map(ingombro), tratti: Array<[Point, Point]> = [];
      let capo: Point | null = null, ultimo: Point | null = null;
      const coperto = (p: Point) => forme.some((m, i) => p.x >= bb[i].x0 && p.x <= bb[i].x1 && p.y >= bb[i].y0 && p.y <= bb[i].y1 && pointInPolygon(p, m));
      for (let s = 1; s < strada.length; s++) {
        const a = strada[s - 1], b = strada[s], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.25));
        for (let j = 0; j < n; j++) {
          const p = { x: a.x + ((b.x - a.x) * (j + 0.5)) / n, y: a.y + ((b.y - a.y) * (j + 0.5)) / n };
          if (coperto(p)) { if (capo && ultimo) tratti.push([capo, ultimo]); capo = null; } else { capo ??= p; ultimo = p; }
        }
      }
      if (capo && ultimo) tratti.push([capo, ultimo]);
      return tratti;
    };
    const dalBordo = Math.max(...livelli.map((l) => sfrangiaturaDentro(l.par))) + 0.3;
    const conFilo = cima.macchie.slice(), uniti = new Set<string>();
    let sec = ordineEPonti(conFilo, pianiSotto(cima.macchie).fine, cima.par);
    // (ogni ponte nuovo cambia l'ordine del livello più alto, e con lui gli altri ponti: pochi giri, si ferma quando non ne servono più)
    for (let giro = 0; giro < 3; giro++) {
      const { piani, fine } = pianiSotto(sec.forme);
      let nuovi = 0, dabbasso: Polyline[] = [];
      for (const { piano: pri, scure } of piani) {
        const prova = new SottoIlSecondo(scure, dalBordo, Math.max(par.secondoVista, par.ponti + 2), dabbasso);
        for (const ordine of pri.ordini) for (let k = 1; k < ordine.length; k++) {
          const strada = prova.strada(pri.forme[ordine[k - 1]], pri.forme[ordine[k]], ordine.slice(k + 1).map((q) => pri.forme[q]), ordine.slice(0, k).map((q) => pri.forme[q]));
          if (!strada || !prova.aVista) continue;
          for (const [da, a] of aVista(strada, [...scure, ...pri.forme])) {
            const i = accanto(da), j = accanto(a), chiave = `${Math.min(i, j)}-${Math.max(i, j)}`;
            if (i < 0 || j < 0 || i === j || uniti.has(chiave) || distanzaFra(cima.macchie[i], cima.macchie[j]) > par.ponti) continue;
            uniti.add(chiave);
            conFilo[i] = conPonte(conFilo[j], conFilo[i], par.pontiLarghezza).forma;
            nuovi++;
          }
        }
        dabbasso = [...dabbasso, ...pri.forme];
      }
      if (!nuovi) break;
      sec = ordineEPonti(conFilo, fine, cima.par);
    }
    ponti += uniti.size;
    return sec;
  };

  if (cima) {
    const pianoCima = sottoLaCima.length && par.ponti > 0 ? pontiDellaCima() : undefined;
    const cascata = aCascata(pianoCima?.forme ?? cima.macchie);
    let dabbasso: Polyline[] = [];
    cascata.forEach((l, n) => {
      const sopra = unoPerLivello([...cascata.slice(n + 1), cima]);
      unLivello(l.fermate, l.strato, l.passata, l.scure, sopra, dabbasso, l.par);
      dabbasso = [...dabbasso, ...l.fermate];
    });
    unLivello(cima.macchie, cima.strato, cima.passata, [], [], dabbasso, cima.par, pianoCima);
  }
  sottoIlSecondo.giro = giroDelRifilo(passatiAVista);

  // 5. LA BASE SOTTO LE MACCHIE A DUE PASSAGGI (Lorenzo, 2026-10-29: «dove vi sono le macchie i passaggi rimangono a 2
  //    per non sovrapporre troppo filo»): le barrette che vanno e tornano più volte, dentro le macchie (coi ponti) una
  //    sola andata e ritorno. La base resta intera, e comincia e finisce dove prima.
  const baseCucita = par.conBase ? dueSottoLeMacchie(baseLinee, formeTutte, puntePer) : [];

  const tutti = (tipo: 'raso' | 'sopra') => livello(stop.filter((st) => st.tipo === tipo).flatMap((st) => st.livello.tratti));
  return {
    base: livello(baseCucita), stop, raso: tutti('raso'), sopra: tutti('sopra'), zone: ordiniTutti, vista, forme: formeTutte, ordine: ordiniTutti.flat(), ponti,
    saltiFra, saltiDentro, tolto, passaggiScoperti,
    spezzature: { pieghe, punti: stop.filter((s) => s.tipo === 'raso').reduce((n, s) => n + s.livello.tratti.reduce((m, t) => m + t.slice(1).filter((q, k) => Math.hypot(q.x - t[k].x, q.y - t[k].y) < RASO_PUNTO_MIN).length, 0), 0) },
    sottoIlSecondo, buchi, tempoMs: Date.now() - t0,
  };
}

// ---------------------------------------------------------------------------------------------------
// IL PUNTO SOPRA CHE SI MUOVE COME LA BASE (Lorenzo, 2026-10-28). Il ridisegno non era il punto vero: *«il punto sopra
// non sta davvero replicando la base come dovrebbe»*; e poi *«non è necessaria la copia esatta… può lavorare andata e
// ritorno, ma deve lavorare sempre con l'idea che il punto deve assomigliare alla base più per movimento che nella
// precisione. Ovviamente niente 4 passaggi, solo andata e ritorno»*. Il punto sopra sono i pezzi della base dentro la
// macchia, nell'ordine della base (le colonne da sinistra a destra); dove la base va e torna più volte sullo stesso
// tratto (le barrette a 4 passaggi), una sola andata e ritorno. Da un pezzo al successivo il filo corre sulle linee
// della base dentro la macchia (*«dentro la macchia deve essere tutto nascosto a costo di passare due volte sullo
// stesso punto»*): la rete delle linee, spezzate dove si incrociano; un tratto alla prima o seconda passata costa la
// sua lunghezza, alla terza molto di più. Mai un salto dentro la macchia, se le linee si raggiungono.

/** La volta dritta fra due gruppi di linee che non si toccano: al più tanti mm, e costa tanto al millimetro. */
const VOLTA_SOPRA_MAX = 6;
const K_VOLTA_SOPRA = 40;
/** Una passata in più oltre la seconda su un tratto costa tanto al millimetro. */
const K_TERZA_PASSATA = 20;
/** Col ponte, il punto dalla fine della macchia prima all'inizio di questa: al più tanti mm. */
const PONTE_SOPRA = 2.5;
/** All'ingresso e all'uscita, dal nodo delle linee al bordo verso l'altra macchia: un punto di al più tanti mm. */
const AL_BORDO = 4;

/** Il punto della macchia più vicino a `p`, un quarto di millimetro dentro. */
function bordoVicino(macchia: Polyline, p: Point): Point {
  let best = macchia[0], bd = Infinity;
  for (let i = 0, k = macchia.length - 1; i < macchia.length; k = i++) {
    const a = macchia[k], b = macchia[i], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)), q = { x: a.x + dx * t, y: a.y + dy * t };
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = q; }
  }
  if (pointInPolygon(p, macchia)) return p;
  const l = bd || 1, dentro = { x: best.x + ((best.x - p.x) / l) * 0.25, y: best.y + ((best.y - p.y) / l) * 0.25 };
  return pointInPolygon(dentro, macchia) ? dentro : best;
}
/** Un punto della strada sulle linee non più lungo di tanto, mm. */
const PASSO_STRADA = 3.5;

/** Dove la linea va e torna più volte sullo stesso tratto (a, b, a, b, …), una sola andata e ritorno. */
function unaAndataERitorno(l: Polyline): Polyline {
  const out = l.slice();
  const ug = (p: Point, q: Point) => Math.abs(p.x - q.x) < 1e-4 && Math.abs(p.y - q.y) < 1e-4;
  for (let i = 0; i + 3 < out.length;) {
    if (ug(out[i], out[i + 2]) && ug(out[i + 1], out[i + 3])) { out.splice(i + 1, 2); i = Math.max(0, i - 1); } else i++;
  }
  return out;
}

/**
 * I pezzi della base dentro la macchia, nell'ordine della base, con una sola andata e ritorno. `menoDi`: la macchia
 * dove entra il ponte (lì il punto sopra è di quella).
 */
function pezziDellaBase(base: Polyline[], macchia: Polyline, menoDi: Polyline | null = null): Polyline[] {
  const bb = ingombro(macchia), out: Polyline[] = [];
  for (const l of base) {
    let cur: Polyline | null = null;
    for (let k = 1; k < l.length; k++) {
      const a = l[k - 1], b = l[k];
      if (Math.max(a.x, b.x) < bb.x0 || Math.min(a.x, b.x) > bb.x1 || Math.max(a.y, b.y) < bb.y0 || Math.min(a.y, b.y) > bb.y1) { cur = null; continue; }
      const t0 = clipSegmentToPolygon(a, b, macchia);
      const t = menoDi ? t0.flatMap(([p, q]) => meno(p, q, menoDi)) : t0;
      for (const [p, q] of t) {
        const e = cur?.[cur.length - 1];
        if (cur && e && Math.hypot(e.x - p.x, e.y - p.y) < 1e-6) cur.push({ x: q.x, y: q.y });
        else { cur = [{ x: p.x, y: p.y }, { x: q.x, y: q.y }]; out.push(cur); }
      }
      if (!t.length || Math.hypot(t[t.length - 1][1].x - b.x, t[t.length - 1][1].y - b.y) > 1e-6) cur = null;
    }
  }
  // (una barretta che esce dalla macchia ci rientra nello stesso punto del bordo: i due pezzi sono uno)
  const uniti: Polyline[] = [];
  for (const l of out) {
    const u = uniti[uniti.length - 1];
    if (u && Math.hypot(u[u.length - 1].x - l[0].x, u[u.length - 1].y - l[0].y) < 1e-6) u.push(...l.slice(1));
    else uniti.push(l);
  }
  return uniti.map(unaAndataERitorno).filter((l) => l.length > 1);
}

/**
 * LA RETE DELLE LINEE della base dentro una macchia: ogni tratto una volta, spezzato dove ne incrocia un altro; per
 * ogni tratto quante volte è già cucito. `passa` conta una passata sui tratti di un segmento; `strada` cerca la via più
 * corta sulle linee, alla terza passata cara.
 */
class ReteDellaBase {
  readonly pos: Point[] = [];
  private readonly adj: number[][] = [];
  private readonly lati: Array<{ u: number; v: number; w: number; passi: number; k: number }> = [];
  private readonly nodi = new Map<string, number>();
  private readonly perSegmento = new Map<string, number[]>();

  constructor(pezzi: Polyline[], macchia?: Polyline) {
    type Seg = { a: Point; b: Point; chiave: string; tagli: Array<{ t: number; p: Point }> };
    const segs: Seg[] = [], visti = new Set<string>();
    for (const l of pezzi) for (let k = 1; k < l.length; k++) {
      const a = l[k - 1], b = l[k];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 1e-6) continue;
      const ch = this.chiaveSeg(a, b);
      if (visti.has(ch)) continue;
      visti.add(ch);
      segs.push({ a, b, chiave: ch, tagli: [{ t: 0, p: a }, { t: 1, p: b }] });
    }
    const G = 2, celle = new Map<number, number[]>();
    const cella = (gx: number, gy: number) => gx * 100003 + gy;
    segs.forEach((s, i) => {
      for (let gx = Math.floor(Math.min(s.a.x, s.b.x) / G); gx <= Math.floor(Math.max(s.a.x, s.b.x) / G); gx++)
        for (let gy = Math.floor(Math.min(s.a.y, s.b.y) / G); gy <= Math.floor(Math.max(s.a.y, s.b.y) / G); gy++) {
          const c = celle.get(cella(gx, gy));
          if (c) c.push(i); else celle.set(cella(gx, gy), [i]);
        }
    });
    const fatte = new Set<number>();
    for (const c of celle.values()) for (let x = 0; x < c.length; x++) for (let y = x + 1; y < c.length; y++) {
      const i = c[x], j = c[y], kk = i * segs.length + j;
      if (fatte.has(kk)) continue;
      fatte.add(kk);
      const t = incrocio(segs[i].a, segs[i].b, segs[j].a, segs[j].b), u = incrocio(segs[j].a, segs[j].b, segs[i].a, segs[i].b);
      if (t === null || u === null) continue;
      const p = { x: segs[i].a.x + (segs[i].b.x - segs[i].a.x) * t, y: segs[i].a.y + (segs[i].b.y - segs[i].a.y) * t };
      segs[i].tagli.push({ t, p }); segs[j].tagli.push({ t: u, p });
    }
    for (const s of segs) {
      s.tagli.sort((x, y) => x.t - y.t);
      const ids: number[] = [];
      for (let k = 1; k < s.tagli.length; k++) {
        const u = this.nodo(s.tagli[k - 1].p), v = this.nodo(s.tagli[k].p);
        if (u === v) continue;
        ids.push(this.lati.length);
        this.adj[u].push(this.lati.length); this.adj[v].push(this.lati.length);
        this.lati.push({ u, v, w: Math.hypot(s.tagli[k].p.x - s.tagli[k - 1].p.x, s.tagli[k].p.y - s.tagli[k - 1].p.y), passi: 0, k: 1 });
      }
      this.perSegmento.set(s.chiave, ids);
    }
    // fra due gruppi di linee che non si toccano (dove la macchia si stringe), una volta corta dritta: fuori dal disegno,
    // costa `K_VOLTA_SOPRA` al millimetro, ma è meglio di un salto
    if (macchia) {
      const g = this.gruppi(), GV = VOLTA_SOPRA_MAX, griglia = new Map<number, number[]>();
      const cv = (x: number, y: number) => Math.floor(x / GV) * 100003 + Math.floor(y / GV);
      this.pos.forEach((p, n) => { const k = cv(p.x, p.y), c = griglia.get(k); if (c) c.push(n); else griglia.set(k, [n]); });
      const quanti = this.pos.length;
      for (let n = 0; n < quanti; n++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
        for (const m of griglia.get(cv(this.pos[n].x + dx * GV, this.pos[n].y + dy * GV)) ?? []) {
          if (m <= n || g[m] === g[n]) continue;
          const d = Math.hypot(this.pos[m].x - this.pos[n].x, this.pos[m].y - this.pos[n].y);
          if (d > VOLTA_SOPRA_MAX || !cordaDentro(this.pos[n], this.pos[m], macchia)) continue;
          this.adj[n].push(this.lati.length); this.adj[m].push(this.lati.length);
          this.lati.push({ u: n, v: m, w: d, passi: 0, k: K_VOLTA_SOPRA });
        }
    }
  }

  private chiave(p: Point) { return `${Math.round(p.x * 1e3)},${Math.round(p.y * 1e3)}`; }
  private chiaveSeg(a: Point, b: Point) { const x = this.chiave(a), y = this.chiave(b); return x < y ? `${x}|${y}` : `${y}|${x}`; }
  private nodo(p: Point) {
    const k = this.chiave(p);
    let n = this.nodi.get(k);
    if (n === undefined) { n = this.pos.length; this.nodi.set(k, n); this.pos.push(p); this.adj.push([]); }
    return n;
  }
  trova(p: Point) { return this.nodi.get(this.chiave(p)); }
  /** Il gruppo di linee collegate di ogni nodo. */
  gruppi(): number[] {
    const g = new Array<number>(this.pos.length).fill(-1);
    let c = 0;
    for (let s = 0; s < this.pos.length; s++) {
      if (g[s] >= 0) continue;
      const st = [s]; g[s] = c;
      while (st.length) { const u = st.pop()!; for (const e of this.adj[u]) { const L = this.lati[e], w = L.u === u ? L.v : L.u; if (g[w] < 0) { g[w] = c; st.push(w); } } }
      c++;
    }
    return g;
  }
  /** Il nodo più vicino a un punto. */
  vicino(p: Point) { let b = 0, bd = Infinity; this.pos.forEach((q, n) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = n; } }); return b; }
  /** Una passata su una linea (i suoi segmenti in fila). */
  passa(l: Polyline) { for (let k = 1; k < l.length; k++) for (const e of this.perSegmento.get(this.chiaveSeg(l[k - 1], l[k])) ?? []) this.lati[e].passi++; }

  private dist = new Float64Array(0);
  private prev = new Int32Array(0);
  private da = -1;
  /** I nodi di un pezzo (i suoi vertici e gli incroci lungo i suoi segmenti). */
  nodiDi(l: Polyline): Set<number> {
    const out = new Set<number>();
    for (let k = 1; k < l.length; k++) for (const e of this.perSegmento.get(this.chiaveSeg(l[k - 1], l[k])) ?? []) { out.add(this.lati[e].u); out.add(this.lati[e].v); }
    return out;
  }
  /** Il costo della strada più corta sulle linee da `cerca(a)` al nodo `b` (Infinity se non c'è). */
  costo(b: number): number { return this.dist[b]; }
  /** La strada più corta sulle linee da `a` a `b` (nodi): la terza passata su un tratto costa `K_TERZA_PASSATA`. */
  strada(a: number, b: number): Polyline | null { this.cerca(a, b); return this.prendi(b); }
  /** Le strade più corte da `a` (fino a `b`, se dato). */
  cerca(a: number, b = -1): void {
    const N = this.pos.length, dist = (this.dist = new Float64Array(N).fill(Infinity)), prev = (this.prev = new Int32Array(N).fill(-1));
    this.da = a;
    const coda: Array<[number, number]> = [[0, a]];
    const su = (i: number) => { while (i > 0) { const q = (i - 1) >> 1; if (coda[q][0] <= coda[i][0]) break; [coda[q], coda[i]] = [coda[i], coda[q]]; i = q; } };
    const giu = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < coda.length && coda[l][0] < coda[m][0]) m = l; if (r < coda.length && coda[r][0] < coda[m][0]) m = r; if (m === i) return; [coda[m], coda[i]] = [coda[i], coda[m]]; i = m; } };
    dist[a] = 0;
    while (coda.length) {
      const [du, u] = coda[0]; const ultimo = coda.pop()!; if (coda.length) { coda[0] = ultimo; giu(0); }
      if (du > dist[u]) continue;
      if (u === b) break;
      for (const e of this.adj[u]) {
        const L = this.lati[e], v = L.u === u ? L.v : L.u;
        const nd = du + L.w * (L.k > 1 ? L.k : L.passi >= 2 ? K_TERZA_PASSATA : 1);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = e; coda.push([nd, v]); su(coda.length - 1); }
      }
    }
  }
  /** La strada fino a `b` dopo `cerca` (le sue passate contate), coi soli aghi che servono. */
  prendi(b: number): Polyline | null {
    const a = this.da, dist = this.dist, prev = this.prev;
    if (dist[b] === Infinity) return null;
    const via: Polyline = [this.pos[b]];
    for (let v = b; v !== a;) { const L = this.lati[prev[v]]; L.passi++; v = L.u === v ? L.v : L.u; via.push(this.pos[v]); }
    via.reverse();
    // gli aghi: solo dove la strada gira (e almeno uno ogni `PASSO_STRADA`), non a ogni incrocio
    const aghi: Polyline = [via[0]];
    for (let k = 1; k < via.length - 1; k++) {
      const u = aghi[aghi.length - 1], p = via[k], n = via[k + 1];
      let g = Math.abs(Math.atan2(n.y - p.y, n.x - p.x) - Math.atan2(p.y - u.y, p.x - u.x)); if (g > Math.PI) g = 2 * Math.PI - g;
      if (g > (10 * Math.PI) / 180 || Math.hypot(n.x - u.x, n.y - u.y) > PASSO_STRADA) aghi.push(p);
    }
    if (via.length > 1) aghi.push(via[via.length - 1]);
    return aghi;
  }
}

/**
 * Il punto sopra di una macchia: i pezzi della base in fila, collegati sulle linee. `da`: dove si è (si entra dal bordo
 * più vicino, con un punto fino al nodo più vicino il cui salto è buono, e di lì sulle linee all'inizio); `verso`: dove
 * sta la macchia dopo (alla fine, sulle linee fino al nodo più vicino e un punto fino al bordo). Restituisce i tratti:
 * fra l'uno e l'altro un salto.
 */
function sopraComeLaBase(base: Polyline[], macchia: Polyline, da: Point | undefined, verso: Point | null, minimo: number,
  pezzoMinimo: number, buonSalto: (a: Point, b: Point) => boolean = () => true, menoDi: Polyline | null = null): { tratti: Polyline[]; tolto: number } {
  const pezzi = pezziDellaBase(base, macchia, menoDi).map((l) => {
    // (i capi tagliati sul bordo: un ultimo punto più corto del minimo non si cuce)
    const q = l.slice();
    if (q.length > 2 && Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y) < minimo) q.shift();
    if (q.length > 2 && Math.hypot(q[q.length - 1].x - q[q.length - 2].x, q[q.length - 1].y - q[q.length - 2].y) < minimo) q.pop();
    return q;
  }).filter((l) => l.length > 1);
  if (!pezzi.length) return { tratti: [], tolto: 0 };
  let rete = new ReteDellaBase(pezzi);
  // I PEZZI STACCATI: le barrette che entrano dal bordo mentre la loro colonna corre fuori dalla macchia non toccano
  // nessun'altra linea, e lì non c'è strada sulle linee. Un gruppo di linee collegate col filo (andata e ritorno) sotto
  // `pezzoMinimo` non si cuce; il gruppo più grande sempre.
  let tolto = 0;
  {
    const g = rete.gruppi(), filo = new Map<number, number>();
    for (const l of pezzi) { const c = g[rete.trova(l[0])!]; filo.set(c, (filo.get(c) ?? 0) + lunghezza(l)); }
    const grande = [...filo.entries()].reduce((m, e) => (e[1] > m[1] ? e : m))[0];
    const tieni = pezzi.filter((l) => { const c = g[rete.trova(l[0])!]; if (c === grande || filo.get(c)! >= pezzoMinimo) return true; tolto += lunghezza(l); return false; });
    if (tieni.length < pezzi.length) pezzi.splice(0, pezzi.length, ...tieni);
    rete = new ReteDellaBase(pezzi, macchia);
  }
  const tratti: Polyline[] = [];
  let qui: number | null = null;
  if (da) {
    const vicini = rete.pos.map((q, n) => [Math.hypot(q.x - da.x, q.y - da.y), n] as [number, number]).sort((a, b) => a[0] - b[0]).slice(0, 80);
    qui = (vicini.find(([, n]) => buonSalto(da, rete.pos[n])) ?? vicini[0])[1];
  }
  // L'ORDINE: quello della base, ma la base fa la colonna intera del pannello, e in una macchia a C passa dal lobo di
  // sopra a quello di sotto a ogni colonna. Allora il pezzo dopo è quello che costa meno raggiungere sulle linee, più
  // tre millimetri per ogni pezzo che scavalca nell'ordine della base; e mai prima di un pezzo che viene prima nella
  // base e che tocca (le barrette scavalcano la colonna a sinistra: si lavora sempre da sinistra a destra).
  const nodi = pezzi.map((l) => rete.nodiDi(l));
  const prima = pezzi.map((_, j) => pezzi.map((_, i) => i).filter((i) => i < j && [...nodi[i]].some((n) => nodi[j].has(n))));
  const fatti = new Array<boolean>(pezzi.length).fill(false);
  // (si entra dal punto del bordo più vicino a dove si è, poi un punto fino al nodo: il salto è lungo quanto la distanza
  // fra le due macchie)
  const dalBordo = da && qui !== null ? bordoVicino(macchia, da) : null;
  const primoPunto = dalBordo && qui !== null && Math.hypot(dalBordo.x - rete.pos[qui].x, dalBordo.y - rete.pos[qui].y) > 0.3
    && Math.hypot(dalBordo.x - rete.pos[qui].x, dalBordo.y - rete.pos[qui].y) <= AL_BORDO && cordaDentro(dalBordo, rete.pos[qui], macchia)
    && buonSalto(da!, dalBordo) ? dalBordo : null;
  let ingresso = true;
  for (let fatto = 0; fatto < pezzi.length; fatto++) {
    const restano = pezzi.map((_, i) => i).filter((i) => !fatti[i]);
    const pronti = restano.filter((i) => prima[i].every((q) => fatti[q]));
    if (qui !== null) rete.cerca(qui);
    let scelto = pronti[0], migliore = Infinity;
    for (const i of pronti) {
      const n = rete.trova(pezzi[i][0]);
      const c = (qui === null || n === undefined ? Infinity : rete.costo(n)) + 3 * restano.indexOf(i);
      if (c < migliore) { migliore = c; scelto = i; }
    }
    const l = pezzi[scelto], inizio = rete.trova(l[0]);
    const via = qui !== null && inizio !== undefined && migliore < Infinity ? (qui === inizio ? [rete.pos[qui]] : rete.prendi(inizio)) : null;
    if (via && !(ingresso && !da)) {
      if (ingresso) tratti.push([...(primoPunto ? [primoPunto] : []), ...via, ...l.slice(1)]);
      else tratti[tratti.length - 1].push(...via.slice(1), ...l.slice(1));
    } else tratti.push(l.slice());
    ingresso = false;
    fatti[scelto] = true;
    rete.passa(l);
    qui = rete.trova(l[l.length - 1]) ?? null;
  }
  // L'USCITA (Lorenzo, 2026-10-28: «un passaggio che porta fino al limite della macchia verso la macchia successiva, che
  // può passare al bordo o ripassare sopra, va bene; ridurre la lunghezza dei salti è importante»): sulle linee fino al
  // nodo più vicino alla macchia dopo, e di lì un punto fino al bordo, dove la macchia dopo è più vicina
  if (verso && qui !== null) {
    const via = rete.strada(qui, rete.vicino(verso));
    if (via) {
      const ult = tratti[tratti.length - 1];
      ult.push(...via.slice(1));
      const fine = ult[ult.length - 1], d = Math.hypot(verso.x - fine.x, verso.y - fine.y);
      if (d > 0.3 && d <= AL_BORDO && cordaDentro(fine, verso, macchia)) ult.push(verso);
    }
  }
  // nessun punto più corto del minimo: si toglie l'ago, se il filo si sposta al più di mezzo minimo e resta dentro (gli
  // incroci fra barrette e zig-zag, i tagli sul bordo)
  return { tratti: tratti.map((t) => senzaPuntiCorti(t, minimo, macchia)), tolto };
}

/** Gli aghi che fanno un punto più corto del minimo, via: dove il filo si sposta al più di mezzo minimo e resta dentro. */
function senzaPuntiCorti(t: Polyline, minimo: number, macchia: Polyline): Polyline {
  const out: Polyline = [t[0]];
  for (let i = 1; i < t.length; i++) {
    const u = out[out.length - 1], q = t[i];
    if (Math.hypot(q.x - u.x, q.y - u.y) < 1e-6) continue;
    if (i < t.length - 1) {
      const n = t[i + 1];
      const corto = Math.hypot(q.x - u.x, q.y - u.y) < minimo || Math.hypot(n.x - q.x, n.y - q.y) < minimo;
      if (corto && distanzaSegmento(q, u, n) <= Math.max(0.3, minimo / 2) && cordaDentro(u, n, macchia)) continue;
    }
    out.push(q);
  }
  return out;
}

/**
 * Se un segmento tocca il contorno: i lati del contorno su una griglia di un millimetro, così si guardano solo quelli
 * vicini (ritagliare ogni segmento sulla macchia intera era metà del calcolo).
 */
function toccaIlBordo(poly: Polyline): (a: Point, b: Point, netto?: boolean) => boolean {
  const gia = bordiTenuti.get(poly);
  if (gia) return gia;
  const G = 1, lati = new Map<number, number[]>();
  const cella = (gx: number, gy: number) => gx * 100003 + gy;
  for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
    const a = poly[k], b = poly[i];
    for (let gx = Math.floor(Math.min(a.x, b.x) / G); gx <= Math.floor(Math.max(a.x, b.x) / G); gx++)
      for (let gy = Math.floor(Math.min(a.y, b.y) / G); gy <= Math.floor(Math.max(a.y, b.y) / G); gy++) {
        const c = lati.get(cella(gx, gy));
        if (c) c.push(k); else lati.set(cella(gx, gy), [k]);
      }
  }
  const o = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const f = (a: Point, b: Point, netto = false) => {
    for (let gx = Math.floor(Math.min(a.x, b.x) / G); gx <= Math.floor(Math.max(a.x, b.x) / G); gx++)
      for (let gy = Math.floor(Math.min(a.y, b.y) / G); gy <= Math.floor(Math.max(a.y, b.y) / G); gy++)
        for (const k of lati.get(cella(gx, gy)) ?? []) {
          const c = poly[k], d = poly[(k + 1) % poly.length];
          if (netto ? o(a, b, c) * o(a, b, d) < -1e-12 && o(c, d, a) * o(c, d, b) < -1e-12 : o(a, b, c) * o(a, b, d) <= 0 && o(c, d, a) * o(c, d, b) <= 0) return true;
        }
    return false;
  };
  bordiTenuti.set(poly, f);
  return f;
}
const bordiTenuti = new WeakMap<Polyline, (a: Point, b: Point, netto?: boolean) => boolean>();

/**
 * Se la corda a-b sta dentro la macchia, esatto: non attraversa il contorno e il suo mezzo è dentro (i capi possono
 * stare sul bordo). Campionarla non basta: certe macchie hanno sul bordo crepe strette due decimi e profonde un
 * millimetro.
 */
function cordaDentro(a: Point, b: Point, macchia: Polyline): boolean {
  if (toccaIlBordo(macchia)(a, b, true)) return false;
  // (e il mezzo e i quarti dentro: fra due capi sul bordo la corda può uscire senza attraversarlo)
  for (const t of [0.25, 0.5, 0.75]) {
    const m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (!pointInPolygon(m, macchia) && distanceToBoundary(m, macchia) >= 0.02) return false;
  }
  return true;
}

/** Dove il segmento a-b incrocia c-d (fra i capi, esclusi): il parametro su a-b, o null. */
function incrocio(a: Point, b: Point, c: Point, d: Point): number | null {
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6 ? t : null;
}

// ---------------------------------------------------------------------------------------------------
// Il contratto del motore (K1b): avvolge `costruisciMacchie`, senza cambiare niente.
import { refertoDaStrati } from '@rg/core';
import type { Ingresso, Motore } from '@rg/cervello';
import type { ExportLayer as StratoEsportato } from '@rg/core';

/** Una macchia da far riempire a Stilista: il contorno e, sul contorno, l'ingresso e l'uscita. */
export type MacchiaPerStilista = { contorno: Polyline; inizio: Point; fine: Point };

/** Il punto del contorno chiuso `c` più vicino a `p`. */
function sulContorno(p: Point, c: Polyline): Point {
  let best = c[0], d2 = Infinity;
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length];
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    const q = { x: a.x + dx * t, y: a.y + dy * t }, e = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (e < d2) { d2 = e; best = q; }
  }
  return best;
}

/**
 * I tagli di uno stop: per ogni tratto, se prima di lui il filo si taglia (`ExportLayer.trims`). Si taglia dove il salto
 * dal tratto prima è più lungo di `oltre` mm; il primo tratto no (lo stop comincia col suo cambio ago). 0 = mai.
 */
export function tagliDeiSalti(tratti: Polyline[], oltre: number): boolean[] {
  return tratti.map((t, k) => {
    if (k === 0 || !(oltre > 0) || !t.length || !tratti[k - 1].length) return false;
    const a = tratti[k - 1][tratti[k - 1].length - 1], b = t[0];
    return Math.hypot(b.x - a.x, b.y - a.y) > oltre;
  });
}

/**
 * Gli strati per Stilista, ognuno diviso in un oggetto per ogni pezzo di filo fra un taglio e l'altro (`tagliDeiSalti`), nello
 * stesso ordine. I pezzi di uno strato portano lo stesso `filo`, e strati diversi un filo diverso: gli aghi restano quelli di
 * prima, uno per stop. I punti non cambiano, e i salti fino a `oltre` mm restano dentro l'oggetto.
 */
export function staccaAiTagli<S extends { nome?: string; polylines: Polyline[] }>(strati: S[], oltre: number): Array<S & { filo: string }> {
  return strati.flatMap((s, n) => {
    const tagli = tagliDeiSalti(s.polylines, oltre), pezzi: Polyline[][] = [[]];
    s.polylines.forEach((t, k) => { if (tagli[k]) pezzi.push([]); pezzi[pezzi.length - 1].push(t); });
    return pezzi.map((polylines, k) => ({ ...s, polylines, filo: `stop ${n + 1}`, ...(s.nome && pezzi.length > 1 ? { nome: `${s.nome}.${k + 1}` } : {}) }));
  });
}

/**
 * IL RASO FATTO DA STILISTA (2026-10-29, `rasoDiStilista`): per ogni stop del raso, le sue macchie nel loro ordine,
 * ognuna col contorno (coi ponti, se ci sono) e l'ingresso e l'uscita del nostro raso — il primo e l'ultimo punto
 * cucito di quella macchia — portati sul contorno: Stilista li segue solo lì (sapere/codice/stilista-ingresso-uscita.md).
 */
export function macchiePerStilista(r: RisultatoMacchie): Array<{ zona: number; strato: Strato; passata: Passata; macchie: MacchiaPerStilista[] }> {
  return r.stop.filter((st) => st.tipo === 'raso').map((st) => ({
    zona: st.zona,
    strato: st.strato,
    passata: st.passata,
    macchie: st.indici.flatMap((i, j) => {
      const capi = st.capi[j], c = r.forme[i];
      return capi ? [{ contorno: c, inizio: sulContorno(capi.inizio, c), fine: sulContorno(capi.fine, c) }] : [];
    }),
  }));
}

/** Oltre ai parametri: la sagoma del pannello, le macchie (i poligoni scelti dai ruoli dei colori) e il pattern della base. */
export interface IngressoMacchie extends Ingresso {
  pannello: Polyline;
  macchie: Polyline[];
  pattern: PatternConfig;
  /** Le macchie del secondo e del terzo livello, se ci sono. */
  secondo?: Polyline[];
  terzo?: Polyline[];
}

/** I tre stop come li esporta il tool: base, raso delle macchie, punto sopra (stessi id e colori di tool.ts). */
const STOP_MACCHIE = [
  { chiave: 'base', colore: '#8a6d4e' },
  { chiave: 'raso', colore: '#1f1a17' },
  { chiave: 'sopra', colore: '#c8952e' },
] as const;

export const motore: Motore<IngressoMacchie, ParametriMacchie> = {
  id: 'pattern-macchie',
  async genera(ingresso, params) {
    const r = costruisciMacchie(ingresso.pannello, ingresso.macchie, ingresso.pattern, params, ingresso.secondo, ingresso.terzo);
    const strati: StratoEsportato[] = STOP_MACCHIE.map((l) => ({ id: l.chiave, color: l.colore, polylines: r[l.chiave].tratti }));
    return { strati, avvisi: [], misure: refertoDaStrati(strati) };
  },
};

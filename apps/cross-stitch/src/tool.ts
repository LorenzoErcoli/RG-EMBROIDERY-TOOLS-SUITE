import '@rg/ui/rg.css';
import './cross-stitch.css';
import {
  type ExportLayer,
  buildSvg, dstFromExportLayers, conBusta, DST_FILE, readProjectMetadata, readDstMetadata, medianCutPalette, rgbToHex,
  parseDxfToContours, parseSvgToContours, applyRealWidth, type ImportResult,
} from '@rg/core';
import { topbar } from '@rg/ui/tools';
import { campoNumero } from '@rg/ui/anatomia';
import ICONS from '../../../packages/design-system/icons/rg-icons.svg?url';
import { hookPanZoom } from '@rg/ui/panzoom';
import { saveTextFile, saveBinaryFile, saveOutcomeMessage } from '@rg/ui/save';
import { collegaStilista, stratiCuciti, BOTTONE_PRENDI_STILISTA, BOTTONE_INVIA_STILISTA, type AggancioStilista } from '@rg/ui/stilista';
import {
  type Button, type CellEdit, type Cells, type GridSpec, type Leg, type Stitch, type Thread, type Tool,
  type Pixels, type BrushStitch, type KnitStitch, DEFAULT_GRID, applyEdits, brushArea, brushEdits, fillEdits, knitFromImage, gridForSize, refinePalette, paletteShares, DEFAULT_KNIT, cellIndex, cellsFromJson, cellsToJson, editsFor, fromThreadRoute, fromTwoColumnV, stitchLegs, halfEdits, isHalfStitch,
  resizeCells, pointInRow, segmentPoints, knitVertex, rowPitch, gridHeight, freePoint,
} from './model';
import {
  type RouteParams, type RouteResult, type RouteSeg, type SegKind, type StitchParams,
  DEFAULT_ROUTE, DEFAULT_STITCH, RETRACE_PRESETS, colorPolylines, colorPolylinesTrim, routeCells, straightHiddenRuns, type RetracePreset,
} from './routing';
import { autoRoles, cellMask, normalizeContours, reliefMask, subMask, type PieceShape, type ShapeRole } from './shape';
import { applyForced, entryRows, routeAll, routeModuleBands, stripRanges, type BandRoute, type ModulePath } from './strips';
import type { OrderInput, OrderResult } from './ordine';
import { bandsOf, cellStep, editsOnAllCopies, findModule, keepBandWhole, setBandJoin, moduleMarkAt, tileDiff, isBand, parseKnitModule, moduleFile, readModuleFile, type ModuleFile, moveBandBreak, moveShapeBand, toggleBandBreak, movePiece, piecesOf, resizeModule, seamShift, shiftModule, tileModule, type KnitModule } from './module';
import { DEFAULT_ZONES, inGroup, shiftGroup, snapToVGrid, type ZoneGroup } from './zones';
import { extractStamp, fitStamp, flipStamp, proposeColorMap, stampColors, stampEdits, type Stamp } from './stamp';
import { areaFromMm, clampArea, subGrid, type TestArea } from './area';
import { passesDi, larghezzaFilo, paramsRoute, modulePathOf, ingressoPassaggi, stratiCross, type StatoCross } from './motore';

// 0.4.0: un punto per colonna (la V dentro la sua cella). I progetti di prima si convertono.
const VERSION = '0.4.0';
/**
 * Il vecchio salvataggio automatico. Tolto su richiesta di Lorenzo (2026-09-24): «cancella sempre
 * tutto» a ogni aggiornamento della pagina; per riprendere un lavoro si ricarica il DST o l'SVG
 * esportato (sezione 06). La chiave serve solo a cancellare quello che era rimasto nel browser.
 */
const OLD_AUTOSAVE_KEY = 'rg-cross-stitch-autosave';

/** I fili di partenza: l'ordine è l'ordine degli aghi. */
const DEFAULT_THREADS: Thread[] = [{ hex: '#1a1a1a' }, { hex: '#b3261e' }];

/** Gli strumenti della barra di modifica. */
type Mode = 'pan' | 'paint' | 'fill' | 'erase' | 'select' | 'group' | 'cut' | 'image' | 'order' | 'reroute' | 'pick' | 'bands' | 'area' | 'stamp';

const MODE_HELP: Record<Mode, string> = {
  pan: 'Sposta: trascina per muovere la vista, rotella per ingrandire. Il ricamo non si tocca.',
  paint: 'Pennello: trascina per passare le V al filo scelto. Mette il punto scelto qui a fianco (V, croce, diagonale), anche dove c’era già un punto. Maiuscolo + trascina cancella.',
  fill: 'Riempi: un clic passa al filo scelto tutta la zona collegata dello stesso colore — per esempio l’interno di una lettera.',
  erase: 'Gomma: trascina per cancellare; lì non si cuce niente.',
  select: 'Modifica: trascina un riquadro intorno alle V; poi trascinalo dentro per spostare le V disegnate (la base resta dov’è), Alt + trascina per spostarne una copia, frecce per una V alla volta, Canc per cancellarle. Ctrl+C copia, Ctrl+X taglia, Ctrl+V incolla accanto: il pezzo incollato resta sospeso, lo trascini o lo sposti con le frecce, Invio (o un clic fuori) lo posa, Esc lo toglie. Con un modulo vale su tutte le copie come il pennello.',
  cut: 'Salti: clicca un passaggio e diventa un salto (la macchina taglia il filo); clicca un salto fatto a mano e torna passaggio. Si tolgono tutti in 04 Passaggi.',
  reroute: 'Ridisegna passaggio: clicca un passaggio per sceglierlo. Poi trascina i pallini pieni: il passaggio li segue mentre li sposti. Clic sulla linea del passaggio = un pallino nuovo lì (e lo trascini), doppio clic o clic destro su un pallino = lo togli. Nel modulo, il capo pieno sul bordo è il punto dove il filo passa da una copia all’altra: trascinalo su o giù e l’uscita dall’altro lato lo segue. Invio o Spazio = fatto, Esc = com’era prima, Canc = di nuovo automatico.',
  bands: 'Fasce: il filo scelto si cuce a fasce orizzontali, dall’alto, a serpentina lungo tutte le copie. Clic su una V del filo: la sua forma passa alla fascia sotto (Maiusc+clic: sopra). Clic su una riga vuota del filo: lì comincia una fascia nuova. Clic su un confine: lo togli. Trascina un confine per spostarlo. La linea a puntini è dove il tool divide da solo una fascia in andata e ritorno: un clic lì e la fascia resta una passata sola.',
  order: 'Ordine pezzi: clicca i pezzi del filo scelto nell’ordine in cui vuoi cucirli (il primo clic è il primo pezzo). Da quel momento, per quel filo, dentro ogni fascia vale il tuo ordine invece di quello del tool.',
  pick: 'Scegli modulo: sull’immagine intera trascina un riquadro intorno a un modulo (per una fascia: dalla prima all’ultima riga del disegno, largo una ripetizione). Il riquadro si aggancia alle V che trova; colonne e righe si correggono in «Griglia». Esc torna al pennello.',
  image: 'Sposta immagine: trascina l’immagine sotto la griglia finché il motivo cade giusto sulle V del modulo.',
  group: 'Gruppi: trascina un rettangolo, oppure clicca i punti di un contorno (Invio lo chiude, Backspace toglie l’ultimo punto, Esc annulla). I punti si agganciano alla griglia, fra una V e l’altra: ogni V resta tutta dentro o tutta fuori. Dentro ogni filo quella parte si cuce tutta insieme, nell’ordine della lista in 04 Passaggi. Clic sul bordo di un gruppo: lo selezioni e ne modifichi il contorno.',
  stamp: 'Timbro: il pezzo preso da un altro progetto segue il mouse; un clic lo posa (anche più volte). Frecce: lo spostano di una V; X: a specchio; Y: sottosopra; Invio: lo posa dov’è; Esc: finisci.',
  area: 'Blocchi: trascina un rettangolo, oppure clicca i punti di un contorno (Invio lo chiude, Backspace toglie l’ultimo punto, Esc annulla). I punti si agganciano alla griglia, fra una V e l’altra. Ogni blocco cuce tutti i fili prima del successivo, nell’ordine della lista in 04 Passaggi; la base resta un solo stop, prima. Clic sul bordo di un blocco: lo selezioni e ne modifichi il contorno.',
};

/** Come si disegna ogni tipo di passaggio nell'anteprima (colori dai token del DS). */
const SEG_STYLE: Record<Exclude<SegKind, 'stitch'>, string> = {
  visible: 'stroke:var(--rg-color-danger);stroke-width:2',
  retrace: 'stroke:var(--rg-color-warning);stroke-width:2',
  vertical: 'stroke:var(--rg-color-info);stroke-width:2',
  hidden: 'stroke:var(--rg-color-neutral-600);stroke-width:1;stroke-dasharray:3 2',
  jump: 'stroke:var(--rg-color-neutral-800);stroke-width:1.5;stroke-dasharray:4 3',
};
/** Il salto messo a mano: si distingue da quello automatico anche per il tratteggio. */
const CUT_STYLE = 'stroke:var(--rg-color-accent-blue);stroke-width:2;stroke-dasharray:6 3';

interface State {
  grid: GridSpec;
  cells: Cells;
  threads: Thread[];
  route: RouteParams;
  stitch: StitchParams;
  /** Il modulo che si ripete (module.ts): il ricamo è il modulo ripetuto. null = niente modulo. */
  module: KnitModule | null;
  /** I salti a mano: passaggi fra due vertici (riga, colonna del reticolo del disegno intero). */
  cuts: Array<[number, number, number, number]>;
  /**
   * I passaggi ridisegnati a mano sul ricamo (senza modulo ripetuto): il passaggio fra `from` e `to` passa
   * per i punti `via`, in ordine. Vertici (riga, colonna del reticolo del disegno intero), come i salti.
   */
  forced: Array<{ from: [number, number]; to: [number, number]; via: Array<[number, number]> }>;
  /** L'area di prova (area.ts): passaggi ed export solo lì, il disegno resta tutto. */
  area: TestArea | null;
  /**
   * I RITOCCHI (Lorenzo, 2026-11-27): le V cambiate fuori dal modulo, su una copia sola. Chiave riga × RK + colonna del
   * ricamo; null = lì niente V. Stanno sopra il modulo ripetuto (vince il ritocco anche se poi lì cambia il modulo).
   */
  retouch: Map<number, { stitch: Stitch; color: number } | null>;
}

/** Monta il tool "Cross-Stitch" dentro `root`. `backHref` = link di ritorno alla home suite. */
export function mountCrossStitch(root: HTMLElement, opts: { backHref?: string } = {}): void {
  root.innerHTML = `
  ${topbar('Punto croce', opts.backHref)}
  <div class="rg-workspace cs-workspace">
    <aside class="rg-workspace__panel">
      <!-- La testa (01-03) resta sempre aperta; corpo (04-05) e coda (06) si richiudono e si ricordano. -->
      <section class="rg-param-section" id="sec-immagine">
        <div class="rg-param-section__header"><span class="rg-param-section__index">01</span><h3 class="rg-param-section__title">Immagine</h3></div>
        <div class="rg-param-grid">
          <div class="rg-file-input rg-param-grid__wide">
            <label class="rg-file-input__control">
              <input type="file" id="imageInput" accept="image/*" />
              <span class="rg-button rg-button--primary">Carica immagine…</span>
            </label>
            <p class="rg-file-input__status" id="imageStatus" role="status">Nessuna immagine: la maglia si crea appena la carichi.</p>
          </div>
          <div class="rg-field rg-param-grid__wide">
            <span class="rg-field__label" id="lbl-kstitch">Punto</span>
            <div class="rg-segmented" id="knitStitchSel" role="group" aria-labelledby="lbl-kstitch">
              <button type="button" class="rg-segmented__item" data-kstitch="v">V</button>
              <button type="button" class="rg-segmented__item" data-kstitch="lambda">Λ</button>
              <button type="button" class="rg-segmented__item" data-kstitch="cross">Croce</button>
              <button type="button" class="rg-segmented__item" data-kstitch="down" aria-label="Diagonale discendente">«\\»</button>
              <button type="button" class="rg-segmented__item" data-kstitch="up" aria-label="Diagonale ascendente">«/»</button>
            </div>
          </div>
          <label class="rg-field"><span class="rg-field__label">Soglia del dettaglio</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="detailPct" type="text" inputmode="numeric" aria-describedby="h-soglia"><span>%</span></span>
            <span class="rg-field__help" id="h-soglia">Più bassa salva i tratti sottili</span></label>
          <div class="rg-cluster rg-param-grid__wide">
            <span class="rg-tooltip"><button type="button" id="knitBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-knit">Maglia dall’immagine</button><span class="rg-tooltip__text" role="tooltip" id="tip-knit">Il tool legge l’immagine e mette le V coi colori dei fili, su tutto il ricamo (senza modulo). I ritocchi a mano si perdono</span></span>
            <span class="rg-tooltip"><button type="button" id="knitMineBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-knitmine">Maglia coi miei colori</button><span class="rg-tooltip__text" role="tooltip" id="tip-knitmine">Rilegge l’immagine coi colori dei fili che hai scelto (col contagocce o a mano), senza ricalcolarli. Il fondo è il filo di base</span></span>
            <span class="rg-tooltip"><button type="button" id="editorBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-editor">Editor modulo</button><span class="rg-tooltip__text" role="tooltip" id="tip-editor">Una schermata per fare il modulo che si ripete: griglia, immagine sotto, disegno</span></span>
            <span class="rg-tooltip"><button type="button" id="cropBtn" class="rg-button rg-button--outline rg-button--small" aria-pressed="false" aria-describedby="tip-crop">Ritaglia</button><span class="rg-tooltip__text" role="tooltip" id="tip-crop">Trascina un rettangolo sul disegno: la maglia si rifà su quel pezzo</span></span>
            <button type="button" id="uncropBtn" class="rg-button rg-button--ghost rg-button--small">Immagine intera</button>
            <button type="button" id="removeImageBtn" class="rg-button rg-button--ghost rg-button--small">Togli</button>
          </div>
          <output class="rg-technical rg-param-grid__wide" id="moduleInfo" aria-live="polite" hidden></output>
          <div class="rg-param-grid rg-param-grid__wide" id="moduleBox" hidden>
            <div class="rg-cluster rg-param-grid__wide">
              <button type="button" id="moduleOffBtn" class="rg-button rg-button--ghost rg-button--small">Maglia normale dall'immagine</button>
            </div>
          </div>
          <div class="rg-file-input rg-param-grid__wide">
            <div class="rg-cluster">
              <label class="rg-file-input__control">
                <input type="file" id="moduleFileInput" accept=".json,.dst,.svg" />
                <span class="rg-button rg-button--outline rg-button--small">Carica modulo…</span>
              </label>
              <span class="rg-tooltip"><button type="button" id="moduleSaveBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-modsave" hidden>Salva modulo…</button><span class="rg-tooltip__text" role="tooltip" id="tip-modsave">Il modulo in un file a sé, coi suoi fili e la misura della cella: si carica in un altro pezzo</span></span>
            </div>
            <p class="rg-file-input__status" id="moduleFileStatus" role="status">Un modulo salvato (o un DST o SVG fatto qui con un modulo) si mette su questo pezzo: le misure e la forma restano.</p>
          </div>
          <details class="rg-disclosure rg-param-grid__wide">
            <summary class="rg-disclosure__trigger">Altro</summary>
            <div class="rg-disclosure__content rg-param-grid">
              <label class="rg-field"><span class="rg-field__label">Opacità sotto la griglia</span>
                <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="imageOpacity" type="text" inputmode="numeric" value="0"><span>%</span></span></label>
            </div>
          </details>
        </div>
      </section>

      <section class="rg-param-section" id="sec-misure">
        <div class="rg-param-section__header"><span class="rg-param-section__index">02</span><h3 class="rg-param-section__title">Misure del ricamo</h3></div>
        <div class="rg-param-grid">
          <div class="rg-file-input rg-param-grid__wide">
            <label class="rg-file-input__control">
              <input type="file" id="shapeInput" accept=".svg,.dxf" />
              <span class="rg-button rg-button--outline rg-button--small">Carica forma (DXF o SVG)…</span>
            </label>
            ${BOTTONE_PRENDI_STILISTA()}
            <p class="rg-file-input__status" id="shapeStatus" role="status">Nessuna forma: si ricama tutto il rettangolo.</p>
          </div>
          <div class="rg-param-grid rg-param-grid__wide" id="shapeBox" hidden>
            <label class="rg-field"><span class="rg-field__label">Larghezza reale</span>
              <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="shapeRealW" type="text" inputmode="decimal" value="0" aria-describedby="h-realw"><span>mm</span></span>
              <span class="rg-field__help" id="h-realw">0 = la misura letta dal file</span></label>
            <ul class="rg-color-map rg-param-grid__wide" id="shapeRoles"></ul>
            <div class="rg-cluster rg-param-grid__wide"><button type="button" id="shapeOffBtn" class="rg-button rg-button--ghost rg-button--small">Togli forma</button></div>
          </div>
          <div class="rg-field rg-param-grid__wide" id="patternPosBox" hidden>
            <span class="rg-field__label" id="lbl-ppos">Posizione del pattern</span>
            <div class="rg-cluster">
              <div class="rg-action-group" role="group" aria-labelledby="lbl-ppos">
                <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-pmove="left" aria-labelledby="tip-pm-left"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-indietro"></use></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-pm-left">A sinistra di una V</span></span>
                <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-pmove="right" aria-labelledby="tip-pm-right"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-avanti"></use></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-pm-right">A destra di una V</span></span>
                <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-pmove="up" aria-labelledby="tip-pm-up"><svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 20V5M6 11l6-6 6 6"/></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-pm-up">Su di una riga</span></span>
                <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-pmove="down" aria-labelledby="tip-pm-down"><svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 4v15M6 13l6 6 6-6"/></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-pm-down">Giù di una riga</span></span>
              </div>
              <span class="rg-tooltip"><button type="button" id="centerPatternBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-center">Centra</button><span class="rg-tooltip__text" role="tooltip" id="tip-center">Il centro del modulo al centro della forma (o del ricamo)</span></span>
            </div>
            <span class="rg-field__help" id="patternPosInfo">Sposta le copie del modulo sul pezzo, una V alla volta: il modulo non cambia.</span>
          </div>
          <div class="rg-param-grid rg-param-grid__wide" id="bandPosBox" hidden>
            ${campoNumero({ id: 'bandTop', etichetta: 'Margine sopra', unita: 'mm', valore: '', attributi: 'aria-describedby="h-bandpos"' })}
            ${campoNumero({ id: 'bandBottom', etichetta: 'Margine sotto', unita: 'mm', valore: '', attributi: 'aria-describedby="h-bandpos"' })}
            <span class="rg-field__help rg-param-grid__wide" id="h-bandpos">La base sopra e sotto la fascia, dal punto più alto e più basso della forma (o del ricamo). Scrivi un margine: l'altro segue. A righe intere</span>
          </div>
          <label class="rg-field"><span class="rg-field__label">Larghezza</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="sizeW" type="text" inputmode="decimal"><span>mm</span></span></label>
          <label class="rg-field"><span class="rg-field__label">Altezza</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="sizeH" type="text" inputmode="decimal"><span>mm</span></span></label>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="keepRatio" checked><span class="rg-toggle__track"></span><span>Altezza in proporzione (all’immagine o alla forma)</span>
          </label>
          <label class="rg-field"><span class="rg-field__label">Larghezza cella</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="cellW" type="text" inputmode="decimal"><span>mm</span></span></label>
          <label class="rg-field"><span class="rg-field__label">Altezza cella</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="cellH" type="text" inputmode="decimal"><span>mm</span></span></label>
          <label class="rg-field"><span class="rg-field__label">Sormonto righe</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="overlap" type="text" inputmode="numeric" aria-describedby="h-sorm"><span>%</span></span>
            <span class="rg-field__help" id="h-sorm">Solo in verticale: le V si infilano</span></label>
          <output class="rg-technical rg-param-grid__wide" id="formatInfo" aria-live="polite"></output>
        </div>
      </section>

      <!-- L'EDITOR DEL MODULO IN TRE PASSI (Lorenzo, 2026-11-24: «molto poco intuitivo come poter usare un'immagine di
           base, identificare il modulo e poi iniziare a disegnare»): rg-steps del DS, si apre da solo il passo da fare. -->
      <section class="rg-param-section" id="ed-percorso" hidden>
        <div class="rg-param-section__header"><span class="rg-param-section__index">01</span><h3 class="rg-param-section__title">Il modulo in tre passi</h3></div>
        <ol class="rg-steps">
          <li class="rg-step">
            <div class="rg-step__head">
              <button class="rg-step__toggle" type="button" aria-expanded="true" aria-controls="edStep1Body" id="edStep1Toggle" data-step="1">
                <span class="rg-step__num">1</span>
                <span class="rg-step__headline"><span class="rg-step__title">L'immagine sotto</span><span class="rg-step__meta" id="edStep1Meta"><span>nessuna</span></span></span>
                <span class="rg-step__aside" id="edStep1Aside"></span>
              </button>
            </div>
            <div class="rg-step__body" id="edStep1Body" role="region" aria-labelledby="edStep1Toggle">
              <div class="rg-param-grid">
                <p class="rg-field__help rg-param-grid__wide">La foto o il disegno da ricopiare: sta sotto le V come guida. Si può anche disegnare senza.</p>
                <div class="rg-cluster rg-param-grid__wide">
                  <button type="button" id="edLoadBtn" class="rg-button rg-button--primary rg-button--small">Carica immagine…</button>
                </div>
                <label class="rg-field"><span class="rg-field__label">Opacità immagine</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edOpacity" type="text" inputmode="numeric"><span>%</span></span></label>
              </div>
            </div>
          </li>
          <li class="rg-step">
            <div class="rg-step__head">
              <button class="rg-step__toggle" type="button" aria-expanded="false" aria-controls="edStep2Body" id="edStep2Toggle" data-step="2">
                <span class="rg-step__num">2</span>
                <span class="rg-step__headline"><span class="rg-step__title">Il modulo</span><span class="rg-step__meta" id="edStep2Meta"></span></span>
                <span class="rg-step__aside" id="edStep2Aside"></span>
              </button>
            </div>
            <div class="rg-step__body" id="edStep2Body" role="region" aria-labelledby="edStep2Toggle" hidden>
              <div class="rg-param-grid">
                <div class="rg-field rg-param-grid__wide">
                  <span class="rg-field__label" id="lbl-repeat">Il modulo si ripete</span>
                  <div class="rg-segmented" id="repeatSel" role="group" aria-labelledby="lbl-repeat">
                    <button type="button" class="rg-segmented__item" data-repeat="xy">In larghezza e in altezza</button>
                    <button type="button" class="rg-segmented__item" data-repeat="x">Solo in larghezza</button>
                  </div>
                  <span class="rg-field__help" id="h-repeat">Solo in larghezza: una fascia alta quanto il modulo; sopra e sotto c'è la base, e la fascia si mette all'altezza che vuoi sul pezzo</span>
                </div>
                <label class="rg-field"><span class="rg-field__label">Larghezza cella</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edCellW" type="text" inputmode="decimal"><span>mm</span></span></label>
                <label class="rg-field"><span class="rg-field__label">Altezza cella</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edCellH" type="text" inputmode="decimal"><span>mm</span></span></label>
                <label class="rg-field"><span class="rg-field__label">Sormonto righe</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edOverlap" type="text" inputmode="numeric"><span>%</span></span></label>
                <span></span>
                <p class="rg-field__help rg-param-grid__wide" id="edFindHelp">Sull'immagine: <b>Trova da solo</b>, oppure <b>Scegli sull'immagine</b> e trascina un riquadro intorno a una ripetizione (per una fascia: dalla prima all'ultima riga del disegno). Il riquadro si aggancia alle V.</p>
                <div class="rg-cluster rg-param-grid__wide">
                  <span class="rg-tooltip" id="edFindWrap" hidden><button type="button" id="edFindBtn" class="rg-button rg-button--primary rg-button--small" aria-describedby="tip-edfind">Trova da solo</button><span class="rg-tooltip__text" role="tooltip" id="tip-edfind">Il tool trova il motivo che si ripete e sistema griglia e immagine (qualche secondo). Il disegno non lo tocca: lo fai tu</span></span>
                  <button type="button" id="edPickBtn" class="rg-button rg-button--outline rg-button--small" hidden>Scegli sull'immagine</button>
                  <button type="button" id="edPaletteBtn" class="rg-button rg-button--ghost rg-button--small">Colori dall'immagine</button>
                </div>
                <output class="rg-technical rg-param-grid__wide" id="edImageInfo" aria-live="polite"></output>
                <label class="rg-field"><span class="rg-field__label">Colonne del modulo</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edCols" type="text" inputmode="numeric"><span>V</span></span></label>
                <label class="rg-field"><span class="rg-field__label">Righe del modulo</span>
                  <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edRows" type="text" inputmode="numeric"><span>V</span></span></label>
                <details class="rg-disclosure rg-param-grid__wide">
                  <summary class="rg-disclosure__trigger">Aggancio fine e grandezza</summary>
                  <div class="rg-disclosure__content rg-param-grid">
                    <span class="rg-field__help rg-param-grid__wide">L'immagine si aggancia alla griglia: quanti pixel è una V, e dove comincia il modulo. Si sposta anche trascinandola con «Sposta immagine».</span>
                    <label class="rg-field"><span class="rg-field__label">Una V nell'immagine</span>
                      <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edVpx" type="text" inputmode="decimal"><span>px</span></span></label>
                    <label class="rg-field"><span class="rg-field__label">Una riga nell'immagine</span>
                      <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edRowPx" type="text" inputmode="decimal"><span>px</span></span></label>
                    <label class="rg-field"><span class="rg-field__label">Inizio x</span>
                      <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edX" type="text" inputmode="decimal"><span>px</span></span></label>
                    <label class="rg-field"><span class="rg-field__label">Inizio y</span>
                      <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edY" type="text" inputmode="decimal"><span>px</span></span></label>
                    <label class="rg-field"><span class="rg-field__label">Ingrandisci</span>
                      <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="edScale" type="text" inputmode="decimal" value="100" aria-describedby="h-edscale"><span>%</span></span></label>
                    <div class="rg-field"><span class="rg-field__label">&nbsp;</span><button type="button" id="edScaleBtn" class="rg-button rg-button--outline rg-button--small">Applica</button></div>
                    <span class="rg-field__help rg-param-grid__wide" id="h-edscale">Celle, immagine e disegno insieme, coi passaggi: il ricamo cresce allo stesso modo (stesse copie). 100 = com’è; sotto 100 rimpicciolisce. Invio o Applica.</span>
                    <output class="rg-technical rg-param-grid__wide" id="edScaleInfo" aria-live="polite"></output>
                    ${campoNumero({ id: 'edModW', etichetta: 'Larghezza reale', unita: 'mm', valore: '', attributi: 'aria-describedby="h-edmodw"' })}
                    <div class="rg-field"><span class="rg-field__label">&nbsp;</span><span class="rg-cluster"><button type="button" id="edModWBtn" class="rg-button rg-button--outline rg-button--small">Misura il modulo</button><button type="button" id="edRegridBtn" class="rg-button rg-button--ghost rg-button--small">Rifai la griglia</button></span></div>
                    <span class="rg-field__help rg-param-grid__wide" id="h-edmodw">Quanto è largo il modulo vero (tutte le sue V in larghezza). <b>Misura il modulo</b>: le V prendono quella misura, alte in proporzione; disegno e passaggi restano. <b>Rifai la griglia</b>: le V restano come sono, il modulo diventa largo così con più V (alto come l'immagine): il disegno va rifatto sopra l'immagine (Annulla per tornare).</span>
                  </div>
                </details>
              </div>
            </div>
          </li>
          <li class="rg-step">
            <div class="rg-step__head">
              <button class="rg-step__toggle" type="button" aria-expanded="false" aria-controls="edStep3Body" id="edStep3Toggle" data-step="3">
                <span class="rg-step__num">3</span>
                <span class="rg-step__headline"><span class="rg-step__title">Disegna</span><span class="rg-step__meta" id="edStep3Meta"></span></span>
                <span class="rg-step__aside" id="edStep3Aside"></span>
              </button>
            </div>
            <div class="rg-step__body" id="edStep3Body" role="region" aria-labelledby="edStep3Toggle" hidden>
              <div class="rg-param-grid">
                <p class="rg-field__help rg-param-grid__wide">Scegli il filo (qui sotto, in «Fili», o nella barra) e disegna col <b>Pennello</b> sul modulo al centro: ogni V vale in tutte le copie. Rotella = ingrandisci, Spazio + trascina = sposta la vista. Finito: <b>Ripeti nel ricamo</b>, in alto a destra.</p>
                <div class="rg-cluster rg-param-grid__wide">
                  <button type="button" id="edDrawBtn" class="rg-button rg-button--primary rg-button--small">Pennello</button>
                  <button type="button" id="edSaveBtn" class="rg-button rg-button--outline rg-button--small">Salva modulo…</button>
                  <span class="rg-tooltip" id="edCopyWrap" hidden><button type="button" id="edCopyBtn" class="rg-button rg-button--ghost rg-button--small" aria-describedby="tip-edcopy">Ricopia il disegno</button><span class="rg-tooltip__text" role="tooltip" id="tip-edcopy">Riempie il modulo coi colori dell’immagine, V per V. Il disegno fatto a mano si perde</span></span>
                </div>
              </div>
            </div>
          </li>
        </ol>
      </section>

      <section class="rg-param-section" id="sec-fili">
        <div class="rg-param-section__header"><span class="rg-param-section__index">03</span><h3 class="rg-param-section__title">Fili</h3></div>
        <ul class="rg-color-map" id="threads"></ul>
        <div class="rg-param-grid">
          <div class="rg-cluster rg-param-grid__wide">
            <button type="button" id="addThread" class="rg-button rg-button--outline rg-button--small"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-aggiungi"></use></svg>Aggiungi filo</button>
            <button type="button" id="lightToDarkBtn" class="rg-button rg-button--ghost rg-button--small">Dal chiaro allo scuro</button>
            <button type="button" id="orderBtn" class="rg-button rg-button--ghost rg-button--small" aria-describedby="h-orderBtn">Ordine consigliato</button>
          </div>
          <span class="rg-field__help rg-param-grid__wide" id="h-orderBtn">Prova gli ordini dei fili: meno salti, chiaro sotto e scuro sopra. Propone, non cambia niente da solo</span>
          <div class="rg-stack rg-param-grid__wide" id="orderOut" aria-live="polite" hidden></div>
          <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">Filo di base</span>
            <select class="rg-select" id="baseSel" aria-describedby="h-base"></select>
            <span class="rg-field__help" id="h-base">Riempie tutta la griglia, sotto al disegno</span></label>
          <div class="rg-field rg-param-grid__wide" id="baseBox" hidden>
            <span class="rg-field__label" id="baseLabel">Punto della base</span>
            <div class="rg-segmented" id="baseStitchSel" role="group" aria-labelledby="baseLabel">
              <button type="button" class="rg-segmented__item" data-bstitch="v">V</button>
              <button type="button" class="rg-segmented__item" data-bstitch="lambda">Λ</button>
              <button type="button" class="rg-segmented__item" data-bstitch="cross">Croce</button>
              <button type="button" class="rg-segmented__item" data-bstitch="down" aria-label="Diagonale discendente">«\\»</button>
              <button type="button" class="rg-segmented__item" data-bstitch="up" aria-label="Diagonale ascendente">«/»</button>
            </div>
          </div>
        </div>
      </section>

      <details class="rg-param-section rg-disclosure" id="sec-passaggi" open>
        <summary class="rg-param-section__header rg-disclosure__trigger"><span class="rg-param-section__index">04</span><span class="rg-param-section__title">Passaggi</span></summary>
        <div class="rg-param-grid">
          <div class="rg-field rg-param-grid__wide">
            <span class="rg-field__label" id="lbl-order">Le passate</span>
            <div class="rg-segmented" id="passOrderSel" role="group" aria-labelledby="lbl-order">
              <button type="button" class="rg-segmented__item" data-order="auto">Automatico</button>
              <button type="button" class="rg-segmented__item" data-order="stitch">Tutte sulla stessa V</button>
              <button type="button" class="rg-segmented__item" data-order="row">Lungo la riga</button>
            </div>
            <span class="rg-field__help">Automatico: per ogni filo, sulla stessa V con passate dispari, lungo la riga con pari</span>
          </div>
          <div class="rg-field rg-param-grid__wide">
            <span class="rg-field__label" id="lbl-retrace">Per spostarsi</span>
            <div class="rg-segmented" id="retraceSel" role="group" aria-labelledby="lbl-retrace">
              <button type="button" class="rg-segmented__item" data-retrace="vista">Meno in vista</button>
              <button type="button" class="rg-segmented__item" data-retrace="equilibrio">Equilibrio</button>
              <button type="button" class="rg-segmented__item" data-retrace="ripassi">Meno ripassi</button>
            </div>
            <span class="rg-field__help">Meno ripassi sui propri punti costano più filo in vista sugli altri colori</span>
          </div>
          <div class="rg-field rg-param-grid__wide">
            <span class="rg-field__label" id="lbl-top">Gamba sopra nella croce</span>
            <div class="rg-segmented" id="topLegSel" role="group" aria-labelledby="lbl-top">
              <button type="button" class="rg-segmented__item" data-leg="down">«\\»</button>
              <button type="button" class="rg-segmented__item" data-leg="up">«/»</button>
            </div>
          </div>
          <label class="rg-field"><span class="rg-field__label">Salta oltre</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="jumpMm" type="text" inputmode="numeric" aria-describedby="h-jump"><span>mm</span></span>
            <span class="rg-field__help" id="h-jump">Oltre, salto con taglio</span></label>
          <label class="rg-field"><span class="rg-field__label">Strisce</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="stripRows" type="text" inputmode="numeric" aria-describedby="h-stripRows"><span>righe</span></span>
            <span class="rg-field__help" id="h-stripRows">Ogni striscia: i suoi colori, poi la dopo. 0 = tutto insieme</span></label>
          <label class="rg-field"><span class="rg-field__label">Ritiro fra strisce</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="stripShift" type="text" inputmode="decimal" aria-describedby="h-stripShift"><span>mm</span></span>
            <span class="rg-field__help" id="h-stripShift">Sposta ogni striscia nel file: + allontana, − avvicina</span></label>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="noVisible" checked aria-describedby="h-noVisible"><span class="rg-toggle__track"></span><span>Mai passaggi in vista</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-noVisible">Il filo passa solo nascosto: sotto i punti ancora da cucire, suoi o dei fili che vengono dopo. Dove non si può, salto col taglio. Spento: un passaggio in vista se costa meno del salto</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="shortJumps" checked aria-describedby="h-shortJumps"><span class="rg-toggle__track"></span><span>Salti corti</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-shortJumps">Nel modulo: ogni blocco entra vicino a dove è finito quello prima ed esce, con un passaggio nascosto, vicino al blocco dopo. Salti più corti, qualche ripasso in più</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="backward" checked aria-describedby="h-backward"><span class="rg-toggle__track"></span><span>Prima il passaggio, poi le V</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-backward">Il percorso si cerca anche dalla fine: dove il filo deve passare, ci passa prima, sotto le V che cuce dopo, invece di tornare in verticale sopra le V già fatte. Più filo nascosto sotto, meno passaggi che si vedono accanto alle V. Con «Mai passaggi in vista»</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="baseWhole" checked aria-describedby="h-baseWhole"><span class="rg-toggle__track"></span><span>Base in un solo stop</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-baseWhole">A strisce: la base intera per prima, poi le strisce degli altri fili. Spento: una base per striscia</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="trimJumps" checked aria-describedby="h-trimJumps"><span class="rg-toggle__track"></span><span>Taglio a ogni salto</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-trimJumps">Nel DST ogni salto porta il taglio: nel programma di ricamo i pezzi arrivano separati. Spento: il taglio solo ai salti messi a mano</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="relocate" aria-describedby="h-relocate"><span class="rg-toggle__track"></span><span>Ottimizza l’ordine dei passaggi</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-relocate">Rilegge il percorso di ogni filo e cuce i pezzi lasciati indietro quando l’ago passa lì vicino, invece di tornarci con un giro lungo: meno filo di passaggio e meno punti. Il disegno non cambia. È lento (fino a mezzo minuto): accendilo prima di esportare</span>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="byBlocks" checked aria-describedby="h-blocks"><span class="rg-toggle__track"></span><span>Per blocchi di colore</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-blocks">Finisce ogni zona di un colore prima di passare alla successiva</span>
          <label class="rg-field"><span class="rg-field__label">Vuoto che separa</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="zoneGap" type="text" inputmode="decimal" aria-describedby="h-zoneGap"><span>mm</span></span>
            <span class="rg-field__help" id="h-zoneGap">Più alto, zone più grandi</span></label>
          <label class="rg-field"><span class="rg-field__label">Zona massima</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="zoneMax" type="text" inputmode="decimal" aria-describedby="h-zoneMax"><span>mm</span></span>
            <span class="rg-field__help" id="h-zoneMax">Oltre, la zona si divide</span></label>
          <div class="rg-field rg-param-grid__wide cs-cuts">
            <span class="rg-field__label" id="lbl-cuts">Salti a mano</span>
            <span class="rg-mono" id="cutCount" aria-labelledby="lbl-cuts">0</span>
            <span class="rg-field__help">Scegli «Salti» nella barra e clicca un passaggio: diventa salto. Riclicca per tornare indietro.</span>
            <button type="button" class="rg-button rg-button--small rg-button--ghost rg-button--danger" id="cutClear" disabled><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg>Togli tutti</button>
          </div>
          <div class="rg-field rg-param-grid__wide cs-groups" id="groupsBox">
            <span class="rg-field__label">Gruppi</span>
            <ul class="rg-list" id="groupList" aria-label="Gruppi"></ul>
            <div class="rg-empty" id="groupEmpty">Nessun gruppo. Scegli «Gruppi» nella barra e trascina un rettangolo sul disegno: quella parte si cuce tutta insieme.</div>
            <button type="button" class="rg-button rg-button--small rg-button--ghost rg-button--danger" id="groupClear"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg>Togli tutti</button>
          </div>
          <div class="rg-field rg-param-grid__wide cs-groups" id="areasBox">
            <span class="rg-field__label">Blocchi di ricamo</span>
            <ul class="rg-list" id="areaList" aria-label="Blocchi di ricamo"></ul>
            <div class="rg-empty" id="areaEmpty">Nessun blocco. Scegli «Blocchi» nella barra e trascina un rettangolo o clicca i punti di un contorno: ogni blocco cuce tutti i fili prima del successivo.</div>
            <button type="button" class="rg-button rg-button--small rg-button--ghost rg-button--danger" id="areaClear"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg>Togli tutti</button>
          </div>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="fixedDir"><span class="rg-toggle__track"></span><span>Direzione fissa («\\» dall’alto, «/» dal basso)</span>
          </label>
        </div>
      </details>

      <details class="rg-param-section rg-disclosure" id="sec-macchina">
        <summary class="rg-param-section__header rg-disclosure__trigger"><span class="rg-param-section__index">05</span><span class="rg-param-section__title">Macchina</span></summary>
        <div class="rg-param-grid">
          <label class="rg-field"><span class="rg-field__label">Punto massimo</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="maxStitch" type="text" inputmode="decimal" aria-describedby="h-max"><span>mm</span></span>
            <span class="rg-field__help" id="h-max">Oltre, la diagonale si spezza</span></label>
          <label class="rg-field"><span class="rg-field__label">Punto dei passaggi</span>
            <span class="rg-field-with-unit"><input class="rg-input rg-input--numeric" id="travelStitch" type="text" inputmode="decimal"><span>mm</span></span></label>
          <label class="rg-toggle rg-param-grid__wide">
            <input type="checkbox" id="straightHidden" aria-describedby="h-straightHidden"><span class="rg-toggle__track"></span><span>Passaggi nascosti dritti</span>
          </label>
          <span class="rg-field__help rg-param-grid__wide" id="h-straightHidden">I passaggi nascosti che corrono lungo una riga, invece dello zig zag sulle gambe delle V che li coprono, diventano una linea dritta a metà altezza, coi punti al centro di ogni V; la prima e l'ultima V restano a V, perché il passaggio non si veda dove esce. Cambia solo come sono cuciti, non il percorso</span>
        </div>
      </details>

      <details class="rg-param-section rg-disclosure" id="sec-carica">
        <summary class="rg-param-section__header rg-disclosure__trigger"><span class="rg-param-section__index">06</span><span class="rg-param-section__title">Carica parametri</span></summary>
        <div class="rg-param-grid">
          <div class="rg-file-input rg-param-grid__wide">
            <label class="rg-file-input__control">
              <input type="file" id="projectInput" accept=".dst,.svg,.json" />
              <span class="rg-button rg-button--outline">Carica DST o SVG…</span>
            </label>
            <p class="rg-file-input__status" id="projectStatus" role="status">Un file esportato da qui rimette valori e disegno.</p>
          </div>
          <div class="rg-file-input rg-param-grid__wide">
            <label class="rg-file-input__control">
              <input type="file" id="stampInput" accept=".dst,.svg" />
              <span class="rg-button rg-button--outline">Inserisci un pezzo da DST o SVG…</span>
            </label>
            <p class="rg-file-input__status" id="stampStatus" role="status">Da un altro progetto fatto qui: scegli la parte e posala sul disegno. Il progetto aperto resta.</p>
          </div>
        </div>
      </details>
    </aside>

    <div class="rg-workspace__stage">
      <header class="rg-workspace__stage-header">
        <h2 class="rg-h3" id="stageTitle" tabindex="-1">Disegno</h2>
        <div class="rg-cluster" id="stageActions">
          ${BOTTONE_INVIA_STILISTA()}
          <button id="exportDstBtn" class="rg-button rg-button--outline rg-button--small">Esporta DST</button>
          <button id="exportBtn" class="rg-button rg-button--primary rg-button--small">Esporta SVG</button>
        </div>
        <div class="rg-cluster" id="editorActions" hidden>
          <button type="button" id="editorCancelBtn" class="rg-button rg-button--ghost"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-indietro"></use></svg>Torna al ricamo</button>
          <span class="rg-tooltip rg-tooltip--below rg-tooltip--end"><button type="button" id="editorApplyBtn" class="rg-button rg-button--primary" aria-describedby="tip-apply">Ripeti nel ricamo</button><span class="rg-tooltip__text" role="tooltip" id="tip-apply">Il ricamo diventa il modulo ripetuto; i ritocchi fatti fuori dal modulo restano sopra («Ripristina» li toglie)</span></span>
        </div>
      </header>
      <div class="rg-toolbar cs-editbar" role="group" aria-label="Modifica del disegno">
        <div class="rg-cluster">
          <div class="rg-segmented" id="modeSel" role="group" aria-label="Strumento">
            <button type="button" class="rg-segmented__item" data-mode="pan" title="Sposta (H)">Sposta</button>
            <button type="button" class="rg-segmented__item" data-mode="paint" title="Pennello (B)">Pennello</button>
            <button type="button" class="rg-segmented__item" data-mode="fill" title="Riempi (F)">Riempi</button>
            <button type="button" class="rg-segmented__item" data-mode="erase" title="Gomma (E)">Gomma</button>
            <button type="button" class="rg-segmented__item" data-mode="select" title="Modifica: seleziona, sposta, copia e incolla (S)">Modifica</button>
            <button type="button" class="rg-segmented__item" data-mode="group" title="Gruppi (G)">Gruppi</button>
            <button type="button" class="rg-segmented__item" data-mode="area" title="Blocchi di ricamo (K)">Blocchi</button>
            <button type="button" class="rg-segmented__item" data-mode="cut" title="Salti (T)">Salti</button>
            <button type="button" class="rg-segmented__item" data-mode="pick" hidden>Scegli modulo</button>
            <button type="button" class="rg-segmented__item" data-mode="image" hidden>Sposta immagine</button>
            <button type="button" class="rg-segmented__item" data-mode="order" hidden>Ordine pezzi</button>
            <button type="button" class="rg-segmented__item" data-mode="bands" hidden>Fasce</button>
            <button type="button" class="rg-segmented__item" data-mode="reroute">Ridisegna passaggio</button>
            <button type="button" class="rg-segmented__item" data-mode="stamp" title="Timbro" hidden>Timbro</button>
          </div>
          <div class="cs-editbar__group" id="moduleEditGroup" role="group" aria-labelledby="eb-mod" hidden><span class="rg-label" id="eb-mod">Modulo</span>
            <div class="rg-segmented" id="moduleViewSel" role="group" aria-label="Vista">
              <button type="button" class="rg-segmented__item" data-view="ricamo" aria-pressed="true">Ricamo</button>
              <button type="button" class="rg-segmented__item" data-view="modulo" aria-pressed="false">Modulo</button>
            </div>
            <label class="rg-toggle">
              <input type="checkbox" id="editAllCopies" checked><span class="rg-toggle__track"></span><span>Su tutte le copie</span>
            </label>
            <span class="rg-tooltip rg-tooltip--below"><button type="button" id="retouchResetBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-retouch" disabled>Ripristina</button><span class="rg-tooltip__text" role="tooltip" id="tip-retouch">Con «Su tutte le copie» spento, quello che cambi sul ricamo è un ritocco: il modulo non cambia e il ritocco resta segnato. Col mouse qui sopra vedi dove sono; Ripristina li toglie (con Modifica e una selezione, solo lì).</span></span>
          </div>
          <div class="cs-editbar__group" id="moduleStartGroup" role="group" aria-labelledby="eb-start" hidden><span class="rg-label" id="eb-start">Inizio</span>
            <div class="rg-action-group" role="group" aria-label="Sposta l'inizio del modulo di una V">
              <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-shift="left" aria-labelledby="tip-sh-l"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-indietro"></use></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-sh-l">A sinistra</span></span>
              <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-shift="right" aria-labelledby="tip-sh-r"><svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-avanti"></use></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-sh-r">A destra</span></span>
              <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-shift="up" aria-labelledby="tip-sh-u"><svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 20V5M6 11l6-6 6 6"/></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-sh-u">Su</span></span>
              <span class="rg-tooltip rg-tooltip--below"><button type="button" class="rg-icon-button rg-icon-button--full" data-shift="down" aria-labelledby="tip-sh-d"><svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 4v15M6 13l6 6 6-6"/></svg></button><span class="rg-tooltip__text" role="tooltip" id="tip-sh-d">Giù</span></span>
            </div>
            <span class="rg-tooltip rg-tooltip--below rg-tooltip--end"><button type="button" id="seamBaseBtn" class="rg-button rg-button--outline rg-button--small" aria-describedby="tip-seam">Giunture sulla base</button><span class="rg-tooltip__text" role="tooltip" id="tip-seam">Sposta l'inizio perché i bordi del modulo cadano il più possibile sul colore di base</span></span>
          </div>
          <div class="cs-editbar__group" role="group" aria-labelledby="eb-area"><span class="rg-label" id="eb-area">Area</span>
            <span class="rg-tooltip rg-tooltip--below"><button type="button" id="areaBtn" class="rg-button rg-button--outline rg-button--small" aria-pressed="false" aria-describedby="tip-area">Area di prova</button><span class="rg-tooltip__text" role="tooltip" id="tip-area">Trascina un rettangolo: passaggi ed export solo lì, il disegno fuori resta</span></span>
            <button type="button" id="areaAllBtn" class="rg-button rg-button--ghost rg-button--small" hidden>Tutto il disegno</button>
          </div>
          <div class="cs-editbar__group" role="group" aria-labelledby="eb-pass"><span class="rg-label" id="eb-pass">Passaggi</span>
            <span class="rg-tooltip rg-tooltip--below"><label class="rg-toggle" aria-describedby="tip-novis"><input type="checkbox" id="noVisibleBar" checked><span class="rg-toggle__track"></span><span>Mai in vista</span></label><span class="rg-tooltip__text" role="tooltip" id="tip-novis">Il filo passa solo nascosto; dove non può, salta. Spento: passaggi in vista dove costano meno del salto</span></span>
          </div>
          <div class="cs-editbar__group" role="group" aria-labelledby="eb-gr"><span class="rg-label" id="eb-gr">Grandezza</span>
            <div class="rg-segmented" id="sizeSel">
              <button type="button" class="rg-segmented__item" data-size="1">1</button>
              <button type="button" class="rg-segmented__item" data-size="2">2</button>
              <button type="button" class="rg-segmented__item" data-size="4">4</button>
              <button type="button" class="rg-segmented__item" data-size="8">8</button>
            </div></div>
          <div class="cs-editbar__group" role="group" aria-labelledby="eb-pt"><span class="rg-label" id="eb-pt">Punto</span>
            <div class="rg-segmented" id="stitchSel">
              <button type="button" class="rg-segmented__item" data-stitch="v" title="V. Clic destro: Λ">V</button>
              <button type="button" class="rg-segmented__item" data-stitch="lambda" title="Λ, la V capovolta. Clic destro: V">Λ</button>
              <button type="button" class="rg-segmented__item" data-stitch="cross" title="Croce">Croce</button>
              <button type="button" class="rg-segmented__item" data-stitch="diag" title="Diagonale. Sinistro «\\», destro «/»">Diagonale</button>
            </div>
            <label class="rg-toggle" title="La V o la Λ spostata di mezza cella di lato, a cavallo di due celle: per rifinire i bordi ad angolo. I passaggi come per le altre V">
              <input type="checkbox" id="halfGrid"><span class="rg-toggle__track"></span><span>A metà griglia</span>
            </label></div>
          <div class="cs-editbar__group" role="group" aria-labelledby="eb-fi"><span class="rg-label" id="eb-fi">Filo</span>
            <div class="rg-segmented cs-swatch-seg" id="editThreads"></div></div>
          <div class="rg-action-group">
            <button type="button" id="undoBtn" class="rg-button rg-button--ghost rg-button--small" title="Annulla (Ctrl+Z)">Annulla</button>
            <button type="button" id="redoBtn" class="rg-button rg-button--ghost rg-button--small" title="Rifai (Ctrl+Y)">Rifai</button>
          </div>
          <div class="rg-action-group"><button type="button" id="clearBtn" class="rg-button rg-button--ghost rg-button--small">Svuota</button>
            <button type="button" id="bandsAutoBtn" class="rg-button rg-button--ghost rg-button--small" hidden>Fasce automatiche</button></div>
        </div>
        <div class="cs-editbar__group" role="group" aria-labelledby="eb-vista"><span class="rg-label" id="eb-vista">Vista</span>
          <label class="rg-toggle"><input type="checkbox" id="showGrid" checked><span class="rg-toggle__track"></span><span>Griglia</span></label>
          <label class="rg-toggle"><input type="checkbox" id="showPaths" checked><span class="rg-toggle__track"></span><span>Passaggi</span></label>
          <label class="rg-toggle"><input type="checkbox" id="showGuide" checked><span class="rg-toggle__track"></span><span>Immagine</span></label>
          <label class="rg-toggle" id="showNumsWrap" hidden><input type="checkbox" id="showNums"><span class="rg-toggle__track"></span><span>Numeri pezzi</span></label>
          <label class="rg-toggle"><input type="checkbox" id="showOrder"><span class="rg-toggle__track"></span><span>Ordine</span></label>
          <label class="rg-toggle" id="showRetouchWrap" hidden><input type="checkbox" id="showRetouch"><span class="rg-toggle__track"></span><span>Ritocchi</span></label>
          <span class="cs-scrub" id="orderScrub" hidden>
            <input type="range" class="cs-scrub__range" id="orderUpTo" min="0" max="1" step="1" value="1" aria-label="Mostra fino al punto" aria-describedby="orderNow">
            <output class="rg-mono cs-scrub__value" id="orderNow" for="orderUpTo">0 / 0</output>
            <span class="cs-order-legend" aria-hidden="true">prima<span class="cs-order-legend__steps"><i></i><i></i><i></i><i></i><i></i></span>dopo</span>
          </span>
        </div>
      </div>
      <div class="rg-workspace__canvas" id="canvas">
        <div class="rg-workspace__layer" id="layer" style="--rg-zoom:1;--rg-pan-x:0px;--rg-pan-y:0px"></div>
      </div>
      <footer class="rg-workspace__statusbar">
        <span class="cs-status"><span id="modeHelp" class="cs-status__help"></span><span id="status">Pronto</span></span>
        <span class="cs-legend" id="legend">
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${SEG_STYLE.visible}"/></svg>in vista</span>
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${SEG_STYLE.retrace}"/></svg>ripasso</span>
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${SEG_STYLE.vertical}"/></svg>vertice-vertice</span>
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${SEG_STYLE.hidden}"/></svg>nascosto</span>
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${SEG_STYLE.jump}"/></svg>salto</span>
          <span class="cs-legend__item"><svg viewBox="0 0 22 8"><line x1="1" y1="4" x2="21" y2="4" style="${CUT_STYLE}"/></svg>salto a mano</span>
        </span>
        <span class="cs-viewctl"><span id="zoom" class="rg-mono">zoom 100%</span><button type="button" id="fitBtn" class="rg-button rg-button--ghost rg-button--small">Adatta</button></span>
      </footer>
    </div>
  </div>`;

  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const num = (id: string) => $<HTMLInputElement>(id);
  /** Un numero scritto all'italiana (virgola) o col punto. NaN se non è un numero. */
  const parseNum = (v: string) => Number(String(v).trim().replace(',', '.'));
  const readNum = (id: string) => parseNum(num(id).value);
  /** Un numero da mostrare nei campi, con la virgola. */
  const fmtNum = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');

  // ---- stato ------------------------------------------------------------------
  const st: State = {
    grid: { ...DEFAULT_GRID },
    cells: new Map(),
    threads: DEFAULT_THREADS.map((t) => ({ ...t })),
    route: { ...DEFAULT_ROUTE, noVisible: true, shortJumps: true }, // mai passaggi in vista e salti corti: di base (Lorenzo, 2026-11-26)
    stitch: { ...DEFAULT_STITCH, straightHidden: true }, // i passaggi nascosti dritti: di base (Lorenzo, 2026-11-26)
    area: null,
    cuts: [],
    forced: [],
    module: null,
    retouch: new Map(),
  };
  let mode: Mode = 'paint';
  let brushSize = 1;
  let brushStitch: BrushStitch = 'v';
  let activeThread = 0;
  let showPaths = true;
  /** La vista dell'ordine: i punti dal primo (azzurro) all'ultimo (nero), fino a orderUpTo. */
  let showOrder = false;
  let orderUpTo = Infinity;
  let showGrid = true;
  /**
   * Il contorno delle zone ritoccate fuori dal modulo: fisso con Vista → Ritocchi (spento di partenza: Lorenzo, «non vedo
   * niente lo stesso»), o per un momento col mouse sopra «Ripristina».
   */
  let showRetouch = false;
  let peekRetouch = false;
  let image: { url: string; w: number; h: number; px: Pixels } | null = null;
  let imageOpacity = 0;
  /** Le misure del ricamo chieste (mm): la griglia se ne ricava. */
  let target = { w: st.grid.cols * st.grid.cellW, h: gridHeight(st.grid) };
  /** Vero finché il disegno è quello uscito dall'immagine: cambiando le misure si rifà. */
  let fromImage = false;
  /** L'immagine caricata sopra un disegno già fatto: solo riferimento, niente maglia né misure nuove. */
  let imageAsReference = false;
  /** Come si legge l'immagine: il punto e la soglia del dettaglio. */
  const knit = { ...DEFAULT_KNIT };
  /** L'immagine originale e il pezzo ritagliato (px dell'originale); null = tutta. */
  let source: { img: HTMLImageElement; name: string } | null = null;
  let crop: { x: number; y: number; w: number; h: number } | null = null;
  let cropping = false;
  let cropDrag: { a: { x: number; y: number }; b: { x: number; y: number } } | null = null;
  /** Il rettangolo di un gruppo che si sta tirando (modalità Gruppi). */
  let groupDrag: { a: { x: number; y: number }; b: { x: number; y: number } } | null = null;
  // SELEZIONA E SPOSTA (Lorenzo, 2026-11-27: «spostare in blocco un blocco di V disegnate… devo spostare più in alto un
  // blocco intero, lo seleziono e lo porto più in alto»): un riquadro di celle; trascinandolo dentro, le V disegnate
  // (non quelle della base) si spostano di celle intere
  let sel: { r0: number; c0: number; r1: number; c1: number } | null = null;
  let selDrag: { kind: 'new'; a: { x: number; y: number }; b: { x: number; y: number } } | { kind: 'move'; start: { r: number; c: number }; dr: number; dc: number } | { kind: 'float'; start: { r: number; c: number }; r0: number; c0: number } | null = null;
  // COPIA E INCOLLA (Lorenzo, 2026-11-27: «copiare parti e incollarle vicino, quando ci sono ripetizioni dentro al
  // modulo stesso»): le V copiate (posizioni rispetto all'angolo della selezione) e il pezzo incollato, sospeso finché
  // non si posa
  type Pezzo = { marks: Array<{ dr: number; dc: number; mark: { stitch: Stitch; color: number } }>; rows: number; cols: number };
  let clip: Pezzo | null = null;
  let floating: (Pezzo & { r0: number; c0: number }) | null = null;
  /** Il contorno che si sta disegnando a clic (Gruppi o Blocchi): i suoi punti in mm. */
  let polyDraft: { kind: 'group' | 'area'; pts: Array<{ x: number; y: number }> } | null = null;
  /** Con Gruppi o Blocchi, l'incrocio della griglia sotto il mouse: dove andrebbe il prossimo punto (snapZone). */
  let zoneHoverPt: { x: number; y: number } | null = null;
  /**
   * IL CONTORNO SELEZIONATO (Lorenzo, 2026-10-15: «introduci la possibilità di modificare i contorni dei gruppi e
   * dei blocchi se selezionati»): un clic sul bordo lo seleziona; i vertici si trascinano, il pallino a metà lato
   * aggiunge un vertice, il tasto destro su un vertice lo toglie, trascinando dentro si sposta tutto. Esc finisce.
   */
  let zoneSel: { kind: 'group' | 'area'; i: number } | null = null;
  let zoneEdit: { kind: 'group' | 'area'; i: number; v: number; from: { x: number; y: number }; orig: Array<{ x: number; y: number }> } | null = null;
  /** Il blocco sotto il mouse nella lista (-1 = nessuno). */
  let areaHover = -1;
  /** Si sta scegliendo l'area di prova (il prossimo trascinamento la disegna). */
  let areaPicking = false;
  let areaDrag: { a: { x: number; y: number }; b: { x: number; y: number } } | null = null;
  /** Dove stanno i passaggi calcolati: la griglia su cui sono fatti e lo spostamento per l'anteprima. */
  let routeGeom: { grid: GridSpec; dx: number; dy: number; i0: number; j0: number } = { grid: DEFAULT_GRID, dx: 0, dy: 0, i0: 0, j0: 0 };
  /** Il passaggio che si sta ridisegnando (vertici del modulo), e i suoi punti all'inizio (per Esc). */
  let reroute: { from: number; to: number; before: number[]; color?: number } | null = null;
  /** Il vertice del reticolo della vista più vicino a un punto (mm). */
  /**
   * Il pallino dove sta il mouse, libero (Lorenzo, 2026-11-26: «i passaggi sono pinnati e non posso spostarli dove
   * voglio»): non più il vertice più vicino, il punto stesso (model.ts, `freePoint`), nel reticolo dei passaggi.
   */
  function pinAt(p: { x: number; y: number }): number {
    return freePoint(routeGeom.grid, p.x - routeGeom.dx, p.y - routeGeom.dy);
  }
  type Forced = { from: number; to: number; via: number[] };
  /**
   * Dove si ridisegna un passaggio. Nell'editor: il modulo (vale in ogni copia; vertici del modulo). Fuori
   * (Lorenzo, 2026-10-13: «ridisegna passaggio anche nella modalità disegno normale e non solo nel
   * modulo»): il ricamo, vertici del disegno intero (riga × (2·colonne + 1) + colonna). `fromView` porta un
   * vertice del reticolo calcolato lì (-1 = fuori).
   */
  function rerouteSpace(): { list: Forced[]; fromView: (v: number) => number; save: (l: Forced[]) => void; outside: string } | null {
    if (editorOpen) {
      const m = st.module;
      if (!m) return null;
      return { list: m.forced ?? [], fromView: viewToMod, save: (l) => { m.forced = l; if (editorSnap) editorSnap.changed = true; }, outside: 'Il passaggio non è dentro il modulo al centro: cliccalo lì.' };
    }
    const Wf = 2 * st.grid.cols + 1, Wr = 2 * routeGeom.grid.cols + 1;
    const enc = ([i, j]: [number, number]) => i * Wf + j;
    const dec = (v: number): [number, number] => [Math.floor(v / Wf), v % Wf];
    return {
      list: st.forced.map((q) => ({ from: enc(q.from), to: enc(q.to), via: q.via.map(enc) })),
      fromView: (v) => (v < 0 ? -1 : (Math.floor(v / Wr) + routeGeom.i0) * Wf + (v % Wr) + routeGeom.j0),
      save: (l) => { st.forced = l.map((q) => ({ from: dec(q.from), to: dec(q.to), via: q.via.map(dec) })); },
      outside: 'Il passaggio non è dentro il ricamo.',
    };
  }
  /**
   * I PALLINI DEL PASSAGGIO che si ridisegna, in mm sulla tela: il capo di partenza, i punti da cui passa, il capo
   * d'arrivo (Lorenzo, 2026-11-25: «impossibile da usare, non si capisce come spostare… vorrei poter spostare i pallini
   * e vedere come si muove»). null = nessun passaggio scelto.
   */
  function rerouteHandles(): Array<{ x: number; y: number }> | null {
    const sp = rerouteSpace();
    if (!reroute || !sp) return null;
    const via = sp.list.find((q) => q.from === reroute!.from && q.to === reroute!.to)?.via ?? [];
    // il vertice nel reticolo dei passaggi calcolati (nell'editor la vista; fuori il disegno, meno l'area di prova)
    const Wf = 2 * st.grid.cols + 1, Wr = 2 * routeGeom.grid.cols + 1;
    const toRoute = (v: number) => (editorOpen ? modToView(v) : (Math.floor(v / Wf) - routeGeom.i0) * Wr + (v % Wf) - routeGeom.j0);
    const A = toRoute(reroute.from), B = toRoute(reroute.to);
    // le posizioni dai tratti di QUESTO passaggio (lo stesso vertice, toccato da un altro tratto, può stare altrove)
    const local = new Map<number, { x: number; y: number }>();
    if (result) for (const cr of result.colors) {
      const segs = cr.segs;
      for (let q = 0; q < segs.length; q++) {
        if (segs[q].kind === 'stitch' || segs[q].kind === 'jump' || segs[q].from !== A) continue;
        let e = q; while (e < segs.length && segs[e].kind !== 'stitch' && segs[e].kind !== 'jump') e++;
        if (segs[e - 1].to !== B) continue;
        if (q > 0 && segs[q - 1].to === A) local.set(A, segmentPoints(routeGeom.grid, segs[q - 1].from, A)[1]);
        for (let k = q; k < e; k++) if (!local.has(segs[k].to)) local.set(segs[k].to, segmentPoints(routeGeom.grid, segs[k].from, segs[k].to)[1]);
        break;
      }
      if (local.size) break;
    }
    return [reroute.from, ...via, reroute.to].map((v) => {
      const rv = toRoute(v), q = local.get(rv);
      return q ? { x: q.x + routeGeom.dx, y: q.y + routeGeom.dy } : pointOnRoute(rv);
    });
  }
  /**
   * DOVE PASSA IL FILO in un vertice (Lorenzo, 2026-11-25: «non capisco perché si pinna in dei punti ma il filo passa
   * in altri»): col sormonto lo stesso vertice sta sulla riga o in fondo alla V della riga sopra, secondo il tratto; il
   * pallino va dove l'anteprima disegna il filo che ci arriva. Un vertice che il percorso non tocca (ancora): la punta
   * della V a metà cella, l'angolo sugli angoli. mm sulla tela.
   */
  let routePoints: { res: RouteResult | null; map: Map<number, { x: number; y: number }> } = { res: null, map: new Map() };
  function pointOnRoute(v: number): { x: number; y: number } {
    const g = routeGeom.grid;
    if (result && routePoints.res !== result) {
      const map = new Map<number, { x: number; y: number }>();
      for (const cr of result.colors) for (const sg of cr.segs) if (sg.kind !== 'jump' && !map.has(sg.to)) map.set(sg.to, segmentPoints(g, sg.from, sg.to)[1]);
      routePoints = { res: result, map };
    }
    const q = (result ? routePoints.map.get(v) : undefined) ?? knitVertex(g, v);
    return { x: q.x + routeGeom.dx, y: q.y + routeGeom.dy };
  }
  /** Il pallino sotto il mouse (entro 9 px): l'indice fra i pallini, -1 = nessuno. */
  function handleAt(p: { x: number; y: number }): number {
    const hs = rerouteHandles();
    if (!hs) return -1;
    const { w } = sizeMm();
    const tol = 9 / (($('layer').querySelector('svg')!.getBoundingClientRect().width || 1) / (w + 2 * margin()));
    let best = -1, bd = tol;
    hs.forEach((q, k) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d <= bd) { bd = d; best = k; } });
    return best;
  }
  /** Il pallino che si trascina: il suo posto fra i punti da cui passa il passaggio. */
  let rerouteDrag: { k: number; join?: JoinDrag } | null = null;
  /**
   * PRENDI LA LINEA E TIRALA (Lorenzo, 2026-11-30: «ancora non riesco a modificarlo»): il clic che sceglie un passaggio
   * lo sceglie soltanto, e un passaggio automatico non ha pallini da trascinare; se il mouse, ancora premuto, si sposta
   * di qualche pixel, lì nasce un pallino e lo si trascina. Un clic fermo resta solo la scelta.
   */
  let rerouteGrab: { p: { x: number; y: number }; cx: number; cy: number } | null = null;
  /** Sposta (o mette) un punto del passaggio: si ricalcola subito, così il passaggio segue il pallino. */
  function setVia(edit: (via: number[]) => void): void {
    const sp = rerouteSpace();
    if (!sp || !reroute) return;
    const list = sp.list;
    let cur = list.find((q) => q.from === reroute!.from && q.to === reroute!.to);
    if (!cur) { cur = { from: reroute.from, to: reroute.to, via: [] }; list.push(cur); }
    edit(cur.via);
    if (!cur.via.length) list.splice(list.indexOf(cur), 1);
    sp.save(list);
    if (!rerouteDrag) { rerouteRefresh(); return; }
    // TRASCINANDO (Lorenzo, 2026-11-25: «ancora infinitamente lento»): si ridisegnano solo i pallini e la linea
    // tratteggiata, che non costano niente; la tela intera (su un ricamo grande decine o centinaia di ms) si rifà
    // lasciando il mouse, e intanto al più ogni 250 ms se è veloce
    if (editorOpen) drawEditorMarks(); else drawGroups();
    if (lastDrawMs < 40 && !rerouteTimer) rerouteTimer = window.setTimeout(() => { rerouteTimer = 0; if (rerouteDrag) rerouteRefresh(); }, 250);
  }
  let rerouteTimer = 0, rerouteFull = 0;
  /**
   * SUBITO, SENZA RICALCOLARE (Lorenzo, 2026-11-25: «mi serve molto più veloce ancora»): un passaggio ridisegnato a
   * mano non cambia niente del resto (punti, ordine, altri passaggi: nel motore è l'ultimo ritocco, `forced`), quindi
   * nel risultato che c'è si cambiano solo i tratti di quel passaggio: dritti da un pallino all'altro. Poi la tela si
   * ridisegna una volta; il calcolo completo (che conta di nuovo filo in vista e nascosto) parte da solo quando ci si
   * ferma per un momento. Se il passaggio non si trova nel risultato, il calcolo completo subito.
   */
  function rerouteRefresh(): void {
    if (!patchPassage()) { update(); return; }
    draw();
    window.clearTimeout(rerouteFull);
    rerouteFull = window.setTimeout(() => { rerouteFull = 0; if (!rerouteDrag) update(); }, 900);
  }
  /**
   * Un risultato coi passaggi a mano COME SONO ADESSO: un calcolo partito prima dell'ultima modifica, arrivato dopo,
   * la coprirebbe (Lorenzo: «a volte mi perde le modifiche nel ricalcolarlo più tardi»). Nel reticolo dei passaggi.
   */
  function withForcedNow(res: RouteResult): RouteResult {
    const sp = rerouteSpace();
    if (!sp || !sp.list.length) return res;
    const Wf = 2 * st.grid.cols + 1, Wr = 2 * routeGeom.grid.cols + 1;
    const toRoute = (v: number) => (editorOpen ? modToView(v) : (Math.floor(v / Wf) - routeGeom.i0) * Wr + (v % Wf) - routeGeom.j0);
    routePoints = { res: null, map: new Map() };
    return applyForced(res, sp.list.map((q) => ({ from: toRoute(q.from), to: toRoute(q.to), via: q.via.map(toRoute) })), !editorOpen && !!st.module);
  }
  function patchPassage(): boolean {
    const sp = rerouteSpace();
    if (!result || !reroute || !sp) return false;
    const via = sp.list.find((q) => q.from === reroute!.from && q.to === reroute!.to)?.via ?? [];
    const Wf = 2 * st.grid.cols + 1, Wr = 2 * routeGeom.grid.cols + 1;
    const toRoute = (v: number) => (editorOpen ? modToView(v) : (Math.floor(v / Wf) - routeGeom.i0) * Wr + (v % Wf) - routeGeom.j0);
    const pts = [reroute.from, ...via, reroute.to].map(toRoute);
    const A = pts[0], B = pts[pts.length - 1];
    for (const cr of result.colors) {
      const segs = cr.segs;
      for (let q = 0; q < segs.length; q++) {
        if (segs[q].kind === 'stitch' || segs[q].kind === 'jump') continue;
        let e = q; while (e < segs.length && segs[e].kind !== 'stitch' && segs[e].kind !== 'jump') e++;
        const from = segs[q].from, to = segs[e - 1].to;
        const order = from === A && to === B ? pts : from === B && to === A ? [...pts].reverse() : null;
        if (!order) { q = e - 1; continue; }
        const kind = segs[q].kind, free = segs.slice(q, e).some((sg) => sg.free);
        segs.splice(q, e - q, ...order.slice(1).map((v, n) => ({ kind, from: order[n], to: v, ...(free ? { free: true } : {}) })));
        routePoints = { res: null, map: new Map() };
        return true;
      }
    }
    return false;
  }
  function rerouteClick(p: { x: number; y: number }): void {
    const sp = rerouteSpace();
    if (!sp) return;
    const list = sp.list;
    const t = travelAt(p, true);
    const tA = t ? sp.fromView(t.from) : -1, tB = t ? sp.fromView(t.to) : -1;
    if (reroute) {
      // un pallino pieno: si trascina
      const hs = rerouteHandles()!;
      const k = handleAt(p);
      if (k > 0 && k < hs.length - 1) {
        // IL DOPPIO CLIC LO CONTA IL TOOL (Lorenzo, 2026-11-26: «non riesco a eliminare dei punti in più»): coi pallini
        // liberi il primo clic sposta già il pallino sotto il mouse e la tela si ridisegna fra i due clic, e il
        // doppio clic del browser a volte non arrivava. Due clic sullo stesso pallino entro mezzo secondo: via.
        const now = performance.now();
        if (pinDown && pinDown.k === k && now - pinDown.t < 500) { pinDown = null; rerouteRemoveAt(p); return; }
        pinDown = { k, t: now };
        pushUndo(); rerouteDrag = { k: k - 1 }; draw(); return;
      }
      // un capo del passaggio: sul bordo del modulo è il punto di unione fra due copie, e si trascina su e giù
      if (editorOpen && (k === 0 || k === hs.length - 1)) {
        pinDown = null;
        const jn = joinAtEnd(k === 0 ? reroute.from : reroute.to);
        if (!jn) { $('status').textContent = 'Questo capo sta su una V e resta lì. Si sposta il capo sul bordo del modulo, dove il filo passa da una copia all’altra.'; return; }
        pushUndo(); rerouteDrag = { k: -1, join: { ...jn, end: k === 0 ? 0 : 1 } }; drawEditorMarks();
        $('status').textContent = 'Trascina su o giù: il filo passa da una copia all’altra a quell’altezza, e l’uscita dall’altro lato del modulo si sposta con lui.';
        return;
      }
      pinDown = null;
      // sulla linea del passaggio scelto: un pallino nuovo lì, fra i due pallini più vicini, e lo si trascina
      const same = t && ((tA === reroute.from && tB === reroute.to) || (tA === reroute.to && tB === reroute.from));
      if (same) {
        const v = sp.fromView(pinAt(p));
        if (v < 0) { $('status').textContent = editorOpen ? 'Il punto deve stare nel modulo al centro.' : 'Il punto deve stare nel ricamo.'; return; }
        // dove va: dopo il pallino da cui il tratto dritto verso il successivo passa più vicino al clic
        let at = 0, bd = Infinity;
        for (let q = 0; q + 1 < hs.length; q++) {
          const a = hs[q], b = hs[q + 1], vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy;
          const u = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0;
          const d = Math.hypot(a.x + u * vx - p.x, a.y + u * vy - p.y);
          if (d < bd) { bd = d; at = q; }
        }
        pushUndo();
        setVia((via) => via.splice(at, 0, v));
        rerouteDrag = { k: at };
        return;
      }
    }
    // un altro passaggio: si sceglie quello; fuori da ogni passaggio: si finisce
    if (!t) {
      if (reroute) { reroute = null; if (editorOpen) drawEditorMarks(); else drawGroups(); $('status').textContent = 'Fatto. Clicca un altro passaggio da ridisegnare.'; return; }
      $('status').textContent = editorOpen ? 'Clicca sopra una linea di passaggio del modulo al centro.' : 'Clicca sopra una linea di passaggio.';
      return;
    }
    if (tA < 0 || tB < 0) { $('status').textContent = sp.outside; return; }
    // col modulo ripetuto il percorso è quello del modulo: si ridisegna lì; sul ricamo solo i passaggi che il modulo non
    // ha, fra una fascia e la dopo ai lati (Lorenzo, 2026-11-30: «quelli ai lati del ricamo, rendili modificabili»)
    if (!editorOpen && !t.free && routeInput().params.modulePath) { $('status').textContent = 'Il ricamo è il modulo ripetuto: i suoi passaggi si ridisegnano nel modulo (Modifica modulo), e valgono in ogni copia. Qui si ridisegnano solo i passaggi fra una fascia e l’altra, ai lati.'; return; }
    const f = list.find((q) => (q.from === tA && q.to === tB) || (q.from === tB && q.to === tA));
    reroute = { from: f ? f.from : tA, to: f ? f.to : tB, before: f ? [...f.via] : [], color: t.color };
    if (editorOpen) drawEditorMarks(); else drawGroups();
    showStatus();
  }
  /** Trascinando: il pallino va sul vertice più vicino, e il passaggio si rifà solo quando cambia vertice. */
  function rerouteMove(p: { x: number; y: number }): void {
    const sp = rerouteSpace();
    if (!rerouteDrag || !sp || !reroute) return;
    if (rerouteDrag.join) { moveJoin(rerouteDrag.join, p); return; }
    const v = sp.fromView(pinAt(p));
    if (v < 0) return;
    const k = rerouteDrag.k;
    const via = sp.list.find((q) => q.from === reroute!.from && q.to === reroute!.to)?.via;
    if (!via || via[k] === v) return;
    setVia((vv) => { vv[k] = v; });
  }
  /**
   * IL PUNTO DI UNIONE (Lorenzo, 2026-12-01: «non riesco a modificare l'inizio e di conseguenza la fine… devo poter
   * disegnare tutto il passaggio che si muove tra due moduli, e quindi anche il punto di unione»). Una fascia unita fra
   * le copie entra da un bordo del modulo ed esce dall'altro alla stessa riga: quel punto è l'uscita di una copia e
   * l'ingresso della copia accanto. Il capo del passaggio scelto che sta lì: la fascia (filo, prima riga), il verso e la
   * riga di adesso; null se il capo non è un punto di unione (una V, o una fascia a salti).
   */
  type JoinDrag = { color: number; band: number; dir: 1 | -1; row: number; end?: 0 | 1 };
  function joinAtEnd(v: number): JoinDrag | null {
    const m = st.module;
    if (!editorOpen || !m || !reroute || reroute.color === undefined) return null;
    const Wm = 2 * m.cols + 1;
    for (const b of editorBands.get(reroute.color) ?? []) {
      if (b.joined && (v === b.start[0] * Wm + b.start[1] || v === b.next[0] * Wm + b.next[1])) return { color: reroute.color, band: b.rows[0], dir: b.dir, row: b.start[0] };
    }
    return null;
  }
  /**
   * Trascinando il punto di unione: la riga sotto il mouse diventa quella della fascia (KnitModule.joins); i passaggi
   * ridisegnati a mano che finivano nel punto di prima (l'ingresso e l'uscita) ora finiscono nel nuovo, coi loro
   * pallini. Il percorso si rifà lasciando il mouse.
   */
  function moveJoin(jn: JoinDrag, p: { x: number; y: number }): void {
    const m = st.module;
    if (!m || !reroute) return;
    const Wv = 2 * (3 * m.cols) + 1, Wm = 2 * m.cols + 1;
    const row = Math.max(0, Math.min(m.rows, Math.floor(pinAt(p) / Wv) - viewRow0()));
    if (row === jn.row) return;
    // il capo d'ingresso e quello d'uscita della fascia, alla riga r
    const at = (r: number, entry: boolean) => r * Wm + (entry === (jn.dir > 0) ? 0 : 2 * m.cols);
    const map = new Map([[at(jn.row, true), at(row, true)], [at(jn.row, false), at(row, false)]]);
    const mv = (v: number) => map.get(v) ?? v;
    if (m.forced) m.forced = m.forced.map((q) => ({ from: mv(q.from), to: mv(q.to), via: q.via }));
    if (m.cuts) m.cuts = m.cuts.map(([a, b]) => [mv(a), mv(b)] as [number, number]);
    reroute.from = mv(reroute.from); reroute.to = mv(reroute.to);
    setBandJoin(m, jn.color, jn.band, row);
    jn.row = row;
    if (editorSnap) editorSnap.changed = true;
    drawEditorMarks();
  }
  /** L'ultimo clic su un pallino pieno: quale e quando (per il doppio clic). */
  let pinDown: { k: number; t: number } | null = null;
  /** Doppio clic (o clic destro) su un pallino pieno: lo toglie. */
  function rerouteRemoveAt(p: { x: number; y: number }): boolean {
    const hs = rerouteHandles();
    const k = handleAt(p);
    if (!hs || k <= 0 || k >= hs.length - 1) return false;
    pushUndo();
    setVia((via) => via.splice(k - 1, 1));
    return true;
  }
  function rerouteKey(k: string): boolean {
    const sp = rerouteSpace();
    if (!reroute || !sp) return false;
    const list = sp.list;
    const idx = list.findIndex((q) => q.from === reroute!.from && q.to === reroute!.to);
    if (k === 'Escape') { pushUndo(); if (idx >= 0) { if (reroute.before.length) list[idx].via = [...reroute.before]; else list.splice(idx, 1); } }
    else if (k === 'Delete' || k === 'Backspace') { pushUndo(); if (idx >= 0) list.splice(idx, 1); }
    // Invio o Spazio: il passaggio resta così (Lorenzo, 2026-10-02: «se premo invio o spazio il passaggio
    // che sto modificando si blocca, altrimenti non posso andare a cambiare qualcos'altro»)
    else if (k !== 'Enter' && k !== ' ') return false;
    sp.save(list);
    // Invio: niente è cambiato, solo i pallini spariscono; Esc e Canc cambiano il passaggio: il calcolo completo
    if (k === 'Enter' || k === ' ') { reroute = null; if (editorOpen) drawEditorMarks(); else drawGroups(); }
    else { reroute = null; update(); }
    $('status').textContent = k === 'Escape' ? 'Punti tolti. Clicca un passaggio da ridisegnare.' : k === 'Delete' || k === 'Backspace' ? 'Passaggio automatico. Clicca un altro passaggio da ridisegnare.' : 'Passaggio fissato. Clicca un altro passaggio da ridisegnare.';
    return true;
  }
  // ---- LA FORMA DEL PEZZO (shape.ts; Lorenzo, 2026-10-07: «inserire un DXF o SVG per creare un
  // riempimento dopo aver costruito un modulo»). Il file letto (per la larghezza reale), la forma in uso e
  // la maschera delle celle, rifatta solo se cambiano griglia o forma. Nell'editor del modulo non vale.
  let shapeSrc: { result: ImportResult; name: string } | null = null;
  let pieceShape: PieceShape | null = null;
  let shapeVersion = 0;
  let maskCache: { key: string; mask: Uint8Array | null } | null = null;
  const maskFor = (g: GridSpec): Uint8Array | null => {
    if (!pieceShape || moduleView) return null;
    const key = [g.cols, g.rows, g.cellW, g.cellH, g.overlapPct ?? 0, shapeVersion].join(':');
    if (maskCache?.key !== key) maskCache = { key, mask: cellMask(g, pieceShape) };
    return maskCache.mask;
  };
  // le aree di scarico (una passata sola dentro), rifatte come la maschera
  let reliefCache: { key: string; mask: Uint8Array | null } | null = null;
  const reliefFor = (g: GridSpec): Uint8Array | null => {
    if (!pieceShape || moduleView) return null;
    const key = [g.cols, g.rows, g.cellW, g.cellH, g.overlapPct ?? 0, shapeVersion].join(':');
    if (reliefCache?.key !== key) reliefCache = { key, mask: reliefMask(g, pieceShape) };
    return reliefCache.mask;
  };
  /** Il pezzo che si sta disegnando (editor), e quanti pezzi si sono già messi in ordine (strumento Ordine pezzi). */
  let currentPiece = 0;
  let orderClicks = 0;
  /** Il trascinamento dell'immagine (strumento «Sposta immagine» dell'editor). */
  let imageDrag: { x0: number; y0: number; gx: number; gy: number } | null = null;
  /** Scegli modulo: il riquadro che si sta trascinando (mm della tela). */
  let pickDrag: { a: { x: number; y: number }; b: { x: number; y: number } } | null = null;
  /** I numeri dei pezzi sulla tela dell'editor (sempre con «Ordine pezzi»). */
  let showNums = false;
  /** Il gruppo evidenziato dalla lista (passandoci sopra col mouse). */
  let groupHover = -1;
  let result: RouteResult | null = null;
  let sourceName = '';
  const undo: Array<{ grid: GridSpec; cells: Cells; module?: KnitModule | null; forced?: State['forced'] }> = [];
  const redo: Array<{ grid: GridSpec; cells: Cells; module?: KnitModule | null; forced?: State['forced'] }> = [];

  // Le sezioni richiudibili si ricordano (solo l'aperto/chiuso: il lavoro no, si riparte puliti).
  for (const id of ['sec-passaggi', 'sec-macchina', 'sec-carica']) {
    const d = $<HTMLDetailsElement>(id);
    const key = `rg-cross-stitch-sezione-${id}`;
    try { const v = localStorage.getItem(key); if (v !== null) d.open = v === '1'; } catch { /* niente memoria: default */ }
    d.addEventListener('toggle', () => { try { localStorage.setItem(key, d.open ? '1' : '0'); } catch { /* pazienza */ } });
  }

  /** Chiamato a ogni cambio di zoom: il canvas si ridisegna nitido quando la rotella si ferma. */
  let onZoomHook: () => void = () => { /* finché la scena non c'è */ };
  const pz = hookPanZoom($('canvas'), $('layer'), (z) => { $('zoom').textContent = `zoom ${Math.round(z * 100)}%`; onZoomHook(); });

  // ---- disegno dell'anteprima -------------------------------------------------
  const margin = () => Math.max(2, Math.min(st.grid.cellW, st.grid.cellH));
  const sizeMm = () => ({ w: st.grid.cols * st.grid.cellW, h: gridHeight(st.grid) });
  const f = (n: number) => Number(n.toFixed(3));
  /**
   * Lo spessore del filo nell'anteprima, in mm: circa mezza cella, di più con più passate. Prima
   * era un capello (0,13 della cella): su 450 mm di giornale le lettere sembravano perse anche
   * dove c'erano, perché il filo non copriva niente.
   */
  const threadWidth = (color = 0) => larghezzaFilo(st.grid, passesOf(color));
  /** Le passate di un filo: le sue, o quelle generali dei progetti di prima. */
  const passesOf = (color: number) => passesDi(st, color);
  /** I parametri del routing con le passate di ogni filo. */
  const routeParams = (): RouteParams => paramsRoute(st);
  /**
   * Cosa si passa al motore: tutto il disegno, o solo l'area di prova (una griglia a sé che parte
   * da 0; i gruppi, in mm, si spostano con lei).
   */
  /** Lo stato da cui nascono i passaggi (motore.ts): i campi di `st` e la forma del pezzo. */
  const statoCross = (): StatoCross => ({ ...st, shape: pieceShape });
  /** Cosa si passa al motore (motore.ts `ingressoPassaggi`): tutto il disegno, o solo l'area di prova. */
  const routeInput = (cells: Cells = st.cells) => ingressoPassaggi(statoCross(), cells, maskFor, reliefFor);

  // ---- L'anteprima --------------------------------------------------------------
  //
  // I punti, l'immagine e i passaggi si disegnano su un CANVAS; sopra c'è un SVG leggero con la
  // griglia, il pennello e il ritaglio. Prima era tutto un SVG: sul giornale Dior (450 mm) pesava
  // 2,3 MB e il browser impiegava 1,5-2 secondi solo a ridisegnarlo a ogni modifica (Lorenzo: «la
  // visualizzazione è abbastanza lenta»). Il canvas si ridisegna alla risoluzione dello zoom del
  // momento, così resta nitido quando si ingrandisce. L'export SVG/DST non passa di qui.

  /** Il colore di un token del DS, per il canvas (che le variabili CSS non le legge da solo). */
  const token = (name: string, fallback: string) => {
    const v = getComputedStyle(root).getPropertyValue(name).trim();
    return v || fallback;
  };
  const PATH_STYLE: Record<Exclude<SegKind, 'stitch'>, { color: string; width: number; dash: number[] }> = {
    visible: { color: token('--rg-color-danger', '#b3261e'), width: 2, dash: [] },
    retrace: { color: token('--rg-color-warning', '#b7791f'), width: 2, dash: [] },
    vertical: { color: token('--rg-color-info', '#2b6cb0'), width: 2, dash: [] },
    hidden: { color: token('--rg-color-neutral-600', '#555555'), width: 1, dash: [3, 2] },
    // i salti si vedono bene (Lorenzo, 2026-11-26, coi passaggi mai in vista: «ora ci sono solo salti e non riesco a vederli»)
    jump: { color: token('--rg-color-neutral-800', '#333333'), width: 1.5, dash: [4, 3] },
  };
  const BG = token('--rg-color-neutral-200', '#e6e6e6');
  const CUT_PATH = { color: token('--rg-color-accent-blue', '#6f8fa6'), width: 2, dash: [6, 3] };
  /** Un colore dei token in [r, g, b] (il canvas normalizza il formato). */
  const rgbOf = (c: string): [number, number, number] => {
    const x = document.createElement('canvas').getContext('2d')!;
    x.fillStyle = '#000'; x.fillStyle = c;
    const v = String(x.fillStyle);
    if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
    const m = v.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0'];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  };
  const ORDER_FROM = rgbOf(token('--rg-color-accent-blue', '#8fb3cc'));
  const ORDER_TO = rgbOf(token('--rg-color-black', '#000000'));
  const orderColor = (t: number) => `rgb(${ORDER_FROM.map((a, i) => Math.round(a + (ORDER_TO[i] - a) * t)).join(',')})`;
  /** Il salto a mano (vertici del reticolo calcolato) come chiave. */
  const cutKeyOf = (from: number, to: number) => {
    const Wr = 2 * routeGeom.grid.cols + 1;
    const a = [Math.floor(from / Wr) + routeGeom.i0, (from % Wr) + routeGeom.j0], b = [Math.floor(to / Wr) + routeGeom.i0, (to % Wr) + routeGeom.j0];
    return a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? `${a[0]},${a[1]},${b[0]},${b[1]}` : `${b[0]},${b[1]},${a[0]},${a[1]}`;
  };
  const cutKeyNorm = (i1: number, j1: number, i2: number, j2: number) => (i1 < i2 || (i1 === i2 && j1 <= j2) ? `${i1},${j1},${i2},${j2}` : `${i2},${j2},${i1},${j1}`);
  /** I salti a mano come chiavi; in vista modulo, riportati sul modulo al centro. */
  /** In vista modulo, la prima riga del modulo al centro: sotto le copie di sopra, o 0 per la fascia (niente copie sopra). */
  const viewRow0 = (): number => (st.module && !isBand(st.module) ? st.module.rows : 0);
  /** Un vertice del modulo (indice del suo reticolo) nella vista, sul modulo al centro, e ritorno. */
  const modToView = (v: number) => { const m = st.module!, Wm = 2 * m.cols + 1, Wv = 2 * (3 * m.cols) + 1; const i = Math.floor(v / Wm), j = v - i * Wm; return (i + viewRow0()) * Wv + j + 2 * m.cols; };
  const viewToMod = (v: number) => { const m = st.module!, Wm = 2 * m.cols + 1, Wv = 2 * (3 * m.cols) + 1; const i = Math.floor(v / Wv) - viewRow0(), j = v % Wv - 2 * m.cols; return i < 0 || i > m.rows || j < 0 || Math.floor(j) > 2 * m.cols ? -1 : i * Wm + j; };
  const cutSet = () => {
    if (editorOpen && st.module) {
      const Wv = 2 * (3 * st.module.cols) + 1;
      return new Set((st.module.cuts ?? []).map(([a, b]) => { const va = modToView(a), vb = modToView(b); return cutKeyNorm(Math.floor(va / Wv), va % Wv, Math.floor(vb / Wv), vb % Wv); }));
    }
    if (moduleView && st.module) {
      const R = viewRow0(), C = st.module.cols;
      return new Set(st.cuts.map(([i1, j1, i2, j2]) => { const a = moduleRel(i1, j1, i2, j2); return cutKeyNorm(a[0] + R, a[1] + 2 * C, a[2] + R, a[3] + 2 * C); }));
    }
    return new Set(st.cuts.map(([i1, j1, i2, j2]) => cutKeyNorm(i1, j1, i2, j2)));
  };
  /** Un passaggio (vertici del ricamo) relativo alla sua copia del modulo: la copia del primo vertice. */
  const moduleRel = (i1: number, j1: number, i2: number, j2: number): [number, number, number, number] => {
    const R = st.module!.rows, C = st.module!.cols;
    // la fascia non si ripete in verticale: le righe contano dalla sua prima riga
    const top = isBand(st.module) ? st.module!.offset?.dr ?? 0 : Math.floor(Math.min(i1, i2) / R) * R, k0 = Math.floor(Math.min(j1, j2) / (2 * C));
    return [i1 - top, j1 - 2 * C * k0, i2 - top, j2 - 2 * C * k0];
  };
  /** Lo stesso passaggio (relativo al modulo) in ogni copia del ricamo vero. */
  const allCopiesOf = (rel: [number, number, number, number]): Array<[number, number, number, number]> => {
    const g0 = moduleView && realDesign ? realDesign.grid : st.grid;
    const R = st.module!.rows, C = st.module!.cols, out: Array<[number, number, number, number]> = [];
    const tops = isBand(st.module) ? [st.module!.offset?.dr ?? 0] : Array.from({ length: Math.floor(g0.rows / R) + 1 }, (_, s0) => s0 * R);
    for (const top of tops) for (let k0 = 0; k0 * C <= g0.cols; k0++) {
      const q: [number, number, number, number] = [rel[0] + top, rel[1] + 2 * C * k0, rel[2] + top, rel[3] + 2 * C * k0];
      if (q[0] >= 0 && q[2] >= 0 && q[0] <= g0.rows && q[2] <= g0.rows && q[1] >= 0 && q[3] >= 0 && q[1] <= 2 * g0.cols && q[3] <= 2 * g0.cols) out.push(q);
    }
    return out;
  };

  /** La guida: il pezzo d'immagine del modulo, sopra i punti (Vista → Immagine). */
  let showGuide = true;
  let renderZoom = 1;                            // lo zoom a cui è stato disegnato il canvas
  let zoomTimer = 0;

  /** La scena: un contenitore con il canvas e l'SVG sopra, grande quanto il ricamo nella tela. */
  function ensureScene(): { wrap: HTMLDivElement; canvasEl: HTMLCanvasElement; overlay: SVGSVGElement } {
    const layer = $('layer');
    let wrap = layer.querySelector<HTMLDivElement>('.cs-scene');
    if (!wrap) {
      layer.innerHTML = '<div class="cs-scene"><canvas></canvas><svg xmlns="http://www.w3.org/2000/svg"></svg></div>';
      wrap = layer.querySelector<HTMLDivElement>('.cs-scene')!;
    }
    return { wrap, canvasEl: wrap.querySelector('canvas')!, overlay: wrap.querySelector('svg')! };
  }

  /** La misura della scena in px CSS: quella naturale in mm, ridotta se non entra nella tela. */
  function sceneSize(): { cssW: number; cssH: number } {
    const { w, h } = sizeMm();
    const m = margin();
    const pxPerMm = 96 / 25.4;
    const natW = (w + 2 * m) * pxPerMm, natH = (h + 2 * m) * pxPerMm;
    const box = $('layer').getBoundingClientRect();
    const z = pz?.getZoom() || 1;
    const availW = box.width / z || natW, availH = box.height / z || natH;
    const k = Math.min(1, availW / natW, availH / natH);
    return { cssW: natW * k, cssH: natH * k };
  }

  /** Quanto è durato l'ultimo disegno della tela (ms): su un ricamo grande trascinando non si ridisegna. */
  let lastDrawMs = 0;
  function draw(): void {
    const t0 = performance.now();
    drawScene();
    lastDrawMs = performance.now() - t0;
  }
  function drawScene(): void {
    const g = st.grid;
    const { w, h } = sizeMm();
    const m = margin();
    const { wrap, canvasEl, overlay } = ensureScene();
    const { cssW, cssH } = sceneSize();
    wrap.style.width = `${cssW}px`;
    wrap.style.height = `${cssH}px`;

    // --- il canvas, alla risoluzione dello zoom corrente (con un tetto di pixel) ---
    const dpr = window.devicePixelRatio || 1;
    const z = pz?.getZoom() || 1;
    let s = dpr * z;
    const MAX_PX = 16_000_000;
    if (cssW * s * cssH * s > MAX_PX) s = Math.sqrt(MAX_PX / (cssW * cssH));
    renderZoom = z;
    canvasEl.width = Math.max(1, Math.round(cssW * s));
    canvasEl.height = Math.max(1, Math.round(cssH * s));
    const ctx = canvasEl.getContext('2d')!;
    const k = canvasEl.width / (w + 2 * m);         // px del canvas per mm
    const X = (x: number) => (x + m) * k, Y = (y: number) => (y + m) * k;
    const screenPx = canvasEl.width / (cssW * z);  // px del canvas per px dello schermo (larghezze fisse)
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    ctx.fillStyle = BG;
    ctx.fillRect(X(0), Y(0), w * k, h * k);
    if (editorOpen && mode === 'pick' && source && st.module) {
      drawPickView(ctx, X, Y, k, screenPx);
      overlay.setAttribute('viewBox', `${f(-m)} ${f(-m)} ${f(w + 2 * m)} ${f(h + 2 * m)}`);
      overlay.innerHTML = '';
      drawPickRect();
      showStatus();
      return;
    }
    if (image && imageOpacity > 0) {
      // dall'originale a piena risoluzione (prima era la copia ridotta a 600 px per leggere i colori:
      // Lorenzo, 2026-10-01, «è sgranata e non è facile da capire»)
      // con un modulo l'immagine è la sua guida (sotto, a copie); un'immagine caricata in 01 sopra un disegno già fatto
      // è invece il riferimento di tutto il pezzo, anche col modulo (Lorenzo, 2026-11-27: «prima il cartamodello, poi
      // carica immagine in 01: non compare»)
      if (source && (!st.module || imageAsReference)) {
        const cr = crop ?? { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight };
        ctx.save();
        ctx.globalAlpha = imageOpacity;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source.img, cr.x, cr.y, cr.w, cr.h, X(0), Y(0), w * k, h * k);
        ctx.restore();
      }
    }
    // i punti, colore per colore nell'ordine degli aghi (la base per prima); i fili spenti no
    ctx.lineCap = 'round';
    const strokeLegs = (color: number, each: (fn: (r: number, c: number, stitch: Stitch) => void) => void, halo = false) => {
      if (st.threads[color]?.hidden) return;
      const hex = st.threads[color]?.hex ?? '#000000';
      ctx.lineWidth = threadWidth(color) * k;
      ctx.beginPath();
      each((r, c, stitch) => {
        for (const { a, b } of stitchLegs(g, r, c, stitch, st.route.topLeg)) {
          const pa = pointInRow(g, a, r), pb = pointInRow(g, b, r);
          ctx.moveTo(X(pa.x), Y(pa.y));
          ctx.lineTo(X(pb.x), Y(pb.y));
        }
      });
      // nell'editor un bordo di contrasto (scuro sotto i fili chiari, chiaro sotto gli scuri): il tratto
      // si legge su qualunque immagine
      if (halo) {
        const [hr, hg, hb] = rgbOf(hex);
        ctx.save();
        ctx.strokeStyle = 0.3 * hr + 0.59 * hg + 0.11 * hb > 150 ? 'rgba(26,26,26,0.75)' : 'rgba(255,255,255,0.85)';
        ctx.lineWidth = threadWidth(color) * k + 3 * screenPx;
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = hex;
      ctx.stroke();
    };
    const base = st.route.base ?? null;
    const byOrder = showOrder && !!result;
    // la vista dell'ordine: i punti dal risultato, nel tempo; oltre il cursore in grigio chiaro
    let orderTotal = 0;
    if (byOrder) {
      for (const cr of result!.colors) if (!st.threads[cr.color]?.hidden) for (const sg of cr.segs) if (sg.kind === 'stitch') orderTotal++;
      const upTo = Math.min(orderUpTo, orderTotal);
      const BUCKETS = 48;
      const [lr, lg, lb] = rgbOf(token('--rg-color-neutral-400', '#9a9a94'));
      const later = `rgba(${lr},${lg},${lb},0.45)`;
      const done = token('--rg-color-neutral-100', '#efefec');
      // La scala colora solo il filo che si sta cucendo al cursore; i fili già finiti in grigio
      // medio, quelli da fare in grigio chiaro. Con una sola scala per tutto, la base (tre quarti
      // dei punti sul Dior) e il disegno sopra si confondevano.
      let n = 0;
      for (const cr of result!.colors) {
        if (st.threads[cr.color]?.hidden) continue;
        let total = 0;
        for (const sg of cr.segs) if (sg.kind === 'stitch') total++;
        const start = n;
        const state = upTo >= start + total ? (upTo === orderTotal && start + total === orderTotal ? 'active' : 'done') : upTo > start ? 'active' : 'later';
        const paths: Path2D[] = Array.from({ length: BUCKETS + 1 }, () => new Path2D());
        let nc = 0;
        for (const sg of cr.segs) {
          if (sg.kind !== 'stitch') continue;
          const [pa, pb] = segmentPoints(routeGeom.grid, sg.from, sg.to);
          const b = state === 'active' && n < upTo ? Math.min(BUCKETS - 1, Math.floor((nc / Math.max(1, total - 1)) * BUCKETS)) : BUCKETS;
          paths[b].moveTo(X(pa.x + routeGeom.dx), Y(pa.y + routeGeom.dy));
          paths[b].lineTo(X(pb.x + routeGeom.dx), Y(pb.y + routeGeom.dy));
          n++; nc++;
        }
        ctx.lineWidth = threadWidth(cr.color) * k;
        ctx.strokeStyle = state === 'done' ? done : later;
        ctx.stroke(paths[BUCKETS]);
        for (let b = 0; b < BUCKETS; b++) { ctx.strokeStyle = orderColor(b / (BUCKETS - 1)); ctx.stroke(paths[b]); }
      }
    }
    const mask = maskFor(g);
    if (!byOrder && base) strokeLegs(base.color, (fn) => { for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (!mask || mask[r * g.cols + c]) fn(r, c, base.stitch); });
    // LA GUIDA DEL MODULO (Lorenzo: «metto un'immagine sotto… disegno colore per colore il modulo»):
    // il pezzo d'immagine del modulo stirato su ogni copia, sopra la base (un modulo pieno di V la
    // copriva tutta) e SOTTO i fili disegnati: sopra, a metà trasparenza, velava i tratti chiari fino a
    // non leggerli (Lorenzo, 2026-10-02: «non si vedono se li metto chiari»). Mentre si sceglie il
    // ritaglio: l'immagine intera.
    if (source && st.module && !imageAsReference) {
      ctx.save();
      ctx.beginPath(); ctx.rect(X(0), Y(0), w * k, h * k); ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      if (cropping) {
        ctx.globalAlpha = 0.85;
        ctx.drawImage(source.img, X(0), Y(0), w * k, h * k);
      } else if (showGuide && st.module.guide) {
        const gd = st.module.guide, pa = rowPitch(g);
        const mw = st.module.cols * g.cellW, mh = st.module.rows * pa;
        ctx.globalAlpha = imageOpacity > 0 ? imageOpacity : 0.5;
        // la fascia: una riga sola di copie, dove sta (nella vista modulo in cima)
        const ys = isBand(st.module) ? [moduleView ? 0 : (st.module.offset?.dr ?? 0) * pa] : Array.from({ length: Math.ceil(h / mh) }, (_, i) => i * mh);
        const dx = isBand(st.module) && !moduleView ? ((((st.module.offset?.dc ?? 0) % st.module.cols) - st.module.cols) % st.module.cols) * g.cellW : 0;
        for (const y0 of ys) for (let x0 = dx; x0 < w; x0 += mw) ctx.drawImage(source.img, gd.x, gd.y, gd.w, gd.h, X(x0), Y(y0), mw * k, mh * k);
      }
      ctx.restore();
    }
    const byColor = new Map<number, number[]>();
    for (const [key, mark] of st.cells) {
      if (mask && !mask[key]) continue; // fuori dalla forma
      if (base && mark.color === base.color && !(mark.stitch === 'cross' && base.stitch !== 'cross') && !isHalfStitch(mark.stitch)) continue; // già coperta dalla base (salvo la croce sopra e i punti a metà)
      const list = byColor.get(mark.color);
      if (list) list.push(key); else byColor.set(mark.color, [key]);
    }
    if (!byOrder) for (const ci of [...byColor.keys()].sort((x, y) => x - y)) {
      strokeLegs(ci, (fn) => { for (const key of byColor.get(ci)!) { const r = Math.floor(key / g.cols); fn(r, key - r * g.cols, st.cells.get(key)!.stitch); } }, editorOpen);
    }
    // fuori dall'area di prova il disegno resta, velato
    const area = moduleView && st.module
      ? { r0: viewRow0(), c0: st.module.cols, r1: viewRow0() + st.module.rows, c1: st.module.cols * 2 }
      : clampArea(g, st.area);
    if (area) {
      const pa = rowPitch(g);
      const ax0 = area.c0 * g.cellW, ax1 = area.c1 * g.cellW, ay0 = area.r0 * pa, ay1 = (area.r1 - 1) * pa + g.cellH;
      ctx.save();
      ctx.globalAlpha = moduleView ? 0.45 : 0.72; // in vista modulo le copie vicine si devono leggere: si vedono le giunture
      ctx.fillStyle = BG;
      ctx.beginPath();
      ctx.rect(X(0), Y(0), w * k, h * k);
      ctx.rect(X(ax0), Y(ay0), (ax1 - ax0) * k, (ay1 - ay0) * k);
      ctx.fill('evenodd');
      ctx.restore();
    }
    // LA FASCIA SUL PEZZO: due linee dove comincia e dove finisce, per vedere i margini di base sopra e sotto
    if (!moduleView && st.module && isBand(st.module)) {
      const pa = rowPitch(g), dr = st.module.offset?.dr ?? 0;
      ctx.save();
      ctx.strokeStyle = token('--rg-color-focus', '#0b57d0');
      ctx.lineWidth = 1.5 * screenPx;
      ctx.setLineDash([6 * screenPx, 4 * screenPx]);
      ctx.beginPath();
      for (const y of [dr * pa, (dr + st.module.rows - 1) * pa + g.cellH]) if (y > 0 && y < h) { ctx.moveTo(X(0), Y(y)); ctx.lineTo(X(w), Y(y)); }
      ctx.stroke();
      ctx.restore();
    }
    // i passaggi (dei fili accesi), con la larghezza fissa sullo schermo
    const rg0 = routeGeom.grid, odx = routeGeom.dx, ody = routeGeom.dy;
    const cutsNow = cutSet();
    if (showPaths && result) {
      for (const kind of ['jump', 'cut', 'hidden', 'retrace', 'vertical', 'visible'] as const) {
        const style = kind === 'cut' ? CUT_PATH : PATH_STYLE[kind];
        ctx.strokeStyle = style.color;
        ctx.lineWidth = style.width * screenPx;
        ctx.setLineDash(style.dash.map((d) => d * screenPx));
        ctx.beginPath();
        let n = 0;
        const upTo = byOrder ? Math.min(orderUpTo, orderTotal) : Infinity;
        for (const cr of result.colors) {
          if (st.threads[cr.color]?.hidden) continue;
          // i passaggi nascosti dritti: le corse lungo la riga, a metà altezza (la prima e l'ultima V restano a V)
          const straight = st.stitch.straightHidden ? straightHiddenRuns(rg0, cr.segs) : null;
          // LE LINEE UNITE (Lorenzo, 2026-11-25: «le linee sono spezzate, non si capisce perché, invece di essere
          // tutte sempre unite»): col sormonto lo stesso vertice sta un filo più su o più giù secondo il tratto
          // (punta della V o angolo); come nel DST ogni tratto parte da dove è finito il precedente
          let prevTo = -1, prevEnd: { x: number; y: number } | null = null;
          for (let qi = 0; qi < cr.segs.length; qi++) {
            const sg = cr.segs[qi];
            const run = straight?.get(qi);
            if (run) {
              if (kind === 'hidden' && n < upTo) { ctx.moveTo(X(run.pts[0].x + odx), Y(run.pts[0].y + ody)); for (const pt of run.pts.slice(1)) ctx.lineTo(X(pt.x + odx), Y(pt.y + ody)); }
              prevTo = cr.segs[run.end - 1].to; prevEnd = run.pts[run.pts.length - 1];
              qi = run.end - 1;
              continue;
            }
            const [pa, pb] = segmentPoints(rg0, sg.from, sg.to);
            const start = sg.kind !== 'jump' && prevEnd && prevTo === sg.from ? prevEnd : pa;
            prevTo = sg.to; prevEnd = pb;
            if (sg.kind === 'stitch') { n++; continue; }
            if (n >= upTo) continue;
            const isCut = sg.kind === 'jump' && cutsNow.has(cutKeyOf(sg.from, sg.to));
            if (kind === 'cut' ? !isCut : sg.kind !== kind || isCut) continue;
            ctx.moveTo(X(start.x + odx), Y(start.y + ody));
            if (start !== pa) ctx.lineTo(X(pa.x + odx), Y(pa.y + ody));
            ctx.lineTo(X(pb.x + odx), Y(pb.y + ody));
          }
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // dove parte ogni filo
      for (const cr of result.colors) {
        const first = cr.segs[0];
        if (!first || st.threads[cr.color]?.hidden) continue;
        const p = segmentPoints(rg0, first.from, first.to)[0];
        ctx.beginPath();
        ctx.arc(X(p.x + odx), Y(p.y + ody), Math.min(g.cellW, g.cellH) * 0.18 * k, 0, Math.PI * 2);
        ctx.fillStyle = st.threads[cr.color]?.hex ?? '#000000';
        ctx.fill();
        ctx.lineWidth = screenPx;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    }

    // il contagocce: l'immagine intera, piena, sopra tutto (si sceglie il colore vero)
    if (eyedrop >= 0 && source && !moduleView) {
      const cr = crop ?? { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight };
      ctx.save();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source.img, cr.x, cr.y, cr.w, cr.h, X(0), Y(0), w * k, h * k);
      ctx.restore();
    }
    // --- l'SVG sopra: solo la griglia (il pennello e il ritaglio ci si aggiungono) ---
    const pitch = rowPitch(g);
    overlay.setAttribute('viewBox', `${f(-m)} ${f(-m)} ${f(w + 2 * m)} ${f(h + 2 * m)}`);
    overlay.innerHTML = `<defs><pattern id="cs-cell" width="${f(g.cellW)}" height="${f(pitch)}" patternUnits="userSpaceOnUse"><path d="M ${f(g.cellW)} 0 L 0 0 0 ${f(pitch)}" fill="none" style="stroke:var(--rg-color-neutral-400)" stroke-width="0.6" vector-effect="non-scaling-stroke"/></pattern>`
      + `<pattern id="cs-major" width="${f(g.cellW * 10)}" height="${f(pitch * 10)}" patternUnits="userSpaceOnUse"><path d="M ${f(g.cellW * 10)} 0 L 0 0 0 ${f(pitch * 10)}" fill="none" style="stroke:var(--rg-color-neutral-800)" stroke-width="0.9" vector-effect="non-scaling-stroke"/></pattern></defs>`
      + (showGrid ? `<g opacity="0.55" pointer-events="none"><rect x="0" y="0" width="${f(w)}" height="${f(h)}" fill="url(#cs-cell)"/><rect x="0" y="0" width="${f(w)}" height="${f(h)}" fill="url(#cs-major)"/></g>` : '')
      + `<rect x="0" y="0" width="${f(w)}" height="${f(h)}" fill="none" style="stroke:var(--rg-color-neutral-800)" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;

    if (area) {
      const pa = rowPitch(g);
      overlay.insertAdjacentHTML('beforeend', `<rect x="${f(area.c0 * g.cellW)}" y="${f(area.r0 * pa)}" width="${f((area.c1 - area.c0) * g.cellW)}" height="${f((area.r1 - 1 - area.r0) * pa + g.cellH)}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="2" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
    }
    // la forma: i perimetri pieni, le aree vuote tratteggiate
    if (pieceShape && !moduleView) {
      const d = (pts: Array<{ x: number; y: number }>) => 'M' + pts.map((q) => f(q.x) + ' ' + f(q.y)).join('L') + 'Z';
      for (const c of pieceShape.contours) {
        const role = pieceShape.roles[c.color];
        if (!role || !c.closed) continue;
        // le aree di scarico col colore del file, a trattini fitti: stanno sopra il ricamo, non lo ritagliano
        if (role === 'relief') { overlay.insertAdjacentHTML('beforeend', `<path d="${d(c.points)}" fill="none" stroke="${c.color}" stroke-width="1.5" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`); continue; }
        overlay.insertAdjacentHTML('beforeend', `<path d="${d(c.points)}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="${role === 'outline' ? 2 : 1.5}" ${role === 'void' ? 'stroke-dasharray="5 4"' : ''} vector-effect="non-scaling-stroke" pointer-events="none"/>`);
      }
    }
    if (!moduleView) { drawGroups(); drawStamp(); }
    drawRetouch();
    drawSelection();
    drawAreaDrag();
    $('orderScrub').hidden = !showOrder;
    if (showOrder) {
      const range = $<HTMLInputElement>('orderUpTo');
      range.max = String(orderTotal);
      const v = Math.min(orderUpTo, orderTotal);
      range.value = String(v);
      $('orderNow').textContent = `${v} / ${orderTotal}`;
    }
    $('cutCount').textContent = String(st.cuts.length);
    $<HTMLButtonElement>('cutClear').disabled = !st.cuts.length;
    $('formatInfo').textContent = `Griglia: ${st.grid.cols} colonne × ${st.grid.rows} righe, un punto per cella · il ricamo esce ${fmtNum(w)} × ${fmtNum(h)} mm (le celle sono intere)`
      + (area ? ` · area di prova ${area.c1 - area.c0} × ${area.r1 - area.r0} celle, ${fmtNum(Math.round(subGrid(g, new Map(), area).grid.cols * g.cellW))} × ${fmtNum(Math.round(gridHeight(subGrid(g, new Map(), area).grid)))} mm: passaggi ed export solo lì` : '');
    $('areaAllBtn').hidden = !area || moduleView;
    drawEditorMarks();
    if (moduleView && st.module) $('formatInfo').textContent = isBand(st.module)
      ? `Vista modulo: la fascia ${st.module.cols} × ${st.module.rows} V al centro, a destra e a sinistra le copie vicine (sopra e sotto c'è la base). Ogni modifica vale su tutto il ricamo.`
      : `Vista modulo: ${st.module.cols} × ${st.module.rows} V al centro, intorno le copie vicine. Ogni modifica vale su tutto il ricamo.`;
    showStatus();
  }

  /** Le fasce del filo scelto, in breve. */
  function bandNote(): string {
    const b = editorBands.get(activeThread) ?? [];
    if (!b.length) return 'nessuna fascia';
    const jumps = b.filter((q) => !q.joined).length;
    return `${b.length} fasc${b.length === 1 ? 'ia' : 'e'}${jumps ? ` (${jumps} con salti fra le copie)` : ''}`;
  }
  /**
   * I PUNTI SVILUPPATI (Lorenzo, 2026-10-12: «aggiungi anche sotto il numero dei punti sviluppati»): i punti
   * come escono nel DST, cioè le diagonali e i passaggi divisi secondo il punto massimo e il punto dei
   * passaggi. Contati una volta per risultato.
   */
  /** I punti sviluppati, ricontati se cambiano i parametri della macchina (punto massimo, passaggi, passaggi dritti). */
  const stitchCounts = new WeakMap<RouteResult, { key: string; n: number }>();
  function stitchCount(res: RouteResult): number {
    const key = JSON.stringify(st.stitch);
    const c = stitchCounts.get(res);
    if (c && c.key === key) return c.n;
    let n = 0;
    for (const cr of res.colors) for (const pl of colorPolylines(routeGeom.grid, cr, st.stitch)) n += Math.max(0, pl.length - 1);
    stitchCounts.set(res, { key, n });
    return n;
  }
  /** I numeri dei passaggi nella barra di stato (o che si stanno calcolando). */
  function showStatus(): void {
    if (mode === 'stamp' && stampSel) { $('status').textContent = `${stampSel.placed ? `Posat${stampSel.placed === 1 ? 'o 1 pezzo' : `i ${stampSel.placed} pezzi`}${routing ? ' (calcolo dei passaggi…)' : ''}. ` : ''}Timbro «${stampSel.name}», ${stampSel.s.cols} × ${stampSel.s.rows} V: clic per posarlo (anche più volte). Frecce: una V; X: a specchio; Y: sottosopra; Invio: posa dov’è; Esc: finisci.`; return; }
    if (zoneSel && (mode === 'group' || mode === 'area')) { $('status').textContent = `${zoneSel.kind === 'area' ? 'Blocco' : 'Gruppo'} ${zoneSel.i + 1} selezionato: trascina un vertice per spostarlo, il pallino a metà di un lato per aggiungerne uno, tasto destro su un vertice per toglierlo; trascina dentro per spostare tutto. Esc per finire.`; return; }
    if (mode === 'select') {
      const d = selDrag;
      $('status').textContent = floating ? `Pezzo incollato (${floating.cols} × ${floating.rows} V), sospeso: trascinalo o spostalo con le frecce; Invio o un clic fuori lo posa, Esc lo toglie.`
        : d?.kind === 'move' ? `Sposti le V di ${d.dr} righe e ${d.dc} colonne: lascia per posarle.`
        : sel ? `Selezione ${sel.c1 - sel.c0 + 1} × ${sel.r1 - sel.r0 + 1} V: trascinala dentro per spostare le V disegnate (la base resta), Alt + trascina per spostarne una copia, frecce per una V alla volta, Canc per cancellarle; Ctrl+C copia, Ctrl+X taglia, Ctrl+V incolla accanto; Esc toglie la selezione, Ctrl+Z annulla.`
          : `Modifica: trascina un riquadro intorno alle V da spostare o copiare.${clip ? ' Ctrl+V incolla le V copiate.' : ''}`;
      return;
    }
    if (eyedrop >= 0) { $('status').textContent = `Clicca sull’immagine il colore del filo ${eyedrop + 1} (Esc annulla). L’immagine si vede intera mentre scegli.`; return; }
    if (editorOpen && st.module && mode === 'pick') { $('status').textContent = `Modulo ${st.module.cols} × ${st.module.rows} V. Trascina un riquadro intorno a un modulo dell’immagine: si aggancia alle V che trova.`; return; }
    if (editorOpen && st.module && reroute) { $('status').textContent = `Ridisegni un passaggio (filo in vista ${Math.round(editorVisible)} mm per modulo): trascina i pallini pieni, clic sulla linea per aggiungerne uno, doppio clic o clic destro su un pallino per toglierlo. Invio o Spazio = fatto, Esc = com’era prima, Canc = automatico.`; return; }
    if (editorOpen && st.module) { const g0 = realGrid(); const nP = piecesOf(st.module, activeThread).length; $('status').textContent = `Modulo ${st.module.cols} × ${st.module.rows} V · ${fmtNum(Math.round(st.module.cols * g0.cellW))} × ${fmtNum(Math.round(st.module.rows * rowPitch(g0)))} mm · ${modInFlight ? 'calcolo dei passaggi…' : `filo in vista ${Math.round(editorVisible)} mm per modulo`} · filo scelto: ${nP} pezz${nP === 1 ? 'o' : 'i'}, ${bandNote()}; pieno = ingresso, anello = dove finire`; return; }
    if (reroute && !editorOpen) { $('status').textContent = 'Ridisegni un passaggio: trascina i pallini pieni, clic sulla linea per aggiungerne uno, doppio clic o clic destro su un pallino per toglierlo. Invio o Spazio = fatto, Esc = com’era prima, Canc = automatico.'; return; }
    if (routing) { $('status').textContent = 'Calcolo dei passaggi…'; return; }
    if (moduleView) { $('status').textContent = moduleCopyNote; return; }
    if (!result) return;
    const m = result.metrics;
    if (!m.legs) { $('status').textContent = 'Griglia vuota: disegna con il clic.'; return; }
    const mm = (x: number) => `${Math.round(x)} mm`;
    // le strisce del risultato (spostando il pattern ce n'è una tagliata anche in alto)
    const nAreas = (st.route.areas ?? []).length;
    const nStrips = st.route.strips && !nAreas ? new Set(result.colors.map((c) => c.strip ?? 0)).size : 0;
    const stops = result.colors.length;
    $('status').textContent = (nAreas ? `${nAreas} blocch${nAreas === 1 ? 'o' : 'i'}, ${stops} stop · ` : nStrips > 1 ? `${nStrips} strisce, ${stops} stop · ` : '') + `${stitchCount(result).toLocaleString('it-IT')} punti · ${Math.round(m.legs).toLocaleString('it-IT')} diagonali · passaggi in vista ${mm(m.visibleMm)} · ripassi ${mm(m.retraceMm)} · vertice-vertice ${mm(m.verticalMm)} · nascosti ${mm(m.hiddenMm)} · ${m.jumps} salt${m.jumps === 1 ? 'o' : 'i'}`;
  }

  // ---- I passaggi in un processo a parte (Web Worker) ----------------------------
  // Il calcolo sul giornale intero prende mezzo secondo o più: fatto qui bloccava la pagina. Nel
  // worker la pagina resta libera: i punti si vedono subito, i passaggi arrivano appena pronti.
  // Una richiesta vecchia che arriva dopo una nuova si scarta.
  let routing = false;
  let routeRequest = 0;
  /**
   * UNA RICHIESTA ALLA VOLTA (Lorenzo, 2026-11-25, trascinando i pallini di Ridisegna passaggio: «è ancora molto
   * lento»): ogni spostamento mandava un calcolo al worker, che li faceva tutti in fila, anche quelli già vecchi. Ora
   * mentre il worker lavora si tiene solo l'ultima richiesta, e parte quando arriva il risultato.
   */
  let routeInFlight = false, routePending = false;
  let worker: Worker | null = null;
  try {
    worker = new Worker(new URL('./routing.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; result?: RouteResult; error?: string }>) => {
      routeInFlight = false;
      if (e.data.result) e.data.result = withForcedNow(e.data.result);
      // c'è una richiesta più nuova in attesa: si mostra questo risultato (il passaggio intanto si muove) e si parte con quella
      if (routePending) {
        routePending = false;
        if (!e.data.error && e.data.result && !editorOpen) { result = e.data.result; lastReal = { result, geom: { ...requestGeom } }; if (moduleView) showModulePasses(); draw(); }
        recompute();
        return;
      }
      if (e.data.id !== routeRequest) return;
      routing = modInFlight;
      if (e.data.error) { if (!editorOpen) result = null; $('status').textContent = 'Errore nei passaggi: ' + e.data.error; return; }
      // nell'editor vale il percorso del modulo, che arriva dal suo worker: il ricamo si tiene per dopo
      if (editorOpen) { if (e.data.result) lastReal = { result: e.data.result, geom: { ...requestGeom } }; return; }
      result = e.data.result ?? null;
      lastReal = result ? { result, geom: { ...requestGeom } } : null; // la geometria della richiesta, non quella di adesso
      if (moduleView) showModulePasses();
      draw();
    };
  } catch { worker = null; /* senza worker si calcola qui, come prima */ }

  function recompute(): void {
    routeRequest++;
    if (worker && routeInFlight) { routePending = true; routing = true; return; }
    // in vista modulo si calcola il ricamo vero (il modulo ripetuto), non la vista
    const saved = moduleView && realDesign && st.module ? { grid: st.grid, cells: st.cells } : null;
    if (saved) { st.grid = realDesign!.grid; st.cells = tileReal(realDesign!.grid, st.module!); }
    const inp = routeInput();
    if (saved) { st.grid = saved.grid; st.cells = saved.cells; }
    const ar = clampArea(st.grid, st.area);
    routeGeom = { grid: inp.grid, dx: inp.dx, dy: inp.dy, i0: ar ? ar.r0 : 0, j0: ar ? 2 * ar.c0 : 0 };
    requestGeom = { ...routeGeom };
    if (worker) {
      routing = true;
      routeInFlight = true;
      worker.postMessage({ id: routeRequest, grid: inp.grid, cells: inp.cells, params: inp.params });
      return;
    }
    try {
      result = routeAll(inp.grid, inp.cells, inp.params);
      lastReal = { result, geom: { ...requestGeom } };
      if (moduleView) showModulePasses();
    } catch (e) {
      result = null;
      $('status').textContent = 'Errore nei passaggi: ' + (e as Error).message;
      console.error(e);
    }
  }

  /** Ricalcola e ridisegna: i punti subito, i passaggi quando il worker ha finito. */
  function update(): void {
    if (editorOpen) { editorRoute(); draw(); syncSteps(false); return; } // nell'editor: solo il modulo (nel suo worker)
    if (moduleView) { result = null; recompute(); draw(); return; }
    recompute();
    draw();
    if (st.module) patternPosNote(); // i margini della fascia cambiano con le misure e con la forma
  }

  // Ridisegna nitido dopo uno zoom (quando la rotella si ferma) e quando la tela cambia misura.
  function onZoom(): void {
    window.clearTimeout(zoomTimer);
    zoomTimer = window.setTimeout(() => { if (Math.abs((pz?.getZoom() || 1) - renderZoom) > 1e-3) draw(); }, 150);
  }
  onZoomHook = onZoom;
  new ResizeObserver(() => { if (root.isConnected) draw(); }).observe($('canvas'));

  // ---- campi ------------------------------------------------------------------
  function syncFields(): void {
    num('sizeW').value = fmtNum(Math.round(target.w * 10) / 10);
    num('sizeH').value = fmtNum(Math.round(target.h * 10) / 10);
    num('cellW').value = fmtNum(st.grid.cellW);
    num('cellH').value = fmtNum(st.grid.cellH);
    num('overlap').value = fmtNum(st.grid.overlapPct ?? 0);
    num('jumpMm').value = fmtNum(st.route.jumpMm);
    num('maxStitch').value = fmtNum(st.stitch.maxStitchMm);
    num('travelStitch').value = fmtNum(st.stitch.travelStitchMm);
    $<HTMLInputElement>('straightHidden').checked = st.stitch.straightHidden === true;
    $<HTMLInputElement>('fixedDir').checked = st.route.fixedDirection;
    $<HTMLInputElement>('byBlocks').checked = st.route.blocks !== false;
    $<HTMLInputElement>('baseWhole').checked = st.route.baseWhole !== false;
    $<HTMLInputElement>('noVisible').checked = st.route.noVisible === true;
    $<HTMLInputElement>('noVisibleBar').checked = st.route.noVisible === true;
    $<HTMLInputElement>('shortJumps').checked = st.route.shortJumps === true;
    $<HTMLInputElement>('backward').checked = st.route.backward !== false;
    $<HTMLInputElement>('trimJumps').checked = st.route.trimJumps !== false;
    $<HTMLInputElement>('relocate').checked = st.route.relocate === true;
    num('zoneGap').value = fmtNum(st.route.zones?.gapMm ?? DEFAULT_ZONES.gapMm);
    num('zoneMax').value = fmtNum(st.route.zones?.maxMm ?? DEFAULT_ZONES.maxMm);
    num('stripRows').value = String(st.route.strips?.rows ?? 0);
    num('stripShift').value = fmtNum(st.route.strips?.shiftMm ?? 0);
    num('stripShift').disabled = !st.route.strips;
    num('zoneGap').disabled = num('zoneMax').disabled = st.route.blocks === false;
    syncSegmented();
  }

  function syncSegmented(): void {
    const mark = (sel: string, on: (b: HTMLButtonElement) => boolean) => root.querySelectorAll<HTMLButtonElement>(sel).forEach((b) => {
      const yes = on(b);
      b.classList.toggle('rg-segmented__item--active', yes);
      b.setAttribute('aria-pressed', yes ? 'true' : 'false');
    });
    mark('#modeSel .rg-segmented__item', (b) => b.dataset.mode === mode);
    mark('#sizeSel .rg-segmented__item', (b) => Number(b.dataset.size) === brushSize);
    mark('#stitchSel .rg-segmented__item', (b) => b.dataset.stitch === brushStitch);
    mark('#topLegSel .rg-segmented__item', (b) => b.dataset.leg === st.route.topLeg);
    mark('#passOrderSel .rg-segmented__item', (b) => b.dataset.order === (st.route.passOrder ?? DEFAULT_ROUTE.passOrder));
    const rt = st.route.costs?.retrace ?? RETRACE_PRESETS.vista;
    mark('#retraceSel .rg-segmented__item', (b) => RETRACE_PRESETS[b.dataset.retrace as RetracePreset] === rt);
    $('modeHelp').textContent = MODE_HELP[mode];
    const cv = root.querySelector('#canvas');
    if (cv) for (const m of ['pan', 'paint', 'fill', 'erase', 'group', 'cut']) cv.classList.toggle('cs-mode-' + m, m === mode);
    for (const id of ['sizeSel', 'stitchSel', 'editThreads']) root.querySelectorAll<HTMLButtonElement>('#' + id + ' button').forEach((b) => { b.disabled = mode === 'group' || mode === 'cut'; });
  }

  const clampInt = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

  /** Con l'immagine e la proporzione bloccata, l'altezza del ricamo segue la larghezza. */
  function ratioHeight(w: number): number {
    if (!$<HTMLInputElement>('keepRatio').checked) return target.h;
    if (shapeDims) return (w * shapeDims.h) / shapeDims.w;
    return image ? (w * image.h) / image.w : target.h;
  }
  /** La misura della forma letta dal file (con la larghezza reale): la proporzione del ricamo. */
  let shapeDims: { w: number; h: number } | null = null;

  /**
   * Le misure comandano la griglia (Lorenzo, 2026-09-24): larghezza e altezza del ricamo, cella e
   * sormonto → colonne e righe. Se il disegno è ancora quello uscito dall'immagine, si rifà sulla
   * griglia nuova; se l'hai ritoccato a mano, si tiene com'è e si taglia/allarga.
   */
  function onSizeChange(ev?: Event): void {
    const id = (ev?.target as HTMLElement | undefined)?.id;
    const w = Math.max(1, readNum('sizeW') || target.w);
    let h = Math.max(1, readNum('sizeH') || target.h);
    if (id !== 'sizeH') h = ratioHeight(w);
    else if (image || shapeDims) $<HTMLInputElement>('keepRatio').checked = false; // l'altezza scritta a mano sblocca la proporzione
    resizeTo(w, h);
  }
  /** La fascia al centro del pezzo, in altezza, sulla griglia `g` (con la forma: fra la sua prima e ultima riga). */
  function centerBand(g: GridSpec): void {
    const m = st.module;
    if (!m) return;
    const mask = pieceShape ? cellMask(g, pieceShape) : null;
    let r0 = -1, r1 = -1;
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (!mask || mask[r * g.cols + c]) { if (r0 < 0) r0 = r; r1 = r; break; }
    if (r0 >= 0) m.offset = { dr: Math.round((r0 + r1 + 1) / 2 - m.rows / 2), dc: m.offset?.dc ?? 0 };
  }
  /** Alla prossima griglia, la fascia va al centro del pezzo (una forma appena caricata). */
  let centerBandOnNextResize = false;
  /** Il ricamo a w × h mm: la griglia si rifà, col modulo, l'immagine o il disegno di prima. */
  function resizeTo(w: number, h: number): void {
    if (moduleView) exitModuleView();
    target = { w, h };
    const next = gridForSize(w, h, readNum('cellW') || st.grid.cellW, readNum('cellH') || st.grid.cellH, readNum('overlap') || 0);
    pushUndo();
    if (st.module && centerBandOnNextResize) { centerBandOnNextResize = false; centerBand(next); }
    if (st.module) st.cells = tileReal(next, st.module);
    else if (image && fromImage) st.cells = knitFromImage(next, image.px, threadRgb(), knitOpts());
    else st.cells = resizeCells(st.grid, next, st.cells);
    st.grid = next;
    st.area = clampArea(st.grid, st.area);
    syncFields();
    update();
  }
  for (const id of ['sizeW', 'sizeH', 'cellW', 'cellH', 'overlap']) num(id).addEventListener('change', onSizeChange);
  // ---- la forma: caricare, ruoli, larghezza reale, togliere ----
  /** La forma dal file letto, alla larghezza reale; i ruoli restano quelli scelti, salvo un file nuovo. */
  function buildShape(fresh: boolean): void {
    if (!shapeSrc) return;
    const rw = readNum('shapeRealW');
    const n = normalizeContours(applyRealWidth(shapeSrc.result, rw > 0 ? rw : null));
    if (!n.contours.length) { $('shapeStatus').textContent = `${shapeSrc.name}: nessun contorno leggibile.`; return; }
    pieceShape = { contours: n.contours, roles: fresh || !pieceShape ? autoRoles(n.contours) : pieceShape.roles, name: shapeSrc.name };
    shapeDims = { w: n.w, h: n.h };
    shapeVersion++;
    $('shapeBox').hidden = false;
    buildShapeRoles();
    // il ricamo prende la misura della forma
    $<HTMLInputElement>('keepRatio').checked = true;
    // la fascia, su una forma nuova, al centro del pezzo (in altezza): poi i margini si scelgono
    if (fresh && st.module && isBand(st.module)) centerBandOnNextResize = true;
    resizeTo(n.w, n.h);
    shapeNote();
  }
  function shapeNote(): void {
    if (!pieceShape || !shapeDims) return;
    const outlines = pieceShape.contours.filter((c) => c.closed && pieceShape!.roles[c.color] === 'outline').length;
    const holes = pieceShape.contours.filter((c) => c.closed && pieceShape!.roles[c.color] === 'void').length;
    const m = maskFor(st.grid), inside = m ? m.reduce((a, v) => a + v, 0) : 0;
    const reliefs = pieceShape.contours.filter((c) => c.closed && pieceShape!.roles[c.color] === 'relief').length;
    const rl = reliefFor(st.grid), light = rl ? rl.reduce((a, v, i) => a + (v && (!m || m[i]) ? 1 : 0), 0) : 0;
    const scarico = reliefs ? ` Scarico: ${reliefs} are${reliefs === 1 ? 'a' : 'e'}, ${light} celle a una passata.` : '';
    $('shapeStatus').textContent = outlines
      ? `${pieceShape.name}: ${fmtNum(Math.round(shapeDims.w))} × ${fmtNum(Math.round(shapeDims.h))} mm, ${outlines} perimetr${outlines === 1 ? 'o' : 'i'}${holes ? `, ${holes} aree vuote` : ''}; ${inside} celle su ${st.grid.cols * st.grid.rows} dentro.${scarico}`
      : reliefs ? `${pieceShape.name}: nessun perimetro, si ricama tutta la griglia.${scarico}`
      : `${pieceShape.name}: nessun perimetro chiuso. Scegli «Perimetro» per un colore qui sotto.`;
  }
  const ROLE_NAMES: Array<[ShapeRole | '', string]> = [['', '— (ignora)'], ['outline', 'Perimetro'], ['void', 'Area vuota'], ['relief', 'Area di scarico (1 passata)']];
  function buildShapeRoles(): void {
    const host = $('shapeRoles');
    host.innerHTML = '';
    if (!pieceShape) return;
    const counts = new Map<string, number>();
    for (const c of pieceShape.contours) counts.set(c.color, (counts.get(c.color) ?? 0) + 1);
    for (const [color, n] of counts) {
      const row = document.createElement('li');
      row.className = 'rg-color-map__row';
      const sw = document.createElement('span');
      sw.className = 'rg-color-map__swatch';
      sw.style.setProperty('--swatch', color);
      const code = document.createElement('span');
      code.className = 'rg-color-map__code';
      code.textContent = color.toUpperCase() + ' ';
      const meta = document.createElement('span');
      meta.className = 'rg-color-map__meta';
      meta.textContent = `${n} contorn${n === 1 ? 'o' : 'i'}`;
      code.appendChild(meta);
      const sel = document.createElement('select');
      sel.className = 'rg-select rg-color-map__target';
      sel.setAttribute('aria-label', `Ruolo per ${color}`);
      for (const [v, label] of ROLE_NAMES) { const o = document.createElement('option'); o.value = v; o.textContent = label; o.selected = (pieceShape.roles[color] ?? '') === v; sel.appendChild(o); }
      sel.addEventListener('change', () => { if (!pieceShape) return; pieceShape.roles[color] = sel.value as ShapeRole | ''; shapeVersion++; update(); shapeNote(); });
      row.append(sw, code, sel);
      host.appendChild(row);
    }
  }
  $<HTMLInputElement>('shapeInput').addEventListener('change', (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    (ev.target as HTMLInputElement).value = '';
    if (!file) return;
    file.text().then((text) => {
      try {
        const result = /\.dxf$/i.test(file.name) ? parseDxfToContours(text) : parseSvgToContours(text);
        shapeSrc = { result, name: file.name };
        num('shapeRealW').value = '0';
        buildShape(true);
      } catch (err) {
        $('shapeStatus').textContent = `${file.name}: non leggibile (${(err as Error).message}).`;
      }
    });
  });
  num('shapeRealW').addEventListener('change', () => buildShape(false));
  $('shapeOffBtn').addEventListener('click', () => {
    shapeSrc = null; pieceShape = null; shapeDims = null; shapeVersion++;
    $('shapeBox').hidden = true;
    $('shapeStatus').textContent = 'Nessuna forma: si ricama tutto il rettangolo.';
    update();
  });
  // ---- SPOSTA E CENTRA (Lorenzo, 2026-10-07: «spostare dx/sx alto/basso il ricalcolo del pattern composto
  // dei moduli per fare i centraggi»): la griglia delle copie si sposta sul pezzo, una V o una riga alla
  // volta; il modulo resta quello (Inizio, nella vista modulo, invece lo ruota).
  /** Le righe del pezzo: dalla prima all'ultima con almeno una cella dentro la forma (senza forma, tutto il ricamo). */
  const pieceRows = (): [number, number] => {
    const g = realGrid(), mask = maskFor(g);
    if (!mask) return [0, g.rows - 1];
    let r0 = -1, r1 = -1;
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (mask[r * g.cols + c]) { if (r0 < 0) r0 = r; r1 = r; break; }
    return r0 < 0 ? [0, g.rows - 1] : [r0, r1];
  };
  /** I margini della fascia sul pezzo, in righe: sopra (dalla prima riga del pezzo) e sotto (fino all'ultima). */
  const bandMargins = (): { top: number; bottom: number } => {
    const m = st.module!, [r0, r1] = pieceRows(), dr = m.offset?.dr ?? 0;
    return { top: dr - r0, bottom: r1 + 1 - (dr + m.rows) };
  };
  const patternPosNote = () => {
    const m = st.module;
    if (!m) return;
    $('bandPosBox').hidden = !isBand(m);
    if (isBand(m)) {
      const p = rowPitch(realGrid()), mm = (rows: number) => fmtNum(Math.round(rows * p * 10) / 10);
      const { top, bottom } = bandMargins();
      const dc = m.offset?.dc ?? 0, sdc = dc > m.cols / 2 ? dc - m.cols : dc;
      if (document.activeElement !== num('bandTop')) num('bandTop').value = mm(top);
      if (document.activeElement !== num('bandBottom')) num('bandBottom').value = mm(bottom);
      const hMm = fmtNum(Math.round(((m.rows - 1) * p + realGrid().cellH) * 10) / 10);
      $('patternPosInfo').textContent = `Fascia di ${m.rows} righe (${hMm} mm): sopra ${top} righe di base, sotto ${bottom}`
        + (top < 0 || bottom < 0 ? ' — la fascia esce dal pezzo e lì è tagliata' : '')
        + (sdc ? `; spostata di ${Math.abs(sdc)} V ${sdc < 0 ? 'a sinistra' : 'a destra'}.` : '.');
      return;
    }
    const sgn = (v: number, n: number) => (v > n / 2 ? v - n : v);
    const dc = sgn(m.offset?.dc ?? 0, m.cols), dr = sgn(m.offset?.dr ?? 0, m.rows);
    $('patternPosInfo').textContent = !dc && !dr
      ? 'Il modulo comincia nell’angolo in alto a sinistra del ricamo.'
      : `Spostato di ${Math.abs(dc)} V ${dc < 0 ? 'a sinistra' : 'a destra'} e ${Math.abs(dr)} righe ${dr < 0 ? 'in su' : 'in giù'} (${fmtNum(Math.round(dc * st.grid.cellW * 10) / 10)} × ${fmtNum(Math.round(dr * rowPitch(st.grid) * 10) / 10)} mm).`;
  };
  const setPatternOffset = (dr: number, dc: number) => {
    const m = st.module;
    if (!m) return;
    if (moduleView) exitModuleView();
    pushUndo();
    // la fascia non gira: la sua riga è quella, e può uscire dal pezzo solo finché ne resta una riga dentro
    const rr = isBand(m) ? Math.max(1 - m.rows, Math.min(st.grid.rows - 1, Math.round(dr))) : ((Math.round(dr) % m.rows) + m.rows) % m.rows;
    m.offset = { dr: rr, dc: ((Math.round(dc) % m.cols) + m.cols) % m.cols };
    st.cells = tileReal(st.grid, m);
    update();
    patternPosNote();
  };
  root.querySelectorAll<HTMLButtonElement>('#patternPosBox [data-pmove]').forEach((b) => b.addEventListener('click', () => {
    const m = st.module;
    if (!m) return;
    const d = b.dataset.pmove, o = m.offset ?? { dr: 0, dc: 0 };
    setPatternOffset(o.dr + (d === 'down' ? 1 : d === 'up' ? -1 : 0), o.dc + (d === 'right' ? 1 : d === 'left' ? -1 : 0));
  }));
  $('centerPatternBtn').addEventListener('click', () => {
    const m = st.module;
    if (!m) return;
    // il centro della forma (le celle dentro) o del ricamo, in celle
    const g = st.grid, mask = maskFor(g);
    let c0 = 0, c1 = g.cols - 1, r0 = 0, r1 = g.rows - 1;
    if (mask) {
      c0 = g.cols; c1 = -1; r0 = g.rows; r1 = -1;
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (mask[r * g.cols + c]) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
      if (c1 < 0) { c0 = 0; c1 = g.cols - 1; r0 = 0; r1 = g.rows - 1; }
    }
    setPatternOffset(Math.round((r0 + r1 + 1) / 2 - m.rows / 2), Math.round((c0 + c1 + 1) / 2 - m.cols / 2));
  });
  /** Un margine della fascia scritto in mm: la fascia si sposta a righe intere, l'altro margine segue. */
  const onBandMargin = (which: 'top' | 'bottom') => {
    const m = st.module;
    if (!m || !isBand(m)) return;
    const v = readNum(which === 'top' ? 'bandTop' : 'bandBottom');
    if (!Number.isFinite(v)) { patternPosNote(); return; }
    const rows = Math.round(v / rowPitch(realGrid())), [r0, r1] = pieceRows();
    setPatternOffset(which === 'top' ? r0 + rows : r1 + 1 - rows - m.rows, m.offset?.dc ?? 0);
  };
  num('bandTop').addEventListener('change', () => onBandMargin('top'));
  num('bandBottom').addEventListener('change', () => onBandMargin('bottom'));
  $<HTMLInputElement>('keepRatio').addEventListener('change', () => { if ($<HTMLInputElement>('keepRatio').checked) onSizeChange(); });

  num('jumpMm').addEventListener('change', () => { st.route.jumpMm = Math.max(0, readNum('jumpMm') || 0); syncFields(); update(); });
  num('maxStitch').addEventListener('change', () => { st.stitch.maxStitchMm = Math.min(12, Math.max(1, readNum('maxStitch') || DEFAULT_STITCH.maxStitchMm)); syncFields(); });
  $<HTMLInputElement>('straightHidden').addEventListener('change', (e) => { st.stitch.straightHidden = (e.target as HTMLInputElement).checked; syncFields(); draw(); showStatus(); });
  num('travelStitch').addEventListener('change', () => { st.stitch.travelStitchMm = Math.min(12, Math.max(0.5, readNum('travelStitch') || DEFAULT_STITCH.travelStitchMm)); syncFields(); });
  $<HTMLInputElement>('trimJumps').addEventListener('change', (e) => { st.route.trimJumps = (e.target as HTMLInputElement).checked; syncFields(); });
  $<HTMLInputElement>('relocate').addEventListener('change', (e) => { st.route.relocate = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  $<HTMLInputElement>('baseWhole').addEventListener('change', (e) => { st.route.baseWhole = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  // anche nella barra (nell'editor del modulo i parametri del ricamo non si vedono: Lorenzo, «non riesco a sbloccarli»)
  $<HTMLInputElement>('shortJumps').addEventListener('change', (e) => { st.route.shortJumps = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  $<HTMLInputElement>('backward').addEventListener('change', (e) => { st.route.backward = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  for (const id of ['noVisible', 'noVisibleBar']) $<HTMLInputElement>(id).addEventListener('change', (e) => { st.route.noVisible = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  $<HTMLInputElement>('byBlocks').addEventListener('change', (e) => { st.route.blocks = (e.target as HTMLInputElement).checked; syncFields(); update(); });
  const setZones = () => {
    st.route.zones = {
      gapMm: Math.max(0, readNum('zoneGap') ?? DEFAULT_ZONES.gapMm),
      maxMm: Math.max(10, readNum('zoneMax') ?? DEFAULT_ZONES.maxMm),
    };
    syncFields(); update();
  };
  num('zoneGap').addEventListener('change', setZones);
  num('zoneMax').addEventListener('change', setZones);
  const setStrips = () => {
    const rows = Math.max(0, Math.round(readNum('stripRows') || 0));
    const shiftMm = Number.isFinite(readNum('stripShift')) ? readNum('stripShift') : 0;
    st.route.strips = rows > 0 ? { rows, shiftMm } : null;
    syncFields(); update();
  };
  num('stripRows').addEventListener('change', setStrips);
  num('stripShift').addEventListener('change', setStrips);
  $<HTMLInputElement>('fixedDir').addEventListener('change', (e) => { st.route.fixedDirection = (e.target as HTMLInputElement).checked; update(); });
  $<HTMLInputElement>('showPaths').addEventListener('change', (e) => { showPaths = (e.target as HTMLInputElement).checked; draw(); });
  $<HTMLInputElement>('showGuide').addEventListener('change', (e) => { showGuide = (e.target as HTMLInputElement).checked; draw(); });
  $<HTMLInputElement>('showNums').addEventListener('change', (e) => { showNums = (e.target as HTMLInputElement).checked; draw(); });
  $<HTMLInputElement>('showOrder').addEventListener('change', (e) => { showOrder = (e.target as HTMLInputElement).checked; orderUpTo = Infinity; draw(); });
  $<HTMLInputElement>('orderUpTo').addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    const v = Number(el.value);
    orderUpTo = v >= Number(el.max) ? Infinity : v;
    draw();
  });
  $('cutClear').addEventListener('click', () => {
    const n = st.cuts.length;
    if (!n || !window.confirm(n === 1 ? 'Togliere il salto a mano?' : `Togliere tutti i ${n} salti a mano?`)) return;
    st.cuts = [];
    update();
  });
  $<HTMLInputElement>('showGrid').addEventListener('change', (e) => { showGrid = (e.target as HTMLInputElement).checked; draw(); });
  $<HTMLInputElement>('showRetouch').addEventListener('change', (e) => { showRetouch = (e.target as HTMLInputElement).checked; drawRetouch(); });
  {
    // sul contenitore: un bottone spento non riceve il mouse
    const tip = $('retouchResetBtn').closest('.rg-tooltip') as HTMLElement;
    const peek = (on: boolean) => () => { if (peekRetouch !== on) { peekRetouch = on; drawRetouch(); } };
    tip.addEventListener('mouseenter', peek(true)); tip.addEventListener('mouseleave', peek(false));
    $('retouchResetBtn').addEventListener('focus', peek(true)); $('retouchResetBtn').addEventListener('blur', peek(false));
  }

  const setMode = (m: Mode) => {
    const was = mode;
    mode = m;
    // Scegli modulo cambia la tela (l'immagine intera al posto del modulo)
    if ((m === 'pick') !== (was === 'pick')) { pickDrag = null; draw(); }
    if (m === 'order') orderClicks = 0;
    if (m !== 'reroute') reroute = null;
    if (m !== 'group' && m !== 'area') { polyDraft = null; zoneHoverPt = null; } // un contorno lasciato a metà si annulla
    if (m !== 'select') { if (floating) commitFloating(); sel = null; selDrag = null; }
    if (zoneSel && zoneSel.kind !== m) { zoneSel = null; zoneEdit = null; }
    bandDrag = null;
    $('bandsAutoBtn').hidden = m !== 'bands';
    if (m === 'bands' || was === 'bands') drawEditorMarks();
    // senza passaggi visibili non c'è niente da cliccare
    if (m === 'cut' && !showPaths) { showPaths = true; $<HTMLInputElement>('showPaths').checked = true; draw(); }
    syncSegmented(); hideBrush(); drawGroups(); drawStamp(); drawSelection(); syncRetouchBtn(); showStatus();
  };
  root.querySelectorAll<HTMLButtonElement>('#modeSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode as Mode)));
  root.querySelectorAll<HTMLButtonElement>('#sizeSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => { brushSize = Number(b.dataset.size) || 1; syncSegmented(); }));
  root.querySelectorAll<HTMLButtonElement>('#retraceSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => {
    st.route.costs = { ...(st.route.costs ?? {}), retrace: RETRACE_PRESETS[b.dataset.retrace as RetracePreset] };
    syncSegmented(); update();
  }));
  root.querySelectorAll<HTMLButtonElement>('#passOrderSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => { st.route.passOrder = b.dataset.order as 'row' | 'stitch' | 'auto'; syncSegmented(); update(); }));
  root.querySelectorAll<HTMLButtonElement>('#stitchSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => { brushStitch = b.dataset.stitch as BrushStitch; syncSegmented(); }));
  root.querySelectorAll<HTMLButtonElement>('#topLegSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => {
    st.route.topLeg = b.dataset.leg as Leg;
    syncSegmented();
    update();
  }));

  // ---- fili -------------------------------------------------------------------
  const asHex6 = (c: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#1a1a1a');

  function buildThreads(): void {
    const host = $('threads');
    // LO SCROLL CHE SALTAVA (Lorenzo, 2026-10-07: «quando clicco i bottoni bassi dei colori mi scrolla in
    // automatico in alto»): la lista si rifà da capo, per un attimo il pannello si accorcia e il browser lo
    // riporta in cima, e il bottone cliccato sparisce col suo focus. Si tengono lo scroll e il focus.
    const scrollers: Array<[HTMLElement, number]> = [];
    for (let el: HTMLElement | null = host.parentElement; el; el = el.parentElement) if (el.scrollTop) scrollers.push([el, el.scrollTop]);
    const winY = window.scrollY;
    const focusables = () => [...host.querySelectorAll<HTMLElement>('button, input, select')];
    const focusAt = document.activeElement instanceof HTMLElement && host.contains(document.activeElement) ? focusables().indexOf(document.activeElement) : -1;
    host.innerHTML = '';
    const used = new Map<number, number>();
    for (const m of st.cells.values()) used.set(m.color, (used.get(m.color) ?? 0) + 1);
    st.threads.forEach((t, i) => {
      const active = i === activeThread;
      const isBase = st.route.base?.color === i;
      const li = document.createElement('li');
      li.className = 'rg-color-map__row cs-thread' + (active ? ' cs-thread--active' : '');

      // il colore: il quadratino apre il selettore del colore
      const colorLbl = document.createElement('label');
      colorLbl.className = 'cs-thread__color';
      const sw = document.createElement('span');
      sw.className = 'rg-color-map__swatch';
      sw.style.setProperty('--swatch', t.hex);
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.className = 'rg-u-visually-hidden';
      picker.value = asHex6(t.hex);
      picker.setAttribute('aria-label', `Colore del filo ${i + 1}`);
      picker.addEventListener('input', () => {
        t.hex = picker.value;
        sw.style.setProperty('--swatch', t.hex);
        hex.textContent = t.hex.toUpperCase() + ' ';
        draw();
      });
      picker.addEventListener('change', () => buildThreads());
      colorLbl.append(sw, picker);

      // il codice è il bottone che sceglie il filo del pennello (raggiungibile da tastiera)
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'rg-color-map__code cs-thread__pick';
      pick.setAttribute('aria-pressed', active ? 'true' : 'false');
      const hex = document.createTextNode(t.hex.toUpperCase() + ' ');
      const meta = document.createElement('span');
      meta.className = 'rg-color-map__meta';
      const who = active ? 'pennello · ' : '';
      meta.textContent = who + (isBase ? 'base · tutta la griglia · primo ago' : `ago ${i + 1} · ${used.get(i) ?? 0} celle`);
      pick.append(hex, meta);
      pick.addEventListener('click', () => { activeThread = i; buildThreads(); });

      const aside = document.createElement('span');
      aside.className = 'rg-cluster cs-thread__controls'; // seconda riga, sotto il codice: in una riga sola schiacciava il testo
      // le passate di questo filo
      const pass = document.createElement('span');
      pass.className = 'rg-field-with-unit rg-field-with-unit--compact';
      const passIn = document.createElement('input');
      passIn.type = 'text';
      passIn.inputMode = 'numeric';
      passIn.maxLength = 1;
      passIn.className = 'rg-input rg-input--numeric';
      passIn.value = String(passesOf(i));
      passIn.setAttribute('aria-label', `Passate del filo ${i + 1}, da 1 a 9`);
      passIn.title = 'Passate su ogni diagonale di questo filo';
      passIn.addEventListener('change', () => {
        t.passes = clampInt(parseNum(passIn.value) || 1, 1, 9);
        passIn.value = String(t.passes);
        update();
      });
      const passU = document.createElement('span');
      passU.textContent = 'pass';
      pass.append(passIn, passU);
      aside.appendChild(pass);
      // lo stop acceso o spento nell'anteprima
      const vis = document.createElement('label');
      vis.className = 'rg-toggle';
      vis.title = 'Mostra o nascondi questo stop nell’anteprima (il ricamo non cambia)';
      const visIn = document.createElement('input');
      visIn.type = 'checkbox';
      visIn.checked = !t.hidden;
      visIn.setAttribute('aria-label', `Mostra lo stop del filo ${i + 1}`);
      visIn.addEventListener('change', () => { t.hidden = !visIn.checked; draw(); });
      const visTrack = document.createElement('span');
      visTrack.className = 'rg-toggle__track';
      const visTxt = document.createElement('span');
      visTxt.textContent = 'Vedi';
      vis.append(visIn, visTrack, visTxt);
      aside.appendChild(vis);
      // ordine e togli: bottoni a icona con suggerimento (DS)
      const iconBtn = (tip: string, id: string, svg: string, danger: boolean, onClick: () => void) => {
        const grp = document.createElement('span');
        grp.className = 'rg-action-group';
        const wrap = document.createElement('span');
        wrap.className = 'rg-tooltip rg-tooltip--end'; // in fondo alla riga: il suggerimento si apre verso sinistra, non sborda
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rg-icon-button rg-icon-button--full' + (danger ? ' rg-icon-button--danger' : '');
        b.setAttribute('aria-labelledby', id);
        b.innerHTML = svg;
        b.addEventListener('click', onClick);
        const tt = document.createElement('span');
        tt.className = 'rg-tooltip__text';
        tt.setAttribute('role', 'tooltip');
        tt.id = id;
        tt.textContent = tip;
        wrap.append(b, tt);
        grp.appendChild(wrap);
        return grp;
      };
      if (source) {
        // IL CONTAGOCCE (Lorenzo: «posso fare il picker dei 3 colori blu che voglio»): un clic sull'immagine
        // e il filo prende quel colore. Icona disegnata come quelle del DS (24, 1.5, squadrata).
        aside.appendChild(iconBtn(`Prendi il colore del filo ${i + 1} dall’immagine`, `tip-drop-${i}`,
          '<svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M14 4l6 6M12 6l6 6M15 9L6 18H4v-2l9-9"/></svg>',
          false, () => startEyedrop(i)));
      }
      if (i > 0) {
        // la freccia su non c'è nello sprite del DS: tratto disegnato come le sue icone (24, 1.5, squadrato)
        aside.appendChild(iconBtn(`Cuci prima il filo ${i + 1}`, `tip-su-${i}`,
          '<svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 20V5M6 11l6-6 6 6"/></svg>',
          false, () => swapThreads(i - 1, i)));
      }
      if (st.threads.length > 1) {
        aside.appendChild(iconBtn(`Togli il filo ${i + 1} (si annulla con Annulla)`, `tip-via-${i}`,
          `<svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg>`,
          true, () => removeThread(i)));
      }
      li.append(colorLbl, pick, aside);
      host.appendChild(li);
    });
    buildEditThreads();
    syncBase();
    for (const [el, top] of scrollers) el.scrollTop = top;
    if (window.scrollY !== winY) window.scrollTo({ top: winY });
    if (focusAt >= 0) focusables()[focusAt]?.focus({ preventScroll: true });
  }

  // ---- il contagocce ----
  let eyedrop = -1;
  let eyeCanvas: { img: HTMLImageElement; ctx: CanvasRenderingContext2D } | null = null;
  function startEyedrop(i: number): void {
    if (!source) return;
    if (moduleView) exitModuleView();
    eyedrop = i;
    $('canvas').classList.add('cs-crop');
    $('status').textContent = `Clicca sull’immagine il colore del filo ${i + 1} (Esc annulla). L’immagine si vede intera mentre scegli.`;
    draw();
  }
  function stopEyedrop(): void {
    eyedrop = -1;
    $('canvas').classList.remove('cs-crop');
    draw();
  }
  /** Il colore dell'immagine sotto un punto (mm della tela): la media di un quadratino a piena risoluzione. */
  function sampleImage(p: { x: number; y: number }): string | null {
    if (!source) return null;
    const img = source.img;
    if (!eyeCanvas || eyeCanvas.img !== img) {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      eyeCanvas = { img, ctx };
    }
    const { w, h } = sizeMm();
    const cr = crop ?? { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    const px = cr.x + (p.x / w) * cr.w, py = cr.y + (p.y / h) * cr.h;
    if (px < 0 || py < 0 || px >= img.naturalWidth || py >= img.naturalHeight) return null;
    const rad = Math.max(1, Math.round((cr.w / st.grid.cols) * 0.3));
    const x0 = Math.max(0, Math.round(px) - rad), y0 = Math.max(0, Math.round(py) - rad);
    const d = eyeCanvas.ctx.getImageData(x0, y0, Math.min(2 * rad + 1, img.naturalWidth - x0), Math.min(2 * rad + 1, img.naturalHeight - y0)).data;
    const s = [0, 0, 0]; let n = 0;
    for (let k = 0; k < d.length; k += 4) { s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; }
    return n ? rgbToHex(s.map((v) => Math.round(v / n)) as [number, number, number]) : null;
  }
  /** La scelta «Filo di base»: nessuna, o uno dei fili. */
  function syncBase(): void {
    const base = st.route.base ?? null;
    const sel = $<HTMLSelectElement>('baseSel');
    sel.innerHTML = '';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '— nessuna';
    sel.appendChild(none);
    st.threads.forEach((t, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = `Filo ${i + 1} · ${t.hex.toUpperCase()}`;
      sel.appendChild(o);
    });
    sel.value = base ? String(base.color) : '';
    $('baseBox').hidden = !base;
    if (!base) return;
    root.querySelectorAll<HTMLButtonElement>('#baseStitchSel .rg-segmented__item').forEach((b) => {
      const on = b.dataset.bstitch === base.stitch;
      b.classList.toggle('rg-segmented__item--active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  $<HTMLSelectElement>('baseSel').addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value;
    // il punto della base parte da quello della generazione
    st.route.base = v === '' ? null : { color: Number(v), stitch: st.route.base?.stitch ?? knit.stitch };
    buildThreads();
    update();
  });
  root.querySelectorAll<HTMLButtonElement>('#baseStitchSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => {
    if (!st.route.base) return;
    st.route.base = { ...st.route.base, stitch: b.dataset.bstitch as Stitch };
    syncBase();
    update();
  }));

  /** I fili nella barra di modifica: un segmented di campioni, un clic sceglie quello del pennello. */
  function buildEditThreads(): void {
    const host = $('editThreads');
    host.innerHTML = '';
    st.threads.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rg-segmented__item' + (i === activeThread ? ' rg-segmented__item--active' : '');
      b.setAttribute('aria-label', `Filo ${i + 1} ${t.hex.toUpperCase()}`);
      b.setAttribute('aria-pressed', i === activeThread ? 'true' : 'false');
      b.title = `Filo ${i + 1} (${t.hex.toUpperCase()})`;
      const sw = document.createElement('span');
      sw.className = 'rg-color-map__swatch';
      sw.style.setProperty('--swatch', t.hex);
      b.appendChild(sw);
      b.addEventListener('click', () => { activeThread = i; orderClicks = 0; buildThreads(); if (editorOpen) draw(); if (mode === 'pan' || mode === 'erase') setMode('paint'); });
      host.appendChild(b);
    });
  }

  /** Scambia due aghi: cambia l'ordine di cucitura, non il disegno. */
  function swapThreads(a: number, b: number): void {
    const order = st.threads.map((_, i) => i);
    [order[a], order[b]] = [order[b], order[a]];
    permuteThreads(order);
  }
  /**
   * I fili in un altro ordine: `order[nuovo] = vecchio`. Tutto segue il filo: celle, modulo (V, fasce, forme
   * spostate, pezzi in ordine), base, filo del pennello. Prima lo scambio rimappava solo le celle, e col
   * modulo il ricamo, rifatto dal modulo, tornava ai colori di prima.
   */
  function permuteThreads(order: number[]): void {
    const re = new Map(order.map((old, nw) => [old, nw]));
    const to = (c: number) => re.get(c) ?? c;
    st.threads = order.map((o) => st.threads[o]);
    for (const m of st.cells.values()) m.color = to(m.color);
    if (realDesign) for (const m of realDesign.cells.values()) m.color = to(m.color);
    const mod = st.module;
    if (mod) {
      for (const mk of mod.marks) if (mk) mk.color = to(mk.color);
      const keys = <V,>(o: Record<number, V> | undefined) => (o ? Object.fromEntries(Object.entries(o).map(([k, v]) => [to(Number(k)), v])) as Record<number, V> : o);
      mod.bands = keys(mod.bands); mod.bandAt = keys(mod.bandAt); mod.whole = keys(mod.whole); mod.joins = keys(mod.joins);
      if (mod.ordered) mod.ordered = mod.ordered.map(to);
    }
    activeThread = to(activeThread);
    if (st.route.base) st.route.base = { ...st.route.base, color: to(st.route.base.color) };
    buildThreads();
    update();
  }
  /** DAL CHIARO ALLO SCURO (Lorenzo: «posso andare a lavorare dal chiaro a scuro»): la base per prima, poi gli altri dal più chiaro. */
  $('lightToDarkBtn').addEventListener('click', () => {
    const lum = (hex: string) => { const h = asHex6(hex); return 0.3 * parseInt(h.slice(1, 3), 16) + 0.59 * parseInt(h.slice(3, 5), 16) + 0.11 * parseInt(h.slice(5, 7), 16); };
    const base = st.route.base?.color;
    const rest = st.threads.map((_, i) => i).filter((i) => i !== base).sort((a, b) => lum(st.threads[b].hex) - lum(st.threads[a].hex));
    const order = base !== undefined ? [base, ...rest] : rest;
    if (order.every((o, i) => o === i)) { $('status').textContent = 'I fili sono già dal chiaro allo scuro.'; return; }
    pushUndo();
    permuteThreads(order);
  });

  /**
   * L'ORDINE CONSIGLIATO (ordine.ts; Lorenzo, 2026-11-26: «valutare quale filo far passare prima e quale dopo in base
   * al minor numero di salti… chiaro sotto scuro sopra»). Si provano gli ordini in un processo a parte e si mostrano
   * i migliori, coi loro salti; «Usa» li mette (si torna indietro con Annulla).
   */
  let orderWorker: Worker | null = null, orderReq = 0;
  $('orderBtn').addEventListener('click', () => {
    const out = $('orderOut');
    const hex = st.threads.map((t) => asHex6(t.hex));
    const inp = routeInput();
    const input: OrderInput = { grid: inp.grid, cells: inp.cells, params: { ...inp.params, ...(st.module ? routeParams() : {}) }, module: st.module ? cloneModule(st.module) : null, realGrid: realGrid(), hex };
    out.hidden = false;
    out.textContent = 'Provo gli ordini dei fili…';
    const id = ++orderReq;
    try { orderWorker?.terminate(); orderWorker = new Worker(new URL('./ordine.worker.ts', import.meta.url), { type: 'module' }); } catch { out.textContent = 'Questo browser non riesce a provare gli ordini.'; return; }
    orderWorker.onmessage = (e: MessageEvent<{ id: number; progress?: [number, number]; result?: OrderResult[]; error?: string }>) => {
      if (e.data.id !== orderReq) return;
      if (e.data.progress) { out.textContent = `Provo gli ordini dei fili… ${e.data.progress[0]} prove`; return; }
      if (e.data.error || !e.data.result) { out.textContent = 'Errore: ' + (e.data.error ?? 'nessun risultato'); return; }
      orderWorker?.terminate(); orderWorker = null;
      showOrders(e.data.result, hex);
    };
    orderWorker.postMessage({ id, input });
  });
  function showOrders(res: OrderResult[], hex: string[]): void {
    const out = $('orderOut');
    out.replaceChildren();
    const base = st.route.base?.color;
    const here = res.find((r) => r.order.every((o, i) => o === i));
    res.forEach((r, n) => {
      const row = document.createElement('div');
      row.className = 'rg-cluster';
      for (const o of r.order) {
        if (o === base) continue;
        const sw = document.createElement('span');
        sw.className = 'rg-color-map__swatch';
        sw.style.setProperty('--swatch', hex[o]);
        sw.title = hex[o];
        row.appendChild(sw);
      }
      const txt = document.createElement('span');
      txt.className = 'rg-field__help';
      const same = r.order.every((o, i) => o === i);
      txt.textContent = `${r.jumps} salti${r.darkUnder >= 1 ? ` · scuro sotto il chiaro: ${Math.round(r.darkUnder)}` : ' · chiaro sotto, scuro sopra'}${n === 0 ? ' · consigliato' : ''}${same ? ' · è quello di adesso' : ''}`;
      row.appendChild(txt);
      if (!same) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rg-button rg-button--outline rg-button--small';
        b.textContent = 'Usa';
        b.addEventListener('click', () => {
          // i fili cambiati intanto: l'ordine non vale più
          if (st.threads.length !== hex.length || st.threads.some((t, i) => asHex6(t.hex) !== hex[i])) { $('orderOut').textContent = 'I fili sono cambiati: premi di nuovo «Ordine consigliato».'; return; }
          pushUndo();
          permuteThreads(r.order);
          $('orderOut').textContent = `Ordine messo: ${r.jumps} salti. Annulla per tornare a quello di prima.`;
        });
        row.appendChild(b);
      }
      out.appendChild(row);
    });
    if (!here) {
      const p = document.createElement('span');
      p.className = 'rg-field__help';
      p.textContent = 'L’ordine di adesso non è fra i migliori provati.';
      out.appendChild(p);
    }
  }

  function removeThread(i: number): void {
    pushUndo();
    st.threads.splice(i, 1);
    for (const [k, m] of [...st.cells]) {
      if (m.color === i) st.cells.delete(k);
      else if (m.color > i) m.color--;
    }
    for (const [k, m] of [...st.retouch]) if (m && m.color >= i) st.retouch.set(k, m.color === i ? null : { ...m, color: m.color - 1 });
    activeThread = Math.min(activeThread, st.threads.length - 1);
    if (st.route.base) {
      if (st.route.base.color === i) st.route.base = null;
      else if (st.route.base.color > i) st.route.base = { ...st.route.base, color: st.route.base.color - 1 };
    }
    buildThreads();
    update();
  }

  $('addThread').addEventListener('click', () => {
    const palette = ['#2b6cb0', '#2f855a', '#b7791f', '#6b46c1', '#c05621', '#1a1a1a'];
    st.threads.push({ hex: palette[(st.threads.length - 2 + palette.length) % palette.length], passes: passesOf(activeThread) });
    activeThread = st.threads.length - 1;
    buildThreads();
  });

  // ---- annulla ----------------------------------------------------------------
  function cloneCells(c: Cells): Cells { return new Map([...c].map(([k, m]) => [k, { ...m }])); }
  /** Cosa salva l'Annulla: il ricamo vero (in vista modulo è da parte), e il modulo. */
  const snapshot = () => (moduleView && realDesign && st.module
    ? { grid: { ...realDesign.grid }, cells: tileReal(realDesign.grid, st.module), module: cloneModule(st.module), forced: cloneForced(), retouch: new Map(st.retouch) }
    : { grid: { ...st.grid }, cells: cloneCells(st.cells), module: cloneModule(st.module), forced: cloneForced(), retouch: new Map(st.retouch) });
  const cloneForced = () => st.forced.map((q) => ({ from: [...q.from] as [number, number], to: [...q.to] as [number, number], via: q.via.map((v) => [...v] as [number, number]) }));
  const cloneModule = (m: KnitModule | null): KnitModule | null => (m ? { cols: m.cols, rows: m.rows, marks: m.marks.map((x) => (x ? { ...x } : null)), guide: m.guide ? { ...m.guide } : m.guide, drawn: m.drawn, seq: m.seq ? [...m.seq] : m.seq, starts: m.starts ? { ...m.starts } : m.starts, cuts: m.cuts ? m.cuts.map((q) => [q[0], q[1]] as [number, number]) : m.cuts, forced: m.forced ? m.forced.map((q) => ({ from: q.from, to: q.to, via: [...q.via] })) : m.forced, bands: m.bands ? Object.fromEntries(Object.entries(m.bands).map(([k, v]) => [k, [...v]])) : m.bands, bandAt: m.bandAt ? Object.fromEntries(Object.entries(m.bandAt).map(([k, v]) => [k, { ...v }])) : m.bandAt, whole: m.whole ? Object.fromEntries(Object.entries(m.whole).map(([k, v]) => [k, [...v]])) : m.whole, joins: m.joins ? Object.fromEntries(Object.entries(m.joins).map(([k, v]) => [k, { ...v }])) : m.joins, ordered: m.ordered ? [...m.ordered] : m.ordered, offset: m.offset ? { ...m.offset } : m.offset, repeat: m.repeat } : null);
  function pushUndo(): void {
    undo.push(snapshot());
    if (undo.length > 100) undo.shift();
    redo.length = 0;
  }
  function restore(snap: { grid: GridSpec; cells: Cells; module?: KnitModule | null; forced?: State['forced']; retouch?: State['retouch'] }): void {
    st.grid = snap.grid;
    st.cells = snap.cells;
    if (snap.retouch) st.retouch = new Map(snap.retouch);
    if (snap.forced) st.forced = snap.forced;
    if (snap.module !== undefined) { st.module = snap.module; syncModuleUI(); }
    if (moduleView) {
      // in vista modulo: il ricamo vero torna da parte, la tela si rifà dal modulo
      if (!st.module) { moduleView = false; syncModuleUI(); }
      else { realDesign = { grid: snap.grid, cells: snap.cells }; st.grid = viewGridOf(snap.grid, st.module); st.cells = tileModule(st.grid, st.module, null); draw(); return; }
    }
    target = { w: st.grid.cols * st.grid.cellW, h: gridHeight(st.grid) };
    syncFields();
    buildThreads();
    update();
  }
  function doUndo(): void {
    const prev = undo.pop();
    if (!prev) return;
    redo.push(snapshot());
    restore(prev);
  }
  function doRedo(): void {
    const next = redo.pop();
    if (!next) return;
    undo.push(snapshot());
    restore(next);
  }
  $('undoBtn').addEventListener('click', doUndo);
  $('redoBtn').addEventListener('click', doRedo);
  $('clearBtn').addEventListener('click', () => {
    if (moduleView) exitModuleView();
    if (!st.cells.size) return;
    pushUndo();
    st.cells.clear();
    buildThreads();
    update();
  });

  // ---- il disegno col mouse ---------------------------------------------------
  const canvas = $('canvas');
  let spaceDown = false;
  let painting: { button: Button; erase: boolean; last: number; lastCell: { r: number; c: number } | null; changed: boolean } | null = null;

  /** La cella sotto il puntatore, o null se fuori griglia. */
  /** Il punto in mm sotto il puntatore, nel sistema della griglia (anche fuori griglia). */
  function mmAt(e: PointerEvent): { x: number; y: number } | null {
    const svg = $('layer').querySelector('svg');
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const { w, h } = sizeMm();
    const m = margin();
    return {
      x: -m + ((e.clientX - rect.left) / rect.width) * (w + 2 * m),
      y: -m + ((e.clientY - rect.top) / rect.height) * (h + 2 * m),
    };
  }

  function cellAt(e: PointerEvent): { r: number; c: number } | null {
    const p = mmAt(e);
    if (!p) return null;
    const { x, y } = p;
    const { h } = sizeMm();
    // col sormonto le righe si sovrappongono: vince quella che parte più in basso (è cucita sopra)
    const c = Math.floor(x / st.grid.cellW), r = Math.min(st.grid.rows - 1, Math.floor(y / rowPitch(st.grid)));
    if (y < 0 || y > h) return null;
    if (r < 0 || c < 0 || r >= st.grid.rows || c >= st.grid.cols) return null;
    return { r, c };
  }

  /** L'impronta del pennello sotto il mouse: si vede dove si sta per modificare. */
  function showBrush(at: { r: number; c: number } | null): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    let rect = svg.querySelector<SVGRectElement>('#cs-brush');
    if (!at || mode === 'pan' || mode === 'group' || mode === 'cut' || mode === 'pick' || mode === 'reroute' || mode === 'image' || mode === 'bands' || cropping) { rect?.remove(); return; }
    if (!rect) {
      rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.id = 'cs-brush';
      rect.setAttribute('vector-effect', 'non-scaling-stroke');
      rect.setAttribute('pointer-events', 'none');
      svg.appendChild(rect);
    }
    const cellsIn = brushArea(st.grid, at.r, at.c, mode === 'fill' ? 1 : brushSize);
    if (!cellsIn.length) { rect.remove(); return; }
    const p = rowPitch(st.grid);
    const c0 = Math.min(...cellsIn.map((x) => x.c)), c1 = Math.max(...cellsIn.map((x) => x.c)) + 1;
    const r0 = Math.min(...cellsIn.map((x) => x.r)), r1 = Math.max(...cellsIn.map((x) => x.r));
    rect.setAttribute('x', String(c0 * st.grid.cellW));
    rect.setAttribute('y', String(r0 * p));
    rect.setAttribute('width', String((c1 - c0) * st.grid.cellW));
    rect.setAttribute('height', String(r1 * p + st.grid.cellH - r0 * p));
    rect.setAttribute('style', mode === 'erase'
      ? 'fill:none;stroke:var(--rg-color-danger);stroke-width:2;stroke-dasharray:4 3'
      : `fill:none;stroke:var(--rg-color-focus);stroke-width:2`);
  }
  function hideBrush(): void { showBrush(null); }

  /** Le V disegnate nella selezione (non quelle uguali alla base: quella resta dov'è). */
  function selectedMarks(): Array<{ r: number; c: number; mark: { stitch: Stitch; color: number } }> {
    if (!sel) return [];
    const base = st.route.base, out: Array<{ r: number; c: number; mark: { stitch: Stitch; color: number } }> = [];
    for (let r = sel.r0; r <= sel.r1; r++) for (let c = sel.c0; c <= sel.c1; c++) {
      const m = st.cells.get(r * st.grid.cols + c);
      if (!m || (base && m.color === base.color && m.stitch === base.stitch)) continue;
      out.push({ r, c, mark: m });
    }
    return out;
  }
  /** Sposta le V disegnate della selezione di dr righe e dc colonne (dove escono dal ricamo si perdono); la selezione segue. */
  function moveSelection(dr: number, dc: number): void {
    if (!sel || (!dr && !dc)) return;
    const g = st.grid, moved = selectedMarks();
    if (!moved.length) { $('status').textContent = 'Nella selezione non ci sono V disegnate da spostare.'; return; }
    // prima dove arrivano (con un modulo, su una V del modulo vince il primo cambio), poi dove si liberano
    const place: CellEdit[] = [], dest = new Set<number>();
    for (const q of moved) {
      const r = q.r + dr, c = q.c + dc;
      if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
      place.push({ r, c, mark: { ...q.mark } }); dest.add(r * g.cols + c);
    }
    const free: CellEdit[] = moved.filter((q) => !dest.has(q.r * g.cols + q.c)).map((q) => ({ r: q.r, c: q.c, mark: null }));
    pushUndo();
    applyUserEdits([...place, ...free]);
    sel = { r0: Math.max(0, sel.r0 + dr), c0: Math.max(0, sel.c0 + dc), r1: Math.min(g.rows - 1, sel.r1 + dr), c1: Math.min(g.cols - 1, sel.c1 + dc) };
    if (sel.r1 < sel.r0 || sel.c1 < sel.c0) sel = null;
    fromImage = false;
    result = null;
    buildThreads();
    update();
  }
  /** Cancella le V disegnate della selezione (come la gomma: lì torna la base). */
  function eraseSelection(): void {
    const marks = selectedMarks();
    if (!marks.length) return;
    pushUndo();
    applyUserEdits(marks.map((q) => ({ r: q.r, c: q.c, mark: null })));
    fromImage = false;
    result = null;
    buildThreads();
    update();
  }
  /** Il riquadro della selezione (e, trascinando, dove arriva con le V in anteprima). */
  function drawSelection(): void {
    syncRetouchBtn();
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-sel')?.remove();
    if (mode !== 'select' || (!sel && !selDrag && !floating)) return;
    const g = st.grid, pa = rowPitch(g), ns = 'http://www.w3.org/2000/svg';
    const layer = document.createElementNS(ns, 'g');
    layer.id = 'cs-sel';
    layer.setAttribute('pointer-events', 'none');
    const rect = (x: number, y: number, w: number, h: number, dashed: boolean) => {
      const rc = document.createElementNS(ns, 'rect');
      rc.setAttribute('x', String(x)); rc.setAttribute('y', String(y)); rc.setAttribute('width', String(w)); rc.setAttribute('height', String(h));
      rc.setAttribute('vector-effect', 'non-scaling-stroke');
      rc.setAttribute('style', `fill:none;stroke:var(--rg-color-focus);stroke-width:2${dashed ? ';stroke-dasharray:6 4' : ''}`);
      layer.appendChild(rc);
    };
    const box = (q: { r0: number; c0: number; r1: number; c1: number }, dashed: boolean) => rect(q.c0 * g.cellW, q.r0 * pa, (q.c1 - q.c0 + 1) * g.cellW, (q.r1 - q.r0) * pa + g.cellH, dashed);
    if (selDrag?.kind === 'new') { const d = selDrag; rect(Math.min(d.a.x, d.b.x), Math.min(d.a.y, d.b.y), Math.abs(d.b.x - d.a.x), Math.abs(d.b.y - d.a.y), true); }
    if (sel && !floating) box(sel, selDrag?.kind === 'move');
    if (sel && selDrag?.kind === 'move' && (selDrag.dr || selDrag.dc)) {
      const { dr, dc } = selDrag;
      box({ r0: sel.r0 + dr, c0: sel.c0 + dc, r1: sel.r1 + dr, c1: sel.c1 + dc }, false);
      for (const q of selectedMarks()) {
        const r = q.r + dr, c = q.c + dc;
        for (const { a, b } of stitchLegs(g, r, c, q.mark.stitch, st.route.topLeg)) {
          const pA = pointInRow(g, a, r), pB = pointInRow(g, b, r), ln = document.createElementNS(ns, 'line');
          ln.setAttribute('x1', String(pA.x)); ln.setAttribute('y1', String(pA.y)); ln.setAttribute('x2', String(pB.x)); ln.setAttribute('y2', String(pB.y));
          ln.setAttribute('vector-effect', 'non-scaling-stroke');
          ln.setAttribute('style', `stroke:${st.threads[q.mark.color]?.hex ?? '#000000'};stroke-width:2;opacity:0.8`);
          layer.appendChild(ln);
        }
      }
    }
    if (floating) {
      box(floatRect(), true);
      for (const q of floating.marks) {
        const r = floating.r0 + q.dr, c = floating.c0 + q.dc;
        if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
        for (const { a, b } of stitchLegs(g, r, c, q.mark.stitch, st.route.topLeg)) {
          const pA = pointInRow(g, a, r), pB = pointInRow(g, b, r), ln = document.createElementNS(ns, 'line');
          ln.setAttribute('x1', String(pA.x)); ln.setAttribute('y1', String(pA.y)); ln.setAttribute('x2', String(pB.x)); ln.setAttribute('y2', String(pB.y));
          ln.setAttribute('vector-effect', 'non-scaling-stroke');
          ln.setAttribute('style', `stroke:${st.threads[q.mark.color]?.hex ?? '#000000'};stroke-width:2;opacity:0.85`);
          layer.appendChild(ln);
        }
      }
    }
    svg.appendChild(layer);
  }
  /** Le V disegnate della selezione come pezzo (posizioni rispetto all'angolo in alto a sinistra). */
  function pieceOfSel(): Pezzo | null {
    if (!sel) return null;
    const marks = selectedMarks().map((q) => ({ dr: q.r - sel!.r0, dc: q.c - sel!.c0, mark: { ...q.mark } }));
    return marks.length ? { marks, rows: sel.r1 - sel.r0 + 1, cols: sel.c1 - sel.c0 + 1 } : null;
  }
  const floatRect = () => ({ r0: floating!.r0, c0: floating!.c0, r1: floating!.r0 + floating!.rows - 1, c1: floating!.c0 + floating!.cols - 1 });
  /** Ctrl+C (e Ctrl+X: copia e cancella). */
  function copySelection(cut: boolean): void {
    const pz = pieceOfSel();
    if (!pz) { $('status').textContent = sel ? 'Nella selezione non ci sono V disegnate da copiare.' : 'Prima trascina un riquadro intorno alle V da copiare.'; return; }
    clip = pz;
    if (cut) eraseSelection();
    $('status').textContent = `${cut ? 'Tagliate' : 'Copiate'} ${pz.marks.length} V (${pz.cols} × ${pz.rows}): Ctrl+V le incolla accanto.`;
  }
  /** Ctrl+V: il pezzo copiato, sospeso subito a destra della selezione (o in alto a sinistra), da posare. */
  function pasteClip(): void {
    if (!clip) { $('status').textContent = 'Niente da incollare: prima seleziona delle V e Ctrl+C.'; return; }
    if (floating) commitFloating();
    const g = st.grid;
    let r0 = sel ? sel.r0 : 0, c0 = sel ? sel.c1 + 1 : 0;
    if (c0 + clip.cols > g.cols) c0 = Math.max(0, sel ? sel.c0 - clip.cols : 0);
    if (r0 + clip.rows > g.rows) r0 = Math.max(0, g.rows - clip.rows);
    floating = { ...clip, marks: clip.marks.map((q) => ({ ...q, mark: { ...q.mark } })), r0, c0 };
    sel = null;
    drawSelection();
    showStatus();
  }
  /** Posa il pezzo sospeso: le sue V coprono quello che c'è sotto; la selezione diventa il pezzo posato. */
  function commitFloating(): void {
    const fl = floating;
    if (!fl) return;
    floating = null;
    const g = st.grid;
    const place: CellEdit[] = [];
    for (const q of fl.marks) {
      const r = fl.r0 + q.dr, c = fl.c0 + q.dc;
      if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
      place.push({ r, c, mark: { ...q.mark } });
    }
    const r0 = Math.max(0, fl.r0), c0 = Math.max(0, fl.c0), r1 = Math.min(g.rows - 1, fl.r0 + fl.rows - 1), c1 = Math.min(g.cols - 1, fl.c0 + fl.cols - 1);
    sel = r1 >= r0 && c1 >= c0 ? { r0, c0, r1, c1 } : null;
    if (!place.length) { drawSelection(); showStatus(); return; }
    pushUndo();
    applyUserEdits(place);
    fromImage = false;
    result = null;
    buildThreads();
    update();
  }

  /**
   * Le modifiche a mano: con un modulo e «Su tutte le copie», in ogni copia (e nel modulo), ma dove c'è un ritocco vince
   * il ritocco; con «Su tutte le copie» spento, sul ricamo, sono ritocchi (il modulo non cambia).
   */
  function applyUserEdits(edits: CellEdit[]): boolean {
    if (editorSnap) editorSnap.changed = true;
    const all = st.module && (moduleView || $<HTMLInputElement>('editAllCopies').checked);
    const changed = applyEdits(st.grid, st.cells, all ? editsOnAllCopies(st.grid, st.module!, edits, editorOpen ? currentPiece : 0, moduleView ? null : st.module!.offset ?? null) : edits);
    if (st.module && !moduleView) { if (all) overlayRetouch(st.grid, st.cells); else recordRetouch(edits); }
    return changed;
  }

  // ---- I RITOCCHI FUORI DAL MODULO (Lorenzo, 2026-11-27: «fuori dal modulo, una volta gestito e modificato, dovrei poter
  // fare delle modifiche precise per ottimizzare magari alcuni punti, ma che non vadano a influire sul modulo stesso…
  // se poi premo ripristina mi ripristina all'originale»). Sul ricamo, con «Su tutte le copie» spento, le V cambiate
  // sono ritocchi: stanno sopra il modulo ripetuto, restano se il modulo cambia (lì vince il ritocco) o con «Ripeti nel
  // ricamo», si vedono segnate, e «Ripristina» le toglie (tutte, o con Modifica solo quelle della selezione). I passaggi
  // restano quelli del modulo, e le copie ritoccate si rifanno da sole (strips.ts, routeModuleTiled). ----
  const RK = 4096;
  /** I ritocchi sopra il ricamo (le celle che cadono fuori dalla griglia restano da parte). */
  function overlayRetouch(g: GridSpec, cells: Cells): Cells {
    for (const [k, mk] of st.retouch) {
      const r = Math.floor(k / RK), c = k % RK;
      if (r >= g.rows || c >= g.cols) continue;
      if (mk) cells.set(r * g.cols + c, { ...mk }); else cells.delete(r * g.cols + c);
    }
    return cells;
  }
  /** Il ricamo vero: il modulo ripetuto, coi ritocchi sopra. */
  function tileReal(g: GridSpec, m: KnitModule): Cells { return overlayRetouch(g, tileModule(g, m)); }
  /** Le celle toccate sul ricamo diventano ritocchi; una che torna come il modulo non lo è più. */
  function recordRetouch(edits: CellEdit[]): void {
    const m = st.module, g = st.grid;
    if (!m || moduleView) return;
    for (const e of edits) {
      if (e.r < 0 || e.c < 0 || e.r >= g.rows || e.c >= g.cols) continue;
      const now = st.cells.get(e.r * g.cols + e.c) ?? null, was = moduleMarkAt(m, e.r, e.c);
      if ((now?.color ?? -1) === (was?.color ?? -1) && (!now || !was || now.stitch === was.stitch)) st.retouch.delete(e.r * RK + e.c);
      else st.retouch.set(e.r * RK + e.c, now ? { stitch: now.stitch, color: now.color } : null);
    }
  }
  /** I ritocchi dentro la griglia (e, con Modifica e una selezione, solo quelli della selezione). */
  function retouchKeys(onlySel: boolean): number[] {
    const g = moduleView && realDesign ? realDesign.grid : st.grid;
    return [...st.retouch.keys()].filter((k) => {
      const r = Math.floor(k / RK), c = k % RK;
      return r < g.rows && c < g.cols && (!onlySel || (!!sel && r >= sel.r0 && r <= sel.r1 && c >= sel.c0 && c <= sel.c1));
    });
  }
  function syncRetouchBtn(): void {
    const b = $<HTMLButtonElement>('retouchResetBtn');
    const n = st.module ? retouchKeys(false).length : 0;
    const onSel = mode === 'select' && !!sel;
    b.disabled = !n || moduleView || (onSel && !retouchKeys(true).length);
    b.textContent = onSel ? 'Ripristina la selezione' : n ? `Ripristina (${n})` : 'Ripristina';
  }
  /** Toglie i ritocchi: lì il ricamo torna il modulo ripetuto. */
  function resetRetouch(): void {
    const m = st.module, g = st.grid;
    if (!m || moduleView) return;
    const keys = retouchKeys(mode === 'select' && !!sel);
    if (!keys.length) return;
    pushUndo();
    for (const k of keys) {
      st.retouch.delete(k);
      const r = Math.floor(k / RK), c = k % RK, mk = moduleMarkAt(m, r, c);
      if (mk) st.cells.set(r * g.cols + c, { ...mk }); else st.cells.delete(r * g.cols + c);
    }
    fromImage = false;
    result = null;
    buildThreads();
    update();
    $('status').textContent = `Ripristinat${keys.length === 1 ? 'a 1 V' : `e ${keys.length} V`}: lì il ricamo è di nuovo il modulo ripetuto. Ctrl+Z annulla.`;
  }
  /**
   * Le zone ritoccate, segnate sul ricamo: una linea sola intorno (Lorenzo, 2026-11-27, sui quadratini tratteggiati su
   * ogni V: «fa troppa confusione, si vede davvero poco»). Vista → Ritocchi la nasconde.
   */
  function drawRetouch(): void {
    syncRetouchBtn();
    $('showRetouchWrap').hidden = !st.module || moduleView || !st.retouch.size;
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-retouch')?.remove();
    if (!(showRetouch || peekRetouch) || !st.module || moduleView || !st.retouch.size) return;
    const g = st.grid, pa = rowPitch(g), w = g.cellW, ns = 'http://www.w3.org/2000/svg';
    const on = new Set(retouchKeys(false));
    const has = (r: number, c: number) => r >= 0 && c >= 0 && on.has(r * RK + c);
    // i lati delle celle ritoccate che non toccano un'altra cella ritoccata: il contorno della zona
    let d = '';
    for (const k of on) {
      const r = Math.floor(k / RK), c = k % RK, x0 = c * w, x1 = x0 + w, y0 = r * pa, y1 = y0 + pa;
      if (!has(r - 1, c)) d += `M${x0} ${y0}H${x1}`;
      if (!has(r + 1, c)) d += `M${x0} ${y1}H${x1}`;
      if (!has(r, c - 1)) d += `M${x0} ${y0}V${y1}`;
      if (!has(r, c + 1)) d += `M${x1} ${y0}V${y1}`;
    }
    // blu con un alone bianco: si stacca dai fili (marroni, rossi) e dal contorno nero della forma
    const layer = document.createElementNS(ns, 'g');
    layer.id = 'cs-retouch';
    layer.setAttribute('pointer-events', 'none');
    for (const style of ['stroke:var(--rg-color-white);stroke-width:3', 'stroke:var(--rg-color-info);stroke-width:1.25']) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute('style', `fill:none;${style};stroke-linecap:square;stroke-linejoin:miter`);
      layer.appendChild(path);
    }
    svg.appendChild(layer);
  }

  /** Il pennello (o la gomma) su una cella; vero se ha cambiato qualcosa. */
  function paintCell(r: number, c: number): boolean {
    if (!painting) return false;
    const key = r * st.grid.cols + c; // una cella = un punto
    if (key === painting.last) return false;
    painting.last = key;
    return applyUserEdits(brushEdits(st.grid, st.cells, r, c, brushSize, activeThread, brushStitch, painting.button, painting.erase));
  }

  /** A metà griglia: il pennello prende il lato fra due celle più vicino al mouse (la riga e il lato, 1…cols − 1). */
  const halfOn = () => $<HTMLInputElement>('halfGrid').checked && (mode === 'paint' || mode === 'erase');
  function halfAt(e: PointerEvent): { r: number; line: number } | null {
    const at = cellAt(e), p = mmAt(e);
    if (!at || !p) return null;
    const line = Math.round(p.x / st.grid.cellW);
    return line >= 1 && line < st.grid.cols ? { r: at.r, line } : null;
  }
  /** L'impronta del pennello a metà griglia: una cella centrata sul lato. */
  function showHalfBrush(h: { r: number; line: number } | null): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    let rect = svg.querySelector<SVGRectElement>('#cs-brush');
    if (!h) { rect?.remove(); return; }
    if (!rect) {
      rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.id = 'cs-brush';
      rect.setAttribute('vector-effect', 'non-scaling-stroke');
      rect.setAttribute('pointer-events', 'none');
      svg.appendChild(rect);
    }
    rect.setAttribute('x', String((h.line - 0.5) * st.grid.cellW));
    rect.setAttribute('y', String(h.r * rowPitch(st.grid)));
    rect.setAttribute('width', String(st.grid.cellW));
    rect.setAttribute('height', String(st.grid.cellH));
    rect.setAttribute('style', mode === 'erase'
      ? 'fill:none;stroke:var(--rg-color-danger);stroke-width:2;stroke-dasharray:4 3'
      : 'fill:none;stroke:var(--rg-color-focus);stroke-width:2');
  }
  /** Il pennello a metà griglia: un punto per lato, anche trascinando. */
  function paintHalf(e: PointerEvent): void {
    if (!painting) return;
    const h = halfAt(e);
    showHalfBrush(h);
    if (!h) return;
    const key = h.r * (st.grid.cols + 1) + h.line;
    if (key === painting.last) return;
    painting.last = key;
    const edits = halfEdits(st.grid, st.cells, h.r, h.line, activeThread, brushStitch, painting.button, painting.erase);
    if (!edits.length) {
      if (!painting.erase) $('status').textContent = 'A metà griglia: qui le due celle sono già occupate da altri punti. Serve una cella libera accanto (o una a metà da cambiare).';
      return;
    }
    if (!applyUserEdits(edits)) return;
    painting.changed = true;
    fromImage = false;
    result = null;
    draw();
  }

  function paintAt(e: PointerEvent): void {
    if (!painting) return;
    if (halfOn()) { paintHalf(e); return; }
    const at = cellAt(e);
    if (!at) return;
    // Il mouse veloce salta delle celle fra un evento e l'altro: si riempiono tutte quelle sulla
    // linea dall'ultima cella, altrimenti un tratto trascinato esce a buchi.
    const from = painting.lastCell ?? at;
    const n = Math.max(Math.abs(at.r - from.r), Math.abs(at.c - from.c));
    let changed = false;
    for (let s = n === 0 ? 0 : 1; s <= n; s++) {
      const rr = Math.round(from.r + ((at.r - from.r) * s) / Math.max(1, n));
      const cc = Math.round(from.c + ((at.c - from.c) * s) / Math.max(1, n));
      if (paintCell(rr, cc)) changed = true;
    }
    painting.lastCell = at;
    if (changed) {
      painting.changed = true;
      fromImage = false; // ritoccato a mano: cambiando le misure non si rifà più dall'immagine
      // Mentre si trascina si ridisegnano solo i punti: i passaggi si ricalcolano quando si lascia
      // (sul giornale Dior sono 56.000 diagonali, e ricalcolarli a ogni mossa rallentava il pennello).
      result = null;
      draw();
    }
    showBrush(at);
  }

  // In cattura: il gesto di modifica è nostro, il pan/zoom non lo deve nemmeno vedere. Restano al
  // pan lo strumento Sposta, il tasto centrale e lo spazio + trascina.
  canvas.addEventListener('pointerdown', (e) => {
    if (eyedrop >= 0) {
      const p = mmAt(e);
      e.stopPropagation(); e.preventDefault();
      const hex = p ? sampleImage(p) : null;
      if (hex && st.threads[eyedrop]) {
        pushUndo();
        st.threads[eyedrop].hex = hex;
        $('status').textContent = `Filo ${eyedrop + 1}: ${hex.toUpperCase()}. Poi «Maglia coi miei colori» rilegge l’immagine con questi fili.`;
        buildThreads();
      }
      stopEyedrop();
      return;
    }
    // il timbro prima di tutto: si posa dove si clicca (anche senza aver mosso il mouse prima, e anche se il tasto
    // Spazio è rimasto «premuto» per il browser)
    if (mode === 'stamp' && stampSel && (e.button === 0 || e.button === -1)) {
      e.stopPropagation(); e.preventDefault();
      const p = mmAt(e);
      if (!p) { $('status').textContent = 'Il timbro: clicca sulla tela del disegno.'; return; }
      stampSel.at = { r: Math.floor(p.y / rowPitch(st.grid)), c: Math.floor(p.x / st.grid.cellW) };
      spaceDown = false; canvas.classList.remove('cs-pan');
      placeStamp();
      return;
    }
    if (spaceDown || (e.button !== 0 && e.button !== 2)) return;
    if (areaPicking) {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const { w, h } = sizeMm();
      const cl = { x: Math.min(w, Math.max(0, p.x)), y: Math.min(h, Math.max(0, p.y)) };
      areaDrag = { a: cl, b: cl };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (cropping) {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const { w, h } = sizeMm();
      const cl = { x: Math.min(w, Math.max(0, p.x)), y: Math.min(h, Math.max(0, p.y)) };
      cropDrag = { a: cl, b: cl };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (mode === 'pan') return;
    if (mode === 'bands' && editorOpen && st.module) {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const m = st.module, rf = p.y / rowPitch(st.grid);
      // la riga del modulo (le copie vicine valgono come il modulo al centro)
      const rowOf = (v: number) => ((Math.floor(v) % m.rows) + m.rows) % m.rows;
      const near = (bandsOf(m, activeThread).slice(1).map(([a]) => a)).find((a) => Math.abs(((rf - a) % m.rows + m.rows + m.rows / 2) % m.rows - m.rows / 2) < 0.4);
      if (near !== undefined) { bandDrag = { from: near, to: near }; try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } return; }
      // sulla linea a puntini di una fascia divisa dal tool in andata e ritorno: la fascia resta una passata sola
      const cut = (editorBands.get(activeThread) ?? []).find((b) => b.split && Math.abs(((rf - b.split.row) % m.rows + m.rows + m.rows / 2) % m.rows - m.rows / 2) < 0.4);
      if (cut) {
        pushUndo();
        if (keepBandWhole(m, activeThread, cut.split!.band)) { if (editorSnap) editorSnap.changed = true; $('status').textContent = 'La fascia resta intera: una passata sola, non più andata e ritorno.'; update(); } else undo.pop();
        return;
      }
      // su una V del filo: la sua forma cambia fascia (sotto; con Maiusc sopra)
      const at = cellAt(e);
      if (at) {
        const idx = rowOf(at.r) * m.cols + (((at.c % m.cols) + m.cols) % m.cols);
        const mk = m.marks[idx];
        if (mk && mk.color === activeThread) {
          pushUndo();
          if (moveShapeBand(m, activeThread, idx, e.shiftKey ? -1 : 1)) { if (editorSnap) editorSnap.changed = true; update(); }
          else { undo.pop(); $('status').textContent = e.shiftKey ? 'Non c’è una fascia sopra: la forma resta dov’è.' : 'Non c’è una fascia sotto: la forma resta dov’è (prima dividi con un clic su una riga).'; }
          return;
        }
      }
      pushUndo();
      if (toggleBandBreak(m, activeThread, rowOf(rf))) { if (editorSnap) editorSnap.changed = true; update(); } else undo.pop();
      return;
    }
    if (mode === 'pick' && editorOpen) {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      pickDrag = { a: p, b: p };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (mode === 'reroute') {
      const p = mmAt(e);
      // clic destro su un pallino: lo toglie
      if (p && e.button === 2) { if (rerouteRemoveAt(p)) { e.stopPropagation(); e.preventDefault(); } return; }
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const before = reroute;
      rerouteClick(p);
      rerouteGrab = !rerouteDrag && reroute && reroute !== before ? { p, cx: e.clientX, cy: e.clientY } : null;
      if (rerouteDrag || rerouteGrab) { if (rerouteDrag) canvas.style.cursor = 'grabbing'; try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      return;
    }
    if (mode === 'cut') {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      toggleCutAt(p);
      return;
    }
    if (mode === 'image') {
      const p = mmAt(e);
      if (!p || e.button !== 0 || !st.module?.guide) return;
      e.stopPropagation(); e.preventDefault();
      pushUndo();
      imageDrag = { x0: p.x, y0: p.y, gx: st.module.guide.x, gy: st.module.guide.y };
      $('canvas').classList.add('is-dragging');
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (mode === 'select') {
      const p = mmAt(e);
      if (!p || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const at = cellAt(e);
      const inside = (q: { r0: number; c0: number; r1: number; c1: number } | null) => !!q && !!at && at.r >= q.r0 && at.r <= q.r1 && at.c >= q.c0 && at.c <= q.c1;
      if (floating && at && inside(floatRect())) selDrag = { kind: 'float', start: at, r0: floating.r0, c0: floating.c0 };
      else {
        if (floating) commitFloating();
        if (sel && at && inside(sel) && e.altKey) {
          // Alt + trascina: si sposta una copia, l'originale resta
          const pz = pieceOfSel();
          if (pz) { floating = { ...pz, r0: sel.r0, c0: sel.c0 }; selDrag = { kind: 'float', start: at, r0: sel.r0, c0: sel.c0 }; }
        } else if (sel && at && inside(sel)) selDrag = { kind: 'move', start: at, dr: 0, dc: 0 };
        else { sel = null; selDrag = { kind: 'new', a: p, b: p }; }
      }
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      drawSelection();
      return;
    }
    if (mode === 'group' || mode === 'area') {
      const p = mmAt(e);
      if (!p) return;
      if (zonePointerDown(e, mode, p)) { e.stopPropagation(); e.preventDefault(); return; }
      if (e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const cl = snapZone(p);
      groupDrag = { a: cl, b: cl };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    const at = cellAt(e);
    if (!at) return;
    e.stopPropagation(); e.preventDefault();
    const button: Button = e.button === 2 ? 'right' : 'left';
    if (mode === 'order' && st.module) {
      // il pezzo cliccato diventa il prossimo nell'ordine del suo filo
      const m = st.module, idx = (((at.r % m.rows) + m.rows) % m.rows) * m.cols + (((at.c % m.cols) + m.cols) % m.cols);
      const mk = m.marks[idx];
      if (!mk || !(m.seq?.[idx] ?? 0)) { $('status').textContent = 'Qui non c’è un pezzo disegnato: clicca una V disegnata col pennello o col riempi.'; return; }
      if (mk.color !== activeThread) { activeThread = mk.color; orderClicks = 0; buildThreads(); }
      pushUndo();
      orderClicks++;
      movePiece(m, idx, orderClicks);
      if (!m.ordered?.includes(mk.color)) m.ordered = [...(m.ordered ?? []), mk.color];
      if (editorSnap) editorSnap.changed = true;
      update();
      return;
    }
    // nell'editor ogni tratto (pennello, riempi) è un pezzo nuovo, cucito dopo i precedenti
    if (editorOpen && st.module) currentPiece = (mode === 'erase' || e.shiftKey) ? 0 : Math.max(0, ...(st.module.seq ?? [0])) + 1;
    if (mode === 'fill') {
      const edits = fillEdits(st.grid, st.cells, at.r, at.c, activeThread, brushStitch, button, e.shiftKey);
      if (!edits.length) return;
      pushUndo();
      applyUserEdits(edits);
      fromImage = false;
      buildThreads();
      update();
      $('status').textContent = `Riempite ${Math.round(edits.length / 2)} V. ` + $('status').textContent;
      return;
    }
    pushUndo();
    painting = { button, erase: mode === 'erase' || e.shiftKey, last: -1, lastCell: null, changed: false };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    paintAt(e);
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (rerouteGrab && !rerouteDrag) {
      e.stopPropagation();
      if (!(e.buttons & 1)) { rerouteGrab = null; return; }
      if (Math.hypot(e.clientX - rerouteGrab.cx, e.clientY - rerouteGrab.cy) < 4) return;
      // sulla linea del passaggio appena scelto: un pallino nuovo dove si è premuto, e lo si trascina
      const at = rerouteGrab.p;
      rerouteGrab = null;
      rerouteClick(at);
      if (rerouteDrag) { canvas.style.cursor = 'grabbing'; const p = mmAt(e); if (p) rerouteMove(p); }
      return;
    }
    if (rerouteDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (p) rerouteMove(p);
      return;
    }
    if (mode === 'reroute') {
      // sopra un pallino pieno la mano: si può trascinare
      const p = mmAt(e), hs = p ? rerouteHandles() : null, k = p && hs ? handleAt(p) : -1;
      canvas.style.cursor = hs && k > 0 && k < hs.length - 1 ? 'grab' : hs && reroute && (k === 0 || k === hs.length - 1) && joinAtEnd(k === 0 ? reroute.from : reroute.to) ? 'ns-resize' : '';
    }
    if (areaDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      const { w, h } = sizeMm();
      areaDrag.b = { x: Math.min(w, Math.max(0, p.x)), y: Math.min(h, Math.max(0, p.y)) };
      drawAreaDrag();
      return;
    }
    if (cropDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      const { w, h } = sizeMm();
      cropDrag.b = { x: Math.min(w, Math.max(0, p.x)), y: Math.min(h, Math.max(0, p.y)) };
      drawCropRect(cropDrag.a, cropDrag.b);
      return;
    }
    if (bandDrag && st.module) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      const m = st.module, to = ((Math.round(p.y / rowPitch(st.grid)) % m.rows) + m.rows) % m.rows;
      if (to !== bandDrag.to) { bandDrag.to = to; drawEditorMarks(); }
      return;
    }
    if (pickDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      pickDrag.b = p;
      drawPickRect();
      return;
    }
    if (imageDrag && st.module?.guide) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      const g0 = realGrid(), m = st.module, gd = m.guide!;
      // un mm di trascinamento = quanti px d'immagine (la guida è stirata su un modulo)
      const kx = gd.w / (m.cols * g0.cellW), ky = gd.h / (m.rows * rowPitch(g0));
      gd.x = imageDrag.gx - (p.x - imageDrag.x0) * kx;
      gd.y = imageDrag.gy - (p.y - imageDrag.y0) * ky;
      syncEditorFields();
      draw();
      return;
    }
    if (zoneEdit) {
      e.stopPropagation();
      const p = mmAt(e);
      if (p) zonePointerMove(p);
      return;
    }
    if (selDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      const pa = rowPitch(st.grid), r = Math.floor(p.y / pa), c = Math.floor(p.x / st.grid.cellW);
      if (selDrag.kind === 'new') selDrag.b = p;
      else if (selDrag.kind === 'float') { if (floating) { floating.r0 = selDrag.r0 + r - selDrag.start.r; floating.c0 = selDrag.c0 + c - selDrag.start.c; } }
      else { selDrag.dr = r - selDrag.start.r; selDrag.dc = c - selDrag.start.c; }
      drawSelection();
      showStatus();
      return;
    }
    if (groupDrag) {
      e.stopPropagation();
      const p = mmAt(e);
      if (!p) return;
      groupDrag.b = snapZone(p);
      drawGroups();
      return;
    }
    if (mode === 'stamp' && stampSel) {
      const p = mmAt(e);
      if (p) { const at = { r: Math.floor(p.y / rowPitch(st.grid)), c: Math.floor(p.x / st.grid.cellW) }; if (!stampSel.at || at.r !== stampSel.at.r || at.c !== stampSel.at.c) stampSel.hidden = false; stampSel.at = at; drawStamp(); }
      return;
    }
    if ((mode === 'group' || mode === 'area') && !e.buttons) {
      // l'incrocio della griglia dove andrebbe il prossimo punto (sul contorno scelto si modifica, non si disegna)
      const p = mmAt(e), s = p && !spaceDown && (polyDraft || !zoneSel) ? snapZone(p) : null;
      if (s?.x !== zoneHoverPt?.x || s?.y !== zoneHoverPt?.y) { zoneHoverPt = s; drawGroups(); }
      return;
    }
    if (!painting) { if (halfOn() && !spaceDown) showHalfBrush(halfAt(e)); else showBrush(spaceDown ? null : cellAt(e)); return; }
    e.stopPropagation();
    paintAt(e);
  }, true);
  canvas.addEventListener('pointerleave', () => { if (!painting) hideBrush(); if (zoneHoverPt) { zoneHoverPt = null; drawGroups(); } });
  const endPaint = (e: PointerEvent) => {
    if (rerouteGrab) { rerouteGrab = null; try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ } }
    if (rerouteDrag) {
      e.stopPropagation();
      const jn = rerouteDrag.join;
      if (jn && reroute) rejoin = { color: jn.color, v: jn.end === 0 ? reroute.from : reroute.to };
      rerouteDrag = null;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      rerouteRefresh();
      return;
    }
    if (areaDrag) {
      e.stopPropagation();
      const d = areaDrag;
      areaDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      const a = areaFromMm(st.grid, d.a.x, d.a.y, d.b.x, d.b.y);
      setAreaPicking(false);
      if (a) { st.area = a; update(); } else draw();
      return;
    }
    if (cropDrag) {
      e.stopPropagation();
      const d = cropDrag;
      cropDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      finishCrop(d.a, d.b);
      return;
    }
    if (bandDrag) {
      e.stopPropagation();
      const d = bandDrag;
      bandDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      const m = st.module;
      if (m) {
        pushUndo();
        // trascinato: il confine si sposta; un clic e basta: il confine si toglie
        const ok = d.to !== d.from ? moveBandBreak(m, activeThread, d.from, d.to) : toggleBandBreak(m, activeThread, d.from);
        if (ok) { if (editorSnap) editorSnap.changed = true; update(); } else { undo.pop(); drawEditorMarks(); }
      }
      return;
    }
    if (pickDrag) {
      e.stopPropagation();
      const d = pickDrag;
      pickDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      finishPick(d.a, d.b);
      return;
    }
    if (imageDrag) {
      e.stopPropagation();
      imageDrag = null;
      $('canvas').classList.remove('is-dragging');
      if (editorSnap) editorSnap.changed = true;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (zoneEdit) {
      e.stopPropagation();
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      zonePointerUp();
      return;
    }
    if (selDrag) {
      e.stopPropagation();
      const d = selDrag;
      selDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      if (d.kind === 'new') {
        const g = st.grid, pa = rowPitch(g);
        const x0 = Math.min(d.a.x, d.b.x), x1 = Math.max(d.a.x, d.b.x), y0 = Math.min(d.a.y, d.b.y), y1 = Math.max(d.a.y, d.b.y);
        const c0 = Math.max(0, Math.floor(x0 / g.cellW)), c1 = Math.min(g.cols - 1, Math.ceil(x1 / g.cellW) - 1);
        const r0 = Math.max(0, Math.floor(y0 / pa)), r1 = Math.min(g.rows - 1, Math.ceil(y1 / pa) - 1);
        sel = x1 - x0 >= g.cellW * 0.5 && y1 - y0 >= pa * 0.5 && c1 >= c0 && r1 >= r0 ? { r0, c0, r1, c1 } : null;
      } else if (d.kind === 'move' && (d.dr || d.dc)) moveSelection(d.dr, d.dc);
      drawSelection();
      showStatus();
      return;
    }
    if (groupDrag) {
      e.stopPropagation();
      const d = groupDrag;
      groupDrag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      const q: ZoneGroup = { x: Math.min(d.a.x, d.b.x), y: Math.min(d.a.y, d.b.y), w: Math.abs(d.b.x - d.a.x), h: Math.abs(d.b.y - d.a.y) };
      const kind = mode === 'area' ? 'area' : 'group';
      // trascinato: un rettangolo (almeno una cella per lato); un clic: un punto del contorno. I due capi sono già
      // sulla griglia (snapZone): un rettangolo più piccolo di una V è un clic
      if (q.w >= st.grid.cellW * 0.99 && q.h >= rowPitch(st.grid) * 0.99) {
        polyDraft = null;
        const r1 = (n: number) => Math.round(n * 10) / 10;
        addZone(kind, { x: r1(q.x), y: r1(q.y), w: r1(q.w), h: r1(q.h) });
      } else {
        if (!polyDraft || polyDraft.kind !== kind) polyDraft = { kind, pts: [] };
        // due clic sullo stesso incrocio della griglia sono un punto solo
        const last = polyDraft.pts[polyDraft.pts.length - 1];
        if (!last || Math.hypot(last.x - d.a.x, last.y - d.a.y) > 0.01) polyDraft.pts.push({ x: d.a.x, y: d.a.y });
        $('status').textContent = `Contorno: ${polyDraft.pts.length} punt${polyDraft.pts.length === 1 ? 'o' : 'i'}. Invio lo chiude, Backspace toglie l’ultimo punto, Esc annulla.`;
        drawGroups();
      }
      return;
    }
    if (!painting) return;
    e.stopPropagation();
    const changed = painting.changed;
    painting = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (!changed) { undo.pop(); return; }
    buildThreads();
    update();
  };
  canvas.addEventListener('pointerup', endPaint, true);
  canvas.addEventListener('pointercancel', endPaint, true);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const isTyping = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
  const onKeyDown = (e: KeyboardEvent) => {
    if (!root.isConnected) { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); return; }
    if (isTyping(e.target)) return;
    // ridisegnando un passaggio, Invio e Spazio lo fissano (lo Spazio qui non sposta la tela)
    if (eyedrop >= 0 && e.key === 'Escape') { e.preventDefault(); stopEyedrop(); showStatus(); return; }
    if (polyDraft && (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Backspace')) {
      e.preventDefault();
      if (e.key === 'Backspace') { polyDraft.pts.pop(); if (!polyDraft.pts.length) polyDraft = null; drawGroups(); return; }
      const draft = polyDraft;
      polyDraft = null;
      if (e.key === 'Enter' && draft.pts.length >= 3) {
        addZone(draft.kind, zoneFromPoly(draft.pts));
      } else { drawGroups(); showStatus(); }
      return;
    }
    if (zoneSel && !polyDraft && e.key === 'Escape') { e.preventDefault(); selectZone(null); return; }
    if (mode === 'stamp' && stampSel && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const step: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      if (step[e.key]) { e.preventDefault(); stampSel.off = { r: stampSel.off.r + step[e.key][0], c: stampSel.off.c + step[e.key][1] }; drawStamp(); return; }
      const kk = e.key.toLowerCase();
      if (kk === 'x' || kk === 'y') { e.preventDefault(); stampSel.s = flipStamp(stampSel.s, kk === 'x' ? 'h' : 'v'); drawStamp(); return; }
      if (e.key === 'Enter') { e.preventDefault(); placeStamp(); return; }
      if (e.key === 'Escape') { e.preventDefault(); setMode('paint'); return; }
    }
    if (mode === 'reroute' && reroute && !e.ctrlKey && !e.metaKey && !e.altKey && rerouteKey(e.key)) { e.preventDefault(); return; }
    if (mode === 'select' && (e.ctrlKey || e.metaKey) && !e.altKey) {
      const kc = e.key.toLowerCase();
      if (kc === 'c' || kc === 'x') { e.preventDefault(); copySelection(kc === 'x'); return; }
      if (kc === 'v') { e.preventDefault(); pasteClip(); return; }
    }
    if (mode === 'select' && floating && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const step: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      if (step[e.key]) { e.preventDefault(); floating.r0 += step[e.key][0]; floating.c0 += step[e.key][1]; drawSelection(); showStatus(); return; }
      if (e.key === 'Enter') { e.preventDefault(); commitFloating(); return; }
      if (e.key === 'Escape') { e.preventDefault(); floating = null; drawSelection(); showStatus(); return; }
    }
    if (mode === 'select' && sel && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const step: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      if (step[e.key]) { e.preventDefault(); moveSelection(step[e.key][0], step[e.key][1]); drawSelection(); showStatus(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); eraseSelection(); return; }
      if (e.key === 'Escape') { e.preventDefault(); sel = null; drawSelection(); showStatus(); return; }
    }
    if (e.code === 'Space') { spaceDown = true; canvas.classList.add('cs-pan'); e.preventDefault(); }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (mode === 'pick' && e.key === 'Escape') { e.preventDefault(); setMode('paint'); return; }
    if (k === 'b') setMode('paint');
    else if (k === 'f') setMode('fill');
    else if (k === 'e') setMode('erase');
    else if (k === 'h') setMode('pan');
    else if (k === 's') setMode('select');
    else if (k === 'g') setMode('group');
    else if (k === 'k') setMode('area');
    else if (k === 't') setMode('cut');
    else if (k === 'm' && editorOpen) setMode('image');
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space') { spaceDown = false; canvas.classList.remove('cs-pan'); }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  // se la finestra perde il fuoco con lo Spazio premuto (una finestra di file, un altro programma) il rilascio non
  // arriva: lo Spazio restava «premuto» e ogni clic spostava la vista invece di disegnare o posare il timbro
  window.addEventListener('blur', () => { spaceDown = false; canvas.classList.remove('cs-pan'); });

  // ---- immagine di riferimento -----------------------------------------------
  $<HTMLInputElement>('imageInput').addEventListener('change', (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        source = { img, name: file.name };
        guideSnapped = false; // un'immagine nuova: la guida di prima non vale più
        crop = null;
        // SOPRA UN DISEGNO GIÀ FATTO (Lorenzo, 2026-10-13: «una volta caricato il DST poter inserire l'immagine
        // senza che il sistema mi ricalcoli tutto»): l'immagine è solo il riferimento, il ricamo resta com'è
        imageAsReference = st.cells.size > 0 && !(editorOpen && st.module);
        applySource();
      };
      img.onerror = () => { $('imageStatus').textContent = `${file.name}: immagine non leggibile.`; };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  /**
   * L'immagine di lavoro = l'originale, ritagliata se c'è un ritaglio. Il ritaglio si prende
   * sempre dall'ORIGINALE a piena risoluzione (non dai pixel già ridotti), così anche uno swatch
   * piccolo ha abbastanza dettaglio; poi si riduce a 600 px, che per il colore di una V bastano.
   * L'altezza del ricamo prende le proporzioni del pezzo, la griglia si ricalcola e la maglia si
   * rifà subito: poi si regolano le misure.
   */
  function applySource(): void {
    if (!source) return;
    if (editorOpen && st.module) {
      const full = { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight };
      const pitch = rowPitch(realGrid());
      const vpx = full.w / st.module.cols;
      st.module.guide = { x: 0, y: 0, w: full.w, h: vpx * (pitch / realGrid().cellW) * st.module.rows };
      $('edImageInfo').textContent = `${source.name}: ${full.w} × ${full.h} px. Trascina un riquadro intorno a un modulo dell’immagine, oppure «Trova da solo».`;
      root.querySelector<HTMLButtonElement>('#modeSel [data-mode="pick"]')!.hidden = false;
      refreshEditorView();
      setMode('pick');
      syncSteps(true);
      return;
    }
    const { img } = source;
    const cr = crop ?? { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    const scale = Math.min(1, 600 / Math.max(cr.w, cr.h));
    const cnv = document.createElement('canvas');
    cnv.width = Math.max(1, Math.round(cr.w * scale));
    cnv.height = Math.max(1, Math.round(cr.h * scale));
    const ctx = cnv.getContext('2d')!;
    ctx.drawImage(img, cr.x, cr.y, cr.w, cr.h, 0, 0, cnv.width, cnv.height);
    const data = ctx.getImageData(0, 0, cnv.width, cnv.height);
    image = { url: cnv.toDataURL('image/png'), w: cr.w, h: cr.h, px: { rgba: data.data, width: cnv.width, height: cnv.height } };
    if (imageAsReference) {
      // solo il riferimento: misure, disegno, fili e passaggi restano; l'immagine si stende sul ricamo. Con l'opacità a
      // 0 (com'è di partenza) non si vedeva: allora a metà
      if (imageOpacity <= 0) { imageOpacity = 0.5; num('imageOpacity').value = '50'; }
      draw();
      $('imageStatus').textContent = `${source.name}: riferimento sopra il ricamo (il disegno non cambia; «Maglia dall’immagine» lo rifà dall’immagine).`;
      return;
    }
    $<HTMLInputElement>('keepRatio').checked = true;
    target = { w: target.w, h: ratioHeight(target.w) };
    st.grid = gridForSize(target.w, target.h, st.grid.cellW, st.grid.cellH, st.grid.overlapPct ?? 0);
    syncFields();
    knitNow();
    $('imageStatus').textContent = crop
      ? `${source.name}: ritaglio di ${Math.round(cr.w)}×${Math.round(cr.h)} px su ${img.naturalWidth}×${img.naturalHeight}.`
      : `${source.name}: ${img.naturalWidth}×${img.naturalHeight} px.`;
    requestAnimationFrame(() => pz.fit());
  }

  function setCropping(on: boolean): void {
    cropping = on && !!image;
    if (cropping && areaPicking) setAreaPicking(false);
    const b = $('cropBtn');
    b.setAttribute('aria-pressed', cropping ? 'true' : 'false');
    b.classList.toggle('rg-button--primary', cropping);
    b.classList.toggle('rg-button--outline', !cropping);
    canvas.classList.toggle('cs-crop', cropping);
    if (cropping) $('imageStatus').textContent = st.module
      ? 'Trascina un rettangolo sull’immagine intera: diventa la guida del modulo (il modulo resta com’è).'
      : 'Trascina un rettangolo sul disegno: la maglia si rifà su quel pezzo.';
  }
  $('cropBtn').addEventListener('click', () => {
    if (!image) { $('imageStatus').textContent = 'Carica prima un’immagine.'; return; }
    setCropping(!cropping);
  });
  $('uncropBtn').addEventListener('click', () => {
    if (source && st.module) { pushUndo(); crop = null; st.module.guide = { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight }; setCropping(false); draw(); return; }
    if (!source || !crop) return;
    crop = null;
    setCropping(false);
    applySource();
  });

  /**
   * I gruppi sopra l'anteprima (in modalità Gruppi, o quello evidenziato dalla lista): un
   * rettangolo continuo nel colore di categoria col suo numero, diverso dal ritaglio tratteggiato.
   */
  const zonesOfKind = (kind: 'group' | 'area'): ZoneGroup[] => (kind === 'area' ? st.route.areas : st.route.groups) ?? [];
  /** I vertici di un gruppo o blocco: il contorno, o i quattro angoli del rettangolo. */
  const polyOf = (q: ZoneGroup) => (q.poly && q.poly.length >= 3 ? q.poly : [{ x: q.x, y: q.y }, { x: q.x + q.w, y: q.y }, { x: q.x + q.w, y: q.y + q.h }, { x: q.x, y: q.y + q.h }]);
  const r01 = (n: number) => Math.round(n * 10) / 10;
  const zoneFromPoly = (pts: Array<{ x: number; y: number }>): ZoneGroup => {
    const poly = pts.map((p) => ({ x: r01(p.x), y: r01(p.y) }));
    const xs = poly.map((p) => p.x), ys = poly.map((p) => p.y), x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: r01(Math.max(...xs) - x), h: r01(Math.max(...ys) - y), poly };
  };
  /** I vertici dei contorni di gruppi e blocchi vanno sugli incroci fra le V (snapToVGrid in zones.ts). */
  function snapZone(p: { x: number; y: number }): { x: number; y: number } { return snapToVGrid(st.grid, p); }
  /** Quanti mm della tela fa un pixel dello schermo (per la tolleranza del clic). */
  const mmPerPx = () => { const { w } = sizeMm(); return (w + 2 * margin()) / ($('layer').querySelector('svg')!.getBoundingClientRect().width || 1); };
  const segDist = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0;
    return Math.hypot(a.x + t * vx - p.x, a.y + t * vy - p.y);
  };
  /** Il gruppo (o blocco) il cui bordo passa vicino al punto: l'ultimo disegnato vince. -1 = nessuno. */
  function zoneAtBorder(kind: 'group' | 'area', p: { x: number; y: number }): number {
    const tol = 8 * mmPerPx(), zs = zonesOfKind(kind);
    for (let i = zs.length - 1; i >= 0; i--) { const pts = polyOf(zs[i]); for (let k = 0; k < pts.length; k++) if (segDist(p, pts[k], pts[(k + 1) % pts.length]) <= tol) return i; }
    return -1;
  }
  /** Sul contorno selezionato: un vertice (v >= 0) o il pallino a metà di un lato (mid = indice del lato). */
  function zoneHandleAt(p: { x: number; y: number }): { v: number; mid: boolean } | null {
    if (!zoneSel) return null;
    const q = zonesOfKind(zoneSel.kind)[zoneSel.i]; if (!q) return null;
    const pts = polyOf(q), tol = 9 * mmPerPx();
    // la maniglia più vicina al clic, vertice o pallino (sui contorni fitti sono vicini)
    let best: { v: number; mid: boolean; d: number } | null = null;
    for (let k = 0; k < pts.length; k++) {
      const b = pts[(k + 1) % pts.length];
      const dv = Math.hypot(pts[k].x - p.x, pts[k].y - p.y), dm = Math.hypot((pts[k].x + b.x) / 2 - p.x, (pts[k].y + b.y) / 2 - p.y);
      if (dv <= tol && (!best || dv < best.d)) best = { v: k, mid: false, d: dv };
      if (dm <= tol && (!best || dm < best.d)) best = { v: k, mid: true, d: dm };
    }
    return best ? { v: best.v, mid: best.mid } : null;
  }
  function setZone(kind: 'group' | 'area', i: number, q: ZoneGroup): void {
    const zs = [...zonesOfKind(kind)]; zs[i] = q;
    if (kind === 'area') st.route.areas = zs; else st.route.groups = zs;
  }
  function selectZone(sel: { kind: 'group' | 'area'; i: number } | null): void {
    zoneSel = sel; zoneEdit = null;
    buildGroups(); buildAreas(); showStatus();
  }
  /** Il clic con lo strumento Gruppi o Blocchi, prima di disegnare: true = l'ha usato la modifica del contorno. */
  function zonePointerDown(e: PointerEvent, kind: 'group' | 'area', p: { x: number; y: number }): boolean {
    if (polyDraft) return false;
    if (zoneSel && zoneSel.kind === kind) {
      const q = zonesOfKind(kind)[zoneSel.i];
      if (!q) { selectZone(null); return true; }
      const h = zoneHandleAt(p), pts = polyOf(q).map((pt) => ({ ...pt }));
      if (e.button === 2) {
        // il tasto destro su un vertice lo toglie (ne restano almeno tre)
        if (h && !h.mid && pts.length > 3) { pts.splice(h.v, 1); setZone(kind, zoneSel.i, zoneFromPoly(pts)); buildGroups(); buildAreas(); update(); }
        return true;
      }
      if (e.button !== 0) return true;
      if (h) {
        let v = h.v;
        if (h.mid) { const b = pts[(h.v + 1) % pts.length]; pts.splice(h.v + 1, 0, { x: (pts[h.v].x + b.x) / 2, y: (pts[h.v].y + b.y) / 2 }); v = h.v + 1; }
        zoneEdit = { kind, i: zoneSel.i, v, from: p, orig: pts };
      } else if (inGroup(q, p.x, p.y)) zoneEdit = { kind, i: zoneSel.i, v: -1, from: p, orig: pts };
      else { const hit = zoneAtBorder(kind, p); selectZone(hit >= 0 ? { kind, i: hit } : null); return true; }
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return true;
    }
    if (e.button !== 0) return false;
    const hit = zoneAtBorder(kind, p);
    if (hit < 0) return false;
    selectZone({ kind, i: hit });
    return true;
  }
  function zonePointerMove(p: { x: number; y: number }): void {
    const ed = zoneEdit!; const { w, h } = sizeMm(), g = st.grid, pa = rowPitch(g);
    // il vertice trascinato va sulla griglia; il contorno intero si sposta di V e righe intere
    const dx = p.x - ed.from.x, dy = p.y - ed.from.y;
    const sx = Math.round(dx / g.cellW) * g.cellW, sy = Math.round(dy / pa) * pa;
    const clamp = (pt: { x: number; y: number }) => ({ x: Math.min(w, Math.max(0, pt.x)), y: Math.min(h, Math.max(0, pt.y)) });
    const pts = ed.v >= 0 ? ed.orig.map((pt, k) => (k === ed.v ? snapZone({ x: pt.x + dx, y: pt.y + dy }) : pt)) : ed.orig.map((pt) => clamp({ x: pt.x + sx, y: pt.y + sy }));
    setZone(ed.kind, ed.i, zoneFromPoly(pts));
    drawGroups();
  }
  function zonePointerUp(): void { zoneEdit = null; buildGroups(); buildAreas(); update(); }

  function drawGroups(): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-groups')?.remove();
    const groups = st.route.groups ?? [];
    const areas = st.route.areas ?? [];
    const showG = mode === 'group' || groupHover >= 0, showA = mode === 'area' || areaHover >= 0;
    const rr = reroute && !editorOpen ? reroute : null;
    const hov = (mode === 'group' || mode === 'area') && !groupDrag ? zoneHoverPt : null;
    if (!(showG && groups.length) && !(showA && areas.length) && !groupDrag && !polyDraft && !rr && !zoneSel && !hov) return;
    const ns = 'http://www.w3.org/2000/svg';
    const layer = document.createElementNS(ns, 'g');
    layer.id = 'cs-groups';
    layer.setAttribute('pointer-events', 'none');
    const fs = Math.max(4, sizeMm().w / 45);
    const box = (q: ZoneGroup, strong: boolean, label: string, color = 'var(--rg-color-category-2)') => {
      // un rettangolo, o il contorno disegnato
      const rc = document.createElementNS(ns, q.poly && q.poly.length >= 3 ? 'path' : 'rect');
      if (q.poly && q.poly.length >= 3) rc.setAttribute('d', 'M' + q.poly.map((pt) => pt.x + ' ' + pt.y).join('L') + 'Z');
      else { rc.setAttribute('x', String(q.x)); rc.setAttribute('y', String(q.y)); rc.setAttribute('width', String(q.w)); rc.setAttribute('height', String(q.h)); }
      rc.setAttribute('vector-effect', 'non-scaling-stroke');
      rc.setAttribute('style', `fill:none;stroke:${color};stroke-width:${strong ? 3 : 2}`);
      layer.appendChild(rc);
      if (!label) return;
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', String(q.x + fs * 0.3)); t.setAttribute('y', String(q.y + fs * 1.05));
      t.setAttribute('font-size', String(fs));
      t.setAttribute('style', `fill:${color};font-family:var(--rg-font-mono);paint-order:stroke;stroke:var(--rg-color-white);stroke-width:3px;stroke-linejoin:round`);
      t.textContent = label;
      layer.appendChild(t);
    };
    if (showG) groups.forEach((q, i) => { if (mode === 'group' || i === groupHover) box(q, i === groupHover || (zoneSel?.kind === 'group' && zoneSel.i === i), String(i + 1)); });
    if (showA) areas.forEach((q, i) => { if (mode === 'area' || i === areaHover) box(q, i === areaHover || (zoneSel?.kind === 'area' && zoneSel.i === i), 'B' + (i + 1), 'var(--rg-color-category-3)'); });
    // il contorno selezionato: i vertici pieni (si trascinano), a metà di ogni lato un pallino vuoto (aggiunge un vertice)
    const sq = zoneSel ? zonesOfKind(zoneSel.kind)[zoneSel.i] : null;
    if (zoneSel && sq) {
      const col = zoneSel.kind === 'area' ? 'var(--rg-color-category-3)' : 'var(--rg-color-category-2)', pts = polyOf(sq);
      const dot = (x: number, y: number, r: number, fill: boolean) => {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(x)); c.setAttribute('cy', String(y)); c.setAttribute('r', String(r));
        c.setAttribute('style', `fill:${fill ? col : 'var(--rg-color-white)'};stroke:${fill ? 'var(--rg-color-white)' : col}`);
        c.setAttribute('stroke-width', '2'); c.setAttribute('vector-effect', 'non-scaling-stroke');
        layer.appendChild(c);
      };
      // in pixel dello schermo, non in mm (Lorenzo, 2026-12-02: «i pallini sono troppo grandi e non riesco a vedere
      // più la grafica sotto»): restano piccoli a ogni zoom, e draw() li rifà quando lo zoom si ferma
      const px = mmPerPx();
      pts.forEach((pt, k) => { const b = pts[(k + 1) % pts.length]; dot((pt.x + b.x) / 2, (pt.y + b.y) / 2, 3 * px, false); });
      pts.forEach((pt) => dot(pt.x, pt.y, 4 * px, true));
    }
    if (polyDraft && polyDraft.pts.length) {
      const pts = polyDraft.pts, col = polyDraft.kind === 'area' ? 'var(--rg-color-category-3)' : 'var(--rg-color-category-2)';
      const pl = document.createElementNS(ns, 'path');
      pl.setAttribute('d', 'M' + pts.map((pt) => pt.x + ' ' + pt.y).join('L') + (pts.length > 2 ? 'L' + pts[0].x + ' ' + pts[0].y : ''));
      pl.setAttribute('vector-effect', 'non-scaling-stroke');
      pl.setAttribute('style', `fill:none;stroke:${col};stroke-width:2;stroke-dasharray:6 4`);
      layer.appendChild(pl);
      for (const pt of pts) {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(pt.x)); c.setAttribute('cy', String(pt.y)); c.setAttribute('r', String(3.5 * mmPerPx()));
        c.setAttribute('style', `fill:${col}`);
        layer.appendChild(c);
      }
      // il lato che si aggiungerebbe col prossimo clic, fino all'incrocio sotto il mouse
      if (hov) {
        const last = pts[pts.length - 1], nx = document.createElementNS(ns, 'path');
        nx.setAttribute('d', `M${last.x} ${last.y}L${hov.x} ${hov.y}`);
        nx.setAttribute('vector-effect', 'non-scaling-stroke');
        nx.setAttribute('style', `fill:none;stroke:${col};stroke-width:1.5;stroke-dasharray:3 3;opacity:0.8`);
        layer.appendChild(nx);
      }
    }
    if (hov) {
      // l'incrocio della griglia dove cade il punto: un anellino, la grafica sotto resta visibile
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(hov.x)); c.setAttribute('cy', String(hov.y)); c.setAttribute('r', String(3.5 * mmPerPx()));
      c.setAttribute('style', `fill:none;stroke:${mode === 'area' ? 'var(--rg-color-category-3)' : 'var(--rg-color-category-2)'}`);
      c.setAttribute('stroke-width', '1.5'); c.setAttribute('vector-effect', 'non-scaling-stroke');
      layer.appendChild(c);
    }
    if (rr) {
      const Wf = 2 * st.grid.cols + 1;
      const enc = ([i, j]: [number, number]) => i * Wf + j;
      const xy = rerouteHandles() ?? [];
      const pts = xy;
      if (rerouteDrag) {
        const pl = document.createElementNS(ns, 'polyline');
        pl.setAttribute('points', xy.map((q) => `${q.x},${q.y}`).join(' '));
        pl.setAttribute('style', 'fill:none;stroke:var(--rg-color-focus);stroke-dasharray:5 4');
        pl.setAttribute('stroke-width', '1.5'); pl.setAttribute('vector-effect', 'non-scaling-stroke');
        layer.appendChild(pl);
      }
      pts.forEach((pt, n) => {
        const end = n === 0 || n === pts.length - 1;
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(pt.x)); c.setAttribute('cy', String(pt.y)); c.setAttribute('r', String(fs * (end ? 0.3 : 0.28)));
        c.setAttribute('style', end ? 'fill:none;stroke:var(--rg-color-focus)' : 'fill:var(--rg-color-focus);stroke:var(--rg-color-white)');
        c.setAttribute('stroke-width', '2'); c.setAttribute('vector-effect', 'non-scaling-stroke');
        layer.appendChild(c);
      });
    }
    if (groupDrag) {
      const d = groupDrag;
      box({ x: Math.min(d.a.x, d.b.x), y: Math.min(d.a.y, d.b.y), w: Math.abs(d.b.x - d.a.x), h: Math.abs(d.b.y - d.a.y) }, true, '');
    }
    svg.appendChild(layer);
  }

  /** Un gruppo o un blocco nuovo (rettangolo o contorno), in fondo alla sua lista. */
  function addZone(kind: 'group' | 'area', q: ZoneGroup): void {
    if (kind === 'area') { st.route.areas = [...(st.route.areas ?? []), q]; buildAreas(); }
    else { st.route.groups = [...(st.route.groups ?? []), q]; buildGroups(); }
    update();
  }
  /** La lista dei blocchi di ricamo nel pannello (04 Passaggi): l'ordine è quello di cucitura. */
  function buildAreas(): void {
    const areas = st.route.areas ?? [];
    const list = $('areaList');
    list.innerHTML = '';
    list.hidden = !areas.length;
    $('areaEmpty').hidden = areas.length > 0;
    $('areaClear').hidden = !areas.length;
    areas.forEach((q, i) => {
      const li = document.createElement('li');
      li.className = 'rg-list-row' + (zoneSel?.kind === 'area' && zoneSel.i === i ? ' is-selected' : '');
      li.innerHTML = `<div class="rg-list-row__head"><span class="rg-list-row__title">Blocco ${i + 1}</span><span class="rg-mono">${q.poly ? 'contorno, ' : ''}${fmtNum(Math.round(q.w))} × ${fmtNum(Math.round(q.h))} mm</span>`
        + `<span class="rg-list-row__actions">`
        + (i > 0 ? `<span class="rg-tooltip rg-tooltip--end"><button type="button" class="rg-icon-button" data-up aria-labelledby="tip-aup-${i}">`
          + '<svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 20V5M6 11l6-6 6 6"/></svg></button>'
          + `<span class="rg-tooltip__text" role="tooltip" id="tip-aup-${i}">Cuci prima il blocco ${i + 1}</span></span>` : '')
        + `<span class="rg-tooltip rg-tooltip--end"><button type="button" class="rg-icon-button rg-icon-button--danger" data-del aria-labelledby="tip-adel-${i}">`
        + `<svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg></button>`
        + `<span class="rg-tooltip__text" role="tooltip" id="tip-adel-${i}">Elimina Blocco ${i + 1}</span></span></span></div>`;
      li.addEventListener('mouseenter', () => { areaHover = i; drawGroups(); });
      li.addEventListener('mouseleave', () => { areaHover = -1; drawGroups(); });
      li.querySelector('[data-up]')?.addEventListener('click', () => {
        const next = [...areas];
        [next[i - 1], next[i]] = [next[i], next[i - 1]];
        st.route.areas = next;
        areaHover = -1;
        zoneSel = null;
        buildAreas();
        update();
      });
      li.querySelector('[data-del]')!.addEventListener('click', () => {
        st.route.areas = areas.filter((_, j) => j !== i);
        areaHover = -1;
        zoneSel = null;
        buildAreas();
        update();
      });
      list.appendChild(li);
    });
    drawGroups();
  }
  $('areaClear').addEventListener('click', () => {
    const n = (st.route.areas ?? []).length;
    if (!n || !window.confirm(n === 1 ? 'Togliere il blocco?' : `Togliere tutti i ${n} blocchi?`)) return;
    st.route.areas = [];
    zoneSel = null;
    buildAreas();
    update();
  });
  /** La lista dei gruppi nel pannello (04 Passaggi). */
  function buildGroups(): void {
    const groups = st.route.groups ?? [];
    const list = $('groupList');
    list.innerHTML = '';
    list.hidden = !groups.length;
    $('groupEmpty').hidden = groups.length > 0;
    $('groupClear').hidden = !groups.length;
    groups.forEach((q, i) => {
      const li = document.createElement('li');
      li.className = 'rg-list-row' + (zoneSel?.kind === 'group' && zoneSel.i === i ? ' is-selected' : '');
      li.innerHTML = `<div class="rg-list-row__head"><span class="rg-list-row__title">Gruppo ${i + 1}</span><span class="rg-mono">${q.poly ? 'contorno, ' : ''}${fmtNum(Math.round(q.w))} × ${fmtNum(Math.round(q.h))} mm</span>`
        + `<span class="rg-list-row__actions">`
        + (i > 0 ? `<span class="rg-tooltip rg-tooltip--end"><button type="button" class="rg-icon-button" data-up aria-labelledby="tip-gup-${i}">`
          + '<svg class="rg-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M12 20V5M6 11l6-6 6 6"/></svg></button>'
          + `<span class="rg-tooltip__text" role="tooltip" id="tip-gup-${i}">Cuci prima il gruppo ${i + 1}</span></span>` : '')
        + `<span class="rg-tooltip rg-tooltip--end"><button type="button" class="rg-icon-button rg-icon-button--danger" data-del aria-labelledby="tip-gdel-${i}">`
        + `<svg class="rg-icon" aria-hidden="true" focusable="false"><use href="${ICONS}#rg-icon-elimina"></use></svg></button>`
        + `<span class="rg-tooltip__text" role="tooltip" id="tip-gdel-${i}">Elimina Gruppo ${i + 1}</span></span></span></div>`;
      li.addEventListener('mouseenter', () => { groupHover = i; drawGroups(); });
      li.addEventListener('mouseleave', () => { groupHover = -1; drawGroups(); });
      li.querySelector('[data-up]')?.addEventListener('click', () => {
        const next = [...groups];
        [next[i - 1], next[i]] = [next[i], next[i - 1]];
        st.route.groups = next;
        groupHover = -1;
        zoneSel = null;
        buildGroups();
        update();
      });
      li.querySelector('[data-del]')!.addEventListener('click', () => {
        st.route.groups = groups.filter((_, j) => j !== i);
        groupHover = -1;
        zoneSel = null;
        buildGroups();
        update();
      });
      list.appendChild(li);
    });
    drawGroups();
  }
  $('groupClear').addEventListener('click', () => {
    const n = (st.route.groups ?? []).length;
    if (!n || !window.confirm(n === 1 ? 'Togliere il gruppo?' : `Togliere tutti i ${n} gruppi?`)) return;
    st.route.groups = [];
    zoneSel = null;
    buildGroups();
    update();
  });

  // ---- IL TIMBRO (stamp.ts; Lorenzo, 2026-10-19: «una parte di grafica che voglio riprendere da un altro DST») ----
  /** Il pezzo pronto da posare: già alla misura delle V, coi fili del progetto. `off` = lo spostamento con le frecce. */
  let stampSel: { s: Stamp; name: string; at: { r: number; c: number } | null; off: { r: number; c: number }; placed: number; hidden: boolean } | null = null;
  /** Il progetto da cui si prende: la griglia, le celle, i fili, il fondo. */
  function readSource(meta: Record<string, unknown>): { grid: GridSpec; cells: Cells; threads: Thread[]; base: number | null } | null {
    if (meta.rgProject !== 'cross-stitch') return null;
    const g = meta.grid as Partial<GridSpec> | undefined;
    if (!g || !g.cols || !g.rows || !g.cellW || !g.cellH) return null;
    const grid: GridSpec = { cols: clampInt(g.cols, 1, 1000), rows: clampInt(g.rows, 1, 1000), cellW: Number(g.cellW), cellH: Number(g.cellH), overlapPct: Math.min(90, Math.max(0, Number(g.overlapPct) || 0)) };
    const threads = Array.isArray(meta.threads) ? (meta.threads as Thread[]).map((t) => ({ hex: asHex6(String(t.hex)), passes: Math.max(1, Math.round(Number(t.passes) || 1)) })) : [];
    if (!threads.length) return null;
    const b = (meta.route as { base?: { color?: number } | null } | undefined)?.base;
    return { grid, cells: cellsFromJson(grid, meta.cells), threads, base: b && Number.isInteger(b.color) ? Number(b.color) : null };
  }
  $<HTMLInputElement>('stampInput').addEventListener('change', (ev) => {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const isDst = /\.dst$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const meta = isDst ? readDstMetadata(new Uint8Array(reader.result as ArrayBuffer)) : readProjectMetadata(String(reader.result));
        const src = meta ? readSource(meta) : null;
        if (!src || !src.cells.size) { $('stampStatus').textContent = `${file.name}: non è un progetto Punto croce (o è vuoto).`; return; }
        openStampDialog(src, file.name.replace(/\.[^.]+$/, '').replace(/-cross-stitch$/, ''));
      } catch (e) { $('stampStatus').textContent = 'Errore: ' + (e as Error).message; }
    };
    if (isDst) reader.readAsArrayBuffer(file); else reader.readAsText(file);
  });

  /** La finestra: si sceglie la parte (riquadro sull'anteprima), il fondo sì o no, dove va ogni filo. */
  function openStampDialog(src: { grid: GridSpec; cells: Cells; threads: Thread[]; base: number | null }, name: string): void {
    if (editorOpen || moduleView) { $('stampStatus').textContent = 'Il pezzo si posa sul ricamo: esci prima dall’editor o dalla vista modulo.'; return; }
    const esc = (t: string) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[ch]);
    const back = document.createElement('div');
    back.className = 'rg-modal-backdrop is-open';
    back.setAttribute('role', 'presentation');
    back.innerHTML = `<div class="rg-modal rg-modal--lg" role="dialog" aria-modal="true" aria-labelledby="cs-pick-title">
      <header class="rg-modal__header"><h2 class="rg-modal__title" id="cs-pick-title">Inserisci un pezzo da ${esc(name)}</h2><button class="rg-modal__close" type="button" aria-label="Chiudi" data-pick-close>×</button></header>
      <div class="rg-modal__body rg-stack">
        <div>
          <div class="cs-pick__stage rg-u-border rg-u-border-strong"><canvas id="pickCanvas" tabindex="0" role="img" aria-label="Anteprima del ricamo da cui prendere il pezzo" aria-describedby="pickHelp"></canvas></div>
          <p class="rg-small rg-u-muted rg-u-mt-2" id="pickHelp" aria-live="polite">Trascina un riquadro attorno alla parte da prendere; senza riquadro si prende tutto.</p>
        </div>
        <label class="rg-toggle"><input type="checkbox" id="pickBase"><span class="rg-toggle__track"></span><span>Porta anche il fondo</span></label>
        <div><h3 class="rg-label" id="pickThreadsTitle">Fili del pezzo</h3><div id="pickThreadsHost"></div></div>
      </div>
      <footer class="rg-modal__footer"><button class="rg-button rg-button--ghost" type="button" data-pick-close>Annulla</button><button class="rg-button rg-button--primary" type="button" id="pickOk">Prendi il pezzo</button></footer>
    </div>`;
    document.body.appendChild(back);
    const q = <T extends HTMLElement>(sel: string) => back.querySelector<T>(sel)!;
    const cv = q<HTMLCanvasElement>('#pickCanvas');
    const g = src.grid, pitch = rowPitch(g), Wmm = g.cols * g.cellW, Hmm = gridHeight(g);
    let sel: { r0: number; r1: number; c0: number; c1: number } | null = null;
    let drag: { x0: number; y0: number; x1: number; y1: number } | null = null;
    const fit = () => { const box = cv.parentElement!.getBoundingClientRect(); const k = Math.min(box.width / Wmm, box.height / Hmm); return { k, ox: (box.width - Wmm * k) / 2, oy: (box.height - Hmm * k) / 2, w: box.width, h: box.height }; };
    const tok = (n: string, d: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
    const paint = () => {
      const f2 = fit(), dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(f2.w * dpr); cv.height = Math.round(f2.h * dpr);
      const ctx = cv.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = tok('--rg-color-white', '#fff'); ctx.fillRect(0, 0, f2.w, f2.h);
      for (const [k, m] of src.cells) {
        const r = Math.floor(k / g.cols), c = k % g.cols;
        ctx.fillStyle = src.threads[m.color]?.hex ?? '#000';
        ctx.fillRect(f2.ox + c * g.cellW * f2.k, f2.oy + r * pitch * f2.k, g.cellW * f2.k + 0.5, g.cellH * f2.k + 0.5);
      }
      const box = drag ? drag : sel ? { x0: f2.ox + sel.c0 * g.cellW * f2.k, y0: f2.oy + sel.r0 * pitch * f2.k, x1: f2.ox + sel.c1 * g.cellW * f2.k, y1: f2.oy + ((sel.r1 - 1) * pitch + g.cellH) * f2.k } : null;
      if (box) {
        ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeStyle = tok('--rg-color-focus', '#000');
        ctx.strokeRect(Math.min(box.x0, box.x1), Math.min(box.y0, box.y1), Math.abs(box.x1 - box.x0), Math.abs(box.y1 - box.y0));
      }
    };
    /** Le celle del riquadro trascinato (in px dell'anteprima). */
    const toCells = (d: { x0: number; y0: number; x1: number; y1: number }) => {
      const f2 = fit(), mx = (x: number) => (x - f2.ox) / f2.k, my = (y: number) => (y - f2.oy) / f2.k;
      const xa = Math.min(mx(d.x0), mx(d.x1)), xb = Math.max(mx(d.x0), mx(d.x1)), ya = Math.min(my(d.y0), my(d.y1)), yb = Math.max(my(d.y0), my(d.y1));
      const c0 = Math.max(0, Math.floor(xa / g.cellW)), c1 = Math.min(g.cols, Math.ceil(xb / g.cellW));
      const r0 = Math.max(0, Math.floor(ya / pitch)), r1 = Math.min(g.rows, Math.ceil(yb / pitch));
      return c1 - c0 >= 1 && r1 - r0 >= 1 ? { r0, r1, c0, c1 } : null;
    };
    const current = () => extractStamp(g, src.cells, sel ? sel.r0 : 0, sel ? sel.r1 : g.rows, sel ? sel.c0 : 0, sel ? sel.c1 : g.cols, q<HTMLInputElement>('#pickBase').checked ? null : src.base);
    const proposal = () => proposeColorMap(src.threads, st.threads, stampColors(current()), { selected: activeThread, base: st.route.base?.color ?? null });
    const buildList = () => {
      const s0 = current(), used = stampColors(s0), prop = proposal(), host = q('#pickThreadsHost');
      if (!used.length) { host.innerHTML = '<p class="rg-color-map__empty">Nessun punto nel riquadro: allargalo o toglilo per prendere tutto.</p>'; return; }
      host.innerHTML = '<ul class="rg-color-map" id="pickThreads" aria-labelledby="pickThreadsTitle">' + used.map((k) => {
        const t = src.threads[k], lab = `Filo ${k + 1} · ${t.hex.toUpperCase()}`;
        const opts = st.threads.map((d, i) => `<option value="${i}"${prop[k]?.to === i ? ' selected' : ''}>→ Filo ${i + 1} · ${d.hex.toUpperCase()}${prop[k]?.to === i && prop[k].same ? ' (stesso colore)' : ''}${i === activeThread ? ' (selezionato)' : ''}${i === st.route.base?.color ? ' (fondo)' : ''}</option>`).join('')
          + `<option value="new">Aggiungi come filo nuovo</option>`;
        return `<li class="rg-color-map__row"><span class="rg-color-map__swatch" style="--swatch:${t.hex}"></span><span class="rg-color-map__code">Filo ${k + 1} <span class="rg-color-map__meta">${t.hex.toUpperCase()}</span></span><select class="rg-select rg-color-map__target" data-src="${k}" aria-label="Destinazione per ${lab}">${opts}</select></li>`;
      }).join('') + '</ul>';
      const sz = s0.rows ? `Il pezzo: ${s0.cols} × ${s0.rows} V` : 'Il pezzo è vuoto';
      const same = Math.abs(g.cellW - st.grid.cellW) < 1e-6 && Math.abs(g.cellH - st.grid.cellH) < 1e-6 && Math.abs((g.overlapPct ?? 0) - (st.grid.overlapPct ?? 0)) < 1e-6;
      q('#pickHelp').textContent = `${sz}${sel ? '' : ' (tutto il ricamo)'}. ${same ? 'Stessa V del progetto aperto.' : `La V qui è ${fmtNum(g.cellW)} × ${fmtNum(g.cellH)} mm, nel progetto aperto ${fmtNum(st.grid.cellW)} × ${fmtNum(st.grid.cellH)}: il pezzo si riporta alle stesse misure in mm e si deforma un po’ (da ritoccare).`}`;
    };
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey, true); $<HTMLInputElement>('stampInput').focus(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === 'Tab') { // il focus resta nella finestra
        const items = [...back.querySelectorAll<HTMLElement>('button, select, input, canvas[tabindex]')].filter((x) => !x.hasAttribute('disabled'));
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); } else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t === back || t.closest('[data-pick-close]')) close(); });
    cv.addEventListener('pointerdown', (e) => { const b = cv.getBoundingClientRect(); drag = { x0: e.clientX - b.left, y0: e.clientY - b.top, x1: e.clientX - b.left, y1: e.clientY - b.top }; cv.setPointerCapture(e.pointerId); paint(); });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const b = cv.getBoundingClientRect(); drag.x1 = e.clientX - b.left; drag.y1 = e.clientY - b.top;
      const c = toCells(drag); q('#pickHelp').textContent = c ? `Riquadro ${c.c1 - c.c0} × ${c.r1 - c.r0} V` : 'Trascina un riquadro attorno alla parte da prendere.';
      paint();
    });
    cv.addEventListener('pointerup', () => { if (!drag) return; const c = Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0) > 4 ? toCells(drag) : null; drag = null; sel = c; paint(); buildList(); });
    q<HTMLInputElement>('#pickBase').addEventListener('change', buildList);
    q('#pickOk').addEventListener('click', () => {
      const s0 = current();
      if (!s0.rows) { q('#pickHelp').textContent = 'Nessun punto nel riquadro: allargalo o toglilo per prendere tutto.'; return; }
      // dove va ogni filo; i fili nuovi in fondo alla tavolozza
      const map: Record<number, number> = {};
      back.querySelectorAll<HTMLSelectElement>('select[data-src]').forEach((x) => {
        const k = Number(x.dataset.src);
        if (x.value === 'new') { st.threads.push({ hex: src.threads[k].hex, passes: src.threads[k].passes }); map[k] = st.threads.length - 1; }
        else map[k] = Number(x.value);
      });
      const mapped: Stamp = { ...s0, marks: s0.marks.map((m) => (m ? { stitch: m.stitch, color: map[m.color] ?? 0 } : null)) };
      const fitted = fitStamp(mapped, st.grid);
      stampSel = { s: fitted.stamp, name, at: null, off: { r: 0, c: 0 }, placed: 0, hidden: false };
      close();
      buildThreads();
      root.querySelector<HTMLButtonElement>('#modeSel [data-mode="stamp"]')!.hidden = false;
      setMode('stamp');
      $('stampStatus').textContent = `${name}: pezzo di ${fitted.stamp.cols} × ${fitted.stamp.rows} V pronto${fitted.exact ? '' : ' (riportato alla V del progetto: da ritoccare)'}. Clic sul disegno per posarlo.`;
      showStatus();
    });
    paint(); buildList(); cv.focus(); requestAnimationFrame(paint);
  }
  /** Dove cade il pezzo: centrato sul mouse, più lo spostamento con le frecce. */
  const stampOrigin = (): { r: number; c: number } | null => {
    if (!stampSel?.at) return null;
    return { r: stampSel.at.r - Math.floor(stampSel.s.rows / 2) + stampSel.off.r, c: stampSel.at.c - Math.floor(stampSel.s.cols / 2) + stampSel.off.c };
  };
  /** L'ombra del pezzo sulla tela: un tracciato per filo, mezzo trasparente, col bordo del riquadro. */
  function drawStamp(): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-stamp')?.remove();
    const o = stampOrigin();
    if (mode !== 'stamp' || !stampSel || !o || stampSel.hidden) return;
    const ns = 'http://www.w3.org/2000/svg', g = st.grid, p = rowPitch(g), s0 = stampSel.s;
    const layer = document.createElementNS(ns, 'g');
    layer.id = 'cs-stamp';
    layer.setAttribute('pointer-events', 'none');
    const byColor = new Map<number, string[]>();
    s0.marks.forEach((m, i) => { if (!m) return; const r = o.r + Math.floor(i / s0.cols), c = o.c + (i % s0.cols); if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) return; const l = byColor.get(m.color) ?? []; l.push(`M${c * g.cellW} ${r * p}h${g.cellW}v${g.cellH}h${-g.cellW}z`); byColor.set(m.color, l); });
    for (const [col, parts] of byColor) { const path = document.createElementNS(ns, 'path'); path.setAttribute('d', parts.join('')); path.setAttribute('style', `fill:${st.threads[col]?.hex ?? '#000'};fill-opacity:0.75`); layer.appendChild(path); }
    const box = document.createElementNS(ns, 'rect');
    box.setAttribute('x', String(o.c * g.cellW)); box.setAttribute('y', String(o.r * p)); box.setAttribute('width', String(s0.cols * g.cellW)); box.setAttribute('height', String((s0.rows - 1) * p + g.cellH));
    box.setAttribute('vector-effect', 'non-scaling-stroke'); box.setAttribute('style', 'fill:none;stroke:var(--rg-color-focus);stroke-width:2;stroke-dasharray:6 4');
    layer.appendChild(box);
    svg.appendChild(layer);
  }
  /** Il pezzo posato dove si vede l'ombra. */
  function placeStamp(): void {
    const o = stampOrigin();
    if (!stampSel || !o) return;
    pushUndo();
    // (Lorenzo, 2026-10-19: «quando clicco non funziona più»: il pezzo si posava, ma l'ombra restava sopra e la barra
    // non lo diceva) — posato, l'ombra sparisce finché il mouse non si sposta, e la barra conta i pezzi posati
    const edits = stampEdits(st.grid, stampSel.s, o.r, o.c, {});
    if (!edits.length) { undo.pop(); $('status').textContent = 'Il pezzo cade tutto fuori dal disegno: clicca più all’interno.'; return; }
    if (!applyEdits(st.grid, st.cells, edits)) { undo.pop(); $('status').textContent = 'Qui il pezzo c’è già uguale: niente da posare.'; return; }
    recordRetouch(edits);
    stampSel.placed++;
    const baseC = st.route.base?.color;
    if (baseC !== undefined && edits.every((e) => e.mark?.color === baseC)) $('stampStatus').textContent = 'Attenzione: il pezzo è tutto sul filo del fondo, sul disegno non si vede. Riprendilo e scegli un altro filo.';
    stampSel.hidden = true;
    drawStamp();
    fromImage = false;
    buildThreads();
    update();
    $('status').textContent = `Pezzo posato (${stampSel.s.cols} × ${stampSel.s.rows} V). Clic per posarne un altro, Esc per finire; Annulla lo toglie.`;
  }

  /**
   * Il passaggio (o il salto a mano) più vicino al clic, entro 8 px sullo schermo: un passaggio
   * diventa salto, un salto a mano torna passaggio.
   */
  /** Il passaggio (o salto a mano) più vicino al clic, entro 8 px: i vertici che collega (reticolo di routeGeom). */
  /** Il passaggio sotto il mouse; `jumps`: anche i salti del tool (Ridisegna passaggio li trasforma in passaggi). */
  function travelAt(p: { x: number; y: number }, jumps = false): { from: number; to: number; key: string; free?: boolean; color?: number } | null {
    if (!result) return null;
    const { w } = sizeMm();
    const pxPerMm = ($('layer').querySelector('svg')!.getBoundingClientRect().width || 1) / (w + 2 * margin());
    const tol = 8 / pxPerMm;
    const cuts = cutSet();
    const dSeg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy;
      const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0;
      return Math.hypot(a.x + t * vx - p.x, a.y + t * vy - p.y);
    };
    let best: { from: number; to: number; key: string; d: number; free?: boolean; color?: number } | null = null;
    for (const cr of result.colors) {
      if (st.threads[cr.color]?.hidden) continue;
      const segs = cr.segs;
      // IL CLIC SULLA LINEA CHE SI VEDE (Lorenzo, 2026-11-30: «è lo stop con il bianco che non posso modificare»): coi
      // passaggi nascosti dritti la linea disegnata corre a metà altezza delle V, mentre i tratti veri vanno a zig-zag
      // sulle gambe; ingrandito, il clic sulla linea dritta cadeva a più di 8 px dai tratti e il passaggio non si prendeva
      const straight = st.stitch.straightHidden ? straightHiddenRuns(routeGeom.grid, segs) : null;
      for (let i = 0; i < segs.length; i++) {
        if (segs[i].kind === 'stitch') continue;
        let j = i, d = Infinity;
        // il primo salto di un filo è il posizionamento e non si ridisegna; nell'editor ogni fascia comincia dal suo
        // ingresso sul bordo, e il salto da lì alla prima V sì (routing.ts, `startAt`)
        if (segs[i].kind === 'jump') { j = i + 1; if (cuts.has(cutKeyOf(segs[i].from, segs[i].to)) === jumps || (jumps && i === 0 && !editorOpen)) continue; }
        else while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
        for (let q = i; q < j; q++) {
          const run = straight?.get(q);
          if (run) for (let k = 1; k < run.pts.length; k++) d = Math.min(d, dSeg({ x: run.pts[k - 1].x + routeGeom.dx, y: run.pts[k - 1].y + routeGeom.dy }, { x: run.pts[k].x + routeGeom.dx, y: run.pts[k].y + routeGeom.dy }));
          const [a, b] = segmentPoints(routeGeom.grid, segs[q].from, segs[q].to);
          d = Math.min(d, dSeg({ x: a.x + routeGeom.dx, y: a.y + routeGeom.dy }, { x: b.x + routeGeom.dx, y: b.y + routeGeom.dy }));
        }
        if (d <= tol && (!best || d < best.d)) best = { from: segs[i].from, to: segs[j - 1].to, key: cutKeyOf(segs[i].from, segs[j - 1].to), d, free: segs.slice(i, j).some((sg) => sg.free), color: cr.color };
        i = j - 1;
      }
    }
    return best;
  }
  function toggleCutAt(p: { x: number; y: number }): void {
    if (!result) return;
    // nell'editor: il salto è del modulo (vale in ogni copia, è nel percorso del modulo)
    if (editorOpen && st.module) {
      const t = travelAt(p);
      if (!t) { $('status').textContent = 'Nessun passaggio qui: clicca sopra una linea di passaggio.'; return; }
      const a = viewToMod(t.from), b = viewToMod(t.to);
      if (a < 0 || b < 0) { $('status').textContent = 'Il passaggio non è dentro il modulo al centro: cliccalo lì.'; return; }
      pushUndo();
      const m = st.module, list = m.cuts ?? [];
      const same = (q: [number, number]) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a);
      m.cuts = list.some(same) ? list.filter((q) => !same(q)) : [...list, [a, b]];
      if (editorSnap) editorSnap.changed = true;
      update();
      return;
    }
    const { w } = sizeMm();
    const pxPerMm = ($('layer').querySelector('svg')!.getBoundingClientRect().width || 1) / (w + 2 * margin());
    const tol = 8 / pxPerMm;
    const cuts = cutSet();
    const dSeg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy;
      const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0;
      return Math.hypot(a.x + t * vx - p.x, a.y + t * vy - p.y);
    };
    let best: { key: string; d: number } | null = null;
    for (const cr of result.colors) {
      if (st.threads[cr.color]?.hidden) continue;
      const segs = cr.segs;
      for (let i = 0; i < segs.length; i++) {
        if (segs[i].kind === 'stitch') continue;
        let j = i, d = Infinity;
        if (segs[i].kind === 'jump') {
          j = i + 1;
          const key = cutKeyOf(segs[i].from, segs[i].to);
          if (!cuts.has(key)) { continue; } // i salti automatici non si toccano
        } else while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
        for (let q = i; q < j; q++) {
          const [a, b] = segmentPoints(routeGeom.grid, segs[q].from, segs[q].to);
          d = Math.min(d, dSeg({ x: a.x + routeGeom.dx, y: a.y + routeGeom.dy }, { x: b.x + routeGeom.dx, y: b.y + routeGeom.dy }));
        }
        const key = cutKeyOf(segs[i].from, segs[j - 1].to);
        if (d <= tol && (!best || d < best.d)) best = { key, d };
        i = j - 1;
      }
    }
    if (!best) { $('status').textContent = 'Nessun passaggio qui: clicca sopra una linea di passaggio.'; return; }
    const [i1, j1, i2, j2] = best.key.split(',').map(Number);
    const had = cuts.has(best.key);
    if (st.module && (moduleView || $<HTMLInputElement>('editAllCopies').checked)) {
      // con un modulo il salto vale in ogni copia: si toglie o si mette in tutte
      const R = viewRow0(), C = st.module.cols;
      const rel: [number, number, number, number] = moduleView ? [i1 - R, j1 - 2 * C, i2 - R, j2 - 2 * C] : moduleRel(i1, j1, i2, j2);
      const keys = new Set(allCopiesOf(rel).map((q) => cutKeyNorm(...q)));
      st.cuts = had ? st.cuts.filter((c) => !keys.has(cutKeyOf2(c))) : [...st.cuts.filter((c) => !keys.has(cutKeyOf2(c))), ...allCopiesOf(rel)];
    } else {
      st.cuts = had
        ? st.cuts.filter((c) => cutKeyOf2(c) !== best!.key)
        : [...st.cuts, [i1, j1, i2, j2]];
    }
    update();
  }
  const cutKeyOf2 = ([i1, j1, i2, j2]: [number, number, number, number]) => (i1 < i2 || (i1 === i2 && j1 <= j2) ? `${i1},${j1},${i2},${j2}` : `${i2},${j2},${i1},${j1}`);

  /** Il rettangolo dell'area che si sta tirando. */
  function drawAreaDrag(): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-area-drag')?.remove();
    if (!areaDrag) return;
    const d = areaDrag;
    const rc = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rc.id = 'cs-area-drag';
    rc.setAttribute('x', String(Math.min(d.a.x, d.b.x))); rc.setAttribute('y', String(Math.min(d.a.y, d.b.y)));
    rc.setAttribute('width', String(Math.abs(d.b.x - d.a.x))); rc.setAttribute('height', String(Math.abs(d.b.y - d.a.y)));
    rc.setAttribute('vector-effect', 'non-scaling-stroke');
    rc.setAttribute('pointer-events', 'none');
    rc.setAttribute('style', 'fill:none;stroke:var(--rg-color-focus);stroke-width:2');
    svg.appendChild(rc);
  }
  function setAreaPicking(on: boolean): void {
    areaPicking = on;
    if (on) setCropping(false);
    const b = $('areaBtn');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.toggle('rg-button--primary', on);
    b.classList.toggle('rg-button--outline', !on);
    canvas.classList.toggle('cs-crop', on || cropping);
    if (on) $('status').textContent = 'Trascina un rettangolo sul disegno: passaggi ed export solo lì, il resto rimane.';
  }
  $('areaBtn').addEventListener('click', () => setAreaPicking(!areaPicking));
  $('areaAllBtn').addEventListener('click', () => { st.area = null; setAreaPicking(false); update(); });

  /** Il rettangolo che si sta tirando, disegnato sopra l'anteprima. */
  function drawCropRect(a: { x: number; y: number }, b: { x: number; y: number }): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    let r = svg.querySelector<SVGRectElement>('#cs-crop-rect');
    if (!r) {
      r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.id = 'cs-crop-rect';
      r.setAttribute('style', 'fill:none;stroke:var(--rg-color-focus);stroke-width:2;stroke-dasharray:6 4');
      r.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.appendChild(r);
    }
    r.setAttribute('x', String(Math.min(a.x, b.x)));
    r.setAttribute('y', String(Math.min(a.y, b.y)));
    r.setAttribute('width', String(Math.abs(b.x - a.x)));
    r.setAttribute('height', String(Math.abs(b.y - a.y)));
  }

  /** Chiude il ritaglio: il rettangolo (in mm sulla griglia) diventa un pezzo dell'immagine. */
  function finishCrop(a: { x: number; y: number }, b: { x: number; y: number }): void {
    if (!source || !image) return;
    const { w, h } = sizeMm();
    const fx0 = Math.min(a.x, b.x) / w, fx1 = Math.max(a.x, b.x) / w;
    const fy0 = Math.min(a.y, b.y) / h, fy1 = Math.max(a.y, b.y) / h;
    if (fx1 - fx0 < 0.02 || fy1 - fy0 < 0.02) { draw(); return; } // un clic, non un rettangolo
    // L'immagine è stirata sulla griglia: le frazioni della griglia sono frazioni del pezzo attuale.
    // Con un modulo il ritaglio è la GUIDA: si sceglie sull'immagine intera e cambia solo lei, il
    // modulo resta (Lorenzo: «devo poter cambiare anche il ritaglio se vedo che è necessario»).
    if (st.module) {
      const full = { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight };
      crop = { x: full.x + fx0 * full.w, y: full.y + fy0 * full.h, w: (fx1 - fx0) * full.w, h: (fy1 - fy0) * full.h };
      pushUndo();
      st.module.guide = { ...crop };
      // un modulo disegnato ancora vuoto (tutto base) prende le proporzioni del ritaglio nuovo
      if (st.module.drawn && st.module.marks.every((m) => m && m.color === 0)) {
        const rows = Math.max(2, Math.round(st.module.cols * (crop.h / crop.w) * (st.grid.cellW / rowPitch(moduleView && realDesign ? realDesign.grid : st.grid))));
        if (rows !== st.module.rows) {
          st.module = resizeModule(st.module, st.module.cols, rows, { stitch: 'v', color: 0 });
          st.route.strips = { rows, shiftMm: st.route.strips?.shiftMm ?? 0 };
          if (moduleView && realDesign) st.grid = viewGridOf(realDesign.grid, st.module);
          syncModuleUI();
          setCropping(false);
          moduleChanged();
          $('imageStatus').textContent = `Guida del modulo: il pezzo ${Math.round(crop.w)} × ${Math.round(crop.h)} px dell’immagine; il modulo vuoto ora è ${st.module.cols} × ${rows} V.`;
          $('moduleInfo').textContent = newModuleInfo(st.module.cols, rows);
          return;
        }
      }
      setCropping(false);
      $('imageStatus').textContent = `Guida del modulo: il pezzo ${Math.round(crop.w)} × ${Math.round(crop.h)} px dell’immagine, stirato su ogni copia.`;
      draw();
      return;
    }
    const cur = crop ?? { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight };
    crop = { x: cur.x + fx0 * cur.w, y: cur.y + fy0 * cur.h, w: (fx1 - fx0) * cur.w, h: (fy1 - fy0) * cur.h };
    setCropping(false);
    applySource();
  }
  num('imageOpacity').addEventListener('change', () => {
    imageOpacity = Math.min(100, Math.max(0, readNum('imageOpacity') || 0)) / 100;
    draw();
  });
  /** Le opzioni della lettura: il fondo è l'ultimo filo, quello che sta sopra. */
  function knitOpts() {
    // il fondo della lettura: la base, se c'è (prima era l'ultimo filo), e il filo più vicino in Lab
    return { ...knit, background: st.route.base?.color ?? st.threads.length - 1, lab: true };
  }

  /** Rilegge l'immagine coi fili che ci sono (senza ricalcolarne i colori). */
  function reknit(): void {
    if (!image) return;
    pushUndo();
    if (st.module) { st.module = null; st.retouch.clear(); syncModuleUI(); } // la maglia copre tutto il ricamo: il modulo si toglie
    st.cells = knitFromImage(st.grid, image.px, threadRgb(), knitOpts());
    fromImage = true;
    imageAsReference = false;
    buildThreads();
    update();
  }

  function syncKnit(): void {
    num('detailPct').value = fmtNum(knit.detailPct);
    root.querySelectorAll<HTMLButtonElement>('#knitStitchSel .rg-segmented__item').forEach((b) => {
      const on = b.dataset.kstitch === knit.stitch;
      b.classList.toggle('rg-segmented__item--active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  root.querySelectorAll<HTMLButtonElement>('#knitStitchSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => {
    knit.stitch = b.dataset.kstitch as KnitStitch;
    syncKnit();
    reknit();
  }));
  num('detailPct').addEventListener('change', () => {
    knit.detailPct = Math.min(100, Math.max(1, readNum('detailPct') || DEFAULT_KNIT.detailPct));
    syncKnit();
    reknit();
  });
  syncKnit();

  /** I fili attuali in RGB, per assegnare le V. */
  function threadRgb(): Array<[number, number, number]> {
    return st.threads.map((t) => {
      const h = asHex6(t.hex);
      return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    });
  }

  /** La maglia dall'immagine: i colori dei fili dall'immagine (chiaro prima), poi una V per cella. */
  function knitNow(): void {
    if (moduleView) exitModuleView();
    if (!image) { $('imageStatus').textContent = 'Carica prima un’immagine.'; return; }
    // I colori: median-cut, poi affinati (senza, il nero del giornale usciva grigio #8D8D8D).
    // L'ordine: chi copre di più va per ULTIMO, sopra (Lorenzo: «il bianco sopra il nero, c'è più
    // bianco e lo posso far muovere meglio»). Gli altri nascondono i passaggi sotto di lui.
    const pal = refinePalette(image.px, medianCutPalette(image.px.rgba, null, st.threads.length));
    if (!pal.length) return;
    const shares = paletteShares(image.px, pal);
    const order = pal.map((_, k) => k).sort((a, b) => shares[a] - shares[b]);
    const sorted = order.map((k) => pal[k]);
    pushUndo();
    // LA MAGLIA DALL'IMMAGINE, SENZA MODULO (Lorenzo, 2026-10-07: «se non voglio usare un modulo come posso
    // fare il ricalco immagine»): la maglia copre tutto il ricamo, quindi un modulo rimasto si toglie (prima
    // restava, e teneva nascosta l'immagine e la maglia stessa sotto il percorso del modulo)
    if (st.module) { st.module = null; st.retouch.clear(); syncModuleUI(); }
    // i colori nuovi, le passate di prima (per posizione)
    st.threads = sorted.map((c, i) => ({ hex: rgbToHex(c), passes: passesOf(i) }));
    st.cells = knitFromImage(st.grid, image.px, sorted, knitOpts());
    fromImage = true;
    imageAsReference = false;
    buildThreads();
    update();
  }
  $('knitBtn').addEventListener('click', knitNow);
  $('knitMineBtn').addEventListener('click', () => { if (!image) { $('imageStatus').textContent = 'Carica prima un’immagine.'; return; } reknit(); });

  // ---- ricava modulo (module.ts) ----------------------------------------------
  // ---- la VISTA MODULO (Lorenzo, 2026-10-01: «un editor del modulo… si riverbera su tutto») ----
  // La tela mostra il modulo al centro con le 8 copie vicine velate (le giunture si vedono). Il
  // ricamo vero resta da parte in `realDesign` e si rifà dal modulo quando si torna al Ricamo.
  let moduleView = false;
  /** L'ultimo calcolo dei passaggi sul ricamo vero, con la sua geometria. */
  let lastReal: { result: RouteResult; geom: typeof routeGeom } | null = null;
  let moduleCopyNote = '';
  /** La geometria del ricamo per cui è stato chiesto l'ultimo calcolo (in vista modulo routeGeom è quella della vista). */
  let requestGeom: typeof routeGeom = { grid: DEFAULT_GRID, dx: 0, dy: 0, i0: 0, j0: 0 };
  /** In vista modulo: quale copia del ricamo si mostra al centro (colonna di copie, striscia 0). */
  let shownCopy = -1;
  /**
   * I passaggi del modulo, in vista modulo: quelli di una copia «a regime» del ricamo vero (la
   * terza, se ce ne sono almeno 4: le prime si assestano, l'ultima tocca il bordo), della prima
   * striscia, riportati sul modulo al centro.
   */
  function showModulePasses(): void {
    if (!moduleView || !st.module || !realDesign || !lastReal || editorOpen) { result = null; return; } // nell'editor niente passaggi (sarebbero vecchi)
    const m = st.module, rg = realDesign.grid, geom = lastReal.geom;
    const R = m.rows, C = m.cols, band = isBand(m);
    // la fascia: le sue righe nel ricamo cominciano da dr, e nella vista dalla prima riga
    const top = band ? m.offset?.dr ?? 0 : 0, v0 = viewRow0();
    const full = Math.floor(rg.cols / C);
    if ((band ? top < 0 || top + R > rg.rows : rg.rows < R) || full < 1 || geom.grid.cols !== rg.cols || geom.i0 !== 0) { result = null; moduleCopyNote = 'Vista modulo: i passaggi si vedono con almeno un modulo intero nel ricamo (e senza area di prova).'; return; }
    const kc = full >= 4 ? 2 : Math.max(0, full - 2);
    shownCopy = kc;
    const Wr = 2 * rg.cols + 1, Wv = 2 * (3 * C) + 1;
    const toView = (v: number) => { const i = Math.floor(v / Wr), j = v % Wr; return (i - top + v0) * Wv + (j - 2 * C * kc + 2 * C); };
    const copyOf = (sg: { from: number; to: number }) => Math.floor(Math.min(sg.from % Wr, sg.to % Wr) / 2 / C);
    const rowOf = (sg: { from: number; to: number }) => Math.min(Math.floor(sg.from / Wr), Math.floor(sg.to / Wr));
    const colors: RouteResult['colors'] = [];
    for (const cr of lastReal.result.colors) {
      if ((cr.strip ?? 0) !== 0) continue;
      const segs: RouteSeg[] = []; let pend: RouteSeg[] = [];
      for (const sg of cr.segs) {
        if (sg.kind !== 'stitch') { pend.push(sg); continue; }
        if (copyOf(sg) === kc && rowOf(sg) >= top && rowOf(sg) < top + R) for (const t of [...pend, sg]) segs.push({ kind: t.kind, from: toView(t.from), to: toView(t.to) });
        pend = [];
      }
      if (segs.length) colors.push({ color: cr.color, segs });
    }
    result = { colors, metrics: { ...lastReal.result.metrics } };
    routeGeom = { grid: st.grid, dx: 0, dy: 0, i0: 0, j0: 0 };
    moduleCopyNote = `Vista modulo: i passaggi di una copia del ricamo (la ${kc + 1}ª della prima striscia). I salti messi qui valgono su tutte le copie.`;
  }
  let realDesign: { grid: GridSpec; cells: Cells } | null = null;
  /**
   * La tela della vista modulo: il modulo al centro e le copie vicine. Il modulo a fascia ha le copie solo a destra e a
   * sinistra (Lorenzo, 2026-11-24: «essendo molto alto disegno molto male perché si moltiplica il modulo anche sopra»).
   */
  const viewGridOf = (g: GridSpec, m: KnitModule): GridSpec => ({ ...g, cols: m.cols * 3, rows: isBand(m) ? m.rows : m.rows * 3 });
  function enterModuleView(): void {
    if (!st.module || moduleView) return;
    realDesign = { grid: st.grid, cells: st.cells };
    st.grid = viewGridOf(st.grid, st.module);
    st.cells = tileModule(st.grid, st.module, null); // nella vista il modulo sta al centro, senza spostamento
    moduleView = true;
    result = null;
    showModulePasses();
    if (mode === 'group') setMode('paint');
    if (areaPicking) setAreaPicking(false);
    syncModuleUI();
    draw();
    showStatus();
    requestAnimationFrame(() => pz.fit());
  }
  function exitModuleView(): void {
    if (!moduleView) return;
    moduleView = false;
    st.grid = realDesign!.grid;
    st.cells = st.module ? tileReal(st.grid, st.module) : realDesign!.cells;
    realDesign = null;
    syncModuleUI();
    update();
    requestAnimationFrame(() => pz.fit());
  }
  /** Il modulo è cambiato (spostato): la tela si rifà. */
  function moduleChanged(): void {
    if (!st.module) return;
    if (moduleView) { st.cells = tileModule(st.grid, st.module, null); update(); } // update in vista: ricalcola il ricamo vero
    else { st.cells = tileReal(st.grid, st.module); update(); }
  }
  root.querySelectorAll<HTMLButtonElement>('#moduleViewSel .rg-segmented__item').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.view === 'modulo') enterModuleView(); else exitModuleView();
  }));
  /** La guida spostata col modulo resta dentro l'immagine: un periodo più in là il motivo è uguale. */
  function wrapGuide(): void {
    const gd = st.module?.guide;
    if (!gd || !source) return;
    const W0 = source.img.naturalWidth, H0 = source.img.naturalHeight;
    while (gd.x + gd.w > W0 + 0.5 && gd.x - gd.w >= -0.5) gd.x -= gd.w;
    while (gd.x < -0.5 && gd.x + 2 * gd.w <= W0 + 0.5) gd.x += gd.w;
    while (gd.y + gd.h > H0 + 0.5 && gd.y - gd.h >= -0.5) gd.y -= gd.h;
    while (gd.y < -0.5 && gd.y + 2 * gd.h <= H0 + 0.5) gd.y += gd.h;
  }
  root.querySelectorAll<HTMLButtonElement>('[data-shift]').forEach((b) => b.addEventListener('click', () => {
    if (!st.module) return;
    pushUndo();
    const d = b.dataset.shift;
    // «a sinistra»: il disegno scorre a sinistra di una V (l'inizio va una V più a destra)
    st.module = shiftModule(st.module, d === 'up' ? 1 : d === 'down' ? -1 : 0, d === 'left' ? 1 : d === 'right' ? -1 : 0);
    wrapGuide();
    moduleChanged();
  }));
  $('seamBaseBtn').addEventListener('click', () => {
    if (!st.module) return;
    const sh = seamShift(st.module, st.route.base?.color ?? 0);
    pushUndo();
    st.module = shiftModule(st.module, sh.dr, sh.dc);
    wrapGuide();
    moduleChanged();
    $('status').textContent = `Giunture: la verticale taglia ${sh.cutCols} V del disegno, l'orizzontale ${sh.cutRows}`
      + (sh.cutCols || sh.cutRows ? ' (meno di così non si può: i motivi attraversano tutto il modulo).' : '.');
  });

  // IL MODULO A FASCIA (Lorenzo, 2026-11-24): si ripete solo in larghezza. La fascia va al centro del pezzo; tornando
  // a «in larghezza e in altezza» la riga dove cominciava resta l'inizio delle copie.
  root.querySelectorAll<HTMLButtonElement>('#repeatSel [data-repeat]').forEach((b) => b.addEventListener('click', () => {
    const m = st.module;
    if (!m) return;
    const band = b.dataset.repeat === 'x';
    if (band === isBand(m)) return;
    pushUndo();
    const dc = m.offset?.dc ?? 0;
    if (band) {
      m.repeat = 'x';
      const [r0, r1] = pieceRows();
      m.offset = { dr: Math.round((r0 + r1 + 1) / 2 - m.rows / 2), dc };
    } else {
      m.repeat = undefined;
      m.offset = { dr: (((m.offset?.dr ?? 0) % m.rows) + m.rows) % m.rows, dc };
    }
    if (moduleView) { st.grid = viewGridOf(realDesign!.grid, m); st.cells = tileModule(st.grid, m, null); }
    else st.cells = tileReal(st.grid, m);
    if (editorSnap) editorSnap.changed = true;
    syncModuleUI();
    update();
    requestAnimationFrame(() => pz.fit());
  }));

  /** Le V del motivo nell'immagine per V del modulo (2 se il modulo è metà del motivo): per le correzioni a mano. */
  let moduleFactor = { c: 1, r: 1 };
  function syncModuleUI(): void {
    const m = st.module;
    $('moduleBox').hidden = !m;
    $('moduleSaveBtn').hidden = !m;
    $('patternPosBox').hidden = !m;
    if (m) patternPosNote();
    $('moduleEditGroup').hidden = !m;
    $('moduleStartGroup').hidden = !m || !moduleView;
    // la fascia non gira in verticale: l'inizio si sposta solo di lato
    for (const d of ['up', 'down']) root.querySelector<HTMLElement>(`[data-shift="${d}"]`)!.closest('.rg-tooltip')!.toggleAttribute('hidden', isBand(m));
    root.querySelectorAll<HTMLButtonElement>('#repeatSel [data-repeat]').forEach((b) => {
      const on = (b.dataset.repeat === 'x') === isBand(m);
      b.classList.toggle('rg-segmented__item--active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    root.querySelectorAll<HTMLButtonElement>('#moduleViewSel .rg-segmented__item').forEach((b) => {
      const on = (b.dataset.view === 'modulo') === moduleView;
      b.classList.toggle('rg-segmented__item--active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const all = $<HTMLInputElement>('editAllCopies');
    if (moduleView) all.checked = true;
    all.disabled = moduleView;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="group"]')!.disabled = moduleView;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="area"]')!.disabled = moduleView;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="reroute"]')!.disabled = moduleView && !editorOpen;
    $<HTMLButtonElement>('areaBtn').disabled = moduleView;
    if (!m) { $('moduleInfo').hidden = true; return; }
    if (editorOpen) syncEditorFields();
  }
  /** I pixel dell'originale a piena risoluzione (ritagliato se c'è un ritaglio): le V possono essere di 6 px. */
  function sourcePixels(maxSide = 2000): (Pixels & { scale: number; cr: { x: number; y: number; w: number; h: number } }) | null {
    if (!source) return null;
    const { img } = source;
    const cr = crop ?? { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    const scale = Math.min(1, maxSide / Math.max(cr.w, cr.h));
    const cnv = document.createElement('canvas');
    cnv.width = Math.max(1, Math.round(cr.w * scale)); cnv.height = Math.max(1, Math.round(cr.h * scale));
    const ctx = cnv.getContext('2d')!;
    ctx.drawImage(img, cr.x, cr.y, cr.w, cr.h, 0, 0, cnv.width, cnv.height);
    const d = ctx.getImageData(0, 0, cnv.width, cnv.height);
    return { rgba: d.data, width: cnv.width, height: cnv.height, scale, cr };
  }
  /**
   * La guida del modulo è agganciata alle V dell'immagine (da Trova da solo o Scegli modulo)? Quella di un modulo nuovo
   * è l'immagine intera, con righe a caso: lì Trova da solo cerca da capo.
   */
  let guideSnapped = false;
  /** Il modulo ha un disegno (V di un filo che non è la base, o pezzi disegnati)? */
  const moduleHasDrawing = (m: KnitModule): boolean => {
    const b = st.route.base?.color ?? 0;
    return (m.seq ?? []).some((v) => v > 0) || m.marks.some((mk) => !!mk && mk.color !== b);
  };
  /**
   * TROVA DA SOLO. Trova il modulo nell'immagine: quante V, dove comincia, la guida. Il disegno NON si tocca
   * (Lorenzo, 2026-11-24: «il disegno lo faccio io»): un modulo vuoto prende i colori dei fili dall'immagine, uno già
   * disegnato cambia solo misura. `fill` = ricopia anche il disegno dall'immagine (Ricopia il disegno), come prima.
   * Per la fascia il periodo si cerca solo in larghezza, nella striscia d'immagine della guida (o in tutta l'immagine).
   */
  function runModule(fill = false): void {
    if (moduleView && !editorOpen) exitModuleView();
    const band = isBand(st.module);
    let px: ReturnType<typeof sourcePixels>;
    const gd0 = st.module?.guide;
    // la fascia con la guida: si cerca nella sua striscia, con le sue righe (la trama letta su un pezzo più basso
    // sbagliava l'altezza delle righe: sulla fascia di prova 9,2 px invece di 11,6)
    let forceRows: number | undefined;
    if (band && gd0 && guideSnapped && source && st.module) {
      const H0 = source.img.naturalHeight, y0 = Math.max(0, gd0.y), rowPx = gd0.h / st.module.rows;
      const rowsIn = Math.max(2, Math.min(st.module.rows, Math.floor((H0 - y0) / rowPx)));
      const saved = crop;
      crop = { x: 0, y: y0, w: source.img.naturalWidth, h: rowsIn * rowPx };
      px = sourcePixels();
      crop = saved;
      forceRows = rowsIn;
    } else px = sourcePixels();
    if (!px) { $('imageStatus').textContent = 'Carica prima un’immagine.'; return; }
    const info = editorOpen ? $('edImageInfo') : $('moduleInfo');
    info.hidden = false;
    info.textContent = 'Cerco il modulo… (qualche secondo)';
    $<HTMLButtonElement>('edFindBtn').disabled = true;
    window.setTimeout(() => {
      const found = findModule(px!, { colors: 7, band, rows: forceRows });
      moduleFactor = { c: found.imageCells.cols / found.cols, r: found.imageCells.rows / found.rows };
      pushUndo();
      const stitch = knit.stitch === 'cross' || knit.stitch === 'down' || knit.stitch === 'up' || knit.stitch === 'lambda' ? knit.stitch : 'v';
      const gp = found.guidePx;
      const guide = { x: px!.cr.x + gp.x / px!.scale, y: px!.cr.y + gp.y / px!.scale, w: gp.w / px!.scale, h: gp.h / px!.scale };
      const m0 = st.module;
      const keep = !fill && !!m0 && moduleHasDrawing(m0);
      if (fill || !m0) {
        st.module = { cols: found.cols, rows: found.rows, marks: found.map.map((k) => ({ stitch, color: k })), guide, drawn: false, repeat: m0?.repeat, offset: m0?.offset };
        st.retouch.clear();
      } else {
        // solo la misura e la guida: il disegno resta com'è (un modulo vuoto resta tutto base)
        st.module = resizeModule(m0, found.cols, found.rows, { stitch: 'v', color: st.route.base?.color ?? 0 });
        st.module.guide = guide;
        st.module.drawn = true;
      }
      if (!keep) { st.threads = found.palette.map((hex, i) => ({ hex, passes: passesOf(i) })); st.route.base = { color: 0, stitch: 'v' }; }
      if (!band) st.route.strips = { rows: found.rows, shiftMm: st.route.strips?.shiftMm ?? 0 };
      guideSnapped = true;
      const rgrid = realGrid();
      fromImage = false;
      $<HTMLButtonElement>('edFindBtn').disabled = false;
      const rx = (rgrid.cols / found.cols), ry = (rgrid.rows / found.rows);
      const fmt1 = (v: number) => fmtNum(Math.round(v * 10) / 10);
      info.textContent = (band
        ? `Fascia di ${found.cols} × ${found.rows} V (nell'immagine si ripete ogni ${found.periodPx.w} px)`
          + (found.trimmed && (found.trimmed.top || found.trimmed.bottom) ? `; tolte ${found.trimmed.top} righe di base sopra e ${found.trimmed.bottom} sotto` : '')
        : `Modulo ${found.cols} × ${found.rows} V (nell'immagine il motivo è ${found.imageCells.cols} × ${found.imageCells.rows} V, ${found.periodPx.w} × ${found.periodPx.h} px), ripetuto ${fmt1(rx)} × ${fmt1(ry)}`)
        + (fill ? `; disegno ricopiato dall'immagine, ${found.palette.length} fili` : keep ? '; il tuo disegno è rimasto' : `; ${found.palette.length} fili dall'immagine, il modulo è da disegnare`)
        + (found.removed && (fill || !keep) ? `; tolt${found.removed === 1 ? 'o 1 colore' : `i ${found.removed} colori`} di bordo` : '')
        + '. Se il riquadro non torna, trascinane uno con «Scegli sull’immagine».';
      buildThreads();
      syncFields();
      syncModuleUI();
      if (editorOpen) { refreshEditorView(); syncSteps(true); }
      else { st.cells = tileReal(st.grid, st.module); update(); }
    }, 30);
  }
  $('edFindBtn').addEventListener('click', () => runModule());
  $('edCopyBtn').addEventListener('click', () => {
    if (st.module && moduleHasDrawing(st.module) && !window.confirm('Il modulo prende il disegno dell’immagine: quello che hai disegnato si perde (Annulla lo rimette). Continuare?')) return;
    runModule(true);
  });

  /**
   * NUOVO MODULO (Lorenzo, 2026-10-01: «costruire un modulo da zero. Metto un'immagine sotto…
   * disegno colore per colore il modulo e poi lo facciamo ripetere»). Un modulo tutto base; la guida è
   * il ritaglio (o l'immagine intera). Le colonne: quelle del modulo di prima, o 24; le righe dalle
   * proporzioni del ritaglio e della cella. I fili proposti dai colori del ritaglio.
   */
  const newModuleInfo = (cols: number, rows: number) => `Modulo nuovo ${cols} × ${rows} V: disegnalo in vista Modulo, con l'immagine sopra come guida (Vista → Immagine). Colonne e righe si cambiano qui sotto; con Ritaglia cambi la guida.`;
  /** I colori dei fili dal pezzo d'immagine del modulo: la base è il più diffuso, poi dal chiaro allo scuro. */
  function paletteFromGuide(): void {
    if (!source) return;
    const gd = st.module?.guide;
    const saved = crop;
    if (gd) crop = { x: Math.max(0, gd.x), y: Math.max(0, gd.y), w: Math.min(gd.w, source.img.naturalWidth - Math.max(0, gd.x)), h: Math.min(gd.h, source.img.naturalHeight - Math.max(0, gd.y)) };
    const px = sourcePixels(600)!;
    crop = saved;
    const pal = refinePalette(px, medianCutPalette(px.rgba, null, Math.max(st.threads.length, 6)));
    if (!pal.length) return;
    const sh = paletteShares(px, pal);
    const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const baseK = pal.map((_, k2) => k2).sort((a, b) => sh[b] - sh[a])[0];
    const order = [baseK, ...pal.map((_, k2) => k2).filter((k2) => k2 !== baseK).sort((a, b) => lum(pal[b]) - lum(pal[a]))];
    st.threads = order.map((k2, i) => ({ hex: rgbToHex(pal[k2]), passes: passesOf(i) }));
  }
  /** Un modulo nuovo, tutto base, agganciato all'immagine intera (o al ritaglio). */
  function newModule(): void {
    const pitch = rowPitch(realGrid());
    const cr = source ? (crop ?? { x: 0, y: 0, w: source.img.naturalWidth, h: source.img.naturalHeight }) : null;
    const cols = st.module?.cols ?? 24;
    const rows = cr ? Math.max(2, Math.round(cols * (cr.h / cr.w) * (realGrid().cellW / pitch))) : cols;
    if (cr) {
      const px = sourcePixels(600)!;
      const pal = refinePalette(px, medianCutPalette(px.rgba, null, Math.max(st.threads.length, 6)));
      if (pal.length) {
        const sh = paletteShares(px, pal);
        const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
        const baseK = pal.map((_, k2) => k2).sort((a, b) => sh[b] - sh[a])[0];
        const order = [baseK, ...pal.map((_, k2) => k2).filter((k2) => k2 !== baseK).sort((a, b) => lum(pal[b]) - lum(pal[a]))];
        st.threads = order.map((k2, i) => ({ hex: rgbToHex(pal[k2]), passes: passesOf(i) }));
      }
    }
    st.module = { cols, rows, marks: Array.from({ length: cols * rows }, () => ({ stitch: 'v' as const, color: 0 })), guide: cr ? { ...cr } : null, drawn: true };
    st.retouch.clear();
    guideSnapped = false;
    st.route.base = { color: 0, stitch: 'v' };
    st.route.strips = { rows, shiftMm: st.route.strips?.shiftMm ?? 0 };
    fromImage = false;
    showGuide = true; $<HTMLInputElement>('showGuide').checked = true;
    const info = $('moduleInfo');
    info.hidden = false;
    info.textContent = newModuleInfo(cols, rows);
  }
  // ---- L'EDITOR DEL MODULO (Lorenzo, 2026-10-02: «schermata a sé»; «da un'immagine e dalla griglia
  // che io voglio ottenere dovrei poter facilmente scegliere il ritaglio… ancorato alla griglia»; e
  // «molto lento e poco chiaro»). Riusa la vista Modulo (tela, strumenti, fili); il pannello mostra
  // Immagine e Griglia del modulo; NON si calcolano i passaggi (il calcolo sul ricamo intero, quasi un
  // secondo a ogni tocco, era la lentezza). L'immagine si aggancia alla griglia: quanti px è una V, una
  // riga, e dove comincia il modulo — campi o trascinando con «Sposta immagine».
  let editorOpen = false;
  /** Nell'editor: il percorso del modulo (sul modulo solo) riportato sul modulo al centro della vista. */
  let editorEntry: Record<number, number> = {};
  let editorVisible = 0;
  /** Nell'editor: le fasce di ogni filo, coi loro percorsi (per i segni e la barra di stato). */
  let editorBands = new Map<number, BandRoute[]>();
  /** Strumento Fasce: il confine che si sta trascinando (righe del modulo). */
  let bandDrag: { from: number; to: number } | null = null;
  // IL MODULO NEL WORKER (Lorenzo, 2026-11-27: «disegnare nel modulo è molto più lento che disegnare fuori dal modulo»):
  // il calcolo delle fasce, coi salti corti, il verso all'indietro e l'ordine ottimizzato, sul suo modulo 24 × 99 teneva
  // ferma la pagina 4–14 secondi a ogni tratto. Ora gira a parte, come il ricamo: si disegna subito, i passaggi
  // arrivano quando sono pronti; mentre lavora si tiene solo l'ultima richiesta
  let modWorker: Worker | null | undefined;
  let modInFlight = false, modPending = false;
  const moduleWorker = (): Worker | null => {
    if (modWorker !== undefined) return modWorker;
    try {
      modWorker = new Worker(new URL('./routing.worker.ts', import.meta.url), { type: 'module' });
      modWorker.onmessage = (e: MessageEvent<{ result?: RouteResult; bands?: Map<number, BandRoute[]>; error?: string }>) => {
        modInFlight = false;
        if (modPending) { modPending = false; editorRoute(); return; } // una richiesta più nuova: si calcola quella
        routing = false;
        if (!editorOpen || !st.module || !moduleView) return;
        if (e.data.error || !e.data.result) { result = null; editorBands = new Map(); $('status').textContent = 'Errore nei passaggi del modulo: ' + (e.data.error ?? ''); return; }
        editorBands = e.data.bands ?? new Map();
        showEditorRoute(st.module, e.data.result);
        draw();
        syncSteps(false);
      };
    } catch { modWorker = null; }
    return modWorker;
  };
  function editorRoute(): void {
    const m = st.module;
    if (!m || !moduleView) { result = null; return; }
    const mp = modulePathOf(m);
    editorEntry = mp.entryRow;
    const w = moduleWorker();
    if (w) {
      routing = true;
      if (modInFlight) { modPending = true; return; }
      modInFlight = true;
      w.postMessage({ id: 0, kind: 'module', grid: realGrid(), mp, params: routeParams() });
      return;
    }
    let res: RouteResult;
    try { const rb = routeModuleBands(realGrid(), mp, routeParams()); res = rb; editorBands = rb.bands; } catch { result = null; editorBands = new Map(); return; }
    showEditorRoute(m, res);
  }
  /** Spostato il punto di unione: il filo e il punto, per ritrovare il passaggio quando arriva il percorso nuovo. */
  let rejoin: { color: number; v: number } | null = null;
  /**
   * Col punto di unione spostato il passaggio d'ingresso può arrivare a un'altra V: il passaggio scelto diventa quello
   * che esce dal punto nuovo, e i suoi pallini (se ridisegnato a mano) lo seguono. Vero se i pallini sono passati a un
   * passaggio nuovo (il percorso va rifatto con loro).
   */
  function followJoin(m: KnitModule, raw: RouteResult, jn: { color: number; v: number }): boolean {
    if (!reroute) return false;
    const A = modToView(jn.v);
    for (const cr of raw.colors) {
      if (cr.color !== jn.color) continue;
      const segs = cr.segs;
      for (let i = 0; i < segs.length; i++) {
        if (segs[i].kind === 'stitch') continue;
        let j = i + 1;
        if (segs[i].kind !== 'jump') while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++;
        const a = segs[i].from, b = segs[j - 1].to;
        i = j - 1;
        if (a !== A && b !== A) continue;
        const from = viewToMod(a), to = viewToMod(b);
        if (from < 0 || to < 0) continue;
        if ((from === reroute.from && to === reroute.to) || (from === reroute.to && to === reroute.from)) return false;
        const list = m.forced ?? [];
        const old = list.find((q) => q.from === reroute!.from && q.to === reroute!.to);
        reroute = { from, to, before: [], color: jn.color };
        if (!old) return false;
        // i pallini nello stesso ordine dal punto di unione
        const via = (old.from === jn.v) === (from === jn.v) ? old.via : [...old.via].reverse();
        m.forced = [...list.filter((q) => q !== old && !(q.from === from && q.to === to)), { from, to, via }];
        reroute.before = [...via];
        return true;
      }
    }
    return false;
  }
  /** Il percorso del modulo (calcolato sul modulo solo) riportato sul modulo al centro della vista. */
  function showEditorRoute(m: KnitModule, res: RouteResult): void {
    const Wv = 2 * (3 * m.cols) + 1;
    const toView = (v: number) => v + viewRow0() * Wv;
    const raw: RouteResult = { colors: res.colors.map((cr) => ({ color: cr.color, segs: cr.segs.map((sg) => ({ kind: sg.kind, from: toView(sg.from), to: toView(sg.to) })) })), metrics: res.metrics };
    if (rejoin && followJoin(m, raw, rejoin)) { rejoin = null; editorRoute(); }
    rejoin = null;
    result = withForcedNow(raw);
    editorVisible = res.metrics.visibleMm;
    routeGeom = { grid: st.grid, dx: 0, dy: 0, i0: 0, j0: 0 };
  }
  // ---- SCEGLI MODULO (Lorenzo, 2026-10-02: «se metto un'immagine grande… non capisco come posso poi
  // tagliarlo o modificarlo. Mi aspetto che posso selezionare il perimetro che identifica il modulo»).
  // La tela mostra l'immagine intera (in proporzione); si trascina un riquadro intorno a un modulo; il
  // riquadro si aggancia alle V dell'immagine (passo e inizio dai bordi di colore, righe dalla trama)
  // e il modulo prende quelle colonne e righe.
  /** Dove sta l'immagine intera sulla tela: mm = o + px · s. */
  function pickFit(): { s: number; ox: number; oy: number } {
    const { w, h } = sizeMm();
    const iw = source!.img.naturalWidth, ih = source!.img.naturalHeight;
    const s0 = Math.min(w / iw, h / ih) * 0.96;
    return { s: s0, ox: (w - iw * s0) / 2, oy: (h - ih * s0) / 2 };
  }
  function drawPickView(ctx: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, k: number, sp: number): void {
    const { s: sc, ox, oy } = pickFit();
    const iw = source!.img.naturalWidth, ih = source!.img.naturalHeight;
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source!.img, X(ox), Y(oy), iw * sc * k, ih * sc * k);
    const gd = st.module?.guide;
    if (gd) {
      // fuori dal modulo velato; dentro, le V che il modulo ricopia
      const gx = ox + gd.x * sc, gy = oy + gd.y * sc, gw = gd.w * sc, gh = gd.h * sc;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.rect(X(ox), Y(oy), iw * sc * k, ih * sc * k);
      ctx.rect(X(gx), Y(gy), gw * k, gh * k);
      ctx.fill('evenodd');
      const m = st.module!, cw = gw / m.cols, ch = gh / m.rows;
      if (cw * k > 4 * sp) {
        ctx.strokeStyle = 'rgba(26,26,26,0.35)';
        ctx.lineWidth = sp;
        ctx.beginPath();
        for (let c = 1; c < m.cols; c++) { ctx.moveTo(X(gx + c * cw), Y(gy)); ctx.lineTo(X(gx + c * cw), Y(gy + gh)); }
        for (let r0 = 1; r0 < m.rows; r0++) { ctx.moveTo(X(gx), Y(gy + r0 * ch)); ctx.lineTo(X(gx + gw), Y(gy + r0 * ch)); }
        ctx.stroke();
      }
      ctx.strokeStyle = token('--rg-color-focus', '#0b57d0');
      ctx.lineWidth = 2.5 * sp;
      ctx.strokeRect(X(gx), Y(gy), gw * k, gh * k);
    }
    ctx.restore();
  }
  /** Il riquadro che si sta trascinando. */
  function drawPickRect(): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-pick')?.remove();
    if (!pickDrag) return;
    const { a, b } = pickDrag;
    svg.insertAdjacentHTML('beforeend', `<rect id="cs-pick" x="${f(Math.min(a.x, b.x))}" y="${f(Math.min(a.y, b.y))}" width="${f(Math.abs(b.x - a.x))}" height="${f(Math.abs(b.y - a.y))}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
  }
  /** Il riquadro scelto (mm della tela) diventa il modulo: agganciato alle V dell'immagine. */
  function finishPick(a: { x: number; y: number }, b: { x: number; y: number }): void {
    drawPickRect();
    const m0 = st.module;
    if (!source || !m0) return;
    const { s: sc, ox, oy } = pickFit();
    const iw = source.img.naturalWidth, ih = source.img.naturalHeight;
    const toPx = (q: { x: number; y: number }) => ({ x: Math.min(iw, Math.max(0, (q.x - ox) / sc)), y: Math.min(ih, Math.max(0, (q.y - oy) / sc)) });
    const pa = toPx(a), pb = toPx(b);
    const rx = Math.min(pa.x, pb.x), ry = Math.min(pa.y, pb.y), rw = Math.abs(pb.x - pa.x), rh = Math.abs(pb.y - pa.y);
    if (rw < 8 || rh < 8) { $('edImageInfo').textContent = 'Riquadro troppo piccolo: trascina intorno a un modulo intero.'; return; }
    // il passo delle V su un pezzo grande intorno al riquadro (su un pezzo piccolo sbaglia), a piena risoluzione
    const side = 1000;
    const zx = Math.max(0, Math.min(iw - Math.min(iw, side), Math.round(rx + rw / 2 - side / 2)));
    const zy = Math.max(0, Math.min(ih - Math.min(ih, side), Math.round(ry + rh / 2 - side / 2)));
    const zw = Math.min(iw, side), zh = Math.min(ih, side);
    const cnv = document.createElement('canvas');
    cnv.width = zw; cnv.height = zh;
    const cx = cnv.getContext('2d', { willReadFrequently: true })!;
    cx.drawImage(source.img, zx, zy, zw, zh, 0, 0, zw, zh);
    const g0 = realGrid(), aspect = rowPitch(g0) / g0.cellW;
    const st0 = cellStep({ rgba: cx.getImageData(0, 0, zw, zh).data, width: zw, height: zh }, aspect);
    let cols: number, rows: number, sx: number, sy: number, x0: number, y0: number;
    const snap = (v: number, phase: number, step: number) => phase + Math.round((v - phase) / step) * step;
    if (st0.x) {
      sx = st0.x.step;
      cols = Math.max(2, Math.round(rw / sx));
      x0 = snap(rx, zx + st0.x.phase, sx);
      sy = st0.y ? st0.y.step : sx * aspect;
      rows = Math.max(2, Math.round(rh / sy));
      y0 = st0.y ? snap(ry, zy + st0.y.phase, sy) : ry;
    } else {
      // le V non si trovano: il riquadro com'è, con le colonne di adesso
      cols = m0.cols; sx = rw / cols;
      rows = Math.max(2, Math.round(rh / (sx * aspect))); sy = rh / rows;
      x0 = rx; y0 = ry;
    }
    pushUndo();
    const empty = !(m0.seq ?? []).some((v) => v > 0) && m0.marks.every((mk) => !mk || mk.color === 0);
    if (cols !== m0.cols || rows !== m0.rows) {
      st.module = resizeModule(m0, cols, rows, { stitch: 'v', color: 0 });
      st.route.strips = { rows, shiftMm: st.route.strips?.shiftMm ?? 0 };
    }
    st.module!.guide = { x: x0, y: y0, w: cols * sx, h: rows * sy };
    guideSnapped = !!st0.x;
    // un modulo ancora vuoto prende i colori del pezzo scelto
    if (empty) { paletteFromGuide(); buildThreads(); }
    const r2 = (v: number) => fmtNum(Math.round(v * 100) / 100);
    $('edImageInfo').textContent = st0.x
      ? `Modulo ${cols} × ${rows} V; una V è ${r2(sx)} × ${r2(sy)} px${st0.y ? '' : ' (le righe non si leggono dalla trama: come le colonne)'}. Se il numero non torna, correggi Colonne e Righe in «Griglia»; per un altro modulo, trascina di nuovo.`
      : `Nell’immagine non trovo le V: il modulo è il riquadro com’è, ${cols} × ${rows} V. Correggi Colonne e Righe in «Griglia».`;
    setMode('paint');
    refreshEditorView();
    syncSteps(true);
  }
  /** I segni dell'editor per il filo scelto: ingresso (pieno) a sinistra, arrivo (anello) a destra, numeri dei pezzi. */
  function drawEditorMarks(): void {
    const svg = $('layer').querySelector('svg');
    if (!svg) return;
    svg.querySelector('#cs-ed-marks')?.remove();
    const m = st.module;
    if (!editorOpen || !m) return;
    const g = st.grid, pa = rowPitch(g), R = viewRow0(), C = m.cols;
    const ns = 'http://www.w3.org/2000/svg';
    const layer = document.createElementNS(ns, 'g');
    layer.id = 'cs-ed-marks';
    layer.setAttribute('pointer-events', 'none');
    const col = st.threads[activeThread]?.hex ?? '#000';
    // misure fisse sullo schermo (in mm erano enormi: Lorenzo, 2026-10-02, «sono enormi e non riesco a
    // vedere sotto»)
    const { w: wmm } = sizeMm();
    const pxPerMm = (svg.getBoundingClientRect().width || 1) / (wmm + 2 * margin());
    const rad = 6 / pxPerMm;
    const fs = 11 / pxPerMm;
    // per ogni fascia del filo scelto: inizio (pieno) sulla prima V, fine (anello) sull'ultima, anche ad
    // altezze diverse; il collegamento alla copia accanto lo disegna il percorso (passaggio o salto)
    const bands = editorBands.get(activeThread) ?? [];
    const Wv = 2 * (3 * C) + 1;
    const ptOf = (q: [number, number]) => segmentPoints(g, (q[0] + R) * Wv + q[1] + 2 * C, (q[0] + R) * Wv + q[1] + 2 * C)[0];
    for (const b of bands) {
      const pin = ptOf(b.start), pout = ptOf(b.end);
      const [xin, y, xout, y2] = [pin.x, pin.y, pout.x, pout.y];
      layer.insertAdjacentHTML('beforeend',
        `<circle cx="${xin}" cy="${y}" r="${rad}" fill="${col}" style="stroke:var(--rg-color-white)" stroke-width="2" vector-effect="non-scaling-stroke"/>`
        + `<circle cx="${xout}" cy="${y2}" r="${rad * 1.3}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="3" vector-effect="non-scaling-stroke"/>`
        + `<circle cx="${xout}" cy="${y2}" r="${rad * 0.45}" fill="${col}"/>`);
    }
    // LO STRUMENTO FASCE: a sinistra del modulo una barra per fascia (piena = unita fra le copie,
    // tratteggiata = salti fra le copie), il numero e la freccia del verso; i confini sul modulo
    if (mode === 'bands') {
      const bw = 9 / pxPerMm, gap = 4 / pxPerMm, xb = C * g.cellW - gap - bw;
      bands.forEach((b, i) => {
        const y0 = (R + b.rows[0]) * pa, y1 = (R + b.rows[1]) * pa + g.cellH;
        layer.insertAdjacentHTML('beforeend',
          `<rect x="${xb}" y="${y0}" width="${bw}" height="${y1 - y0}" fill="${col}" fill-opacity="${b.joined ? 1 : 0.35}" style="stroke:${b.joined ? 'var(--rg-color-neutral-800)' : 'var(--rg-color-warning, #d85a30)'}" stroke-width="${b.joined ? 1 : 2}" ${b.joined ? '' : 'stroke-dasharray="4 3"'} vector-effect="non-scaling-stroke"/>`
          + `<text x="${xb - gap}" y="${(y0 + y1) / 2}" font-size="${fs}" text-anchor="end" dominant-baseline="middle" style="fill:var(--rg-color-black);font-family:var(--rg-font-mono);font-weight:600;paint-order:stroke;stroke:var(--rg-color-white);stroke-width:2.5px;stroke-linejoin:round">${i + 1}${b.dir > 0 ? '→' : '←'}</text>`);
        // su ogni forma della fascia, il suo numero (nell'angolo in alto a sinistra della forma)
        const set = new Set(b.cells), seen = new Set<number>();
        for (const c0 of b.cells) {
          if (seen.has(c0)) continue;
          let top = c0; const stack = [c0]; seen.add(c0);
          while (stack.length) {
            const q = stack.pop()!, qr = Math.floor(q / C), qc = q % C;
            if (qr < Math.floor(top / C) || (qr === Math.floor(top / C) && qc < top % C)) top = q;
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
              const nr = qr + dr, nc = qc + dc, j = nr * C + nc;
              if (nr >= 0 && nr < m.rows && nc >= 0 && nc < C && set.has(j) && !seen.has(j)) { seen.add(j); stack.push(j); }
            }
          }
          const tx = (C + (top % C) + 0.5) * g.cellW, ty = (R + Math.floor(top / C)) * pa + g.cellH / 2;
          layer.insertAdjacentHTML('beforeend', `<text x="${tx}" y="${ty}" font-size="${fs * 0.85}" text-anchor="middle" dominant-baseline="middle" style="fill:var(--rg-color-black);font-family:var(--rg-font-mono);font-weight:600;paint-order:stroke;stroke:var(--rg-color-white);stroke-width:2.5px;stroke-linejoin:round">${i + 1}</text>`);
        }
      });
      // i confini: dove comincia una fascia di righe (si trascinano, un clic li toglie)
      bandsOf(m, activeThread).slice(1).forEach(([a]) => {
        const y = (R + a) * pa;
        layer.insertAdjacentHTML('beforeend', `<line x1="${C * g.cellW}" y1="${y}" x2="${2 * C * g.cellW}" y2="${y}" style="stroke:var(--rg-color-focus)" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
      });
      // dove il tool divide una fascia in andata e ritorno: una linea a puntini, sottile (un clic la tiene intera)
      for (const row of new Set(bands.filter((b) => b.split).map((b) => b.split!.row))) {
        const y = (R + row) * pa;
        layer.insertAdjacentHTML('beforeend', `<line x1="${C * g.cellW}" y1="${y}" x2="${2 * C * g.cellW}" y2="${y}" style="stroke:var(--rg-color-neutral-800)" stroke-width="1.5" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>`);
      }
      if (bandDrag && bandDrag.to !== bandDrag.from) {
        const y = (R + bandDrag.to) * pa;
        layer.insertAdjacentHTML('beforeend', `<line x1="${C * g.cellW}" y1="${y}" x2="${2 * C * g.cellW}" y2="${y}" style="stroke:var(--rg-color-focus)" stroke-width="3" vector-effect="non-scaling-stroke"/>`);
      }
    }
    if (showNums || mode === 'order') for (const pc of piecesOf(m, activeThread)) {
      if (pc.start < 0) continue;
      const r0 = Math.floor(pc.start / C) + R, c0 = (pc.start % C) + C;
      const x = (c0 + 0.5) * g.cellW, y = r0 * pa + g.cellH / 2;
      layer.insertAdjacentHTML('beforeend', `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" style="fill:var(--rg-color-black);font-family:var(--rg-font-mono);font-weight:600;paint-order:stroke;stroke:var(--rg-color-white);stroke-width:2.5px;stroke-linejoin:round">${pc.position}</text>`);
    }
    if (reroute) {
      const xy = rerouteHandles() ?? [];
      if (rerouteDrag) layer.insertAdjacentHTML('beforeend', `<polyline points="${xy.map((q) => `${q.x},${q.y}`).join(' ')}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`);
      // il capo che è il punto di unione fra due copie si trascina: pieno, un po' più grande; gli altri capi, vuoti
      const jd = rerouteDrag?.join;
      const ends = jd ? [jd.end === 0, jd.end === 1] : [reroute.from, reroute.to].map((v) => !!joinAtEnd(v));
      layer.insertAdjacentHTML('beforeend', xy.map((q, n) => (n === 0 || n === xy.length - 1
        ? (ends[n === 0 ? 0 : 1]
          ? `<circle cx="${q.x}" cy="${q.y}" r="${rad * (jd ? 1.05 : 0.9)}" style="fill:var(--rg-color-focus);stroke:var(--rg-color-white)" stroke-width="2" vector-effect="non-scaling-stroke"/>`
          : `<circle cx="${q.x}" cy="${q.y}" r="${rad * 0.8}" fill="none" style="stroke:var(--rg-color-focus)" stroke-width="2" vector-effect="non-scaling-stroke"/>`)
        : `<circle cx="${q.x}" cy="${q.y}" r="${rad * (rerouteDrag && rerouteDrag.k === n - 1 ? 0.95 : 0.75)}" style="fill:var(--rg-color-focus);stroke:var(--rg-color-white)" stroke-width="2" vector-effect="non-scaling-stroke"/>`)).join(''));
    }
    svg.appendChild(layer);
  }
  let editorSnap: { grid: GridSpec; cells: Cells; module: KnitModule | null; threads: Thread[]; route: RouteParams; retouch: State['retouch']; changed: boolean } | null = null;
  const realGrid = (): GridSpec => (moduleView && realDesign ? realDesign.grid : st.grid);
  /** La tela dell'editor rifatta dal modulo (dopo un cambio di misure, di griglia, di modulo). */
  function refreshEditorView(): void {
    if (!st.module) return;
    if (!moduleView) { enterModuleView(); return; }
    st.grid = viewGridOf(realDesign!.grid, st.module);
    st.cells = tileModule(st.grid, st.module, null);
    syncEditorFields();
    update();
    if (editorSnap) editorSnap.changed = true;
  }
  // ---- I TRE PASSI DELL'EDITOR (rg-steps): cosa è fatto, e si apre da solo il primo da fare ----
  const stepDone = (): [boolean, boolean, boolean] => {
    const m = st.module;
    const s1 = !!source;
    const s2 = !!m && guideSnapped; // agganciato all'immagine (senza immagine colonne e righe si scrivono a mano)
    const s3 = !!m && moduleHasDrawing(m);
    return [s1, s2, s3];
  };
  function openStep(n: number, open: boolean): void {
    const t = $(`edStep${n}Toggle`);
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
    $(`edStep${n}Body`).hidden = !open;
  }
  /** I dati di ogni passo; con `auto` si apre il primo passo da fare e si chiudono gli altri. */
  function syncSteps(auto: boolean): void {
    const m = st.module, done = stepDone();
    const meta = (n: number, parts: string[]) => { $(`edStep${n}Meta`).innerHTML = parts.map((x) => `<span>${x.replace(/[<>&]/g, '')}</span>`).join(''); };
    meta(1, source ? [source.name, `${source.img.naturalWidth} × ${source.img.naturalHeight} px`] : ['nessuna: si può disegnare anche senza']);
    meta(2, m ? [`${isBand(m) ? 'fascia' : 'modulo'} ${m.cols} × ${m.rows} V`, isBand(m) ? 'solo in larghezza' : 'in larghezza e in altezza'] : []);
    const nP = m ? piecesOf(m, activeThread).length : 0;
    meta(3, m ? (done[2] ? [`${st.threads.length} fili`, `filo scelto: ${nP} pezz${nP === 1 ? 'o' : 'i'}`] : ['ancora tutto base']) : []);
    done.forEach((d, i) => { $(`edStep${i + 1}Aside`).innerHTML = d ? '<span class="rg-badge rg-badge--validated">Fatto</span>' : ''; });
    if (auto) {
      const first = done[0] ? (done[1] ? 3 : 2) : 1;
      for (const n of [1, 2, 3]) openStep(n, n === first);
    }
  }
  root.querySelectorAll<HTMLButtonElement>('#ed-percorso .rg-step__toggle').forEach((t) => t.addEventListener('click', () => {
    openStep(Number(t.dataset.step), t.getAttribute('aria-expanded') !== 'true');
  }));
  $('edPickBtn').addEventListener('click', () => setMode('pick'));
  $('edDrawBtn').addEventListener('click', () => setMode('paint'));
  function syncEditorFields(): void {
    const g = realGrid(), m = st.module;
    num('edCellW').value = fmtNum(g.cellW); num('edCellH').value = fmtNum(g.cellH); num('edOverlap').value = fmtNum(g.overlapPct ?? 0);
    num('edOpacity').value = String(Math.round((imageOpacity > 0 ? imageOpacity : 0.5) * 100));
    $('edFindWrap').hidden = !source;
    $<HTMLButtonElement>('edPickBtn').hidden = !source;
    $<HTMLButtonElement>('edPaletteBtn').hidden = !source;
    syncSteps(false);
    $('edCopyWrap').hidden = !source;
    if (!m) return;
    num('edCols').value = String(m.cols); num('edRows').value = String(m.rows);
    const gd = m.guide;
    for (const id of ['edVpx', 'edRowPx', 'edX', 'edY']) num(id).disabled = !gd;
    if (gd) {
      const r1 = (v: number) => fmtNum(Math.round(v * 100) / 100);
      num('edVpx').value = r1(gd.w / m.cols); num('edRowPx').value = r1(gd.h / m.rows); num('edX').value = r1(gd.x); num('edY').value = r1(gd.y);
    }
  }
  function openEditor(): void {
    if (editorOpen) return;
    editorSnap = { grid: { ...st.grid }, cells: cloneCells(st.cells), module: cloneModule(st.module), threads: st.threads.map((t) => ({ ...t })), route: JSON.parse(JSON.stringify(st.route)), retouch: new Map(st.retouch), changed: false };
    editorOpen = true;
    $('edScaleInfo').textContent = '';
    if (st.module) num('edModW').placeholder = fmtNum(Math.round(st.module.cols * realGrid().cellW * 10) / 10);
    if (!st.module) { newModule(); buildThreads(); syncFields(); }
    for (const id of ['sec-immagine', 'sec-misure', 'sec-passaggi', 'sec-macchina', 'sec-carica']) $(id).hidden = true;
    for (const id of ['ed-percorso']) $(id).hidden = false;
    $('stageTitle').textContent = 'Modulo';
    $('stageActions').hidden = true; $('editorActions').hidden = false;
    document.title = 'Modulo · Punto croce';
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="image"]')!.hidden = false;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="pick"]')!.hidden = !source;
    $('showNumsWrap').hidden = false;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="order"]')!.hidden = false;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="bands"]')!.hidden = false;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="group"]')!.hidden = true;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="area"]')!.hidden = true;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="reroute"]')!.hidden = false;
    $('moduleViewSel').hidden = true;
    $('areaBtn').closest('.cs-editbar__group')!.setAttribute('hidden', '');

    showGrid = true; $<HTMLInputElement>('showGrid').checked = true;
    showGuide = true; $<HTMLInputElement>('showGuide').checked = true;
    if (imageOpacity <= 0) imageOpacity = 0.5;
    enterModuleView();
    setMode('paint');
    syncEditorFields();
    syncSteps(true);
    update();
    $('stageTitle').focus();
  }
  function closeEditor(apply: boolean): void {
    if (!editorOpen) return;
    if (!apply && editorSnap?.changed && !window.confirm('Le modifiche fatte al modulo si perdono. Tornare al ricamo?')) return;
    editorOpen = false;
    for (const id of ['sec-immagine', 'sec-misure', 'sec-passaggi', 'sec-macchina', 'sec-carica']) $(id).hidden = false;
    for (const id of ['ed-percorso']) $(id).hidden = true;
    $('stageTitle').textContent = 'Disegno';
    $('stageActions').hidden = false; $('editorActions').hidden = true;
    document.title = 'Punto croce — RG Tools';
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="image"]')!.hidden = true;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="pick"]')!.hidden = true;
    $('showNumsWrap').hidden = true;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="order"]')!.hidden = true;
    root.querySelector<HTMLButtonElement>('#modeSel [data-mode="bands"]')!.hidden = true;
    for (const sel of ['[data-mode="group"]', '[data-mode="area"]', '[data-mode="cut"]']) root.querySelector<HTMLButtonElement>('#modeSel ' + sel)!.hidden = false;
    $('moduleViewSel').hidden = false;
    $('areaBtn').closest('.cs-editbar__group')!.removeAttribute('hidden');

    if (mode === 'image' || mode === 'order' || mode === 'reroute' || mode === 'pick' || mode === 'bands') setMode('paint');
    reroute = null;
    if (apply) {
      exitModuleView();
      const m = st.module;
      if (m) {
        $('moduleInfo').hidden = false;
        $('moduleInfo').textContent = isBand(m)
          ? `Fascia ${m.cols} × ${m.rows} V, ripetuta in larghezza: dove sta e i margini di base sopra e sotto si scelgono in «Misure del ricamo». «Editor modulo» per cambiarla.`
          : `Modulo ${m.cols} × ${m.rows} V, ripetuto su tutto il ricamo. «Editor modulo» per cambiarlo.`;
      }
    }
    else if (editorSnap) {
      // si torna com'era all'apertura
      moduleView = false; realDesign = null;
      st.grid = editorSnap.grid; st.cells = editorSnap.cells; st.module = editorSnap.module; st.threads = editorSnap.threads; st.route = editorSnap.route; st.retouch = editorSnap.retouch;
      target = { w: st.grid.cols * st.grid.cellW, h: gridHeight(st.grid) }; // anche le misure (Ingrandisci)
      syncFields(); buildThreads(); syncModuleUI(); update();
      requestAnimationFrame(() => pz.fit());
    }
    editorSnap = null;
    syncModuleUI();
    $('editorBtn').focus();
  }
  $('editorBtn').addEventListener('click', openEditor);
  $('editorApplyBtn').addEventListener('click', () => closeEditor(true));
  $('retouchResetBtn').addEventListener('click', resetRetouch);
  $('editorCancelBtn').addEventListener('click', () => closeEditor(false));
  $('bandsAutoBtn').addEventListener('click', () => {
    const m = st.module;
    if (!m || (m.bands?.[activeThread] === undefined && m.bandAt?.[activeThread] === undefined)) return;
    pushUndo();
    if (m.bands) { const next = { ...m.bands }; delete next[activeThread]; m.bands = next; }
    if (m.bandAt) { const next = { ...m.bandAt }; delete next[activeThread]; m.bandAt = next; }
    if (editorSnap) editorSnap.changed = true;
    update();
  });
  $('edLoadBtn').addEventListener('click', () => $<HTMLInputElement>('imageInput').click());
  $('edPaletteBtn').addEventListener('click', () => { pushUndo(); paletteFromGuide(); buildThreads(); refreshEditorView(); });
  num('edOpacity').addEventListener('change', () => { imageOpacity = Math.min(100, Math.max(5, readNum('edOpacity') || 50)) / 100; num('imageOpacity').value = String(Math.round(imageOpacity * 100)); draw(); });
  // la griglia: celle (il ricamo vero si rifà alle stesse misure) e misura del modulo (si allarga, il disegno resta)
  const edCells = () => {
    const g0 = realGrid();
    const cw = readNum('edCellW') || g0.cellW, chh = readNum('edCellH') || g0.cellH, ov = Number.isFinite(readNum('edOverlap')) ? readNum('edOverlap') : (g0.overlapPct ?? 0);
    pushUndo();
    const next = gridForSize(target.w, target.h, cw, chh, ov);
    if (moduleView && realDesign) realDesign.grid = next; else st.grid = next;
    num('cellW').value = fmtNum(cw); num('cellH').value = fmtNum(chh); num('overlap').value = fmtNum(ov);
    refreshEditorView();
  };
  for (const id of ['edCellW', 'edCellH', 'edOverlap']) num(id).addEventListener('change', edCells);
  // INGRANDISCI (Lorenzo, 2026-10-07: «ho disegnato un modulo ma ora vorrei che fosse più grande… un
  // ingrandimento in percentuale che allarga tutto, la griglia e l'immagine, lasciando tutto disegnato
  // com'è compreso di passaggi»; il ricamo «cresce col modulo»). Le celle si allargano della percentuale:
  // colonne, righe, disegno e passaggi (in V e vertici, non in mm) restano quelli, l'immagine è agganciata
  // al modulo e lo segue, il ricamo cresce allo stesso modo con le stesse copie.
  const applyScale = () => {
    const pct = readNum('edScale');
    if (!(pct > 0) || Math.abs(pct - 100) < 1e-9) { num('edScale').value = '100'; return; }
    const k = pct / 100, g0 = realGrid(), before = { cw: g0.cellW, ch: g0.cellH, w: target.w, h: target.h };
    pushUndo();
    const r3 = (v: number) => Math.round(v * 1000) / 1000;
    const next: GridSpec = { ...g0, cellW: r3(g0.cellW * k), cellH: r3(g0.cellH * k) };
    if (moduleView && realDesign) realDesign.grid = next; else st.grid = next;
    target = { w: target.w * k, h: target.h * k };
    num('cellW').value = fmtNum(next.cellW); num('cellH').value = fmtNum(next.cellH);
    num('sizeW').value = fmtNum(Math.round(target.w * 10) / 10); num('sizeH').value = fmtNum(Math.round(target.h * 10) / 10);
    num('edScale').value = '100';
    refreshEditorView();
    // la conferma qui sotto, prima e dopo: la tela si riadatta alla finestra e il modulo sembra uguale
    $('edScaleInfo').textContent = `${fmtNum(pct)}%: una V da ${fmtNum(before.cw)} × ${fmtNum(before.ch)} a ${fmtNum(next.cellW)} × ${fmtNum(next.cellH)} mm; il ricamo da ${fmtNum(Math.round(before.w))} × ${fmtNum(Math.round(before.h))} a ${fmtNum(Math.round(target.w))} × ${fmtNum(Math.round(target.h))} mm. Annulla per tornare indietro.`;
  };
  $('edScaleBtn').addEventListener('click', applyScale);
  // MISURA IL MODULO (Lorenzo, 2026-11-26: «la dimensione reale dell'immagine è più grande di come abbiamo disegnato…
  // è largo 120 mm, aggiungi il bottone»): la grandezza delle V viene dai campi della cella, non dall'immagine; qui si
  // dice quanto è largo il modulo vero e si ingrandisce (Ingrandisci) della percentuale giusta
  const applyModW = () => {
    const w = readNum('edModW');
    if (!st.module || !(w > 0)) return;
    const now = st.module.cols * realGrid().cellW;
    num('edScale').value = fmtNum(Math.round((w / now) * 100000) / 1000);
    applyScale();
    num('edModW').value = '';
    num('edModW').placeholder = fmtNum(Math.round(st.module.cols * realGrid().cellW * 10) / 10);
  };
  $('edModWBtn').addEventListener('click', applyModW);
  // RIFAI LA GRIGLIA (Lorenzo, 2026-11-26: «io voglio ridisegnare con le misure 3,8 × 5 ma a grandezza reale 120»):
  // la V resta quella dei campi della cella; il modulo diventa largo quanto quello vero, con più V, e alto quanto
  // l'immagine in proporzione; l'immagine resta lo stesso pezzo, sotto tutta la griglia nuova. Il disegno (e i salti,
  // i passaggi a mano, le fasce del modulo) non vale più su un'altra griglia: si riparte dalla base, con conferma
  const regrid = () => {
    const m = st.module, w = readNum('edModW') || 0;
    if (!m || !(w > 0)) { $('edScaleInfo').textContent = 'Scrivi prima quanto è largo il modulo vero (Larghezza reale, mm).'; return; }
    const g0 = realGrid(), gd = m.guide;
    const hMm = gd && gd.w > 0 ? (w * gd.h) / gd.w : gridHeight({ ...g0, cols: m.cols, rows: m.rows }) * (w / (m.cols * g0.cellW));
    const cols = Math.max(2, Math.round(w / g0.cellW));
    const pitch = rowPitch(g0), rows = Math.max(2, Math.round((hMm - g0.cellH) / pitch) + 1);
    if (cols === m.cols && rows === m.rows) { $('edScaleInfo').textContent = `La griglia è già ${cols} × ${rows} V.`; return; }
    if (moduleHasDrawing(m) && !window.confirm(`Il modulo diventa ${cols} × ${rows} V (V da ${fmtNum(g0.cellW)} × ${fmtNum(g0.cellH)} mm): il disegno di adesso si perde e lo rifai sopra l'immagine (Annulla lo rimette). Continuare?`)) return;
    pushUndo();
    const base = st.route.base?.color ?? 0;
    st.module = { cols, rows, marks: Array.from({ length: cols * rows }, () => ({ stitch: 'v' as const, color: base })), guide: gd, drawn: m.drawn, offset: m.offset, repeat: m.repeat };
    st.retouch.clear();
    st.route.strips = { rows, shiftMm: st.route.strips?.shiftMm ?? 0 };
    num('edModW').value = '';
    refreshEditorView();
    $('edScaleInfo').textContent = `Griglia rifatta: ${cols} × ${rows} V, modulo ${fmtNum(Math.round(cols * g0.cellW * 10) / 10)} × ${fmtNum(Math.round(gridHeight({ ...g0, cols, rows }) * 10) / 10)} mm. Disegna sopra l'immagine, oppure Ricopia il disegno per partire dai suoi colori. Annulla per tornare.`;
  };
  $('edRegridBtn').addEventListener('click', regrid);
  // il campo da solo non fa niente: scritto 120 e cliccato «Rifai la griglia», il cambio del campo partiva prima del clic e
  // faceva «Misura il modulo» (Lorenzo: «la griglia non cambia, aumentano solo le misure della cella»)
  num('edScale').addEventListener('change', applyScale);
  const edSize = () => {
    if (!st.module) return;
    const c = Math.max(2, Math.round(readNum('edCols') || st.module.cols)), rr = Math.max(2, Math.round(readNum('edRows') || st.module.rows));
    if (c === st.module.cols && rr === st.module.rows) return;
    pushUndo();
    // l'immagine resta agganciata: stessa misura di una V, il pezzo cresce con il modulo
    const gd = st.module.guide;
    const vpx = gd ? gd.w / st.module.cols : 0, rpx = gd ? gd.h / st.module.rows : 0;
    st.module = resizeModule(st.module, c, rr, { stitch: 'v', color: 0 });
    if (gd && st.module.guide) st.module.guide = { ...st.module.guide, w: vpx * c, h: rpx * rr };
    st.route.strips = { rows: rr, shiftMm: st.route.strips?.shiftMm ?? 0 };
    refreshEditorView();
  };
  num('edCols').addEventListener('change', edSize);
  num('edRows').addEventListener('change', edSize);
  const edAnchor = () => {
    const m = st.module, gd = m?.guide;
    if (!m || !gd) return;
    pushUndo();
    const vpx = readNum('edVpx'), rpx = readNum('edRowPx'), x = readNum('edX'), y = readNum('edY');
    m.guide = { x: Number.isFinite(x) ? x : gd.x, y: Number.isFinite(y) ? y : gd.y, w: (vpx > 0 ? vpx : gd.w / m.cols) * m.cols, h: (rpx > 0 ? rpx : gd.h / m.rows) * m.rows };
    refreshEditorView();
  };
  for (const id of ['edVpx', 'edRowPx', 'edX', 'edY']) num(id).addEventListener('change', edAnchor);
  $('moduleOffBtn').addEventListener('click', () => { if (moduleView) exitModuleView(); pushUndo(); st.module = null; st.retouch.clear(); syncModuleUI(); knitNow(); });
  $('removeImageBtn').addEventListener('click', () => { image = null; source = null; crop = null; setCropping(false); fromImage = false; $('imageStatus').textContent = 'Nessuna immagine.'; draw(); });

  // ---- progetto: riapertura (R27) ---------------------------------------------
  function projectMetadata(): Record<string, unknown> {
    return {
      rgProject: 'cross-stitch',
      version: VERSION,
      grid: moduleView && realDesign ? realDesign.grid : st.grid,
      threads: st.threads,
      route: st.route,
      stitch: st.stitch,
      area: st.area,
      cuts: st.cuts,
      forced: st.forced,
      module: st.module,
      shape: pieceShape ? { contours: pieceShape.contours, roles: pieceShape.roles, name: pieceShape.name } : null,
      knit,
      retouch: st.module ? [...st.retouch].map(([k, m]) => [Math.floor(k / RK), k % RK, m ? m.color : -1, m ? m.stitch : null]) : [],
      cells: moduleView && realDesign && st.module ? cellsToJson(realDesign.grid, tileReal(realDesign.grid, st.module)) : cellsToJson(st.grid, st.cells),
    };
  }

  function applyProject(meta: Record<string, unknown>): boolean {
    if (meta.rgProject !== 'cross-stitch') return false;
    const g = meta.grid as Partial<GridSpec> | undefined;
    if (g && g.cols && g.rows && g.cellW && g.cellH) st.grid = { cols: clampInt(g.cols, 1, 1000), rows: clampInt(g.rows, 1, 1000), cellW: g.cellW, cellH: g.cellH, overlapPct: Math.min(90, Math.max(0, Number(g.overlapPct) || 0)) };
    const repsOld = Math.max(1, Math.round(Number((meta.route as { repetitions?: number } | undefined)?.repetitions) || 1));
    // le passate per filo; nei progetti di prima c'era un valore solo per tutti
    if (Array.isArray(meta.threads) && meta.threads.length) st.threads = (meta.threads as Thread[]).map((t) => ({ hex: asHex6(String(t.hex)), passes: Math.max(1, Math.round(Number(t.passes) || repsOld)) }));
    // mai passaggi in vista è di base: un file di prima, senza la scelta, la prende accesa
    if (meta.route && typeof meta.route === 'object') st.route = { ...DEFAULT_ROUTE, noVisible: true, shortJumps: true, ...(meta.route as Partial<RouteParams>) };
    // Le versioni prima saltavano oltre 12 (0.1.0) o 30 (0.2.0): erano i default di allora, non
    // scelte. Da 0.3.0 niente salti (Lorenzo: si vedono, passano sopra gli altri colori).
    const old = { '0.1.0': 12, '0.2.0': 30 } as Record<string, number>;
    if (typeof meta.version === 'string' && old[meta.version] === st.route.jumpMm) st.route.jumpMm = DEFAULT_ROUTE.jumpMm;
    // i passaggi nascosti dritti sono di base: un file di prima, senza la scelta, li ha accesi
    if (meta.stitch && typeof meta.stitch === 'object') st.stitch = { ...DEFAULT_STITCH, straightHidden: true, ...(meta.stitch as Partial<StitchParams>) };
    // una base che punta a un filo che non c'è (file ritoccato a mano, fili tolti): niente base
    if (st.route.base && !(Number.isInteger(st.route.base.color) && st.route.base.color >= 0 && st.route.base.color < st.threads.length)) st.route.base = null;
    if (meta.knit && typeof meta.knit === 'object') {
      const mk = meta.knit as Record<string, unknown>;
      Object.assign(knit, DEFAULT_KNIT, { detailPct: mk.detailPct ?? DEFAULT_KNIT.detailPct, stitch: mk.stitch ?? DEFAULT_KNIT.stitch });
    }
    syncKnit();
    st.cells = cellsFromJson(st.grid, meta.cells);
    st.area = clampArea(st.grid, meta.area as Partial<TestArea> | null);
    {
      st.module = parseKnitModule(meta.module);
    }
    {
      // la forma salvata: già alla sua misura, coi suoi ruoli
      const sh = meta.shape as PieceShape | null | undefined;
      if (sh && Array.isArray(sh.contours) && sh.contours.length) {
        const contours = sh.contours.filter((c) => c && Array.isArray(c.points)).map((c) => ({ points: c.points.map((q) => ({ x: Number(q.x), y: Number(q.y) })), closed: !!c.closed, color: String(c.color) }));
        const n = normalizeContours(contours);
        pieceShape = { contours: n.contours, roles: sh.roles && typeof sh.roles === 'object' ? { ...sh.roles } : autoRoles(n.contours), name: String(sh.name ?? 'forma') };
        shapeDims = { w: n.w, h: n.h };
        shapeSrc = { result: { contours: n.contours, widthMm: n.w, heightMm: n.h, method: 'declared' }, name: pieceShape.name ?? 'forma' };
      } else { pieceShape = null; shapeDims = null; shapeSrc = null; }
      shapeVersion++;
    }
    const vx = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x));
    // i pallini possono essere liberi: la colonna con la parte decimale (model.ts, `freePoint`)
    const vf = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && Number.isInteger(v[0]) && Number.isFinite(v[1]);
    st.forced = Array.isArray(meta.forced) ? (meta.forced as Array<{ from: unknown; to: unknown; via: unknown }>).filter((q) => q && vx(q.from) && vx(q.to) && Array.isArray(q.via) && q.via.every(vf)) as State['forced'] : [];
    st.cuts = Array.isArray(meta.cuts) ? (meta.cuts as unknown[]).filter((c): c is [number, number, number, number] => Array.isArray(c) && c.length === 4 && c.every((x) => Number.isInteger(x))) : [];
    // Fino a 0.3.0 la V occupava due colonne: si converte a «un punto per colonna».
    if (typeof meta.version === 'string' && ['0.1.0', '0.2.0', '0.3.0'].includes(meta.version)) {
      const conv = fromTwoColumnV(st.grid, st.cells);
      st.grid = conv.grid;
      st.cells = conv.cells;
    }
    for (const m of st.cells.values()) if (m.color >= st.threads.length) m.color = 0;
    // i ritocchi: quelli salvati; nei file di prima, le celle dove il ricamo non è il modulo
    st.retouch = new Map();
    if (st.module) {
      if (Array.isArray(meta.retouch)) {
        for (const q of meta.retouch as unknown[]) {
          if (!Array.isArray(q) || q.length < 4 || !Number.isInteger(q[0]) || !Number.isInteger(q[1])) continue;
          const [r, c, color, stitch] = q as [number, number, number, Stitch | null];
          if (r < 0 || c < 0 || c >= RK) continue;
          st.retouch.set(r * RK + c, Number.isInteger(color) && color >= 0 && color < st.threads.length && stitch ? { stitch, color } : null);
        }
      } else for (const e of tileDiff(st.grid, st.cells, st.module)) st.retouch.set(e.r * RK + e.c, e.mark ? { stitch: e.mark.stitch, color: e.mark.color } : null);
    }
    activeThread = 0;
    return true;
  }

  function afterLoad(): void {
    if (moduleView) { moduleView = false; realDesign = null; }
    $('shapeBox').hidden = !pieceShape;
    num('shapeRealW').value = '0';
    buildShapeRoles();
    if (!pieceShape) $('shapeStatus').textContent = 'Nessuna forma: si ricama tutto il rettangolo.';
    target = { w: st.grid.cols * st.grid.cellW, h: gridHeight(st.grid) };
    syncFields();
    buildThreads();
    buildGroups();
    buildAreas();
    syncModuleUI();
    update();
    requestAnimationFrame(() => pz.fit());
  }

  // ---- IL MODULO IN UN FILE A SÉ (Lorenzo, 2026-11-24: «il modulo dovrò poterlo usare anche in altre parti dove i
  // margini sopra e sotto cambiano») ----
  async function saveModule(): Promise<void> {
    const m = st.module;
    if (!m) return;
    const file = moduleFile(m, st.threads, st.route.base ?? null, realGrid());
    const name = `${sourceName || 'modulo'}-modulo-${m.cols}x${m.rows}.json`;
    const outcome = await saveTextFile(JSON.stringify(file), { suggestedName: name, mime: 'application/json', extension: '.json', description: 'Modulo del Punto croce' });
    const msg = saveOutcomeMessage(outcome, name);
    $(editorOpen ? 'edScaleInfo' : 'moduleFileStatus').textContent = msg;
  }
  $('moduleSaveBtn').addEventListener('click', () => { void saveModule(); });
  $('edSaveBtn').addEventListener('click', () => { void saveModule(); });
  /** Il modulo letto da un file su questo pezzo: misure e forma restano, la fascia va al centro del pezzo. */
  function applyModuleFile(mf: ModuleFile, name: string): void {
    if (moduleView) exitModuleView();
    pushUndo();
    st.module = mf.module;
    st.retouch.clear();
    st.threads = mf.threads.map((t) => ({ hex: t.hex, passes: t.passes }));
    st.route.base = mf.base;
    guideSnapped = false;
    fromImage = false;
    // la cella del modulo (così resta degli stessi mm), sulle misure del ricamo di adesso
    const next = gridForSize(target.w, target.h, mf.cell.cellW, mf.cell.cellH, mf.cell.overlapPct);
    if (isBand(st.module)) centerBand(next);
    st.grid = next;
    st.cells = tileReal(next, st.module);
    st.area = clampArea(st.grid, st.area);
    syncFields();
    update();
    buildThreads();
    syncModuleUI();
    const m = st.module;
    $('moduleFileStatus').textContent = `${name}: ${isBand(m) ? 'fascia' : 'modulo'} ${m.cols} × ${m.rows} V, ${st.threads.length} fili, cella ${fmtNum(mf.cell.cellW)} × ${fmtNum(mf.cell.cellH)} mm.`
      + (isBand(m) ? ' La fascia è al centro del pezzo: i margini si scelgono in «Misure del ricamo».' : '');
  }
  $<HTMLInputElement>('moduleFileInput').addEventListener('change', (ev) => {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const isDst = /\.dst$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const meta = isDst ? readDstMetadata(new Uint8Array(reader.result as ArrayBuffer))
          : /\.json$/i.test(file.name) ? JSON.parse(String(reader.result)) as Record<string, unknown>
            : readProjectMetadata(String(reader.result));
        const mf = readModuleFile(meta as Record<string, unknown> | null);
        if (!mf) { $('moduleFileStatus').textContent = `${file.name}: qui dentro non c'è un modulo del Punto croce.`; return; }
        applyModuleFile(mf, file.name);
      } catch (e) {
        $('moduleFileStatus').textContent = `${file.name}: non leggibile (${(e as Error).message}).`;
      }
    };
    if (isDst) reader.readAsArrayBuffer(file); else reader.readAsText(file);
  });

  $<HTMLInputElement>('projectInput').addEventListener('change', (ev) => {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const isDst = /\.dst$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        pushUndo();
        let ok = false;
        if (isDst) {
          const meta = readDstMetadata(new Uint8Array(reader.result as ArrayBuffer));
          ok = !!meta && applyProject(meta);
        } else if (/\.json$/i.test(file.name)) {
          const old = fromThreadRoute(JSON.parse(String(reader.result)));
          if (old) {
            st.grid = old.grid; st.cells = old.cells; st.route.repetitions = old.repetitions;
            ok = true;
          }
        } else {
          const meta = readProjectMetadata(String(reader.result));
          ok = !!meta && applyProject(meta);
        }
        if (!ok) {
          undo.pop();
          $('projectStatus').textContent = `${file.name}: non è un progetto Cross-Stitch.`;
          return;
        }
        sourceName = file.name.replace(/\.[^.]+$/, '').replace(/-cross-stitch$/, '');
        $('projectStatus').textContent = `${file.name}: progetto aperto (${st.cells.size} celle).`;
        afterLoad();
      } catch (e) {
        undo.pop();
        $('projectStatus').textContent = 'Errore apertura: ' + (e as Error).message;
        console.error(e);
      }
    };
    if (isDst) reader.readAsArrayBuffer(file); else reader.readAsText(file);
  });

  // ---- esportazione -----------------------------------------------------------
  /**
   * Le tracce da esportare: solo gli stop accesi (Vedi). Uno stop spento non esiste nel file, e i
   * passaggi degli altri si ricalcolano come se non ci fosse: quello che copriva non copre più.
   */
  function exportLayers(): ExportLayer[] {
    if (moduleView) exitModuleView(); // si esporta sempre il ricamo, non la vista del modulo
    // i passaggi già pronti dal worker, se valgono per tutto il ricamo (nessuno stop spento) e non sono in calcolo
    const ready = !routing && !editorOpen && result && !st.threads.some((t) => t.hidden) ? result : null;
    return stratiCross(statoCross(), maskFor, ready, reliefFor);
  }

  /** K2: da cosa è partito il ricamo (la forma del pezzo, o l'immagine); nulla se la griglia è disegnata da zero. */
  function sorgenteProgetto(): { tipo: 'svg' | 'dxf' | 'raster'; nome?: string; larghezzaMm?: number; altezzaMm?: number } | undefined {
    if (pieceShape) {
      const nome = pieceShape.name;
      return { tipo: /\.dxf$/i.test(nome || '') ? 'dxf' : 'svg', ...(nome ? { nome } : {}), ...(shapeDims ? { larghezzaMm: shapeDims.w, altezzaMm: shapeDims.h } : {}) };
    }
    return source ? { tipo: 'raster', nome: source.name } : undefined;
  }

  $('exportBtn').addEventListener('click', async () => {
    const layers = exportLayers();
    if (!layers.length) { $('status').textContent = 'Niente da esportare: la griglia è vuota o gli stop sono spenti.'; return; }
    const a = clampArea(st.grid, st.area);
    const eg = a ? subGrid(st.grid, new Map(), a).grid : st.grid;
    const w = eg.cols * eg.cellW, h = gridHeight(eg);
    const svg = buildSvg(layers, { bounds: { minX: 0, minY: 0, maxX: w, maxY: h }, marginMm: 5, metadata: conBusta(projectMetadata(), { strati: layers, sorgente: sorgenteProgetto() }) });
    const name = `${sourceName || 'cross-stitch'}-cross-stitch.svg`;
    const outcome = await saveTextFile(svg, { suggestedName: name, mime: 'image/svg+xml', extension: '.svg', description: 'Immagine SVG' });
    $('status').textContent = saveOutcomeMessage(outcome, name);
  });

  // Lo usano «Esporta DST» e «Invia a Stilista».
  function costruisciDst(layers = exportLayers()): Uint8Array {
    if (!layers.length) throw new Error('Niente da esportare: la griglia è vuota o gli stop sono spenti.');
    return dstFromExportLayers(layers, {
      label: (sourceName || 'CROSS-STITCH').toUpperCase().slice(0, 16),
      metadata: conBusta(projectMetadata(), { strati: layers, sorgente: sorgenteProgetto() }),
    });
  }

  // ---- Stilista (RG Stilista Link, @rg/ui/stilista): la selezione è la FORMA (il filo il perimetro, i fori le
  // aree vuote), come col bottone «Carica forma». Il ricamo però sta sulla griglia, che parte da 0,0 nell'angolo
  // della forma, quantizzata alle celle (e spostata da area di prova e strisce): non nel riferimento di Stilista.
  // Per questo torna come DST, in un documento nuovo, e non al suo posto (sorgente → null).
  const aggancio: AggancioStilista = {
    tool: 'cross-stitch',
    riapri(meta) {
      pushUndo();
      if (!applyProject(meta)) { undo.pop(); return false; }
      afterLoad();
      return true;
    },
    carica(svg, nome) {
      shapeSrc = { result: parseSvgToContours(svg), name: nome };
      num('shapeRealW').value = '0'; // l'SVG dichiara le sue misure
      buildShape(true);
    },
    ruoli(fori) {
      if (!pieceShape) return;
      for (const c of new Set(pieceShape.contours.map((k) => k.color))) pieceShape.roles[c] = c.toLowerCase() === fori ? 'void' : 'outline';
      shapeVersion++;
      buildShapeRoles();
      update();
      shapeNote();
    },
    sorgente: () => null,
    strati: () => stratiCuciti(exportLayers()),
    dst: () => ({ bytes: costruisciDst(), nome: `${sourceName || 'cross-stitch'}-cross-stitch` }),
    stato: (testo) => { $('status').textContent = testo; },
  };

  $('exportDstBtn').addEventListener('click', async () => {
    let bytes: Uint8Array;
    try {
      bytes = costruisciDst();
    } catch (e) {
      $('status').textContent = (e as Error).message;
      return;
    }
    const name = `${sourceName || 'cross-stitch'}-cross-stitch.dst`;
    const outcome = await saveBinaryFile(bytes, { suggestedName: name, ...DST_FILE });
    $('status').textContent = `${saveOutcomeMessage(outcome, name)} · ${(bytes.length / 1024).toFixed(1)} KB`;
  });

  $('fitBtn').addEventListener('click', () => pz.fit());

  // ---- avvio: sempre puliti ----------------------------------------------------
  try { localStorage.removeItem(OLD_AUTOSAVE_KEY); } catch { /* browser senza memoria: niente da togliere */ }
  afterLoad();
  $('status').textContent = 'Griglia vuota: carica un’immagine (01) o disegna con la barra qui sopra.';
  collegaStilista(aggancio, { prendi: $('fromStilista'), invia: $('toStilistaBtn') });
}

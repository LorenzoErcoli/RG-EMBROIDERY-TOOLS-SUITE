// Guscio del tool "Punto lino" (DOM/browser). La geometria è in `motore.ts`, che resta puro.
import '@rg/ui/rg.css';
import './punto-lino.css';
import {
  applyRealWidth, buildSvg, buildSvgInSourceFrame, conBusta, dstFromExportLayers, DST_FILE, importResultFromContours, measureContours,
  parseDxfToContours, parseSvgToContours, readDstMetadata, readProjectMetadata, refertoDaStrati, ROLE_LABELS, SHAPE_STROKE_MM,
  type Contour, type ExportLayer, type ImportResult, type Role,
} from '@rg/core';
import { topbar } from '@rg/ui/tools';
import { testiCampo } from '@rg/cervello';
import { scheletro, sezioneSorgente, sezione, sezioneProgetto, campoNumero, campoNumeroInline, attivaCampiNumero, leggiCampo, impostaNumero } from '@rg/ui/anatomia';
import { hookPanZoom } from '@rg/ui/panzoom';
import { collegaSimula } from '@rg/ui/simulatore';
import { saveTextFile, saveBinaryFile, saveOutcomeMessage } from '@rg/ui/save';
import { aghiDegliStrati, collegaStilista, stratiCuciti, type AggancioStilista } from '@rg/ui/stilista';
import {
  costruisciLino, leggiProgettoLino, progetto, ruoliDiPartenza, stratiPerDst, COLORI_MAX, FASCE_MAX, FILI_LINO, LINEE_FASCIA_MAX, PARAMETRI_LINO, RAPPORTO_LINO,
  type EsitoLino, type Filo, type ParametriLino, type Rapporto, type RuoliLino,
} from './motore';
import { lineeDelRapporto, rapportoIntero, type Fascia, type OrdineSopra } from './trama';
import { FILO_VISTA_MAX_MM, FILO_VISTA_MIN_MM, FILO_VISTA_MM, vistaTessuto } from './vista';
import { sampleContours } from './esempio';

type CampoNum = { [K in keyof ParametriLino]: ParametriLino[K] extends number ? K : never }[keyof ParametriLino];
interface Limiti { passo: number; min: number; max: number; intero?: boolean }
const LIMITI: Record<Exclude<CampoNum, 'realWidthMm' | 'overlayAfter'>, Limiti> = {
  panelWidthMm: { passo: 1, min: 5, max: 3000 }, panelHeightMm: { passo: 1, min: 5, max: 3000 },
  rowSpacingMm: { passo: 0.1, min: 0.3, max: 20 }, columnSpacingMm: { passo: 0.1, min: 0.3, max: 20 },
  stitchLengthMm: { passo: 0.1, min: 1, max: 8 }, stitchVariationMm: { passo: 0.1, min: 0, max: 2 }, minStitchMm: { passo: 0.1, min: 0.3, max: 3 },
  colorCount: { passo: 1, min: 1, max: COLORI_MAX, intero: true }, repeats: { passo: 1, min: 1, max: 10, intero: true }, alternations: { passo: 1, min: 1, max: 6, intero: true },
  randomnessPct: { passo: 5, min: 0, max: 100 }, disturbPct: { passo: 5, min: 0, max: 100 },
  borderLimit: { passo: 1, min: 0, max: 10, intero: true }, borderShiftMm: { passo: 0.1, min: 0, max: 3 },
  overlayPct: { passo: 5, min: 0, max: 100 },
  checkOffsetXMm: { passo: 1, min: -3000, max: 3000 }, checkOffsetYMm: { passo: 1, min: -3000, max: 3000 }, seed: { passo: 1, min: 0, max: 99999, intero: true },
};
const ORDINI: Array<[ParametriLino['order'], string]> = [['righe', 'Prima le righe'], ['colonne', 'Prima le colonne'], ['vario', 'Vario: cambia a caso']];
const DISEGNI: Array<[ParametriLino['design'], string]> = [['caso', 'A caso (lino)'], ['check', 'Check (quadri)']];
const ORDINI_SOPRA: Array<[OrdineSopra, string]> = [['caso', 'A caso'], ['scala', 'A scala (tipo saia)'], ['spina', 'A spina (va e torna)'], ['sparsa', 'Sparsa (la più vicina alla tela)']];
/** I sì/no del pannello, uno per casella. */
const CASELLE = ['ties', 'roundTrip', 'sameColumns', 'mirror', 'wholeBands', 'overlayEmptyUnder'] as const;
/** Rapporti pronti da cui partire: fasce (numero del filo, linee, multiple del motivo), se vanno a specchio, quanti cicli di colori. */
const PRONTI: Array<{ id: string; nome: string; fasce: Array<[number, number]>; specchio: boolean; cicli: number }> = [
  { id: 'vichy', nome: 'Vichy', fasce: [[0, 12], [1, 12]], specchio: false, cicli: 3 },
  { id: 'finestra', nome: 'Finestra', fasce: [[0, 18], [1, 2]], specchio: false, cicli: 1 },
  { id: 'tartan', nome: 'Tartan', fasce: [[0, 8], [1, 4], [0, 2], [2, 2]], specchio: true, cicli: 1 },
];
const RUOLI: Array<Role | ''> = ['', 'MASTER_OUTLINE', 'EXCLUSION'];
const CHIAVE_PRESET = 'punto-lino.preset';
/** Un preset è il tessuto, non il pezzo: misure del pannello e larghezza reale restano (come nel Generatore pattern). */
const DEL_PEZZO: Array<keyof ParametriLino> = ['panelWidthMm', 'panelHeightMm', 'realWidthMm', 'checkOffsetXMm', 'checkOffsetYMm'];

const T = (chiave: string) => testiCampo('punto-lino', chiave);
const copiaRapporto = (r: Rapporto): Rapporto => ({ righe: r.righe.map((f) => ({ ...f })), colonne: r.colonne.map((f) => ({ ...f })) });
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const n1 = (v: number): string => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });

/** Monta il tool "Punto lino" dentro `root`. `backHref` = link di ritorno alla home suite. */
export function mountPuntoLino(root: HTMLElement, opts: { backHref?: string } = {}): void {
  const campo = (k: keyof typeof LIMITI): string => {
    const t = T(k), l = LIMITI[k];
    return campoNumero({ id: `c-${k}`, etichetta: t.etichetta, unita: t.unita, valore: PARAMETRI_LINO[k], passo: l.passo, min: l.min, max: l.max, aiuto: t.aiuto, attributi: `data-param="${k}"` });
  };
  const casella = (k: (typeof CASELLE)[number]): string => {
    const t = T(k);
    return `<label class="rg-choice rg-param-grid__wide"><input type="checkbox" id="c-${k}"><span>${esc(t.etichetta)}</span></label>${t.aiuto ? `\n    <p class="rg-field__help rg-param-grid__wide">${esc(t.aiuto)}</p>` : ''}`;
  };
  root.innerHTML = scheletro({
    topbar: topbar('Punto lino', opts.backHref),
    classe: 'punto-lino-workspace',
    pannello: [
      sezioneSorgente({
        tipo: 'cartamodello', accetta: '.svg,.dxf', statoIniziale: 'Nessun file: si riempie il pannello a misure.', demo: 'Cartamodello demo', stilista: true,
        extra: '<div class="rg-cluster rg-param-grid__wide"><button id="togliBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Togli il cartamodello</button></div>',
      }),
      sezione({
        indice: 2, titolo: 'Area da riempire',
        contenuto: `<ul class="rg-color-map" id="ruoli"></ul>
  <div class="rg-param-grid">
    ${campo('panelWidthMm')}
    ${campo('panelHeightMm')}
    <p class="rg-field__help rg-param-grid__wide" id="notaArea" role="status"></p>
  </div>`,
      }),
      sezione({ indice: 3, titolo: 'Griglia', id: 'griglia', apribile: true, aperta: true, contenuto: `<div class="rg-param-grid">\n${campo('rowSpacingMm')}\n${campo('columnSpacingMm')}\n</div>` }),
      sezione({ indice: 4, titolo: 'Punto', id: 'punto', apribile: true, aperta: true, contenuto: `<div class="rg-param-grid">\n${campo('stitchLengthMm')}\n${campo('stitchVariationMm')}\n${campo('minStitchMm')}
    ${casella('ties')}\n${campo('borderLimit')}\n${campo('borderShiftMm')}\n</div>` }),
      sezione({
        indice: 5, titolo: 'Colori', id: 'colori', apribile: true, aperta: true,
        contenuto: `<div class="rg-param-grid">
    ${campo('colorCount')}
    <ul class="rg-color-map rg-param-grid__wide" id="fili"></ul>
    <p class="rg-field__help rg-param-grid__wide" id="notaFili"></p>
    ${campo('repeats')}
    ${casella('roundTrip')}
  </div>`,
      }),
      sezione({
        indice: 6, titolo: 'Disegno', id: 'disegno', apribile: true, aperta: true,
        contenuto: `<div class="rg-param-grid">
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">${esc(T('design').etichetta)}</span><select class="rg-select" id="c-design">${DISEGNI.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
  </div>
  <div class="rg-param-grid" id="check" hidden>
    <div class="rg-cluster rg-param-grid__wide">${PRONTI.map((p) => `<button data-pronto="${p.id}" class="rg-button rg-button--ghost rg-button--small" type="button">${p.nome}</button>`).join('')}</div>
    <p class="rg-field__help rg-param-grid__wide">Fasce delle righe, dall’alto: il colore e quante linee di fila.</p>
    <ul class="rg-color-map rg-param-grid__wide" id="fasce-righe"></ul>
    <div class="rg-cluster rg-param-grid__wide"><button data-aggiungi="righe" class="rg-button rg-button--ghost rg-button--small" type="button">Aggiungi una fascia</button></div>
    <p class="rg-field__help rg-param-grid__wide" id="rapporto-righe" role="status"></p>
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">${esc(T('weave').etichetta)}</span><select class="rg-select" id="c-weave">${ORDINI_SOPRA.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select><span class="rg-field__help">${esc(T('weave').aiuto ?? '')}</span></label>
    <p class="rg-field__help rg-param-grid__wide" id="notaMotivo" role="status"></p>
    ${casella('sameColumns')}
    <div class="rg-param-grid__wide" id="box-colonne" hidden>
      <p class="rg-field__help">Fasce delle colonne, da sinistra.</p>
      <ul class="rg-color-map" id="fasce-colonne"></ul>
      <div class="rg-cluster"><button data-aggiungi="colonne" class="rg-button rg-button--ghost rg-button--small" type="button">Aggiungi una fascia</button></div>
      <p class="rg-field__help" id="rapporto-colonne" role="status"></p>
    </div>
    ${casella('mirror')}
    ${casella('wholeBands')}
    ${campo('checkOffsetXMm')}
    ${campo('checkOffsetYMm')}
    ${campo('disturbPct')}
  </div>`,
      }),
      sezione({
        indice: 7, titolo: 'Intreccio', id: 'intreccio', apribile: true, aperta: true,
        contenuto: `<div class="rg-param-grid">
    ${campo('alternations')}
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">${esc(T('order').etichetta)}</span><select class="rg-select" id="c-order">${ORDINI.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
    ${campo('randomnessPct')}
    ${campo('seed')}
    <div class="rg-cluster rg-param-grid__wide"><button id="varianteBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Un’altra variante</button></div>
  </div>`,
      }),
      sezione({
        indice: 8, titolo: 'Livello sopra', id: 'sopra', apribile: true, aperta: true,
        contenuto: `<div class="rg-param-grid">
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">${esc(T('overlayColor').etichetta)}</span><span class="rg-cluster"><label class="rg-color-map__swatch" id="sopraCampione"><input type="color" class="rg-u-visually-hidden" id="c-overlayColor" aria-label="${esc(T('overlayColor').etichetta)}"></label><span class="rg-mono" id="sopraCodice"></span></span><span class="rg-field__help">${esc(T('overlayColor').aiuto ?? '')}</span></label>
    ${campo('overlayPct')}
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">${esc(T('overlayAfter').etichetta)}</span><select class="rg-select" id="c-overlayAfter"></select><span class="rg-field__help">${esc(T('overlayAfter').aiuto ?? '')}</span></label>
    ${casella('overlayEmptyUnder')}
  </div>`,
      }),
      sezioneProgetto({ indice: 9 }),
    ],
    anteprima: {
      viste: `<div class="punto-lino-vista"><button type="button" id="tessutoBtn" class="rg-button rg-button--ghost rg-button--small" aria-pressed="false" title="Il filo grosso come cucito, per vedere come si intreccia: solo a schermo.">Tessuto</button>
        <label class="punto-lino-filo" title="Quanto è grosso il filo nella vista Tessuto: solo a schermo, il ricamo non cambia."><span>Filo</span><input type="range" id="filoVista" min="${FILO_VISTA_MIN_MM}" max="${FILO_VISTA_MAX_MM}" step="0.05" value="${FILO_VISTA_MM}"><output class="rg-mono" id="filoVistaTxt" for="filoVista"></output></label></div>`,
      ricalcolaDaSolo: { acceso: true, aiuto: 'Sui pannelli molto grandi conviene spegnerla e premere Genera.' },
      genera: true, simula: true, inviaStilista: true,
    },
  });
  attivaCampiNumero(root);
  const $ = <E extends HTMLElement = HTMLElement>(id: string): E => root.querySelector<E>('#' + id)!;
  const stato = (s: string): void => { $('status').textContent = s; };
  $('progettoStatus').textContent = 'Un SVG o un DST usciti da qui tornano com’erano: parametri, colori, ruoli e disegno.';

  // ---------------------------------------------------------------- lo stato
  const par: ParametriLino = { ...PARAMETRI_LINO };
  let fili: Filo[] = FILI_LINO.map((f) => ({ ...f }));
  let rapporto: Rapporto = copiaRapporto(RAPPORTO_LINO);
  let imported: ImportResult | null = null;
  let ruoli: RuoliLino = {};
  let nomeFile = '';
  let tipoFile: 'svg' | 'dxf' = 'svg';
  let svgStilista: string | null = null;
  let esito: EsitoLino = { strati: [], aree: [], riquadro: { minX: 0, minY: 0, maxX: 1, maxY: 1 }, avvisi: [], righe: 0, colonne: 0, passoRighe: 1, passoColonne: 1, lineePerStrato: [], bordoMm: 0, passateBordo: 0, motivo: 0, bordoMassimo: 0, bordoSpostati: 0, sequenza: [] };
  let vecchio = false;
  let tessuto = false;
  let filoVista = FILO_VISTA_MM;
  let adattaDopo = true;

  const contorni = (): Contour[] => (imported ? applyRealWidth(imported, par.realWidthMm) : []);
  const pz = hookPanZoom($('canvas'), $('layer'), (z) => { $('zoom').textContent = `zoom ${Math.round(z * 100)}%`; });

  // ---------------------------------------------------------------- calcolo e anteprima
  let sim: ReturnType<typeof collegaSimula> | null = null;
  /** Il disegno di partenza sotto il ricamo: contorni con un ruolo, o il bordo del pannello. */
  const riferimento = (): ExportLayer => ({
    id: 'riferimento', color: '#b9b9b9', shapeOnly: true, strokeMm: SHAPE_STROKE_MM,
    polylines: [...esito.aree.flatMap((a) => a.anelli.map((x) => [...x.punti, x.punti[0]])), ...contorni().filter((c) => !ruoli[c.color]).map((c) => (c.closed ? [...c.points, c.points[0]] : c.points))],
  });
  function disegna(): void {
    sim?.ferma();
    const strati = tessuto ? vistaTessuto(esito.strati, filoVista) : esito.strati;
    $('layer').innerHTML = buildSvg([riferimento(), ...strati], { bounds: esito.riquadro, marginMm: 8 });
  }
  function genera(): void {
    vecchio = false;
    $('genBtn').classList.replace('rg-button--primary', 'rg-button--outline');
    try { esito = costruisciLino(contorni(), ruoli, fili, par, rapporto); } catch (e) { stato('Errore: ' + (e as Error).message); console.error(e); return; }
    disegna();
    if (adattaDopo) { adattaDopo = false; pz.fit(); }
    const r = refertoDaStrati(stratiPerDst(esito.strati), { centra: false, sogliaMm: par.minStitchMm });
    for (const id of ['exportBtn', 'exportDstBtn']) $<HTMLButtonElement>(id).disabled = !esito.strati.length;
    $('misure').textContent = `${r.punti.toLocaleString('it-IT')} punti · ${n1(r.lunghezzaCucitaM)} m · ${r.saltiStessoAgo} salti · ${r.aghi} aghi`;
    stato([`${esito.righe} righe ogni ${n1(esito.passoRighe)} mm, ${esito.colonne} colonne ogni ${n1(esito.passoColonne)} mm`, `sul bordo il filo ripassa in media ${n1(esito.passateBordo)} volte, al più ${esito.bordoMassimo} fili uno sopra l'altro${esito.bordoSpostati ? ` (${esito.bordoSpostati} passaggi spostati fuori)` : ''}`, ...esito.avvisi].join(' · '));
    mostraLinee();
    mostraRapporto();
    mostraSopra();
  }
  let attesa = 0;
  function cambiato(): void {
    vecchio = true;
    window.clearTimeout(attesa);
    if ($<HTMLInputElement>('autoCalcolo').checked) { attesa = window.setTimeout(genera, 120); return; }
    $('genBtn').classList.replace('rg-button--outline', 'rg-button--primary');
    stato('Parametri cambiati: premi Genera.');
  }
  /** Prima di esportare il ricamo è sempre quello dei parametri che si vedono. */
  const aggiornato = (): EsitoLino => { if (vecchio) { window.clearTimeout(attesa); genera(); } return esito; };
  $('genBtn').addEventListener('click', genera);
  $('fitBtn').addEventListener('click', () => pz.fit());
  $('autoCalcolo').addEventListener('change', () => { if ($<HTMLInputElement>('autoCalcolo').checked && vecchio) genera(); });
  function mostraTessuto(acceso: boolean): void {
    tessuto = acceso;
    $('tessutoBtn').setAttribute('aria-pressed', String(tessuto));
    $('filoVistaTxt').textContent = `${filoVista.toLocaleString('it-IT', { minimumFractionDigits: 2 })} mm`;
  }
  mostraTessuto(false);
  $('tessutoBtn').addEventListener('click', () => { mostraTessuto(!tessuto); disegna(); });
  // muovere il cursore accende la vista; si ridisegna al più una volta per fotogramma
  let fotogramma = 0;
  $('filoVista').addEventListener('input', () => {
    filoVista = Number($<HTMLInputElement>('filoVista').value);
    mostraTessuto(true);
    cancelAnimationFrame(fotogramma);
    fotogramma = requestAnimationFrame(disegna);
  });

  // ---------------------------------------------------------------- i campi
  function mostraCampi(): void {
    for (const k of Object.keys(LIMITI) as Array<keyof typeof LIMITI>) impostaNumero($<HTMLInputElement>(`c-${k}`), par[k]);
    for (const k of CASELLE) $<HTMLInputElement>(`c-${k}`).checked = par[k];
    $<HTMLSelectElement>('c-design').value = par.design;
    $<HTMLSelectElement>('c-weave').value = par.weave;
    $<HTMLSelectElement>('c-order').value = par.order;
    mostraSopra();
    impostaNumero($<HTMLInputElement>('realWidth'), par.realWidthMm);
  }
  for (const k of Object.keys(LIMITI) as Array<keyof typeof LIMITI>) {
    const el = $<HTMLInputElement>(`c-${k}`);
    el.addEventListener('change', () => {
      const v = leggiCampo(el);
      if (Number.isNaN(v)) return;
      par[k] = LIMITI[k].intero ? Math.round(v) : v;
      impostaNumero(el, par[k]);
      if (k === 'colorCount') { mostraFili(); mostraCheck(); }
      if (k === 'panelWidthMm' || k === 'panelHeightMm') adattaDopo = true;
      cambiato();
    });
  }
  for (const k of CASELLE) $(`c-${k}`).addEventListener('change', () => { par[k] = $<HTMLInputElement>(`c-${k}`).checked; mostraCheck(); cambiato(); });
  $('c-weave').addEventListener('change', () => { par.weave = $<HTMLSelectElement>('c-weave').value as OrdineSopra; cambiato(); });
  $('c-design').addEventListener('change', () => { par.design = $<HTMLSelectElement>('c-design').value as ParametriLino['design']; mostraFili(); mostraCheck(); cambiato(); });
  function mostraSopra(): void {
    // dove si mette il livello: prima di tutte le passate, dopo una di loro, o in fondo
    const sel = $<HTMLSelectElement>('c-overlayAfter'), seq = esito.sequenza, n = seq.length;
    const nome = (id: string): string => id.replace(/^colore-(\d+)-giro-(\d+)$/, 'colore $1, giro $2').replace(/^colore-(\d+)$/, 'colore $1');
    const voci: Array<[number, string]> = [[0, 'Per primo, sotto a tutti'], ...seq.slice(0, -1).map((id, k): [number, string] => [k + 1, `Dopo ${nome(id)}`]), [99, `In fondo, sopra a tutto${n ? ` (dopo ${nome(seq[n - 1])})` : ''}`]];
    sel.innerHTML = voci.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
    sel.value = String(par.overlayAfter >= n ? 99 : par.overlayAfter);
    $<HTMLInputElement>('c-overlayColor').value = par.overlayColor;
    $('sopraCampione').style.setProperty('--swatch', par.overlayColor);
    $('sopraCodice').textContent = par.overlayColor.toUpperCase();
  }
  $('c-overlayAfter').addEventListener('change', () => { par.overlayAfter = Number($<HTMLSelectElement>('c-overlayAfter').value); cambiato(); });
  $('c-overlayColor').addEventListener('input', () => { par.overlayColor = $<HTMLInputElement>('c-overlayColor').value.toLowerCase(); mostraSopra(); cambiato(); });
  $('c-order').addEventListener('change', () => { par.order = $<HTMLSelectElement>('c-order').value as ParametriLino['order']; cambiato(); });
  $('varianteBtn').addEventListener('click', () => { par.seed = (par.seed + 1) % 100000; impostaNumero($<HTMLInputElement>('c-seed'), par.seed); cambiato(); });
  $('realWidth').addEventListener('change', () => {
    const v = leggiCampo($<HTMLInputElement>('realWidth'));
    par.realWidthMm = Number.isNaN(v) ? 0 : Math.max(0, v);
    adattaDopo = true;
    mostraFile();
    cambiato();
  });

  // ---------------------------------------------------------------- i fili: una riga per colore, nell'ordine di cucitura
  function mostraFili(): void {
    const host = $('fili');
    host.innerHTML = '';
    for (let i = 0; i < par.colorCount; i++) {
      const filo = fili[i];
      const riga = document.createElement('li');
      riga.className = 'rg-color-map__row';

      const campione = document.createElement('label');
      campione.className = 'rg-color-map__swatch';
      campione.style.setProperty('--swatch', filo.colore);
      const scelta = document.createElement('input');
      scelta.type = 'color';
      scelta.className = 'rg-u-visually-hidden';
      scelta.value = filo.colore;
      scelta.setAttribute('aria-label', `Colore ${i + 1}`);
      const codice = document.createElement('span');
      codice.className = 'rg-color-map__code';
      const tinta = document.createElement('span');
      tinta.textContent = filo.colore.toUpperCase() + ' ';
      codice.appendChild(tinta);
      scelta.addEventListener('input', () => {
        filo.colore = scelta.value.toLowerCase();
        campione.style.setProperty('--swatch', filo.colore);
        tinta.textContent = filo.colore.toUpperCase() + ' ';
        mostraCheck();
        cambiato();
      });
      campione.appendChild(scelta);

      const conto = document.createElement('span');
      conto.className = 'rg-color-map__meta';
      conto.id = `linee-${i}`;
      codice.appendChild(conto);

      const modello = document.createElement('template');
      modello.innerHTML = campoNumeroInline({ aria: `Quota del colore ${i + 1}`, unita: 'quota', valore: filo.quota, passo: 5, min: 0, max: 100, larghezza: '6ch', disabilitato: par.design === 'check' });
      const quota = modello.content.firstElementChild as HTMLElement;
      const inp = quota.querySelector('input') as HTMLInputElement;
      inp.addEventListener('change', () => { const v = leggiCampo(inp); if (!Number.isNaN(v)) { filo.quota = v; cambiato(); } });

      const freccia = (testo: string, aria: string, altro: number): HTMLButtonElement => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'rg-icon-button'; b.textContent = testo;
        b.setAttribute('aria-label', aria);
        b.disabled = altro < 0 || altro >= par.colorCount;
        b.addEventListener('click', () => { [fili[i], fili[altro]] = [fili[altro], fili[i]]; mostraFili(); mostraCheck(); cambiato(); });
        return b;
      };
      const gruppo = document.createElement('span');
      gruppo.className = 'rg-cluster';
      gruppo.append(codice, quota, freccia('↑', `Cuci prima il colore ${i + 1}`, i - 1), freccia('↓', `Cuci dopo il colore ${i + 1}`, i + 1));
      riga.append(campione, gruppo);
      host.appendChild(riga);
    }
    $('notaFili').textContent = par.design === 'check'
      ? 'Nell’ordine di cucitura. Nel check le quote non contano: quante linee prende ogni colore lo dicono le fasce.'
      : 'Nell’ordine di cucitura. La quota dice quante righe e colonne prende ogni colore: conta la proporzione (70 e 30 come 7 e 3).';
  }

  // ---------------------------------------------------------------- il check: le fasce del rapporto
  function mostraCheck(): void {
    $('check').hidden = par.design !== 'check';
    $('box-colonne').hidden = par.sameColumns;
    mostraFasce('righe');
    mostraFasce('colonne');
    mostraRapporto();
  }
  /** Quanto è lungo il rapporto, in linee e in mm col passo che la griglia ha davvero. */
  function mostraRapporto(): void {
    $('notaMotivo').textContent = esito.motivo ? `Il motivo sopra e sotto è di ${esito.motivo} ${esito.motivo === 1 ? 'linea' : 'linee'}: le fasce vengono pulite se ne sono multiple.` : '';
    for (const dove of ['righe', 'colonne'] as const) {
      const passo = dove === 'righe' ? esito.passoRighe : esito.passoColonne;
      const n = lineeDelRapporto(rapportoIntero(rapporto[dove], par.mirror));
      const colonne = dove === 'righe' && par.sameColumns && Math.abs(esito.passoColonne - passo) > 0.005 ? `, ${n1(n * esito.passoColonne)} mm nelle colonne` : '';
      $(`rapporto-${dove}`).textContent = `Il rapporto si ripete ogni ${n} linee: ${n1(n * passo)} mm${colonne}.`;
      rapporto[dove].forEach((f, i) => { const el = root.querySelector(`#mm-${dove}-${i}`); if (el) el.textContent = `${n1(f.linee * passo)} mm`; });
    }
  }
  function mostraFasce(dove: 'righe' | 'colonne'): void {
    const host = $(`fasce-${dove}`), fasce = rapporto[dove];
    host.innerHTML = '';
    fasce.forEach((f, i) => {
      const riga = document.createElement('li');
      riga.className = 'rg-color-map__row';
      const quale = Math.min(f.colore, par.colorCount - 1);
      const campione = document.createElement('span');
      campione.className = 'rg-color-map__swatch';
      campione.style.setProperty('--swatch', fili[quale].colore);

      const sel = document.createElement('select');
      sel.className = 'rg-select';
      sel.setAttribute('aria-label', `Colore della fascia ${i + 1} delle ${dove}`);
      for (let k = 0; k < par.colorCount; k++) { const o = document.createElement('option'); o.value = String(k); o.textContent = `Colore ${k + 1}`; o.selected = k === quale; sel.appendChild(o); }
      sel.addEventListener('change', () => { f.colore = Number(sel.value); campione.style.setProperty('--swatch', fili[f.colore].colore); cambiato(); });

      const modello = document.createElement('template');
      modello.innerHTML = campoNumeroInline({ aria: `Linee della fascia ${i + 1} delle ${dove}`, unita: 'linee', valore: f.linee, passo: 1, min: 1, max: LINEE_FASCIA_MAX, larghezza: '6ch' });
      const linee = modello.content.firstElementChild as HTMLElement;
      const inp = linee.querySelector('input') as HTMLInputElement;
      inp.addEventListener('change', () => { const v = leggiCampo(inp); if (Number.isNaN(v)) return; f.linee = Math.max(1, Math.round(v)); impostaNumero(inp, f.linee); mostraRapporto(); cambiato(); });
      const mm = document.createElement('span');
      mm.className = 'rg-color-map__meta';
      mm.id = `mm-${dove}-${i}`;
      const misura = document.createElement('span');
      misura.className = 'rg-color-map__code';
      misura.appendChild(mm);

      const bottone = (testo: string, aria: string, spento: boolean, fai: () => void): HTMLButtonElement => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'rg-icon-button'; b.textContent = testo; b.disabled = spento;
        b.setAttribute('aria-label', `${aria} la fascia ${i + 1} delle ${dove}`);
        b.addEventListener('click', () => { fai(); mostraCheck(); cambiato(); });
        return b;
      };
      const scambia = (altro: number): void => { [fasce[i], fasce[altro]] = [fasce[altro], fasce[i]]; };
      const gruppo = document.createElement('span');
      gruppo.className = 'rg-cluster';
      gruppo.append(sel, linee, misura,
        bottone('↑', 'Sposta prima', i === 0, () => scambia(i - 1)), bottone('↓', 'Sposta dopo', i === fasce.length - 1, () => scambia(i + 1)),
        bottone('×', 'Togli', fasce.length === 1, () => { fasce.splice(i, 1); }));
      riga.append(campione, gruppo);
      host.appendChild(riga);
    });
    root.querySelector<HTMLButtonElement>(`[data-aggiungi=${dove}]`)!.disabled = fasce.length >= FASCE_MAX;
  }
  for (const dove of ['righe', 'colonne'] as const) root.querySelector(`[data-aggiungi=${dove}]`)!.addEventListener('click', () => {
    const ultima = rapporto[dove][rapporto[dove].length - 1];
    rapporto[dove].push({ colore: (Math.min(ultima.colore, par.colorCount - 1) + 1) % par.colorCount, linee: ultima.linee });
    mostraCheck();
    cambiato();
  });
  for (const p of PRONTI) root.querySelector(`[data-pronto=${p.id}]`)!.addEventListener('click', () => {
    const fasce = (): Fascia[] => p.fasce.map(([colore, linee]) => ({ colore, linee }));
    rapporto = { righe: fasce(), colonne: fasce() };
    par.mirror = p.specchio;
    par.sameColumns = true;
    par.repeats = p.cicli;
    par.roundTrip = true;
    par.alternations = 1;
    par.weave = 'sparsa';
    par.colorCount = Math.max(...p.fasce.map(([c]) => c + 1));
    mostraCampi();
    mostraFili();
    mostraCheck();
    cambiato();
  });
  /** Quante righe e colonne ha ogni colore, in tutte le sue passate. */
  function mostraLinee(): void {
    for (let i = 0; i < par.colorCount; i++) {
      let n = 0;
      esito.strati.forEach((s, k) => { if (s.id === `colore-${i + 1}` || s.id.startsWith(`colore-${i + 1}-`)) n += esito.lineePerStrato[k]; });
      const el = root.querySelector(`#linee-${i}`);
      if (el) el.textContent = `${n} linee`;
    }
  }

  // ---------------------------------------------------------------- colori del disegno → ruoli (R12)
  function mostraRuoli(): void {
    const host = $('ruoli');
    host.innerHTML = '';
    const tutti = imported?.contours.map((c) => c.color) ?? [];
    for (const colore of new Set(tutti)) {
      const nessuno = colore === 'none';
      const riga = document.createElement('li');
      riga.className = 'rg-color-map__row';
      const campione = document.createElement('span');
      campione.className = 'rg-color-map__swatch' + (nessuno ? ' rg-color-map__swatch--none' : '');
      if (!nessuno) campione.style.setProperty('--swatch', colore);
      const codice = document.createElement('span');
      codice.className = 'rg-color-map__code';
      codice.textContent = nessuno ? 'nessun colore ' : colore.toUpperCase() + ' ';
      const meta = document.createElement('span');
      meta.className = 'rg-color-map__meta';
      const n = tutti.filter((c) => c === colore).length;
      meta.textContent = n === 1 ? '1 contorno' : `${n} contorni`;
      codice.appendChild(meta);
      const sel = document.createElement('select');
      sel.className = 'rg-select rg-color-map__target';
      sel.setAttribute('aria-label', `Ruolo per ${nessuno ? 'i contorni senza colore' : colore}`);
      for (const r of RUOLI) {
        const o = document.createElement('option');
        o.value = r; o.textContent = r === '' ? '— (ignora)' : ROLE_LABELS[r]; o.selected = (ruoli[colore] ?? '') === r;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => { if (sel.value) ruoli[colore] = sel.value as Role; else delete ruoli[colore]; adattaDopo = true; mostraNota(); cambiato(); });
      riga.append(campione, codice, sel);
      host.appendChild(riga);
    }
    if (!tutti.length) host.innerHTML = '<li><p class="rg-color-map__empty">Nessun cartamodello: si riempie il pannello qui sotto.</p></li>';
    mostraNota();
  }
  function mostraNota(): void {
    const perimetro = Boolean(imported?.contours.some((c) => ruoli[c.color] === 'MASTER_OUTLINE')), vuoti = Boolean(imported?.contours.some((c) => ruoli[c.color] === 'EXCLUSION'));
    $('notaArea').textContent = perimetro
      ? 'Si riempie il perimetro del disegno: le misure del pannello non contano. Un contorno dello stesso colore dentro il perimetro è un buco.'
      : vuoti ? 'Nessun perimetro: si riempie il pannello, centrato sul disegno, meno le aree vuote.' : 'Si riempie il pannello.';
  }
  function mostraFile(etichetta = nomeFile): void {
    if (!imported) { $('fileStatus').textContent = 'Nessun file: si riempie il pannello a misure.'; return; }
    const m = measureContours(contorni());
    const dubbio = imported.method === 'dpi' && !par.realWidthMm ? ' · misura stimata: scrivi la larghezza reale' : '';
    $('fileStatus').textContent = `${etichetta || 'Cartamodello'}: ${n1(m.widthMm)} × ${n1(m.heightMm)} mm · ${imported.contours.length} contorni${dubbio}`;
  }

  // ---------------------------------------------------------------- i file
  function caricaDisegno(r: ImportResult | null, nome: string, nuoviRuoli?: RuoliLino): void {
    imported = r;
    ruoli = nuoviRuoli ?? (r ? ruoliDiPartenza(r.contours) : {});
    nomeFile = nome;
    adattaDopo = true;
    mostraFile();
    mostraRuoli();
    genera();
  }
  /** Rimette un progetto uscito da qui: parametri, fili, ruoli e il disegno di partenza. */
  function riapri(meta: Record<string, unknown>, nome: string): boolean {
    const p = leggiProgettoLino(meta);
    if (!p) return false;
    Object.assign(par, p.params);
    fili = p.fili;
    rapporto = p.rapporto;
    mostraCampi();
    mostraFili();
    mostraCheck();
    if (p.sagoma.length) {
      imported = importResultFromContours(p.sagoma);
      const frame = (meta.sorgente as { frame?: ImportResult['frame'] } | undefined)?.frame;
      if (frame) imported.frame = frame;
      // il disegno nel file è già alla misura reale
      par.realWidthMm = par.realWidthMm > 0 ? imported.widthMm : 0;
      impostaNumero($<HTMLInputElement>('realWidth'), par.realWidthMm);
    } else if (!svgStilista) imported = null;
    caricaDisegno(imported, nome, p.ruoli);
    return true;
  }
  $('fileInput').addEventListener('change', async () => {
    const inp = $<HTMLInputElement>('fileInput'), f = inp.files?.[0];
    if (!f) return;
    inp.value = '';
    try {
      const testo = await f.text(), dxf = /\.dxf$/i.test(f.name);
      svgStilista = null;
      const meta = dxf ? null : readProjectMetadata(testo);
      if (meta && riapri(meta, f.name.replace(/\.[^.]+$/, ''))) { stato(`${f.name}: progetto riaperto.`); return; }
      const r = dxf ? parseDxfToContours(testo) : parseSvgToContours(testo);
      if (!r.contours.length) { $('fileStatus').textContent = `${f.name}: nessun contorno trovato.`; return; }
      tipoFile = dxf ? 'dxf' : 'svg';
      caricaDisegno(r, f.name.replace(/\.[^.]+$/, ''));
    } catch (e) { $('fileStatus').textContent = 'Errore import: ' + (e as Error).message; console.error(e); }
  });
  $('progettoInput').addEventListener('change', async () => {
    const inp = $<HTMLInputElement>('progettoInput'), f = inp.files?.[0];
    if (!f) return;
    inp.value = '';
    svgStilista = null;
    const meta = /\.dst$/i.test(f.name) ? readDstMetadata(new Uint8Array(await f.arrayBuffer())) : readProjectMetadata(await f.text());
    $('progettoStatus').textContent = meta && riapri(meta, f.name.replace(/\.[^.]+$/, '')) ? `Aperto «${f.name}».` : `«${f.name}» non è un progetto Punto lino (un SVG o un DST usciti da qui).`;
  });
  $('demoBtn').addEventListener('click', () => { const d = sampleContours(); svgStilista = null; par.realWidthMm = 0; mostraCampi(); caricaDisegno(importResultFromContours(d.contorni), 'demo', d.ruoli); });
  $('togliBtn').addEventListener('click', () => { svgStilista = null; caricaDisegno(null, ''); });

  // ---------------------------------------------------------------- export
  const nomeBase = (): string => (nomeFile && nomeFile !== 'demo' ? `${nomeFile}-punto-lino` : 'punto-lino');
  function metadati(strati: ExportLayer[]): Record<string, unknown> {
    const sagoma = contorni(), m = measureContours(sagoma);
    const r = imported && par.realWidthMm > 0 && imported.widthMm > 0 ? par.realWidthMm / imported.widthMm : 1;
    const frame = imported?.frame ? { ...imported.frame, scaleX: imported.frame.scaleX * r, scaleY: imported.frame.scaleY * r } : undefined;
    const meta = { ...progetto({ params: par, ruoli, fili, sagoma, rapporto }), rgProject: 'punto-lino' };
    return conBusta(meta, {
      strati: stratiPerDst(strati),
      sorgente: imported ? { tipo: tipoFile, nome: nomeFile || undefined, larghezzaMm: m.widthMm, altezzaMm: m.heightMm, ...(frame ? { frame } : {}) } : undefined,
      misure: refertoDaStrati(stratiPerDst(strati), { centra: false }),
    });
  }
  function costruisciDst(): Uint8Array {
    const { strati } = aggiornato();
    return dstFromExportLayers(stratiPerDst(strati), { label: (nomeFile || 'PUNTO-LINO').toUpperCase().slice(0, 16), center: false, metadata: metadati(strati) });
  }
  $('exportBtn').addEventListener('click', async () => {
    const e = aggiornato(), metadata = metadati(e.strati);
    const svg = imported?.frame
      ? buildSvgInSourceFrame(e.strati, { frame: imported.frame, realWidthFactor: par.realWidthMm > 0 && imported.widthMm > 0 ? par.realWidthMm / imported.widthMm : 1, metadata })
      : buildSvg(e.strati, { bounds: e.riquadro, marginMm: 8, metadata });
    const nome = `${nomeBase()}.svg`;
    stato(saveOutcomeMessage(await saveTextFile(svg, { suggestedName: nome, description: 'Immagine SVG' }), nome));
  });
  $('exportDstBtn').addEventListener('click', async () => {
    let bytes: Uint8Array;
    try { bytes = costruisciDst(); } catch (e) { stato((e as Error).message); return; }
    const nome = `${nomeBase()}.dst`;
    stato(`${saveOutcomeMessage(await saveBinaryFile(bytes, { suggestedName: nome, ...DST_FILE }), nome)} · ${n1(bytes.length / 1024)} KB`);
  });

  // ---------------------------------------------------------------- la simulazione e Stilista
  sim = collegaSimula({
    pulsante: $<HTMLButtonElement>('simBtn'), host: $('layer'), controlli: $('simControlli'), stato,
    dati: () => {
      const { strati } = aggiornato();
      if (!strati.length) return null;
      const suNodi = stratiPerDst(strati), P = suNodi.flatMap((l) => l.polylines.flat()), m = 5;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      return { dst: dstFromExportLayers(suNodi, { label: 'SIMULA', center: false }), colori: strati.map((s) => s.color), larghezzaMm: x1 - x0 + 2 * m, altezzaMm: y1 - y0 + 2 * m, origine: { x: x0 - m, y: y0 - m } };
    },
    ripristina: disegna,
  });
  const aggancio: AggancioStilista = {
    tool: 'punto-lino',
    riapri: (meta) => riapri(meta, nomeFile),
    carica(svg, nome) {
      svgStilista = svg;
      // l'SVG dichiara le sue misure: una larghezza reale lo riscalerebbe e il ritorno non cadrebbe più al suo posto
      par.realWidthMm = 0;
      impostaNumero($<HTMLInputElement>('realWidth'), 0);
      tipoFile = 'svg';
      caricaDisegno(parseSvgToContours(svg), nome.replace(/\.[^.]+$/, ''));
    },
    ruoli(fori) {
      ruoli = {};
      for (const c of imported?.contours ?? []) ruoli[c.color] = c.color === fori ? 'EXCLUSION' : 'MASTER_OUTLINE';
      mostraRuoli();
      genera();
    },
    sorgente: () => svgStilista,
    strati: () => stratiCuciti(aggiornato().strati, { stessoFilo: true }),
    dst: () => ({ bytes: costruisciDst(), nome: nomeBase(), aghi: aghiDegliStrati(stratiCuciti(aggiornato().strati, { stessoFilo: true }), 1) }),
    stato,
  };

  // ---------------------------------------------------------------- i preset: il tessuto (parametri e fili), non il pezzo
  interface Preset { params: Partial<ParametriLino>; colori: Filo[]; rapporto?: Rapporto }
  const leggiPreset = (): Record<string, Preset> => { try { return JSON.parse(localStorage.getItem(CHIAVE_PRESET) ?? '{}') as Record<string, Preset>; } catch { return {}; } };
  const scriviPreset = (o: Record<string, Preset>): void => { try { localStorage.setItem(CHIAVE_PRESET, JSON.stringify(o)); } catch { stato('Preset non salvato: archivio del browser non disponibile.'); } };
  const elencaPreset = (): void => {
    const nomi = Object.keys(leggiPreset());
    $('presetLista').innerHTML = nomi.length ? nomi.map((n) => `<option>${esc(n)}</option>`).join('') : '<option value="">(nessuno)</option>';
  };
  const presetDiAdesso = (): Preset => {
    const params: Partial<ParametriLino> = { ...par };
    for (const k of DEL_PEZZO) delete params[k];
    return { params, colori: fili.map((f) => ({ ...f })), rapporto: copiaRapporto(rapporto) };
  };
  $('presetSalva').addEventListener('click', () => {
    const nome = $<HTMLInputElement>('presetNome').value.trim();
    if (!nome) { stato('Dai un nome al preset.'); return; }
    scriviPreset({ ...leggiPreset(), [nome]: presetDiAdesso() });
    elencaPreset();
    $<HTMLSelectElement>('presetLista').value = nome;
    stato(`Preset «${nome}» salvato.`);
  });
  $('presetCarica').addEventListener('click', () => {
    const p = leggiPreset()[$<HTMLSelectElement>('presetLista').value];
    if (!p) return;
    const letto = leggiProgettoLino({ rgProject: 'punto-lino', params: { ...par, ...p.params }, colori: p.colori, rapporto: p.rapporto });
    if (!letto) return;
    const delPezzo = Object.fromEntries(DEL_PEZZO.map((k) => [k, par[k]]));
    Object.assign(par, letto.params, delPezzo);
    fili = letto.fili;
    rapporto = letto.rapporto;
    mostraCampi();
    mostraFili();
    mostraCheck();
    genera();
  });
  $('presetElimina').addEventListener('click', () => { const o = leggiPreset(); delete o[$<HTMLSelectElement>('presetLista').value]; scriviPreset(o); elencaPreset(); });
  $('presetEsporta').addEventListener('click', async () => {
    const nome = $<HTMLSelectElement>('presetLista').value || 'corrente', file = `preset-punto-lino-${nome}.json`;
    stato(saveOutcomeMessage(await saveTextFile(JSON.stringify({ [nome]: leggiPreset()[nome] ?? presetDiAdesso() }, null, 2), { suggestedName: file, description: 'Preset JSON' }), file));
  });
  $('presetImporta').addEventListener('change', async () => {
    const inp = $<HTMLInputElement>('presetImporta'), f = inp.files?.[0];
    if (!f) return;
    inp.value = '';
    try { scriviPreset({ ...leggiPreset(), ...(JSON.parse(await f.text()) as Record<string, Preset>) }); elencaPreset(); } catch { stato('File di preset non leggibile.'); }
  });

  // ---------------------------------------------------------------- avvio
  mostraCampi();
  mostraFili();
  mostraCheck();
  elencaPreset();
  mostraRuoli();
  genera();
  collegaStilista(aggancio, { prendi: $('fromStilista'), invia: $('toStilistaBtn') });
}

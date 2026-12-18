// Guscio del tool "Riempimento punto croce" (DOM/browser). Il calcolo è in `motore.ts` e `celle.ts`, che restano puri.
import '@rg/ui/rg.css';
import './riempimento-croce.css';
import {
  applyRealWidth, buildSvg, buildSvgInSourceFrame, conBusta, dstFromExportLayers, DST_FILE, importResultFromContours, measureContours,
  parseDxfToContours, parseSvgToContours, readDstMetadata, readProjectMetadata, refertoDaStrati, type Contour, type ImportResult,
} from '@rg/core';
import { topbar } from '@rg/ui/tools';
import { testiCampo } from '@rg/cervello';
import { scheletro, sezioneSorgente, sezione, sezioneProgetto, campoNumero, campoNumeroInline, attivaCampiNumero, leggiCampo, impostaNumero } from '@rg/ui/anatomia';
import { hookPanZoom } from '@rg/ui/panzoom';
import { collegaSimula, datiDaStrati } from '@rg/ui/simulatore';
import { saveTextFile, saveBinaryFile, saveOutcomeMessage } from '@rg/ui/save';
import { aghiDegliStrati, collegaStilista, stratiCuciti, type AggancioStilista } from '@rg/ui/stilista';
import { autoRoles, brushArea, rowPitch, type CellMark, type ShapeRole, type Stitch } from '@rg/punto-croce';
import {
  campoDi, contorniChiusi, costruisci, leggiProgetto, progetto, COLORI_DI_PARTENZA, COLORI_MAX, LIMITI, PARAMETRI_RIEMPIMENTO, PASSATE_MAX,
  type Campo, type EsitoRiempimento, type LavoroCroce, type ParametriRiempimento, type RuoliCroce,
} from './motore';
import { chiave, puntiIn, rinumeraRitocchi, riportaRitocchi, type ColoreCroce, type Ritocchi } from './celle';
import { daCelle, daTracce, MARGINE_MM, tela } from './vista';
import { sampleContours } from './esempio';

type CampoNum = Exclude<keyof typeof LIMITI, 'realWidthMm'>;
type Strumento = 'sposta' | 'pennello' | 'gomma';
type Mm = { x: number; y: number };
const PUNTI: Array<[Stitch, string]> = [['cross', 'Croce'], ['v', 'V'], ['lambda', 'Λ'], ['down', 'Diagonale \\'], ['up', 'Diagonale /']];
const RUOLI: Array<[ShapeRole | '', string]> = [['', '— (ignora)'], ['outline', 'Perimetro'], ['void', 'Area vuota'], ['relief', 'Area di scarico']];
const SPARSI: Array<[number, string]> = [[0, 'Omogenei'], [50, 'Misti'], [100, 'Agglomerati']];
/** Le tinte dei colori aggiunti, in giro. */
const TINTE = ['#e0a83a', '#6b8f5b', '#7a5c86', '#3f7fa6', '#a65b3f', '#1f1f1f'];
const AIUTO: Record<Strumento, string> = {
  sposta: 'Trascina per spostare la vista, rotella per lo zoom. Pennello (B) e Gomma (E) ritoccano i punti.',
  pennello: 'Dipingi col colore scelto: prende il posto di quello che c’è. Col colore di base resta solo la base.',
  gomma: 'Toglie i colori sopra: resta la base.',
};
const CHIAVE_PRESET = 'riempimento-croce.preset';
/** Un preset è il riempimento, non il pezzo. */
const DEL_PEZZO: Array<keyof ParametriRiempimento> = ['panelWidthMm', 'panelHeightMm', 'realWidthMm'];

const T = (chiaveCampo: string) => testiCampo('riempimento-croce', chiaveCampo);
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const n1 = (v: number): string => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const copiaColori = (c: ColoreCroce[]): ColoreCroce[] => c.map((x) => ({ ...x }));
const opzioniPunto = (scelto: Stitch): string => PUNTI.map(([v, l]) => `<option value="${v}"${v === scelto ? ' selected' : ''}>${esc(l)}</option>`).join('');
const stessoCampo = (a: Campo, b: Campo): boolean => a.x0 === b.x0 && a.y0 === b.y0 && a.grid.cols === b.grid.cols && a.grid.rows === b.grid.rows
  && a.grid.cellW === b.grid.cellW && a.grid.cellH === b.grid.cellH && a.grid.overlapPct === b.grid.overlapPct;

/** Monta il tool dentro `root`. `backHref` = link di ritorno alla home suite. */
export function mountRiempimentoCroce(root: HTMLElement, opts: { backHref?: string } = {}): void {
  const campo = (k: CampoNum): string => {
    const t = T(k), l = LIMITI[k];
    return campoNumero({ id: `c-${k}`, etichetta: t.etichetta, unita: t.unita, valore: PARAMETRI_RIEMPIMENTO[k], passo: l.passo, min: l.min, max: l.max, aiuto: t.aiuto, attributi: `data-param="${k}"` });
  };
  root.innerHTML = scheletro({
    topbar: topbar('Riempimento punto croce', opts.backHref),
    classe: 'rc-workspace',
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
      sezione({ indice: 3, titolo: 'Riquadri', id: 'riquadri', apribile: true, aperta: true, contenuto: `<div class="rg-param-grid">\n${campo('cellWidthMm')}\n${campo('cellHeightMm')}\n${campo('rowOverlapPct')}\n</div>` }),
      sezione({
        indice: 4, titolo: 'Colori', id: 'colori', apribile: true, aperta: true,
        contenuto: `<p class="rg-field__help">Nell’ordine di cucitura. La base riempie tutto; la percentuale degli altri è sui punti della forma.</p>
  <ul class="rg-color-map rc-colori" id="colori"></ul>
  <div class="rg-param-grid">
    <div class="rg-cluster rg-param-grid__wide"><button id="aggiungiBtn" class="rg-button rg-button--outline rg-button--small" type="button">Aggiungi un colore</button></div>
    ${campo('colorOverlapPct')}
  </div>`,
      }),
      sezione({
        indice: 5, titolo: 'Distribuzione', id: 'distribuzione', apribile: true, aperta: true,
        contenuto: `<div class="rg-param-grid">
    <div class="rg-segmented rg-param-grid__wide" id="sparsi" role="group" aria-label="Come si distribuiscono i colori">${SPARSI.map(([v, l]) => `<button type="button" class="rg-segmented__item" data-sparsi="${v}" aria-pressed="false">${l}</button>`).join('')}</div>
    ${campo('clusterPct')}
    ${campo('clusterMm')}
    ${campo('seed')}
    <div class="rg-cluster rg-param-grid__wide"><button id="varianteBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Un’altra variante</button></div>
  </div>`,
      }),
      sezione({
        indice: 6, titolo: 'Passaggi e macchina', id: 'passaggi', apribile: true, aperta: false,
        contenuto: `<div class="rg-param-grid">
    <label class="rg-choice rg-param-grid__wide"><input type="checkbox" id="c-noVisible"><span>${esc(T('noVisible').etichetta)}</span></label>
    <p class="rg-field__help rg-param-grid__wide">${esc(T('noVisible').aiuto ?? '')}</p>
    ${campo('zoneMm')}
    ${campo('maxTravelMm')}
    ${campo('maxStitchMm')}
    ${campo('travelStitchMm')}
  </div>`,
      }),
      sezioneProgetto({ indice: 7 }),
    ],
    anteprima: {
      ricalcolaDaSolo: { acceso: true, aiuto: 'Con tantissimi punti conviene spegnerla e premere Genera.' },
      genera: true, simula: true, inviaStilista: true, esportaSpenti: true,
    },
  });
  attivaCampiNumero(root);
  const $ = <E extends HTMLElement = HTMLElement>(id: string): E => root.querySelector<E>('#' + id)!;
  const stato = (s: string): void => { $('status').textContent = s; };
  $('progettoStatus').textContent = 'Un SVG o un DST usciti da qui tornano com’erano: colori, disegno e ritocchi.';
  const voce = (s: Strumento, nome: string, tasto: string): string => `<button type="button" class="rg-segmented__item" data-usa="${s}" title="${nome} (${tasto})" aria-pressed="false">${nome}</button>`;
  $('canvas').insertAdjacentHTML('beforebegin', `<div class="rg-toolbar rc-barra" role="group" aria-label="Ritocco a mano">
        <div class="rg-cluster">
          <div class="rg-segmented" role="group" aria-label="Strumento">${voce('sposta', 'Sposta', 'H')}${voce('pennello', 'Pennello', 'B')}${voce('gomma', 'Gomma', 'E')}</div>
          <div class="rc-barra__gruppo" data-per="pennello"><span class="rg-label">Colore</span><div class="rg-segmented rc-tinte" id="tinte" role="group" aria-label="Colore del pennello"></div></div>
          <div class="rc-barra__gruppo" data-per="pennello"><label class="rg-label" for="puntoPennello">Punto</label><select class="rg-select" id="puntoPennello">${opzioniPunto('cross')}</select></div>
          <div class="rc-barra__gruppo" data-per="pennello gomma"><span class="rg-label">Grandezza</span><div class="rg-segmented" id="grandezze" role="group" aria-label="Grandezza, in punti">${[1, 2, 4, 8].map((v) => `<button type="button" class="rg-segmented__item" data-grande="${v}" aria-pressed="false">${v}</button>`).join('')}</div></div>
          <div class="rc-barra__gruppo" data-per="pennello"><label class="rg-choice" title="Il punto si aggiunge sopra quello che c’è, invece di prenderne il posto"><input type="checkbox" id="aggiungiSopra"><span>Aggiungi sopra</span></label></div>
        </div>
        <div class="rg-action-group">
          <button type="button" id="annullaBtn" class="rg-button rg-button--ghost rg-button--small" title="Annulla (Ctrl+Z)">Annulla</button>
          <button type="button" id="rifaiBtn" class="rg-button rg-button--ghost rg-button--small" title="Rifai (Ctrl+Y)">Rifai</button>
          <button type="button" id="senzaRitocchiBtn" class="rg-button rg-button--ghost rg-button--small">Togli i ritocchi</button>
        </div>
      </div>`);

  // ---------------------------------------------------------------- lo stato
  const par: ParametriRiempimento = { ...PARAMETRI_RIEMPIMENTO };
  /** La base è sempre la prima: si cuce prima di tutti. */
  let colori: ColoreCroce[] = copiaColori(COLORI_DI_PARTENZA);
  let ritocchi: Ritocchi = new Map();
  /** La griglia su cui sono stati fatti i ritocchi: cambiando i riquadri si riportano da qui, senza perdere precisione ogni volta. */
  let origine: { campo: Campo; ritocchi: Ritocchi; larga: number } | null = null;
  let indietro: Ritocchi[] = [], avanti: Ritocchi[] = [];
  let imported: ImportResult | null = null;
  let ruoli: RuoliCroce = {};
  let nomeFile = '';
  let tipoFile: 'svg' | 'dxf' = 'svg';
  let svgStilista: string | null = null;
  let esito: EsitoRiempimento | null = null;
  let vecchio = true;
  let adattaDopo = true;
  let strumento: Strumento = 'sposta';
  const pennello = { colore: 1, punto: 'cross' as Stitch, grande: 1, sopra: false };

  const contorni = (): Contour[] => (imported ? contorniChiusi(applyRealWidth(imported, par.realWidthMm)) : []);
  const larga = (): number => (imported ? measureContours(contorni()).widthMm : 0);
  const lavoro = (): LavoroCroce => ({ contorni: contorni(), ruoli, colori, base: 0, ritocchi, params: { ...par } });

  // ---------------------------------------------------------------- il pennello: prima di pan e zoom, che prendono lo stesso gesto
  const canvas = $('canvas');
  let dipinge = false, ultima: Mm | null = null, fotogramma = 0;
  const inMm = (e: PointerEvent): Mm | null => {
    const m = $('layer').querySelector('svg')?.getScreenCTM();
    if (!m || !esito) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x - esito.campo.x0, y: p.y - esito.campo.y0 };
  };
  const cellaIn = (p: Mm): { r: number; c: number } => { const g = esito!.campo.grid; return { r: Math.round((p.y - g.cellH / 2) / rowPitch(g)), c: Math.floor(p.x / g.cellW) }; };
  function tocca(p: Mm): void {
    const { grid, mask } = esito!.campo, strati = esito!.strati, { r, c } = cellaIn(p);
    for (const q of brushArea(grid, r, c, pennello.grande)) {
      const i = q.r * grid.cols + q.c;
      if (mask && !mask[i]) continue;
      const nuovo: CellMark = { stitch: pennello.punto, color: pennello.colore };
      const punti = strumento === 'gomma' || pennello.colore === 0 ? []
        : pennello.sopra ? [...puntiIn(strati, i).filter((m) => m.color !== nuovo.color), nuovo].sort((a, b) => a.color - b.color) : [nuovo];
      ritocchi.set(chiave(q.r, q.c), punti);
      for (const st of strati) st.delete(i);
      for (const m of punti) strati[m.color].set(i, m);
    }
  }
  /** Da una posizione all'altra senza buchi, anche muovendo veloce. */
  function striscia(a: Mm, b: Mm): void {
    const g = esito!.campo.grid, passi = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (Math.min(g.cellW, rowPitch(g)) / 2)));
    for (let k = 1; k <= passi; k++) tocca({ x: a.x + ((b.x - a.x) * k) / passi, y: a.y + ((b.y - a.y) * k) / passi });
  }
  function mostraRiquadro(e: PointerEvent | null): void {
    const el = $('layer').querySelector('#pennello');
    if (!el || !esito) return;
    const g = esito.campo.grid, p = e && strumento !== 'sposta' ? inMm(e) : null, q = p ? brushArea(g, cellaIn(p).r, cellaIn(p).c, pennello.grande) : [];
    if (!q.length) { el.setAttribute('d', ''); return; }
    const a = q[0], z = q[q.length - 1], x = esito.campo.x0 + a.c * g.cellW, y = esito.campo.y0 + a.r * rowPitch(g);
    el.setAttribute('d', `M${x} ${y}h${(z.c - a.c + 1) * g.cellW}v${(z.r - a.r) * rowPitch(g) + g.cellH}H${x}Z`);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (strumento === 'sposta' || e.button !== 0) return;
    e.stopImmediatePropagation();
    const p = inMm(e);
    if (!p) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    indietro.push(new Map(ritocchi));
    if (indietro.length > 60) indietro.shift();
    avanti = [];
    dipinge = true; ultima = p;
    tocca(p);
    ridisegnaPresto();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (strumento === 'sposta') return;
    const p = dipinge ? inMm(e) : null;
    if (p && ultima) { striscia(ultima, p); ultima = p; ridisegnaPresto(); }
    mostraRiquadro(e);
  });
  const fineTratto = (): void => {
    if (!dipinge) return;
    dipinge = false; ultima = null;
    segnaOrigine();
    mostraStorico();
    cambiato(0);
  };
  canvas.addEventListener('pointerup', fineTratto);
  canvas.addEventListener('pointercancel', fineTratto);
  canvas.addEventListener('pointerleave', () => mostraRiquadro(null));

  const pz = hookPanZoom(canvas, $('layer'), (z) => { $('zoom').textContent = `zoom ${Math.round(z * 100)}%`; });

  function usa(s: Strumento): void {
    strumento = s;
    canvas.dataset.strumento = s;
    root.querySelectorAll<HTMLElement>('[data-usa]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.usa === s)));
    root.querySelectorAll<HTMLElement>('[data-per]').forEach((b) => { b.hidden = !b.dataset.per!.split(' ').includes(s); });
    if (s !== 'sposta' && sim?.attiva()) disegna();
    mostraRiquadro(null);
    stato(AIUTO[s]);
  }
  root.querySelectorAll<HTMLElement>('[data-usa]').forEach((b) => b.addEventListener('click', () => usa(b.dataset.usa as Strumento)));
  function mostraPennello(): void {
    pennello.colore = Math.min(pennello.colore, colori.length - 1);
    $('tinte').innerHTML = colori.map((c, i) => {
      const nome = i ? `Colore ${i + 1}` : 'Base: toglie i colori sopra';
      return `<button type="button" class="rg-segmented__item" data-tinta="${i}" aria-pressed="${i === pennello.colore}" aria-label="${nome}" title="${nome}"><span class="rg-color-map__swatch" style="--swatch:${c.colore}"></span></button>`;
    }).join('');
    $<HTMLSelectElement>('puntoPennello').value = pennello.punto;
    root.querySelectorAll<HTMLElement>('[data-grande]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.grande) === pennello.grande)));
  }
  $('tinte').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tinta]');
    if (!b) return;
    pennello.colore = Number(b.dataset.tinta);
    pennello.punto = colori[pennello.colore].punto; // il punto di quel colore; poi si può cambiare
    mostraPennello();
  });
  $('puntoPennello').addEventListener('change', () => { pennello.punto = $<HTMLSelectElement>('puntoPennello').value as Stitch; });
  $('grandezze').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-grande]'); if (b) { pennello.grande = Number(b.dataset.grande); mostraPennello(); } });
  $('aggiungiSopra').addEventListener('change', () => { pennello.sopra = $<HTMLInputElement>('aggiungiSopra').checked; });

  function mostraStorico(): void {
    $<HTMLButtonElement>('annullaBtn').disabled = !indietro.length;
    $<HTMLButtonElement>('rifaiBtn').disabled = !avanti.length;
    $<HTMLButtonElement>('senzaRitocchiBtn').disabled = !ritocchi.size;
  }
  function segnaOrigine(): void { origine = ritocchi.size && esito ? { campo: esito.campo, ritocchi: new Map(ritocchi), larga: larga() } : null; }
  function senzaStoria(): void { indietro = []; avanti = []; mostraStorico(); }
  const passo = (da: Ritocchi[], a: Ritocchi[]): void => {
    const r = da.pop();
    if (!r) return;
    a.push(ritocchi);
    ritocchi = r;
    segnaOrigine();
    mostraStorico();
    cambiato(0);
  };
  $('annullaBtn').addEventListener('click', () => passo(indietro, avanti));
  $('rifaiBtn').addEventListener('click', () => passo(avanti, indietro));
  $('senzaRitocchiBtn').addEventListener('click', () => { indietro.push(ritocchi); avanti = []; ritocchi = new Map(); origine = null; mostraStorico(); cambiato(0); });
  const tasti = (e: KeyboardEvent): void => {
    if (!canvas.isConnected) { document.removeEventListener('keydown', tasti); return; } // si è passati a un altro tool della suite
    if ((e.target as HTMLElement).closest?.('input, select, textarea') || dipinge) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k !== 'z' && k !== 'y') return;
      e.preventDefault();
      if (k === 'y' || e.shiftKey) passo(avanti, indietro); else passo(indietro, avanti);
      return;
    }
    const s = e.altKey ? undefined : ({ h: 'sposta', b: 'pennello', e: 'gomma' } as Record<string, Strumento>)[k];
    if (s) usa(s);
  };
  document.addEventListener('keydown', tasti);

  // ---------------------------------------------------------------- calcolo e anteprima
  let sim: ReturnType<typeof collegaSimula> | null = null;
  /** `veloce`: dalle celle, mentre si dipinge; se no il filo vero. */
  function disegna(veloce = false): void {
    if (!esito) return;
    // solo se gira: il clic su Simula può passare di qui (aggiornato) e fermarla la annullerebbe prima di partire
    if (sim?.attiva()) sim.ferma();
    $('layer').innerHTML = tela(esito.campo, contorni(), veloce ? daCelle(esito.campo, esito.strati, colori, 0) : daTracce(esito.tracce));
  }
  function ridisegnaPresto(): void { cancelAnimationFrame(fotogramma); fotogramma = requestAnimationFrame(() => disegna(true)); }

  /** I ritocchi restano dove sono sul pezzo anche se cambiano i riquadri o la misura. */
  function sistemaRitocchi(): void {
    if (!origine || !ritocchi.size) return;
    const nuovo = campoDi(lavoro());
    if (esito && stessoCampo(nuovo, esito.campo)) return;
    const ora = larga();
    ritocchi = stessoCampo(nuovo, origine.campo) ? new Map(origine.ritocchi) : riportaRitocchi(origine.campo, nuovo, origine.ritocchi, origine.larga > 0 && ora > 0 ? ora / origine.larga : 1);
    senzaStoria();
  }
  function arrivato(e: EsitoRiempimento): void {
    esito = e;
    vecchio = false;
    cancelAnimationFrame(fotogramma);
    disegna();
    if (adattaDopo) { adattaDopo = false; pz.fit(); }
    for (const id of ['exportBtn', 'exportDstBtn']) $<HTMLButtonElement>(id).disabled = !e.tracce.length;
    const r = refertoDaStrati(e.tracce), salti = `${e.salti} ${e.salti === 1 ? 'salto' : 'salti'} col taglio`;
    $('misure').textContent = `${r.punti.toLocaleString('it-IT')} punti · ${n1(r.lunghezzaCucitaM)} m · ${e.salti} salti · ${r.aghi} aghi`;
    stato([`${e.celle.toLocaleString('it-IT')} riquadri`, ...(ritocchi.size ? [`${ritocchi.size} ritoccati a mano`] : []),
      par.noVisible ? `nessun passaggio in vista, ${salti}` : `${n1(e.inVistaMm / 1000)} m di passaggi sulle V, ${salti}`, ...e.avvisi].join(' · '));
    mostraQuanti();
  }
  let operaio: Worker | null = null, giro = 0, attesa = 0;
  function fermaCalcolo(): void { window.clearTimeout(attesa); giro++; operaio?.terminate(); operaio = null; }
  function genera(): void {
    fermaCalcolo(); // un calcolo già superato si butta: con tanti punti dura secondi
    $('genBtn').classList.replace('rg-button--primary', 'rg-button--outline');
    sistemaRitocchi();
    const mio = giro;
    stato('Calcolo…');
    const w = operaio = new Worker(new URL('./calcolo.worker.ts', import.meta.url), { type: 'module' });
    const finito = (): boolean => { w.terminate(); if (operaio === w) operaio = null; return mio === giro && !dipinge; };
    w.onmessage = (ev: MessageEvent) => {
      if (!finito()) return;
      if (ev.data.errore) stato('Errore: ' + ev.data.errore); else arrivato(ev.data.esito as EsitoRiempimento);
    };
    w.onerror = (ev) => { if (finito()) stato('Errore nel calcolo: ' + ev.message); };
    w.postMessage({ lavoro: lavoro() });
  }
  function cambiato(dopo = 150): void {
    vecchio = true;
    fermaCalcolo();
    if ($<HTMLInputElement>('autoCalcolo').checked) { attesa = window.setTimeout(genera, dopo); return; }
    $('genBtn').classList.replace('rg-button--outline', 'rg-button--primary');
    stato('Cambiato: premi Genera.');
  }
  /** Prima di esportare il ricamo è sempre quello che dice il pannello. */
  function aggiornato(): EsitoRiempimento {
    if (vecchio || !esito) { fermaCalcolo(); sistemaRitocchi(); arrivato(costruisci(lavoro())); }
    return esito!;
  }
  $('genBtn').addEventListener('click', genera);
  $('fitBtn').addEventListener('click', () => pz.fit());
  $('autoCalcolo').addEventListener('change', () => { if ($<HTMLInputElement>('autoCalcolo').checked && vecchio) genera(); });

  // ---------------------------------------------------------------- i campi
  const CAMPI = (Object.keys(LIMITI) as Array<keyof typeof LIMITI>).filter((k): k is CampoNum => k !== 'realWidthMm');
  function mostraCampi(): void {
    for (const k of CAMPI) impostaNumero($<HTMLInputElement>(`c-${k}`), par[k]);
    $<HTMLInputElement>('c-noVisible').checked = par.noVisible;
    impostaNumero($<HTMLInputElement>('realWidth'), par.realWidthMm);
    mostraSparsi();
  }
  function mostraSparsi(): void {
    root.querySelectorAll<HTMLElement>('[data-sparsi]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.sparsi) === par.clusterPct)));
    $<HTMLInputElement>('c-clusterMm').disabled = par.clusterPct === 0;
  }
  for (const k of CAMPI) {
    const el = $<HTMLInputElement>(`c-${k}`);
    el.addEventListener('change', () => {
      const v = leggiCampo(el);
      if (Number.isNaN(v)) return;
      par[k] = LIMITI[k].intero ? Math.round(v) : v;
      impostaNumero(el, par[k]);
      if (k === 'clusterPct') mostraSparsi();
      if (k === 'panelWidthMm' || k === 'panelHeightMm') adattaDopo = true;
      cambiato();
    });
  }
  $('sparsi').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-sparsi]');
    if (!b) return;
    par.clusterPct = Number(b.dataset.sparsi);
    impostaNumero($<HTMLInputElement>('c-clusterPct'), par.clusterPct);
    mostraSparsi();
    cambiato();
  });
  $('c-noVisible').addEventListener('change', () => { par.noVisible = $<HTMLInputElement>('c-noVisible').checked; cambiato(); });
  $('varianteBtn').addEventListener('click', () => { par.seed = (par.seed + 1) % 100000; impostaNumero($<HTMLInputElement>('c-seed'), par.seed); cambiato(); });
  $('realWidth').addEventListener('change', () => {
    const v = leggiCampo($<HTMLInputElement>('realWidth'));
    par.realWidthMm = Number.isNaN(v) ? 0 : Math.max(0, v);
    adattaDopo = true;
    mostraFile();
    cambiato();
  });

  // ---------------------------------------------------------------- i colori: una riga per filo, la base per prima
  /** Cambia la lista e, coi posti nuovi, i ritocchi. `posti[i]` = quale colore di prima sta al posto i. */
  function riordina(posti: number[]): void {
    const prima = colori, scelto = posti.indexOf(pennello.colore), posto = (i: number): number => posti.indexOf(i);
    colori = posti.map((i) => prima[i]);
    pennello.colore = scelto >= 0 ? scelto : Math.min(1, colori.length - 1);
    if (ritocchi.size) {
      ritocchi = rinumeraRitocchi(ritocchi, posto);
      if (origine) origine = { ...origine, ritocchi: rinumeraRitocchi(origine.ritocchi, posto) };
    }
    senzaStoria();
    // le celle sullo schermo prendono subito i posti nuovi: si può dipingere anche prima che arrivi il calcolo
    if (esito) { const vecchi = esito.strati; esito = { ...esito, strati: posti.map((i, qui) => new Map([...(vecchi[i] ?? [])].map(([k, m]) => [k, { ...m, color: qui }]))) }; }
    mostraColori();
    cambiato();
  }
  function mostraColori(): void {
    const host = $('colori');
    host.innerHTML = '';
    colori.forEach((col, i) => {
      const base = i === 0, nome = base ? 'della base' : `del colore ${i + 1}`;
      const riga = document.createElement('li');
      riga.className = 'rg-color-map__row rc-colore';
      riga.innerHTML = `<label class="rg-color-map__swatch" style="--swatch:${col.colore}"><input type="color" class="rg-u-visually-hidden" value="${col.colore}" aria-label="Tinta ${nome}"></label>
        <div class="rc-colore__campi">
          <div class="rc-colore__riga">
            <label class="rg-choice" title="Il colore di base riempie tutto e si cuce per primo"><input type="radio" name="rc-base" data-fa="base"${base ? ' checked' : ''}><span>Base</span></label>
            <span class="rc-colore__quanti" id="quanti-${i}" title="I punti che ha davvero"></span>
            <span class="rc-colore__fine rg-cluster">
              <button type="button" class="rg-icon-button" data-fa="su" aria-label="Cuci prima il colore ${i + 1}"${i < 2 ? ' disabled' : ''}>↑</button>
              <button type="button" class="rg-icon-button" data-fa="giu" aria-label="Cuci dopo il colore ${i + 1}"${base || i === colori.length - 1 ? ' disabled' : ''}>↓</button>
              <button type="button" class="rg-icon-button" data-fa="togli" aria-label="Togli il colore ${i + 1}"${base ? ' disabled' : ''}>×</button>
            </span>
          </div>
          <div class="rc-colore__riga">
            ${base ? '' : `<span data-numero-di="quota">${campoNumeroInline({ aria: `Quanti punti ${nome}`, unita: '%', valore: col.quota, passo: 5, min: 0, max: 100, larghezza: '6ch', titolo: 'Percentuale dei punti della forma' })}</span>`}
            <select class="rg-select" data-fa="punto" aria-label="Punto ${nome}">${opzioniPunto(col.punto)}</select>
          </div>
          <div class="rc-colore__riga">
            <span data-numero-di="passate">${campoNumeroInline({ aria: `Passate ${nome}`, unita: 'pass', valore: col.passate, passo: 1, min: 1, max: PASSATE_MAX, larghezza: '5ch', titolo: 'Quante volte si cuce ogni punto' })}</span>
            ${base ? '' : `<label class="rg-choice" title="Si ricama ovunque, anche sopra gli altri colori"><input type="checkbox" data-fa="sopra"${col.sopra ? ' checked' : ''}><span>Sopra tutto</span></label>`}
            <label class="rg-choice" title="Spento non si vede e non si esporta"><input type="checkbox" data-fa="vedi"${col.spento ? '' : ' checked'}><span>Acceso</span></label>
          </div>
        </div>`;
      const q = <E extends HTMLElement = HTMLElement>(s: string): E => riga.querySelector<E>(s)!;
      const altri = colori.map((_, k) => k);
      const tinta = q<HTMLInputElement>('input[type=color]');
      tinta.addEventListener('input', () => { col.colore = tinta.value.toLowerCase(); tinta.parentElement!.style.setProperty('--swatch', col.colore); mostraPennello(); cambiato(); });
      q('[data-fa=base]').addEventListener('change', () => {
        // la base di prima diventa un colore come gli altri: prende la percentuale di quello che ne prende il posto
        colori[0].quota = col.quota;
        col.sopra = false;
        riordina([i, ...altri.filter((k) => k !== i)]);
      });
      const scambia = (altro: number): void => { const p = [...altri]; [p[i], p[altro]] = [p[altro], p[i]]; riordina(p); };
      q('[data-fa=su]').addEventListener('click', () => scambia(i - 1));
      q('[data-fa=giu]').addEventListener('click', () => scambia(i + 1));
      q('[data-fa=togli]').addEventListener('click', () => riordina(altri.filter((k) => k !== i)));
      const punto = q<HTMLSelectElement>('[data-fa=punto]');
      punto.addEventListener('change', () => { col.punto = punto.value as Stitch; if (pennello.colore === i) { pennello.punto = col.punto; mostraPennello(); } cambiato(); });
      const numero = (quale: string, fai: (v: number) => void): void => {
        const el = riga.querySelector<HTMLInputElement>(`[data-numero-di=${quale}] input`);
        el?.addEventListener('change', () => { const v = leggiCampo(el); if (!Number.isNaN(v)) { fai(v); cambiato(); } });
      };
      numero('quota', (v) => { col.quota = v; });
      numero('passate', (v) => { col.passate = Math.max(1, Math.round(v)); });
      riga.querySelector('[data-fa=sopra]')?.addEventListener('change', (e) => { col.sopra = (e.target as HTMLInputElement).checked; cambiato(); });
      q('[data-fa=vedi]').addEventListener('change', (e) => { if ((e.target as HTMLInputElement).checked) delete col.spento; else col.spento = true; cambiato(); });
      host.appendChild(riga);
    });
    $<HTMLButtonElement>('aggiungiBtn').disabled = colori.length >= COLORI_MAX;
    mostraPennello();
    mostraQuanti();
  }
  /** Quanti punti ha davvero ogni colore: coi ritocchi, o se non c'era posto, non è la percentuale chiesta. */
  function mostraQuanti(): void {
    if (!esito) return;
    const { celle, strati } = esito;
    colori.forEach((_, i) => {
      const el = root.querySelector(`#quanti-${i}`), n = strati[i]?.size ?? 0;
      if (el) el.textContent = i ? `${n1(celle ? (100 * n) / celle : 0)}% · ${n.toLocaleString('it-IT')}` : `tutto · ${celle.toLocaleString('it-IT')}`;
    });
  }
  $('aggiungiBtn').addEventListener('click', () => {
    if (colori.length >= COLORI_MAX) return;
    const tinta = TINTE.find((t) => !colori.some((c) => c.colore === t)) ?? TINTE[colori.length % TINTE.length];
    colori.push({ colore: tinta, quota: 10, punto: colori[colori.length - 1].punto, passate: 1, sopra: false });
    esito?.strati.push(new Map());
    mostraColori();
    cambiato();
  });

  // ---------------------------------------------------------------- colori del disegno → ruoli (R12)
  function mostraRuoli(): void {
    const host = $('ruoli'), tutti = imported?.contours.map((c) => c.color) ?? [];
    host.innerHTML = '';
    for (const colore of new Set(tutti)) {
      const nessuno = colore === 'none', quanti = tutti.filter((c) => c === colore).length;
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
      meta.textContent = quanti === 1 ? '1 contorno' : `${quanti} contorni`;
      codice.appendChild(meta);
      const sel = document.createElement('select');
      sel.className = 'rg-select rg-color-map__target';
      sel.setAttribute('aria-label', `Ruolo per ${nessuno ? 'i contorni senza colore' : colore}`);
      for (const [r, nome] of RUOLI) { const o = document.createElement('option'); o.value = r; o.textContent = nome; o.selected = (ruoli[colore] ?? '') === r; sel.appendChild(o); }
      sel.addEventListener('change', () => { ruoli = { ...ruoli, [colore]: sel.value as ShapeRole | '' }; adattaDopo = true; mostraNota(); cambiato(); });
      riga.append(campione, codice, sel);
      host.appendChild(riga);
    }
    if (!tutti.length) host.innerHTML = '<li><p class="rg-color-map__empty">Nessun cartamodello: si riempie il pannello qui sotto.</p></li>';
    mostraNota();
  }
  function mostraNota(): void {
    const c = contorni(), conRuolo = (r: ShapeRole): boolean => c.some((x) => x.closed && ruoli[x.color] === r);
    const perimetro = conRuolo('outline');
    const frasi = [perimetro ? 'Si riempie il perimetro del disegno: le misure del pannello non contano.' : conRuolo('void') ? 'Nessun perimetro: si riempie il pannello, centrato sul disegno, meno le aree vuote.' : 'Si riempie il pannello.'];
    if (conRuolo('relief')) frasi.push('Nell’area di scarico ogni punto si cuce una volta sola.');
    if (c.some((x) => ruoli[x.color] && !x.closed)) frasi.push('Attenzione: c’è un contorno aperto, quello non conta.');
    $('notaArea').textContent = frasi.join(' ');
    for (const k of ['panelWidthMm', 'panelHeightMm']) $<HTMLInputElement>(`c-${k}`).disabled = perimetro;
  }
  function mostraFile(): void {
    if (!imported) { $('fileStatus').textContent = 'Nessun file: si riempie il pannello a misure.'; return; }
    const m = measureContours(contorni());
    const dubbio = imported.method === 'dpi' && !par.realWidthMm ? ' · misura stimata: scrivi la larghezza reale' : '';
    $('fileStatus').textContent = `${nomeFile || 'Cartamodello'}: ${n1(m.widthMm)} × ${n1(m.heightMm)} mm · ${imported.contours.length} contorni${dubbio}`;
  }

  // ---------------------------------------------------------------- i file
  function caricaDisegno(r: ImportResult | null, nome: string, nuoviRuoli?: RuoliCroce, nuoviRitocchi: Ritocchi = new Map()): void {
    imported = r;
    ruoli = nuoviRuoli ?? autoRoles(contorni());
    nomeFile = nome;
    adattaDopo = true;
    esito = null;
    ritocchi = nuoviRitocchi;
    origine = ritocchi.size ? { campo: campoDi(lavoro()), ritocchi: new Map(ritocchi), larga: larga() } : null;
    senzaStoria();
    mostraFile();
    mostraRuoli();
    vecchio = true;
    genera();
  }
  /** Rimette un progetto uscito da qui: parametri, colori, ruoli, disegno e ritocchi. */
  function riapri(meta: Record<string, unknown>, nome: string): boolean {
    const p = leggiProgetto(meta);
    if (!p) return false;
    Object.assign(par, p.params);
    // qui la base sta sempre per prima
    const posti = [p.base, ...p.colori.map((_, i) => i).filter((i) => i !== p.base)];
    colori = posti.map((i) => p.colori[i]);
    if (p.contorni.length) {
      imported = importResultFromContours(p.contorni);
      const frame = (meta.sorgente as { frame?: ImportResult['frame'] } | undefined)?.frame;
      if (frame) imported.frame = frame;
      // il disegno nel file è già alla misura reale
      par.realWidthMm = par.realWidthMm > 0 ? imported.widthMm : 0;
    } else if (!svgStilista) imported = null;
    esito = null;
    mostraCampi();
    mostraColori();
    caricaDisegno(imported, nome, p.ruoli, rinumeraRitocchi(p.ritocchi, (i) => posti.indexOf(i)));
    return true;
  }
  const senzaEstensione = (s: string): string => s.replace(/\.[^.]+$/, '');
  $('fileInput').addEventListener('change', async () => {
    const inp = $<HTMLInputElement>('fileInput'), f = inp.files?.[0];
    if (!f) return;
    inp.value = '';
    try {
      const testo = await f.text(), dxf = /\.dxf$/i.test(f.name);
      svgStilista = null;
      const meta = dxf ? null : readProjectMetadata(testo);
      if (meta && riapri(meta, senzaEstensione(f.name))) return;
      const r = dxf ? parseDxfToContours(testo) : parseSvgToContours(testo);
      if (!r.contours.length) { $('fileStatus').textContent = `${f.name}: nessun contorno trovato.`; return; }
      tipoFile = dxf ? 'dxf' : 'svg';
      caricaDisegno(r, senzaEstensione(f.name));
    } catch (e) { $('fileStatus').textContent = 'Errore import: ' + (e as Error).message; console.error(e); }
  });
  $('progettoInput').addEventListener('change', async () => {
    const inp = $<HTMLInputElement>('progettoInput'), f = inp.files?.[0];
    if (!f) return;
    inp.value = '';
    svgStilista = null;
    const meta = /\.dst$/i.test(f.name) ? readDstMetadata(new Uint8Array(await f.arrayBuffer())) : readProjectMetadata(await f.text());
    $('progettoStatus').textContent = meta && riapri(meta, senzaEstensione(f.name)) ? `Aperto «${f.name}».` : `«${f.name}» non è un progetto di questo tool (un SVG o un DST usciti da qui).`;
  });
  $('demoBtn').addEventListener('click', () => { const d = sampleContours(); svgStilista = null; par.realWidthMm = 0; mostraCampi(); caricaDisegno(importResultFromContours(d.contorni), 'demo', d.ruoli); });
  $('togliBtn').addEventListener('click', () => { svgStilista = null; caricaDisegno(null, ''); });

  // ---------------------------------------------------------------- export
  const nomeBase = (): string => (nomeFile && nomeFile !== 'demo' ? `${nomeFile}-riempimento-croce` : 'riempimento-croce');
  const fattore = (): number => (imported && par.realWidthMm > 0 && imported.widthMm > 0 ? par.realWidthMm / imported.widthMm : 1);
  function metadati(e: EsitoRiempimento): Record<string, unknown> {
    const l = lavoro(), m = measureContours(l.contorni), r = fattore();
    const frame = imported?.frame ? { ...imported.frame, scaleX: imported.frame.scaleX * r, scaleY: imported.frame.scaleY * r } : undefined;
    return conBusta({ ...progetto(l), rgProject: 'riempimento-croce' }, {
      strati: e.tracce,
      sorgente: imported ? { tipo: tipoFile, nome: nomeFile || undefined, larghezzaMm: m.widthMm, altezzaMm: m.heightMm, ...(frame ? { frame } : {}) } : undefined,
      misure: refertoDaStrati(e.tracce),
    });
  }
  function costruisciDst(): Uint8Array {
    const e = aggiornato();
    return dstFromExportLayers(e.tracce, { label: (nomeFile || 'RIEMPIMENTO').toUpperCase().slice(0, 16), metadata: metadati(e) });
  }
  $('exportBtn').addEventListener('click', async () => {
    const e = aggiornato(), metadata = metadati(e), g = e.campo.grid;
    const svg = imported?.frame
      ? buildSvgInSourceFrame(e.tracce, { frame: imported.frame, realWidthFactor: fattore(), metadata })
      : buildSvg(e.tracce, { bounds: { minX: e.campo.x0, minY: e.campo.y0, maxX: e.campo.x0 + g.cols * g.cellW, maxY: e.campo.y0 + (g.rows - 1) * rowPitch(g) + g.cellH }, marginMm: MARGINE_MM, metadata });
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
    dati: () => { const e = aggiornato(); usa('sposta'); return e.tracce.length ? datiDaStrati(e.tracce) : null; },
    ripristina: () => disegna(),
  });
  const aggancio: AggancioStilista = {
    tool: 'riempimento-croce',
    riapri: (meta) => riapri(meta, nomeFile),
    carica(svg, nome) {
      svgStilista = svg;
      // l'SVG dichiara le sue misure: una larghezza reale lo riscalerebbe e il ritorno non cadrebbe più al suo posto
      par.realWidthMm = 0;
      impostaNumero($<HTMLInputElement>('realWidth'), 0);
      tipoFile = 'svg';
      caricaDisegno(parseSvgToContours(svg), senzaEstensione(nome));
    },
    ruoli(fori) {
      ruoli = {};
      for (const c of imported?.contours ?? []) ruoli[c.color] = c.color === fori ? 'void' : 'outline';
      mostraRuoli();
      vecchio = true;
      genera();
    },
    sorgente: () => svgStilista,
    strati: () => stratiCuciti(aggiornato().tracce, { stessoFilo: true }),
    dst: () => ({ bytes: costruisciDst(), nome: nomeBase(), aghi: aghiDegliStrati(stratiCuciti(aggiornato().tracce, { stessoFilo: true }), 1) }),
    stato,
  };

  // ---------------------------------------------------------------- i preset: il riempimento (parametri e colori), non il pezzo
  interface Preset { params: Partial<ParametriRiempimento>; colori: ColoreCroce[] }
  const leggiPreset = (): Record<string, Preset> => { try { return JSON.parse(localStorage.getItem(CHIAVE_PRESET) ?? '{}') as Record<string, Preset>; } catch { return {}; } };
  const scriviPreset = (o: Record<string, Preset>): void => { try { localStorage.setItem(CHIAVE_PRESET, JSON.stringify(o)); } catch { stato('Preset non salvato: archivio del browser non disponibile.'); } };
  const elencaPreset = (): void => {
    const nomi = Object.keys(leggiPreset());
    $('presetLista').innerHTML = nomi.length ? nomi.map((n) => `<option>${esc(n)}</option>`).join('') : '<option value="">(nessuno)</option>';
  };
  const presetDiAdesso = (): Preset => {
    const params: Partial<ParametriRiempimento> = { ...par };
    for (const k of DEL_PEZZO) delete params[k];
    return { params, colori: copiaColori(colori) };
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
    const letto = p && leggiProgetto({ rgProject: 'riempimento-croce', params: { ...par, ...p.params }, colori: p.colori });
    if (!letto) return;
    Object.assign(par, letto.params, Object.fromEntries(DEL_PEZZO.map((k) => [k, par[k]])));
    colori = letto.colori;
    // i ritocchi erano fatti coi colori di prima
    ritocchi = new Map(); origine = null; esito = null;
    senzaStoria();
    mostraCampi();
    mostraColori();
    vecchio = true;
    genera();
  });
  $('presetElimina').addEventListener('click', () => { const o = leggiPreset(); delete o[$<HTMLSelectElement>('presetLista').value]; scriviPreset(o); elencaPreset(); });
  $('presetEsporta').addEventListener('click', async () => {
    const nome = $<HTMLSelectElement>('presetLista').value || 'corrente', file = `preset-riempimento-croce-${nome}.json`;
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
  mostraColori();
  mostraRuoli();
  mostraStorico();
  elencaPreset();
  usa('sposta');
  genera();
  collegaStilista(aggancio, { prendi: $('fromStilista'), invia: $('toStilistaBtn') });
}

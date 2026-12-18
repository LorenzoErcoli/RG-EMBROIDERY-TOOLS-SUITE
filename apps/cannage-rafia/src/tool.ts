import '@rg/ui/rg.css';
import './cannage.css';
import { parseImportedBoundarySource, type ImportScaleMode, type PatternConfig } from '@rg/pattern-grammar';
import { buildSvg, conBusta, dstFromExportLayers, DST_FILE, readProjectMetadata, readDstMetadata } from '@rg/core';
import { topbar } from '@rg/ui/tools';
import { hookPanZoom } from '@rg/ui/panzoom';
import { montaSimulatore, type Simulatore } from '@rg/ui/simulatore';
import { saveTextFile, saveBinaryFile, saveOutcomeMessage } from '@rg/ui/save';
import { collegaStilista, prendiSelezioneStilista, stratiCuciti, type AggancioStilista } from '@rg/ui/stilista';
// La libreria dei pattern è quella del Generatore pattern, letta dal suo file (come fa Pattern a zone):
// un preset pubblicato lì è subito disponibile per le basi, senza un doppione da tenere allineato. Accanto ci sono
// i preset salvati lì su questo browser e quelli caricati da un file: vedi pattern-basi.ts.
import sharedPresetsRaw from '../../pattern-grammar/src/presets.shared.json?raw';
import { PARAMETRI_DAVANTI, type Punto } from './linee';
import { PARAMETRI_STOP } from './stop';
import { PARAMETRI_CORNICE } from './cornice';
import { PARAMETRI_BORDATURA, stessoLato, type LatoContorno, type Passaggio } from './bordatura';
import { coloreStop, siglaStop, stratiProgramma, type Stop } from './programma';
// Il programma a stop (la sequenza che costruisce gli strati) sta in motore.ts, senza DOM: qui lo si chiama.
import {
  programmaCannage, nuovaMemoria, passaggioDi, NOMI_STOP, conRuolo as conRuoloDi,
  sagomaBordo as sagomaBordoDi, latiContorno as latiContornoDi, sceltaDi as sceltaDiDi,
  type IngressoCannage, type ParamsCannage, type Ruolo,
} from './motore';
import { AGGIUNTO, conPrefisso, leggiPreset, LOCALE, nomePattern, PRESET_LOCALI_KEY, riapriBasi, salvaBasi, type Libreria } from './pattern-basi';
import { contaRombi } from './curvo';
import { contornoDaZone, lineeDaModello, zoneDaModello, type LetturaReticolo, type LineaAperta, type Zona } from './reticolo';
import {
  BASI_FIELDS, BASI_PREDEFINITE, BASI_VALORI, PROGRAMMA_VALORI, BORDATURA_FIELDS, CORNICE_FIELDS, LINEE_FIELDS, PRESET_LINEE, PROGRAMMA_FIELDS, SCALE_MODES, STOP_FIELDS,
  valoriCorniceDa, valoriDa, type Field, type Valori,
} from './fields';
import { barraAnteprima, barraStato, campoNumero, sezioneSorgente, attivaCampiNumero, leggiCampo } from '@rg/ui/anatomia';

const RUOLI: [Ruolo, string][] = [
  ['', '— (ignora)'],
  ['pattern1', 'Pattern 1 — griglia e linee seguono questi rombi'],
  ['pattern2', 'Pattern 2'],
  ['scarico', 'Area di scarico (meno passate)'],
  ['vuoto', 'Area vuota (non ricamare)'],
  ['contorno', 'Contorno del pezzo (bordo, griglia e termogarze)'],
  ['bordaturaDoppia', 'Bordatura doppia — la linea è il lato esterno'],
  ['bordaturaSingola', 'Bordatura singola — la linea è il lato esterno'],
];

const PRESETS: Record<string, PatternConfig> = (() => {
  try { return JSON.parse(sharedPresetsRaw) as Record<string, PatternConfig>; } catch { return {}; }
})();

/** I preset salvati nel Generatore pattern su questo browser. */
const presetLocali = (): Libreria => { try { return leggiPreset(localStorage.getItem(PRESET_LOCALI_KEY)); } catch { return {}; } };

/** Tetto al disegno incorporato nei metadati, come in Pattern a zone: oltre, il file porta i soli parametri. */
const MAX_DRAWING_KB = 256;

/** Monta il tool "Cannage rafia" dentro `root`. `backHref` = ritorno alla home suite. */
export function mountCannageRafia(root: HTMLElement, opts: { backHref?: string } = {}): void {
  root.innerHTML = `
  ${topbar('Cannage rafia', opts.backHref)}
  <div class="rg-workspace cannage-workspace">
    <aside class="rg-workspace__panel" id="panel"></aside>
    <div class="rg-workspace__stage">
      ${barraAnteprima({ simula: true, inviaStilista: true })}
      <div class="rg-workspace__canvas" id="canvas">
        <div class="rg-workspace__layer" id="layer" style="--rg-zoom:1;--rg-pan-x:0px;--rg-pan-y:0px"></div>
      </div>
      <div id="simControlli" class="sim-controlli" hidden></div>
      ${barraStato({ messaggio: 'Carica il disegno a zone (SVG o DXF).' })}
    </div>
  </div>`;
  attivaCampiNumero(root);

  const $ = (id: string) => root.querySelector<HTMLElement>('#' + id)!;
  const cfg: Valori = valoriDa(PARAMETRI_DAVANTI);
  const cfgStop: Valori = { ...PARAMETRI_STOP };
  const cfgBasi: Valori = { ...BASI_VALORI };
  const cfgCornice: Valori = valoriCorniceDa(PARAMETRI_CORNICE);
  /** Il vincolo globale: il punto minimo di tutto il programma (Lorenzo, 16/09). */
  const cfgProgramma: Valori = { ...PROGRAMMA_VALORI };
  /** La bordatura, stop 7-10 (Lorenzo, 16/09): i valori del DST M1424. */
  const cfgBordatura: Valori = { ...PARAMETRI_BORDATURA };
  /**
   * I lati da bordare scelti in anteprima, per il loro punto di mezzo (così si ritrovano anche quando il
   * contorno si ricalcola), ognuno col suo passaggio. `scegliLati` = il clic sull'anteprima prende un lato.
   */
  let latiScelti: (Punto & { passaggio: Passaggio })[] = [];
  let scegliLati = false;
  const primoPreset = Object.keys(PRESETS)[0] ?? '';
  /** I preset Locali del Generatore, e quelli arrivati da un file o da un progetto riaperto (che viaggiano nel progetto). */
  let locali = presetLocali();
  let aggiunti: Libreria = {};
  const libreria = (): Libreria => ({ ...PRESETS, ...conPrefisso(LOCALE, locali), ...aggiunti });
  const basi = {
    p1: BASI_PREDEFINITE.p1 in PRESETS ? BASI_PREDEFINITE.p1 : primoPreset,
    p2: BASI_PREDEFINITE.p2 in PRESETS ? BASI_PREDEFINITE.p2 : primoPreset,
  };
  const ruoli: Record<string, Ruolo> = {};
  const visibili: Record<number, boolean> = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true };
  const importa = { scaleMode: 'illustrator-72dpi', paintPriority: 'fill', customW: 100, customH: 100 };
  let source: { text: string; name: string } | null = null;
  let misuraMm: { w: number; h: number } | null = null; // misura reale del disegno caricato (K2)
  let zone: Zona[] = [];
  /** I tracciati aperti del disegno: servono solo alla bordatura. */
  let linee: LineaAperta[] = [];
  /** Rombi interi per tinta: si misurano una volta al caricamento, non a ogni ridisegno della mappa. */
  let tinte: { color: string; zone: number; linee: number; rombi: number }[] = [];
  let lettura: LetturaReticolo | null = null;
  let avviso = '';
  let stop: Stop[] = [];
  /**
   * Le basi sono lo stop che costa (qualche decimo di secondo su un pezzo intero): si rifanno solo se
   * cambiano disegno, tinta, pattern o scarico — non quando si tocca un parametro delle linee.
   */
  const memoria = nuovaMemoria();
  let zoneStatusText = 'Nessun disegno caricato.';
  /** Il simulatore (lo stesso del Pettine): al posto dell'anteprima, il DST che si cuce sullo schermo. */
  let simulando = false;
  let simulatore: Simulatore | null = null;
  let drawingNote = '';

  const pz = hookPanZoom($('canvas'), $('layer'), (z) => { $('zoom').textContent = `zoom ${Math.round(z * 100)}%`; });
  const fmt = (v: number) => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });
  /** L'ingresso del motore: il disegno letto e le scelte a mano (ruoli, basi, lati). */
  const ingresso = (): IngressoCannage => ({ zone, linee, ruoli, basi, presets: libreria(), latiScelti });
  /** Le sei chiavi che il file di progetto salva. */
  const parametri = (): ParamsCannage => ({ params: cfg, stop: cfgStop, basiParams: cfgBasi, cornice: cfgCornice, programma: cfgProgramma, bordatura: cfgBordatura });
  const conRuolo = (r: Ruolo) => conRuoloDi(ruoli, r);
  const sagomaBordo = () => sagomaBordoDi(ingresso(), memoria);
  /** I lati del contorno che si possono scegliere in anteprima: quelli della linea che segue il bordo. */
  const latiContorno = (): LatoContorno[] => latiContornoDi(ingresso(), memoria);
  const sceltaDi = (l: LatoContorno): Passaggio | null => sceltaDiDi(ingresso(), l);

  // ---- un campo, reso coi componenti DS; il valore mostrato è SEMPRE quello della config corrente ----
  function fieldEl(f: Field, store: Valori, onChange: () => void, prefisso = ''): HTMLElement {
    if (f.kind === 'check') {
      const lab = document.createElement('label');
      lab.className = 'rg-choice rg-param-grid__wide';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.id = 'f-' + prefisso + f.name;
      inp.checked = Boolean(store[f.name]);
      inp.addEventListener('change', () => { store[f.name] = inp.checked; onChange(); });
      lab.append(inp, document.createTextNode(' ' + f.label));
      if (f.help) {
        const aiuto = document.createElement('small');
        aiuto.className = 'rg-field__help cannage-aiuto';
        aiuto.id = inp.id + '-aiuto';
        aiuto.textContent = f.help;
        inp.setAttribute('aria-describedby', aiuto.id);
        const wrap = document.createElement('div');
        wrap.className = 'rg-param-grid__wide';
        wrap.append(lab, aiuto);
        return wrap;
      }
      return lab;
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = campoNumero({
      id: 'f-' + prefisso + f.name, etichetta: f.label, unita: f.unit ?? '', valore: Number(store[f.name]),
      passo: f.step, min: f.min, aiuto: f.help,
    });
    const lab = tpl.content.firstElementChild as HTMLElement;
    const inp = lab.querySelector('input')!;
    inp.addEventListener('change', () => {
      const v = leggiCampo(inp);
      if (Number.isNaN(v)) return;
      store[f.name] = v;
      onChange();
    });
    return lab;
  }

  function headSection(index: string, title: string): HTMLElement {
    const sec = document.createElement('section');
    sec.className = 'rg-param-section';
    sec.innerHTML = `<div class="rg-param-section__header"><span class="rg-param-section__index">${index}</span><h3 class="rg-param-section__title">${title}</h3></div>`;
    return sec;
  }

  function accordionSection(index: string, title: string, body: HTMLElement, open: boolean, chiave: string): HTMLDetailsElement {
    const det = document.createElement('details');
    det.className = 'rg-param-section rg-disclosure';
    det.dataset.sezione = chiave;
    det.open = open;
    const sum = document.createElement('summary');
    sum.className = 'rg-param-section__header rg-disclosure__trigger';
    sum.innerHTML = `<span class="rg-param-section__index">${index}</span><span class="rg-param-section__title">${title}</span>`;
    det.append(sum, body);
    return det;
  }

  // ---- 01 Cartamodello: la sezione comune (carica, «Apri progetto o DST…», Stilista); qui in più la scala ----
  function sezioneCartamodello(): string {
    return sezioneSorgente({
      tipo: 'cartamodello', accetta: '.svg,.dxf', etichettaCarica: 'Carica SVG o DXF a zone…', statoIniziale: zoneStatusText,
      larghezzaReale: false, stilista: true, extra: scalaImport(),
    });
  }

  function scalaImport(): string {
    return `
      <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">Scala del file importato</span>
        <select id="scaleMode" class="rg-select">${SCALE_MODES.map(([v, l]) => `<option value="${v}"${v === importa.scaleMode ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">La zona è definita da</span>
        <select id="paintPriority" class="rg-select">
          <option value="fill"${importa.paintPriority === 'fill' ? ' selected' : ''}>Riempimento (zone piene)</option>
          <option value="stroke"${importa.paintPriority === 'stroke' ? ' selected' : ''}>Tratto (contorni)</option>
        </select></label>
      ${campoNumero({ id: 'customW', etichetta: 'Larghezza import', unita: 'mm', valore: importa.customW, passo: 0.1, min: 0.001 })}
      ${campoNumero({ id: 'customH', etichetta: 'Altezza import', unita: 'mm', valore: importa.customH, passo: 0.1, min: 0.001 })}`;
  }

  // ---- 02 Colori e ruoli ----
  function coloriGrid(): HTMLElement {
    const box = document.createElement('div');
    box.innerHTML = `<ul class="rg-color-map" id="zoneColors"></ul>
      <p class="rg-field__help" id="retStatus" role="status"></p>`;
    return box;
  }

  function renderColorMap() {
    const ul = root.querySelector<HTMLElement>('#zoneColors');
    if (!ul) return;
    ul.innerHTML = '';
    if (!zone.length) {
      ul.innerHTML = '<li><p class="rg-color-map__empty">Nessun disegno caricato: qui compariranno le tinte trovate.</p></li>';
      return;
    }
    for (const t of tinte) {
      const row = document.createElement('li');
      row.className = 'rg-color-map__row';
      const sw = document.createElement('span');
      sw.className = 'rg-color-map__swatch';
      sw.style.setProperty('--swatch', t.color);
      const code = document.createElement('span');
      code.className = 'rg-color-map__code';
      code.textContent = t.color.toUpperCase() + ' ';
      const meta = document.createElement('span');
      meta.className = 'rg-color-map__meta';
      meta.textContent = t.linee && !t.zone ? `${t.linee} linee aperte` : `${t.zone} zone · ${t.rombi} rombi interi`;
      code.appendChild(meta);
      const sel = document.createElement('select');
      sel.className = 'rg-select rg-color-map__target';
      sel.setAttribute('aria-label', `Ruolo per ${t.color.toUpperCase()}`);
      for (const [v, l] of RUOLI) {
        const o = document.createElement('option');
        o.value = v; o.textContent = l;
        o.selected = (ruoli[t.color] ?? '') === v;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        const v = sel.value as Ruolo;
        // un solo pattern 1 e un solo pattern 2: scegliendolo qui si toglie dall'altra tinta.
        // Le aree di scarico e quelle vuote invece possono essere più d'una.
        if (v === 'pattern1' || v === 'pattern2') for (const c of Object.keys(ruoli)) if (ruoli[c] === v) ruoli[c] = '';
        ruoli[t.color] = v;
        renderColorMap();
        aggiorna();
      });
      row.append(sw, code, sel);
      ul.appendChild(row);
    }
  }

  /** Metri cuciti da uno stop: a parità di punti il filo cambia molto fra basi e cornice. */
  const metri = (s: Stop) => s.blocchi.reduce((t, b) => { for (let i = 1; i < b.length; i++) t += Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y); return t; }, 0) / 1000;

  // ---- 03 Programma: gli stop, coi punti, e cosa si vede in anteprima ----
  function programmaGrid(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.appendChild(gridOf(PROGRAMMA_FIELDS, cfgProgramma, 'programma-'));
    const box = document.createElement('div');
    box.className = 'rg-param-grid';
    box.id = 'stopList';
    wrap.appendChild(box);
    return wrap;
  }

  function scriviStop() {
    const box = root.querySelector<HTMLElement>('#stopList');
    if (!box) return;
    box.innerHTML = '';
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const pezzi = stop.filter((x) => x.numero === n), punti = pezzi.reduce((t, s) => t + s.punti, 0);
      const lab = document.createElement('label');
      lab.className = 'rg-choice rg-param-grid__wide';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = visibili[n];
      inp.setAttribute('aria-label', `Mostra lo stop ${n} in anteprima`);
      inp.addEventListener('change', () => { visibili[n] = inp.checked; disegna(); });
      const ink = document.createElement('span');
      ink.className = 'cannage-stop-ink';
      ink.style.setProperty('--ink', coloreStop(n));
      const testo = punti
        ? ` Stop ${n} — ${NOMI_STOP[n]} · ${punti.toLocaleString('it-IT')} punti${pezzi.length > 1 ? ` · diviso in ${pezzi.length}` : ''}`
        : ` Stop ${n} — ${NOMI_STOP[n]} · ${!zone.length ? 'in attesa del disegno' : n > 6 ? 'niente da cucire (scegli i lati da bordare)' : 'niente da cucire (controlla i ruoli)'}`;
      lab.append(inp, ink, document.createTextNode(testo));
      box.appendChild(lab);
      if (pezzi.length > 1) {
        const lista = document.createElement('ul');
        lista.className = 'cannage-spoline rg-param-grid__wide';
        for (const s of pezzi) {
          const li = document.createElement('li');
          li.textContent = `${siglaStop(s)} · ${s.punti.toLocaleString('it-IT')} punti · ${Math.round(metri(s))} m`;
          lista.appendChild(li);
        }
        box.appendChild(lista);
      }
    }
    const help = document.createElement('small');
    help.className = 'rg-field__help rg-param-grid__wide';
    help.textContent = 'Nel DST escono tutti, in quest’ordine, uno stop per ago. Le caselle cambiano solo l’anteprima. I pezzi di uno stop diviso hanno lo stesso colore: in macchina si dà loro lo stesso ago.';
    box.appendChild(help);
  }

  // ---- 05 Stop 3 e 4: i pattern delle basi, il loro ingrandimento e lo scarico ----
  /** I due menu dei pattern. I nomi li scrive l'utente (o un file): si mettono come testo, mai come HTML. */
  function riempiMenuBasi(dove: ParentNode = root) {
    const gruppi: [string, string[]][] = [
      ['Condivisi', Object.keys(PRESETS)],
      ['Salvati nel Generatore pattern', Object.keys(conPrefisso(LOCALE, locali))],
      ['Da un file o dal progetto', Object.keys(aggiunti)],
    ];
    for (const [id, k] of [['baseP1', 'p1'], ['baseP2', 'p2']] as const) {
      dove.querySelector(`#${id}`)!.replaceChildren(...gruppi.filter(([, chiavi]) => chiavi.length).map(([titolo, chiavi]) => {
        const g = document.createElement('optgroup');
        g.label = titolo;
        g.append(...chiavi.map((c) => new Option(nomePattern(c), c, c === basi[k], c === basi[k])));
        return g;
      }));
    }
  }

  /** Il Generatore pattern, aperto in un'altra scheda, ha cambiato i suoi preset: le basi li seguono. */
  function seguiGeneratore(ev: StorageEvent) {
    if (!root.querySelector('#baseP1')) { window.removeEventListener('storage', seguiGeneratore); return; }
    if (ev.key !== null && ev.key !== PRESET_LOCALI_KEY) return;
    const prima = locali;
    locali = presetLocali();
    for (const k of ['p1', 'p2'] as const) {
      const nome = nomePattern(basi[k]);
      if (!basi[k].startsWith(LOCALE) || locali[nome]) continue;
      // eliminato di là mentre qui si usa: la base non cambia sotto le mani, il pattern resta nel progetto
      aggiunti[AGGIUNTO + nome] = prima[nome];
      basi[k] = AGGIUNTO + nome;
    }
    riempiMenuBasi();
    aggiorna();
  }

  function basiGrid(): HTMLElement {
    const box = document.createElement('div');
    box.className = 'rg-param-grid';
    box.innerHTML = `
      <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">Pattern della base 1 (stop 3)</span>
        <select id="baseP1" class="rg-select"></select></label>
      <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">Pattern della base 2 (stop 4)</span>
        <select id="baseP2" class="rg-select"></select></label>
      <div class="rg-cluster rg-param-grid__wide">
        <button id="caricaPreset" type="button" class="rg-button rg-button--ghost rg-button--small">Carica preset da file</button>
        <input id="presetInput" type="file" accept=".json,application/json" hidden />
      </div>
      <small id="presetStatus" class="rg-field__help rg-param-grid__wide" role="status"></small>`;
    // ogni ingrandimento sta sotto il suo pattern; lo scarico, che vale per tutte e due, in fondo
    const sotto: Record<string, Element | null> = { ingrandimento1: box.querySelector('#baseP1'), ingrandimento2: box.querySelector('#baseP2') };
    for (const f of BASI_FIELDS) {
      const el = fieldEl(f, cfgBasi, () => aggiorna());
      const menu = sotto[f.name];
      if (menu) { el.classList.add('rg-param-grid__wide'); menu.closest('label')!.after(el); } else box.appendChild(el);
    }
    riempiMenuBasi(box);
    const help = document.createElement('small');
    help.className = 'rg-field__help rg-param-grid__wide';
    help.textContent = 'Le basi riempiono le zone della loro tinta, a righe da sinistra, coi passaggi sui bordi dei rombi: lo stesso motore di Pattern a zone. I pattern vengono dal Generatore pattern: quelli condivisi e quelli che salvi lì su questo browser, che compaiono da soli. Il pattern scelto viaggia nel file del progetto. Le aree di scarico e le aree vuote si marcano in 02 Colori e ruoli.';
    box.appendChild(help);
    return box;
  }

  // ---- 06 Stop 5: le linee ----
  function lineeGrid(): HTMLElement {
    const grid = document.createElement('div');
    grid.className = 'rg-param-grid';
    const lab = document.createElement('label');
    lab.className = 'rg-field rg-param-grid__wide';
    lab.innerHTML = `<span class="rg-field__label">Modo di cucire le linee</span>
      <select id="presetLinee" class="rg-select">
        ${PRESET_LINEE.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
        <option value="">Personalizzato</option>
      </select>`;
    grid.appendChild(lab);
    for (const f of LINEE_FIELDS) grid.appendChild(fieldEl(f, cfg, () => { segnaPreset(); aggiorna(); }));
    return grid;
  }

  // ---- 08 Stop 7-10: la bordatura ----
  function bordaturaGrid(): HTMLElement {
    const wrap = document.createElement('div');
    const box = document.createElement('div');
    box.className = 'rg-param-grid';
    box.innerHTML = `
      <div class="rg-cluster rg-param-grid__wide">
        <button type="button" id="scegliLati" class="rg-button rg-button--outline rg-button--small" aria-pressed="${scegliLati}">${scegliLati ? 'Fine scelta dei lati' : 'Scegli i lati in anteprima'}</button>
        <button type="button" id="togliLati" class="rg-button rg-button--ghost rg-button--small">Togli i lati scelti</button>
      </div>
      <p class="rg-field__help rg-param-grid__wide" id="latiStatus" role="status"></p>`;
    wrap.append(box, gridOf(BORDATURA_FIELDS, cfgBordatura, 'bordatura-'));
    return wrap;
  }

  function scriviLati() {
    const st = root.querySelector('#latiStatus');
    if (!st) return;
    const daSvg = linee.filter((l) => passaggioDi(ruoli[l.color])).length + zone.filter((z) => passaggioDi(ruoli[z.color ?? ''])).length;
    const scelte = latiContorno().map(sceltaDi);
    const parti = [
      scegliLati ? 'Clicca un lato: il primo clic lo fa doppio (rosso), il secondo singolo (arancio), il terzo lo toglie' : '',
      `in anteprima ${scelte.filter((t) => t === 'doppia').length} lati doppi e ${scelte.filter((t) => t === 'singola').length} singoli`,
      `${daSvg} linee con un ruolo di bordatura nel disegno`,
    ].filter(Boolean);
    st.textContent = parti.join(' · ') + '. La linea è sempre il lato esterno: la bordatura esce di poco e cresce verso dentro.';
  }

  /** Il prefisso tiene gli id distinti quando due sezioni hanno un campo con lo stesso nome (lo scarico). */
  function gridOf(fields: Field[], store: Valori, prefisso = ''): HTMLElement {
    const grid = document.createElement('div');
    grid.className = 'rg-param-grid';
    for (const f of fields) grid.appendChild(fieldEl(f, store, () => aggiorna(), prefisso));
    return grid;
  }

  /** Il preset mostrato è quello che coincide coi valori; se ne tocchi uno diventa "Personalizzato". */
  function segnaPreset() {
    const sel = root.querySelector<HTMLSelectElement>('#presetLinee');
    if (!sel) return;
    const uguale = PRESET_LINEE.find((p) => {
      const v = valoriDa(p.parametri);
      return LINEE_FIELDS.every((f) => v[f.name] === cfg[f.name]);
    });
    sel.value = uguale?.id ?? '';
  }

  function buildPanel() {
    const panel = $('panel');
    const aperte = new Map([...panel.querySelectorAll<HTMLDetailsElement>('details[data-sezione]')].map((d) => [d.dataset.sezione!, d.open]));
    panel.innerHTML = '';
    panel.insertAdjacentHTML('beforeend', sezioneCartamodello());
    const colori = headSection('02', 'Colori e ruoli');
    colori.appendChild(coloriGrid());
    panel.appendChild(colori);
    panel.appendChild(accordionSection('03', 'Programma — gli stop del DST', programmaGrid(), aperte.get('programma') ?? true, 'programma'));
    panel.appendChild(accordionSection('04', 'Stop 1 e 2 — contorno e griglia', gridOf(STOP_FIELDS, cfgStop), aperte.get('stop12') ?? false, 'stop12'));
    panel.appendChild(accordionSection('05', 'Stop 3 e 4 — basi', basiGrid(), aperte.get('basi') ?? false, 'basi'));
    panel.appendChild(accordionSection('06', 'Stop 5 — linee orizzontali e verticali', lineeGrid(), aperte.get('linee') ?? false, 'linee'));
    panel.appendChild(accordionSection('07', 'Stop 6 — cornice nei rombi', gridOf(CORNICE_FIELDS, cfgCornice, 'cornice-'), aperte.get('cornice') ?? false, 'cornice'));
    panel.appendChild(accordionSection('08', 'Stop 7-10 — bordatura', bordaturaGrid(), aperte.get('bordatura') ?? false, 'bordatura'));
    wirePanel();
    renderColorMap();
    segnaPreset();
    scriviReticolo();
    scriviStop();
    scriviLati();
  }

  // ---- import ----
  function misuraTinte() {
    const conte = new Map<string, number>();
    for (const z of zone) conte.set(z.color ?? '', (conte.get(z.color ?? '') ?? 0) + 1);
    const aperte = new Map<string, number>();
    for (const l of linee) aperte.set(l.color, (aperte.get(l.color) ?? 0) + 1);
    tinte = [...new Set([...conte.keys(), ...aperte.keys()])].map((color) => {
      let rombi = 0;
      if (conte.has(color)) rombi = contaRombi(zone, color);
      return { color, zone: conte.get(color) ?? 0, linee: aperte.get(color) ?? 0, rombi };
    });
    // al primo caricamento: le prime due tinte che hanno rombi interi diventano pattern 1 e pattern 2
    for (const t of tinte) {
      if (t.color in ruoli) continue;
      const presi = Object.values(ruoli);
      ruoli[t.color] = t.rombi > 0 && !presi.includes('pattern1') ? 'pattern1' : t.rombi > 0 && !presi.includes('pattern2') ? 'pattern2' : '';
    }
    memoria.basi.clear();
  }

  function reparse() {
    if (!source) return;
    const model = parseImportedBoundarySource(source.text, source.name, {
      scaleMode: importa.scaleMode as ImportScaleMode,
      paintPriority: importa.paintPriority as 'fill' | 'stroke',
      customWidthMm: importa.customW,
      customHeightMm: importa.customH,
    });
    zone = zoneDaModello(model);
    linee = lineeDaModello(model);
    misuraTinte();
    const b = model.source?.finalBoundsMm;
    misuraMm = b ? { w: b.maxX - b.minX, h: b.maxY - b.minY } : null;
    const misura = b ? ` · ${fmt(b.maxX - b.minX)} × ${fmt(b.maxY - b.minY)} mm` : '';
    zoneStatusText = zone.length
      ? `${source.name}: ${zone.length} zone, ${tinte.length} tinte${misura}`
      : `${source.name}: nessuna zona chiusa trovata — prova a cambiare "La zona è definita da".`;
    root.querySelector('#fileStatus')!.textContent = zoneStatusText;
    renderColorMap();
    aggiorna(true);
  }

  // ---- il programma: si rifà a ogni modifica, le basi solo quando serve ----
  function scriviReticolo() {
    const st = root.querySelector('#retStatus');
    if (!st) return;
    if (!zone.length) { st.textContent = ''; return; }
    st.textContent = lettura
      ? `Reticolo dal pattern 1: rombo ${fmt(2 * lettura.reticolo.a)} × ${fmt(2 * lettura.reticolo.b)} mm, misurato su ${lettura.rombiInteri} rombi interi.${lettura.curvo ? ` Cartamodello CURVO: linee, cornice e griglia seguono i vertici veri (${lettura.curvo.nodi} vertici, fino a ${fmt(lettura.curvo.scostamentoMax)} mm fuori da un reticolo dritto).` : ''}${avviso ? ' ' + avviso : ''}`
      : avviso;
  }

  function aggiorna(adatta = false) {
    // il programma a stop lo costruisce il motore (motore.ts); qui si tiene quello che il pannello mostra
    const prog = programmaCannage(ingresso(), parametri(), memoria);
    lettura = prog.lettura;
    avviso = prog.avvisi.at(-1) ?? '';
    stop = prog.stop;
    scriviReticolo();
    scriviStop();
    scriviLati();
    disegna(adatta);
    scriviStato();
  }

  function scriviStato() {
    if (!zone.length) {
      $('status').textContent = source ? zoneStatusText : 'Carica il disegno a zone (SVG o DXF).';
      $('misure').textContent = '';
      return;
    }
    const pieni = stop.filter((s) => s.punti > 0);
    const totale = pieni.reduce((t, s) => t + s.punti, 0);
    const conta = (r: Ruolo, una: string, tante: string) => {
      const n = zone.filter((z) => ruoli[z.color ?? ''] === r).length;
      return n ? ` · ${n} ${n === 1 ? una : tante}` : '';
    };
    const previsti = pieni.some((s) => s.numero > 6) ? 10 : 6;
    const fatti = new Set(pieni.map((s) => s.numero)).size;
    const cambi = pieni.length > fatti ? `, ${pieni.length} coi cambi spolina` : '';
    $('status').textContent = `${fatti} stop su ${previsti}${cambi}` + conta('scarico', 'area di scarico', 'aree di scarico') + conta('vuoto', 'area vuota', 'aree vuote') + (avviso ? ` · ${avviso}` : '');
    $('misure').textContent = `${totale.toLocaleString('it-IT')} punti`;
  }

  // ---- anteprima: le zone chiare sotto, gli stop coi loro colori, sopra le aree di scarico (tratteggiate) e quelle vuote (linea intera) ----
  const d = (pl: Punto[]) => pl.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

  function disegna(adatta = false) {
    if (simulatore) { simulatore.distruggi(); simulatore = null; }
    if (!zone.length) { $('layer').innerHTML = ''; return; }
    if (simulando && simula()) { if (adatta) pz.fit(); return; }
    const c = contornoDaZone(zone);
    const x0 = c[0].x - 6, y0 = c[0].y - 6, w = c[2].x - c[0].x + 12, h = c[2].y - c[0].y + 12;
    const p1 = conRuolo('pattern1');
    const scarico = (z: Zona) => ruoli[z.color ?? ''] === 'scarico';
    const vuota = (z: Zona) => ruoli[z.color ?? ''] === 'vuoto';
    const zs = zone.filter((z) => !scarico(z) && !vuota(z)).map((z) => `<polygon points="${d(z.points)}" fill="${z.color}" fill-opacity="${z.color === p1 ? 0.14 : 0.06}" stroke="none"/>`).join('');
    const fili = stop
      .filter((s) => visibili[s.numero])
      .sort((a, b) => a.numero - b.numero)
      .map((s) => s.blocchi.map((b) => `<polyline points="${d(b)}" fill="none" stroke="${coloreStop(s.numero)}" stroke-width="${s.numero >= 5 ? 0.15 : 0.12}"/>`).join(''))
      .join('');
    // le aree di scarico stanno SOPRA le zone: col riempimento nasconderebbero proprio il ricamo che alleggeriscono
    const aree = zone.filter((z) => scarico(z) || vuota(z)).map((z) => `<polygon points="${d(z.points)}" fill="none" stroke="${z.color}" ${vuota(z) ? 'stroke-width="0.3"' : 'stroke-width="0.6" stroke-dasharray="3 1.5"'}/>`).join('');
    // dove la macchina si ferma per il cambio spolina: la fine di ogni pezzo di uno stop diviso, tranne l'ultimo
    const cambi = stop.filter((s) => visibili[s.numero] && s.parte && s.parte.indice < s.parte.su).map((s) => {
      const b = s.blocchi[s.blocchi.length - 1], p = b[b.length - 1];
      return `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="2" fill="#fff" stroke="${coloreStop(s.numero)}" stroke-width="1"><title>Cambio spolina: fine dello stop ${siglaStop(s)}</title></circle>`;
    }).join('');
    // i lati del contorno: quelli scelti sempre, gli altri solo mentre si sceglie
    const lati = latiScelti.length || scegliLati
      ? latiContorno().map((l) => sceltaDi(l)
        ? `<polyline points="${d(l.punti)}" fill="none" stroke="${sceltaDi(l) === 'doppia' ? '#c0392b' : '#d68910'}" stroke-opacity="0.5" stroke-width="${sceltaDi(l) === 'doppia' ? 1.6 : 1}" stroke-linejoin="round"/>`
        : scegliLati ? `<polyline points="${d(l.punti)}" fill="none" stroke="#5a6b7a" stroke-opacity="0.5" stroke-width="0.8" stroke-dasharray="2 1"/>` : '').join('')
      : '';
    $('layer').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(2)}mm" height="${h.toFixed(2)}mm" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}">${zs}${lati}${fili}${aree}${cambi}</svg>`;
    if (adatta) pz.fit();
  }

  /**
   * Il DST di adesso, cucito sullo schermo punto per punto nell'ordine della macchina (Lorenzo, 17/09). Il
   * DST della suite è centrato sullo zero: il riquadro del simulatore parte da lì, con 5 mm di margine.
   * Toccando un parametro il programma si rifà e la simulazione riparte dall'inizio.
   */
  function simula(): boolean {
    const strati = stratiProgramma(stop);
    if (!strati.length) return false;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const l of strati) for (const pl of l.polylines) for (const p of pl) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    const margine = 5, w = x1 - x0 + 2 * margine, h = y1 - y0 + 2 * margine;
    try {
      // lo stesso file di «Esporta DST», metadati compresi: si simula quello che va in macchina
      const bytes = dstFromExportLayers(strati, { label: nomeBase().toUpperCase().slice(0, 16), metadata: progetto() });
      simulatore = montaSimulatore($('layer'), $('simControlli'), bytes, strati.map((l) => l.color), w, h,
        (t) => { $('status').textContent = t; }, { x: -w / 2, y: -h / 2 });
      return true;
    } catch (e) {
      $('status').textContent = (e as Error).message;
      return false;
    }
  }

  /** La sorgente per la busta (K2): solo il disegno caricato adesso (non uno riaperto da progetto). */
  function sorgenteBusta() {
    if (!source || !source.text) return undefined;
    const tipo = /\.dxf$/i.test(source.name) ? 'dxf' as const : 'svg' as const;
    return { tipo, nome: source.name, ...(misuraMm ? { larghezzaMm: misuraMm.w, altezzaMm: misuraMm.h } : {}) };
  }

  // ---- progetto riapribile (R9/R27/R31): parametri, pattern delle basi, ruoli e — se ci sta — il disegno ----
  function progetto(): Record<string, unknown> {
    const base = {
      rgProject: 'cannage-rafia', params: cfg, stop: cfgStop, ...salvaBasi(basi, libreria(), PRESETS), basiParams: cfgBasi, cornice: cfgCornice, programma: cfgProgramma,
      bordatura: cfgBordatura, latiBordatura: latiScelti, ruoli,
    };
    const arrotonda = (pl: Punto[]) => pl.map((p) => ({ x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) }));
    const drawing = {
      name: source?.name ?? '',
      zones: zone.map((z) => ({ color: z.color, points: arrotonda(z.points) })),
      lines: linee.map((l) => ({ color: l.color, points: arrotonda(l.points) })),
    };
    const kb = JSON.stringify(drawing).length / 1024;
    if (kb > MAX_DRAWING_KB) {
      drawingNote = ` · disegno troppo pesante (${Math.round(kb)} kB): nel file solo i parametri`;
      return base;
    }
    drawingNote = zone.length ? ` · col disegno (${Math.round(kb)} kB)` : '';
    return { ...base, drawing };
  }

  function restore(metadata: Record<string, unknown> | null): boolean {
    const params = metadata?.params as Valori | undefined;
    const parStop = metadata?.stop as Valori | undefined;
    const parBasi = metadata?.basiParams as Valori | undefined;
    const parCornice = metadata?.cornice as Valori | undefined;
    const parProgramma = metadata?.programma as Valori | undefined;
    const parBordatura = metadata?.bordatura as Valori | undefined;
    const lati = metadata?.latiBordatura as (Punto & { passaggio?: Passaggio })[] | undefined;
    const salvati = metadata?.ruoli as Record<string, Ruolo> | undefined;
    const drawing = metadata?.drawing as { name?: string; zones?: Zona[]; lines?: LineaAperta[] } | undefined;
    if (!params && !salvati && !drawing?.zones?.length) return false;
    if (params) for (const f of LINEE_FIELDS) if (f.name in params) cfg[f.name] = params[f.name];
    if (parStop) for (const f of STOP_FIELDS) if (f.name in parStop) cfgStop[f.name] = parStop[f.name];
    // un progetto di prima non dice gli ingrandimenti: erano 100, non quelli rimasti nel pannello
    if (parBasi) for (const f of BASI_FIELDS) cfgBasi[f.name] = parBasi[f.name] ?? BASI_VALORI[f.name];
    if (parCornice) for (const f of CORNICE_FIELDS) if (f.name in parCornice) cfgCornice[f.name] = parCornice[f.name];
    if (parProgramma) for (const f of PROGRAMMA_FIELDS) if (f.name in parProgramma) cfgProgramma[f.name] = parProgramma[f.name];
    if (parBordatura) for (const f of BORDATURA_FIELDS) if (f.name in parBordatura) cfgBordatura[f.name] = parBordatura[f.name];
    if (Array.isArray(lati)) {
      latiScelti = lati
        .filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))
        .map((p) => ({ x: p.x, y: p.y, passaggio: p.passaggio === 'singola' ? 'singola' : 'doppia' }));
    }
    const riaperte = riapriBasi(metadata as Parameters<typeof riapriBasi>[0], basi, PRESETS, locali);
    Object.assign(basi, riaperte.basi);
    aggiunti = { ...aggiunti, ...riaperte.aggiunti };
    if (salvati) {
      // il primo giorno la bordatura era un ruolo solo, sempre doppia
      for (const [c, r] of Object.entries(salvati)) ruoli[c] = (r as string) === 'bordatura' ? 'bordaturaDoppia' : r;
    }
    if (drawing?.zones?.length) {
      source = { text: '', name: drawing.name || 'progetto' };
      zone = drawing.zones;
      linee = drawing.lines ?? [];
      misuraTinte();
      zoneStatusText = `${source.name} (riaperto): ${zone.length} zone, ${tinte.length} tinte`;
    }
    memoria.basi.clear();
    buildPanel();
    aggiorna(true);
    return true;
  }

  const nomeBase = () => source?.name.replace(/\.[^.]+$/, '') ?? 'cannage';

  // Uno stop per ago, in ordine: contorno, griglia, base 1, base 2, linee, cornice, bordatura (R31).
  // Lo usano «Esporta DST» e «Invia a Stilista».
  const costruisciDst = (strati = stratiProgramma(stop)) =>
    dstFromExportLayers(strati, { label: nomeBase().toUpperCase().slice(0, 16), metadata: conBusta(progetto(), { strati, sorgente: sorgenteBusta() }) });

  // ---- Stilista (RG Stilista Link, @rg/ui/stilista): la selezione è il disegno a zone, letto come un file
  // (le tinte coi rombi interi diventano i pattern 1 e 2, come sempre). I fori diventano aree vuote, come
  // negli altri tool. Ogni stop torna come un oggetto a sé, nell'ordine.
  const aggancio: AggancioStilista = {
    tool: 'cannage-rafia',
    // il cartamodello c'è già: il disegno del progetto lo sostituirebbe e il ritorno perderebbe il suo posto
    riapri: (meta) => restore(source?.text ? { ...meta, drawing: undefined } : meta),
    carica(svg, nome) {
      for (const k of Object.keys(ruoli)) delete ruoli[k];
      importa.scaleMode = 'auto'; // l'SVG del plugin dichiara width/height in mm (Illustrator 72 dpi lo scalerebbe)
      importa.paintPriority = 'stroke'; // i contorni di Stilista sono tratti, senza riempimento
      source = { text: svg, name: nome };
      buildPanel(); // i menu della scala mostrano quello che si usa
      reparse();
    },
    ruoli(fori) {
      if (!fori || !(fori in ruoli)) return;
      ruoli[fori] = 'vuoto';
      renderColorMap();
      aggiorna();
    },
    sorgente: () => source?.text ?? null,
    strati: () => stratiCuciti(stratiProgramma(stop)),
    dst: () => ({ bytes: costruisciDst(), nome: `${nomeBase()}-cannage` }),
    stato: (testo) => { $('status').textContent = testo; },
  };

  function wirePanel() {
    root.querySelector('#fromStilista')?.addEventListener('click', () => { void prendiSelezioneStilista(aggancio); });
    $('fileInput').addEventListener('change', (ev) => {
      const file = (ev.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result);
          const meta = readProjectMetadata(text) as Record<string, unknown> | null;
          if (meta?.rgProject === 'cannage-rafia') restore({ ...meta, drawing: undefined });
          source = { text, name: file.name };
          reparse();
        } catch (e) {
          $('fileStatus').textContent = 'Errore import: ' + (e as Error).message;
        }
      };
      reader.readAsText(file);
    });
    const leggiImport = () => {
      importa.scaleMode = (root.querySelector('#scaleMode') as HTMLSelectElement).value;
      importa.paintPriority = (root.querySelector('#paintPriority') as HTMLSelectElement).value;
      importa.customW = leggiCampo(root.querySelector('#customW') as HTMLInputElement) || importa.customW;
      importa.customH = leggiCampo(root.querySelector('#customH') as HTMLInputElement) || importa.customH;
      reparse();
    };
    for (const id of ['scaleMode', 'paintPriority', 'customW', 'customH']) $(id).addEventListener('change', leggiImport);

    $('progettoInput').addEventListener('change', (ev) => {
      const input = ev.target as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      const isDst = /\.dst$/i.test(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const metadata = isDst
            ? readDstMetadata(new Uint8Array(reader.result as ArrayBuffer))
            : (readProjectMetadata(String(reader.result)) as Record<string, unknown> | null);
          if (metadata?.rgProject !== 'cannage-rafia') {
            $('progettoStatus').textContent = metadata
              ? `Questo file viene da "${String(metadata.rgProject ?? 'un altro tool')}", non da qui.`
              : 'Nessun progetto dentro questo file: non è uscito dalla suite.';
            return;
          }
          const conDisegno = ((metadata.drawing as { zones?: unknown[] } | undefined)?.zones?.length ?? 0) > 0;
          restore(metadata);
          $('progettoStatus').textContent = `${file.name}: riaperto` + (conDisegno ? ' col disegno.' : ' — senza disegno: caricalo a parte.');
        } catch (e) {
          $('progettoStatus').textContent = 'Errore: ' + (e as Error).message;
        }
        input.value = '';
      };
      if (isDst) reader.readAsArrayBuffer(file); else reader.readAsText(file);
    });

    $('scegliLati').addEventListener('click', () => {
      scegliLati = !scegliLati;
      $('canvas').classList.toggle('cannage-scegli-lati', scegliLati);
      const b = $('scegliLati');
      b.setAttribute('aria-pressed', String(scegliLati));
      b.textContent = scegliLati ? 'Fine scelta dei lati' : 'Scegli i lati in anteprima';
      scriviLati();
      disegna();
    });
    $('togliLati').addEventListener('click', () => { latiScelti = []; aggiorna(); });
    $('baseP1').addEventListener('change', (ev) => { basi.p1 = (ev.target as HTMLSelectElement).value; aggiorna(); });
    $('baseP2').addEventListener('change', (ev) => { basi.p2 = (ev.target as HTMLSelectElement).value; aggiorna(); });
    $('caricaPreset').addEventListener('click', () => $('presetInput').click());
    $('presetInput').addEventListener('change', (ev) => {
      const input = ev.target as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const letti = leggiPreset(String(reader.result)), nomi = Object.keys(letti);
        aggiunti = { ...aggiunti, ...conPrefisso(AGGIUNTO, letti) };
        riempiMenuBasi();
        aggiorna(); // un preset con lo stesso nome di uno già caricato ne prende il posto, anche se è in uso
        $('presetStatus').textContent = nomi.length
          ? `Caricato da ${file.name}: ${nomi.join(', ')}. Ora si può scegliere nei due menu.`
          : `In ${file.name} non c’è nessun preset: serve il file che esce da «Esporta file» nel Generatore pattern.`;
        input.value = '';
      };
      reader.readAsText(file);
    });
    $('presetLinee').addEventListener('change', (ev) => {
      const p = PRESET_LINEE.find((x) => x.id === (ev.target as HTMLSelectElement).value);
      if (!p) return;
      Object.assign(cfg, valoriDa(p.parametri));
      buildPanel();
      aggiorna();
    });
  }

  window.addEventListener('storage', seguiGeneratore);

  $('fitBtn').addEventListener('click', () => pz.fit());
  $('simBtn').addEventListener('click', () => {
    simulando = !simulando;
    $('simBtn').setAttribute('aria-pressed', String(simulando));
    ($('simControlli') as HTMLElement).hidden = !simulando;
    disegna(true);
  });

  // Scegliere un lato: un clic (non un trascinamento) sull'anteprima prende il lato più vicino. Il clic si
  // legge sulla tela e si riporta in mm, perché il pan cattura il puntatore e il bersaglio non è il lato.
  let premuto: { x: number; y: number } | null = null;
  $('canvas').addEventListener('pointerdown', (e) => { premuto = { x: e.clientX, y: e.clientY }; });
  $('canvas').addEventListener('click', (e) => {
    const da = premuto;
    premuto = null;
    if (!scegliLati || !da || Math.hypot(e.clientX - da.x, e.clientY - da.y) > 5) return;
    const svg = $('layer').querySelector('svg');
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const tolleranza = Math.max(1, 10 / Math.hypot(ctm.a, ctm.b));
    let meglio: LatoContorno | null = null, dist = tolleranza;
    for (const l of latiContorno()) {
      for (let i = 1; i < l.punti.length; i++) {
        const a = l.punti[i - 1], b = l.punti[i];
        const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
        const q = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
        if (q < dist) { dist = q; meglio = l; }
      }
    }
    if (!meglio) return;
    const lato = meglio;
    // il clic fa il giro: doppia, singola, tolto
    const prima = sceltaDi(lato);
    latiScelti = latiScelti.filter((k) => !stessoLato(lato, k));
    if (prima !== 'singola') latiScelti.push({ ...lato.chiave, passaggio: prima === 'doppia' ? 'singola' : 'doppia' });
    aggiorna();
  });

  $('exportBtn').addEventListener('click', async () => {
    const strati = stratiProgramma(stop);
    if (!strati.length) { $('status').textContent = 'Niente da esportare: carica il disegno e scegli i pattern.'; return; }
    const c = contornoDaZone(zone);
    const svg = buildSvg(strati, {
      bounds: { minX: c[0].x, minY: c[0].y, maxX: c[2].x, maxY: c[2].y },
      marginMm: 5,
      metadata: conBusta(progetto(), { strati, sorgente: sorgenteBusta() }),
    });
    const name = `${nomeBase()}-cannage.svg`;
    const outcome = await saveTextFile(svg, { suggestedName: name, description: 'Immagine SVG' });
    $('status').textContent = saveOutcomeMessage(outcome, name) + drawingNote;
  });

  $('exportDstBtn').addEventListener('click', async () => {
    const strati = stratiProgramma(stop);
    if (!strati.length) { $('status').textContent = 'Niente da esportare: carica il disegno e scegli i pattern.'; return; }
    let bytes: Uint8Array;
    try {
      bytes = costruisciDst(strati);
    } catch (e) {
      $('status').textContent = (e as Error).message;
      return;
    }
    const name = `${nomeBase()}-cannage.dst`;
    const outcome = await saveBinaryFile(bytes, { suggestedName: name, ...DST_FILE });
    $('status').textContent = `${saveOutcomeMessage(outcome, name)} · ${strati.length} stop · ${(bytes.length / 1024).toFixed(1)} KB` + drawingNote;
  });

  buildPanel();
  // «Invia a Stilista»; e aperto dal pulsante di Stilista (?stilista=…) la selezione si prende da sola.
  // «Prendi la selezione» vive nel pannello, che si ricostruisce: lo ricollega wirePanel.
  collegaStilista(aggancio, { invia: $('toStilistaBtn') });
}

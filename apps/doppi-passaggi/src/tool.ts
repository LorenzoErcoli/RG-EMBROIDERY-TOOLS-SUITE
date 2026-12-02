// Guscio dell'assistente Doppi passaggi, fase 1: la diagnosi (DOM/browser). Il calcolo è in `doppi.ts` e resta puro; quello
// che si chiede a Stilista è in `lettura.ts` e sono solo letture. Questa pagina non cambia niente nel documento.
//
// Non è un tool come gli altri, come il Compositore: non genera punti, non sta in `TOOLS`, i suoi campi non sono parametri di
// punto. Dove staranno gli assistenti Lorenzo non l'ha ancora deciso del tutto: per questo il calcolo non sa della pagina.
//
// Il pannello, in ordine di lavoro:
// 01 Oggetti — quale finestra di Stilista, quali oggetti (di serie i selezionati);
// 02 Soglie — cosa vuol dire «doppio» e «coperto»: valori di partenza, non di Lorenzo;
// 03 Risultato — i totali;
// 04 Doppio scelto — tutto di quello scelto nell'elenco o sulla mappa, e come lo sposterei;
// 05 Confronto — cos'è cambiato fra due letture: per valutare le correzioni fatte a mano in Stilista.
import '@rg/ui/rg.css';
import './doppi-passaggi.css';
import type { ExportLayer } from '@rg/core';
import { topbar } from '@rg/ui/tools';
import { scheletro, sezione, campoNumero, attivaCampiNumero, leggiCampo, impostaNumero } from '@rg/ui/anatomia';
import { hookPanZoom } from '@rg/ui/panzoom';
import { collegaSimula, datiDaStrati } from '@rg/ui/simulatore';
import { portaDaIndirizzo, nomeDocumento, type FinestraStilista } from '@rg/ui/stilista';
import { diagnosi, percentuale, SOGLIE_DI_SERIE, type Diagnosi, type Doppio, type OggettoCucito, type Passaggio, type Soglie } from './doppi';
import { finestreAperte, elencoDocumento, improntePrescelte, indiciDellaSelezione, puntiCuciti, leggiElenco, scriviElenco, oggettiDaFile, type OggettoDocumento } from './lettura';
import { proponi, applica, valuta, type Proposta, type Valutazione } from './proposta';
import { montaMappa, SCALA_ORDINE } from './mappa';
import { ricamoEsempio } from './esempio';

// in italiano il punto delle migliaia si mette solo da 10.000: qui 4.801 e 13.244 devono leggersi allo stesso modo
const migliaia = (t: string): string => t.replace(/^(\d)(\d{3})(?=,|$)/, '$1.$2');
const n0 = (v: number): string => migliaia(v.toLocaleString('it-IT', { maximumFractionDigits: 0 }));
const n1 = (v: number): string => migliaia(v.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const n2 = (v: number): string => migliaia(v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** I campi delle soglie: quello che si può cambiare, e il valore di partenza viene dal motore. */
const CAMPI: Array<{ chiave: keyof Soglie; etichetta: string; unita: string; passo: number; min: number; max: number; aiuto?: string }> = [
  { chiave: 'angoloGradi', etichetta: 'Quasi paralleli entro', unita: '°', passo: 1, min: 0, max: 45 },
  { chiave: 'distanzaMm', etichetta: 'Vicini entro', unita: 'mm', passo: 0.05, min: 0, max: 2 },
  { chiave: 'sovrappostiMm', etichetta: 'Sovrapposti almeno', unita: 'mm', passo: 0.1, min: 0.1, max: 20 },
  { chiave: 'puntiInMezzo', etichetta: 'Punti in mezzo, almeno', unita: '', passo: 1, min: 0, max: 1000, aiuto: 'Fra i due fili, nella sequenza. Il ritorno al punto subito dopo non si conta, per scelta di Lorenzo. Con 0 si vede quanto pesa.' },
  { chiave: 'saltoMm', etichetta: 'Spostamento oltre', unita: 'mm', passo: 1, min: 1, max: 100, aiuto: 'Un punto più lungo non conta nel filo totale e non copre niente.' },
  { chiave: 'puntoMaxMm', etichetta: 'Non guardare punti oltre', unita: 'mm', passo: 1, min: 1, max: 100 },
  { chiave: 'zigzagDaMm', etichetta: 'Zig zag, di lato da', unita: 'mm', passo: 0.1, min: 0, max: 30, aiuto: 'Per la copertura: lo zig zag provato su ogni passaggio. I valori di partenza sono le mediane delle strade di produzione.' },
  { chiave: 'zigzagAMm', etichetta: 'Zig zag, di lato fino a', unita: 'mm', passo: 0.1, min: 0, max: 30 },
  { chiave: 'zigzagGambaMm', etichetta: 'Zig zag, avanti per gamba', unita: 'mm', passo: 0.5, min: 0.5, max: 50 },
  { chiave: 'limiteMinMm', etichetta: 'Punto spostato, almeno', unita: 'mm', passo: 0.1, min: 0, max: 20 },
  { chiave: 'limiteMaxMm', etichetta: 'Punto spostato, al massimo', unita: 'mm', passo: 0.5, min: 0.5, max: 50 },
  { chiave: 'coperturaEntroMm', etichetta: 'Coperto da un filo entro', unita: 'mm', passo: 0.05, min: 0.05, max: 2 },
  { chiave: 'stessoForoMm', etichetta: 'Stesso foro entro', unita: 'mm', passo: 0.01, min: 0, max: 1 },
  { chiave: 'larghezzaFiliMm', etichetta: 'Fili contati in', unita: 'mm', passo: 0.5, min: 0.5, max: 10 },
];

type Colonna = { id: string; titolo: string; valore: (d: Doppio) => number | string; cella: (d: Doppio) => string; numero?: boolean; aiuto?: string };

const oggettiDi = (d: Doppio): string => {
  const a = d.primo.oggetti.join('+'), b = d.secondo.oggetti.join('+');
  return a === b ? a : `${a} · ${b}`;
};

const COLONNE: Colonna[] = [
  { id: 'mm', titolo: 'mm', numero: true, valore: (d) => d.mm, cella: (d) => n1(d.mm), aiuto: 'La lunghezza sovrapposta dei due passaggi' },
  { id: 'verso', titolo: 'Verso', valore: (d) => d.verso, cella: (d) => d.verso },
  { id: 'passaggi', titolo: 'Passaggi', numero: true, valore: (d) => d.passaggiLinea, cella: (d) => String(d.passaggiLinea), aiuto: 'Quanti passaggi ha la linea' },
  { id: 'primo', titolo: 'Primo coperto', numero: true, valore: (d) => d.primo.copertura, cella: (d) => percentuale(d.primo.copertura), aiuto: 'Spostato a zig zag, quanto del primo passaggio ha sopra un filo cucito dopo' },
  { id: 'secondo', titolo: 'Secondo coperto', numero: true, valore: (d) => d.secondo.copertura, cella: (d) => percentuale(d.secondo.copertura), aiuto: 'Lo stesso per il secondo passaggio' },
  { id: 'fori', titolo: 'Stessi fori', numero: true, valore: (d) => d.stessiFori, cella: (d) => percentuale(d.stessiFori), aiuto: 'Quanti punti del secondo passaggio cadono su un punto del primo' },
  { id: 'unPunto', titolo: 'Un punto', valore: (d) => (d.unPunto ? 1 : 0), cella: (d) => (d.unPunto ? 'sì' : ''), aiuto: 'Uno dei due passaggi è un punto solo' },
  { id: 'fili', titolo: 'Fili', numero: true, valore: (d) => d.fili.max, cella: (d) => String(d.fili.max), aiuto: 'Il massimo di fili contati di traverso, lungo il doppio' },
  { id: 'oggetti', titolo: 'Oggetti', valore: (d) => d.primo.oggetti[0] * 1e6 + d.secondo.oggetti[0], cella: oggettiDi },
];

export function mountDoppiPassaggi(root: HTMLElement, opts: { backHref?: string } = {}): void {
  root.innerHTML = scheletro({
    topbar: topbar('Doppi passaggi', opts.backHref),
    classe: 'dop-workspace',
    pannello: [
      sezione({
        indice: 1, titolo: 'Oggetti',
        contenuto: `<div class="rg-param-grid">
    <label class="rg-field rg-param-grid__wide"><span class="rg-field__label">Finestra di Stilista</span><select class="rg-select" id="finestra"></select></label>
    <div class="rg-cluster rg-param-grid__wide">
      <button id="prendiBtn" class="rg-button rg-button--outline rg-button--small" type="button">Prendi la selezione da Stilista</button>
      <button id="cercaBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Cerca le finestre</button>
      <button id="demoBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Esempio</button>
      <label class="rg-file-input__control"><input type="file" id="apriPunti" accept=".json" /><span class="rg-button rg-button--ghost rg-button--small">Apri punti da file…</span></label>
    </div>
    <p class="rg-field__help rg-param-grid__wide">Solo lettura: Stilista non cambia. Si lavora sui punti letti adesso; se cambi il documento, riprendili.</p>
    <div class="rg-param-grid__wide" id="sceltaOggetti" hidden>
      <label class="rg-field"><span class="rg-field__label">Quali oggetti, nell'ordine del documento</span><input class="rg-input" id="elencoTesto" type="text" autocomplete="off" placeholder="0-28, 30"></label>
      <div class="rg-cluster dop-spazio">
        <button id="cercaDoppiBtn" class="rg-button rg-button--outline rg-button--small" type="button">Cerca i doppi</button>
        <button id="tuttiBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Tutti</button>
        <button id="nessunoBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Nessuno</button>
      </div>
      <div class="dop-oggetti" id="oggetti"></div>
    </div>
  </div>`,
      }),
      sezione({
        indice: 2, titolo: 'Soglie', apribile: true, aperta: false,
        contenuto: `<div class="rg-param-grid" style="--rg-input-numeric-width: 7ch">
    <p class="rg-field__help rg-param-grid__wide">Valori di partenza scelti misurando, lo zig zag dalle strade di produzione: non sono decisioni di Lorenzo.</p>
    ${CAMPI.map((c) => campoNumero({ id: c.chiave, etichetta: c.etichetta, unita: c.unita, valore: SOGLIE_DI_SERIE[c.chiave], passo: c.passo, min: c.min, max: c.max, aiuto: c.aiuto })).join('\n    ')}
    <div class="rg-cluster rg-param-grid__wide"><button id="sogliePartenzaBtn" class="rg-button rg-button--ghost rg-button--small" type="button">Valori di partenza</button></div>
  </div>`,
      }),
      sezione({ indice: 3, titolo: 'Risultato', contenuto: '<dl class="rg-key-value" id="risultato"></dl>' }),
      sezione({ indice: 4, titolo: 'Doppio scelto', contenuto: '<div id="dettaglio"><p class="rg-field__help">Scegli un doppio nell’elenco o sulla mappa.</p></div>' }),
      sezione({
        indice: 5, titolo: 'Confronto',
        contenuto: `<p class="rg-field__help">Per valutare una correzione: tieni i punti di adesso, correggi in Stilista, riprendi gli oggetti. Vale anche se hai corretto una copia a fianco: la scegli, e si confronta da sola.</p>
    <div class="rg-cluster dop-spazio">
      <button id="tieniBtn" class="rg-button rg-button--outline rg-button--small" type="button">Tieni questi punti come «prima»</button>
      <button id="dimenticaBtn" class="rg-button rg-button--ghost rg-button--small" type="button" disabled>Dimentica</button>
    </div>
    <div id="confronto"></div>`,
      }),
    ],
    anteprima: {
      titolo: 'Mappa dei doppi', simula: true, esportaSvg: false, esportaDst: false,
      viste: `<div class="dop-legenda" aria-label="Il colore dei doppi è l'ordine di cucitura"><span>primo punto</span><span class="dop-legenda__scala" style="background: linear-gradient(to right, ${SCALA_ORDINE.join(', ')})"></span><span>ultimo punto</span></div>`,
    },
    tela: `<div class="rg-workspace__layer" id="layer" style="--rg-zoom:1;--rg-pan-x:0px;--rg-pan-y:0px"></div>
        <canvas class="dop-mappa" id="mappa" aria-label="La mappa dei doppi sul ricamo"></canvas>
        <p class="dop-vuoto" id="vuoto">Prendi gli oggetti da Stilista, o guarda l’Esempio.</p>`,
  });
  attivaCampiNumero(root);

  const $ = (id: string): HTMLElement => root.querySelector(`#${id}`) as HTMLElement;
  const stato = (t: string): void => { $('status').textContent = t; };
  const tela = $('mappa') as HTMLCanvasElement;

  // l'elenco dei doppi sta sotto la mappa: è largo, e nel pannello non ci starebbe
  const elenco = document.createElement('section');
  elenco.className = 'dop-elenco';
  elenco.setAttribute('aria-label', 'Elenco dei doppi');
  elenco.hidden = true;
  $('status').closest('footer')!.before(elenco);

  // la cucitura punto per punto, sulla mappa: Simula ha una tela fissa grande quanto il ricamo, qui si arriva vicino e l'ago si segue
  const avanza = document.createElement('section');
  avanza.className = 'dop-avanza';
  avanza.setAttribute('aria-label', 'Avanzamento punto per punto');
  avanza.hidden = true;
  avanza.innerHTML = `<div class="rg-cluster">
      <button type="button" class="rg-button rg-button--outline rg-button--small" id="avanzaBtn" aria-pressed="false">Punto per punto</button>
      <span class="rg-cluster dop-avanza__comandi" id="avanzaComandi" hidden>
        <button type="button" class="rg-button rg-button--ghost rg-button--small" data-passi="-100" title="100 punti indietro">−100</button>
        <button type="button" class="rg-button rg-button--ghost rg-button--small" data-passi="-1" title="Un punto indietro (freccia a sinistra)">◀</button>
        <button type="button" class="rg-button rg-button--outline rg-button--small" id="cuciBtn">Cuci</button>
        <button type="button" class="rg-button rg-button--ghost rg-button--small" data-passi="1" title="Un punto avanti (freccia a destra)">▶</button>
        <button type="button" class="rg-button rg-button--ghost rg-button--small" data-passi="100" title="100 punti avanti">+100</button>
        <label class="rg-choice"><input type="checkbox" id="seguiAgo" checked><span>Segui l’ago</span></label>
        <label class="rg-field dop-avanza__velocita"><span class="rg-u-muted">Punti al secondo</span><select class="rg-select" id="velocita"><option>5</option><option selected>20</option><option>100</option><option>500</option></select></label>
      </span>
    </div>
    <div id="avanzaRiga" hidden><input class="dop-avanza__barra" type="range" id="avanzaPos" min="0" max="0" value="0" aria-label="Punto"><p class="rg-mono dop-avanza__lettura" id="avanzaLettura"></p></div>`;
  elenco.before(avanza);

  let finestre: FinestraStilista[] = [];
  let finestra: FinestraStilista | null = null;
  let documento: OggettoDocumento[] = [];
  /** I punti già letti in questa lettura del documento: cambiare gli oggetti scelti non rilegge quelli che si hanno. */
  const letti = new Map<number, OggettoCucito>();
  let diag: Diagnosi | null = null;
  let scelto: Doppio | null = null;
  let proposta: Proposta | null = null;
  /** La lettura di riferimento per il confronto. */
  let prima: OggettoCucito[] | null = null;
  let ordine: { id: string; verso: 1 | -1 } = { id: 'mm', verso: -1 };
  let giro = 0;
  /** Cresce a ogni lettura nuova e a ogni cambio di finestra: una lettura ancora in corso capisce che è vecchia e non scrive. */
  let lettura = 0;

  const mappa = montaMappa(tela, {
    scegli: (d) => { scegli(d, false); },
    zoom: (t) => { if (!tela.hidden) $('zoom').textContent = t; },
  });
  const pz = hookPanZoom($('canvas'), $('layer'), (z) => { if (tela.hidden) $('zoom').textContent = `zoom ${Math.round(z * 100)}%`; });
  $('fitBtn').addEventListener('click', () => { if (tela.hidden) pz.fit(); else mappa.adatta(); });

  const mostraMappa = (): void => {
    tela.hidden = false;
    $('layer').innerHTML = '';
    mappa.mostra(diag, scelto, proposta);
  };
  const sim = collegaSimula({
    pulsante: $('simBtn') as HTMLButtonElement, host: $('layer'), controlli: $('simControlli'), stato,
    dati: () => {
      const d = datiSimula();
      if (d) tela.hidden = true;
      return d;
    },
    ripristina: mostraMappa,
    senzaDati: 'Niente da simulare: prendi prima gli oggetti.',
  });

  /** Per il simulatore: un blocco per ago, nell'ordine di cucitura; gli spostamenti spezzano il filo. */
  function datiSimula(): ReturnType<typeof datiDaStrati> {
    if (!diag) return null;
    const salto = diag.soglie.saltoMm * 1000;
    const strati: ExportLayer[] = [];
    for (const o of diag.sequenza.oggetti) {
      if (!o.punti.length) continue;
      const colore = documento.find((d) => d.indice === o.indice)?.colore ?? '#808080';
      let strato = strati[strati.length - 1];
      if (!strato || strato.color !== colore) { strato = { id: `ago-${o.ago ?? o.indice}`, color: colore, polylines: [] }; strati.push(strato); }
      let linea: Array<{ x: number; y: number }> = [];
      strato.polylines.push(linea);
      for (let i = 0; i < o.punti.length; i++) {
        const p = o.punti[i];
        if (i && Math.hypot(p[0] - o.punti[i - 1][0], p[1] - o.punti[i - 1][1]) >= salto) { linea = []; strato.polylines.push(linea); }
        linea.push({ x: p[0] / 1000, y: p[1] / 1000 });
      }
    }
    return datiDaStrati(strati, { label: 'doppi' });
  }

  const soglie = (): Partial<Soglie> => {
    const so: Partial<Soglie> = {};
    for (const c of CAMPI) {
      const v = leggiCampo($(c.chiave) as HTMLInputElement);
      if (Number.isFinite(v)) so[c.chiave] = v;
    }
    return so;
  };

  // ---- punto per punto ----------------------------------------------------------------------------------------------

  let puntoAgo: number | null = null;
  let filoFinQui = new Float64Array(0);
  /** Per ogni filo, in quale doppio sta: serve a dire «qui ripassa». */
  let doppioDelFilo = new Map<number, { d: Doppio; quale: string }>();
  let cuciTimer = 0;

  const preparaAvanza = (): void => {
    if (!diag) return;
    const q = diag.sequenza, n = q.x.length, salto = diag.soglie.saltoMm * 1000;
    filoFinQui = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      const l = Math.hypot(q.x[i] - q.x[i - 1], q.y[i] - q.y[i - 1]);
      filoFinQui[i] = filoFinQui[i - 1] + (l < salto ? l : 0);
    }
    doppioDelFilo = new Map();
    // prima i primi passaggi e poi i secondi: se un filo è tutti e due, conta che sta ripassando
    for (const d of diag.doppi) for (let i = d.primo.da; i <= d.primo.a; i++) doppioDelFilo.set(i, { d, quale: 'primo' });
    for (const d of diag.doppi) for (let i = d.secondo.da; i <= d.secondo.a; i++) doppioDelFilo.set(i, { d, quale: 'secondo' });
    ($('avanzaPos') as HTMLInputElement).max = String(Math.max(0, n - 1));
    if (puntoAgo !== null) vaiAlPunto(Math.min(puntoAgo, n - 1));
  };

  const fermaCuci = (): void => {
    if (cuciTimer) window.clearInterval(cuciTimer);
    cuciTimer = 0;
    $('cuciBtn').textContent = 'Cuci';
  };

  function vaiAlPunto(i: number): void {
    if (!diag) return;
    const q = diag.sequenza, n = q.x.length;
    puntoAgo = Math.max(0, Math.min(n - 1, i));
    const p = puntoAgo;
    ($('avanzaPos') as HTMLInputElement).value = String(p);
    mappa.ago(p, ($('seguiAgo') as HTMLInputElement).checked);
    const l = p ? Math.hypot(q.x[p] - q.x[p - 1], q.y[p] - q.y[p - 1]) / 1000 : 0;
    const salto = l >= diag.soglie.saltoMm;
    const qui = p ? doppioDelFilo.get(p - 1) : undefined;
    $('avanzaLettura').textContent = `punto ${n0(p)} su ${n0(n - 1)} · oggetto ${q.oggetto[p]} · x ${n2(q.x[p] / 1000)}, y ${n2(q.y[p] / 1000)} · ${salto ? 'spostamento' : 'punto'} ${n1(l)} mm · filo ${n1(filoFinQui[p] / 1e6)} m${qui ? ` · ${qui.quale === 'secondo' ? 'QUI RIPASSA' : 'qui ripasserà dopo'}: doppio di ${n1(qui.d.mm)} mm, ${qui.d.verso}` : ''}`;
  }

  const accendiAvanza = (acceso: boolean): void => {
    fermaCuci();
    $('avanzaBtn').setAttribute('aria-pressed', String(acceso));
    $('avanzaComandi').hidden = !acceso;
    $('avanzaRiga').hidden = !acceso;
    if (acceso) vaiAlPunto(puntoAgo ?? 0);
    else { puntoAgo = null; mappa.ago(null); }
  };

  avanza.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('#avanzaBtn')) { accendiAvanza($('avanzaBtn').getAttribute('aria-pressed') !== 'true'); return; }
    if (t.closest('#cuciBtn')) {
      if (cuciTimer) { fermaCuci(); return; }
      $('cuciBtn').textContent = 'Ferma';
      const alSecondo = Number(($('velocita') as HTMLSelectElement).value);
      // sopra i 25 al secondo si salta qualche punto a ogni giro: l'occhio non li vede comunque
      const ogni = Math.max(40, 1000 / alSecondo), passo = Math.max(1, Math.round(alSecondo * ogni / 1000));
      cuciTimer = window.setInterval(() => {
        if (!diag || (puntoAgo ?? 0) >= diag.sequenza.x.length - 1) { fermaCuci(); return; }
        vaiAlPunto((puntoAgo ?? 0) + passo);
      }, ogni);
      return;
    }
    const b = t.closest<HTMLElement>('[data-passi]');
    if (b) { fermaCuci(); vaiAlPunto((puntoAgo ?? 0) + Number(b.dataset.passi)); }
  });
  $('avanzaPos').addEventListener('input', () => { fermaCuci(); vaiAlPunto(Number(($('avanzaPos') as HTMLInputElement).value)); });
  $('seguiAgo').addEventListener('change', () => { if (puntoAgo !== null) vaiAlPunto(puntoAgo); });
  avanza.addEventListener('keydown', (e) => {
    if (puntoAgo === null || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || (e.target as HTMLElement).id === 'avanzaPos') return;
    e.preventDefault();
    fermaCuci();
    vaiAlPunto(puntoAgo + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 100 : 1));
  });

  // ---- gli oggetti --------------------------------------------------------------------------------------------------

  const spuntati = (): number[] => [...$('oggetti').querySelectorAll<HTMLInputElement>('input:checked')].map((c) => Number(c.value));
  const spunta = (indici: number[]): void => {
    const si = new Set(indici);
    $('oggetti').querySelectorAll<HTMLInputElement>('input').forEach((c) => { c.checked = si.has(Number(c.value)); });
    ($('elencoTesto') as HTMLInputElement).value = scriviElenco(indici);
  };

  const disegnaOggetti = (): void => {
    $('sceltaOggetti').hidden = false;
    $('oggetti').innerHTML = documento.map((o) => `<label class="rg-choice dop-oggetto"><input type="checkbox" value="${o.indice}"><span class="dop-tinta" style="background:${esc(o.colore)}"></span><span class="rg-mono">${o.indice}</span><span class="rg-u-muted">ago ${o.ago ?? '—'} · ${n0(o.punti)} punti</span></label>`).join('');
  };

  const disegnaFinestre = (): void => {
    const sel = $('finestra') as HTMLSelectElement;
    sel.innerHTML = finestre.length
      ? finestre.map((f) => `<option value="${f.porta}">${esc(f.oggetti ? nomeDocumento(f) : 'senza documento')} · ${f.oggetti} oggetti, ${f.selezionati} selezionati</option>`).join('')
      : '<option value="">nessuna finestra risponde</option>';
    if (finestra && finestre.some((f) => f.porta === finestra!.porta)) sel.value = String(finestra.porta);
    finestra = finestre.find((f) => f.porta === Number(sel.value)) ?? null;
  };

  const cerca = async (): Promise<void> => {
    finestre = await finestreAperte();
    disegnaFinestre();
    stato(finestre.length ? 'Pronto' : 'Stilista non risponde: è aperto, con RG Stilista Link installato?');
  };

  /** Tutto da capo su una finestra: l'elenco del documento, la selezione, i punti, i doppi. */
  const prendi = async (): Promise<void> => {
    const mia = ++lettura;
    try {
      await cerca();
      if (mia !== lettura || !finestra) return;
      if (!finestra.oggetti) { stato('In questa finestra non c’è un documento con degli oggetti.'); return; }
      stato('Leggo l’elenco degli oggetti…');
      const quanti = finestra.oggetti;
      const elencoLetto = await elencoDocumento(finestra, (k) => { if (mia === lettura) stato(`Leggo l’elenco degli oggetti… ${k} su ${quanti}`); });
      if (mia !== lettura) return;
      documento = elencoLetto;
      letti.clear();
      disegnaOggetti();
      const selezione = await improntePrescelte(finestra);
      if (mia !== lettura) return;
      const { indici, nonTrovati } = indiciDellaSelezione(documento, selezione);
      spunta(indici);
      if (!indici.length) {
        pulisci();
        stato('In Stilista non c’è niente di selezionato: scegli gli oggetti qui a sinistra, poi «Cerca i doppi».');
        return;
      }
      await cercaDoppi(nonTrovati ? ` (${nonTrovati} oggetti selezionati non riconosciuti: scelti a mano)` : '');
    } catch (e) {
      if (mia === lettura) stato('Stilista: ' + (e as Error).message);
    }
  };

  const cercaDoppi = async (nota = ''): Promise<void> => {
    const indici = spuntati();
    if (!indici.length) { stato('Nessun oggetto scelto.'); return; }
    const mancano = indici.filter((i) => !letti.has(i));
    if (mancano.length) {
      if (!finestra) { stato('Stilista non risponde.'); return; }
      const mia = ++lettura;
      stato('Leggo i punti…');
      const nuovi = await puntiCuciti(finestra, mancano, (k) => { if (mia === lettura) stato(`Leggo i punti… ${k} oggetti su ${mancano.length}`); });
      if (mia !== lettura) return;
      for (const o of nuovi) letti.set(o.indice, o);
    }
    calcola(indici, nota);
  };

  const calcola = (indici: number[], nota = ''): void => {
    const mio = ++giro;
    stato('Cerco i doppi…');
    // un attimo perché la barra di stato si veda: su un ricamo grande ci vuole circa un secondo
    window.setTimeout(() => {
      if (mio !== giro) return;
      const t0 = performance.now();
      sim.ferma();
      const d = diagnosi(indici.map((i) => letti.get(i)!), soglie());
      diag = d;
      const gia = scelto;
      scelto = gia ? d.doppi.find((x) => x.primo.da === gia.primo.da && x.secondo.da === gia.secondo.da) ?? null : null;
      proposta = scelto ? proponi(d, scelto) : null;
      $('vuoto').hidden = true;
      tela.hidden = false;
      $('layer').innerHTML = '';
      mappa.mostra(d, scelto, proposta);
      disegnaRisultato();
      disegnaElenco();
      disegnaDettaglio();
      disegnaConfronto();
      avanza.hidden = false;
      preparaAvanza();
      $('misure').textContent = `${n0(d.riepilogo.punti)} punti · ${n1(d.riepilogo.filoM)} m di filo · ${n0(d.riepilogo.doppiMm)} mm doppi`;
      stato(`${d.riepilogo.doppi === 1 ? "un doppio" : `${n0(d.riepilogo.doppi)} doppi`} su ${indici.length === 1 ? 'un oggetto' : `${indici.length} oggetti`}, in ${n0(performance.now() - t0)} ms${nota}`);
    }, 20);
  };

  const pulisci = (): void => {
    giro++;
    sim.ferma();
    diag = null; scelto = null; proposta = null;
    $('vuoto').hidden = false;
    tela.hidden = false;
    $('layer').innerHTML = '';
    mappa.mostra(null, null);
    disegnaRisultato();
    disegnaElenco();
    disegnaDettaglio();
    disegnaConfronto();
    accendiAvanza(false);
    avanza.hidden = true;
    $('misure').textContent = '';
  };

  // ---- i risultati --------------------------------------------------------------------------------------------------

  /** La distanza fra le righe più usata negli oggetti letti, per dare un metro ai fili contati. */
  const righeUsate = (): number | null => {
    const peso = new Map<number, number>();
    if (!diag) return null;
    for (const o of diag.sequenza.oggetti) {
      const r = documento.find((d) => d.indice === o.indice)?.righeMm;
      if (r) peso.set(r, (peso.get(r) ?? 0) + o.punti.length);
    }
    return [...peso.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };

  const disegnaRisultato = (): void => {
    if (!diag) { $('risultato').innerHTML = ''; return; }
    const r = diag.riepilogo, so = diag.soglie;
    const righe = righeUsate();
    $('risultato').innerHTML = `
      <dt>Filo</dt><dd>${n1(r.filoM)} m</dd>
      <dt>Doppi</dt><dd>${n0(r.doppiMm)} mm</dd>
      <dt>Sul filo</dt><dd>${n2(r.percento)}%</dd>
      <dt>Quanti doppi</dt><dd>${n0(r.doppi)}, su ${n0(r.linee)} linee</dd>
      <dt>Andata e ritorno</dt><dd>${n0(r.andataRitornoMm)} mm</dd>
      <dt>Stesso verso</dt><dd>${n0(r.stessoVersoMm)} mm</dd>
      <dt>Fra oggetti diversi</dt><dd>${n0(r.fraOggettiMm)} mm</dd>
      <dt>Di un punto solo</dt><dd>${n0(r.unPunto)}</dd>
      <dt>Primo passaggio coperto al 100%</dt><dd>${n0(r.primoCopribileMm)} mm</dd>
      <dt>Secondo passaggio coperto al 100%</dt><dd>${n0(r.secondoCopribileMm)} mm</dd>
      <dt>Nessuno dei due al 100%</dt><dd>${n0(r.nessunoCopribileMm)} mm</dd>
      <dt>Fili in ${n1(so.larghezzaFiliMm)} mm, il massimo</dt><dd>${r.filiMax}</dd>
      <dt>Fili in ${n1(so.larghezzaFiliMm)} mm, di solito</dt><dd>${r.filiMediana}</dd>
      ${righe ? `<dt>Una riga ogni ${n2(righe)} mm farebbe</dt><dd>${n0(so.larghezzaFiliMm / righe)} fili</dd>` : ''}
      <dt>Punti di fermatura, non contati</dt><dd>${n0(r.puntiFermatura)}</dd>
      <dt>Spostamenti, non contati</dt><dd>${n0(r.salti)}</dd>
      ${r.puntiAltriTag ? `<dt>Punti con un altro tag</dt><dd>${n0(r.puntiAltriTag)}</dd>` : ''}`;
  };

  const disegnaElenco = (): void => {
    elenco.hidden = !diag;
    if (!diag) { elenco.innerHTML = ''; return; }
    const col = COLONNE.find((c) => c.id === ordine.id) ?? COLONNE[0];
    const righe = [...diag.doppi].sort((a, b) => {
      const va = col.valore(a), vb = col.valore(b);
      const r = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return r * ordine.verso || b.mm - a.mm;
    });
    elenco.innerHTML = `<div class="rg-table-wrap"><table class="rg-table rg-table--compact">
      <thead><tr><th scope="col"></th>${COLONNE.map((c) => `<th scope="col"${c.numero ? ' class="rg-table__numeric"' : ''}${c.id === ordine.id ? ` aria-sort="${ordine.verso > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" class="dop-ordina" data-ordina="${c.id}"${c.aiuto ? ` title="${esc(c.aiuto)}"` : ''}>${c.titolo}${c.id === ordine.id ? (ordine.verso > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead>
      <tbody>${righe.map((d) => `<tr data-doppio="${d.id}"${scelto?.id === d.id ? ' class="dop-scelto"' : ''}><td><button type="button" class="rg-button rg-button--ghost rg-button--small dop-vai" data-doppio="${d.id}" aria-label="Vai al doppio ${d.id + 1}">Vai</button></td>${COLONNE.map((c) => `<td${c.numero ? ' class="rg-table__numeric"' : ''}>${esc(c.cella(d))}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  };

  const riga = (p: Passaggio, nome: string): string => `
      <dt>${nome}: punti</dt><dd>${n0(p.punti)}, ${n1(p.mm)} mm</dd>
      <dt>${nome}: dal punto al punto</dt><dd>${n0(p.da)}–${n0(p.a + 1)}</dd>
      <dt>${nome}: oggetti</dt><dd>${p.oggetti.join(', ')}</dd>
      <dt>${nome}: coperto, lato migliore</dt><dd>${percentuale(p.copertura)}</dd>
      <dt>${nome}: coperto, sui due lati</dt><dd>${percentuale(p.coperturaLati[0])} · ${percentuale(p.coperturaLati[1])}</dd>`;

  const disegnaDettaglio = (): void => {
    if (!scelto) {
      $('dettaglio').innerHTML = `<p class="rg-field__help">${diag?.doppi.length ? 'Scegli un doppio nell’elenco o sulla mappa.' : diag ? 'Nessun doppio con queste soglie.' : 'Scegli un doppio nell’elenco o sulla mappa.'}</p>`;
      return;
    }
    const d = scelto;
    const so = diag!.soglie;
    $('dettaglio').innerHTML = `<dl class="rg-key-value">
      <dt>Verso</dt><dd>${d.verso}</dd>
      <dt>Lunghezza</dt><dd>${n1(d.mm)} mm</dd>
      <dt>Passaggi sulla linea</dt><dd>${d.passaggiLinea}</dd>
      <dt>Stessi fori</dt><dd>${percentuale(d.stessiFori)}</dd>
      <dt>Di un punto solo</dt><dd>${d.unPunto ? 'sì' : 'no'}</dd>
      <dt>Punti in mezzo</dt><dd>${n0(d.puntiInMezzo)}</dd>
      <dt>Fili in ${n1(so.larghezzaFiliMm)} mm</dt><dd>${d.fili.max} al massimo, ${d.fili.mediana} di solito</dd>
      ${riga(d.primo, 'Primo')}
      ${riga(d.secondo, 'Secondo')}
    </dl><div class="rg-cluster dop-spazio"><button type="button" class="rg-button rg-button--ghost rg-button--small" data-al-punto="${d.primo.da}">Cuci dal primo</button><button type="button" class="rg-button rg-button--ghost rg-button--small" data-al-punto="${d.secondo.da}">Cuci dal secondo</button></div>${disegnaProposta()}`;
  };

  /** Come lo sposterei: si vede in rosa sulla mappa. Non va in Stilista, le correzioni si fanno a mano. */
  const disegnaProposta = (): string => {
    const q = proposta;
    if (!q) return '';
    const mm = (v: number): string => n2(v);
    const voci = q.punti.length ? `
      <dt>Quale</dt><dd>il ${q.quale}, ${q.lato}</dd>
      <dt>Zig zag, di lato</dt><dd>da ${n1(q.banda.da)} a ${n1(q.banda.a)} mm</dd>
      <dt>Avanti per gamba</dt><dd>${n1(q.gambaMm)} mm</dd>
      <dt>Coperto</dt><dd>${percentuale(q.copertura)}</dd>
      <dt>Punti da spostare</dt><dd>${n0(q.punti.length)}</dd>
      <dt>Punto, da e a</dt><dd>${mm(q.puntoMinMm)} e ${mm(q.puntoMaxMm)} mm</dd>
      ${q.fuoriLimite ? `<dt>Punti fuori limite</dt><dd>${n0(q.fuoriLimite)}</dd>` : ''}` : '';
    const tabella = q.punti.length ? `<details class="dop-punti"><summary>Tutti i punti da spostare</summary><div class="rg-table-wrap"><table class="rg-table rg-table--compact">
      <thead><tr><th scope="col">Oggetto</th><th scope="col" class="rg-table__numeric">Punto</th><th scope="col" class="rg-table__numeric">Da x, y</th><th scope="col" class="rg-table__numeric">A x, y</th><th scope="col" class="rg-table__numeric">mm</th></tr></thead>
      <tbody>${q.punti.map((v) => `<tr><td>${v.oggetto}</td><td class="rg-table__numeric">${n0(v.puntoOggetto)}</td><td class="rg-table__numeric">${mm(v.da[0])}, ${mm(v.da[1])}</td><td class="rg-table__numeric">${mm(v.a[0])}, ${mm(v.a[1])}</td><td class="rg-table__numeric">${mm(v.scostoMm)}</td></tr>`).join('')}</tbody>
    </table></div></details>` : '';
    return `<h3 class="rg-field__label dop-spazio">Come lo sposterei</h3>
      <p class="rg-field__help">${esc(q.perche)}</p>
      <dl class="rg-key-value">${voci}</dl>
      ${q.punti.length ? '<div class="rg-cluster dop-spazio"><button id="provaBtn" class="rg-button rg-button--outline rg-button--small" type="button">Cosa succederebbe</button></div><div id="esitoProva"></div>' : ''}
      ${tabella}`;
  };

  const voceValutazione = (v: Valutazione): string => `${v.riordinato ? '<p class="rg-field__help">Il ricamo è riordinato: i punti non si corrispondono più uno a uno, quindi qui valgono solo i totali.</p>' : ''}<dl class="rg-key-value">
      ${v.riordinato ? `<dt>Punti, prima e dopo</dt><dd>${n0(v.prima.punti)}, ${n0(v.dopo.punti)}</dd>` : `<dt>Punti spostati</dt><dd>${n0(v.spostati)}</dd>
      <dt>Aggiunti, tolti</dt><dd>${n0(v.aggiunti)}, ${n0(v.tolti)}</dd>`}
      ${v.traslazione[0] || v.traslazione[1] ? `<dt>Copia spostata di</dt><dd>${n1(v.traslazione[0])}, ${n1(v.traslazione[1])} mm</dd>` : ''}
      <dt>Doppi, prima</dt><dd>${n0(v.prima.doppiMm)} mm</dd>
      <dt>Doppi, dopo</dt><dd>${n0(v.dopo.doppiMm)} mm</dd>
      ${v.riordinato ? '' : `<dt>Doppi nuovi, coi fili cambiati</dt><dd>${n0(v.nuoviMm)} mm</dd>
      <dt>Tratti cambiati coperti</dt><dd>${percentuale(v.copertura)}</dd>`}
      <dt>Punti sotto il minimo, prima e dopo</dt><dd>${n0(v.puntiCorti[0])}, ${n0(v.puntiCorti[1])}</dd>
      <dt>Punti oltre il massimo, prima e dopo</dt><dd>${n0(v.puntiLunghi[0])}, ${n0(v.puntiLunghi[1])}</dd>
      <dt>Filo, prima e dopo</dt><dd>${n1(v.prima.filoM)}, ${n1(v.dopo.filoM)} m</dd>
      <dt>Fili in ${n1(diag!.soglie.larghezzaFiliMm)} mm al massimo, prima e dopo</dt><dd>${v.prima.filiMax}, ${v.dopo.filiMax}</dd>
    </dl>`;

  const disegnaConfronto = (): void => {
    ($('dimenticaBtn') as HTMLButtonElement).disabled = !prima;
    if (!prima) { $('confronto').innerHTML = ''; return; }
    if (!diag) { $('confronto').innerHTML = '<p class="rg-field__help">C’è un «prima» da confrontare: riprendi gli oggetti.</p>'; return; }
    const v = valuta(prima, diag.sequenza.oggetti, diag.soglie);
    $('confronto').innerHTML = (v.spostati || v.aggiunti || v.tolti ? '' : '<p class="rg-field__help">Uguale al «prima»: se hai corretto in Stilista, riprendi gli oggetti.</p>')
      + voceValutazione(v)
      + (v.gruppi.length && !v.riordinato ? `<div class="rg-table-wrap dop-spazio"><table class="rg-table rg-table--compact">
      <thead><tr><th scope="col" class="rg-table__numeric">Dal punto</th><th scope="col" class="rg-table__numeric">Punti</th><th scope="col" class="rg-table__numeric">Mosso al più</th><th scope="col" class="rg-table__numeric">Coperto</th></tr></thead>
      <tbody>${v.gruppi.slice(0, 200).map((g) => `<tr><td class="rg-table__numeric">${n0(g.da)}</td><td class="rg-table__numeric">${n0(g.spostati + g.aggiunti)}</td><td class="rg-table__numeric">${n2(g.maxMm)} mm</td><td class="rg-table__numeric">${percentuale(g.copertura)}</td></tr>`).join('')}</tbody>
    </table></div>` : '');
  };

  function scegli(d: Doppio | null, vai: boolean): void {
    scelto = d;
    proposta = d && diag ? proponi(diag, d) : null;
    if (tela.hidden) { sim.ferma(); mostraMappa(); }
    mappa.mostra(diag, scelto, proposta);
    if (d && vai) mappa.vaiA(d);
    elenco.querySelectorAll('tr.dop-scelto').forEach((r) => r.classList.remove('dop-scelto'));
    if (d) {
      const riga = elenco.querySelector(`tr[data-doppio="${d.id}"]`);
      riga?.classList.add('dop-scelto');
      if (!vai) riga?.scrollIntoView({ block: 'nearest' });
    }
    disegnaDettaglio();
  }

  // ---- gli eventi ---------------------------------------------------------------------------------------------------

  elenco.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const ordina = t.closest<HTMLElement>('[data-ordina]');
    if (ordina) {
      const id = ordina.dataset.ordina!;
      ordine = { id, verso: ordine.id === id ? (ordine.verso === 1 ? -1 : 1) : (COLONNE.find((c) => c.id === id)?.numero ? -1 : 1) };
      disegnaElenco();
      return;
    }
    const r = t.closest<HTMLElement>('[data-doppio]');
    if (r && diag) scegli(diag.doppi[Number(r.dataset.doppio)] ?? null, true);
  });

  $('dettaglio').addEventListener('click', (e) => {
    const alPunto = (e.target as HTMLElement).closest<HTMLElement>('[data-al-punto]');
    if (alPunto) { accendiAvanza(true); vaiAlPunto(Number(alPunto.dataset.alPunto)); return; }
    if (!(e.target as HTMLElement).closest('#provaBtn') || !diag || !proposta) return;
    stato('Provo la proposta…');
    const o = diag.sequenza.oggetti, q = proposta, so = diag.soglie;
    window.setTimeout(() => {
      $('esitoProva').innerHTML = voceValutazione(valuta(o, applica(o, q), so));
      stato('Prova fatta qui, solo sui punti letti: Stilista non cambia.');
    }, 20);
  });
  $('tieniBtn').addEventListener('click', () => {
    if (!diag) { stato('Prendi prima gli oggetti.'); return; }
    prima = diag.sequenza.oggetti;
    disegnaConfronto();
    stato('Ora correggi in Stilista, poi riprendi gli oggetti: il confronto è in 05.');
  });
  $('dimenticaBtn').addEventListener('click', () => { prima = null; disegnaConfronto(); });
  $('prendiBtn').addEventListener('click', () => { void prendi(); });
  $('cercaBtn').addEventListener('click', () => { void cerca(); });
  $('finestra').addEventListener('change', () => {
    finestra = finestre.find((f) => f.porta === Number(($('finestra') as HTMLSelectElement).value)) ?? null;
    lettura++;
    documento = [];
    letti.clear();
    $('sceltaOggetti').hidden = true;
    pulisci();
  });
  $('demoBtn').addEventListener('click', () => {
    lettura++;
    const es = ricamoEsempio();
    documento = es.map((o) => ({ indice: o.indice, ago: o.ago, colore: o.colore, punti: o.punti.length, righeMm: o.righeMm, impronta: '' }));
    letti.clear();
    for (const o of es) letti.set(o.indice, o);
    disegnaOggetti();
    spunta(es.map((o) => o.indice));
    calcola(es.map((o) => o.indice), ' (ricamo di esempio, non viene da Stilista)');
  });
  $('apriPunti').addEventListener('change', () => {
    const scelto = ($('apriPunti') as HTMLInputElement).files?.[0];
    if (!scelto) return;
    scelto.text().then((testo) => {
      const letto = oggettiDaFile(testo);
      lettura++;
      const prendi = documento;
      documento = letto.map((o) => ({ indice: o.indice, ago: o.ago, colore: prendi.find((d) => d.indice === o.indice)?.colore ?? '#808080', punti: o.punti.length, righeMm: prendi.find((d) => d.indice === o.indice)?.righeMm ?? null, impronta: '' }));
      letti.clear();
      for (const o of letto) letti.set(o.indice, o);
      disegnaOggetti();
      spunta(letto.map((o) => o.indice));
      calcola(letto.map((o) => o.indice), ` (dal file ${scelto.name}, non da Stilista)`);
    }).catch((e: Error) => stato(`${scelto.name}: ${e.message}`));
    ($('apriPunti') as HTMLInputElement).value = '';
  });
  $('oggetti').addEventListener('change', () => { ($('elencoTesto') as HTMLInputElement).value = scriviElenco(spuntati()); });
  $('elencoTesto').addEventListener('change', () => { spunta(leggiElenco(($('elencoTesto') as HTMLInputElement).value, documento.length)); });
  $('tuttiBtn').addEventListener('click', () => { spunta(documento.map((o) => o.indice)); });
  $('nessunoBtn').addEventListener('click', () => { spunta([]); });
  $('cercaDoppiBtn').addEventListener('click', () => {
    const mia = lettura + 1;
    cercaDoppi().catch((e: Error) => { if (mia === lettura) stato('Stilista: ' + e.message); });
  });
  for (const c of CAMPI) {
    $(c.chiave).addEventListener('change', () => { if (diag) calcola(diag.sequenza.oggetti.map((o) => o.indice)); });
  }
  $('sogliePartenzaBtn').addEventListener('click', () => {
    for (const c of CAMPI) impostaNumero($(c.chiave) as HTMLInputElement, SOGLIE_DI_SERIE[c.chiave]);
    if (diag) calcola(diag.sequenza.oggetti.map((o) => o.indice));
  });

  disegnaRisultato();
  // aperta dal pulsante di Stilista (?stilista=<porta>) prende subito la selezione, come gli altri tool
  if (portaDaIndirizzo()) void prendi();
  else void cerca();
}

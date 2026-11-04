// La mappa dei doppi sul ricamo. È una tela perché un ricamo vero ha centinaia di migliaia di punti, e perché per vedere
// se due fili cadono sugli stessi fori serve uno zoom ben oltre quello comune del pannello (8×).
//
// Il ricamo è grigio; i doppi prendono il colore dell'ordine di cucitura: freddo i primi, caldo gli ultimi.
import type { Diagnosi, Doppio, Passaggio } from './doppi';
import type { Proposta } from './proposta';

/** La scala dell'ordine di cucitura, dal primo punto all'ultimo. */
export const SCALA_ORDINE = ['#2b4bb8', '#14919b', '#5c9e1e', '#d98a00', '#d7263d', '#8e1b8e'];

function coloreOrdine(quota: number): string {
  const t = Math.min(1, Math.max(0, quota)) * (SCALA_ORDINE.length - 1);
  const k = Math.min(SCALA_ORDINE.length - 2, Math.floor(t));
  const f = t - k;
  const canale = (c: string, i: number): number => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const mix = (i: number): number => Math.round(canale(SCALA_ORDINE[k], i) * (1 - f) + canale(SCALA_ORDINE[k + 1], i) * f);
  return `rgb(${mix(0)},${mix(1)},${mix(2)})`;
}

function stessoRicamo(a: Diagnosi, b: Diagnosi): boolean {
  const p = a.sequenza, q = b.sequenza, n = p.x.length;
  return n === q.x.length && (!n || (p.x[0] === q.x[0] && p.y[0] === q.y[0] && p.x[n - 1] === q.x[n - 1] && p.y[n - 1] === q.y[n - 1]));
}

export interface Mappa {
  mostra(d: Diagnosi | null, scelto: Doppio | null, proposta?: Proposta | null): void;
  /** Dove è arrivato l'ago, per seguire la cucitura punto per punto. null: la mappa torna normale. */
  ago(punto: number | null, segui?: boolean): void;
  /** Tutto il ricamo nella tela. */
  adatta(): void;
  /** Il doppio al centro della tela, grande quanto entra. */
  vaiA(d: Doppio): void;
}

const CARTA = '#f7f6f3', RICAMO = '#d4d3cf', SCELTO = '#111111', PROPOSTA = '#e6007e', CUCITO = '#55544f', AGO = '#ff5a00';
const PX_MM_MAX = 400;
const PX_MM_SEGUI = 12;
const SOTTO_SPOSTAMENTO_UM = (d: Diagnosi): number => d.soglie.saltoMm * 1000;

export function montaMappa(tela: HTMLCanvasElement, avvisi: { scegli(d: Doppio | null): void; zoom(testo: string): void }): Mappa {
  const g = tela.getContext('2d')!;
  let diag: Diagnosi | null = null;
  let scelto: Doppio | null = null;
  let proposta: Proposta | null = null;
  let puntoAgo: number | null = null;
  let cx = 0, cy = 0, scala = 1, scalaIntera = 1; // il centro della vista in mm, e i pixel per mm
  let richiesto = false;

  const lato = (): { w: number; h: number; r: number } => {
    const r = window.devicePixelRatio || 1;
    return { w: tela.clientWidth, h: tela.clientHeight, r };
  };

  const tratto = (p: Passaggio): void => {
    const { x, y } = diag!.sequenza;
    const { w, h } = lato();
    g.moveTo((x[p.da] / 1000 - cx) * scala + w / 2, (y[p.da] / 1000 - cy) * scala + h / 2);
    for (let i = p.da + 1; i <= p.a + 1; i++) g.lineTo((x[i] / 1000 - cx) * scala + w / 2, (y[i] / 1000 - cy) * scala + h / 2);
  };

  const disegna = (): void => {
    richiesto = false;
    const { w, h, r } = lato();
    if (tela.width !== Math.round(w * r) || tela.height !== Math.round(h * r)) { tela.width = Math.round(w * r); tela.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0);
    g.fillStyle = CARTA;
    g.fillRect(0, 0, w, h);
    if (!diag) return;
    const { x, y } = diag.sequenza;
    const n = x.length;
    const salto = SOTTO_SPOSTAMENTO_UM(diag);
    const x0 = cx - w / 2 / scala, x1 = cx + w / 2 / scala, y0 = cy - h / 2 / scala, y1 = cy + h / 2 / scala;

    // il ricamo: a pacchi, un tracciato solo con centinaia di migliaia di pezzi è lentissimo
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = RICAMO;
    g.lineWidth = Math.max(0.5, Math.min(1.2, scala * 0.2));
    g.beginPath();
    let pezzi = 0;
    for (let i = 0; i + 1 < n; i++) {
      const ax = x[i] / 1000, ay = y[i] / 1000, bx = x[i + 1] / 1000, by = y[i + 1] / 1000;
      if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
      if (Math.hypot(bx - ax, by - ay) * 1000 >= salto) continue;
      g.moveTo((ax - cx) * scala + w / 2, (ay - cy) * scala + h / 2);
      g.lineTo((bx - cx) * scala + w / 2, (by - cy) * scala + h / 2);
      if (++pezzi >= 4000) { g.stroke(); g.beginPath(); pezzi = 0; }
    }
    g.stroke();

    // i doppi, nell'ordine in cui sono cuciti: chi viene dopo sta sopra
    const fuori = (d: Doppio): boolean => d.riquadro.maxX < x0 || d.riquadro.minX > x1 || d.riquadro.maxY < y0 || d.riquadro.minY > y1;
    const passaggi: Array<{ p: Passaggio; primo: boolean }> = [];
    for (const d of diag.doppi) if (!fuori(d)) passaggi.push({ p: d.primo, primo: true }, { p: d.secondo, primo: false });
    passaggi.sort((a, b) => a.p.da - b.p.da);
    g.lineWidth = Math.max(1.6, Math.min(6, scala * 0.35));
    g.setLineDash([]);
    for (const { p } of passaggi) {
      g.strokeStyle = coloreOrdine((p.da + p.a) / 2 / Math.max(1, n - 1));
      g.beginPath();
      tratto(p);
      g.stroke();
    }

    // la cucitura fin qui: scura. Il punto di adesso è spesso, e se è uno spostamento è a tratti
    if (puntoAgo !== null) {
      const fino = Math.min(puntoAgo, n - 1);
      const px = (i: number): number => (x[i] / 1000 - cx) * scala + w / 2, py = (i: number): number => (y[i] / 1000 - cy) * scala + h / 2;
      g.strokeStyle = CUCITO;
      g.lineWidth = Math.max(0.7, Math.min(2, scala * 0.25));
      g.beginPath();
      let insieme = 0;
      for (let i = 0; i < fino; i++) {
        const ax = x[i] / 1000, ay = y[i] / 1000, bx = x[i + 1] / 1000, by = y[i + 1] / 1000;
        if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
        if (Math.hypot(bx - ax, by - ay) * 1000 >= salto) continue;
        g.moveTo(px(i), py(i));
        g.lineTo(px(i + 1), py(i + 1));
        if (++insieme >= 4000) { g.stroke(); g.beginPath(); insieme = 0; }
      }
      g.stroke();
      if (fino > 0) {
        const lungo = Math.hypot(x[fino] - x[fino - 1], y[fino] - y[fino - 1]) >= salto;
        g.setLineDash(lungo ? [6, 5] : []);
        g.beginPath(); g.moveTo(px(fino - 1), py(fino - 1)); g.lineTo(px(fino), py(fino));
        g.strokeStyle = AGO; g.lineWidth = Math.max(3, Math.min(8, scala * 0.5)); g.stroke();
        g.setLineDash([]);
      }
      g.beginPath(); g.arc(px(fino), py(fino), 6, 0, Math.PI * 2);
      g.fillStyle = '#ffffff'; g.fill();
      g.strokeStyle = AGO; g.lineWidth = 2.5; g.stroke();
    }

    if (scelto) {
      // il primo pieno, il secondo a tratti sopra: se cadono sulla stessa linea si vedono tutti e due
      g.lineWidth = Math.max(4, Math.min(10, scala * 0.6));
      g.strokeStyle = SCELTO;
      g.beginPath(); tratto(scelto.primo); tratto(scelto.secondo); g.stroke();
      g.lineWidth = Math.max(2.4, Math.min(7, scala * 0.4));
      g.strokeStyle = coloreOrdine((scelto.primo.da + scelto.primo.a) / 2 / Math.max(1, n - 1));
      g.beginPath(); tratto(scelto.primo); g.stroke();
      g.setLineDash([g.lineWidth * 3, g.lineWidth * 3]);
      g.strokeStyle = coloreOrdine((scelto.secondo.da + scelto.secondo.a) / 2 / Math.max(1, n - 1));
      g.beginPath(); tratto(scelto.secondo); g.stroke();
      g.setLineDash([]);
      // i fori e il verso, quando c'è spazio per vederli
      if (scala >= 4) {
        for (const p of [scelto.primo, scelto.secondo]) {
          for (let i = p.da; i <= p.a + 1; i++) {
            const px = (x[i] / 1000 - cx) * scala + w / 2, py = (y[i] / 1000 - cy) * scala + h / 2;
            if (px < -8 || px > w + 8 || py < -8 || py > h + 8) continue;
            g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2);
            g.fillStyle = '#ffffff'; g.fill();
            g.strokeStyle = SCELTO; g.lineWidth = 1.2; g.stroke();
          }
          for (let i = p.da; i <= p.a; i++) {
            const ax = (x[i] / 1000 - cx) * scala + w / 2, ay = (y[i] / 1000 - cy) * scala + h / 2;
            const bx = (x[i + 1] / 1000 - cx) * scala + w / 2, by = (y[i + 1] / 1000 - cy) * scala + h / 2;
            const l = Math.hypot(bx - ax, by - ay);
            if (l < 28) continue;
            const ux = (bx - ax) / l, uy = (by - ay) / l;
            // la freccia del primo sta da un lato, quella del secondo dall'altro: in andata e ritorno si leggono entrambe
            // (il lato è della mappa, non del filo: in andata e ritorno i due versi sono opposti)
            const giu = (Math.abs(uy) > Math.abs(ux) ? -uy : ux) > 0 ? 1 : -1;
            const lat = (p === scelto.primo ? 9 : -9) * giu;
            const mx = (ax + bx) / 2 - uy * lat, my = (ay + by) / 2 + ux * lat;
            g.beginPath();
            g.moveTo(mx - ux * 6 - uy * 4, my - uy * 6 + ux * 4); g.lineTo(mx, my); g.lineTo(mx - ux * 6 + uy * 4, my - uy * 6 - ux * 4);
            g.strokeStyle = SCELTO; g.lineWidth = 1.4; g.stroke();
          }
        }
      }
    }
    // la proposta: come andrebbe il passaggio, coi punti nuovi. Gli estremi restano dov'erano.
    if (scelto && proposta?.punti.length) {
      const p = proposta.quale === 'primo' ? scelto.primo : scelto.secondo;
      const px = (mm: number): number => (mm - cx) * scala + w / 2, py = (mm: number): number => (mm - cy) * scala + h / 2;
      g.beginPath();
      g.moveTo(px(x[p.da] / 1000), py(y[p.da] / 1000));
      for (const q of proposta.punti) g.lineTo(px(q.a[0]), py(q.a[1]));
      g.lineTo(px(x[p.a + 1] / 1000), py(y[p.a + 1] / 1000));
      g.strokeStyle = PROPOSTA; g.lineWidth = Math.max(1.8, Math.min(5, scala * 0.3)); g.stroke();
      if (scala >= 2) {
        for (const q of proposta.punti) {
          g.beginPath(); g.arc(px(q.a[0]), py(q.a[1]), 3, 0, Math.PI * 2);
          g.fillStyle = '#ffffff'; g.fill();
          g.strokeStyle = PROPOSTA; g.lineWidth = 1.4; g.stroke();
        }
      }
    }
    avvisi.zoom(`zoom ${Math.round(scala / scalaIntera * 100).toLocaleString('it-IT')}%`);
  };

  const ridisegna = (): void => {
    if (richiesto) return;
    richiesto = true;
    requestAnimationFrame(disegna);
  };

  const inquadra = (minX: number, minY: number, maxX: number, maxY: number, margine: number): number => {
    const { w, h } = lato();
    cx = (minX + maxX) / 2; cy = (minY + maxY) / 2;
    return Math.min(w / Math.max(1e-6, maxX - minX + margine * 2), h / Math.max(1e-6, maxY - minY + margine * 2));
  };

  const adatta = (): void => {
    if (!diag || !diag.sequenza.x.length) return;
    const { x, y } = diag.sequenza;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (let i = 0; i < x.length; i++) { a = Math.min(a, x[i]); c = Math.max(c, x[i]); b = Math.min(b, y[i]); d = Math.max(d, y[i]); }
    scala = inquadra(a / 1000, b / 1000, c / 1000, d / 1000, 3);
    scalaIntera = scala;
    ridisegna();
  };

  // ---- trascinare, la rotella, un clic che sceglie -----------------------------------------------------------------
  // Si fermano qui: sotto c'è il pan/zoom comune, che serve solo al simulatore quando questa tela è nascosta.
  let premuto = false, mosso = false, px0 = 0, py0 = 0;
  tela.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    premuto = true; mosso = false; px0 = e.clientX; py0 = e.clientY;
    tela.setPointerCapture(e.pointerId);
    tela.classList.add('is-dragging');
  });
  tela.addEventListener('pointermove', (e) => {
    if (!premuto) return;
    e.stopPropagation();
    if (Math.abs(e.clientX - px0) + Math.abs(e.clientY - py0) > 3) mosso = true;
    if (!mosso) return;
    cx -= (e.clientX - px0) / scala; cy -= (e.clientY - py0) / scala;
    px0 = e.clientX; py0 = e.clientY;
    ridisegna();
  });
  const lascia = (e: PointerEvent): void => {
    e.stopPropagation();
    premuto = false;
    tela.classList.remove('is-dragging');
    if (mosso || e.type !== 'pointerup' || !diag) return;
    const b = tela.getBoundingClientRect();
    const { w, h } = lato();
    avvisi.scegli(doppioVicino((e.clientX - b.left - w / 2) / scala + cx, (e.clientY - b.top - h / 2) / scala + cy, 8 / scala));
  };
  tela.addEventListener('pointerup', lascia);
  tela.addEventListener('pointercancel', lascia);
  tela.addEventListener('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const b = tela.getBoundingClientRect();
    const { w, h } = lato();
    const qx = e.clientX - b.left - w / 2, qy = e.clientY - b.top - h / 2;
    const prima = scala;
    scala = Math.min(PX_MM_MAX, Math.max(scalaIntera * 0.5, scala * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
    cx += qx / prima - qx / scala; cy += qy / prima - qy / scala;
    ridisegna();
  }, { passive: false });

  /** Il doppio con un filo più vicino al punto, entro `entro` mm. */
  function doppioVicino(xq: number, yq: number, entro: number): Doppio | null {
    if (!diag) return null;
    const { x, y } = diag.sequenza;
    const qx = xq * 1000, qy = yq * 1000;
    let migliore: Doppio | null = null, dMin = entro * 1000;
    for (const d of diag.doppi) {
      if (xq < d.riquadro.minX - entro || xq > d.riquadro.maxX + entro || yq < d.riquadro.minY - entro || yq > d.riquadro.maxY + entro) continue;
      for (const p of [d.primo, d.secondo]) {
        for (let i = p.da; i <= p.a; i++) {
          const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], q = dx * dx + dy * dy;
          const t = q > 0 ? Math.min(1, Math.max(0, ((qx - x[i]) * dx + (qy - y[i]) * dy) / q)) : 0;
          const dist = Math.hypot(qx - x[i] - t * dx, qy - y[i] - t * dy);
          if (dist < dMin) { dMin = dist; migliore = d; }
        }
      }
    }
    return migliore;
  }

  new ResizeObserver(() => ridisegna()).observe(tela);

  return {
    mostra(d, s, prop = null) {
      // cambiando una soglia il ricamo è lo stesso: la vista resta dov'è
      const nuovo = d !== null && (!diag || !stessoRicamo(diag, d));
      diag = d; scelto = s; proposta = prop;
      if (nuovo) adatta(); else ridisegna();
    },
    adatta,
    ago(punto, segui = false) {
      puntoAgo = punto;
      if (punto !== null && segui && diag) {
        const { w, h } = lato();
        const ax = diag.sequenza.x[punto] / 1000, ay = diag.sequenza.y[punto] / 1000;
        // da vicino, se non lo si è già; e la vista si muove solo quando l'ago sta per uscire
        if (scala < PX_MM_SEGUI) { scala = PX_MM_SEGUI; cx = ax; cy = ay; }
        if (Math.abs(ax - cx) * scala > w * 0.35 || Math.abs(ay - cy) * scala > h * 0.35) { cx = ax; cy = ay; }
      }
      ridisegna();
    },
    vaiA(d) {
      // qualche millimetro attorno, così si vede cosa gli passa di fianco; e mai così vicino da perdere i fori vicini
      const r = d.riquadro;
      scala = Math.min(PX_MM_MAX, inquadra(r.minX, r.minY, r.maxX, r.maxY, Math.max(3, 0.1 * Math.max(r.maxX - r.minX, r.maxY - r.minY))));
      ridisegna();
    },
  };
}

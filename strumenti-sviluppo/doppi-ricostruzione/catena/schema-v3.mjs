// Il primo caso con lo schema del v3, sul contorno esatto. Nessuna chiamata a Stilista. Le lingue sono simulate.
// Sinistra dall'alto in basso: strada dal bordo alla punta, raso di ritorno fino al bordo, l'ultima colonna porta alla lingua dopo. Corpo da sinistra a destra. Destra a seguire.
// Ambiente: BORDO_S, BORDO_D (x dei due bordi), USCITA (file).
import { readFileSync, writeFileSync } from 'node:fs';
import { fori, inForo, ring, lingue, colonne, piene, XL, XR, delGambo, BASE_COL, PASSO_COL, giro, ricorda, libero, segnaCucita, azzeraFatti, aVista, dentroCorpo } from './piano.mjs';
import { controllo } from './controllo-contorno.mjs';
const O = (process.cwd().split(String.fromCharCode(92)).join('/') + '/');
const { diagnosi } = await import('file:///' + O + 'motore.mjs');
const PUNTO = Number(process.env.PUNTO ?? 3.2), SFASA = Number(process.env.SFASA ?? 0.7), MIN = Number(process.env.MIN_FORO ?? 1.0), TAN = Math.tan(12 * Math.PI / 180), LIMITE_CONTATTO = 2.05;
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const interseca = (pol, x) => { const ys = []; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } ys.sort((p, q) => p - q); const o = []; for (let i = 0; i + 1 < ys.length; i += 2) if (ys[i + 1] - ys[i] >= 0.5) o.push([ys[i], ys[i + 1]]); return o; };
// il bordo è una colonna del corpo vero, non del gambo (che sta solo sopra la prima lingua o sotto l'ultima)
const colDi = (x) => colonne.filter((c) => !delGambo(c.x)).reduce((b, c) => (Math.abs(c.x - x) < Math.abs(b.x - x) ? c : b));
const cS = colDi(Number(process.env.BORDO_S ?? 211.1)), cD = colDi(Number(process.env.BORDO_D ?? 218.1));
const REALE = process.env.REALE === '1';
const REP = { tolte: [], tolteMm2: 0, salti: 0, saltiMm: 0, saltoMax: 0, senzaStrada: 0, saltiLunghi: [] };
azzeraFatti(); for (const c of colonne) for (const [a, b] of c.int) ricorda([c.x, a], [c.x, b]);
const seq = []; let pt = null, tipo = 'bordo';
const metti = (p) => { const u = pt[pt.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) >= MIN) pt.push(p); };
const chiudi = () => { if (pt && pt.length > 1) seq.push({ tipo, punti: pt }); pt = pt ? [pt[pt.length - 1]] : null; };
const riga = (k, x, y0, y1) => { const lo = Math.min(y0, y1), hi = Math.max(y0, y1), f = fase(k), o = []; for (let m = Math.ceil((lo - f) / PUNTO); m * PUNTO + f < hi; m++) { const y = m * PUNTO + f; if (y - lo >= MIN && hi - y >= MIN) o.push(y); } if (y1 < y0) o.reverse(); for (const y of o) metti([x, y]); metti([x, y1]); segnaCucita(k, y0, y1); };
/** Il foro della colonna k più vicino all'altezza y: spezzando lì la giunta non si vede, e fra colonne vicine i fori sono sfalsati. */
const foro = (k, y) => { const f = fase(k); return Math.round((y - f) / PUNTO) * PUNTO + f; };
/** Dove parte davvero una colonna che comincia al bordo s e va verso e: il primo foro almeno R dentro, come il raso vero. */
const partenza = (k, s_, e) => { const L = Math.abs(e - s_), R = L > 150 ? 5 : 2.3; if (L < 2 * R) return s_; const f = fase(k), v = Math.sign(e - s_); let m = v > 0 ? Math.ceil((s_ + R - f) / PUNTO) : Math.floor((s_ - R - f) / PUNTO); const y = m * PUNTO + f; return Math.abs(y - s_) < L - 1.5 ? y : s_; };
const fuoriTratto = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 0.25)); for (let i = 1; i < n; i++) { const q = i / n; if (q * l < 0.35 || (1 - q) * l < 0.35) continue; if (!dentroCorpo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)) return true; } return false; };
const aPassi = (v) => { for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / PUNTO)); for (let k = 1; k <= n; k++) metti([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } };
const CORTO_RIPIDO = Number(process.env.CORTO_RIPIDO ?? 3), TOGLI = Number(process.env.TOGLI ?? 35), SPALLA = Number(process.env.SPALLA ?? 12), CORTO = Number(process.env.CORTO ?? 6), PONTE = Number(process.env.PONTE ?? 2);
/** Spostamento nel corpo, come le correzioni di Lorenzo: un punto corto e dritto. Se attraversa una punta di rientranza strettissima la chiude, e si conta. Se deve girare, un solo vertice. Solo i salti lunghi vanno a zig zag. */
/** Il passaggio coperto: sempre a zig zag, ogni tratto almeno 12 gradi dalle colonne, sul non cucito se si può. */
function aZigzag(a, b, seg) {
  const dy = b[1] - a[1], dx = b[0] - a[0], tot = Math.abs(dy);
  for (const rigido of [true, false]) for (const passo of [7.8, 6, 5, 4]) {
    const n = Math.max(2, Math.round(tot / passo)), tratto = tot / n, amp = Math.max(0.5, 1.15 * TAN * tratto);
    for (let d = amp; d < (tot < 15 ? 5 : 8); d += 0.15) for (const sg of [seg, -seg]) {
      const v = [a]; for (let i = 1; i < n; i++) v.push([a[0] + dx * i / n + sg * (i % 2 ? d : d - amp), a[1] + dy * i / n]); v.push(b);
      let ok = true; for (let i = 1; i < v.length && ok; i++) { ok = (i === v.length - 1 || dentroCorpo(v[i][0], v[i][1])) && !fuoriTratto(v[i - 1], v[i]); }
      if (ok && (!rigido || (libero(v) && !aVista(v)))) { if (!rigido) REP.verticeSopra = (REP.verticeSopra ?? 0) + 1; return v; }
    }
  }
  return null;
}
const vai = (b, seg) => {
  const a = pt[pt.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < MIN) return;
  const fuori = fuoriTratto(a, b), ripido = Math.abs(b[1] - a[1]) > CORTO_RIPIDO && Math.abs(b[0] - a[0]) < TAN * Math.abs(b[1] - a[1]);
  if (!fuori && !ripido && l <= CORTO) { ricorda(a, b); aPassi([a, b]); REP.dritti = (REP.dritti ?? 0) + 1; return; }
  if (fuori && l <= PONTE) { ricorda(a, b); metti(b); REP.ponti = (REP.ponti ?? 0) + 1; REP.pontiMm = (REP.pontiMm ?? 0) + l; return; }
  let via = aZigzag(a, b, seg);
  if (via) REP.vertice = (REP.vertice ?? 0) + 1;
  if (!via) { const g = giro(a, b, seg); if (g) via = g; else { via = [a, b]; REP.senzaStrada++; REP.senzaStradaDove = `${a[0].toFixed(1)},${a[1].toFixed(1)}>${b[0].toFixed(1)},${b[1].toFixed(1)}`; } }
  for (let i = 1; i < via.length; i++) ricorda(via[i - 1], via[i]);
  let t = 0; for (let i = 1; i < via.length; i++) t += Math.hypot(via[i][0] - via[i - 1][0], via[i][1] - via[i - 1][1]);
  REP.salti++; REP.saltiMm += t; REP.saltoMax = Math.max(REP.saltoMax, t); if (t > 15) REP.saltiLunghi.push(`${t.toFixed(0)}@${a[0].toFixed(1)},${a[1].toFixed(0)}>${b[0].toFixed(1)},${b[1].toFixed(0)}`);
  aPassi(via);
};
/** Una colonna del raso: se viene subito dopo quella accanto, parte dentro con un punto solo; altrimenti si arriva al suo inizio. */
const cucitura = (g, diSeguito, seg) => { const u = pt[pt.length - 1];
  if (diSeguito) { const yS = partenza(g.k, g.s, g.e), b = [g.x, yS], l = Math.hypot(b[0] - u[0], b[1] - u[1]); if (l <= 7 && !fuoriTratto(u, b)) { ricorda(u, b); metti(b); riga(g.k, g.x, yS, g.e); REP.rientri = (REP.rientri ?? 0) + 1; return; } }
  vai([g.x, g.s], seg); riga(g.k, g.x, g.s, g.e); };
/** Il contorno di una lingua col suo vuoto. Se il vuoto attraversa il taglio entra dal taglio; se sta dentro, una linea di spessore zero nel verso delle colonne lo collega al bordo. */
function conVuoti(arco, l) {
  const tx = arco[0][0], yE = arco[arco.length - 1][1], yS = arco[0][1], ya = Math.min(yE, yS), yb = Math.max(yE, yS), lato = tx < Number(process.env.CENTRO ?? 214.5) ? 'S' : 'D';
  const dentroArco = (x, y) => { let c = false; const pol = arco; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  let esito = arco, chiuso = null;
  for (const f of fori) {
    const P = f.punti, attr = P[0] && f.box[0] < tx && f.box[1] > tx;
    if (attr) { // incroci col taglio
      const inc = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[0] < tx) !== (b[0] < tx)) inc.push({ i, y: a[1] + (b[1] - a[1]) * (tx - a[0]) / (b[0] - a[0]) }); }
      if (inc.length !== 2) continue; const [u, v] = inc.sort((p, q) => p.y - q.y); if (v.y <= ya || u.y >= yb) continue;
      if (u.y < ya + 0.5 || v.y > yb - 0.5) REP.foriSulBordo = (REP.foriSulBordo ?? 0) + 1;
      // la parte del vuoto dalla parte della lingua, fra i due incroci
      const fuori = (q) => (lato === 'S' ? q[0] < tx : q[0] > tx), giro1 = [], giro2 = []; for (let k = u.i + 1; ; k++) { const q = P[k % P.length]; giro1.push(q); if (k % P.length === v.i) break; } for (let k = v.i + 1; ; k++) { const q = P[k % P.length]; giro2.push(q); if (k % P.length === u.i) break; }
      let pezzo = giro1.every(fuori) ? giro1 : giro2; const daU = pezzo === giro1;
      // chiusura del contorno: dall'ultimo punto dell'arco, lungo il taglio, attorno al vuoto, lungo il taglio fino al primo
      const scendo = yS > yE; let seq_ = daU ? pezzo : [...pezzo].reverse(); if (!scendo) seq_ = [...seq_].reverse();
      const p1 = [tx, scendo ? u.y : v.y], p2 = [tx, scendo ? v.y : u.y];
      esito = [...esito, p1, ...seq_, p2];
      // il filo entra ed esce dal tratto di taglio più lungo
      const sopra = Math.max(0, u.y - ya), sotto = Math.max(0, yb - v.y); chiuso = { tipo: 'taglio', tratto: sopra >= sotto ? [ya, Math.min(u.y, yb)] : [Math.max(v.y, ya), yb] };
      REP.foriTaglio = (REP.foriTaglio ?? 0) + 1;
    } else if (P.every((q) => dentroArco(q[0], q[1]))) { // dentro: il punto più alto del vuoto, su dritto fino al contorno
      // il vuoto gira al contrario del bordo esterno, se no Stilista lo riempie
      const verso = (Q) => { let s = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) s += Q[j][0] * Q[i][1] - Q[i][0] * Q[j][1]; return Math.sign(s); }; const P = verso(f.punti) === verso(esito) ? [...f.punti].reverse() : f.punti;
      let alto = 0; P.forEach((q, i) => { if (q[1] < P[alto][1]) alto = i; }); const T = P[alto]; let best = null; for (let i = 0; i + 1 < esito.length; i++) { const a = esito[i], b = esito[i + 1]; if ((a[0] > T[0]) === (b[0] > T[0])) continue; const y = a[1] + (b[1] - a[1]) * (T[0] - a[0]) / (b[0] - a[0]); if (y < T[1] && (!best || y > best.y)) best = { i, y }; }
      if (!best) continue; const anello = [...P.slice(alto), ...P.slice(0, alto), T], ponte = [T[0], best.y];
      esito = [...esito.slice(0, best.i + 1), ponte, ...anello, ponte, ...esito.slice(best.i + 1)]; chiuso = chiuso ?? { tipo: 'dentro' }; REP.foriDentro = (REP.foriDentro ?? 0) + 1;
    }
  }
  return { arco: esito, chiuso };
}
/** Le rientranze fra una lingua e l'altra: fin dove arrivano e a che altezza finiscono. */
function confini(tongues, nome) {
  const ord = [...tongues].sort((p, q) => p.y0 - q.y0), cols = [...colonne].sort((p, q) => (nome === 'S' ? p.x - q.x : q.x - p.x)), out = [];
  for (let i = 0; i + 1 < ord.length; i++) { const ya = (ord[i].y0 + ord[i].y1) / 2, yb = (ord[i + 1].y0 + ord[i + 1].y1) / 2; let apice = null, y = (ord[i].y1 + ord[i + 1].y0) / 2;
    for (const c of cols) { if (nome === 'S' ? c.x > Number(process.env.CENTRO ?? 214.5) : c.x < Number(process.env.CENTRO ?? 214.5)) break; if (nome === 'S' ? c.x < XL : c.x > XR) continue; let g = null; for (let k = 0; k + 1 < c.int.length; k++) { const lo = c.int[k][1], hi = c.int[k + 1][0]; if (hi > ya && lo < yb && (!g || hi - lo > g[1] - g[0])) g = [lo, hi]; } if (g) { apice = c.x; y = (g[0] + g[1]) / 2; } }
    out.push({ y, apice }); }
  return { ord, confini: out };
}
/**
 * La colonna di bordo di ogni lingua (Lorenzo, 2026-11-25: «non si può spostare un po' di più la linea che divide le lingue dal
 * centrale? per ogni lingua una valutazione con la successiva»). Le colonne fra la punta di una rientranza e il bordo sono
 * spezzate fra la lingua sopra e quella sotto: lì stanno gli agganci verticali. Il bordo di ogni lingua sta subito oltre la più
 * profonda delle sue due rientranze, mai più verso il centro del bordo del lato. Come il v3, dove la colonna di viaggio non è
 * sempre alla stessa x. Le colonne fra quel bordo e il bordo del lato, in quella lingua, sono corpo. Provato e spento di base: si accende con BORDO_LINGUA=1 (o min).
 */
function bordiLato(tongues, nome, B) {
  const { ord, confini: conf } = confini(tongues, nome), n = ord.length, s = nome === 'S' ? 1 : -1;
  const vere = colonne.filter((c) => !delGambo(c.x));
  const bordi = ord.map((_, i) => {
    if (!['1', 'min'].includes(process.env.BORDO_LINGUA ?? '0')) return B; // spento di base: vedi sapere, 2026-11-25
    if (process.env.BORDO_CAPI !== '1' && (i === 0 || i === n - 1)) return B; // sopra la prima lingua e sotto l'ultima il lato continua: resta il bordo del lato
    const ap = [conf[i - 1], conf[i]].filter(Boolean).map((c) => c.apice); if (!ap.length || ap.some((a) => a === null)) return B;
    const pro = process.env.BORDO_LINGUA === 'min' ? (s > 0 ? Math.min(...ap) : Math.max(...ap)) : (s > 0 ? Math.max(...ap) : Math.min(...ap)), t = pro + s * PASSO_COL; if (s * (t - B.x) >= -0.01) return B;
    const c = vere.find((q) => Math.abs(q.x - t) < 0.01); return c ?? B;
  });
  return { ord, conf, bordi };
}
/** I tratti di colonna che il lato cuce, lingua per lingua: il resto della colonna è corpo. */
/**
 * La giunta in diagonale (GIUNTA_DIAG, mm per colonna, in prova; spenta di base). Le colonne oltre la punta di una rientranza si
 * spezzano fra la lingua sopra e quella sotto: invece che tutte alla stessa altezza, più in là dalla punta più in basso (o più in
 * alto, se il valore è negativo), senza arrivare oltre il 40% della strada verso la rientranza accanto.
 */
const GIUNTA = Number(process.env.GIUNTA_DIAG ?? 0), confPer = { S: null, D: null };
const giuntaY = (nome, k, x, y) => { const C = confPer[nome]; if (!GIUNTA || !C) return foro(k, y); const j = C.findIndex((q) => Math.abs(q.y - y) < 1e-6); if (j < 0 || C[j].apice === null) return foro(k, y);
  const s = nome === 'S' ? 1 : -1, n = Math.max(0, s * (x - C[j].apice)) / PASSO_COL, lim = GIUNTA > 0 ? 0.4 * ((j + 1 < C.length ? C[j + 1].y : y + 20) - y) : 0.4 * (y - (j > 0 ? C[j - 1].y : y - 20)), d = Math.min(Math.abs(GIUNTA) * n, lim);
  return foro(k, y + Math.sign(GIUNTA) * d); };
const presi = { S: null, D: null }, fattiLiberi = new Set(), chiaveL = (k, a) => `${k}:${a.toFixed(3)}`;
const delCorpo = (c, nome) => { const P = presi[nome]; if (!P) return c.int; const s = nome === 'S' ? 1 : -1; let out = c.int.map(([a, b]) => [a, b]);
  P.forEach((q, j) => { if (s * (c.x - q.x) > 0.01) return; const lo = j === 0 ? -1e9 : giuntaY(nome, c.k, c.x, q.lo), hi = j === P.length - 1 ? 1e9 : giuntaY(nome, c.k, c.x, q.hi); out = out.flatMap(([a, b]) => [[a, Math.min(b, lo)], [Math.max(a, hi), b]]).filter(([a, b]) => b - a >= 0.5); });
  return out; };
function lato(tongues, nome, bordoLato, seg, inGiu) {
  const { ord, conf, bordi } = bordiLato(tongues, nome, bordoLato);
  confPer[nome] = conf; const n = ord.length, alto = (i) => (i === 0 ? -1e9 : conf[i - 1].y), basso = (i) => (i === n - 1 ? 1e9 : conf[i].y);
  presi[nome] = ord.map((_, j) => ({ x: bordi[j].x, lo: alto(j), hi: basso(j) }));
  // gli agganci: le colonne che passano la punta di una rientranza e sono spezzate fra le due lingue (senza contare il bordo)
  REP[`agganci${nome}`] = conf.reduce((t, c, i) => { if (c.apice === null) return t; const s = nome === 'S' ? 1 : -1, b = s > 0 ? Math.max(bordi[i].x, bordi[i + 1].x) : Math.min(bordi[i].x, bordi[i + 1].x); return t + Math.max(0, Math.round(s * (b - c.apice) / PASSO_COL) - 1); }, 0);
  REP[`bordi${nome}`] = bordi.filter((b) => b !== bordoLato).length;
  let bordo = bordi[inGiu ? 0 : n - 1];
  const contatti = conf.map((c) => (c.apice === null ? Math.abs(bordo.x - (nome === 'S' ? XL : XR)) : (nome === 'S' ? bordo.x - c.apice : c.apice - bordo.x))).filter((d) => d > 0);
  REP[`contatti${nome}`] = { n: contatti.length, max: Math.max(0, ...contatti), oltre: contatti.filter((d) => d > LIMITE_CONTATTO).length };
  const dentro = (x) => (nome === 'S' ? x < bordo.x - 0.01 : x > bordo.x + 0.01);
  const sequenzaI = inGiu ? [...Array(n).keys()] : [...Array(n).keys()].reverse();
  let fineFatta = false; // l'ultima lingua del lato ha già cucito il bordo fino in fondo
  // dove sta il bordo: a ogni lingua, l'altezza dove parte la strada
  const inizio = (i) => { const lim = inGiu ? alto(i) : basso(i); const ok = bordo.int.filter(([a, b]) => b > alto(i) && a < basso(i)); if (!ok.length) return null; return inGiu ? Math.max(ok[0][0], lim) : Math.min(ok[ok.length - 1][1], lim); };
  // il bordo avanza a pezzi: da y a y2, attraversando le rientranze che lo interrompono
  const avanza = (y2_) => { const y2 = foro(bordo.k, y2_); let y = pt[pt.length - 1][1]; const lista = inGiu ? bordo.int : [...bordo.int].reverse(); for (const [a, b] of lista) { const s = inGiu ? Math.max(a, y) : Math.min(b, y), e = inGiu ? Math.min(b, y2) : Math.max(a, y2); if (inGiu ? s >= e : s <= e) continue; if (Math.abs(pt[pt.length - 1][1] - s) > 0.01 || Math.abs(pt[pt.length - 1][0] - bordo.x) > 0.01) vai([bordo.x, s], seg); riga(bordo.k, bordo.x, s, e); y = e; } };
  // Le colonne che passano la punta di una rientranza e si fermano alla rientranza accanto (UNISCI_RIENTRANZE=1, in prova): non
  // si spezzano fra le due lingue, vanno intere alla lingua che si cuce prima. Un pezzo unito copre al massimo due lingue.
  const propri = new Map();
  if (process.env.UNISCI_RIENTRANZE === '1') {
    const s = nome === 'S' ? 1 : -1, ap = conf.map((c) => c.apice), oltre = (j, x) => ap[j] != null && s * (x - ap[j]) > 0.01;
    const banda = (y) => conf.filter((c) => c.y < y).length;
    for (const c of colonne) { if (!dentro(c.x)) continue; const lista = [];
      for (const [a, b] of c.int) {
        const tagli = []; let unito = false;
        conf.forEach((q, j) => { const yF = foro(c.k, q.y); if (!(yF > a + 0.25 && yF < b - 0.25)) return;
          const fermo = [j - 1, j + 1].some((h) => h >= 0 && h < ap.length && ap[h] != null && s * (ap[h] - c.x) > 0.01);
          if (oltre(j, c.x) && fermo && !unito) { unito = true; REP.uniti = (REP.uniti ?? 0) + 1; return; }
          tagli.push(yF); unito = false; });
        const ys = [a, ...tagli, b]; for (let h = 0; h + 1 < ys.length; h++) { const a2 = ys[h], b2 = ys[h + 1]; if (b2 - a2 < 0.5) continue; const da = banda(a2 + 0.25), a_ = banda(b2 - 0.25); lista.push({ k: c.k, x: c.x, a: a2, b: b2, poligono: false, banda: inGiu ? da : a_ }); }
      }
      for (const nn of lista) { const e = propri.get(nn.banda) ?? []; e.push(nn); propri.set(nn.banda, e); } }
  }
  // RIORDINA=1 (in prova, con BORDO_LINGUA): i pezzi che il bordo spostato toglie alle lingue non si cuciono alla fine del lato
  // colonna per colonna, che fa passare il filo sopra il raso già cucito: si cuciono subito, accanto alla lingua dove cominciano.
  const liberiPer = new Map();
  if (process.env.RIORDINA === '1') {
    const s = nome === 'S' ? 1 : -1, xMin = s > 0 ? Math.min(...bordi.map((b) => b.x)) : Math.max(...bordi.map((b) => b.x)), banda = (y) => conf.filter((c) => c.y < y).length;
    for (const c of colonne) { if (!(s * (c.x - xMin) > 0.01 && s * (c.x - bordoLato.x) <= 0.01)) continue;
      for (const [a, b] of delCorpo(c, nome)) { if (b - a > Number(process.env.LIBERI_MAX ?? 40)) continue; /* le colonne lunghe restano alla fine del lato */ const d = Math.min(PUNTO / 2 + 0.1, (b - a) / 2), j = inGiu ? banda(a + d) : banda(b - d), e = liberiPer.get(j) ?? []; e.push({ k: c.k, x: c.x, a, b, poligono: false }); liberiPer.set(j, e); fattiLiberi.add(chiaveL(c.k, a)); REP.liberi = (REP.liberi ?? 0) + 1; } }
  }
  /**
   * Cuce i pezzi tolti alle lingue dalla colonna più interna verso il bordo, a serpentina. L'ultima colonna è il bordo stesso, che
   * riparte da yy e va avanti nel verso del lato: così non si torna indietro sopra i pezzi appena cuciti. Dice se ha cucito il bordo.
   */
  const cuciLiberi = (lista, yy, i, yDopo) => {
    const perC = new Map(); for (const n of lista) { const e = perC.get(n.k) ?? []; e.push(n); perC.set(n.k, e); }
    const cols = [...perC.values()].map((e) => ({ k: e[0].k, x: e[0].x, int: e.sort((p, q) => p.a - q.a) })).sort((p, q) => (nome === 'S' ? q.x - p.x : p.x - q.x));
    const iv = bordo.int.find(([a, b]) => yy >= a - 0.01 && yy <= b + 0.01), lim = inGiu ? Math.min(basso(i), yDopo) : Math.max(alto(i), yDopo), yF = inGiu ? Math.max(...lista.map((n) => n.b)) : Math.min(...lista.map((n) => n.a));
    let eB = null; if (iv) { const e0 = inGiu ? Math.min(iv[1], lim, yF) : Math.max(iv[0], lim, yF), e1 = foro(bordo.k, e0); eB = e1 >= iv[0] && e1 <= iv[1] ? e1 : e0; if (inGiu ? eB - yy < 1 : yy - eB < 1) eB = null; }
    const prova = (primo) => { const r = []; let su = primo, u = null; for (const c of cols) { for (const n of su ? c.int : [...c.int].reverse()) { const a = su ? n.a : n.b, e = su ? n.b : n.a; r.push({ k: c.k, x: c.x, s: a, e }); u = e; } su = !su; } return { r, u, su }; };
    const A = prova(true), B = prova(false);
    if (eB !== null) { const R = A.su === inGiu ? A : B; R.r.forEach((g, ig) => cucitura(g, ig > 0 && Math.abs(R.r[ig - 1].x - g.x) < 0.7, seg)); vai([bordo.x, yy], seg); riga(bordo.k, bordo.x, yy, eB); REP.liberiBordo = (REP.liberiBordo ?? 0) + 1; return true; }
    const costo = (X) => Math.abs(X.r[0].s - yy) + 4 * Math.abs(X.u - yy), R = costo(A) <= costo(B) ? A : B;
    R.r.forEach((g, ig) => cucitura(g, ig > 0 && Math.abs(R.r[ig - 1].x - g.x) < 0.7, seg)); return false;
  };
  for (const i of sequenzaI) {
    if (bordi[i] !== bordo) {
      // si cambia colonna di bordo all'altezza della rientranza: la vecchia fino lì, la nuova da lì, ognuna al proprio foro
      const yB = inGiu ? alto(i) : basso(i); avanza(yB); chiudi(); bordo = bordi[i];
      const yS = foro(bordo.k, yB); if (bordo.int.some(([a, b]) => yS >= a && yS <= b)) vai([bordo.x, yS], seg);
    }
    const l = ord[i], y00 = inizio(i); if (y00 === null) { REP.senzaBordo = (REP.senzaBordo ?? 0) + 1; continue; }
    // le colonne di questa lingua: dentro la lingua dal suo poligono; fra il taglio e il bordo dai pezzi del disegno, tagliati all'altezza delle rientranze vicine
    const nodi = propri.size ? (propri.get(i) ?? []).map((nn) => ({ k: nn.k, x: nn.x, a: nn.a, b: nn.b, poligono: false })) : []; if (!propri.size) for (const c of colonne) { if (!dentro(c.x)) continue; for (const [a, b] of c.int) { const aC = alto(i) > a ? Math.max(a, giuntaY(nome, c.k, c.x, alto(i))) : a, bC = basso(i) < b ? Math.min(b, giuntaY(nome, c.k, c.x, basso(i))) : b; if (bC - aC >= 0.5) nodi.push({ k: c.k, x: c.x, a: aC, b: bC, poligono: false }); } }
    const xs = l.c.map((p) => p[0]), kA = Math.ceil((Math.min(...xs) - BASE_COL) / PASSO_COL), kB = Math.floor((Math.max(...xs) - BASE_COL) / PASSO_COL);
    for (let k = kA; k <= kB; k++) { const x = BASE_COL + k * PASSO_COL; if (!dentro(x) || (nome === 'S' ? x >= XL : x <= XR)) continue; for (const [a, b] of interseca(l.c, x)) nodi.push({ k, x, a, b, poligono: true }); }
    // gruppi di pezzi che si toccano: quello con la lingua è il principale, gli altri sono isole da cucire quando il bordo ci passa accanto
    const pad = new Map(nodi.map((n) => [n, n])), trova = (n) => { while (pad.get(n) !== n) { pad.set(n, pad.get(pad.get(n))); n = pad.get(n); } return n; };
    const perK = new Map(); for (const n of nodi) { const e = perK.get(n.k) ?? []; e.push(n); perK.set(n.k, e); }
    for (const n of nodi) for (const q of perK.get(n.k + 1) ?? []) if (Math.min(n.b, q.b) - Math.max(n.a, q.a) > 0.2 && Math.abs(n.a - q.a) + Math.abs(n.b - q.b) < 1e9) { const u = trova(n), v = trova(q); if (u !== v) pad.set(u, v); }
    const poligono = nodi.filter((n) => n.poligono); const radice = poligono.length ? trova(poligono[0]) : null; for (const n of poligono) { const u = trova(n); if (u !== radice) pad.set(u, radice); }
    const gruppi = new Map(); for (const n of nodi) { const r = trova(n), e = gruppi.get(r) ?? []; e.push(n); gruppi.set(r, e); }
    const isole = [...gruppi.entries()].filter(([r]) => r !== radice).map(([, g]) => ({ nodi: g, ya: Math.min(...g.map((n) => n.a)), yb: Math.max(...g.map((n) => n.b)) }));
    REP.isole = (REP.isole ?? 0) + isole.length;
    let principale = gruppi.get(radice) ?? []; const baseY = (l.y0 + l.y1) / 2;
    // il tratto di bordo senza lingue prima di arrivare a questa lingua si cuce scendendo, prima della lingua; le colonne si dividono all'altezza della base
    const ySplit = inGiu ? l.y0 : l.y1; let yPartenza = null;
    { const fascia = principale.filter((n) => !n.poligono), prima = (n) => (inGiu ? n.a < ySplit - 0.5 : n.b > ySplit + 0.5), altezza = fascia.filter(prima).reduce((m, n) => Math.max(m, inGiu ? ySplit - n.a : n.b - ySplit), 0);
      // Lorenzo (2026-11-26, disegno piccolo): «in cima c'è questo incastro strano, non c'è modo di rendere il raso unico e non spezzato in
      // questa parte?». La spalla tagliava le colonne del gambo dritte all'altezza della prima lingua: il gambo sopra cucito prima, il resto
      // dopo la lingua. Con GAMBO_INTERO=1 la prima lingua del ricamo, se ha il gambo, non stacca la spalla: le colonne del gambo restano
      // intere e si cuciono subito, prima della lingua (il cammino del gambo qui sotto).
      const gamboIntero = process.env.GAMBO_INTERO === '1' && REALE && i === sequenzaI[0] && !seq.length && l.gambo;
      if (altezza > SPALLA && !gamboIntero) { const spalla = [], resto = principale.filter((n) => n.poligono); for (const n of fascia) { if (!prima(n)) { resto.push(n); continue; } const yF = Math.min(n.b, Math.max(n.a, foro(n.k, ySplit))); const A = inGiu ? { ...n, b: yF } : { ...n, a: yF }; if (A.b - A.a >= 0.5) spalla.push(A); const B = inGiu ? { ...n, a: yF } : { ...n, b: yF }; if (B.b - B.a >= 0.5) { resto.push(B); REP.giunte = (REP.giunte ?? 0) + 1; } }
        if (spalla.length) { isole.push({ nodi: spalla, ya: Math.min(...spalla.map((n) => n.a)), yb: Math.max(...spalla.map((n) => n.b)), spalla: true }); REP.spalle = (REP.spalle ?? 0) + 1; principale = resto; yPartenza = ySplit; } } }
    { const fascia = principale.filter((n) => !n.poligono); const lim = fascia.length ? (inGiu ? Math.min(l.y0, ...fascia.map((n) => n.a)) : Math.max(l.y1, ...fascia.map((n) => n.b))) : (inGiu ? l.y0 : l.y1); if (yPartenza === null) yPartenza = inGiu ? Math.max(y00, lim) : Math.min(y00, lim); }
    const voci = [...isole.map((g) => ({ g, y: (g.ya + g.yb) / 2 })), { lingua: true, y: baseY }].sort((p, q) => (inGiu ? p.y - q.y : q.y - p.y));
    /** Le zone di un gruppo: i tratti che si toccano da una colonna all'altra (o di seguito sulla stessa colonna). */
    const zone = (lista) => { const pad = lista.map((_, h) => h), tr = (h) => { while (pad[h] !== h) { pad[h] = pad[pad[h]]; h = pad[h]; } return h; };
      for (let p = 0; p < lista.length; p++) for (let q = p + 1; q < lista.length; q++) { const A = lista[p], B = lista[q], dk = Math.abs(A.k - B.k), ov = Math.min(A.b, B.b) - Math.max(A.a, B.a); if ((dk === 1 && ov > 0.2) || (dk === 0 && ov > -0.6)) pad[tr(p)] = tr(q); }
      const m = new Map(); lista.forEach((n, h) => { const r0 = tr(h), e = m.get(r0) ?? []; e.push(n); m.set(r0, e); }); return [...m.values()]; };
    if (liberiPer.get(i)?.length) { for (const z of zone(liberiPer.get(i))) { const ya = Math.min(...z.map((n) => n.a)), yb = Math.max(...z.map((n) => n.b)); const y0L = yPartenza ?? y00, prima_ = inGiu ? ya < y0L : yb > y0L, yL = voci.find((v) => v.lingua).y; voci.push({ liberi: true, nodi: z, ya, yb, y: prima_ ? yL - (inGiu ? 1e-3 : -1e-3) : (inGiu ? ya : yb) }); } voci.sort((p, q) => (inGiu ? p.y - q.y : q.y - p.y)); }
    /** Cuce un gruppo: zona per zona (Lorenzo, 2026-11-11: un passaggio solo fra una zona e l'altra, non uno per colonna), nell'ordine del lato. */
    const cuciGruppo = (lista, y, passaggio, yInizio = y) => {
      const Z = process.env.ZONE === '1' ? zone(lista) : [lista]; // spento di base: sul raso denso aggiungeva 2 mm di doppi if (Z.length <= 1) return cuciZona(lista, y, passaggio, yInizio);
      const media = (z) => z.reduce((t, n) => t + (n.a + n.b) / 2, 0) / z.length; Z.sort((p, q) => (inGiu ? media(p) - media(q) : media(q) - media(p)));
      REP.zone = (REP.zone ?? 0) + Z.length - 1;
      Z.forEach((z, iz) => { const prossima = Z[iz + 1], yF = prossima ? (inGiu ? Math.min(...prossima.map((n) => n.a)) : Math.max(...prossima.map((n) => n.b))) : y; cuciZona(z, yF, iz === 0 ? passaggio : null, iz === 0 ? yInizio : pt[pt.length - 1][1]); });
    };
    /** Cuce una zona dall'esterno verso l'interno e finisce vicino all'altezza y. */
    const cuciZona = (lista, y, passaggio, yInizio = y) => {
      const perC = new Map(); for (const n of lista) { const e = perC.get(n.k) ?? []; e.push(n); perC.set(n.k, e); }
      const cols = [...perC.values()].map((e) => ({ k: e[0].k, x: e[0].x, poligono: e[0].poligono, int: e.sort((p, q) => p.a - q.a) })).sort((p, q) => (nome === 'S' ? p.x - q.x : q.x - p.x));
      const prova = (primo) => { const r = []; let su = primo, u = null; for (const c of cols) { for (const n of su ? c.int : [...c.int].reverse()) { const a = su ? n.a : n.b, e = su ? n.b : n.a; r.push({ k: c.k, x: c.x, s: a, e, poligono: n.poligono }); u = e; } su = !su; } return { r, u }; };
      const prezzo = (X) => Math.abs(X.u - y) + Math.abs(X.r[0].s - yInizio), A = prova(true), B = prova(false); let raso = prezzo(A) <= prezzo(B) ? A : B;
      // GAMBO_INTERO=1: anche dall'interno verso l'esterno, se così il filo arriva al primo tratto e finisce dove serve con molta meno
      // strada (Lorenzo, 2026-11-26: nel gambo di destra il filo saliva 56 mm sotto il raso per cominciare dalla colonna più esterna, in cima)
      if (process.env.GAMBO_INTERO === '1' && process.env.GAMBO_DENTRO !== '0' && pt.length) { const u0 = pt[pt.length - 1], arrivo = (X) => Math.hypot(X.r[0].x - u0[0], X.r[0].s - u0[1]) + Math.abs(X.u - y);
        cols.reverse(); const C = prova(true), D = prova(false); cols.reverse(); const M = [C, D].reduce((p, q) => (arrivo(q) < arrivo(p) ? q : p)); if (arrivo(M) < arrivo(raso) - 10) { raso = M; REP.gamboDentro = (REP.gamboDentro ?? 0) + 1; } }
      // GAMBO_INTERO=1: le ultime colonne (fino a 3) in tutti gli ordini e i versi; un passaggio che torna sopra un tratto già cucito
      // (la sua altezza su una colonna già fatta fra i due capi) pesa 4 volte (misurato nel gambo di destra: 29 mm in vista a zig zag)
      if (process.env.GAMBO_INTERO === '1' && raso.r.length > 1) {
        const ordine = []; for (const g of raso.r) { const u = ordine[ordine.length - 1]; if (u && u.k === g.k) u.p.push(g); else ordine.push({ k: g.k, x: g.x, p: [g] }); }
        const K = Math.min(3, ordine.length), testa = ordine.slice(0, ordine.length - K), coda = ordine.slice(ordine.length - K);
        const pezzi = (c, giu) => { const q = c.p.map((g) => ({ ...g, s: Math.min(g.s, g.e), e: Math.max(g.s, g.e) })).sort((p_, q_) => p_.s - q_.s); return giu ? q : q.reverse().map((g) => ({ ...g, s: g.e, e: g.s })); };
        const costoR = (r) => { let t = Math.abs(r[r.length - 1].e - y); for (let h = 1; h < r.length; h++) { const A_ = r[h - 1], B_ = r[h], l_ = Math.hypot(B_.x - A_.x, B_.s - A_.e); if (l_ <= PUNTO + 2 * MIN + 0.5) continue; const xa = Math.min(A_.x, B_.x) - 0.05, xb = Math.max(A_.x, B_.x) + 0.05, ya = Math.min(A_.e, B_.s), yb = Math.max(A_.e, B_.s); let sopra_ = 0; for (let z = 0; z < h; z++) { const Z_ = r[z]; if (Z_.x < xa || Z_.x > xb) continue; sopra_ = Math.max(sopra_, Math.min(yb, Math.max(Z_.s, Z_.e)) - Math.max(ya, Math.min(Z_.s, Z_.e))); } t += l_ + 4 * Math.max(0, sopra_); } return t; };
        const perm = (L) => (L.length <= 1 ? [L] : L.flatMap((c, i_) => perm([...L.slice(0, i_), ...L.slice(i_ + 1)]).map((q) => [c, ...q])));
        const base_ = testa.flatMap((c) => c.p); let best = raso.r, bc = costoR(raso.r);
        for (const P_ of perm(coda)) for (let m_ = 0; m_ < 1 << P_.length; m_++) { const r = [...base_, ...P_.flatMap((c, i_) => pezzi(c, !!(m_ >> i_ & 1)))]; const c_ = costoR(r); if (c_ < bc - 5) { bc = c_; best = r; } }
        if (best !== raso.r) { raso = { r: best, u: best[best.length - 1].e }; REP.gamboCoda = (REP.gamboCoda ?? 0) + 1; }
        // GAMBO_INTERO=1: dove una colonna ha più pezzi (una rientranza del contorno), si cuce a catene: una catena è una fila di pezzi
        // di colonne vicine che si toccano senza bivi; le catene si mettono nell'ordine e nel verso che fanno meno strada e meno filo
        // sopra il raso già cucito (misurato sul gambo di destra del contorno nuovo: il filo saltava 95 e 65 mm fra i pezzi di una colonna)
        if (process.env.GAMBO_CATENE !== '0' && cols.some((c) => c.int.length > 1)) {
          const P_ = cols.flatMap((c) => c.int.map((n) => ({ k: c.k, x: c.x, a: n.a, b: n.b, poligono: n.poligono })));
          const tocca = (p, q) => Math.abs(p.k - q.k) === 1 && Math.min(p.b, q.b) - Math.max(p.a, q.a) > 0.2, lato = (p, d) => P_.filter((q) => q.k === p.k + d && tocca(p, q));
          const segue = new Map(); for (const p of P_) { const R = lato(p, 1); if (R.length === 1 && lato(R[0], -1).length === 1) segue.set(p, R[0]); }
          const seguito = new Set(segue.values()), catene = []; for (const p of P_) if (!seguito.has(p)) { const ch = [p]; let q = p; while (segue.has(q)) { q = segue.get(q); ch.push(q); } catene.push(ch); }
          const NC = catene.length, LIM = PUNTO + 2 * MIN + 0.5;
          if (NC > 1 && NC <= 9) {
            const sopraDi = (A_, B_, pezzi) => { const xa = Math.min(A_.x, B_.x) - 0.05, xb = Math.max(A_.x, B_.x) + 0.05, ya = Math.min(A_.e, B_.s), yb = Math.max(A_.e, B_.s); let s_ = 0; for (const Z_ of pezzi) { if (Z_.x < xa || Z_.x > xb) continue; s_ = Math.max(s_, Math.min(yb, Math.max(Z_.s, Z_.e)) - Math.max(ya, Math.min(Z_.s, Z_.e))); } return s_; };
            const passo_ = (A_, B_, pezzi) => { const l_ = Math.hypot(B_.x - A_.x, B_.s - A_.e); return l_ <= LIM ? 0 : l_ + 4 * Math.max(0, sopraDi(A_, B_, pezzi)); };
            const V = catene.map((ch) => [false, true].flatMap((rev) => [true, false].map((giu) => { const L = rev ? [...ch].reverse() : ch; let su = giu; const r = L.map((p) => { const g = { k: p.k, x: p.x, s: su ? p.a : p.b, e: su ? p.b : p.a, poligono: p.poligono }; su = !su; return g; }); let t = 0; for (let h = 1; h < r.length; h++) t += passo_(r[h - 1], r[h], r.slice(0, h)); return { r, t }; })));
            const u0 = pt.length ? pt[pt.length - 1] : null, entrata = (g) => (u0 ? Math.hypot(g.x - u0[0], g.s - u0[1]) : Math.abs(g.s - yInizio));
            // dopo la zona il filo torna alla colonna di bordo (vai a bordo.x): la fine conta con la sua x, non solo con l'altezza
            // e il ritorno passa sopra la zona appena cucita: la parte sopra i pezzi pesa 4 volte (misurato: dalla punta della sporgenza in fondo
            // al gambo il filo tornava in cima con 94 mm sopra il raso)
            const tuttiP = P_.map((p) => ({ x: p.x, s: p.a, e: p.b })), uscita = (g, pz = tuttiP) => { const F_ = { x: bordo.x, s: y }; return Math.hypot(g.x - bordo.x, g.e - y) + 4 * Math.max(0, sopraDi(g, F_, pz)); };
            const tot = (r) => costoR(r) - Math.abs(r[r.length - 1].e - y) + uscita(r[r.length - 1]) + entrata(r[0]);
            const D_ = new Map(), chiave = (m, j, v) => (m * 16 + j) * 4 + v;
            for (let j = 0; j < NC; j++) for (let v = 0; v < 4; v++) D_.set(chiave(1 << j, j, v), { c: entrata(V[j][v].r[0]) + V[j][v].t, da: null });
            const pezziDi = (m) => { const o = []; for (let j = 0; j < NC; j++) if (m >> j & 1) o.push(...catene[j].map((p) => ({ x: p.x, s: p.a, e: p.b }))); return o; };
            for (let m = 1; m < 1 << NC; m++) { const pz = pezziDi(m); for (let j = 0; j < NC; j++) { if (!(m >> j & 1)) continue; for (let v = 0; v < 4; v++) { const S_ = D_.get(chiave(m, j, v)); if (!S_) continue; const fine = V[j][v].r[V[j][v].r.length - 1];
              for (let j2 = 0; j2 < NC; j2++) { if (m >> j2 & 1) continue; for (let v2 = 0; v2 < 4; v2++) { const c_ = S_.c + passo_(fine, V[j2][v2].r[0], pz) + V[j2][v2].t, K_ = chiave(m | 1 << j2, j2, v2), O_ = D_.get(K_); if (!O_ || c_ < O_.c) D_.set(K_, { c: c_, da: [m, j, v] }); } } } } }
            const tutte = (1 << NC) - 1; let mj = null, mc = 1e18; for (let j = 0; j < NC; j++) for (let v = 0; v < 4; v++) { const S_ = D_.get(chiave(tutte, j, v)); if (!S_) continue; const c_ = S_.c + uscita(V[j][v].r[V[j][v].r.length - 1]); if (c_ < mc) { mc = c_; mj = [tutte, j, v]; } }
            const seq = []; for (let q = mj; q; q = D_.get(chiave(...q)).da) seq.unshift(q); const r = seq.flatMap(([, j, v]) => V[j][v].r);
            if (r.length && tot(r) < tot(raso.r) - 5) { raso = { r, u: r[r.length - 1].e }; REP.gamboCatene = (REP.gamboCatene ?? 0) + 1; }
          }
        } }
      // Lorenzo (2026-11-11): meno passaggi sotto il raso. Il viaggio fra una colonna e l'altra oltre un giro normale si conta;
      // se scegliere il verso di ogni colonna dal capo più vicino ne fa molto meno (oltre 10 mm), si cuce così.
      // un giro lungo fra due colonne vicine sta sopra il raso e si vede: pesa 4 volte un passaggio, che sta sotto
      const viaggio = (X) => { let t = 0; for (let h = 1; h < X.r.length; h++) { const vic = Math.abs(Math.abs(X.r[h].x - X.r[h - 1].x) - PASSO_COL) < 0.03; t += (vic ? 4 : 1) * Math.max(0, Math.hypot(X.r[h].x - X.r[h - 1].x, X.r[h].s - X.r[h - 1].e) - (PUNTO + 2 * MIN + 0.5)); } return t; };
      // spento di base: sui riferimenti aggiungeva salti (raso denso da 1 a 2-9)
      if (process.env.GRUPPO_LIBERO === '1') { const avido = (primo) => { const r = []; let u = null; cols.forEach((c, ic) => { const su = ic === 0 ? primo : Math.abs(c.int[0].a - u) <= Math.abs(c.int[c.int.length - 1].b - u); for (const n of su ? c.int : [...c.int].reverse()) { const a = su ? n.a : n.b, e = su ? n.b : n.a; r.push({ k: c.k, x: c.x, s: a, e, poligono: n.poligono }); u = e; } }); return { r, u }; };
        // il percorso a serpentina: da un tratto al tratto della colonna accanto che lo tocca; un passaggio solo quando non ce n'è
        const tutti = cols.flatMap((c) => c.int.map((n) => ({ k: c.k, x: c.x, a: n.a, b: n.b, poligono: n.poligono })));
        const serpe = (primo, c0) => { const it = tutti, fatto = new Set(), rr = []; if (!it.length || !c0) return { r: rr, u: null };
          let cur = c0, su = primo, u = null, dk = 0;
          while (cur) { fatto.add(cur); const a = su ? cur.a : cur.b, e = su ? cur.b : cur.a; rr.push({ k: cur.k, x: cur.x, s: a, e, poligono: cur.poligono }); u = e;
            const vicini = it.filter((t) => !fatto.has(t) && Math.abs(t.k - cur.k) === 1 && Math.min(t.b, cur.b) - Math.max(t.a, cur.a) > 0.2);
            const pref = vicini.filter((t) => !dk || Math.sign(t.k - cur.k) === dk), scelta = (L) => L.sort((p, q) => Math.min(Math.abs(p.a - u), Math.abs(p.b - u)) - Math.min(Math.abs(q.a - u), Math.abs(q.b - u)))[0];
            let nx = scelta(pref.length ? pref : vicini); if (!nx) { const resto = it.filter((t) => !fatto.has(t)); nx = resto.sort((p, q) => Math.min(Math.hypot(p.x - cur.x, p.a - u), Math.hypot(p.x - cur.x, p.b - u)) - Math.min(Math.hypot(q.x - cur.x, q.a - u), Math.hypot(q.x - cur.x, q.b - u)))[0]; dk = 0; } else dk = Math.sign(nx.k - cur.k);
            if (nx) su = Math.abs(nx.a - u) <= Math.abs(nx.b - u); cur = nx; }
          return { r: rr, u }; };
        // il percorso può cominciare da qualunque tratto del gruppo, nei due versi
        const vm0 = (X) => { let mx = 0; for (let h = 1; h < X.r.length; h++) if (Math.abs(Math.abs(X.r[h].x - X.r[h - 1].x) - PASSO_COL) < 0.03) mx = Math.max(mx, Math.abs(partenza(X.r[h].k, X.r[h].s, X.r[h].e) - X.r[h - 1].e)); return mx; }, lim0 = 1e9; // il limite vero è il numero di salti, sotto
        const SOGLIA = Math.max(5, PUNTO + 2 * MIN + 0.5) - 0.3, nSalti = (X) => { let n = 0; for (let h = 1; h < X.r.length; h++) if (Math.abs(Math.abs(X.r[h].x - X.r[h - 1].x) - PASSO_COL) < 0.03 && Math.abs(partenza(X.r[h].k, X.r[h].s, X.r[h].e) - X.r[h - 1].e) > SOGLIA) n++; return n; }, n0 = nSalti(raso);
        const cand = [avido(true), avido(false), ...tutti.flatMap((t) => [serpe(true, t), serpe(false, t)])].filter((X) => X.r.length && nSalti(X) <= n0); const M = cand.length ? cand.reduce((p, q) => (prezzo(q) + viaggio(q) < prezzo(p) + viaggio(p) ? q : p)) : raso; // non deve fare giri fra colonne vicine più lunghi del percorso normale: sono sopra il raso e si vedono (misurato sui riferimenti: i salti passavano da 1 a 9)
        const vicMax = vm0;
        if (prezzo(M) + viaggio(M) < prezzo(raso) + viaggio(raso) - 10 && nSalti(M) <= n0) { raso = M; REP.gruppiLiberi = (REP.gruppiLiberi ?? 0) + 1; } }
      // STRATI=1 (in prova, spento di base): dove delle colonne vicine hanno un vuoto in mezzo, prima tutti i pezzi di sopra a
      // serpentina, poi un passaggio solo, poi tutti quelli di sotto. Cucendo colonna per colonna c'era un passaggio sotto il raso
      // per ogni colonna, uno sopra l'altro (Lorenzo, 2026-11-26: «troppi passaggi sotto, rendiamo più omogeneo i laterali»).
      if (process.env.STRATI === '1' && cols.some((c) => c.int.length > 1)) {
        // tratti di colonne vicine con lo stesso numero di pezzi: lo strato j è il pezzo j di ogni colonna
        const runs = []; for (const c of cols) { const m = c.int.length, R = runs.at(-1); if (R && R.m === m && m > 1 && Math.abs(Math.abs(c.x - R.cols.at(-1).x) - PASSO_COL) < 0.05) R.cols.push(c); else runs.push({ m, cols: [c] }); }
        const strati = (primo) => { const r = []; let su = primo, u = null; const metti_ = (c, n) => { r.push({ k: c.k, x: c.x, s: su ? n.a : n.b, e: su ? n.b : n.a, poligono: n.poligono }); u = su ? n.b : n.a; su = !su; };
          for (const R of runs) { if (R.m === 1) { for (const c of R.cols) metti_(c, c.int[0]); continue; } const ord = su ? [...Array(R.m).keys()] : [...Array(R.m).keys()].reverse(); for (const j of ord) for (const c of R.cols) metti_(c, c.int[j]); }
          return { r, u }; };
        const passi = (X) => { let n = 0; for (let h = 1; h < X.r.length; h++) if (Math.hypot(X.r[h].x - X.r[h - 1].x, X.r[h].s - X.r[h - 1].e) > 7) n++; return n; };
        const C = [strati(true), strati(false)].sort((p, q) => passi(p) - passi(q) || prezzo(p) - prezzo(q))[0];
        if (runs.some((R) => R.m > 1 && R.cols.length > 1) && passi(C) < passi(raso)) { raso = C; REP.strati = (REP.strati ?? 0) + 1; }
      }
      if (passaggio) passaggio(raso.r[0]);
      raso.r.forEach((g, ig) => { const u = pt[pt.length - 1], d = Math.hypot(g.x - u[0], g.s - u[1]); if (g.poligono) { if (d >= MIN) metti([g.x, g.s]); riga(g.k, g.x, g.s, g.e); return; } cucitura(g, ig > 0 && Math.abs(raso.r[ig - 1].x - g.x) < 0.7, seg); });
    };
    for (const voce of voci) {
      const yCorr = pt[pt.length - 1][1];
      if (voce.liberi) { const yq = inGiu ? Math.max(yCorr, voce.ya) : Math.min(yCorr, voce.yb); avanza(yq); chiudi(); tipo = 'bordo'; const yy = pt[pt.length - 1][1]; const dopo = voci[voci.indexOf(voce) + 1], yDopo = !dopo ? (inGiu ? 1e9 : -1e9) : dopo.lingua ? (yPartenza ?? y00) : dopo.liberi || dopo.g ? (inGiu ? (dopo.ya ?? dopo.g.ya) : (dopo.yb ?? dopo.g.yb)) : dopo.y; const fatto = cuciLiberi(voce.nodi, yy, i, yDopo); chiudi(); if (!fatto) vai([bordo.x, yy], seg); continue; }
      if (!voce.lingua) {
        const yb = inGiu ? voce.g.ya : voce.g.yb, yq = inGiu ? Math.max(yCorr, yb) : Math.min(yCorr, yb); avanza(yq); chiudi();
        const yy = pt[pt.length - 1][1]; tipo = 'bordo';
        let lista = voce.g.nodi; { const ks = [...new Set(lista.map((n) => n.k))].sort((p, q) => (nome === 'S' ? p - q : q - p)); if (ks.length % 2) { const fuori = lista.filter((n) => n.k === ks[0]), mm_ = fuori.reduce((t, n) => t + n.b - n.a, 0); if (mm_ <= TOGLI) { lista = lista.filter((n) => n.k !== ks[0]); REP.tolte.push(`${fuori[0].x.toFixed(1)},${fuori[0].a.toFixed(0)}-${fuori[fuori.length - 1].b.toFixed(0)}:${mm_.toFixed(0)}mm`); REP.tolteMm2 += mm_ * PASSO_COL; } } }
        if (lista.length) cuciGruppo(lista, yy, null); chiudi(); vai([bordo.x, yy], seg); continue;
      }
      const y00b = yPartenza !== null ? yPartenza : y00, y0a = inGiu ? Math.max(yCorr, y00b) : Math.min(yCorr, y00b), y0F = foro(bordo.k, y0a), y0 = bordo.int.some(([p, q]) => y0F >= p && y0F <= q) && (inGiu ? y0F >= yCorr : y0F <= yCorr) ? y0F : y0a;
      const primaV = i === sequenzaI[0], ultimaV = i === sequenzaI[sequenzaI.length - 1];
      // Lorenzo (2026-11-11): niente viaggi sotto il raso nel gambo. All'inizio del ricamo, se la prima lingua ha il gambo, il
      // gambo sopra di lei e la colonna-guida fino alla lingua si cuciono subito, poi la lingua. L'ultima lingua del lato cuce il
      // pezzo che resta fino in fondo al lato, colonna-guida compresa, e finisce in fondo.
      const inizio_ = REALE && primaV && !seq.length && l.gambo && process.env.GAMBO_PRIMA !== '0';
      // spenta di base: sui due riferimenti aggiungeva doppi (raso largo da 12 a 14 mm); si accende con FINE_CUCITA=1
      const fine_ = REALE && ultimaV && !inizio_ && (process.env.FINE_CUCITA === '1' || process.env.GAMBO_INTERO === '1'); // con GAMBO_INTERO anche il gambo in fondo al lato si cuce intero, colonna-guida compresa
      let yRit = y0;
      if (!inizio_) { avanza(y0); if (Math.abs(pt[pt.length - 1][1] - y0) > 0.01) vai([bordo.x, y0], seg); }
      chiudi(); tipo = 'lingua';
      if (REALE) {
        // la lingua vera la cuce Stilista: dal bordo si arriva al taglio, poi riempimento con ingresso e uscita veri, poi i pezzi fra il taglio e il bordo
        const fascia = principale.filter((n) => !n.poligono), arco0 = l.c.slice(1, -1), { arco, chiuso } = conVuoti(arco0, l), tx = arco0[0][0], yA0 = Math.min(arco0[0][1], arco0[arco0.length - 1][1]), yB0 = Math.max(arco0[0][1], arco0[arco0.length - 1][1]), [yA, yB] = chiuso?.tratto ?? [yA0, yB0], m = Math.min(0.3, (yB - yA) / 4);
        const entra = (g) => { const yout = g ? Math.min(yB - m, Math.max(yA + m, g.s)) : (Math.abs(y0 - yA) <= Math.abs(y0 - yB) ? yA + m : yB - m), yin = Math.abs(yout - (yA + m)) >= Math.abs(yout - (yB - m)) ? yA + m : yB - m;
          tipo = 'bordo'; vai([tx, yin], seg); chiudi(); seq.push({ tipo: 'lingua', vera: true, nome: `lingua ${nome} ${i + 1}`, contorno: arco, chiuso, in: [tx, yin], out: [tx, yout], punti: [] }); pt = [[tx, yout]]; tipo = 'bordo'; };
        if (inizio_) {
          const fondoF = inGiu ? Math.max(...fascia.map((n) => n.b), y0) : Math.min(...fascia.map((n) => n.a), y0), i0 = inGiu ? bordo.int[0] : bordo.int[bordo.int.length - 1];
          const yG = inGiu ? Math.min(i0[1], foro(bordo.k, fondoF)) : Math.max(i0[0], foro(bordo.k, fondoF));
          const G = [...fascia, inGiu ? { k: bordo.k, x: bordo.x, a: i0[0], b: yG, poligono: false } : { k: bordo.k, x: bordo.x, a: yG, b: i0[1], poligono: false }].filter((n) => n.b - n.a >= 0.5);
          const perC = new Map(); for (const nn of G) { const e = perC.get(nn.k) ?? []; e.push(nn); perC.set(nn.k, e); }
          const cols = [...perC.values()].map((e) => ({ k: e[0].k, x: e[0].x, int: e.sort((p, q) => p.a - q.a) })).sort((p, q) => (nome === 'S' ? q.x - p.x : p.x - q.x)); // dalla colonna-guida verso il bordo
          // un pezzetto sotto 3 mm da solo su una colonna, lontano dal resto della colonna (nell'angolo del gambo), si toglie come un
          // becco: andarlo a prendere voleva dire un passaggio sopra il gambo appena cucito (misurato: 2 mm in cima, 50 mm dal resto)
          for (const c of cols) if (c.int.length > 1) { const lunghi = c.int.filter((n) => n.b - n.a >= 3); if (lunghi.length) { const via = c.int.filter((n) => n.b - n.a < 3 && lunghi.every((L) => Math.min(Math.abs(n.a - L.b), Math.abs(n.b - L.a)) > 6)); if (via.length) { c.int = c.int.filter((n) => !via.includes(n)); REP.becchiGambo = (REP.becchiGambo ?? 0) + via.length; } } }
          const fa = (primo) => { const rr = []; let u = null; cols.forEach((c, ic) => { const su = ic === 0 ? primo : Math.abs(c.int[0].a - u) <= Math.abs(c.int[c.int.length - 1].b - u); for (const nn of su ? c.int : [...c.int].reverse()) { const a = su ? nn.a : nn.b, e = su ? nn.b : nn.a; rr.push({ k: c.k, x: c.x, s: a, e }); u = e; } }); return rr; };
          // si entra e si esce dal capo verso il resto del lato (in basso a sinistra): il gambo finisce lì e lì si riparte
          const yEntra = inGiu ? yB : yA, verso = (rr) => { const e = rr[rr.length - 1]; return Math.abs(e.e - yEntra) + Math.abs(e.x - tx); };
          // il viaggio fra una colonna e l'altra pesa tre volte: qui passerebbe sopra il gambo appena cucito (Lorenzo, 2026-11-11:
          // «ci sono dei passaggi che passano sopra»; con 6 colonne il percorso scelto scendeva di 52 mm sopra il gambo)
          const viaggioG = (rr) => { let t = 0; for (let h = 1; h < rr.length; h++) t += Math.max(0, Math.hypot(rr[h].x - rr[h - 1].x, rr[h].s - rr[h - 1].e) - (PUNTO + 2 * MIN + 0.5)); return t; };
          // anche a serpentina, da qualunque tratto: da un tratto al tratto della colonna accanto che lo tocca, un salto solo quando
          // non ce n'è (misurato: una colonna del gambo in due pezzi lontani 27 mm faceva passare il filo sopra il gambo)
          const tr = cols.flatMap((c) => c.int.map((n) => ({ k: c.k, x: c.x, a: n.a, b: n.b })));
          const serpeG = (c0, su0, dritto = true, isolati = false) => { const fatto = new Set(), rr = []; let cur = c0, su = su0, u = null, dk = 0;
            while (cur) { fatto.add(cur); const a = su ? cur.a : cur.b, e = su ? cur.b : cur.a; rr.push({ k: cur.k, x: cur.x, s: a, e }); u = e;
              const vic = tr.filter((t) => !fatto.has(t) && Math.abs(t.k - cur.k) === 1 && Math.min(t.b, cur.b) - Math.max(t.a, cur.a) > 0.2), pref = dritto ? vic.filter((t) => !dk || Math.sign(t.k - cur.k) === dk) : vic;
              const vicino = (L) => L.sort((p, q) => Math.min(Math.abs(p.a - u), Math.abs(p.b - u)) - Math.min(Math.abs(q.a - u), Math.abs(q.b - u)))[0];
              // con isolati: prima il tratto che ha meno vicini ancora da cucire, così non resta da solo in fondo
              const liberi = (t) => tr.filter((w) => w !== t && w !== cur && !fatto.has(w) && Math.abs(w.k - t.k) === 1 && Math.min(w.b, t.b) - Math.max(w.a, t.a) > 0.2).length;
              const L0 = pref.length ? pref : vic; let nx = isolati && L0.length > 1 ? (() => { const m = Math.min(...L0.map(liberi)); return vicino(L0.filter((t) => liberi(t) === m)); })() : vicino(L0); if (!nx) { nx = tr.filter((t) => !fatto.has(t)).sort((p, q) => Math.min(Math.hypot(p.x - cur.x, p.a - u), Math.hypot(p.x - cur.x, p.b - u)) - Math.min(Math.hypot(q.x - cur.x, q.a - u), Math.hypot(q.x - cur.x, q.b - u)))[0]; dk = 0; } else dk = Math.sign(nx.k - cur.k);
              if (nx) su = Math.abs(nx.a - u) <= Math.abs(nx.b - u); cur = nx; }
            return rr; };
          const cand = [fa(true), fa(false), ...tr.flatMap((t) => [serpeG(t, true), serpeG(t, false), serpeG(t, true, false), serpeG(t, false, false), serpeG(t, true, false, true), serpeG(t, false, false, true)])].filter((q) => q.length);
          const costo = (rr) => verso(rr) + 3 * viaggioG(rr), rr = cand.reduce((p, q) => (costo(q) < costo(p) - 0.01 ? q : p));
          // GAMBO_INTERO=1: prima la lingua, poi il gambo intero, così il giro d'ingresso e d'uscita della lingua (che va un po' oltre il
          // taglio) resta sotto il gambo; cucendo prima il gambo intero stava sopra (misurato sul contorno nuovo: 25 mm in vista a zig zag
          // sopra il gambo di sinistra, dove la lingua si attacca)
          if (process.env.GAMBO_INTERO === '1' && process.env.GAMBO_DOPO !== '0') {
            // un passaggio fra due colonne che torna sopra un tratto del gambo già cucito pesa 4 volte la sua altezza lì (Lorenzo,
            // 2026-11-27: «togli anche i passaggi in cima al gambo»; misurato: le tre colonne corte sopra la lingua cucite dall'interno
            // facevano tornare il filo in diagonale sopra le loro cime, 2,7 mm in vista)
            const sopraG = (rr) => { let t = 0; for (let h = 1; h < rr.length; h++) { const A_ = rr[h - 1], B_ = rr[h], L_ = Math.hypot(B_.x - A_.x, B_.s - A_.e), n_ = Math.ceil(L_ / 0.1); for (let q = 1; q < n_; q++) { const f_ = q / n_; if (f_ * L_ < 0.3 || (1 - f_) * L_ < 0.3) continue; const x_ = A_.x + (B_.x - A_.x) * f_, y_ = A_.e + (B_.s - A_.e) * f_; for (let z = 0; z < h; z++) { const Z_ = rr[z]; if (Math.abs(Z_.x - x_) < 0.15 && y_ > Math.min(Z_.s, Z_.e) && y_ < Math.max(Z_.s, Z_.e)) { t += L_ / n_; break; } } } } return t; };
            let mig = null; for (const yo of [yA + m, yB - m]) for (const q_ of cand) { const c_ = Math.hypot(q_[0].x - tx, q_[0].s - yo) + 3 * viaggioG(q_) + 12 * sopraG(q_) + Math.hypot(q_[q_.length - 1].x - bordo.x, q_[q_.length - 1].e - yG); if (!mig || c_ < mig.c - 0.01) mig = { c: c_, yo, rr: q_ }; }
            // i primi pezzi (fino a 4) anche in tutti gli ordini e i versi: le colonne corte sopra la lingua cucite in serpentina dall'esterno
            // facevano salire il filo 15 mm sotto il raso per arrivare alla prima (misurato: righe con più di 3 passaggi da 12 a 16)
            { const K_ = Math.min(4, mig.rr.length - 1), resto_ = mig.rr.slice(K_), perm_ = (L) => (L.length <= 1 ? [L] : L.flatMap((c, i_) => perm_([...L.slice(0, i_), ...L.slice(i_ + 1)]).map((q) => [c, ...q])));
              const cc = (q_) => Math.hypot(q_[0].x - tx, q_[0].s - mig.yo) + 3 * viaggioG(q_) + 12 * sopraG(q_) + Math.hypot(q_[q_.length - 1].x - bordo.x, q_[q_.length - 1].e - yG); let bc_ = cc(mig.rr), nuovo_ = null;
              if (K_ >= 2) for (const P_ of perm_(mig.rr.slice(0, K_))) for (let m_ = 0; m_ < 1 << K_; m_++) { const q_ = [...P_.map((g, i_) => (m_ >> i_ & 1 ? { ...g, s: g.e, e: g.s } : g)), ...resto_], c_ = cc(q_); if (c_ < bc_ - 1) { bc_ = c_; nuovo_ = q_; } }
              if (nuovo_) { mig.rr = nuovo_; REP.gamboTesta = (REP.gamboTesta ?? 0) + 1; } }
            const yo = mig.yo, yi = Math.abs(yo - (yA + m)) < 0.01 ? yB - m : yA + m;
            pt = [[tx, yi]]; seq.push({ tipo: 'lingua', vera: true, nome: `lingua ${nome} ${i + 1}`, contorno: arco, chiuso, in: [tx, yi], out: [tx, yo], punti: [] }); pt = [[tx, yo]]; tipo = 'bordo';
            // si parte dentro la colonna (un punto solo dalla fine di quella accanto) solo se quella finisce alla stessa altezza: altrimenti il
            // pezzo fra l'inizio e il punto dentro resta senza filo (misurato: 6 mm scoperti in fondo a una colonna corta sopra la lingua)
            mig.rr.forEach((g, ig) => cucitura(g, ig > 0 && Math.abs(mig.rr[ig - 1].x - g.x) < 0.7 && Math.abs(mig.rr[ig - 1].e - g.s) < 1.5, seg));
            yRit = yG; REP.inizioGambo = (REP.inizioGambo ?? 0) + 1; REP.gamboDopo = (REP.gamboDopo ?? 0) + 1;
          } else {
            pt = [[rr[0].x, rr[0].s]]; tipo = 'bordo';
            rr.forEach((g, ig) => { if (ig === 0) { riga(g.k, g.x, g.s, g.e); return; } cucitura(g, Math.abs(rr[ig - 1].x - g.x) < 0.7, seg); });
            const u = pt[pt.length - 1], yin = Math.abs(u[1] - (yA + m)) <= Math.abs(u[1] - (yB - m)) ? yA + m : yB - m, yout = inGiu ? yB - m : yA + m; // si esce sempre verso il resto del lato: da lì si va alla lingua dopo senza passare sopra il gambo
            // se il gambo finisce accanto al taglio, la lingua comincia proprio da lì: un punto d'ingresso a meno di 0,5 mm verrebbe
            // unito alla fine della colonna e la pulizia la accorcerebbe (misurato: 3 mm scoperti)
            const vicino = Math.abs(u[0] - tx) < 1 && u[1] > yA - 0.5 && u[1] < yB + 0.5, pin = vicino ? [u[0], u[1]] : [tx, yin], pout = vicino && Math.abs(yout - u[1]) < 0.5 ? pin : [tx, yout];
            if (!vicino) vai(pin, seg); chiudi(); seq.push({ tipo: 'lingua', vera: true, nome: `lingua ${nome} ${i + 1}`, contorno: arco, chiuso, in: pin, out: pout, punti: [] }); pt = [pout]; tipo = 'bordo';
            yRit = yG; REP.inizioGambo = (REP.inizioGambo ?? 0) + 1;
          }
        } else if (fine_) {
          const yEnd = inGiu ? bordo.int[bordo.int.length - 1][1] : bordo.int[0][0];
          const resto = bordo.int.map(([p, q]) => (inGiu ? { k: bordo.k, x: bordo.x, a: Math.max(p, y0), b: q, poligono: false } : { k: bordo.k, x: bordo.x, a: p, b: Math.min(q, y0), poligono: false })).filter((nn) => nn.b - nn.a >= 0.5);
          cuciGruppo([...fascia, ...resto], yEnd, entra, baseY); yRit = null; fineFatta = true; REP.fineCucita = (REP.fineCucita ?? 0) + 1;
        } else if (fascia.length) cuciGruppo(fascia, y0, entra, baseY); else entra(null);
      } else if (principale.length) {
        const perC = new Map(); for (const n of principale) { const e = perC.get(n.k) ?? []; e.push(n); perC.set(n.k, e); }
        const dalBordo = [...perC.values()].map((e) => ({ x: e[0].x, int: e })).sort((p, q) => (nome === 'S' ? q.x - p.x : p.x - q.x));
        let ux = bordo.x; for (const c of dalBordo) if (Math.abs(c.x - ux) >= PUNTO) { const m = c.int.reduce((q, t) => (t.b - t.a > q.b - q.a ? t : q)); metti([c.x, (m.a + m.b) / 2]); ux = c.x; }
        cuciGruppo(principale, y0, null);
      }
      chiudi(); tipo = 'bordo';
      if (yRit !== null) vai([bordo.x, yRit], seg);
    }
  }
  if (!fineFatta) avanza(inGiu ? bordo.int[bordo.int.length - 1][1] : bordo.int[0][0]); chiudi();
  return seq;
}
// sinistra
{ const b0 = bordiLato(lingue.S, 'S', cS).bordi[0]; pt = [[b0.x, b0.int[0][0]]]; } tipo = 'bordo'; lato(lingue.S, 'S', cS, 1, true);
// verso l'interno da tutti e due i lati: le colonne interrotte di un lato, poi l'altro lato, per ultime le colonne intere da sinistra a destra
const interrotte = (lista, seg) => { let prima = null; for (const c of lista) { const u = pt[pt.length - 1], giu = Math.abs(c.int[0][0] - u[1]) <= Math.abs(c.int[c.int.length - 1][1] - u[1]), elenco = giu ? c.int : [...c.int].reverse(); elenco.forEach(([a, b], i) => { const s_ = giu ? a : b, e = giu ? b : a; cucitura({ k: c.k, x: c.x, s: s_, e }, i === 0 && prima !== null, seg); }); prima = c; } };
const pXa = piene[0].x, pXb = piene[piene.length - 1].x;
// GAMBO_INTERO=1 (Lorenzo, 2026-11-26, disegno piccolo: il gambo di destra pieno di passaggi a zig zag): le colonne interrotte di un
// lato si cuciono dall'esterno verso l'interno o al contrario, quello che fa meno strada di passaggio (misurata come la fa interrotte)
const menoStrada = (lista) => { if (process.env.GAMBO_INTERO !== '1' || lista.length < 2) return lista; const strada = (L) => { let u = pt[pt.length - 1], t = 0; for (const c of L) { const giu = Math.abs(c.int[0][0] - u[1]) <= Math.abs(c.int[c.int.length - 1][1] - u[1]), el = giu ? c.int : [...c.int].reverse(); for (const [a, b] of el) { const s_ = giu ? a : b, e = giu ? b : a; t += Math.hypot(c.x - u[0], s_ - u[1]); u = [c.x, e]; } } return t; };
  const R = [...lista].reverse(); if (strada(R) < strada(lista) - 5) { REP.gamboDentro = (REP.gamboDentro ?? 0) + 1; return R; } return lista; };
tipo = 'denti'; const intS = colonne.filter((c) => c.x < pXa - 0.01 && c.x > Math.min(...presi.S.map((q) => q.x)) + 0.01).map((c) => ({ ...c, int: delCorpo(c, 'S').filter(([a]) => !fattiLiberi.has(chiaveL(c.k, a))) })).filter((c) => c.int.length); interrotte(menoStrada(intS), 1); chiudi();
tipo = 'bordo'; { const u = pt[pt.length - 1], giu = Math.abs(cD.int[0][0] - u[1]) <= Math.abs(cD.int[cD.int.length - 1][1] - u[1]), bD = bordiLato(lingue.D, 'D', cD).bordi, b0 = giu ? bD[0] : bD[bD.length - 1]; vai([b0.x, giu ? b0.int[0][0] : b0.int[b0.int.length - 1][1]], -1); lato(lingue.D, 'D', cD, -1, giu); }
tipo = 'denti'; const intD = colonne.filter((c) => c.x > pXb + 0.01 && c.x < Math.max(...presi.D.map((q) => q.x)) - 0.01).map((c) => ({ ...c, int: delCorpo(c, 'D').filter(([a]) => !fattiLiberi.has(chiaveL(c.k, a))) })).filter((c) => c.int.length).reverse(); interrotte(menoStrada(intD), -1); chiudi();
tipo = 'centro'; const xBS = Math.max(...presi.S.map((q) => q.x)), xBD = Math.min(...presi.D.map((q) => q.x)), corpoCol = piene.filter((c) => c.x > xBS + 0.01 && c.x < xBD - 0.01); interrotte(corpoCol, 1); chiudi(); // le colonne piene oltre il bordo le cuciono le lingue
if (REALE) {
  // il piano per Stilista: i pezzi a punti di fila diventano un oggetto solo; il corpo resta a parte
  const piano = []; for (const q of seq) { if (q.vera) { piano.push({ tipo: 'lingua', nome: q.nome, contorno: q.contorno, in: q.in, out: q.out, conVuoto: q.chiuso?.tipo ?? null }); continue; } const u = piano[piano.length - 1], gr = q.tipo === 'centro' ? 'corpo' : 'punti'; const P = q.punti.map((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000, 0]); if (u && u.tipo === gr) u.punti.push(...P.slice(1)); else piano.push({ tipo: gr, nome: gr === 'corpo' ? 'corpo, colonne intere' : `bordo ${piano.length + 1}`, punti: P }); }
  const conta = {}; piano.forEach((q) => { conta[q.tipo] = (conta[q.tipo] ?? 0) + 1; });
  console.log('piano', JSON.stringify(conta), 'punti a punti', piano.filter((q) => q.punti).reduce((a, q) => a + q.punti.length, 0), 'salti', REP.salti, (REP.saltiMm / 1000).toFixed(2), 'm, il più lungo', REP.saltoMax.toFixed(0), 'senza strada', REP.senzaStrada, 'dritti', REP.dritti, 'a zig zag', REP.vertice, 'sopra il cucito', REP.verticeSopra ?? 0, 'rientri', REP.rientri ?? 0, 'ponti', REP.ponti ?? 0, (REP.pontiMm ?? 0).toFixed(1), 'mm', 'tratti di bordo', REP.spalle ?? 0, 'giunte', REP.giunte ?? 0, 'agganci', REP.agganciS, REP.agganciD, 'bordi spostati', REP.bordiS, REP.bordiD, 'uniti', REP.uniti ?? 0, 'liberi', REP.liberi ?? 0, 'strati', REP.strati ?? 0); console.log('salti oltre 15 mm:', REP.saltiLunghi.join(' ')); console.log('vuoti: dal taglio', REP.foriTaglio ?? 0, 'dentro', REP.foriDentro ?? 0, 'sul bordo del tratto', REP.foriSulBordo ?? 0, '; lingue con vuoto:', piano.filter((q) => q.conVuoto).map((q) => `${q.nome}(${q.conVuoto}, ${q.contorno.length} punti)`).join(' ')); console.log('due vertici', REP.dueVertici ?? 0, 'senza strada', REP.senzaStradaDove ?? '-'); console.log('colonne tolte', REP.tolte.length, REP.tolteMm2.toFixed(1), 'mm2:', REP.tolte.join(' '));
  console.log('meno passaggi:', JSON.stringify({ inizioGambo: REP.inizioGambo ?? 0, fineCucita: REP.fineCucita ?? 0, zoneInPiu: REP.zone ?? 0, gruppiLiberi: REP.gruppiLiberi ?? 0, gamboDentro: REP.gamboDentro ?? 0, gamboCoda: REP.gamboCoda ?? 0, gamboCatene: REP.gamboCatene ?? 0, gamboDopo: REP.gamboDopo ?? 0, gamboTesta: REP.gamboTesta ?? 0 }));
  writeFileSync(process.env.USCITA, JSON.stringify({ piano })); process.exit(0);
}
// le lingue simulate: dove saltano fuori da un ramo all'altro si spezzano
const dentroR = (x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const fin = []; for (const s of seq) { const P = s.punti.map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]); if (s.tipo !== 'lingua') { fin.push({ indice: fin.length, ago: 9, tipo: s.tipo, punti: P }); continue; } let cur = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000; if (l > 4.5 && !dentroR((a[0] + b[0]) / 2000, (a[1] + b[1]) / 2000)) { if (cur.length > 1) fin.push({ indice: fin.length, ago: 9, tipo: 'lingua', punti: cur }); cur = [b]; } else cur.push(b); } if (cur.length > 1) fin.push({ indice: fin.length, ago: 9, tipo: 'lingua', punti: cur }); }
const C = controllo(ring, fin), f = (t) => C.fuori[t] ?? { mm: 0, oltre05: 0, max: 0 };
console.log(`bordi x ${cS.x.toFixed(2)} ${cD.x.toFixed(2)}, largo ${(cD.x - cS.x).toFixed(1)} mm; colonne intere ${corpoCol.length}, interrotte ${intS.length}+${intD.length}; contatti ${JSON.stringify({ S: REP.contattiS, D: REP.contattiD })}, lingue senza bordo ${REP.senzaBordo ?? 0}, isole ${REP.isole ?? 0}`);
console.log(`CONTROLLO: scoperta corpo ${(C.zone.corpo ?? 0).toFixed(1)} mm2, lingue ${((C.zone['lingue sx'] ?? 0) + (C.zone['lingue dx'] ?? 0)).toFixed(1)} mm2; fuori oltre 0,5 mm: bordo+corpo ${(f('bordo').oltre05 + f('centro').oltre05 + f('denti').oltre05).toFixed(0)} mm, lingue ${f('lingua').oltre05.toFixed(0)} mm; massimo fuori bordo+corpo ${Math.max(f('bordo').max, f('centro').max, f('denti').max).toFixed(2)} mm`);
const v = diagnosi(fin), R = v.riepilogo; const t = (o) => fin[Number(String(o).split(/[^0-9]/)[0])]?.tipo ?? '?'; const dove = {}; for (const q of v.doppi) { const k = t(q.primo.oggetti) + '/' + t(q.secondo.oggetti); dove[k] = Math.round((dove[k] ?? 0) + q.mm); }
console.log(`filo ${R.filoM.toFixed(1)} m, punti ${R.punti}, doppi ${R.doppiMm.toFixed(0)} mm in ${R.doppi} ${JSON.stringify(dove)}, il più lungo ${(v.doppi[0]?.mm ?? 0).toFixed(1)} @${v.doppi[0]?.centro.map((x) => x.toFixed(0)) ?? ''}`);
console.log(`salti ${REP.salti}, ${(REP.saltiMm / 1000).toFixed(2)} m, il più lungo ${REP.saltoMax.toFixed(0)} mm, senza strada ${REP.senzaStrada}; oltre 15 mm ${REP.saltiLunghi.length}: ${REP.saltiLunghi.slice(0, 14).join(' ')}`);
const usc = process.env.USCITA; if (usc) writeFileSync(usc, JSON.stringify({ ok: true, oggetti: fin }));

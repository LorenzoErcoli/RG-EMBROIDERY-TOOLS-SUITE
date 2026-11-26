// Il primo caso come il v3: lingue separate, cucite per prime coi passaggi in obliquo nella zona del corpo; poi il corpo a punti, sopra tutto.
// Modulo di calcolo: nessuna chiamata a Stilista. Fuori dal repo.
import { readFileSync } from 'node:fs';
const D = 'dati/';
const O = JSON.parse(readFileSync(D + 'primo-caso-oggetti.json', 'utf8')).oggetti[1];
export const ring = (() => { const q = O.source_path.points.map((p) => [p.x_um / 1000, p.y_um / 1000]); const r = [q[0]]; for (const p of q.slice(1)) if (p[0] !== r[r.length - 1][0] || p[1] !== r[r.length - 1][1]) r.push(p); if (r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop(); return r; })();
export const BASE_COL = Number(process.env.BASE_COL ?? 209.613);
export const PASSO_COL = Number(process.env.PASSO_COL ?? 0.4996), PUNTO = Number(process.env.PUNTO ?? 3.2), SFASA = Number(process.env.SFASA ?? 0.7), MIN_PUNTO = 1.0, SOVRA = 0.4;

// i tagli: dove ogni rientranza arriva al corpo. Si cercano le rientranze a 207 e 222, e si prende l'apice più lontano dal centro.
function archi(XL, XR, sogliaMm = 0) {
  const zona = (x) => (x < XL ? 'S' : x > XR ? 'D' : 'C');
  const n = ring.length; let i0 = 0; for (let i = 0; i < n; i++) if (ring[i][1] < ring[i0][1]) i0 = i;
  const out = []; let cur = [ring[i0]], zc = zona(ring[i0][0]);
  for (let k = 1; k <= n; k++) {
    const a = ring[(i0 + k - 1) % n], b = ring[(i0 + k) % n]; let z = zona(b[0]);
    while (z !== zc) {
      const x = zc === 'S' || z === 'S' ? XL : XR; const t = (x - a[0]) / (b[0] - a[0]); const c = [x, a[1] + (b[1] - a[1]) * t];
      cur.push(c); out.push([zc, cur]); cur = [c]; zc = zc === 'C' ? z : 'C'; z = zona(b[0]);
    }
    cur.push(b);
  }
  out.push([zc, cur]);
  return out;
}
const prova = archi(207, 222);
const apiciS = [], apiciD = [];
{
  const sq = prova.map((a) => a[0]);
  prova.forEach(([z, a], i) => { if (z !== 'C') return; const prima = sq[i - 1], dopo = sq[i + 1]; if (prima === 'S' && dopo === 'S') apiciS.push(Math.max(...a.map((p) => p[0]))); if (prima === 'D' && dopo === 'D') apiciD.push(Math.min(...a.map((p) => p[0]))); });
}
const isolati = (v, s) => { const q = [...v].sort((p, r) => s * (p - r)); while (q.length > 2 && s * (q[1] - q[0]) > 1.5) q.shift(); return q[0]; }; export const XL = isolati(apiciS, 1) - 0.1, XR = isolati(apiciD, -1) + 0.1;

// le lingue: gli archi fuori dai due tagli, abbastanza lunghi da essere lingue. Le piccole uscite restano nel corpo.
const tutti = archi(XL, XR);
const LINGUA_MIN = 15;
export const lingue = { S: [], D: [] };
const corpoAnello = [];
// Il gambo (Lorenzo, 2026-11-11, su un disegno col gambo più largo della parte di corpo fra le rientranze): se un arco di
// lingua comincia sul bordo in cima o in fondo al disegno, le colonne del gambo oltre il taglio sono corpo per tutta la loro
// lunghezza, fino al bordo della lingua, come le cuce Stilista. La lingua si stacca fra due colonne, sul bordo del gambo: un
// taglio orizzontale lascerebbe una riga di fori in fila (Lorenzo: «poi vediamo lo stacco orizzontale»). Senza, il filo
// risaliva lungo il bordo del gambo con giri di 6-14 mm. Vale solo se fra il bordo del gambo e il taglio sta almeno una colonna.
const yTop = Math.min(...ring.map((p) => p[1])), yBot = Math.max(...ring.map((p) => p[1]));
const incrocio = (p, q, x) => [x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])];
// il contorno ha tratti lunghi (fino a 3 mm e oltre): si infittisce a passi di 0,5 mm per misurare il bordo del gambo
const fitto = (a) => { const o = [a[0]]; for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5); for (let t = 1; t <= n; t++) o.push([p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n]); } return o; };
const gambo = (z, a0) => {
  if (process.env.GAMBO_CORPO === '0') return null;
  const a = fitto(a0);
  const s = z === 'S' ? 1 : -1, taglio = z === 'S' ? XL : XR;
  for (const rov of [false, true]) {
    const b = rov ? [...a].reverse() : a, e = b[0];
    if (Math.min(Math.abs(e[1] - yTop), Math.abs(e[1] - yBot)) > 3) continue; // questo capo non sta in cima o in fondo
    const i5 = b.findIndex((p) => Math.abs(p[1] - e[1]) >= 5); if (i5 < 0) continue;
    // il bordo del gambo: scendendo dalla cima (dopo 2 mm, lontano dall'angolo) il punto più esterno, finché il contorno non
    // se ne allontana di oltre 1 mm: lì c'è la spalla. Il taglio sta fra la colonna più esterna del gambo e quella dopo.
    const vicino = b.filter((p) => Math.abs(p[1] - e[1]) >= 2 && Math.abs(p[1] - e[1]) <= 30).map((p) => p[0]).sort((u, w) => (u - w) * s); if (vicino.length < 3) continue;
    const xRif = vicino[Math.floor(vicino.length / 2)];
    const iF = b.findIndex((p) => Math.abs(p[1] - e[1]) >= 2 && (xRif - p[0]) * s > 1.0); if (iF < 0) continue;
    // il bordo del gambo: il 5% più esterno dei punti fra la cima e la spalla (la curva della spalla è corta e non conta)
    const tratto = b.slice(0, iF).filter((p) => Math.abs(p[1] - e[1]) >= 2).map((p) => p[0]).sort((u, w) => (u - w) * s); if (tratto.length < 3) continue;
    const xs = tratto[Math.floor(tratto.length * 0.05)];
    const kIn = s > 0 ? Math.ceil((xs - 0.1 - BASE_COL) / PASSO_COL) : Math.floor((xs + 0.1 - BASE_COL) / PASSO_COL); // anche la colonna sul bordo è del gambo
    const xt = BASE_COL + kIn * PASSO_COL - s * PASSO_COL / 2; if ((taglio - xt) * s < PASSO_COL) continue;
    // la strozzatura: se fra il gambo e la lingua il contorno rientra fin quasi al taglio (oltre 1 mm dentro il bordo del gambo),
    // la lingua si chiude lì, come a una rientranza fra due lingue: il gambo sotto è corpo, la radice della lingua sopra resta
    // lingua. Senza, il corpo aveva pezzi sopra e sotto la strozzatura e il filo la attraversava 5-6 volte (Lorenzo: «più di 3
    // passaggi»). Il taglio orizzontale nel punto più stretto tocca al massimo una colonna.
    let iW = -1; for (let i = i5; i < iF; i++) if (iW < 0 || (b[i][0] - b[iW][0]) * s > 0) iW = i;
    if (iW >= 0 && (b[iW][0] - xs) * s > 1.0 && process.env.STROZZATURA !== '0') {
      // il taglio è verticale anche qui, fra la colonna che la strozzatura lascia fuori e la prima dentro: nessuna colonna spezzata
      // (con un taglio orizzontale la colonna in mezzo si spezzava e restavano 8 mm scoperti)
      const W = b[iW], kW = s > 0 ? Math.floor((W[0] - BASE_COL) / PASSO_COL) : Math.ceil((W[0] - BASE_COL) / PASSO_COL), xw = BASE_COL + kW * PASSO_COL + s * PASSO_COL / 2;
      if ((taglio - xw) * s >= PASSO_COL / 2) {
        let iQ2 = -1; for (let i = b.length - 2; i > iW; i--) if ((b[i][0] - xw) * s < 0 && (b[i + 1][0] - xw) * s >= 0) { iQ2 = i; break; }
        if (iQ2 > iW) { const Q2 = incrocio(b[iQ2], b[iQ2 + 1], xw), Wc = [xw, W[1]]; return { rov, xt: xw, strozzatura: true, corpo: [...b.slice(0, iW + 1), Wc, Q2, ...b.slice(iQ2 + 1)], lingua: [Wc, ...b.slice(iW, iQ2 + 1), Q2] }; }
      }
    }
    // dove il contorno passa il taglio: alla spalla (andando) e al bordo inferiore della lingua (tornando)
    // dalla spalla indietro fino a dove il contorno passa il taglio
    let iP = -1; for (let i = iF - 1; i >= 0; i--) if ((b[i][0] - xt) * s >= 0 && (b[i + 1][0] - xt) * s < 0) { iP = i; break; }
    let iQ = -1; for (let i = b.length - 2; i > iP; i--) if ((b[i][0] - xt) * s < 0 && (b[i + 1][0] - xt) * s >= 0) { iQ = i; break; }
    if (iP < 0 || iQ < 0) continue;
    const P = incrocio(b[iP], b[iP + 1], xt), Q = incrocio(b[iQ], b[iQ + 1], xt);
    return { rov, xt, corpo: [...b.slice(0, iP + 1), P, Q, ...b.slice(iQ + 1)], lingua: [P, ...b.slice(iP + 1, iQ + 1), Q] };
  }
  return null;
};
for (const [z, a] of tutti) {
  const largo = Math.max(...a.map((p) => p[0])) - Math.min(...a.map((p) => p[0]));
  if (z !== 'C' && largo >= LINGUA_MIN) {
    const x = z === 'S' ? XL : XR, xc = z === 'S' ? XL + SOVRA : XR - SOVRA;
    const g = gambo(z, a), a0 = a;
    if (g) {
      const L = g.rov ? [...g.lingua].reverse() : g.lingua, xg = g.xt + (z === 'S' ? SOVRA : -SOVRA);
      const c = [[xg, L[0][1]], ...L, [xg, L[L.length - 1][1]]];
      // l'altezza della lingua resta quella dell'arco intero, dalla cima del gambo: lo schema divide il corpo prima di una lingua
      // alla sua altezza, e alla spalla lascerebbe le colonne del gambo spezzate in orizzontale (Lorenzo: «rischia di vedersi lo stacco»)
      const Y = g.strozzatura ? L : a0; // con la strozzatura la lingua è una lingua come le altre, alta quanto lei
      lingue[z].push({ c, y0: Math.min(Y[0][1], Y[Y.length - 1][1]), y1: Math.max(Y[0][1], Y[Y.length - 1][1]), xc: xg, taglio: g.xt, gambo: true, strozzatura: !!g.strozzatura });
      corpoAnello.push(...(g.rov ? [...g.corpo].reverse() : g.corpo));
    } else {
      const c = [[xc, a[0][1]], ...a, [xc, a[a.length - 1][1]]];
      lingue[z].push({ c, y0: Math.min(a[0][1], a[a.length - 1][1]), y1: Math.max(a[0][1], a[a.length - 1][1]), xc, taglio: x });
      corpoAnello.push(a[0], a[a.length - 1]);
    }
  } else corpoAnello.push(...a);
}
lingue.S.sort((p, q) => p.y0 - q.y0); lingue.D.sort((p, q) => p.y0 - q.y0);
// le colonne del gambo diventate corpo: fra il taglio del gambo e il taglio delle lingue
export const delGambo = (x) => lingue.S.some((l) => l.gambo && x > l.taglio && x < XL) || lingue.D.some((l) => l.gambo && x < l.taglio && x > XR);
export const corpo = corpoAnello;
const secchi = new Map();
for (let i = 0, j = corpo.length - 1; i < corpo.length; j = i++) { const lo = Math.floor(Math.min(corpo[i][1], corpo[j][1])), hi = Math.floor(Math.max(corpo[i][1], corpo[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([corpo[i], corpo[j]]); } }
export const fori = process.env.SENZA_FORI ? [] : JSON.parse(readFileSync('fori-veri.json', 'utf8'));
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export const inForo = (x, y) => fori.some((f) => x >= f.box[0] && x <= f.box[1] && y >= f.box[2] && y <= f.box[3] && inPol(f.punti, x, y));
const dentroSenzaFori = (x, y) => { let c = false; const e = secchi.get(Math.floor(y)); if (!e) return false; for (const [[xi, yi], [xj, yj]] of e) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c; };
export const dentroCorpo = (x, y) => dentroSenzaFori(x, y) && !inForo(x, y);
const tuttoDentro = (a, b, marg = 0.35) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(2, Math.ceil(l / 0.25)); for (let i = 1; i < n; i++) { const t = i / n; if (t * l < marg || (1 - t) * l < marg) continue; if (!dentroCorpo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; } return true; };

// Il bordo del centrale levigato dove non ci sono lingue (LEVIGA = finestra in mm, in prova; spento di base). Lorenzo, 2026-11-26:
// «prova a levigare i bordi del centrale dove non ci sono le lingue e vediamo se viene più facile». Dove il contorno fa gli smerli
// le colonne vicine al bordo hanno più pezzi, e il filo passava sotto il raso da un pezzo all'altro, colonna per colonna. Il bordo
// di ogni lato, lontano almeno 8 mm da ogni lingua, diventa la sua media mobile lungo l'altezza: le sporgenze si abbassano e le
// rientranze si riempiono, la forma resta il più possibile quella.
export const LEVIGATO_ = 0; const LEVIGA = Number(process.env.LEVIGA ?? 0), RIEMPI = process.env.RIEMPI === '1', DIST = Number(process.env.LEVIGA_DIST ?? 8), lisci = { S: null, D: null }; export const LEVIGATO = { mm2: 0, tratti: 0 };
if (LEVIGA > 0) for (const z of ['S', 'D']) {
  const s = z === 'S' ? 1 : -1, cx = (XL + XR) / 2, lato = lingue[z], yA = Math.min(...lato.map((l) => l.y1)), yB = Math.max(...lato.map((l) => l.y0)), libero = (y) => y > yA && y < yB && !lato.some((l) => y > l.y0 - DIST && y < l.y1 + DIST); // solo fra la prima e l'ultima lingua: sopra e sotto c'è il gambo
  const y0 = Math.ceil(yTop) + 2, ys = []; for (let y = y0; y <= yBot - 2; y += 0.5) ys.push(y);
  const tg = z === 'S' ? XL : XR, bordo = ys.map((y) => { if (!libero(y) || (!RIEMPI && !dentroSenzaFori(tg + s * 2.5, y))) return null; // solo dove il corpo è largo fino al taglio, non in cima e in fondo
    let x = cx; while (dentroSenzaFori(x - s * 0.05, y) && Math.abs(x - cx) < 40) x -= s * 0.05; return x; });
  // RIEMPI=1 (Lorenzo, 2026-11-26: «chiudi i vuoti senza accorciare le colonne»): la media lasciava buchi dove accorciava le colonne
  // sulle sporgenze. Qui il bordo è il più esterno nella finestra, poi la media dei più esterni: solo rientranze riempite, nessuna colonna
  // accorciata (i pezzi di prima restano tutti).
  const h = Math.round(LEVIGA / 2 / 0.5), media = (v, i) => { if (v[i] === null) return null; let t = 0, n = 0; for (let j = i - h; j <= i + h; j++) { let k = j; while (k !== i && v[k] == null) k += k < i ? 1 : -1; if (v[k] != null) { t += v[k]; n++; } } return t / n; };
  const fuori = (i) => { if (bordo[i] === null) return null; let e = bordo[i]; for (let j = i - h; j <= i + h; j++) if (bordo[j] != null && s * (bordo[j] - e) < 0) e = bordo[j]; return e; };
  const est = RIEMPI ? bordo.map((_, i) => fuori(i)) : bordo, es0 = est.map((_, i) => media(est, i)), es = RIEMPI ? es0.map((e, i) => (e === null ? null : s * (e - bordo[i]) > 0 ? bordo[i] : e)) : es0;
  lisci[z] = { y0, es, s }; LEVIGATO.tratti += es.filter((e, i) => e !== null && es[i - 1] == null).length;
}
const levigata = (x, int) => {
  const z = x < (XL + XR) / 2 ? 'S' : 'D', L = lisci[z]; if (!L) return int;
  const { y0, es, s } = L, at = (y) => es[Math.round((y - y0) / 0.5)] ?? null; let out = [];
  // fuori dai tratti levigati i pezzi restano; dentro, la colonna c'è dove sta oltre il bordo levigato
  for (const [a, b] of int) { let c = null; for (let y = a; ; y = Math.min(y + 0.25, b)) { const fuori = at(y) === null; if (fuori && c === null) c = y; if ((!fuori || y === b) && c !== null) { const e = fuori ? y : y - 0.25; if (e - c > 0.05) out.push([c, e]); c = null; } if (y === b) break; } }
  out = RIEMPI ? int.map((q) => [...q]) : out.filter(([a, b]) => b - a > 0.05);
  let run = null; for (let i = 0; i < es.length; i++) { const y = y0 + i * 0.5, ok = es[i] !== null && s * (x - es[i]) >= 0; if (ok && !run) run = [y, y]; else if (ok) run[1] = y; if ((!ok || i === es.length - 1) && run) { out.push([run[0] - 0.25, run[1] + 0.25]); run = null; } }
  out.sort((p, q) => p[0] - q[0]); const m = []; for (const q of out) { const u = m[m.length - 1]; if (u && q[0] <= u[1] + 0.3) u[1] = Math.max(u[1], q[1]); else m.push([...q]); }
  const prima = int.reduce((t, [a, b]) => t + b - a, 0), dopo = m.reduce((t, [a, b]) => t + b - a, 0); LEVIGATO.mm2 += Math.abs(dopo - prima) * PASSO_COL;
  return RIEMPI ? m : m.filter(([a, b]) => b - a >= 1.0);
};
// le colonne del corpo
const xMin = Math.min(...corpo.map((p) => p[0])), xMax = Math.max(...corpo.map((p) => p[0]));
export const colonne = [];
export const SCALINI = { uniti: 0, tolti: 0 };
{
  const base = BASE_COL; let k0 = Math.ceil((xMin + 0.05 - base) / PASSO_COL);
  for (let k = k0; base + k * PASSO_COL < xMax - 0.05; k++) {
    const x = base + k * PASSO_COL, ys = [];
    for (let i = 0, j = corpo.length - 1; i < corpo.length; j = i++) { const [xi, yi] = corpo[i], [xj, yj] = corpo[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); }
    ys.sort((a, b) => a - b);
    let int = []; for (let i = 0; i + 1 < ys.length; i += 2) if (ys[i + 1] - ys[i] >= 1.0) int.push([ys[i], ys[i + 1]]);
    if (LEVIGA > 0) int = levigata(x, int);
    for (const f of fori) { if (x <= f.box[0] || x >= f.box[1]) continue; const yf = []; for (let i = 0, j = f.punti.length - 1; i < f.punti.length; j = i++) { const [xi, yi] = f.punti[i], [xj, yj] = f.punti[j]; if ((xi > x) !== (xj > x)) yf.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } yf.sort((a, b) => a - b); for (let i = 0; i + 1 < yf.length; i += 2) { const [lo, hi] = [yf[i], yf[i + 1]], nuovo = []; for (const [a, b] of int) { if (hi <= a || lo >= b) { nuovo.push([a, b]); continue; } if (lo - a >= 1.0) nuovo.push([a, lo]); if (b - hi >= 1.0) nuovo.push([hi, b]); } int = nuovo; } }
    // Gli scalini del bordo nei gambi (Lorenzo, 2026-11-24: «troppi passaggi sotto il gambo centrale, troviamo un modo per ridurne un
    // po' anche a costo di togliere qualche scalino»). Dove su quel lato non c'è una lingua, il bordo che ondeggia spezzava le colonne
    // in 2-5 pezzi e il filo passava sotto il raso da un pezzo all'altro (fino a 17 passaggi in una riga): due pezzi staccati da meno
    // di SCALINO_BUCO mm si cuciono di seguito, e così attraverso una rientranza bassa (fino a SCALINO_FONDO mm, lunga fino a
    // SCALINO_LUNGO mm: la si riempie); con SCALINO_PEZZO (di serie 0) un pezzetto più corto staccato dal resto della colonna non si cuce:
    // spento, perché lasciava buchi (Lorenzo, 2026-11-24).
    if (process.env.SCALINI !== '0' && int.length > 1) {
      const lato = x < (XL + XR) / 2 ? lingue.S : lingue.D, libero = (y0, y1) => !lato.some((l) => y1 > l.y0 - 8 && y0 < l.y1 + 8); // lontano almeno 8 mm da ogni lingua: vicino alle punte delle rientranze univa colonne che lo schema poi rispezzava
      const BUCO = Number(process.env.SCALINO_BUCO ?? 2), PEZZO = Number(process.env.SCALINO_PEZZO ?? 0), FONDO = Number(process.env.SCALINO_FONDO ?? 1.5), LUNGO = Number(process.env.SCALINO_LUNGO ?? 15), U = [];
      // una rientranza bassa (al massimo FONDO mm verso l'interno, lunga al massimo LUNGO mm) si riempie: la colonna la attraversa cucendo
      const dentroVerso = x < (XL + XR) / 2 ? 1 : -1, bassa = (y0, y1) => { if (y1 - y0 > LUNGO) return false; for (let y = y0 + 0.25; y < y1; y += 0.5) if (!dentroSenzaFori(x + dentroVerso * FONDO, y)) return false; return true; };
      for (const q of int) { const u = U[U.length - 1]; if (u && (q[0] - u[1] < BUCO || bassa(u[1], q[0])) && libero(u[1], q[0]) && !fori.some((f) => inPol(f.punti, x, (u[1] + q[0]) / 2))) { u[1] = q[1]; SCALINI.uniti++; } else U.push([q[0], q[1]]); }
      int = U; if (int.some((q) => q[1] - q[0] >= PEZZO)) int = int.filter((q) => { const via = q[1] - q[0] < PEZZO && libero(q[0], q[1]); if (via) SCALINI.tolti++; return !via; });
    }
    if (int.length) colonne.push({ k, x, int, lung: int.reduce((s, q) => s + q[1] - q[0], 0) });
  }
}
const maxL = Math.max(...colonne.map((c) => c.lung));
export const piene = colonne.filter((c) => c.int.length === 1 && c.lung > maxL * 0.9);
const kp = piene.map((c) => c.k), kMin = Math.min(...kp), kMax = Math.max(...kp);

export const LIMITE_ =0; const LIMITE = Number(process.env.LIMITE ?? Infinity);
const TAN = Math.tan(12 * Math.PI / 180), SCOSTA = [0, 0.7, -0.7, 1.4, -1.4];
let turno = 0;
// Quello che è già stato cucito. Un salto nuovo non ci deve correre sopra: stesse soglie larghe della misura (10 gradi, 0,25 mm, 0,6 mm di sovrapposizione).
export const fatti = [];
export const azzeraFatti = () => { fatti.length = 0; turno = 0; cucite.clear(); giro_sopra.n = 0; };
export const giro_sopra = { n: 0 };
export const ricorda = (a, b) => { if (a[0] !== b[0] || a[1] !== b[1]) fatti.push([a, b]); };
const STRETTO = process.env.RIPASSO_STRETTO === '1', ANG = Math.cos((STRETTO ? 8.5 : 10) * Math.PI / 180), R_SOVRA = STRETTO ? 0.8 : 0.6, R_DIST = STRETTO ? 0.17 : 0.25;
function ripassa(a, b) {
  const ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy); if (l < 0.6) return false;
  const dx = ux / l, dy = uy / l;
  for (const [c, d] of fatti) {
    const vx = d[0] - c[0], vy = d[1] - c[1], m = Math.hypot(vx, vy); if (m < 0.6) continue;
    if (Math.abs(dx * vx + dy * vy) / m < ANG) continue;
    const t1 = (c[0] - a[0]) * dx + (c[1] - a[1]) * dy, t2 = (d[0] - a[0]) * dx + (d[1] - a[1]) * dy;
    const lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(l, Math.max(t1, t2)); if (hi - lo < R_SOVRA) continue;
    const dist = (t) => { const px = a[0] + dx * t, py = a[1] + dy * t, w = ((px - c[0]) * vx + (py - c[1]) * vy) / (m * m), qx = c[0] + vx * w, qy = c[1] + vy * w; return Math.hypot(px - qx, py - qy); };
    if (Math.min(dist(lo), dist(hi)) < R_DIST) return true;
  }
  return false;
}
const cucite = new Map();
export const segnaCucita = (k, y0, y1) => { let e = cucite.get(k); if (!e) cucite.set(k, (e = [])); e.push([Math.min(y0, y1), Math.max(y0, y1)]); };
const sopraCucito = (x, y) => { const k = Math.round((x - BASE_COL) / PASSO_COL), e = cucite.get(k); if (!e) return false; for (const [a, b] of e) if (y >= a - 0.3 && y <= b + 0.3) return true; return false; };
/** Il filo corre sopra colonne già cucite? Allora resterebbe a vista. I primi e ultimi 0,6 mm non contano: sono l'attacco alla colonna appena finita. */
export const aVista = (v) => { for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.25)); for (let t = 0; t <= n; t++) { const q = t / n; if ((i === 1 && q * l < 0.6) || (i === v.length - 1 && (1 - q) * l < 0.6)) continue; if (sopraCucito(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)) return true; } } return false; };
export const libero = (v) => { for (let i = 1; i < v.length; i++) if (ripassa(v[i - 1], v[i])) return false; return true; };
/** Per i salti lunghi: la strada si costruisce un tratto alla volta, ognuno obliquo, dentro il disegno, sul non cucito e senza correre sopra agli altri. */
function corsia(a, b, seg) {
  const s = Math.sign(b[1] - a[1]), PASSO = 7.8;
  const buono = (p, q) => dentroCorpo(q[0], q[1]) && tuttoDentro(p, q) && !aVista([p, q]) && !ripassa(p, q);
  for (let d = 0.3; d < 8; d += 0.25) for (const sg of [seg, -seg]) for (const ea of SCOSTA) {
    const iniz = [a[0] + sg * d, a[1] + ea]; if (!dentroCorpo(iniz[0], iniz[1]) || !tuttoDentro(a, iniz) || ripassa(a, iniz)) continue;
    const v = [a, iniz]; let p = iniz, verso = 1, ok = true;
    while (Math.abs(b[1] - p[1]) > 3) {
      const resto = Math.abs(b[1] - p[1]), tratto = Math.min(PASSO, Math.max(1.5, resto - 1)), y = p[1] + s * tratto, largo = Math.max(0.5, TAN * tratto); let trovato = null;
      for (const m of [1, 1.3, 1.7, 2.2]) { for (const w of [verso, -verso]) { const q = [p[0] + w * m * largo, y]; if (buono(p, q)) { trovato = q; verso = -w; break; } } if (trovato) break; }
      if (!trovato) { ok = false; break; }
      v.push(trovato); p = trovato;
    }
    if (!ok) continue;
    for (const sb of [sg, -sg]) for (const eb of SCOSTA) for (let db = 0.3; db < 4; db += 0.25) {
      const fine = [b[0] + sb * db, b[1] + eb];
      if (!dentroCorpo(fine[0], fine[1]) || Math.abs(fine[0] - p[0]) < TAN * Math.abs(fine[1] - p[1])) continue;
      if (buono(p, fine) && tuttoDentro(fine, b) && !ripassa(fine, b)) return [...v, fine, b];
    }
  }
  return null;
}
/** Da a a b dentro il corpo, sempre in obliquo (almeno 12 gradi dalle colonne): esce di lato, scorre a zig zag, rientra di lato. Non corre sopra a niente di già cucito. */
export function giro(a, b, seg) {
  const dy = b[1] - a[1], dx = b[0] - a[0];
  if (tuttoDentro(a, b) && (Math.abs(dy) < 2 || Math.abs(dx) >= TAN * Math.abs(dy)) && libero([a, b]) && !aVista([a, b])) return [a, b];
  if (Math.abs(dy) > 40) { const c = corsia(a, b, seg); if (c) return c; }
  const scarto = ((turno++ * 0.37) % 1.1);
  for (const rigido of [true, false]) for (const passo of [7.8, 6.1, 9.7, 5.2, 11.3]) {
    const n = Math.max(2, Math.round(Math.abs(dy) / passo));
    for (const molt of [1, 1.5, 2]) {
      const amp = Math.max(0.5, molt * TAN * Math.abs(dy) / n);
      for (let d = 0.3; d < 8; d += 0.25) for (const sg of [seg, -seg]) for (const sb of [sg, -sg]) for (const ea of SCOSTA) for (const eb of SCOSTA) {
        const xa = a[0] + sg * (d + scarto), xb = b[0] + sb * (d + scarto), v = [a, [xa, a[1] + ea]];
        for (let i = 1; i < n; i++) v.push([xa + (xb - xa) * i / n + sg * (i % 2 ? amp : 0), a[1] + dy * i / n]);
        v.push([xb, b[1] + eb], b);
        let ok = true;
        for (let i = 1; i < v.length && ok; i++) ok = (i === v.length - 1 || dentroCorpo(v[i][0], v[i][1])) && tuttoDentro(v[i - 1], v[i]);
        if (ok && libero(v) && (!rigido || !aVista(v))) { if (!rigido) giro_sopra.n++; return v; }
      }
    }
  }
  av_ripassi.n++; av_ripassi.casi = av_ripassi.casi ?? []; { let dentro = 0, tot = 0; for (let d = 0.3; d < 14; d += 0.25) for (const sg of [seg, -seg]) { tot++; if (dentroCorpo(a[0] + sg * d, a[1]) && dentroCorpo(b[0] + sg * d, b[1])) dentro++; } av_ripassi.casi.push(`${a.map((x) => x.toFixed(2))} -> ${b.map((x) => x.toFixed(2))} seg ${seg} a-dentro ${dentroCorpo(a[0] + seg * 0.5, a[1])} b-dentro ${dentroCorpo(b[0] + seg * 0.5, b[1])} candidati ${dentro}/${tot}`); }
  return null;
}
export const av_ripassi = { n: 0 };
/** Una spezzata in punti non più lunghi di `passo`. */
export function aPunti(v, passo = 3.2) {
  const o = []; for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(l / passo)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o;
}
const interseca = (pol, x) => { const ys = []; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } ys.sort((p, q) => p - q); const o = []; for (let i = 0; i + 1 < ys.length; i += 2) if (ys[i + 1] - ys[i] >= 0.5) o.push([ys[i], ys[i + 1]]); return o; };
const BASE = BASE_COL;
/** Una lingua come la cuce Stilista: strada dal corpo alla punta, ritorno a raso, colonne sulla griglia del corpo; parte e finisce dentro il corpo. */
export function cuciLingua(l, lato) {
  const xs = l.c.map((p) => p[0]), xa = Math.min(...xs), xb = Math.max(...xs), cols = [];
  const k0 = Math.ceil((xa - BASE) / PASSO_COL), k1 = Math.floor((xb - BASE) / PASSO_COL);
  for (let k = k0; k <= k1; k++) { const x = BASE + k * PASSO_COL; if (lato === 'S' ? x >= XL : x <= XR) continue; const int = interseca(l.c, x); if (int.length) cols.push({ k, x, int }); }
  cols.sort((p, q) => (lato === 'S' ? q.x - p.x : p.x - q.x));
  const h = l.y1 - l.y0, ent = [l.xc, l.y0 + h * 0.35], usc = [l.xc, l.y0 + h * 0.65], pt = [ent];
  const metti = (p) => { const u = pt[pt.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) >= MIN_PUNTO) pt.push(p); };
  let ux = ent[0];
  for (const c of cols) if (Math.abs(c.x - ux) >= PUNTO) { const m = c.int.reduce((q, r) => (r[1] - r[0] > q[1] - q[0] ? r : q)); metti([c.x, (m[0] + m[1]) / 2]); ux = c.x; }
  for (const c of [...cols].reverse()) {
    const u = pt[pt.length - 1];
    const dall = Math.abs(c.int[0][0] - u[1]) <= Math.abs(c.int[c.int.length - 1][1] - u[1]);
    for (const [a, b] of dall ? c.int : [...c.int].reverse()) {
      const s = dall ? a : b, e = dall ? b : a, f = ((c.k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO, fori = [];
      for (let m = Math.ceil((a - f) / PUNTO); m * PUNTO + f < b; m++) { const y = m * PUNTO + f; if (y - a >= MIN_PUNTO && b - y >= MIN_PUNTO) fori.push(y); }
      if (!dall) fori.reverse();
      metti([c.x, s]); for (const y of fori) metti([c.x, y]); metti([c.x, e]);
    }
  }
  metti(usc);
  return pt;
}
/** I pezzi di colonna di un lato come un albero: ogni pezzo confluisce in quello della colonna successiva verso il centro. */
function albero(cols) {
  const livelli = cols.map((c) => c.int.map(([a, b]) => ({ c, a, b, figli: [], padre: null, liv: 0 })));
  livelli.forEach((l, i) => l.forEach((n) => { n.liv = i; }));
  for (let i = 0; i + 1 < livelli.length; i++) for (const n of livelli[i]) {
    let best = null, bv = -Infinity;
    for (const q of livelli[i + 1]) { const ov = Math.min(n.b, q.b) - Math.max(n.a, q.a); if (ov > bv) { bv = ov; best = q; } }
    n.padre = best; best.figli.push(n);
  }
  return livelli[livelli.length - 1] ?? [];
}
const percorso = (n, m) => { const su = []; const antenati = new Set(); for (let q = m; q; q = q.padre) antenati.add(q); let q = n; while (q && !antenati.has(q)) { su.push(q); q = q.padre; } if (!q) return null; const giu = []; for (let r = m; r !== q; r = r.padre) giu.push(r); return [...su, q, ...giu.reverse()]; };
/**
 * Tutto il ricamo in sequenza: ogni lingua continua nel suo dente, dente dopo dente verso il centro; poi le colonne piene da sinistra a destra.
 * Ritorna una lista di pezzi { tipo: 'lingua' | 'denti' | 'centro', punti, lingua? }: le lingue le cucirà Stilista, il resto va a punti.
 */
export function cuciTutto() {
  azzeraFatti();
  const seq = [], av = { salti: 0, salMm: 0, nonGirati: 0, fuori: 0, lingueSenzaDente: 0 };
  let pt = null, tipo = 'denti';
  const ultimo = () => pt[pt.length - 1];
  const chiudi = () => { if (pt && pt.length > 1) seq.push({ tipo, punti: pt }); pt = null; };
  const nuovo = (t, da) => { chiudi(); tipo = t; pt = [[...da]]; };
  const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
  const metti = (p) => { if (Math.hypot(p[0] - ultimo()[0], p[1] - ultimo()[1]) >= MIN_PUNTO) pt.push(p); };
  const riga = (c, y0, y1) => {
    const lo = Math.min(y0, y1), hi = Math.max(y0, y1), f = fase(c.k), fori = [];
    for (let m = Math.ceil((lo - f) / PUNTO); m * PUNTO + f < hi; m++) { const y = m * PUNTO + f; if (y - lo >= MIN_PUNTO && hi - y >= MIN_PUNTO) fori.push(y); }
    if (y1 < y0) fori.reverse();
    for (const y of fori) metti([c.x, y]);
    metti([c.x, y1]);
    ricorda([c.x, y0], [c.x, y1]); segnaCucita(c.k, y0, y1);
  };
  const stira = (v) => { const o = [v[0]]; let i = 0; while (i < v.length - 1) { let j = v.length - 1; while (j > i + 1 && (!tuttoDentro(v[i], v[j]) || aVista([v[i], v[j]]))) j--; o.push(v[j]); i = j; } return o; };
  const obliquo = (v, seg) => { const o = [v[0]]; for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]], dy = b[1] - a[1], dx = b[0] - a[0]; if (!tuttoDentro(a, b) || !libero([a, b]) || aVista([a, b]) || (Math.abs(dy) > 2.5 && Math.abs(dx) < TAN * Math.abs(dy))) { const g = giro(a, b, seg); if (g) o.push(...g.slice(1)); else { av.nonGirati++; o.push(b); } } else o.push(b); } return o; };
  const cuci = (v, seg) => {
    const a = v[0], b = v[v.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 3.2 && tuttoDentro(a, b) && libero([a, b]) && !aVista([a, b])) { ricorda(a, b); metti(b); return; }
    if (d >= LIMITE) { av.spostamenti = (av.spostamenti ?? 0) + 1; const t = tipo; chiudi(); tipo = t; pt = [[...b]]; return; }
    const g = obliquo(stira(v), seg);
    for (let i = 1; i < g.length; i++) if (!tuttoDentro(g[i - 1], g[i])) av.fuori++;
    av.salti++; const pp = aPunti(g); for (let i = 0; i < pp.length; i++) av.salMm += Math.hypot(pp[i][0] - (i ? pp[i - 1][0] : a[0]), pp[i][1] - (i ? pp[i - 1][1] : a[1]));
    for (let i = 1; i < g.length; i++) ricorda(g[i - 1], g[i]);
    for (const q of pp.slice(0, -1)) metti(q); metti(b);
  };
  const strada = (attuale, n, seg, entrata, verso) => {
    const u = ultimo(), v = [u], via = attuale ? percorso(attuale, n) : null;
    if (via) { let y = u[1]; for (const q of via.slice(1, -1)) { y = Math.min(q.b - 0.3, Math.max(q.a + 0.3, y)); v.push([q.c.x, y]); } }
    else if (entrata !== undefined) v.push([entrata, u[1]], [entrata, verso[1]]);
    v.push(verso); cuci(v, seg);
  };
  const lato = (cols, tongues, nome, seg, entrata, dallAlto) => {
    const radici = albero(cols), ordina = (l) => [...l].sort((p, q) => (dallAlto ? p.a - q.a : q.a - p.a));
    const tutti = []; const rac = (n) => { tutti.push(n); n.figli.forEach(rac); }; radici.forEach(rac);
    const legate = new Map();
    for (const l of tongues) {
      let best = null, bv = -Infinity;
      for (const n of tutti) { if (n.figli.length) continue; const ov = Math.min(n.b, l.y1) - Math.max(n.a, l.y0) - n.liv * 0.01; if (ov > bv) { bv = ov; best = n; } }
      if (bv <= 0) av.lingueSenzaDente++;
      if (!legate.has(best)) legate.set(best, []); legate.get(best).push(l);
    }
    let cur = null;
    const visita = (n) => {
      for (const f of ordina(n.figli)) visita(f);
      const lg = [...(legate.get(n) ?? [])].sort((p, q) => (dallAlto ? p.y0 - q.y0 : q.y0 - p.y0));
      for (const l of lg) {
        const r = cuciLingua(l, nome);
        if (pt) { strada(cur, n, seg, entrata, r[0]); chiudi(); }
        seq.push({ tipo: 'lingua', punti: r, lingua: l, lato: nome }); for (let i = 1; i < r.length; i++) ricorda(r[i - 1], r[i]);
        tipo = 'denti'; pt = [[...r[r.length - 1]]]; cur = n;
      }
      if (!pt) { tipo = 'denti'; pt = [[n.c.x, n.a]]; }
      const u = ultimo(), dall = Math.abs(n.a - u[1]) <= Math.abs(n.b - u[1]), s = dall ? n.a : n.b, e = dall ? n.b : n.a;
      strada(cur, n, seg, entrata, [n.c.x, s]); riga(n.c, s, e); cur = n;
    };
    for (const r of ordina(radici)) visita(r);
  };
  const sinistra = colonne.filter((c) => c.k < kMin), destra = colonne.filter((c) => c.k > kMax).reverse();
  lato(sinistra, lingue.S, 'S', 1, piene[0].x + 0.2, true);
  lato(destra, lingue.D, 'D', -1, piene[piene.length - 1].x - 0.2, false);
  nuovo('centro', ultimo());
  for (const c of piene) { const u = ultimo(), [a, b] = c.int[0], dall = Math.abs(a - u[1]) <= Math.abs(b - u[1]), s = dall ? a : b, e = dall ? b : a; cuci([u, [c.x, s]], 1); riga(c, s, e); }
  chiudi();
  return { seq, av };
}

/**
 * Sul contorno vero, nessun bordo dritto: i pezzi di colonna restano quelli del disegno. Ogni pezzo si cuce dopo quelli che ci confluiscono, scegliendo il più vicino fra i pronti.
 * ordine 'SCD': sinistra, centro, destra (come il v3). 'SDC': sinistra, destra, centro. peso: quanto costa tornare indietro rispetto al verso di marcia.
 */
export function cuciContorno({ ordine = 'SCD', peso = 0 } = {}) {
  azzeraFatti();
  const seq = [], av = { salti: 0, salMm: 0, nonGirati: 0, fuori: 0, lingueSenzaDente: 0, saltoMax: 0, saltiLunghi: 0 };
  let pt = null, tipo = 'denti';
  const ultimo = () => pt[pt.length - 1];
  const chiudi = () => { if (pt && pt.length > 1) seq.push({ tipo, punti: pt }); pt = null; };
  const nuovo = (t, da) => { chiudi(); tipo = t; pt = [[...da]]; };
  const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
  const metti = (p) => { if (Math.hypot(p[0] - ultimo()[0], p[1] - ultimo()[1]) >= MIN_PUNTO) pt.push(p); };
  const riga = (c, y0, y1) => {
    const lo = Math.min(y0, y1), hi = Math.max(y0, y1), f = fase(c.k), fori = [];
    for (let m = Math.ceil((lo - f) / PUNTO); m * PUNTO + f < hi; m++) { const y = m * PUNTO + f; if (y - lo >= MIN_PUNTO && hi - y >= MIN_PUNTO) fori.push(y); }
    if (y1 < y0) fori.reverse();
    for (const y of fori) metti([c.x, y]);
    metti([c.x, y1]);
    ricorda([c.x, y0], [c.x, y1]); segnaCucita(c.k, y0, y1);
  };
  const stira = (v) => { const o = [v[0]]; let i = 0; while (i < v.length - 1) { let j = v.length - 1; while (j > i + 1 && (!tuttoDentro(v[i], v[j]) || aVista([v[i], v[j]]))) j--; o.push(v[j]); i = j; } return o; };
  const obliquo = (v, seg) => { const o = [v[0]]; for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]], dy = b[1] - a[1], dx = b[0] - a[0]; if (!tuttoDentro(a, b) || !libero([a, b]) || aVista([a, b]) || (Math.abs(dy) > 2.5 && Math.abs(dx) < TAN * Math.abs(dy))) { const g = giro(a, b, seg); if (g) o.push(...g.slice(1)); else { av.nonGirati++; o.push(b); } } else o.push(b); } return o; };
  const cuci = (v, seg) => {
    const a = v[0], b = v[v.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 3.2 && tuttoDentro(a, b) && libero([a, b]) && !aVista([a, b])) { ricorda(a, b); metti(b); return; }
    const g = obliquo(stira(v), seg);
    for (let i = 1; i < g.length; i++) if (!tuttoDentro(g[i - 1], g[i])) av.fuori++;
    av.salti++; const pp = aPunti(g); let tot = 0; for (let i = 0; i < pp.length; i++) tot += Math.hypot(pp[i][0] - (i ? pp[i - 1][0] : a[0]), pp[i][1] - (i ? pp[i - 1][1] : a[1]));
    av.salMm += tot; av.saltoMax = Math.max(av.saltoMax, tot); if (tot > 15) av.saltiLunghi++;
    for (let i = 1; i < g.length; i++) ricorda(g[i - 1], g[i]);
    for (const q of pp.slice(0, -1)) metti(q); metti(b);
  };
  const strada = (attuale, n, seg, entrata, verso) => {
    const u = ultimo(), v = [u], via = attuale ? percorso(attuale, n) : null;
    if (via) { let y = u[1]; for (const q of via.slice(1, -1)) { y = Math.min(q.b - 0.3, Math.max(q.a + 0.3, y)); v.push([q.c.x, y]); } }
    else if (entrata !== undefined) v.push([entrata, u[1]], [entrata, verso[1]]);
    v.push(verso); cuci(v, seg);
  };
  const lato = (cols, tongues, nome, seg, entrata, dallAlto) => {
    const radici = albero(cols), tutti = []; const rac = (n) => { tutti.push(n); n.figli.forEach(rac); }; radici.forEach(rac);
    const legate = new Map();
    for (const l of tongues) {
      let best = null, bv = -Infinity;
      for (const n of tutti) { if (n.figli.length) continue; const ov = Math.min(n.b, l.y1) - Math.max(n.a, l.y0) - n.liv * 0.01; if (ov > bv) { bv = ov; best = n; } }
      if (bv <= 0) av.lingueSenzaDente++;
      if (!legate.has(best)) legate.set(best, []); legate.get(best).push(l);
    }
    const finiti = new Set(); let cur = null;
    while (finiti.size < tutti.length) {
      const pronti = tutti.filter((n) => !finiti.has(n) && n.figli.every((f) => finiti.has(f)));
      let n = null, bc = Infinity;
      for (const q of pronti) {
        let c;
        if (!pt) c = dallAlto ? q.a : -q.b;
        else { const u = ultimo(), dy = Math.min(Math.abs(q.a - u[1]), Math.abs(q.b - u[1])), dx = Math.abs(q.c.x - u[0]); const indietro = dallAlto ? Math.max(0, u[1] - q.b) : Math.max(0, q.a - u[1]); c = Math.hypot(dx, dy) + peso * indietro; }
        if (c < bc) { bc = c; n = q; }
      }
      const lg = [...(legate.get(n) ?? [])].sort((p, q) => (dallAlto ? p.y0 - q.y0 : q.y0 - p.y0));
      for (const l of lg) {
        const r = cuciLingua(l, nome);
        if (pt) { strada(cur, n, seg, entrata, r[0]); chiudi(); }
        seq.push({ tipo: 'lingua', punti: r, lingua: l, lato: nome }); for (let i = 1; i < r.length; i++) ricorda(r[i - 1], r[i]);
        tipo = 'denti'; pt = [[...r[r.length - 1]]]; cur = n;
      }
      if (!pt) { tipo = 'denti'; pt = [[n.c.x, n.a]]; }
      const u = ultimo(), dall = Math.abs(n.a - u[1]) <= Math.abs(n.b - u[1]), s = dall ? n.a : n.b, e = dall ? n.b : n.a;
      strada(cur, n, seg, entrata, [n.c.x, s]); riga(n.c, s, e); finiti.add(n); cur = n;
    }
  };
  const sinistra = colonne.filter((c) => c.k < kMin), destra = colonne.filter((c) => c.k > kMax).reverse();
  const centro = () => { nuovo('centro', ultimo()); for (const c of piene) { const u = ultimo(), [a, b] = c.int[0], dall = Math.abs(a - u[1]) <= Math.abs(b - u[1]), s = dall ? a : b, e = dall ? b : a; cuci([u, [c.x, s]], 1); riga(c, s, e); } nuovo('denti', ultimo()); };
  lato(sinistra, lingue.S, 'S', 1, piene[0].x + 0.2, true);
  const giu = ultimo()[1] < 470;
  if (ordine === 'SCD') { centro(); lato(destra, lingue.D, 'D', -1, destra[destra.length - 1].x, ultimo()[1] < 470); }
  else { lato(destra, lingue.D, 'D', -1, piene[piene.length - 1].x - 0.2, giu); centro(); }
  chiudi();
  return { seq, av };
}

export function cuciCelle({ ordine = 'SDC' } = {}) {
  azzeraFatti();
  const seq = [], av = { salti: 0, salMm: 0, nonGirati: 0, fuori: 0, lingueSenzaDente: 0, saltoMax: 0, saltiLunghi: 0, previsto: 0, celle: 0, dispari: 0 };
  let pt = null, tipo = 'denti';
  const ultimo = () => pt[pt.length - 1];
  const chiudi = () => { if (pt && pt.length > 1) seq.push({ tipo, punti: pt }); pt = null; };
  const nuovo = (t, da) => { chiudi(); tipo = t; pt = [[...da]]; };
  const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
  const metti = (p) => { if (Math.hypot(p[0] - ultimo()[0], p[1] - ultimo()[1]) >= MIN_PUNTO) pt.push(p); };
  const riga = (c, y0, y1) => {
    const lo = Math.min(y0, y1), hi = Math.max(y0, y1), f = fase(c.k), fori = [];
    for (let m = Math.ceil((lo - f) / PUNTO); m * PUNTO + f < hi; m++) { const y = m * PUNTO + f; if (y - lo >= MIN_PUNTO && hi - y >= MIN_PUNTO) fori.push(y); }
    if (y1 < y0) fori.reverse();
    for (const y of fori) metti([c.x, y]);
    metti([c.x, y1]);
    ricorda([c.x, y0], [c.x, y1]); segnaCucita(c.k, y0, y1);
  };
  const stira = (v) => { const o = [v[0]]; let i = 0; while (i < v.length - 1) { let j = v.length - 1; while (j > i + 1 && (!tuttoDentro(v[i], v[j]) || aVista([v[i], v[j]]))) j--; o.push(v[j]); i = j; } return o; };
  const obliquo = (v, seg) => { const o = [v[0]]; for (let i = 1; i < v.length; i++) { const [a, b] = [v[i - 1], v[i]], dy = b[1] - a[1], dx = b[0] - a[0]; if (!tuttoDentro(a, b) || !libero([a, b]) || aVista([a, b]) || (Math.abs(dy) > 2.5 && Math.abs(dx) < TAN * Math.abs(dy))) { const g = giro(a, b, seg); if (g) o.push(...g.slice(1)); else { av.nonGirati++; o.push(b); } } else o.push(b); } return o; };
  const cuci = (v, seg) => {
    const a = v[0], b = v[v.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 3.2 && tuttoDentro(a, b) && libero([a, b]) && !aVista([a, b])) { ricorda(a, b); metti(b); return; }
    const g = obliquo(stira(v), seg);
    for (let i = 1; i < g.length; i++) if (!tuttoDentro(g[i - 1], g[i])) av.fuori++;
    av.salti++; const pp = aPunti(g); let tot = 0; for (let i = 0; i < pp.length; i++) tot += Math.hypot(pp[i][0] - (i ? pp[i - 1][0] : a[0]), pp[i][1] - (i ? pp[i - 1][1] : a[1]));
    av.salMm += tot; av.saltoMax = Math.max(av.saltoMax, tot); if (tot > 15) av.saltiLunghi++;
    for (let i = 1; i < g.length; i++) ricorda(g[i - 1], g[i]);
    for (const q of pp.slice(0, -1)) metti(q); metti(b);
  };
  const strada = (attuale, n, seg, entrata, verso) => {
    const u = ultimo(), v = [u], via = attuale ? percorso(attuale, n) : null;
    if (via) { let y = u[1]; for (const q of via.slice(1, -1)) { y = Math.min(q.b - 0.3, Math.max(q.a + 0.3, y)); v.push([q.c.x, y]); } }
    else if (entrata !== undefined) v.push([entrata, u[1]], [entrata, verso[1]]);
    v.push(verso); cuci(v, seg);
  };
  const OP = { T: 'B', B: 'T' };
  const lato = (cols, tongues, nome, seg, entrata, dalla) => {
    const radici = albero(cols), tutti = []; const rac = (n) => { tutti.push(n); n.figli.forEach(rac); }; radici.forEach(rac);
    const legate = new Map();
    for (const l of tongues) {
      let best = null, bv = -Infinity;
      for (const n of tutti) { if (n.figli.length) continue; const ov = Math.min(n.b, l.y1) - Math.max(n.a, l.y0) - n.liv * 0.01; if (ov > bv) { bv = ov; best = n; } }
      if (bv <= 0) av.lingueSenzaDente++;
      if (!legate.has(best)) legate.set(best, []); legate.get(best).push(l);
    }
    // una cella: colonne che salgono e scendono senza interruzioni; figli: le celle che ci confluiscono
    const cella = (n) => { const nodi = [n]; let q = n; while (q.figli.length === 1 && !legate.has(q)) { q = q.figli[0]; nodi.unshift(q); } const figli = [...q.figli].sort((p, r) => p.a - r.a).map(cella); av.celle++; if (figli.length && nodi.length % 2) av.dispari++; return { nodi, figli, lingue: legate.get(q) ?? null }; };
    const yDi = (n, lato_) => (lato_ === 'T' ? n.a : n.b);
    const fine = (c, parti) => { const k = c.nodi.length, ultimo_ = c.nodi[k - 1]; return k % 2 ? OP[parti] : parti; void ultimo_; };
    // prezzo minimo per ogni coppia entrata/uscita (T o B), con la scelta fatta
    const risolvi = (c) => {
      const out = {};
      const metti_ = (i, o, v) => { const k = i + o; if (!out[k] || v.costo < out[k].costo) out[k] = { ...v, i, o }; };
      c.figli.forEach(risolvi);
      if (!c.figli.length) {
        const q = c.nodi[0], ult = c.nodi[c.nodi.length - 1];
        if (c.lingue) { for (const parti of ['T', 'B']) { const o = fine(c, parti); for (const i of ['T', 'B']) metti_(i, o, { costo: 0, parti, inY: (q.a + q.b) / 2, outY: yDi(ult, o), ord: [] }); } }
        else { for (const parti of ['T', 'B']) { const o = fine(c, parti); metti_(parti, o, { costo: 0, parti, inY: yDi(q, parti), outY: yDi(ult, o), ord: [] }); } }
      } else {
        const q = c.nodi[0], ult = c.nodi[c.nodi.length - 1];
        for (const figli of [c.figli, [...c.figli].reverse()]) {
          // catena sui figli: per ogni entrata del primo, il meglio per ogni uscita dell'ultimo
          for (const iPrimo of ['T', 'B']) {
            let st = {}; for (const o of ['T', 'B']) { const v = figli[0].sol[iPrimo + o]; if (v) st[o] = { costo: v.costo, outY: v.outY, inY: v.inY, ord: [[figli[0], iPrimo, o]] }; }
            for (let h = 1; h < figli.length; h++) { const nx = {}; for (const [oP, sP] of Object.entries(st)) for (const i of ['T', 'B']) for (const o of ['T', 'B']) { const v = figli[h].sol[i + o]; if (!v) continue; const costo = sP.costo + Math.abs(sP.outY - v.inY) + v.costo; if (!nx[o] || costo < nx[o].costo) nx[o] = { costo, outY: v.outY, inY: sP.inY, ord: [...sP.ord, [figli[h], i, o]] }; void oP; } st = nx; }
            for (const sU of Object.values(st)) for (const parti of ['T', 'B']) { const o = fine(c, parti), costo = sU.costo + Math.abs(sU.outY - yDi(q, parti)); metti_(iPrimo, o, { costo, parti, inY: sU.inY, outY: yDi(ult, o), ord: sU.ord }); }
          }
        }
      }
      c.sol = out; return out;
    };
    const celleRadice = [...radici].sort((p, r) => p.a - r.a).map(cella); celleRadice.forEach(risolvi);
    const u0 = pt ? ultimo()[1] : (dalla === 'alto' ? -1e6 : 1e6);
    // le radici in fila, nell'ordine in cui arrivano
    let miglior = null;
    for (const lista of [celleRadice, [...celleRadice].reverse()]) {
      let st = { X: { costo: 0, outY: u0, ord: [] } };
      for (const c of lista) { const nx = {}; for (const sP of Object.values(st)) for (const v of Object.values(c.sol)) { const costo = sP.costo + (Number.isFinite(u0) && Math.abs(sP.outY) < 1e5 ? Math.abs(sP.outY - v.inY) : 0) + v.costo; if (!nx[v.o] || costo < nx[v.o].costo) nx[v.o] = { costo, outY: v.outY, ord: [...sP.ord, [c, v.i, v.o]] }; } st = nx; }
      for (const v of Object.values(st)) if (!miglior || v.costo < miglior.costo) miglior = v;
    }
    av.previsto += miglior.costo;
    if (process.env.SOLO_STIMA) return;
    let cur = null;
    const sCuci = (c, i, o) => {
      const v = c.sol[i + o];
      for (const [f, fi, fo] of v.ord) sCuci(f, fi, fo);
      let lato_ = v.parti;
      c.nodi.forEach((n, idx) => {
        if (idx === 0 && c.lingue) for (const l of [...c.lingue].sort((p, q) => p.y0 - q.y0)) {
          const r = cuciLingua(l, nome);
          if (pt) { strada(cur, n, seg, entrata, r[0]); chiudi(); }
          seq.push({ tipo: 'lingua', punti: r, lingua: l, lato: nome }); for (let k = 1; k < r.length; k++) ricorda(r[k - 1], r[k]);
          tipo = 'denti'; pt = [[...r[r.length - 1]]]; cur = n;
        }
        if (!pt) { tipo = 'denti'; pt = [[n.c.x, n.a]]; }
        const s_ = yDi(n, lato_), e_ = yDi(n, OP[lato_]);
        strada(cur, n, seg, entrata, [n.c.x, s_]); riga(n.c, s_, e_); cur = n; lato_ = OP[lato_];
      });
    };
    for (const [c, i, o] of miglior.ord) sCuci(c, i, o);
  };
  const sinistra = colonne.filter((c) => c.k < kMin), destra = colonne.filter((c) => c.k > kMax).reverse();
  const centro = () => { nuovo('centro', ultimo()); for (const c of piene) { const u = ultimo(), [a, b] = c.int[0], dall = Math.abs(a - u[1]) <= Math.abs(b - u[1]), s = dall ? a : b, e = dall ? b : a; cuci([u, [c.x, s]], 1); riga(c, s, e); } nuovo('denti', ultimo()); };
  lato(sinistra, lingue.S, 'S', 1, piene[0].x + 0.2, 'alto');
  if (process.env.SOLO_STIMA) { if (ordine === 'SDC') lato(destra, lingue.D, 'D', -1, 0, 'alto'); return { seq, av }; }
  const giu = ultimo()[1] < 470;
  if (ordine === 'SCD') { centro(); lato(destra, lingue.D, 'D', -1, destra[destra.length - 1].x, 'alto'); }
  else { lato(destra, lingue.D, 'D', -1, piene[piene.length - 1].x - 0.2, giu ? 'alto' : 'basso'); centro(); }
  chiudi();
  return { seq, av };
}

// Il dente all'indietro a ogni fine colonna, anche dove le regole sulle V non arrivavano. Niente scritture in Stilista. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori, inForo } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), { oggetti: ogg } = JSON.parse(readFileSync(ing, 'utf8'));
const PUNTO = 3.2, MIN = 1.0, COL = Number(process.env.PASSO_COL ?? 0.4996);
const secchi = new Map(); for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c && !inForo(x, y); };
const libero = (a, b, m = 0.3) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000, n = Math.max(2, Math.ceil(l / 0.2)); for (let i = 1; i < n; i++) { const q = i / n; if (q * l < m || (1 - q) * l < m) continue; if (!dentro((a[0] + (b[0] - a[0]) * q) / 1000, (a[1] + (b[1] - a[1]) * q) / 1000)) return false; } return true; };
const tagli = (x) => { const ys = []; for (const r of [ring, ...fori.map((f) => f.punti)]) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const REP = { accorciate: 0, dentiNuovi: 0, restano: [] }; let tolto = 0;
for (const o of ogg) { if (o.tipo === 'lingua') continue; const P = o.punti; let n = 1;
  for (let guard = 0; guard < 6000 && n < P.length - 2; guard++) { const a = P[n - 1], e = P[n], col = Math.abs(a[0] - e[0]) < 60 && Math.abs(a[1] - e[1]) > 200, dopo = P[n + 1], fineCol = col && !(Math.abs(dopo[0] - e[0]) < 60 && Math.abs(dopo[1] - e[1]) > 200 && Math.sign(dopo[1] - e[1]) === Math.sign(e[1] - a[1])); if (!fineCol) { n++; continue; }
    const v = Math.sign(e[1] - a[1]), ind = -((dopo[1] - e[1]) * v) / 1000; if (ind >= 0.8) { n++; continue; } { let cont = false; for (let q = n + 1; q <= Math.min(P.length - 1, n + 3); q++) if (Math.abs(P[q][0] - e[0]) < 600 * COL && (P[q][1] - e[1]) * v > 0 && Math.abs(P[q][1] - P[q - 1][1]) > 800) cont = true; if (cont && Math.abs(dopo[0] - e[0]) < 600 * COL) { REP.falseFini = (REP.falseFini ?? 0) + 1; n++; continue; } }
    // il pezzo che segue: dove ricomincia una colonna
    let j = n + 1; while (j + 1 < P.length && !(Math.abs(P[j][0] - P[j + 1][0]) < 60 && Math.abs(P[j][1] - P[j + 1][1]) > 200)) j++; if (j + 1 >= P.length) { n++; continue; }
    const S = P[j], vb = Math.sign(P[j + 1][1] - S[1]), dx = Math.abs(S[0] - e[0]) / 1000, opposta = vb === -v;
    // caso 1: colonna accanto che riparte in senso opposto: parte più dentro, oltre il punto dove è finita questa
    // Solo dove la colonna finisce sul contorno. Alla giunta fra due pezzi della stessa colonna (dentro il disegno) tagliare l'inizio
    // della colonna dopo lascia un tratto senza linea: con punti da 3,2 mm il taglio arrivava a 2-3 mm oltre la fine (Lorenzo,
    // 2026-11-24: «non finisci la linea, e uscendo prima si crea un buco. risolvilo su ogni lingua»).
    const sulBordo = process.env.GIUNTE === '0' || tagli(e[0] / 1000).some((t) => Math.abs(t - e[1] / 1000) < 1.2);
    if (dx < 0.7 && opposta && j === n + 1 && sulBordo) { let m = j; while (m + 1 < P.length && Math.abs(P[m][0] - P[m + 1][0]) < 60 && Math.sign(P[m + 1][1] - P[m][1]) === vb && ((P[m][1] - e[1]) * v) / 1000 > -0.8) m++; const nuovo = P[m], via = Math.abs(nuovo[1] - S[1]) / 1000; let resto = 0; for (let q = m; q + 1 < P.length && Math.abs(P[q][0] - P[q + 1][0]) < 60; q++) resto += Math.abs(P[q + 1][1] - P[q][1]) / 1000; const l = Math.hypot(nuovo[0] - e[0], nuovo[1] - e[1]) / 1000; if (m > j && via <= 7 && resto >= 4 && l <= 7 && libero(e, nuovo)) { P.splice(n + 1, m - n - 1); REP.accorciate++; tolto += via; n++; continue; } }
    // caso 2: un punto all'indietro prima di partire, verso il lato dove si va, se c'è posto
    const lato = Math.sign(dopo[0] - e[0]) || 1; let messo = false; for (const [ib, l] of [[1600, 800], [1200, 700], [900, 600]]) { const p = [e[0] + lato * l, e[1] - v * ib, 0]; if (dentro(p[0] / 1000, p[1] / 1000) && libero(e, p) && libero(p, dopo) && Math.hypot(p[0] - dopo[0], p[1] - dopo[1]) / 1000 >= MIN) { P.splice(n + 1, 0, p); REP.dentiNuovi++; messo = true; n += 2; break; } }
    if (!messo) { REP.restano.push(`${(e[0] / 1000).toFixed(1)},${(e[1] / 1000).toFixed(0)}`); n++; } } }
console.log(`false fini di colonna saltate ${REP.falseFini ?? 0}; colonne che partono più dentro ${REP.accorciate} (${tolto.toFixed(0)} mm in meno sul bordo), denti aggiunti ${REP.dentiNuovi}, senza spazio ${REP.restano.length}: ${REP.restano.join(' ')}`);
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: ogg })); void COL; void PUNTO;

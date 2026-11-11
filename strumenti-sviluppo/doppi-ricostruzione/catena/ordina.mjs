// I passaggi dentro il corpo, rifatti tutti con la stessa geometria: rombo alle estremità, angolo fisso, tratti uguali, punte su corsie a passo di colonna. Niente scritture in Stilista. Argomenti: ingresso, uscita, angolo.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, inForo } from './piano.mjs';
const [ingresso, uscita, angS] = process.argv.slice(2), ANG = Number(angS ?? 18), TAN = Math.tan(ANG * Math.PI / 180), PASSO = 6, COL = Number(process.env.PASSO_COL ?? 0.4996);
const { oggetti: ogg } = JSON.parse(readFileSync(ingresso, 'utf8'));
const secchi = new Map(); for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c && !inForo(x, y); };
const libero = (a, b, m = 0.35) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 0.2)); for (let i = 1; i < n; i++) { const q = i / n; if (q * l < m || (1 - q) * l < m) continue; if (!dentro(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)) return false; } return true; };
const indCol = (x) => Math.round((x - Number(process.env.BASE_COL ?? 209.613)) / COL), cucite = new Map(); const segna = (x, y0, y1) => { const k = indCol(x), e = cucite.get(k) ?? []; e.push([Math.min(y0, y1), Math.max(y0, y1)]); cucite.set(k, e); };
const sopra = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 0.25)); for (let i = 0; i <= n; i++) { const q = i / n; if (q * l < 0.6 || (1 - q) * l < 0.6) continue; const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, e = cucite.get(indCol(x)); if (e && e.some(([u, v]) => y >= u - 0.2 && y <= v + 0.2)) return true; } return false; };
const fatti = []; const ANGR = Math.cos(8.5 * Math.PI / 180); const ripassa = (a, b) => { const ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy); if (l < 0.8) return false; const dx = ux / l, dy = uy / l; for (const [c, d] of fatti) { const vx = d[0] - c[0], vy = d[1] - c[1], m = Math.hypot(vx, vy); if (m < 0.8 || Math.abs(dx * vx + dy * vy) / m < ANGR) continue; const t1 = (c[0] - a[0]) * dx + (c[1] - a[1]) * dy, t2 = (d[0] - a[0]) * dx + (d[1] - a[1]) * dy, lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(l, Math.max(t1, t2)); if (hi - lo < 0.8) continue; const dist = (t) => { const px = a[0] + dx * t, py = a[1] + dy * t, w = ((px - c[0]) * vx + (py - c[1]) * vy) / (m * m); return Math.hypot(px - c[0] - vx * w, py - c[1] - vy * w); }; if (Math.min(dist(lo), dist(hi)) < 0.17) return true; } return false; };
const eCol = (a, b) => Math.abs(a[0] - b[0]) < 60 && Math.abs(a[1] - b[1]) > 200;
const MM = (p) => [p[0] / 1000, p[1] / 1000], UM = (p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0];
const REP = { rifatti: 0, sopra: 0, nonRifatti: [], corti: 0 };
/** La strada più corta attorno alla punta: una sola piega, il più vicino possibile. */
function minima(A, Z, sg, p1, p3, rigido) { const da = p1 ?? A, a = p3 ?? Z, xc = (da[0] + a[0]) / 2, ym = (da[1] + a[1]) / 2, alt = Math.abs(a[1] - da[1]); let best = null, bc = 1e9;
  for (let d = 0.2; d <= 6.5; d += 0.25) for (let e = -Math.min(6, alt / 2); e <= Math.min(6, alt / 2); e += 1) { const v = [xc + sg * d, ym + e]; if (!dentro(v[0], v[1])) continue; const tutta = p1 ? [A, p1, v, p3, Z] : [A, v, Z]; let ok = true; for (let i = 1; i < tutta.length && ok; i++) ok = libero(tutta[i - 1], tutta[i]); if (!ok) continue; if (rigido && tutta.some((_, i) => i && (sopra(tutta[i - 1], tutta[i]) || ripassa(tutta[i - 1], tutta[i])))) continue; let c = 0; for (let i = 1; i < tutta.length; i++) c += Math.hypot(tutta[i][0] - tutta[i - 1][0], tutta[i][1] - tutta[i - 1][1]); if (c < bc) { bc = c; best = tutta; } }
  return best; }
/** La strada da A a Z: se A e Z stanno su colonne vicine, col rombo; punte alternate su due corsie. */
function strada(A, Z, sg, rombo, rigido) {
  const verso = Math.sign(Z[1] - A[1]) || 1, p1 = rombo ? [A[0] + sg * 0.8, A[1] - verso * 1.6] : A, p3 = rombo ? [Z[0] + sg * 0.9, Z[1] + verso * 1.4] : Z, D = Math.abs(p3[1] - p1[1]);
  const n = Math.max(2, Math.round(D / PASSO)), tr = D / n, amp = Math.max(0.6, TAN * tr);
  const minimo = (rombo ? 0.8 : 0) + amp, centro = Number(process.env.CENTRO ?? 214.56), xc = (A[0] + Z[0]) / 2;
  for (const limite of [true, 'minima', false]) { if (limite === 'minima') { const m = minima(A, Z, sg, rombo ? p1 : null, rombo ? p3 : null, rigido); if (m) { REP.minime = (REP.minime ?? 0) + 1; return m; } continue; } for (let c = 1; c < 18; c++) { const lane = sg * (c * COL); if (Math.abs(lane) < minimo) continue; const punta = xc + lane;
    if (limite && (sg * (punta - centro) > 0 || Math.abs(lane) > minimo + 1.6)) continue; // non oltre il centro del corpo, e non più in là del necessario
    const v = [p1]; for (let i = 1; i < n; i++) { const t = i / n, base = A[0] + (Z[0] - A[0]) * t; v.push([base + lane + (n > 2 && i % 2 === 0 ? -sg * amp : 0), p1[1] + (p3[1] - p1[1]) * t]); } v.push(p3);
    const tutta = rombo ? [A, ...v, Z] : v; let ok = true;
    for (let i = 1; i < tutta.length && ok; i++) ok = (i === tutta.length - 1 || dentro(tutta[i][0], tutta[i][1])) && libero(tutta[i - 1], tutta[i]);
    if (!ok) continue; if (rigido && (tutta.some((_, i) => i && (sopra(tutta[i - 1], tutta[i]) || ripassa(tutta[i - 1], tutta[i]))))) continue;
    if (!limite) REP.lontane = (REP.lontane ?? 0) + 1;
    return tutta; } }
  return null;
}
for (const o of ogg) { if (o.tipo === 'lingua') continue; const P = o.punti, Q = [P[0]]; let i = 0;
  while (i < P.length - 1) { if (eCol(P[i], P[i + 1])) { const a = MM(P[i]), b = MM(P[i + 1]); segna(a[0], a[1], b[1]); fatti.push([a, b]); Q.push(P[i + 1]); i++; continue; }
    let j = i; while (j + 1 < P.length && !eCol(P[j], P[j + 1])) j++; const pz = P.slice(i, j + 1), A = MM(pz[0]), Z = MM(pz[pz.length - 1]); let lun = 0; for (let k = 1; k < pz.length; k++) lun += Math.hypot(pz[k][0] - pz[k - 1][0], pz[k][1] - pz[k - 1][1]) / 1000; const dy = Math.abs(Z[1] - A[1]), dx = Math.abs(Z[0] - A[0]), xs = pz.map((p) => p[0] / 1000), lat = Math.max(...xs.map((x) => Math.abs(x - A[0])));
    // restano com'è: i passi corti da una colonna all'altra e le uscite verso le lingue poco oblique
    if (pz.length < 3 || lat < 0.9 || dy < 2.2) { for (const p of pz.slice(1)) Q.push(p); for (let k = 1; k < pz.length; k++) fatti.push([MM(pz[k - 1]), MM(pz[k])]); REP.corti++; i = j; continue; }
    const sg = Math.sign(xs.reduce((m, x) => (Math.abs(x - A[0]) > Math.abs(m - A[0]) ? x : m), A[0]) - A[0]) || 1, rombo = dx <= 1.05 && i > 0 && j < P.length - 1;
    let v = null; for (const sgn of [sg, -sg]) { v = strada(A, Z, sgn, rombo, true); if (v) break; } if (!v) { v = strada(A, Z, sg, rombo, false); if (v) REP.sopra++; }
    if (!v) { REP.nonRifatti.push(`${A[0].toFixed(1)},${A[1].toFixed(0)}>${Z[0].toFixed(1)},${Z[1].toFixed(0)}`); for (const p of pz.slice(1)) Q.push(p); for (let k = 1; k < pz.length; k++) fatti.push([MM(pz[k - 1]), MM(pz[k])]); i = j; continue; }
    REP.rifatti++; for (let k = 1; k < v.length; k++) { fatti.push([v[k - 1], v[k]]); const l = Math.hypot(v[k][0] - v[k - 1][0], v[k][1] - v[k - 1][1]), n = Math.max(1, Math.round(l / 3.2)); for (let q = 1; q <= n; q++) Q.push(UM([v[k - 1][0] + (v[k][0] - v[k - 1][0]) * q / n, v[k - 1][1] + (v[k][1] - v[k - 1][1]) * q / n])); }
    Q[Q.length - 1] = P[j]; i = j; }
  o.punti = Q; }
console.log(`strade più corte ${REP.minime ?? 0}; punte oltre il limite ${REP.lontane ?? 0}; passaggi rifatti ${REP.rifatti}, sul già cucito ${REP.sopra}, lasciati come sono ${REP.corti}, senza strada ${REP.nonRifatti.length}: ${REP.nonRifatti.slice(0, 12).join(' ')}`);
writeFileSync(uscita, JSON.stringify({ ok: true, oggetti: ogg }));

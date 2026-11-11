// I passaggi lunghi tirati dritti (Lorenzo, 2026-11-10: «passaggi inutili lunghissimi sotto coperti»). In ogni passaggio di almeno
// MIN mm, fra il secondo e il penultimo punto, si va al punto più lontano raggiungibile in linea dritta se la linea: sta dentro il
// disegno con 0,6 mm di margine, non è più verticale di 60° sulle colonne, non passa sopra colonne già cucite prima. Punti fino a STRADA mm.
// Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), MIN = Number(process.env.TIRA_MIN ?? 12), STRADA = Number(process.env.STRADA ?? 2.8);
const BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA);
const anelli = [ring, ...fori.map((v) => v.punti)];
const secchi = new Map(); for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const lo = Math.floor(Math.min(r[i][1], r[j][1])), hi = Math.floor(Math.max(r[i][1], r[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([r[i], r[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c; };
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const kDi = (x) => { const k = Math.round((x - BASE) / PASSO); return Math.abs(x - (BASE + k * PASSO)) < 0.03 ? k : null; };
const col = (a, b) => { if (Math.abs(a[0] - b[0]) > 0.03 || Math.abs(a[1] - b[1]) < 0.2) return false; const k = kDi(a[0]); if (k === null) return false; const ok = (y) => { const r = (((y - fase(k)) % PUNTO) + PUNTO) % PUNTO; return Math.min(r, PUNTO - r) < 0.03 || tagli(a[0]).some((t) => Math.abs(t - y) < 0.45); }; return ok(a[1]) || ok(b[1]); };
const giro = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03;
// Lorenzo (2026-11-11, grafica nuova, lingua S 12): il passaggio tirato dritto resta ad almeno 1,7 mm dal bordo di un vuoto;
// col margine di 0,6 correva lungo il vuoto a 0,7-0,8 mm e lui l'ha spostato a 1,7-2,5
const VM = Number(process.env.TIRA_VUOTO ?? 1.7);
// Lorenzo (2026-11-11): nelle parti strette la colonna è un solo punto obliquo da un bordo all'altro; è raso, non un passaggio da tirare.
const sulBordo = (p) => kDi(p[0]) !== null && tagli(p[0]).some((t) => Math.abs(t - p[1]) < 0.6);
const stretta = (a, b) => process.env.STRETTE_FERME !== '0' && giro(a, b) && Math.abs(b[1] - a[1]) >= 1 && sulBordo(a) && sulBordo(b);
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
const F = []; g.forEach((o, io) => o.punti.forEach((p) => F.push({ p: [p[0] / 1000, p[1] / 1000], io })));
// le colonne cucite, con l'ordine in cui vengono cucite
const cucite = new Map(); for (let i = 1; i < F.length; i++) { const a = F[i - 1].p, b = F[i].p; if (!col(a, b)) continue; const k = kDi(a[0]); const e = cucite.get(k) ?? []; e.push([Math.min(a[1], b[1]), Math.max(a[1], b[1]), i]); cucite.set(k, e); }
const sopraCucito = (x, y, quando) => { const k0 = Math.round((x - BASE) / PASSO); for (const k of [k0 - 1, k0, k0 + 1]) { const xc = BASE + k * PASSO; if (Math.abs(xc - x) > 0.2) continue; for (const [a, b, i] of cucite.get(k) ?? []) if (i < quando && y >= a - 0.1 && y <= b + 0.1) return true; } return false; };
const buona = (a, b, quando) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 1.5 && Math.abs(dx) < 0.58 * Math.abs(dy)) return false; const n = Math.max(2, Math.ceil(l / 0.2)), nx = l ? -dy / l : 0, ny = l ? dx / l : 0;
  for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + dx * t, y = a[1] + dy * t; if (!dentro(x, y) || !dentro(x + nx * 0.6, y + ny * 0.6) || !dentro(x - nx * 0.6, y - ny * 0.6)) return false; if (fori.some((f) => x >= f.box[0] - VM && x <= f.box[1] + VM && y >= f.box[2] - VM && y <= f.box[3] + VM) && fori.some((f) => { const c = (px, py) => { let s = false; for (let u = 0, w = f.punti.length - 1; u < f.punti.length; w = u++) { const [xi, yi] = f.punti[u], [xj, yj] = f.punti[w]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) s = !s; } return s; }; return c(x, y) || c(x + nx * 0.6, y + ny * 0.6) || c(x - nx * 0.6, y - ny * 0.6) || c(x + nx * VM, y + ny * VM) || c(x - nx * VM, y - ny * VM); })) return false; if (sopraCucito(x, y, quando)) return false; } return true; };
// i passaggi
const runs = []; let cur = null; for (let i = 1; i < F.length; i++) { const a = F[i - 1].p, b = F[i].p, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) { if (cur) cur.a = i; continue; } const giroVero = giro(a, b) && ((i + 1 < F.length && col(b, F[i + 1].p)) || (i > 1 && col(F[i - 2].p, a))); if (col(a, b) || giroVero || stretta(a, b)) { cur = null; continue; } if (!cur) { cur = { da: i - 1, a: i, l: 0 }; runs.push(cur); } cur.a = i; cur.l += l; }
const togli = new Set(), aggiungi = new Map(); let accorciati = 0, risparmio = 0;
for (const r of runs) { if (r.l < MIN || r.a - r.da < 6) continue; const s = r.da + 1, e = r.a - 1; let i = s; const nuovi = []; let l2 = 0;
  while (i < e) { let j = i + 1; for (let h = e; h > i + 1; h--) if (buona(F[i].p, F[h].p, i)) { j = h; break; } for (let h = i + 1; h < j; h++) togli.add(h); const a = F[i].p, b = F[j].p, d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(d / STRADA)); const extra = []; if (j > i + 1) for (let w = 1; w < m; w++) extra.push([a[0] + (b[0] - a[0]) * w / m, a[1] + (b[1] - a[1]) * w / m]); if (extra.length) aggiungi.set(j, extra); l2 += d; i = j; }
  let prima = 0; for (let h = s + 1; h <= e; h++) prima += Math.hypot(F[h].p[0] - F[h - 1].p[0], F[h].p[1] - F[h - 1].p[1]); if (prima - l2 > 0.5) { accorciati++; risparmio += prima - l2; } void nuovi; }
const per = g.map(() => []); F.forEach((f, i) => { if (togli.has(i)) return; for (const p of aggiungi.get(i) ?? []) per[f.io].push([Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]); per[f.io].push([Math.round(f.p[0] * 1000), Math.round(f.p[1] * 1000), 0]); });
g.forEach((o, io) => { o.punti = per[io].length ? per[io] : o.punti.slice(0, 1); });
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`passaggi accorciati ${accorciati}, filo risparmiato ${(risparmio / 1000).toFixed(2)} m`);

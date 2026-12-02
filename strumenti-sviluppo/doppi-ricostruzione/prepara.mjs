// Porta il riempimento letto da Stilista nel riferimento della catena: l'asse del corpo a x 214,73 e il punto più alto a y 95,108,
// come il primo caso su cui le regole sono nate. Scrive i dati nella cartella di lavoro (dati/ e fori-veri.json) e lo spostamento.
// Uso: node prepara.mjs <cartella di ingresso> <cartella di lavoro>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [ing, lav] = process.argv.slice(2);
const ASSE = 214.73, ALTO = 95.108;
const O = JSON.parse(readFileSync(`${ing}/oggetto.json`, 'utf8')).oggetti[0], P = JSON.parse(readFileSync(`${ing}/punti.json`, 'utf8')).oggetti[0];
const R = O.source_path.points.map((p) => [p.x_um / 1000, p.y_um / 1000]);
// l'asse: dove il disegno è un pezzo solo e stretto (il corpo), la mediana del centro
const xsAt = (y) => { const xs = []; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, yi] = R[i], [xj, yj] = R[j]; if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi)); } return xs.sort((a, b) => a - b); };
const ys = R.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), soli = [];
for (let y = y0 + 2; y < y1 - 2; y += 1) { const xs = xsAt(y); if (xs.length === 2 && xs[1] - xs[0] < 20) soli.push((xs[0] + xs[1]) / 2); }
if (soli.length < 20) throw new Error('non trovo un corpo stretto e verticale: questa catena vale per i disegni con corpo e lingue');
soli.sort((a, b) => a - b); const asse = soli[soli.length >> 1];
const DX = Math.round((ASSE - asse) * 1000) / 1000, DY = Math.round((ALTO - y0) * 1000) / 1000;
mkdirSync(`${lav}/dati`, { recursive: true });
const sp = { ...O.source_path, points: O.source_path.points.map((p) => ({ ...p, x_um: Math.round(p.x_um + DX * 1000), y_um: Math.round(p.y_um + DY * 1000), x_mm: p.x_um / 1000 + DX, y_mm: p.y_um / 1000 + DY })) };
writeFileSync(`${lav}/dati/primo-caso-oggetti.json`, JSON.stringify({ ok: true, oggetti: [{ nota: 'segnaposto' }, { ...O, source_path: sp }] }));
writeFileSync(`${lav}/dati/primo-caso-punti.json`, JSON.stringify({ ok: true, oggetti: [{ indice: 0, punti: [] }, { ...P, punti: P.punti.map((p) => [Math.round(p[0] + DX * 1000), Math.round(p[1] + DY * 1000), p[2]]) }] }));
// i vuoti dall'SVG: il primo tracciato è il contorno, quelli con data-rg-stilista-di sono le aree vuote
const t = readFileSync(`${ing}/oggetto.svg`, 'utf8'), paths = [...t.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
const legge = (p) => { const n = /\bd="([^"]*)"/.exec(p)[1].match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g).map(Number), o = []; for (let i = 0; i + 1 < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; };
const box = (Q) => [Math.min(...Q.map((p) => p[0])), Math.max(...Q.map((p) => p[0])), Math.min(...Q.map((p) => p[1])), Math.max(...Q.map((p) => p[1]))];
const area = (Q) => { let s = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) s += Q[j][0] * Q[i][1] - Q[i][0] * Q[j][1]; return Math.abs(s) / 2; };
const est = legge(paths.find((p) => !/data-rg-stilista-di/.test(p))), vuoti = paths.filter((p) => /data-rg-stilista-di/.test(p)).map(legge);
const be = box(est), bc = O.source_path.bounds, ox = bc.min_x_um / 1000 - be[0], oy = bc.min_y_um / 1000 - be[2];
const fori = vuoti.map((f) => { const q = f.map((p) => [p[0] + ox + DX, p[1] + oy + DY]); return { punti: q, box: box(q), area: area(q) }; });
writeFileSync(`${lav}/fori-veri.json`, JSON.stringify(fori));
writeFileSync(`${lav}/spostamento.json`, JSON.stringify({ DX, DY }));
console.log(`asse del corpo a x ${asse.toFixed(2)}, spostamento ${DX} / ${DY} mm; ${R.length} punti di contorno, ${P.punti.length} punti cuciti, ${fori.length} vuoti (${fori.map((f) => f.area.toFixed(0)).join(', ')} mm2)`);

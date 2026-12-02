// Le lingue vere già in Stilista + i nuovi oggetti a punti, agganciati ai punti veri dove le lingue cominciano e finiscono. Niente scritture in Stilista: solo il file e i conti.
import { readFileSync, writeFileSync } from 'node:fs';
const S = '';
const N = '';
const { piano } = JSON.parse(readFileSync(process.argv[2], 'utf8')), vecchi = JSON.parse(readFileSync(S + 'copia-lingue.json', 'utf8')).oggetti;
if (piano.length !== vecchi.length) throw new Error(`pezzi ${piano.length} contro ${vecchi.length}`);
const ogg = []; let agganci = 0, aggMax = 0, spostati = 0;
piano.forEach((q, i) => { const v = vecchi[i]; if (q.tipo !== v.tipo) throw new Error(`pezzo ${i}: ${q.tipo} contro ${v.tipo}`); if (q.tipo === 'lingua') { const d = Math.hypot(q.in[0] * 1000 - v.punti[0][0], q.in[1] * 1000 - v.punti[0][1]) / 1000; void d; ogg.push({ indice: v.indice, ago: v.ago, tipo: 'lingua', nome: v.nome, punti: v.punti }); return; }
  const P = q.punti.map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]);
  // si aggancia ai punti veri delle lingue vicine
  const prima = vecchi[i - 1], dopo = vecchi[i + 1];
  if (prima?.tipo === 'lingua') { const z = prima.punti.at(-1), d = Math.hypot(P[0][0] - z[0], P[0][1] - z[1]) / 1000; agganci++; aggMax = Math.max(aggMax, d); P[0] = [z[0], z[1], 0]; if (d > 3) spostati++; }
  if (dopo?.tipo === 'lingua') { const a = dopo.punti[0], d = Math.hypot(P.at(-1)[0] - a[0], P.at(-1)[1] - a[1]) / 1000; agganci++; aggMax = Math.max(aggMax, d); P[P.length - 1] = [a[0], a[1], 0]; if (d > 3) spostati++; }
  ogg.push({ indice: v.indice, ago: v.ago, tipo: q.tipo, nome: q.nome, punti: P }); });
console.log(`agganci ${agganci}, il più lungo ${aggMax.toFixed(2)} mm, oltre 3 mm ${spostati}`);
writeFileSync(process.argv[3], JSON.stringify({ ok: true, oggetti: ogg }));
// i tratti non colonna a punti, per lunghezza, e i punti corti
let gr = [], cur = 0, corti = 0, medi = 0, tot = 0; for (const o of ogg) { if (o.tipo === 'lingua') continue; for (let k = 1; k < o.punti.length; k++) { const p = o.punti[k - 1], q = o.punti[k], dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]), d = Math.hypot(dx, dy) / 1000; tot++; if (d < 1.5) corti++; else if (d < 2.5) medi++; if (dx > 150 && dx > 0.087 * dy) cur += d; else { if (cur) gr.push(cur); cur = 0; } } if (cur) gr.push(cur); cur = 0; }
const fa = (lo, hi) => { const l = gr.filter((x) => x >= lo && x < hi); return `${l.length} per ${(l.reduce((s, x) => s + x, 0) / 1000).toFixed(2)} m`; };
console.log(`a punti: ${tot} punti, sotto 1,5 mm ${corti}, 1,5-2,5 mm ${medi}; tratti non colonna: sotto 3 mm ${fa(0, 3)} | 3-8 mm ${fa(3, 8)} | 8-20 mm ${fa(8, 20)} | oltre 20 mm ${fa(20, 1e9)}`);

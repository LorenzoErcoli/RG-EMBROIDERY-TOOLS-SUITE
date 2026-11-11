// Nessun punto sotto MIN mm (Lorenzo, 2026-11-10: «i punti sotto a 0,5 non devono esserci»). Dove due punti di fila sono più vicini,
// se ne toglie uno: quello che non è un foro della colonna né il capo di un oggetto. Anche fra un oggetto e il successivo. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
const [ing, usc] = process.argv.slice(2), MIN = Number(process.env.PUNTO_MIN ?? 0.5) * 1000, BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA);
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const foro = (p) => { const x = p[0] / 1000, k = Math.round((x - BASE) / PASSO); if (Math.abs(x - (BASE + k * PASSO)) > 0.03) return false; const r = (((p[1] / 1000 - fase(k)) % PUNTO) + PUNTO) % PUNTO; return Math.min(r, PUNTO - r) < 0.03; };
let tolti = 0, giri = 0;
for (let giro = 0; giro < 5; giro++) { let cambi = 0;
  for (let io = 0; io < g.length; io++) { const P = g[io].punti;
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= MIN) continue; if (P.length <= 2) continue;
      // si tiene il capo dell'oggetto e il foro; altrimenti si toglie il secondo
      let via = k; if (k === P.length - 1 || (foro(b) && !foro(a) && k - 1 > 0)) via = k - 1; if (via === 0) via = k; if (via === P.length - 1 && P.length > 2) via = k - 1 > 0 ? k - 1 : k;
      P.splice(via, 1); tolti++; cambi++; k = Math.max(0, k - 2); }
    // fra un oggetto e il successivo
    const n = g[io + 1]; if (n && n.punti.length && P.length) { const a0 = P.at(-1), b0 = n.punti[0], d0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]); if (d0 > 1 && d0 < MIN) { n.punti[0] = [a0[0], a0[1], b0[2] ?? 0]; tolti++; cambi++; } }
    if (n && n.punti.length > 2 && P.length) { const a = P.at(-1), b = n.punti[0], c = n.punti[1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1 && Math.hypot(c[0] - a[0], c[1] - a[1]) < MIN) { n.punti.splice(1, 1); tolti++; cambi++; } } }
  giri++; if (!cambi) break; }
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
let resto = 0, prev = null; for (const o of g) for (const p of o.punti) { if (prev) { const l = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (l > 10 && l < MIN) resto++; } prev = p; }
console.log(`punti tolti ${tolti} in ${giri} giri; restano sotto ${MIN / 1000} mm: ${resto}`);

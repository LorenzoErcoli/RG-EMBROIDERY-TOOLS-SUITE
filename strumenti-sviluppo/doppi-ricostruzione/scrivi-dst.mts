// Il risultato come DST: un solo oggetto, tutti i punti di fila, centrato. Senza fermature: è il file da guardare in Stilista
// (Lorenzo l'ha anche cucito così). Scrive NON-CUCIRE-<nome>.dst e <nome>-punti.json, i punti come li vede il DST.
// Uso: node --experimental-strip-types scrivi-dst.mts <finale.json> <cartella> <nome>
import { readFileSync, writeFileSync } from 'node:fs';
import { buildDst, readDst } from '../../packages/core/src/dst.ts';
const [ing, cartella, nome] = process.argv.slice(2);
const { oggetti } = JSON.parse(readFileSync(ing, 'utf8'));
const fila: Array<[number, number]> = []; for (const o of oggetti) for (const p of o.punti) { const q: [number, number] = [p[0] / 1000, p[1] / 1000]; const u = fila[fila.length - 1]; if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) > 0.001) fila.push(q); }
const xs = fila.map((p) => p[0]), ys = fila.map((p) => p[1]);
// il centro su un multiplo di 0,1 mm: le colonne, che sono sulla griglia da 0,1, restano tutte alla stessa distanza
const cx = Math.round((Math.min(...xs) + Math.max(...xs)) * 5) / 10, cy = Math.round((Math.min(...ys) + Math.max(...ys)) * 5) / 10;
const bytes = buildDst({ label: nome.slice(0, 16).toUpperCase(), coordinate_system: 'svg', paths: [{ needle: 1, points_mm: fila.map((p) => [p[0] - cx, p[1] - cy] as [number, number]) }] });
writeFileSync(`${cartella}/NON-CUCIRE-${nome}.dst`, bytes);
const L = readDst(bytes), pr = L.blocks[0].points_mm;
writeFileSync(`${cartella}/${nome}-punti.json`, JSON.stringify({ ok: true, origine_mm: [cx, cy], oggetti: [{ indice: 0, ago: 1, tipo: 'file', punti: pr.map((p) => [Math.round((p[0] + cx) * 1000), Math.round((p[1] + cy) * 1000), 0]) }] }));
console.log(`DST ${(bytes.length / 1024).toFixed(0)} kB, ${L.stitchCount} punti, ${(Math.max(...xs) - Math.min(...xs)).toFixed(1)} x ${(Math.max(...ys) - Math.min(...ys)).toFixed(1)} mm`);

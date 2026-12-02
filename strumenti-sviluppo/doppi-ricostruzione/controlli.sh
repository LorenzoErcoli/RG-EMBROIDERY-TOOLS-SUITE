#!/bin/bash
# I controlli di una ricostruzione, gli stessi usati con Lorenzo: doppi (anche quelli in vista e in verticale), punti piccoli,
# salti fra colonne, contorno, vuoti, buchi, denti a fine colonna, passaggi lunghi. Solo conti.
# Uso: bash controlli.sh <cartella di lavoro> <file>
set -u
cd "$1"; F="$2"; . ./parametri.sh
node -e "const j=require('./dati/primo-caso-punti.json');require('fs').writeFileSync('originale.json',JSON.stringify({ok:true,oggetti:[j.oggetti[1]]}))"
echo "-- originale di Stilista"; node conti5.mjs originale.json 2>&1 | cut -c1-120; node doppi-dove.mjs originale.json | head -1
echo "-- ricostruito"; node conti5.mjs "$F" 2>&1 | cut -c1-120; node doppi-dove.mjs "$F" | head -1
node --input-type=module -e "
import { readFileSync } from 'node:fs';
const { diagnosi } = await import('file:///' + process.cwd().split(String.fromCharCode(92)).join('/') + '/motore.mjs');
const g = JSON.parse(readFileSync('$F', 'utf8')).oggetti, d = diagnosi(g), S = d.sequenza, P = Number(process.env.PASSO_COL), SALTO = Math.max(5, Number(process.env.PUNTO) + 2 * Number(process.env.MIN_FORO) + 0.5);
let vn = 0, vm = 0; for (const x of d.doppi) { const i = x.primo.da, j = x.primo.a; if (Math.abs(S.y[j] - S.y[i]) > 2 * Math.abs(S.x[j] - S.x[i])) { vn++; vm += x.mm; } }
let piccoli = 0, salti = 0, lunghi = 0, prev = null; for (const o of g) for (const p of o.punti) { if (prev) { const dx = Math.abs(p[0] - prev[0]) / 1000, dy = Math.abs(p[1] - prev[1]) / 1000, l = Math.hypot(dx, dy); if (l > 0.01 && l < 0.5) piccoli++; if (Math.abs(dx - P) < 0.03 && dy > SALTO) salti++; if (dx < 0.03 && dy > Number(process.env.PUNTO) + 1.4) lunghi++; } prev = p; }
console.log('doppi in verticale', vn, 'per', vm.toFixed(1), 'mm; punti sotto 0,5 mm', piccoli, '; salti fra colonne vicine oltre', SALTO.toFixed(1), 'mm:', salti, '; punti di colonna oltre', (Number(process.env.PUNTO) + 1.4).toFixed(1), 'mm:', lunghi);"
node g5.mjs "$F" 2>&1 | grep -E "scoperta|oltre" | cut -c1-120
node --input-type=module -e "
const { nelVuoto } = await import('./controllo-contorno.mjs'); const { readFileSync } = await import('node:fs');
const fori = JSON.parse(readFileSync('fori-veri.json', 'utf8')); console.log('filo nei vuoti, originale:', nelVuoto(fori, JSON.parse(readFileSync('originale.json', 'utf8')).oggetti).map((x) => x.mm.toFixed(0)).join(' / '), '; ricostruito:', nelVuoto(fori, JSON.parse(readFileSync('$F', 'utf8')).oggetti).map((x) => x.mm.toFixed(0)).join(' / '));"
node varchi.mjs "$F" 2>&1 | head -1
node buchi2.mjs "$F" 2>&1 | tail -2 | head -1 | cut -c1-120
node denti.mjs "$F" 209000 221000 denti 2>&1 | tail -2 | head -1 | cut -c1-80
node lunghi.mjs "$F" 12 | head -1
node -e "
const g = JSON.parse(require('fs').readFileSync('$F', 'utf8')).oggetti, P = Number(process.env.PUNTO), D = Number(process.env.PASSO_COL); let n = 0;
for (const o of g) for (let i = 1; i < o.punti.length; i++) { const a = o.punti[i - 1], b = o.punti[i], dx = Math.abs(b[0] - a[0]) / 1000, dy = Math.abs(b[1] - a[1]) / 1000; if (dx > 0.03 && dx <= 2 * D + 0.03 && dy > 2 * P) n++; }
console.log('ritorni lunghi sopra le colonne (quasi paralleli, oltre', (2 * P).toFixed(1), 'mm):', n);"
node "$(dirname "$0")/passaggi.mjs" "$F" .
node "$(dirname "$0")/sopra.mjs" "$F" "$PASSO_COL" | head -4
node "$(dirname "$0")/giunzioni.mjs" "$F" .

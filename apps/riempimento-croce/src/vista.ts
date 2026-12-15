// Il disegno dell'anteprima: una riga SVG per colore, così anche con migliaia di punti la pagina resta svelta.
// Due sorgenti: le tracce (il filo vero, quello che si esporta) e le celle, per il tratto di pennello mentre il calcolo gira.
import type { Contour, ExportLayer, Point } from '@rg/core';
import { gridHeight, pointInRow, stitchLegs, type Cells, type Stitch } from '@rg/punto-croce';
import type { ColoreCroce } from './celle';
import { spessore, type Campo } from './motore';

export const MARGINE_MM = 6;
const n = (v: number): string => String(Math.round(v * 100) / 100);
const linea = (p: Point[]): string => p.map((q, i) => `${i ? 'L' : 'M'}${n(q.x)} ${n(q.y)}`).join('');
const filo = (d: string, colore: string, mm: number): string => (d ? `<path d="${d}" fill="none" stroke="${colore}" stroke-width="${n(mm)}" stroke-linecap="round" stroke-linejoin="round"/>` : '');

export const daTracce = (strati: ExportLayer[]): string => strati.map((s) => filo(s.polylines.map(linea).join(''), s.color, s.strokeMm ?? 0.4)).join('');

export function daCelle(campo: Campo, strati: Cells[], colori: ColoreCroce[], base: number): string {
  const g = campo.grid;
  const gambe = (q: number, punto: Stitch): string => {
    const r = Math.floor(q / g.cols), c = q - r * g.cols;
    return stitchLegs(g, r, c, punto, 'down').map(({ a, b }) => linea([a, b].map((v) => { const p = pointInRow(g, v, r); return { x: p.x + campo.x0, y: p.y + campo.y0 }; }))).join('');
  };
  return colori.map((col, i) => {
    if (col.spento) return '';
    const d: string[] = [];
    if (i === base) { for (let q = 0; q < g.cols * g.rows; q++) if (!campo.mask || campo.mask[q]) d.push(gambe(q, col.punto)); } else for (const [q, m] of strati[i] ?? []) d.push(gambe(q, m.stitch));
    return filo(d.join(''), col.colore, spessore(g, col.passate));
  }).join('');
}

/** Tutta la tela: il disegno di partenza sotto, il ricamo, e il riquadro del pennello (`#pennello`, vuoto). */
export function tela(campo: Campo, contorni: Contour[], ricamo: string): string {
  const g = campo.grid;
  let x0 = campo.x0, y0 = campo.y0, x1 = campo.x0 + g.cols * g.cellW, y1 = campo.y0 + gridHeight(g);
  for (const c of contorni) for (const p of c.points) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const w = x1 - x0 + 2 * MARGINE_MM, h = y1 - y0 + 2 * MARGINE_MM;
  const forma = contorni.map((c) => linea(c.points) + (c.closed ? 'Z' : '')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}mm" height="${n(h)}mm" viewBox="${n(x0 - MARGINE_MM)} ${n(y0 - MARGINE_MM)} ${n(w)} ${n(h)}">`
    + `<path class="rc-forma" d="${forma}"/>${ricamo}<path id="pennello" class="rc-pennello" d=""/></svg>`;
}

import type { Contour, Point } from '@rg/core';
import type { RuoliCroce } from './motore';

/** Il cartamodello di esempio: un pezzo arrotondato con un'area vuota e una striscia di scarico in basso. Inventato. */
export function sampleContours(): { contorni: Contour[]; ruoli: RuoliCroce } {
  const giro = (cx: number, cy: number, rx: number, ry: number, n: number): Point[] => Array.from({ length: n }, (_, k) => ({ x: cx + rx * Math.cos((k / n) * 2 * Math.PI), y: cy + ry * Math.sin((k / n) * 2 * Math.PI) }));
  // un quadrato ad angoli tondi (superellisse)
  const pezzo: Point[] = Array.from({ length: 120 }, (_, k) => {
    const a = (k / 120) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    return { x: 80 + 80 * Math.sign(c) * Math.abs(c) ** 0.45, y: 55 + 55 * Math.sign(s) * Math.abs(s) ** 0.45 };
  });
  return {
    contorni: [
      { points: pezzo, closed: true, color: '#231f20' },
      { points: giro(112, 42, 16, 16, 60), closed: true, color: '#ed1c24' },
      { points: [{ x: -5, y: 96 }, { x: 165, y: 96 }, { x: 165, y: 115 }, { x: -5, y: 115 }], closed: true, color: '#0072bc' },
    ],
    ruoli: { '#231f20': 'outline', '#ed1c24': 'void', '#0072bc': 'relief' },
  };
}

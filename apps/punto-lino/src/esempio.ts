import type { Contour, Point } from '@rg/core';
import type { RuoliLino } from './motore';

/** Il cartamodello di esempio: un pezzo ad angoli smussati con un'area vuota tonda. Inventato. */
export function sampleContours(): { contorni: Contour[]; ruoli: RuoliLino } {
  const pezzo: Point[] = [[12, 0], [108, 0], [120, 12], [120, 68], [84, 90], [36, 90], [0, 68], [0, 12]].map(([x, y]) => ({ x, y }));
  const vuoto: Point[] = Array.from({ length: 72 }, (_, k) => ({ x: 60 + 17 * Math.cos((k / 72) * 2 * Math.PI), y: 40 + 17 * Math.sin((k / 72) * 2 * Math.PI) }));
  return {
    contorni: [{ points: pezzo, closed: true, color: '#231f20' }, { points: vuoto, closed: true, color: '#ed1c24' }],
    ruoli: { '#231f20': 'MASTER_OUTLINE', '#ed1c24': 'EXCLUSION' },
  };
}

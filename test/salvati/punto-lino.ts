import type { Valore } from '../../packages/cervello/src/tipi';
import { PARAMETRI_LINO } from '../../apps/punto-lino/src/motore';

// Cosa salva il tool punto-lino: `params` = ParametriLino. `colori` (i fili e le loro quote), `ruoli` e `sagoma` sono ingresso.
export function salvati(): Record<string, Valore> {
  return Object.fromEntries(Object.entries(PARAMETRI_LINO).map(([k, v]) => [k, v as Valore]));
}

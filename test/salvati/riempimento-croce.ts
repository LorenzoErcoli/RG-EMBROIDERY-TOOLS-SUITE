import type { Valore } from '../../packages/cervello/src/tipi';
import { PARAMETRI_RIEMPIMENTO } from '../../apps/riempimento-croce/src/motore';

// Cosa salva il tool riempimento-croce: `params` = ParametriRiempimento. `colori`, `base`, `ruoli`, `sagoma` e `ritocchi` sono ingresso.
export function salvati(): Record<string, Valore> {
  return Object.fromEntries(Object.entries(PARAMETRI_RIEMPIMENTO).map(([k, v]) => [k, v as Valore]));
}

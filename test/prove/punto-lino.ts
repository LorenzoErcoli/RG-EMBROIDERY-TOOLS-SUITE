import type { Role } from '../../packages/core/src/index';
import { dstFromExportLayers } from '../../packages/core/src/index';
import { costruisciLino, stratiPerDst, PARAMETRI_LINO, FILI_LINO } from '../../apps/punto-lino/src/motore';
import { sampleContours } from '../../apps/punto-lino/src/esempio';

// Il cartamodello di esempio (un pezzo con un'area vuota) coi valori di partenza.
export async function prova() {
  const { contorni: sagoma, ruoli } = sampleContours();
  const params = { ...PARAMETRI_LINO };
  const strati = () => costruisciLino(sagoma, ruoli as Record<string, Role>, FILI_LINO, params).strati;
  return {
    ingresso: { sagoma, ruoli, fili: FILI_LINO },
    params,
    diretto: strati,
    // il DST che il tool esporta: l'origine su un nodo della griglia, non al centro
    dst: () => dstFromExportLayers(stratiPerDst(strati()), { label: 'PUNTO-LINO', center: false }),
  };
}

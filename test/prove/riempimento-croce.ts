import { dstFromExportLayers } from '../../packages/core/src/index';
import { costruisci, COLORI_DI_PARTENZA, PARAMETRI_RIEMPIMENTO } from '../../apps/riempimento-croce/src/motore';
import { sampleContours } from '../../apps/riempimento-croce/src/esempio';

// Il cartamodello di esempio (un pezzo con un'area vuota e una di scarico) coi valori di partenza.
export async function prova() {
  const { contorni, ruoli } = sampleContours();
  const params = { ...PARAMETRI_RIEMPIMENTO };
  const strati = () => costruisci({ contorni, ruoli, colori: COLORI_DI_PARTENZA, base: 0, ritocchi: new Map(), params }).tracce;
  return {
    ingresso: { contorni, ruoliForma: ruoli, colori: COLORI_DI_PARTENZA, base: 0 },
    params,
    diretto: strati,
    dst: () => dstFromExportLayers(strati(), { label: 'RIEMPIMENTO-CROCE' }),
  };
}

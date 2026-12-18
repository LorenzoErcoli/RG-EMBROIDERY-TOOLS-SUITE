import type { SchedaParametri } from '../tipi';

// Riempimento punto croce (apps/riempimento-croce). Salva in `params` (metadata rgProject 'riempimento-croce') ParametriRiempimento di motore.ts.
// Non sono parametri e non si registrano: `colori` (tinta, quota, punto, passate, «Sopra tutto» di ogni filo), `base`
// (quale riempie tutto), `ruoli` e `sagoma` (il disegno), `ritocchi` (le celle messe a mano).
export const scheda: SchedaParametri = {
  concetti: [
    { id: 'colori-sparsi', descrizione: 'Come si spargono su una base i colori in percentuale: omogenei o ad agglomerati, separati o sovrapposti.' },
  ],
  parametri: [
    { id: 'realWidth', nome: 'realWidthMm', etichetta: 'Larghezza reale', aiuto: '0 = usa la misura letta dal file.', tipo: 'num', unita: 'mm', min: 0, passo: 1, predefinito: 0, regole: ['R11'], concetto: 'misura-reale' },
    { id: 'panelWidth', nome: 'panelWidthMm', etichetta: 'Larghezza del pannello', aiuto: 'Conta quando nessun colore del disegno è il perimetro.', tipo: 'num', unita: 'mm', min: 5, max: 3000, passo: 1, predefinito: 120, concetto: 'formato' },
    { id: 'panelHeight', nome: 'panelHeightMm', etichetta: 'Altezza del pannello', aiuto: 'Conta quando nessun colore del disegno è il perimetro.', tipo: 'num', unita: 'mm', min: 5, max: 3000, passo: 1, predefinito: 80, concetto: 'formato' },
    { id: 'cellWidthMm', nome: 'cellWidthMm', etichetta: 'Larghezza riquadro', aiuto: 'Larghezza di un punto.', tipo: 'num', unita: 'mm', min: 0.8, max: 30, passo: 0.1, predefinito: 3, concetto: 'larghezza-punto' },
    { id: 'cellHeightMm', nome: 'cellHeightMm', etichetta: 'Altezza riquadro', aiuto: 'Altezza di un punto.', tipo: 'num', unita: 'mm', min: 0.8, max: 30, passo: 0.1, predefinito: 3, concetto: 'formato' },
    { id: 'rowOverlapPct', nome: 'rowOverlapPct', etichetta: 'Sormonto righe', aiuto: '0 = le righe si toccano; 40 = ogni riga sale del 40% in quella sopra. Serve soprattutto con le V.', tipo: 'num', unita: '%', min: 0, max: 90, passo: 5, predefinito: 0, concetto: 'sovrapposizione' },
    { id: 'colorClusterPct', nome: 'clusterPct', etichetta: 'Agglomerati', aiuto: '0 = punti sparsi in modo omogeneo; 100 = macchie di colore.', tipo: 'num', unita: '%', min: 0, max: 100, passo: 10, predefinito: 50, concetto: 'colori-sparsi' },
    { id: 'colorClusterSize', nome: 'clusterMm', etichetta: 'Grandezza degli agglomerati', aiuto: 'Circa quanto è larga una macchia. Con Agglomerati a 0 non conta.', tipo: 'num', unita: 'mm', min: 2, max: 300, passo: 1, predefinito: 15, concetto: 'colori-sparsi' },
    { id: 'colorOverlapPct', etichetta: 'Sovrapposizione fra i colori', aiuto: '0 = colori separati. 20 = di ogni colore, un punto su cinque va sopra i colori già messi.', tipo: 'num', unita: '%', min: 0, max: 100, passo: 5, predefinito: 0, concetto: 'colori-sparsi' },
    { id: 'seed', etichetta: 'Variante', aiuto: 'Stesso numero, stesso disegno.', tipo: 'int', unita: '', min: 0, max: 99999, passo: 1, predefinito: 1, concetto: 'seme' },
    { id: 'noVisibleTravel', nome: 'noVisible', etichetta: 'Mai passaggi in vista', aiuto: 'Spento: fra un’area e l’altra il filo va avanti con altre V o sulle croci, senza tagli. Acceso: passa solo nascosto; dove non può, salta e taglia.', tipo: 'bool', unita: '', predefinito: false, regole: ['R16'], concetto: 'passaggi-nascosti' },
    { id: 'maxTravelMm', etichetta: 'Passaggio più lungo', aiuto: 'Quanto filo in vista, al massimo, fra un’area e l’altra. Oltre, il filo salta e taglia.', tipo: 'num', unita: 'mm', min: 0, max: 3000, passo: 10, predefinito: 1000, concetto: 'ordine-cucitura' },
    { id: 'workZoneMm', nome: 'zoneMm', etichetta: 'Zona di lavoro', aiuto: 'Il filo finisce i punti di un colore dentro un quadrato di questa misura, poi passa al quadrato accanto. 0 = segue le macchie intere, anche quando attraversano tutto il pezzo.', tipo: 'num', unita: 'mm', min: 0, max: 300, passo: 1, predefinito: 12, concetto: 'ordine-cucitura' },
    { id: 'maxStitchMm', etichetta: 'Punto massimo', aiuto: 'Oltre, la diagonale si spezza in punti uguali.', tipo: 'num', unita: 'mm', min: 1, max: 12, passo: 0.5, predefinito: 7, regole: ['R4'], concetto: 'punto-massimo' },
    { id: 'travelStitchMm', etichetta: 'Punto dei passaggi', tipo: 'num', unita: 'mm', aiuto: 'La lunghezza dei punti quando il filo si sposta.', min: 0.5, max: 12, passo: 0.5, predefinito: 2.5, concetto: 'punto-passaggio' },
  ],
};

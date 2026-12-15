// Il calcolo in un processo a parte: con tante celle piccole e i colori molto sparsi ci vogliono secondi, e la pagina
// resta libera. Riceve il lavoro (LavoroCroce), risponde con l'esito. Un worker per calcolo: quello superato si ferma.
import { costruisci } from './motore';

self.onmessage = (e: MessageEvent) => {
  const invia = (m: unknown): void => (self as unknown as Worker).postMessage(m);
  try { invia({ esito: costruisci(e.data.lavoro) }); } catch (err) { invia({ errore: (err as Error)?.message ?? String(err) }); }
};

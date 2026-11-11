// Legge da Stilista il riempimento selezionato, solo con richieste GET: oggetto (contorno e parametri), punti cuciti e SVG coi vuoti.
// Uso: node leggi.mjs <porta> <cartella di ingresso>
// Il nome del documento non si scrive da nessuna parte: può contenere il nome di un cliente.
import { mkdirSync, writeFileSync } from 'node:fs';
const [portaS, cartella] = process.argv.slice(2);
if (!portaS || !cartella) { console.error('uso: node leggi.mjs <porta> <cartella di ingresso>'); process.exit(1); }
const P = Number(portaS), H = { headers: { 'X-RG-Link': '1' }, signal: AbortSignal.timeout(120000) };
const get = async (s, testo) => { const r = await fetch(`http://127.0.0.1:${P}${s}`, H); if (!r.ok) throw new Error(`${s}: ${r.status}`); return testo ? r.text() : r.json(); };
const sel = await get('/selezione.json');
if (!sel.oggetti?.length) throw new Error('in Stilista non è selezionato niente: seleziona il riempimento');
if (sel.oggetti.length > 1) throw new Error(`selezionati ${sel.oggetti.length} oggetti: seleziona solo il riempimento da ricostruire`);
const o = sel.oggetti[0], i = o.index;
if (!o.source_path?.points?.length) throw new Error('l\'oggetto selezionato non ha un contorno: serve un riempimento');
mkdirSync(cartella, { recursive: true });
writeFileSync(`${cartella}/oggetto.json`, JSON.stringify(sel));
const punti = await get(`/punti-cuciti?oggetti=${i}`);
writeFileSync(`${cartella}/punti.json`, JSON.stringify(punti));
writeFileSync(`${cartella}/oggetto.svg`, await get(`/selezione.svg?oggetti=${i}`, true));
console.log(`letto l'oggetto ${i}: ${punti.oggetti[0].punti.length} punti, contorno di ${o.source_path.points.length} punti, ${o.parameters?.length ?? 0} parametri`);

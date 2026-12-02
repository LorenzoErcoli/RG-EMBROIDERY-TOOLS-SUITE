// Apre in Stilista un DST della ricostruzione, mandandolo alla finestra senza documento (porta 5370): Stilista lo apre in una
// finestra sua. Non tocca le altre finestre. Il plugin vede 10 finestre (5370-5379): se sono tutte occupate la finestra si apre
// ma non si trova, e vanno chiuse delle finestre. È una scrittura in Stilista: va fatta solo sulle copie e quando il turno è libero.
// Uso: node apri.mjs <file.dst> <nome>
import { readFileSync } from 'node:fs';
const [file, nome] = process.argv.slice(2), H = { 'X-RG-Link': '1' };
const stato = async (p) => { try { return await (await fetch(`http://127.0.0.1:${p}/stato`, { headers: H, signal: AbortSignal.timeout(4000) })).json(); } catch { return null; } };
const nomeDi = (s) => String(s?.documento ?? '').split(/[\\/]/).pop();
const v = await stato(5370); if (!v || v.oggetti !== 0 || /\.emg/i.test(nomeDi(v))) throw new Error('la finestra 5370 non è senza documento: mi fermo');
const r = await fetch(`http://127.0.0.1:5370/dst?nome=${encodeURIComponent(nome)}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/octet-stream' }, body: readFileSync(file), signal: AbortSignal.timeout(120000) });
if (!r.ok) throw new Error(`risposta ${r.status}`);
for (let i = 0; i < 30; i++) { await new Promise((k) => setTimeout(k, 2000)); for (let p = 5371; p < 5380; p++) { const s = await stato(p); if (s && nomeDi(s).toLowerCase().startsWith(nome.toLowerCase()) && s.oggetti > 0) { console.log(`aperto sulla porta ${p}: ${nomeDi(s)}, ${s.oggetti} oggetto`); process.exit(0); } } }
console.log('mandato, ma la finestra non si trova: forse le 10 porte del plugin sono occupate');

import { readFileSync } from 'node:fs';
import { ring } from './piano.mjs';
import { controllo, scrivi } from './controllo-contorno.mjs';
for (const f of process.argv.slice(2)) scrivi(f, controllo(ring, JSON.parse(readFileSync(f,'utf8')).oggetti));

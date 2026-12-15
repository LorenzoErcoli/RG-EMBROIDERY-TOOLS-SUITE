import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ command }) => ({
  // In build: percorso RELATIVO agli asset → il sito funziona servito da https://utente.github.io/<repo>/
  // (GitHub Pages) senza dover conoscere il nome del repo. In sviluppo resta la radice.
  base: command === 'build' ? './' : '/',
  resolve: {
    alias: {
      '@rg/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      '@rg/cervello': fileURLToPath(new URL('../../packages/cervello/src/index.ts', import.meta.url)),
      '@rg/ui': fileURLToPath(new URL('../../packages/ui/src', import.meta.url)),
      '@app/net-45': fileURLToPath(new URL('../net-45/src/tool.ts', import.meta.url)),
      '@app/pattern-grammar': fileURLToPath(new URL('../pattern-grammar/src/tool.ts', import.meta.url)),
      '@app/interlace': fileURLToPath(new URL('../interlace/src/tool.ts', import.meta.url)),
      '@app/bitmap': fileURLToPath(new URL('../bitmap/src/tool.ts', import.meta.url)),
      '@app/oblique': fileURLToPath(new URL('../oblique/src/tool.ts', import.meta.url)),
      '@app/striatura': fileURLToPath(new URL('../striatura/src/tool.ts', import.meta.url)),
      '@app/broccato': fileURLToPath(new URL('../broccato/src/tool.ts', import.meta.url)),
      '@app/pittorico': fileURLToPath(new URL('../pittorico/src/tool.ts', import.meta.url)),
      '@app/sfrangiatura': fileURLToPath(new URL('../sfrangiatura/src/tool.ts', import.meta.url)),
      '@app/pettine': fileURLToPath(new URL('../pettine/src/tool.ts', import.meta.url)),
      '@app/zone-pattern': fileURLToPath(new URL('../zone-pattern/src/tool.ts', import.meta.url)),
      '@app/cross-stitch': fileURLToPath(new URL('../cross-stitch/src/tool.ts', import.meta.url)),
      '@app/razza': fileURLToPath(new URL('../razza/src/tool.ts', import.meta.url)),
      '@app/punto-maglia': fileURLToPath(new URL('../punto-maglia/src/tool.ts', import.meta.url)),
      '@app/punto-lino': fileURLToPath(new URL('../punto-lino/src/tool.ts', import.meta.url)),
      '@app/riempimento-croce': fileURLToPath(new URL('../riempimento-croce/src/tool.ts', import.meta.url)),
      '@app/cannage-rafia': fileURLToPath(new URL('../cannage-rafia/src/tool.ts', import.meta.url)),
      '@app/pattern-macchie': fileURLToPath(new URL('../pattern-macchie/src/tool.ts', import.meta.url)),
      '@app/rete-testa-speciale': fileURLToPath(new URL('../rete-testa-speciale/src/tool.ts', import.meta.url)),
      '@app/compositore': fileURLToPath(new URL('../compositore/src/tool.ts', import.meta.url)),
      '@app/doppi-passaggi': fileURLToPath(new URL('../doppi-passaggi/src/tool.ts', import.meta.url)),
      '@app/rete-catenella': fileURLToPath(new URL('../rete-catenella/src/tool.ts', import.meta.url)),
      '@rg/punto-croce': fileURLToPath(new URL('../../packages/punto-croce/src/index.ts', import.meta.url)),
      '@rg/pattern-grammar': fileURLToPath(new URL('../../packages/pattern-grammar/src/index.ts', import.meta.url)),
    },
  },
  // host: true → ascolta su tutte le interfacce di rete (LAN), non solo su localhost.
  // strictPort → la porta resta 5270, così l'indirizzo per gli altri dispositivi è stabile.
  server: { port: 5270, host: true, strictPort: true },
}));

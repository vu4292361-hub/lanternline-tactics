// LANTERNLINE — make.fun entry point (Node 22, standard library only).
//   node main.ts                 hand-in: copy game/ + screenshots/ to
//                                $MAKEFUN_OUTPUT_DIR (or /output), write dossier.json
//   node main.ts --self-test     headless verification (bot plays real battles)
//   node main.ts serve [--port]  play game/ locally in a browser
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);

if (args.includes('--self-test')) {
  const { runSelfTest } = await import('./game/src/selftest.js');
  process.exit((await runSelfTest()) ? 0 : 1);
} else if (args[0] === 'serve') {
  const { serveGame } = await import('./serve.ts');
  serveGame(args.slice(1));
} else {
  handIn();
}

function handIn(): void {
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    const dossier = statSync(join(out, 'dossier.json')).size;
    const shots = readdirSync(join(out, 'screenshots'))
      .map((name) => `${name} ${statSync(join(out, 'screenshots', name)).size}B`).join(', ');
    console.log(`LANTERNLINE dossier written to ${join(out, 'dossier.json')}`);
    console.log(`dossier.json ${dossier}B · screenshots: ${shots}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  }
}

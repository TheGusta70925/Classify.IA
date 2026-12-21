import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  avaliarExemplos,
  formatarRelatorioAvaliacao,
} from '../src/modules/classificacao/avaliacao.js';
import { criarAdaptadorIA } from '../src/modules/classificacao/adaptador.js';
import { loadConfig } from '../src/shared/config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturePath = resolve(
  __dirname,
  '../tests/fixtures/exemplos-rotulados.json'
);

const config = loadConfig();
const conteudo = await readFile(fixturePath, 'utf8');
const exemplos = JSON.parse(conteudo);

const adaptadorIA = criarAdaptadorIA({
  provider: config.aiProvider,
  apiKey: config.aiApiKey,
  model: config.aiModel,
  baseUrl: config.aiBaseUrl,
  timeoutMs: config.aiTimeoutMs,
});

const resultado = await avaliarExemplos({
  exemplos,
  adaptadorIA,
  modoSombra: false,
});

console.log(formatarRelatorioAvaliacao(resultado));

if (!resultado.metaSetorAtingida || !resultado.metaRiscoAtingida) {
  process.exitCode = 1;
}


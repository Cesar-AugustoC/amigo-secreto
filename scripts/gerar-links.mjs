#!/usr/bin/env node
// Gera os links pessoais criptografados a partir de pares.json (LOCAL, fora do git).
//
// Uso:
//   node scripts/gerar-links.mjs [--pares pares.json] [--saida links.txt] [--url https://...]
//
// pares.json: { "QuemDá": "QuemRecebe", ... }   (veja pares.exemplo.json)

import { readFile, writeFile } from 'node:fs/promises';
import { criarFragmento } from '../js/crypto.js';

const URL_PADRAO = 'https://cesar-augustoc.github.io/amigo-secreto/';

function argumentos() {
  const a = process.argv.slice(2);
  const pegar = (nome, padrao) => {
    const i = a.indexOf(nome);
    return i >= 0 && a[i + 1] ? a[i + 1] : padrao;
  };
  return {
    pares: pegar('--pares', 'pares.json'),
    saida: pegar('--saida', 'links.txt'),
    url: pegar('--url', URL_PADRAO),
  };
}

function validar(pares) {
  if (!pares || typeof pares !== 'object' || Array.isArray(pares)) {
    throw new Error('pares.json precisa ser um objeto { "QuemDá": "QuemRecebe" }');
  }
  const quemDa = Object.keys(pares);
  const quemRecebe = Object.values(pares);
  if (quemDa.length < 2) throw new Error('precisa de pelo menos 2 participantes');
  for (const [de, para] of Object.entries(pares)) {
    if (typeof para !== 'string' || !para.trim()) throw new Error(`destino vazio para "${de}"`);
    if (de === para) throw new Error(`"${de}" tirou a si mesmo(a)`);
  }
  if (new Set(quemRecebe).size !== quemRecebe.length) throw new Error('alguém foi sorteado(a) mais de uma vez');
  const faltando = quemDa.filter((n) => !quemRecebe.includes(n));
  if (faltando.length) throw new Error(`ninguém tirou: ${faltando.join(', ')}`);
}

async function main() {
  const { pares: arqPares, saida, url } = argumentos();
  const pares = JSON.parse(await readFile(arqPares, 'utf8'));
  validar(pares);

  const base = url.split('#')[0];
  const linhas = [];
  for (const [de, para] of Object.entries(pares)) {
    const { fragmento } = await criarFragmento(de, para);
    linhas.push(`${de}: ${base}#${fragmento}`);
  }
  await writeFile(saida, linhas.join('\n') + '\n', { mode: 0o600 });
  // Não imprime os pares nem os links no terminal.
  console.log(`OK: ${linhas.length} links gerados em ${saida} (base: ${base})`);
}

main().catch((e) => {
  console.error('Erro:', e.message);
  process.exit(1);
});

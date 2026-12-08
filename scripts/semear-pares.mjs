#!/usr/bin/env node
// Envia os pares do sorteio (pares.json, LOCAL e fora do git) para o Firestore.
// As regras só deixam CRIAR cada par uma vez: rodar de novo não sobrescreve nada.
//
// Uso:
//   node scripts/semear-pares.mjs [--pares pares.json]
// Variável opcional FIRESTORE_URL para apontar para o emulador
// (ex.: FIRESTORE_URL=http://127.0.0.1:8080/v1).
//
// pares.json: { "QuemDá": "QuemRecebe", ... }   (veja pares.exemplo.json)

import { readFile } from 'node:fs/promises';
import { FIREBASE, PARTICIPANTES, FIRESTORE_URL } from '../js/config.js';

function argumento(nome, padrao) {
  const a = process.argv.slice(2);
  const i = a.indexOf(nome);
  return i >= 0 && a[i + 1] ? a[i + 1] : padrao;
}

function validar(pares) {
  if (!pares || typeof pares !== 'object' || Array.isArray(pares)) {
    throw new Error('pares.json precisa ser um objeto { "QuemDá": "QuemRecebe" }');
  }
  const de = Object.keys(pares).sort();
  const para = Object.values(pares);
  if (JSON.stringify(de) !== JSON.stringify([...PARTICIPANTES].sort())) {
    throw new Error('os nomes em pares.json não batem com PARTICIPANTES em js/config.js');
  }
  for (const [a, b] of Object.entries(pares)) {
    if (a === b) throw new Error(`"${a}" tirou a si mesmo(a)`);
    if (!PARTICIPANTES.includes(b)) throw new Error(`"${a}" tirou alguém fora da lista`);
  }
  if (new Set(para).size !== para.length) throw new Error('alguém foi sorteado(a) mais de uma vez');
}

async function main() {
  if (!FIREBASE.projectId || !FIREBASE.apiKey) throw new Error('preencha FIREBASE em js/config.js');
  const pares = JSON.parse(await readFile(argumento('--pares', 'pares.json'), 'utf8'));
  validar(pares);

  const base = process.env.FIRESTORE_URL || FIRESTORE_URL;
  const raiz = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
  let criados = 0, jaExistiam = 0;
  // Um par por vez, para que um já existente não impeça os outros.
  for (const [de, para] of Object.entries(pares)) {
    const resp = await fetch(`${base}/${raiz}:commit?key=${encodeURIComponent(FIREBASE.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [{
          update: { name: `${raiz}/pares/${encodeURIComponent(de)}`, fields: { para: { stringValue: para } } },
          currentDocument: { exists: false },
        }],
      }),
    });
    if (resp.ok) criados++;
    else if (resp.status === 409 || resp.status === 400) jaExistiam++;
    else {
      const corpo = await resp.text();
      throw new Error(`HTTP ${resp.status} ao gravar um par (confere se as regras foram publicadas): ${corpo.slice(0, 200)}`);
    }
  }
  // Não imprime os pares.
  console.log(`OK: ${criados} pares gravados, ${jaExistiam} já existiam.`);
}

main().catch((e) => {
  console.error('Erro:', e.message);
  process.exit(1);
});

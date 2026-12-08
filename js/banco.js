// Acesso ao Firestore pela API REST (sem SDK, sem login).
// Quem garante "cada nome só pode ser escolhido uma vez" e "cada par só pode
// ser lido logo depois da escolha" são as regras em firebase/firestore.rules.
//
// Coleções:
//   escolhas/{nome}  { em: <hora do servidor> }   → nome já foi escolhido
//   pares/{nome}     { para: "<sorteado>" }       → só legível até 10 min após a escolha

import { FIREBASE, FIRESTORE_URL } from './config.js';

export class ErroBanco extends Error {
  constructor(tipo, mensagem) {
    super(mensagem || tipo);
    this.tipo = tipo; // 'ja-escolhido' | 'sem-permissao' | 'rede' | 'config' | 'desconhecido'
  }
}

export function configurado() {
  return Boolean(FIREBASE.projectId && FIREBASE.apiKey);
}

function raizDocs() {
  return `projects/${FIREBASE.projectId}/databases/(default)/documents`;
}

function url(caminho, extra = '') {
  return `${FIRESTORE_URL}/${raizDocs()}${caminho}?key=${encodeURIComponent(FIREBASE.apiKey)}${extra}`;
}

async function requisitar(endereco, opcoes) {
  if (!configurado()) throw new ErroBanco('config', 'Firebase não configurado');
  let resp;
  try {
    resp = await fetch(endereco, { cache: 'no-store', ...opcoes });
  } catch {
    throw new ErroBanco('rede');
  }
  let corpo = null;
  try { corpo = await resp.json(); } catch { /* sem corpo */ }
  if (resp.ok) return corpo;
  const status = corpo?.error?.status || '';
  if (resp.status === 409 || status === 'ALREADY_EXISTS' || status === 'FAILED_PRECONDITION') {
    throw new ErroBanco('ja-escolhido');
  }
  if (resp.status === 403 || resp.status === 404 || status === 'PERMISSION_DENIED') {
    throw new ErroBanco('sem-permissao');
  }
  throw new ErroBanco('desconhecido', `HTTP ${resp.status}`);
}

const nomeDoDoc = (doc) => decodeURIComponent(doc.name.split('/').pop());

/** Nomes que já foram escolhidos. */
export async function listarEscolhidos() {
  const corpo = await requisitar(url('/escolhas', '&pageSize=100'));
  return new Set((corpo?.documents || []).map(nomeDoDoc));
}

/** Marca o nome como escolhido. Falha com 'ja-escolhido' se alguém chegou antes. */
export async function escolher(nome) {
  await requisitar(url(':commit'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [{
        update: { name: `${raizDocs()}/escolhas/${encodeURIComponent(nome)}`, fields: {} },
        updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: false },
      }],
    }),
  });
}

/** Lê o sorteado de quem acabou de escolher o nome. */
export async function lerPar(nome) {
  const corpo = await requisitar(url(`/pares/${encodeURIComponent(nome)}`));
  const para = corpo?.fields?.para?.stringValue;
  if (!para) throw new ErroBanco('desconhecido', 'par vazio');
  return para;
}

// Criptografia dos links do amigo secreto (AES-GCM via WebCrypto).
// Funciona no navegador e no Node 20+ (usado por scripts/gerar-links.mjs).
//
// Formato do fragmento (tudo depois do #):
//   <id>.<iv + ciphertext em base64url>.<chave em base64url>
// O payload criptografado é JSON: { giver, receiver }.
// O id entra como "dados adicionais autenticados" (AAD): se alguém trocar o id,
// a descriptografia falha.

const VERSAO = 'amigo-secreto:v1:';
const TAM_IV = 12;     // bytes, recomendado para AES-GCM
const TAM_CHAVE = 32;  // bytes (AES-256)
const TAM_TAG = 16;    // bytes, tag de autenticação do GCM
const RE_ID = /^[A-Za-z0-9_-]{8,43}$/;
const RE_B64URL = /^[A-Za-z0-9_-]+$/;

const enc = new TextEncoder();
const dec = new TextDecoder();

function cryptoSubtle() {
  const c = globalThis.crypto;
  if (!c || !c.subtle) {
    throw new Error('WebCrypto indisponível (o site precisa ser aberto via https).');
  }
  return c;
}

export function paraBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deBase64Url(texto) {
  if (!RE_B64URL.test(texto)) throw new Error('base64url inválido');
  const b64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesAleatorios(n) {
  return cryptoSubtle().getRandomValues(new Uint8Array(n));
}

function aad(id) {
  return enc.encode(VERSAO + id);
}

/** Gera um id aleatório (16 bytes → 22 caracteres base64url). */
export function novoId() {
  return paraBase64Url(bytesAleatorios(16));
}

/**
 * Criptografa { giver, receiver } e devolve o fragmento pronto para o link
 * (sem o "#") e o id usado.
 */
export async function criarFragmento(giver, receiver) {
  const c = cryptoSubtle();
  const id = novoId();
  const chaveBruta = bytesAleatorios(TAM_CHAVE);
  const iv = bytesAleatorios(TAM_IV);
  const chave = await c.subtle.importKey('raw', chaveBruta, 'AES-GCM', false, ['encrypt']);
  const texto = enc.encode(JSON.stringify({ giver, receiver }));
  const cifrado = new Uint8Array(
    await c.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(id) }, chave, texto)
  );
  const pacote = new Uint8Array(iv.length + cifrado.length);
  pacote.set(iv, 0);
  pacote.set(cifrado, iv.length);
  return { id, fragmento: `${id}.${paraBase64Url(pacote)}.${paraBase64Url(chaveBruta)}` };
}

/**
 * Lê o fragmento (com ou sem "#") e separa as partes.
 * Devolve null se o formato estiver errado/incompleto.
 */
export function lerFragmento(hash) {
  const bruto = (hash || '').replace(/^#/, '').trim();
  const partes = bruto.split('.');
  if (partes.length !== 3) return null;
  const [id, pacoteTxt, chaveTxt] = partes;
  if (!RE_ID.test(id)) return null;
  try {
    const pacote = deBase64Url(pacoteTxt);
    const chave = deBase64Url(chaveTxt);
    if (chave.length !== TAM_CHAVE) return null;
    if (pacote.length < TAM_IV + TAM_TAG + 2) return null;
    return { id, pacote, chave };
  } catch {
    return null;
  }
}

/**
 * Descriptografa as partes devolvidas por lerFragmento.
 * Lança erro se o link foi adulterado ou o conteúdo não for válido.
 */
export async function descriptografar({ id, pacote, chave }) {
  const c = cryptoSubtle();
  const k = await c.subtle.importKey('raw', chave, 'AES-GCM', false, ['decrypt']);
  const iv = pacote.slice(0, TAM_IV);
  const cifrado = pacote.slice(TAM_IV);
  const claro = await c.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad(id) }, k, cifrado);
  const dados = JSON.parse(dec.decode(claro));
  if (typeof dados?.giver !== 'string' || typeof dados?.receiver !== 'string' || !dados.giver || !dados.receiver) {
    throw new Error('conteúdo inesperado');
  }
  return { id, giver: dados.giver, receiver: dados.receiver };
}

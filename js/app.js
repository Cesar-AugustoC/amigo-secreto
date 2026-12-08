// Página de revelação do amigo secreto.
import { lerFragmento, descriptografar } from './crypto.js';
import * as animacoes from './animacoes.js';

const PREFIXO_MARCA = 'amigo-secreto:aberto:';
const FOTO_PADRAO = 'assets/fotos/grupo.jpg';
const MAPA_FOTOS = 'assets/fotos/fotos.json';

const $ = (id) => document.getElementById(id);
const TELAS = ['tela-carregando', 'tela-inicial', 'tela-ola', 'tela-suspense', 'tela-revelado', 'tela-ja-aberto', 'tela-erro'];

function mostrar(idTela) {
  for (const t of TELAS) $(t).hidden = t !== idTela;
}

function erro(mensagem) {
  $('erro-msg').textContent = mensagem;
  mostrar('tela-erro');
}

// --- localStorage protegido (modo privado, bloqueios etc.) ---
function jaFoiAberto(id) {
  try {
    return localStorage.getItem(PREFIXO_MARCA + id) !== null;
  } catch {
    return false;
  }
}

function marcarComoAberto(id) {
  try {
    localStorage.setItem(PREFIXO_MARCA + id, new Date().toISOString());
    return localStorage.getItem(PREFIXO_MARCA + id) !== null;
  } catch {
    return false;
  }
}

// --- Foto ---
// Se a foto falhar, a moldura some e o resto continua funcionando.
function prepararFoto() {
  const img = $('foto');
  img.addEventListener('error', () => {
    if (img.dataset.tentouPadrao !== '1' && !img.src.endsWith(FOTO_PADRAO)) {
      img.dataset.tentouPadrao = '1';
      img.src = FOTO_PADRAO;
    } else {
      $('moldura').hidden = true;
    }
  });
  if (img.complete && img.naturalWidth === 0) $('moldura').hidden = true;
}

// fotos.json: { "padrao": "grupo.jpg", "pessoas": { "Nome": "arquivo.jpg" } }
// A chave é o nome de quem ABRE o link (nunca o sorteado).
async function aplicarFotoDaPessoa(nome) {
  try {
    const resp = await fetch(MAPA_FOTOS, { cache: 'no-cache' });
    if (!resp.ok) return;
    const mapa = await resp.json();
    const arquivo = mapa?.pessoas?.[nome] || mapa?.padrao;
    if (typeof arquivo !== 'string' || !/^[\w.-]+$/.test(arquivo)) return;
    const caminho = 'assets/fotos/' + arquivo;
    if (!$('foto').src.endsWith(caminho)) $('foto').src = caminho;
  } catch {
    // sem mapa: fica a foto do grupo
  }
}

async function iniciar() {
  prepararFoto();
  animacoes.aoCarregar();

  if (!location.hash || location.hash === '#') {
    mostrar('tela-inicial');
    return;
  }

  const partes = lerFragmento(location.hash);
  if (!partes) {
    erro('Esse link parece incompleto. Confere se você copiou ele inteirinho (tem que ir até o final) e tenta de novo.');
    return;
  }

  let dados;
  try {
    dados = await descriptografar(partes);
  } catch (e) {
    if (String(e?.message).includes('WebCrypto')) {
      erro('Seu navegador não conseguiu abrir o link. Tenta pelo Chrome, Safari ou Firefox atualizados.');
    } else {
      erro('Esse link não é válido (pode ter sido alterado ou cortado). Pede o link de novo pra quem organizou.');
    }
    return;
  }

  for (const el of document.querySelectorAll('.nome-giver')) el.textContent = dados.giver;
  aplicarFotoDaPessoa(dados.giver);

  if (jaFoiAberto(dados.id)) {
    mostrar('tela-ja-aberto');
    return;
  }

  mostrar('tela-ola');
  $('btn-revelar').addEventListener('click', async () => {
    // Grava a marca ANTES de mostrar o nome (mesmo que a animação seja interrompida).
    const gravou = marcarComoAberto(dados.id);
    const sorteado = dados.receiver;
    dados = null;
    mostrar('tela-suspense');
    try { await animacoes.antesDeRevelar($('presente')); } catch { /* segue */ }
    $('sorteado').textContent = sorteado;
    $('aviso-sem-trava').hidden = gravou;
    mostrar('tela-revelado');
    animacoes.aoRevelar($('sorteado'));
  }, { once: true });
}

// Se colarem outro link na mesma aba, recomeça do zero.
window.addEventListener('hashchange', () => location.reload());

iniciar();

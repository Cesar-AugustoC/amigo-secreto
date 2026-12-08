// Amigo secreto: link geral → a pessoa escolhe quem é → revela o sorteado.
import { PARTICIPANTES } from './config.js';
import * as banco from './banco.js';
import * as animacoes from './animacoes.js';

const CHAVE_LOCAL = 'amigo-secreto:v2';
const FOTO_PADRAO = 'assets/fotos/grupo.jpg';
const MAPA_FOTOS = 'assets/fotos/fotos.json';

const $ = (id) => document.getElementById(id);
const TELAS = ['tela-carregando', 'tela-escolher', 'tela-confirmar', 'tela-suspense',
  'tela-revelado', 'tela-ja-viu', 'tela-erro'];

function mostrar(idTela) {
  for (const t of TELAS) $(t).hidden = t !== idTela;
  window.scrollTo({ top: 0 });
}

function erro(mensagem, { voltarParaLista = false } = {}) {
  $('erro-msg').textContent = mensagem;
  $('btn-tentar').textContent = voltarParaLista ? 'Voltar pra lista' : 'Tentar de novo';
  mostrar('tela-erro');
}

function preencherNome(nome) {
  for (const el of document.querySelectorAll('.nome-giver')) el.textContent = nome;
}

// --- Memória deste aparelho (protegida contra localStorage bloqueado) ---
// Guarda só quem a pessoa é e se já viu; nunca o nome sorteado.
function lerEstado() {
  try {
    const e = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null');
    return e && PARTICIPANTES.includes(e.nome) ? e : null;
  } catch {
    return null;
  }
}

function salvarEstado(estado) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

// --- Foto ---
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
// A chave é quem escolheu o nome (nunca o sorteado).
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

// --- Telas ---
let escolhida = null;   // nome que a pessoa disse que é
let pendente = false;   // nome já foi reservado no banco, falta só ler o par

async function telaEscolher() {
  mostrar('tela-carregando');
  let escolhidos;
  try {
    escolhidos = await banco.listarEscolhidos();
  } catch (e) {
    erro(mensagemDeErro(e));
    return;
  }
  const lista = $('lista-nomes');
  lista.replaceChildren();
  for (const nome of PARTICIPANTES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nome-opcao';
    b.textContent = nome;
    if (escolhidos.has(nome)) {
      b.disabled = true;
      b.title = 'Já escolhido';
      b.append(Object.assign(document.createElement('small'), { textContent: 'já escolhido' }));
    } else {
      b.addEventListener('click', () => telaConfirmar(nome, false));
    }
    lista.append(b);
  }
  $('todos-escolhidos').hidden = escolhidos.size < PARTICIPANTES.length;
  mostrar('tela-escolher');
}

function telaConfirmar(nome, jaReservado) {
  escolhida = nome;
  pendente = jaReservado;
  preencherNome(nome);
  aplicarFotoDaPessoa(nome);
  $('btn-voltar').hidden = jaReservado;
  $('btn-revelar').disabled = false;
  $('btn-revelar').textContent = '🎁 Revelar meu amigo secreto';
  mostrar('tela-confirmar');
}

async function revelar() {
  const nome = escolhida;
  const botao = $('btn-revelar');
  botao.disabled = true;
  botao.textContent = 'Abrindo…';

  try {
    if (!pendente) {
      await banco.escolher(nome);          // trava o nome pra todo mundo
      pendente = true;
      salvarEstado({ nome, revelado: false });
    }
    const sorteado = await banco.lerPar(nome);
    const gravou = salvarEstado({ nome, revelado: true }); // grava ANTES de mostrar
    mostrar('tela-suspense');
    try { await animacoes.antesDeRevelar($('presente')); } catch { /* segue */ }
    $('sorteado').textContent = sorteado;
    $('aviso-sem-trava').hidden = gravou;
    mostrar('tela-revelado');
    animacoes.aoRevelar($('sorteado'));
  } catch (e) {
    if (e.tipo === 'ja-escolhido') {
      erro(`Eita! Alguém acabou de escolher "${nome}". Se foi engano, chama o Cesar.`, { voltarParaLista: true });
    } else if (e.tipo === 'sem-permissao' && pendente) {
      erro('O tempo pra ver o nome acabou (10 minutos depois da escolha). Fala com o Cesar pra liberar de novo.');
    } else {
      erro(mensagemDeErro(e));
    }
  }
}

function mensagemDeErro(e) {
  if (e?.tipo === 'config') return 'O site ainda não foi configurado. Avisa o Cesar! 🎅';
  if (e?.tipo === 'rede') return 'Sem conexão com a internet (ou ela caiu). Confere e tenta de novo.';
  return 'Deu um probleminha aqui. Tenta de novo daqui a pouco.';
}

function iniciar() {
  prepararFoto();
  animacoes.aoCarregar();

  $('btn-revelar').addEventListener('click', revelar);
  $('btn-voltar').addEventListener('click', telaEscolher);
  $('btn-tentar').addEventListener('click', () => location.reload());

  if (!banco.configurado()) {
    erro(mensagemDeErro({ tipo: 'config' }));
    return;
  }

  const estado = lerEstado();
  if (estado?.revelado) {
    preencherNome(estado.nome);
    aplicarFotoDaPessoa(estado.nome);
    mostrar('tela-ja-viu');
  } else if (estado) {
    telaConfirmar(estado.nome, true); // escolheu mas não chegou a ver (ex.: caiu a internet)
  } else {
    telaEscolher();
  }
}

iniciar();

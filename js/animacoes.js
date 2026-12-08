// Animações natalinas.
// O app.js só chama os ganchos abaixo; a lógica de revelação não depende deles.
//
//   aoCarregar()                 → neve, varal de pisca-pisca, bolinhas, estrelinhas
//   antesDeRevelar(presente)     → presente balança e abre (Promise; suspense)
//   aoRevelar(elemento)          → nome "pula" na tela + chuva de confete
//
// As animações aparecem SEMPRE. Se o aparelho pede "reduzir movimento",
// elas ficam mais calmas (menos neve, mais lenta), mas não somem.
// Tudo pausa quando a aba fica escondida.

export const movimentoReduzido =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const CORES_LUZES = ['#ff3b3b', '#ffd54a', '#3ddc6e', '#4fb3ff', '#ff7ad9'];

function criarCanvas(classe) {
  const c = document.createElement('canvas');
  c.className = classe;
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const ajustar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  ajustar();
  addEventListener('resize', ajustar);
  return { c, ctx, remover: () => { removeEventListener('resize', ajustar); c.remove(); } };
}

// Laço de animação que pausa com a aba escondida.
function laco(desenhar) {
  let rodando = !document.hidden;
  const quadro = () => {
    if (!rodando) return;
    desenhar();
    requestAnimationFrame(quadro);
  };
  document.addEventListener('visibilitychange', () => {
    const voltou = !document.hidden && !rodando;
    rodando = !document.hidden;
    if (voltou) requestAnimationFrame(quadro);
  });
  if (rodando) requestAnimationFrame(quadro);
}

// ---------- Neve (bolinhas + flocos ❄) ----------
function iniciarNeve() {
  const { ctx } = criarCanvas('canvas-neve');
  const base = innerWidth < 600 ? 70 : 140;
  const qtd = movimentoReduzido ? Math.round(base / 2) : base;
  const vel = movimentoReduzido ? 0.5 : 1;

  const novoFloco = (inicio) => {
    const cristal = Math.random() < 0.28;
    return {
      x: Math.random() * innerWidth,
      y: inicio ? Math.random() * innerHeight : -20,
      cristal,
      r: cristal ? 9 + Math.random() * 12 : 1.2 + Math.random() * 2.8,
      v: (0.5 + Math.random() * 1.3) * vel,
      fase: Math.random() * Math.PI * 2,
      giro: Math.random() * Math.PI,
      a: 0.55 + Math.random() * 0.45,
    };
  };
  const flocos = Array.from({ length: qtd }, () => novoFloco(true));

  laco(() => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < flocos.length; i++) {
      const f = flocos[i];
      f.fase += 0.012;
      f.giro += 0.01 * vel;
      f.y += f.v;
      f.x += Math.sin(f.fase) * 0.5 * vel;
      if (f.y > innerHeight + 20) flocos[i] = novoFloco(false);
      ctx.globalAlpha = f.a;
      if (f.cristal) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.giro);
        ctx.font = `${f.r * 2}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('❄', 0, 0);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.fillStyle = '#ffffff';
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

// ---------- Varal de pisca-pisca no topo da tela + bolinhas ----------
function iniciarVaral() {
  const NS = 'http://www.w3.org/2000/svg';
  const varal = document.createElement('div');
  varal.className = 'varal';
  varal.setAttribute('aria-hidden', 'true');
  document.body.prepend(varal);

  const montar = () => {
    varal.replaceChildren();
    const largura = innerWidth;
    const vao = largura < 600 ? 90 : 130;          // distância entre pontos de apoio
    const caida = largura < 600 ? 16 : 22;         // quanto o fio "cai" no meio
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', largura);
    svg.setAttribute('height', 60);
    let d = 'M 0 4';
    for (let x = 0; x < largura + vao; x += vao) {
      d += ` Q ${x + vao / 2} ${4 + caida * 2} ${x + vao} 4`;
    }
    const fio = document.createElementNS(NS, 'path');
    fio.setAttribute('d', d);
    fio.setAttribute('class', 'varal-fio');
    svg.append(fio);
    varal.append(svg);

    // Lâmpadas ao longo de cada curva (parábola: y = 4 + 4*caida*t*(1-t))
    let i = 0;
    const porVao = largura < 600 ? 4 : 5;
    for (let x = 0; x < largura + vao; x += vao) {
      for (let k = 1; k <= porVao; k++) {
        const t = k / (porVao + 1);
        const bx = x + t * vao;
        if (bx > largura - 4) continue;
        const by = 4 + 4 * caida * t * (1 - t);
        const l = document.createElement('i');
        l.className = 'lampada';
        l.style.left = `${bx}px`;
        l.style.top = `${by}px`;
        l.style.setProperty('--cor', CORES_LUZES[i % CORES_LUZES.length]);
        l.style.animationDelay = `${(i % 5) * 0.3}s`;
        varal.append(l);
        i++;
      }
    }

    // Bolinhas de Natal penduradas nas laterais
    const bolas = largura < 600
      ? [[10, 34, '#c62828'], [90, 26, '#d4af37']]
      : [[6, 60, '#c62828'], [14, 38, '#d4af37'], [86, 46, '#2e9e5b'], [94, 66, '#c62828']];
    for (const [pct, fioPx, cor] of bolas) {
      const b = document.createElement('span');
      b.className = 'bolinha';
      b.style.left = `${pct}%`;
      b.style.setProperty('--fio', `${fioPx}px`);
      b.style.setProperty('--cor', cor);
      b.style.animationDelay = `${-Math.random() * 3}s`;
      varal.append(b);
    }
  };

  montar();
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(montar, 150); });
}

// ---------- Estrelinhas brilhando em volta do título ----------
function iniciarEstrelinhas() {
  const titulo = document.querySelector('.titulo');
  if (!titulo) return;
  const posicoes = [[2, 8], [94, 14], [10, 86], [88, 80], [50, -14]];
  posicoes.forEach(([x, y], i) => {
    const s = document.createElement('span');
    s.className = 'estrelinha';
    s.textContent = '✦';
    s.setAttribute('aria-hidden', 'true');
    s.style.left = `${x}%`;
    s.style.top = `${y}%`;
    s.style.animationDelay = `${i * 0.45}s`;
    titulo.append(s);
  });
}

// ---------- Confete ----------
const CORES_CONFETE = ['#d4af37', '#f3d77a', '#c62828', '#ff4d4d', '#2e9e5b', '#4cd97b', '#ffffff'];

function confete() {
  const { ctx, remover } = criarCanvas('canvas-confete');
  const pecas = [];
  const origens = [innerWidth * 0.2, innerWidth * 0.5, innerWidth * 0.8];
  const total = movimentoReduzido ? 80 : 180;
  for (let i = 0; i < total; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.3;
    const vel = 7 + Math.random() * 8;
    pecas.push({
      x: origens[i % 3], y: innerHeight * 0.55,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel,
      w: 6 + Math.random() * 6, h: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      cor: CORES_CONFETE[i % CORES_CONFETE.length],
    });
  }
  const inicio = performance.now();
  function quadro(t) {
    const passou = t - inicio;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = passou > 2800 ? Math.max(0, 1 - (passou - 2800) / 700) : 1;
    for (const p of pecas) {
      p.vy += 0.22; p.vx *= 0.99; p.vy *= 0.99;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
      ctx.restore();
    }
    if (passou < 3500) requestAnimationFrame(quadro);
    else remover();
  }
  requestAnimationFrame(quadro);
}

// ---------- Ganchos ----------
export function aoCarregar() {
  if (movimentoReduzido) document.documentElement.classList.add('movimento-calmo');
  for (const iniciar of [iniciarVaral, iniciarEstrelinhas, iniciarNeve]) {
    try { iniciar(); } catch { /* se uma falhar, as outras seguem */ }
  }
}

export async function antesDeRevelar(presente) {
  if (!presente) return;
  presente.classList.add('balancando');
  await espera(1300);
  presente.classList.remove('balancando');
  presente.classList.add('abrindo');
  await espera(550);
}

export function aoRevelar(elemento) {
  if (elemento) {
    elemento.classList.remove('anim-revelar');
    void elemento.offsetWidth; // reinicia a animação CSS
    elemento.classList.add('anim-revelar');
  }
  try { confete(); } catch { /* sem canvas: segue sem confete */ }
}

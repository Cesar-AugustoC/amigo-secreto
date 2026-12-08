// Animações natalinas.
// O app.js só chama os ganchos abaixo; a lógica de revelação não depende deles.
//
//   aoCarregar()                 → neve caindo no fundo
//   antesDeRevelar(presente)     → presente balança e abre (Promise; suspense)
//   aoRevelar(elemento)          → nome "pula" na tela + chuva de confete
//
// Tudo respeita "reduzir movimento" do sistema e pausa com a aba escondida.

export const reduzirMovimento =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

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

// ---------- Neve ----------
function iniciarNeve() {
  const { ctx } = criarCanvas('canvas-neve');
  const qtd = innerWidth < 600 ? 45 : 90;
  const flocos = Array.from({ length: qtd }, () => novoFloco(true));

  function novoFloco(inicio) {
    return {
      x: Math.random() * innerWidth,
      y: inicio ? Math.random() * innerHeight : -10,
      r: 1 + Math.random() * 2.6,
      v: 0.4 + Math.random() * 1.1,
      fase: Math.random() * Math.PI * 2,
      a: 0.5 + Math.random() * 0.5,
    };
  }

  let rodando = true;
  function quadro() {
    if (!rodando) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < flocos.length; i++) {
      const f = flocos[i];
      f.fase += 0.01;
      f.y += f.v;
      f.x += Math.sin(f.fase) * 0.4;
      if (f.y > innerHeight + 10) flocos[i] = novoFloco(false);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(quadro);
  }
  document.addEventListener('visibilitychange', () => {
    const volta = !document.hidden && !rodando;
    rodando = !document.hidden;
    if (volta) requestAnimationFrame(quadro);
  });
  requestAnimationFrame(quadro);
}

// ---------- Confete ----------
const CORES_CONFETE = ['#d4af37', '#f3d77a', '#c62828', '#ff4d4d', '#2e9e5b', '#4cd97b', '#ffffff'];

function confete() {
  const { ctx, remover } = criarCanvas('canvas-confete');
  const pecas = [];
  const origens = [innerWidth * 0.2, innerWidth * 0.5, innerWidth * 0.8];
  for (let i = 0; i < 160; i++) {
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
  if (reduzirMovimento) return;
  try { iniciarNeve(); } catch { /* sem canvas: segue sem neve */ }
}

export async function antesDeRevelar(presente) {
  if (!presente || reduzirMovimento) return;
  presente.classList.add('balancando');
  await espera(1300);
  presente.classList.remove('balancando');
  presente.classList.add('abrindo');
  await espera(550);
}

export function aoRevelar(elemento) {
  if (reduzirMovimento) return;
  if (elemento) {
    elemento.classList.remove('anim-revelar');
    void elemento.offsetWidth; // reinicia a animação CSS
    elemento.classList.add('anim-revelar');
  }
  try { confete(); } catch { /* sem canvas: segue sem confete */ }
}

// Animações natalinas.
// O app.js só chama os "ganchos" abaixo; para adicionar neve, confete etc.,
// implemente aqui sem mexer na lógica de revelação.
//
// Ganchos:
//   aoCarregar()          → página abriu (ex.: neve caindo, luzes)
//   aoRevelar(elemento)   → nome sorteado acabou de aparecer (ex.: confete)

export const reduzirMovimento =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function aoCarregar() {
  // Luzinhas da moldura já piscam via CSS (.luzes em css/style.css).
  // TODO: neve caindo.
}

export function aoRevelar(elemento) {
  if (!elemento || reduzirMovimento) return;
  elemento.classList.remove('anim-revelar');
  void elemento.offsetWidth; // reinicia a animação CSS
  elemento.classList.add('anim-revelar');
  // TODO: confete.
}

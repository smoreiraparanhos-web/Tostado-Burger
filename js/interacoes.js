// Interações que respondem ao toque (nenhuma depende de rolar a página).
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Quando há itens na sacola, o botão do topo vira "Ver pedido (n)" e abre a sacola em vez do WhatsApp.
export function iniciarAtalhoDaSacola() {
  const barra = document.getElementById('sacola-barra');
  const topo = document.querySelector('.botao-topo');
  const abrir = document.getElementById('sacola-abrir');
  if (!barra || !topo || !abrir) return;
  const rotulo = topo.querySelector('span');
  const aviso = topo.querySelector('.sr'); // "(abre o WhatsApp)": só vale enquanto o botão leva ao WhatsApp
  const original = rotulo.textContent;
  const sincronizar = () => {
    const comItens = !barra.hidden;
    rotulo.textContent = comItens ? `Ver pedido (${document.getElementById('sacola-qtd').textContent})` : original;
    if (aviso) aviso.hidden = comItens;
    topo.classList.toggle('com-itens', comItens);
  };
  topo.addEventListener('click', (e) => {
    if (barra.hidden) return;
    e.preventDefault();
    abrir.click();
  });
  new MutationObserver(sincronizar).observe(barra, { attributes: true, subtree: true, childList: true, characterData: true });
  sincronizar();
}

// Ao tocar num tamanho, uma miniatura do lanche voa do botão até a barra da sacola.
// É só um reforço visual: a sacola.js já adicionou o item e anunciou para leitores de tela.
export function iniciarVooParaSacola() {
  document.addEventListener('click', (e) => {
    const botao = e.target.closest('.opcao[data-item]');
    if (!botao || calmo()) return;
    const arte = botao.closest('.cartao')?.querySelector('.prato-arte');
    if (!arte) return;
    requestAnimationFrame(() => {
      const alvo = document.getElementById('sacola-qtd');
      if (!alvo || !alvo.offsetParent) return;
      const de = botao.getBoundingClientRect();
      const para = alvo.getBoundingClientRect();
      const voo = arte.cloneNode(true);
      voo.classList.add('voo');
      document.body.append(voo);
      const x0 = de.left + de.width / 2 - 32, y0 = de.top + de.height / 2 - 32;
      const dx = para.left + para.width / 2 - 32 - x0, dy = para.top + para.height / 2 - 32 - y0;
      voo.style.left = `${x0}px`;
      voo.style.top = `${y0}px`;
      voo.animate([
        { transform: 'translate(0, 0) scale(.6)', opacity: 0 },
        { transform: `translate(${dx * .5}px, ${dy * .5 - 120}px) scale(1.1) rotate(-12deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(8deg)`, opacity: .2 },
      ], { duration: 750, easing: 'cubic-bezier(.45, 0, .3, 1)' }).finished.then(() => voo.remove(), () => voo.remove());
    });
  });
}

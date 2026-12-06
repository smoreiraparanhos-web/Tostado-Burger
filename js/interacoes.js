// Interações da página. Nenhuma animação depende de rolar: a rolagem só decide onde fica o botão
// do menu e quais animações estão visíveis (as que estão fora da tela ficam pausadas).
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menu: no topo da página, o botão fica no cabeçalho. Quando o cabeçalho sai da tela, o mesmo
// botão fica preso no canto (classe .menu-solto no <html>), e a página mostra só o cardápio.
// Um IntersectionObserver avisa quando o cabeçalho entra ou sai: não há código rodando a cada
// pixel de rolagem.
export function iniciarMenu() {
  const topo = document.getElementById('topo');
  const botao = document.getElementById('menu-botao');
  const painel = document.getElementById('painel');
  const fechar = document.getElementById('painel-fechar');
  if (!topo || !botao || !painel) return;

  new IntersectionObserver(([e]) => {
    document.documentElement.classList.toggle('menu-solto', !e.isIntersecting);
  }).observe(topo);

  botao.addEventListener('click', () => {
    painel.showModal();
    botao.setAttribute('aria-expanded', 'true');
  });
  painel.addEventListener('close', () => botao.setAttribute('aria-expanded', 'false'));
  fechar.addEventListener('click', () => painel.close());
  // tocar fora do painel fecha
  painel.addEventListener('click', (e) => { if (e.target === painel) painel.close(); });
  // atalhos (Burgers, Bebidas, Como pedir...): fecha o painel e a página rola até lá
  painel.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) painel.close(); });
  botao.setAttribute('aria-expanded', 'false');
}

// Animações fora da tela continuam custando: cada quadro de uma animação dentro de um SVG obriga
// o navegador a redesenhar a ilustração inteira (com as texturas da carne). Pausar o que não
// está visível deixa a rolagem lisa; para quem olha, nada muda.
export function iniciarPausaForaDaTela() {
  const alvos = document.querySelectorAll('main > section, .topo');
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) e.target.classList.toggle('fora', !e.isIntersecting);
  }, { rootMargin: '120px 0px' });
  for (const alvo of alvos) observador.observe(alvo);
}

// Ao tocar num tamanho, uma miniatura do lanche voa do botão até o botão do menu.
// É só um reforço visual: a sacola.js já adicionou o item e anunciou para leitores de tela.
export function iniciarVooParaSacola() {
  document.addEventListener('click', (e) => {
    const botao = e.target.closest('.opcao[data-item]');
    if (!botao || calmo()) return;
    const arte = botao.closest('.cartao, .vitrine-slide')?.querySelector('.prato-arte, .vitrine-arte');
    if (!arte) return;
    requestAnimationFrame(() => {
      const alvo = document.getElementById('menu-qtd');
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

// Cardápio fechado num <details>: o botão "Abrir o cardápio" é o próprio <summary> e funciona sem
// JavaScript. Aqui só abrimos o cardápio quando alguém segue um link que aponta para ele
// (Ver o cardápio, as categorias, os atalhos do menu, Ver os burgers) ou chega com o endereço
// já apontando para um grupo (#bebidas). Quando o destino é um grupo lá dentro, a abertura é
// instantânea: com a animação, a página ainda estaria curta e a rolagem pararia no meio do caminho.
export function iniciarCardapio() {
  const completo = document.getElementById('cardapio-completo');
  if (!completo) return;
  const secao = completo.closest('.cardapio');

  function abrirPara(hash) {
    const alvo = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!alvo || (alvo !== secao && !completo.contains(alvo)) || completo.open) return;
    const dentro = completo.contains(alvo);
    if (dentro) completo.classList.add('sem-animar');
    completo.open = true;
    if (dentro) requestAnimationFrame(() => requestAnimationFrame(() => completo.classList.remove('sem-animar')));
  }

  // fase de captura: abre antes de o navegador rolar até o destino do link
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link) abrirPara(link.getAttribute('href'));
  }, true);
  addEventListener('hashchange', () => abrirPara(location.hash));
  if (location.hash) {
    abrirPara(location.hash);
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}

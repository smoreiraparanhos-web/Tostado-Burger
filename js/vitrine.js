// Vitrine: um burger por vez, desmontado em camadas.
// O tempo de cada burger é a própria animação CSS da barrinha da aba ativa: quando ela termina
// (animationend), passa para o próximo. Por isso pausar é só CSS: mouse em cima, foco num botão
// do burger, botão de pausa ou seção fora da tela congelam a barra, e o JavaScript nem precisa
// saber. Com "reduzir movimento" a barra não anima e nada troca sozinho.
export function iniciarVitrine() {
  const secao = document.getElementById('vitrine');
  if (!secao) return;
  const slides = [...secao.querySelectorAll('.vitrine-slide')];
  const abas = [...secao.querySelectorAll('.vitrine-aba')];
  const lista = secao.querySelector('.vitrine-slides');
  const palco = secao.querySelector('.vitrine-palco');
  const pausar = secao.querySelector('.vitrine-pausar');
  const rotuloPausa = pausar.querySelector('.sr');
  let atual = 0;

  // pelo usuário: leitor de tela anuncia o burger novo; sozinha: fica quieta, senão falaria a cada 6 s
  function ir(n, { peloUsuario = false } = {}) {
    atual = (n + slides.length) % slides.length;
    lista.setAttribute('aria-live', peloUsuario ? 'polite' : 'off');
    slides.forEach((s, i) => {
      s.classList.toggle('ativo', i === atual);
      s.inert = i !== atual;   // o que não aparece não recebe foco nem é lido
    });
    abas.forEach((a, i) => {
      if (i === atual) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  abas.forEach((a, i) => a.addEventListener('click', () => ir(i, { peloUsuario: true })));
  secao.querySelector('.vitrine-anterior').addEventListener('click', () => ir(atual - 1, { peloUsuario: true }));
  secao.querySelector('.vitrine-proxima').addEventListener('click', () => ir(atual + 1, { peloUsuario: true }));

  secao.addEventListener('animationend', (e) => {
    if (e.animationName === 'progresso' && e.target.closest('[aria-current]')) ir(atual + 1);
  });

  pausar.addEventListener('click', () => {
    const pausada = secao.classList.toggle('pausada');
    pausar.setAttribute('aria-pressed', String(pausada));
    rotuloPausa.textContent = pausada ? 'Retomar a vitrine' : 'Pausar a vitrine';
  });

  // arrastar para o lado no celular; na vertical a página rola normalmente (touch-action: pan-y)
  let inicio = null;
  palco.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') inicio = { x: e.clientX, y: e.clientY }; });
  palco.addEventListener('pointerup', (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    inicio = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(atual + (dx < 0 ? 1 : -1), { peloUsuario: true });
  });
  palco.addEventListener('pointercancel', () => { inicio = null; });

  // o primeiro burger só se desmonta quando a vitrine aparece na tela, e só então o relógio começa
  new IntersectionObserver(([e], obs) => {
    if (e.isIntersecting) { secao.classList.add('vista'); obs.disconnect(); }
  }, { threshold: .35 }).observe(palco);

  secao.classList.add('pronta');
  ir(0);
}

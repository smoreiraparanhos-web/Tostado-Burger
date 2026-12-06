// Pedido: o cliente toca nos tamanhos do cardápio, revisa no painel do menu e envia pelo WhatsApp.
// O pedido fica guardado neste aparelho (localStorage) por 24 h: recarregar a página ou voltar
// mais tarde não perde nada. Nada é enviado ao site; só o WhatsApp recebe, quando o cliente envia.
// O preço vem sempre do texto do botão do cardápio, a única fonte dos preços: o que fica guardado
// é só "qual item e quantos", e preço e nome são relidos do cardápio ao abrir a página.

import { linkWhatsApp, mensagemPedido, reais } from './whatsapp.js?v=5';

const CHAVE = 'tostado-pedido-v1';
const VALIDADE = 24 * 60 * 60 * 1000;

const $ = (id) => document.getElementById(id);
// "R$ 49" → 49 · "R$ 7,50" → 7.5
const precoDoBotao = (botao) => Number(botao.querySelector('.opcao-preco').textContent.replace(/[^\d,]/g, '').replace(',', '.'));
const SVG = 'http://www.w3.org/2000/svg';

// O armazenamento pode falhar (modo privado de alguns navegadores, cota cheia): aí o pedido só
// dura enquanto a página estiver aberta, como antes, e nada quebra.
const guardado = {
  ler() {
    try {
      const dados = JSON.parse(localStorage.getItem(CHAVE));
      if (dados && Date.now() - dados.salvo < VALIDADE) return dados;
      localStorage.removeItem(CHAVE);   // vencido: apaga de fato, não só ignora
      return null;
    } catch { return null; }
  },
  gravar(dados) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ ...dados, salvo: Date.now() })); } catch { /* segue só na memória */ }
  },
  apagar() {
    try { localStorage.removeItem(CHAVE); } catch { /* nada a fazer */ }
  },
};

export function iniciarSacola() {
  const botoes = [...document.querySelectorAll('.opcao[data-item]')];
  const painel = $('painel');
  if (!botoes.length || !painel) return;

  const el = {
    menu: $('menu-botao'), pedidoMenu: $('menu-pedido'), qtd: $('menu-qtd'), totalMenu: $('menu-total'),
    itens: $('sacola-itens'), vazia: $('sacola-vazia'), total: $('sacola-total'), enviar: $('sacola-enviar'),
    entrega: $('pedido-entrega'), rodape: $('pedido-rodape'), limpar: $('pedido-limpar'),
    endereco: $('endereco'), observacao: $('observacao'), aviso: $('sacola-aviso'), anuncio: $('sacola-anuncio'),
  };
  const AVISO_TAXA = el.aviso.textContent;
  // o ícone da lixeira vem pronto do HTML (um <template>), para não desenhar SVG no JavaScript
  const lixeira = document.getElementById('icone-lixeira').content.firstElementChild;
  const chave = (b) => `${b.dataset.item}|${b.dataset.tamanho ?? ''}`;
  const porChave = new Map(botoes.map((b) => [chave(b), b]));

  // chave → { nome, tipo, preco, arte, vb, qtd }; a ordem de inserção é a ordem do pedido
  const sacola = new Map();
  let fechadoAgora = '';
  let chavesAntes = new Set();   // só o item que acabou de entrar ganha a animação de entrada

  const baseDoBotao = (b) => ({
    nome: b.dataset.tamanho ? `${b.dataset.item} ${b.dataset.tamanho}` : b.dataset.item,
    tipo: b.dataset.tipo ?? 'item', preco: precoDoBotao(b), arte: b.dataset.arte, vb: b.dataset.vb,
  });
  const totalItens = () => [...sacola.values()].reduce((s, i) => s + i.qtd, 0);
  const totalValor = () => [...sacola.values()].reduce((s, i) => s + i.qtd * i.preco, 0);
  const pagamento = () => painel.querySelector('input[name="pagamento"]:checked')?.value ?? '';

  function restaurar() {
    const dados = guardado.ler();
    sacola.clear();
    // item que saiu do cardápio não volta; preço e nome vêm do cardápio de agora
    for (const [k, qtd] of dados?.itens ?? []) {
      const b = porChave.get(k);
      if (b && qtd > 0) sacola.set(k, { ...baseDoBotao(b), qtd: Math.min(99, Math.floor(qtd)) });
    }
    el.endereco.value = dados?.endereco ?? '';
    el.observacao.value = dados?.observacao ?? '';
    const pag = painel.querySelector(`input[name="pagamento"][value="${CSS.escape(dados?.pagamento ?? '')}"]`);
    if (pag) pag.checked = true;
  }

  function salvar() {
    if (!sacola.size && !el.endereco.value && !el.observacao.value) { guardado.apagar(); return; }
    guardado.gravar({
      itens: [...sacola].map(([k, i]) => [k, i.qtd]),
      endereco: el.endereco.value, observacao: el.observacao.value, pagamento: pagamento(),
    });
  }

  function alterar(k, delta) {
    const atual = sacola.get(k) ?? { ...baseDoBotao(porChave.get(k)), qtd: 0 };
    atual.qtd = Math.min(99, atual.qtd + delta);
    if (atual.qtd <= 0) sacola.delete(k); else sacola.set(k, atual);
    atualizar();
  }

  function miniatura(item) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'pm-item-arte');
    svg.setAttribute('viewBox', item.vb);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', `#${item.arte}`);
    svg.append(use);
    return svg;
  }

  function linha(k, item) {
    const li = document.createElement('li');
    li.className = chavesAntes.has(k) ? 'pm-item' : 'pm-item novo';
    const texto = document.createElement('span');
    texto.className = 'pm-item-texto';
    texto.append(
      Object.assign(document.createElement('strong'), { textContent: item.nome }),
      Object.assign(document.createElement('small'), { textContent: `${reais(item.preco)} cada` }),
    );
    const passo = document.createElement('span');
    passo.className = 'passo-qtd';
    const botao = (rotulo, aria, delta) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: rotulo });
      b.setAttribute('aria-label', aria);
      b.addEventListener('click', () => alterar(k, delta));
      return b;
    };
    passo.append(
      botao('−', `Tirar um: ${item.nome}`, -1),
      Object.assign(document.createElement('span'), { textContent: String(item.qtd) }),
      botao('+', `Pôr mais um: ${item.nome}`, 1),
    );
    const preco = Object.assign(document.createElement('span'), { className: 'pm-item-preco', textContent: reais(item.preco * item.qtd) });
    // excluir tira o item inteiro, seja qual for a quantidade
    const excluir = document.createElement('button');
    excluir.type = 'button';
    excluir.className = 'pm-excluir';
    excluir.append(lixeira.cloneNode(true), document.createTextNode('Excluir'));
    excluir.setAttribute('aria-label', `Excluir do pedido: ${item.nome}`);
    excluir.addEventListener('click', () => {
      sacola.delete(k);
      atualizar();
      el.anuncio.textContent = `${item.nome} saiu do pedido.`;
    });
    li.append(miniatura(item), texto, passo, preco, excluir);
    return li;
  }

  function atualizar({ gravar = true } = {}) {
    const n = totalItens();
    const total = totalValor();

    // botão do menu: quantidade e total aparecem ao lado do ícone
    el.pedidoMenu.hidden = n === 0;
    el.qtd.textContent = String(n);
    el.totalMenu.textContent = reais(total);
    el.menu.classList.toggle('com-itens', n > 0);
    el.menu.setAttribute('aria-label', n ? `Menu. Pedido com ${n} ${n === 1 ? 'item' : 'itens'}, ${reais(total)}` : 'Menu');

    el.itens.replaceChildren(...[...sacola].map(([k, item]) => linha(k, item)));
    chavesAntes = new Set(sacola.keys());
    el.vazia.hidden = n > 0;
    el.entrega.hidden = n === 0;
    el.rodape.hidden = n === 0;
    el.limpar.hidden = n === 0;
    el.total.textContent = reais(total);

    el.aviso.textContent = [AVISO_TAXA, fechadoAgora].filter(Boolean).join(' ');
    el.enviar.href = linkWhatsApp(mensagemPedido({
      itens: [...sacola.values()], endereco: el.endereco.value, pagamento: pagamento(), observacao: el.observacao.value,
    }));
    if (gravar) salvar();
  }

  // o cardápio não guarda número: a quantidade fica só no pedido, onde dá para tirar e pôr.
  // No botão, só um "adicionado" rápido (o + vira ✓) confirma o toque.
  for (const b of botoes) {
    b.setAttribute('aria-label', `${b.dataset.item}${b.dataset.tamanho ? ` ${b.dataset.tamanho}` : ''}, ${b.querySelector('.opcao-preco').textContent}. Pôr no pedido`);
    let volta = 0;
    b.addEventListener('click', () => {
      b.classList.add('adicionou');
      clearTimeout(volta);
      volta = setTimeout(() => b.classList.remove('adicionou'), 1100);
      alterar(chave(b), 1);
      const nome = baseDoBotao(b).nome;
      el.anuncio.textContent = `${nome} no pedido. ${totalItens()} ${totalItens() === 1 ? 'item' : 'itens'}, ${reais(totalValor())}.`;
      // pulso no botão do menu para mostrar onde o item foi parar
      el.menu.classList.remove('pulsou');
      void el.menu.offsetWidth;
      el.menu.classList.add('pulsou');
    });
  }

  // "Limpar" pede um segundo toque: apagar o pedido inteiro sem querer custaria caro
  let limparArmado = 0;
  el.limpar.addEventListener('click', () => {
    if (!limparArmado) {
      el.limpar.textContent = 'Toque de novo para limpar';
      el.limpar.classList.add('armado');
      limparArmado = setTimeout(() => { limparArmado = 0; el.limpar.textContent = 'Limpar'; el.limpar.classList.remove('armado'); }, 3000);
      return;
    }
    clearTimeout(limparArmado);
    limparArmado = 0;
    el.limpar.textContent = 'Limpar';
    el.limpar.classList.remove('armado');
    sacola.clear();
    atualizar();
    el.anuncio.textContent = 'Pedido limpo.';
  });

  painel.addEventListener('input', () => atualizar());
  painel.addEventListener('change', () => atualizar());
  el.enviar.addEventListener('click', (e) => { if (!totalItens()) e.preventDefault(); });

  // outra aba mudou o pedido: esta acompanha
  addEventListener('storage', (e) => { if (e.key === CHAVE) { restaurar(); atualizar({ gravar: false }); } });

  document.addEventListener('horario', (e) => {
    // o horário já aparece no topo do painel: aqui, só o que muda para quem envia
    fechadoAgora = e.detail.aberto ? '' : 'Estamos fechados agora: pode enviar, respondemos quando abrirmos.';
    atualizar({ gravar: false });
  });

  restaurar();
  chavesAntes = new Set(sacola.keys());   // o pedido guardado já aparece pronto, sem animar
  atualizar({ gravar: false });
}

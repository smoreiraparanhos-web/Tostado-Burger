// Sacola do pedido (copie para js/sacola.js e importe em main.js): o cliente toca nos tamanhos do cardápio, revisa e envia pelo WhatsApp.
// Fica só na memória desta página: não usa cookie nem banco, e nada é enviado ao site.
// O preço vem do texto do próprio botão do cardápio, a única fonte dos preços.

import { linkWhatsApp, mensagemPedido, reais } from './whatsapp.js?v=1';

const $ = (id) => document.getElementById(id);
// "R$ 49" → 49 · "R$ 7,50" → 7.5
const precoDoBotao = (botao) => Number(botao.querySelector('.opcao-preco').textContent.replace(/[^\d,]/g, '').replace(',', '.'));

export function iniciarSacola() {
  const botoes = [...document.querySelectorAll('.opcao[data-item]')];
  const barra = $('sacola-barra');
  const dialogo = $('sacola');
  if (!botoes.length || !barra || !dialogo) return;

  const el = {
    qtd: $('sacola-qtd'), totalBarra: $('sacola-total-barra'), abrir: $('sacola-abrir'), fechar: $('sacola-fechar'),
    itens: $('sacola-itens'), vazia: $('sacola-vazia'), total: $('sacola-total'), enviar: $('sacola-enviar'),
    endereco: $('endereco'), campoEndereco: $('campo-endereco'), observacao: $('observacao'),
    aviso: $('sacola-aviso'), anuncio: $('sacola-anuncio'),
  };
  const AVISO_TAXA = el.aviso.textContent;
  // chave "Margherita|grande" → { nome, tipo, preco, qtd }; a ordem de inserção é a ordem do pedido
  const sacola = new Map();
  let fechadoAgora = '';

  const chave = (b) => `${b.dataset.item}|${b.dataset.tamanho ?? ''}`;
  const totalItens = () => [...sacola.values()].reduce((s, i) => s + i.qtd, 0);
  const totalValor = () => [...sacola.values()].reduce((s, i) => s + i.qtd * i.preco, 0);
  const valor = (nome) => dialogo.querySelector(`input[name="${nome}"]:checked`)?.value ?? '';

  function alterar(k, delta, base) {
    const atual = sacola.get(k) ?? { ...base, qtd: 0 };
    atual.qtd += delta;
    if (atual.qtd <= 0) sacola.delete(k); else sacola.set(k, atual);
    atualizar();
  }

  function linhaDaSacola(k, item) {
    const li = document.createElement('li');
    li.className = 'sacola-item';
    const nome = Object.assign(document.createElement('span'), { className: 'sacola-item-nome', textContent: item.nome });
    const preco = Object.assign(document.createElement('span'), { className: 'sacola-item-preco', textContent: reais(item.preco * item.qtd) });
    const passo = document.createElement('span');
    passo.className = 'passo-qtd';
    const menos = Object.assign(document.createElement('button'), { type: 'button', textContent: '−' });
    menos.setAttribute('aria-label', `Tirar uma ${item.nome}`);
    menos.addEventListener('click', () => alterar(k, -1));
    const num = Object.assign(document.createElement('span'), { textContent: String(item.qtd) });
    const mais = Object.assign(document.createElement('button'), { type: 'button', textContent: '+' });
    mais.setAttribute('aria-label', `Pôr mais uma ${item.nome}`);
    mais.addEventListener('click', () => alterar(k, 1));
    passo.append(menos, num, mais);
    li.append(nome, passo, preco);
    return li;
  }

  function atualizar() {
    const n = totalItens();
    const total = totalValor();
    el.qtd.textContent = String(n);
    el.totalBarra.textContent = reais(total);
    el.total.textContent = reais(total);
    barra.hidden = n === 0;

    // quantidade de cada tamanho aparece no próprio botão do cardápio
    for (const b of botoes) {
      const q = sacola.get(chave(b))?.qtd ?? 0;
      if (q) b.dataset.qtd = String(q); else delete b.dataset.qtd;
      b.setAttribute('aria-label', `${b.dataset.item}${b.dataset.tamanho ? ` ${b.dataset.tamanho}` : ''}, ${b.querySelector('.opcao-preco').textContent}${q ? `, ${q} na sacola` : ''}. Pôr na sacola`);
    }

    el.itens.replaceChildren(...[...sacola].map(([k, item]) => linhaDaSacola(k, item)));
    el.vazia.hidden = n > 0;

    const modo = valor('modo');
    el.campoEndereco.hidden = modo !== 'entrega';
    el.aviso.textContent = [modo === 'entrega' ? AVISO_TAXA : '', fechadoAgora].filter(Boolean).join(' ');
    el.aviso.hidden = !el.aviso.textContent;

    el.enviar.href = linkWhatsApp(mensagemPedido({
      itens: [...sacola.values()], modo, endereco: el.endereco.value,
      pagamento: valor('pagamento'), observacao: el.observacao.value,
    }));
    el.enviar.setAttribute('aria-disabled', String(n === 0));
  }

  for (const b of botoes) {
    b.addEventListener('click', () => {
      const nome = b.dataset.tamanho ? `${b.dataset.item} ${b.dataset.tamanho}` : b.dataset.item;
      alterar(chave(b), 1, { nome, tipo: b.dataset.tipo ?? 'item', preco: precoDoBotao(b) });
      el.anuncio.textContent = `${nome} na sacola. ${totalItens()} ${totalItens() === 1 ? 'item' : 'itens'}, ${reais(totalValor())}.`;
      // pulso na barra para mostrar onde o item foi parar
      barra.classList.remove('pulsou');
      void barra.offsetWidth;
      barra.classList.add('pulsou');
    });
  }

  el.abrir.addEventListener('click', () => dialogo.showModal());
  el.fechar.addEventListener('click', () => dialogo.close());
  // tocar fora do painel fecha
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('input', atualizar);
  dialogo.addEventListener('change', atualizar);
  el.enviar.addEventListener('click', (e) => { if (!totalItens()) e.preventDefault(); });

  document.addEventListener('horario', (e) => {
    fechadoAgora = e.detail.aberto ? '' : `${e.detail.texto.replace('Fechado agora · ', 'Estamos fechados; ')}. Pode enviar: respondemos quando abrirmos.`;
    atualizar();
  });

  atualizar();
}

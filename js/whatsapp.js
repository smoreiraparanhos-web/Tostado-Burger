// Pedido pelo WhatsApp (restaurante, lanchonete, loja com carrinho): um único ponto monta a
// mensagem e os links do site. Use junto com sacola.js. Para agendamento, use ../whatsapp.js.
// Sem JavaScript, o href escrito no HTML (https://wa.me/<número>) continua abrindo a conversa.

// ===== CONFIGURE AQUI =====
// Número comercial, só dígitos: 55 + DDD + número.
// Num site de demonstração use 5500000000000: o DDD 00 não existe e nenhum teste chega a ninguém.
// DEMONSTRAÇÃO: o DDD 00 não existe, de propósito.
export const NUMERO_WHATSAPP = '5500000000000';
const ABERTURA = 'Olá! 👋 Vim pelo site e quero fazer um pedido.';
const ABERTURA_SEM_ITENS = 'Olá! 👋 Vim pelo site e quero fazer um pedido. Pode me ajudar?';
// Ícone de cada linha, pelo data-tipo do botão do cardápio (sem data-tipo: 'item').
// 🍕 pizzaria, 🍔 lanchonete, 🍣 japonês, 🍰 doceria, 🛍️ loja...
const ICONES = { item: '🍔', acompanhamento: '🍟', sobremesa: '🍦', bebida: '🥤' };
const PERGUNTA_ENTREGA = 'Qual o valor da entrega e o tempo de espera?';
const PERGUNTA_RETIRADA = 'Em quanto tempo fica pronto?';
// ==========================

const LIMITE = 120;
const limpar = (texto) => String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, LIMITE);
export const reais = (n) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

// Um ícone e uma informação por linha; cada linha só entra se tiver valor.
// Sem *negrito*: na caixa de texto, antes de enviar, o WhatsApp mostra os asteriscos crus.
//   Olá! 👋 Vim pelo site e quero fazer um pedido.
//
//   🍕 1x Margherita grande · R$ 62
//   🥤 2x Refrigerante lata · R$ 14
//
//   💰 Total dos itens: R$ 76
//   🛵 Entrega: Rua X, 45, Vila Aurora
//   💳 Pagamento: Pix
//   📝 Observação: sem cebola
//
//   Qual o valor da entrega e o tempo de espera?
export function mensagemPedido({ itens = [], modo = 'entrega', endereco = '', pagamento = '', observacao = '' } = {}) {
  if (!itens.length) return ABERTURA_SEM_ITENS;
  const linhas = itens.map((i) => `${ICONES[i.tipo] ?? ICONES.item} ${i.qtd}x ${limpar(i.nome)} · ${reais(i.preco * i.qtd)}`);
  const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  const entrega = modo === 'retirada'
    ? '🏃 Retirada no balcão'
    : `🛵 Entrega: ${limpar(endereco) || 'endereço a combinar'}`;
  const detalhes = [
    `💰 Total dos itens: ${reais(total)}`,
    entrega,
    limpar(pagamento) && `💳 Pagamento: ${limpar(pagamento)}`,
    limpar(observacao) && `📝 Observação: ${limpar(observacao)}`,
  ].filter(Boolean);
  const pergunta = modo === 'retirada' ? PERGUNTA_RETIRADA : PERGUNTA_ENTREGA;
  return `${ABERTURA}\n\n${linhas.join('\n')}\n\n${detalhes.join('\n')}\n\n${pergunta}`;
}

// Link direto para api.whatsapp.com: o wa.me redireciona para lá e, em alguns aparelhos,
// estraga os emojis no caminho. encodeURIComponent cuida de acentos, quebras de linha, & ? #.
export function linkWhatsApp(texto) {
  if (!/^\d{12,13}$/.test(NUMERO_WHATSAPP)) throw new Error('Número do WhatsApp inválido.');
  return `https://api.whatsapp.com/send?phone=${NUMERO_WHATSAPP}&text=${encodeURIComponent(texto)}`;
}

// links gerais (topo, abertura): abrem a conversa com a saudação
export function prepararLinksGerais(raiz = document) {
  for (const link of raiz.querySelectorAll('a[data-pedido]')) link.href = linkWhatsApp(ABERTURA_SEM_ITENS);
}

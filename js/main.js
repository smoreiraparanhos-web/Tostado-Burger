// Ponto de entrada: cada módulo cuida de uma parte da página.
import { prepararLinksGerais } from './whatsapp.js?v=10';
import { iniciarSacola } from './sacola.js?v=10';
import { iniciarHorario } from './horario.js?v=10';
import { iniciarMenu, iniciarPausaForaDaTela, iniciarVooParaSacola, iniciarCardapio } from './interacoes.js?v=10';
import { iniciarVitrine } from './vitrine.js?v=10';

// Confirma ao script do <head> que os módulos carregaram. Sem isso, em 3 s ele tira a marca .js.
document.documentElement.dataset.modulos = 'ok';

// Os links do WhatsApp vêm primeiro: são a função principal da página.
prepararLinksGerais();

// a sacola antes do horário: ela escuta o evento 'horario' que o horário dispara
for (const iniciar of [iniciarSacola, iniciarHorario, iniciarMenu, iniciarPausaForaDaTela, iniciarVooParaSacola, iniciarCardapio, iniciarVitrine]) {
  // um erro num módulo não pode derrubar o resto da página
  try { iniciar(); } catch (erro) { console.error(erro); }
}

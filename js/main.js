// Ponto de entrada: cada módulo cuida de uma parte da página.
import { prepararLinksGerais } from './whatsapp.js?v=1';
import { iniciarSacola } from './sacola.js?v=1';
import { iniciarHorario } from './horario.js?v=1';

// Confirma ao script do <head> que os módulos carregaram. Sem isso, em 3 s ele mostra todo o
// conteúdo sem animação, para nada ficar escondido se o JavaScript falhar.
document.documentElement.dataset.modulos = 'ok';

// Os links do WhatsApp vêm primeiro: são a função principal da página.
prepararLinksGerais();

// a sacola antes do horário: ela escuta o evento 'horario' que o horário dispara
for (const iniciar of [iniciarSacola, iniciarHorario]) {
  // um erro num módulo não pode derrubar o resto da página
  try { iniciar(); } catch (erro) { console.error(erro); }
}

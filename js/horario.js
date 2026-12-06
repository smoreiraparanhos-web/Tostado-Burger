// Horário de funcionamento no fuso de Brasília, seja qual for o fuso de quem visita.
// Precisa bater com a tabela de horários (painel do menu), o rodapé e o JSON-LD do <head>.
// Preenche todo .status[id] com "Aberto agora, até 23h30" / "Fechado agora · abre amanhã às 18h",
// marca a linha de hoje em .horas tr[data-semana="2,3,4"] e avisa os outros módulos com o
// evento 'horario' (a sacola usa para avisar que a loja está fechada).

const FUSO = 'America/Sao_Paulo';
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// ===== CONFIGURE AQUI =====
// Índice 0 = domingo. Minutos desde a meia-noite; null = fechado.
const h = (hora, min = 0) => hora * 60 + min;
const SEMANA = [
  { abre: h(18), fecha: h(23) },     // domingo
  null,                              // segunda
  null,                              // terça
  { abre: h(18), fecha: h(23) },     // quarta
  { abre: h(18), fecha: h(23) },     // quinta
  { abre: h(18), fecha: h(23, 30) }, // sexta
  { abre: h(18), fecha: h(23, 30) }, // sábado
];
// Fecha depois da meia-noite? Use fecha até h(24); para 1h da manhã, divida em dois dias.
// ==========================

const hh = (min) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;

function agoraEmBrasilia() {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const semana = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(partes.weekday);
  return { semana, minuto: Number(partes.hour) * 60 + Number(partes.minute) };
}

// { aberto, texto }: "Aberto agora, até 23h30" ou "Fechado agora · abre hoje às 18h"
export function situacao() {
  const { semana, minuto } = agoraEmBrasilia();
  const hoje = SEMANA[semana];
  if (hoje && minuto >= hoje.abre && minuto < hoje.fecha) return { aberto: true, texto: `Aberto agora, até ${hh(hoje.fecha)}` };
  for (let n = 0; n < 8; n++) {
    const dia = (semana + n) % 7;
    const h = SEMANA[dia];
    if (!h || (n === 0 && minuto >= h.abre)) continue;
    const quando = n === 0 ? 'hoje' : n === 1 ? 'amanhã' : DIAS[dia];
    return { aberto: false, texto: `Fechado agora · abre ${quando} às ${hh(h.abre)}` };
  }
  return { aberto: false, texto: 'Fechado agora' };
}

export function iniciarHorario() {
  const atualizar = () => {
    const s = situacao();
    for (const el of document.querySelectorAll('.status[id]')) {
      el.textContent = s.texto;
      el.classList.toggle('aberto', s.aberto);
      el.classList.toggle('fechado', !s.aberto);
    }
    const { semana } = agoraEmBrasilia();
    for (const tr of document.querySelectorAll('.horas tr[data-semana]')) {
      tr.classList.toggle('hoje', tr.dataset.semana.split(',').includes(String(semana)));
    }
    document.dispatchEvent(new CustomEvent('horario', { detail: s }));
  };
  atualizar();
  setInterval(atualizar, 60000);
}

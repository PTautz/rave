const HELP_CONTENT = {
  scenario_name: {
    title: 'Nome do cenário',
    body: 'É só o nome deste caso no relatório. Não muda a conta, mas ajuda você a não confundir cenários.'
  },
  country: {
    title: 'País e moeda',
    body: 'Define a moeda exibida e o multiplicador padrão de custo trabalhista quando o vínculo é CLT.'
  },
  'mode-rapido': {
    title: 'Modo rápido',
    body: 'Mostra apenas o essencial para uma leitura inicial do cenário.'
  },
  'mode-padrao': {
    title: 'Modo padrão',
    body: 'Abre mais campos para lidar com incerteza e revisão humana de forma mais realista.'
  },
  'mode-avancado': {
    title: 'Modo avançado',
    body: 'Exibe parâmetros operacionais técnicos, como fila de revisão e capacidade do time.'
  },
  'severity-s1': {
    title: 'Severidade S1',
    body: 'Erro de baixo impacto e normalmente fácil de corrigir.'
  },
  'severity-s2': {
    title: 'Severidade S2',
    body: 'Impacto moderado. Ainda pode automatizar, mas o acompanhamento fica mais importante.'
  },
  'severity-s3': {
    title: 'Severidade S3',
    body: 'Impacto alto. O fluxo pede revisão humana obrigatória.'
  },
  'severity-s4': {
    title: 'Severidade S4',
    body: 'Risco irreversível, legal ou de vida. O sistema retorna veto para autonomia plena.'
  },
  'worker-employee': {
    title: 'CLT ou empregado',
    body: 'O modelo aplica encargos trabalhistas sobre o salário bruto anual.'
  },
  'worker-contractor': {
    title: 'Terceiro ou contractor',
    body: 'Entra como custo direto, sem os encargos de CLT no cálculo.'
  },
  'worker-pj': {
    title: 'PJ ou freelancer',
    body: 'Também entra como custo direto, sem encargos trabalhistas de CLT.'
  },
  salary_annual_p50: {
    title: 'Salário anual central',
    body: 'Seu melhor palpite para o custo humano anual hoje.'
  },
  minutes_per_task: {
    title: 'Minutos por tarefa',
    body: 'Quanto tempo uma pessoa leva, em média, para concluir uma tarefa inteira.'
  },
  agent_cost_p50: {
    title: 'Custo do agente',
    body: 'Quanto custa rodar a automação uma vez, na sua melhor estimativa.'
  },
  agent_source: {
    title: 'Fonte do dado',
    body: 'Mostra se esse número veio de medição real, estimativa ou ainda é desconhecido.'
  },
  errors_observed: {
    title: 'Erros observados',
    body: 'Quantos erros reais você viu no piloto ou no teste.'
  },
  sample_size: {
    title: 'Tamanho da amostra',
    body: 'Quantos casos foram testados no total. Isso muda a confiança da taxa de erro.'
  },
  failure_loss_p50: {
    title: 'Custo de falha',
    body: 'Quanto custa, na sua melhor estimativa, quando o agente erra.'
  },
  reversibility_p50: {
    title: 'Reversibilidade',
    body: 'Quanto do dano de um erro pode ser corrigido depois.'
  },
  monthly_volume: {
    title: 'Volume mensal',
    body: 'Quantas tarefas esse processo gera por mês.'
  },
  pct_requiring_review_p50: {
    title: 'Percentual com revisão',
    body: 'Qual fatia das tarefas ainda precisa de uma pessoa revisando depois.'
  },
  review_minutes_per_task: {
    title: 'Minutos de revisão',
    body: 'Quanto tempo a revisão humana leva quando ela acontece.'
  },
  review_capacity_monthly: {
    title: 'Capacidade de revisão',
    body: 'Quantas tarefas o time consegue revisar sem formar fila.'
  },
  waiting_cost_per_task: {
    title: 'Custo de espera',
    body: 'Quanto custa deixar um caso parado aguardando revisão.'
  },
  erlang_arrival_rate: {
    title: 'Chegadas por hora',
    body: 'Quantas tarefas entram na fila de revisão a cada hora.'
  },
  erlang_service_rate: {
    title: 'Atendimento por hora',
    body: 'Quantos casos cada revisor consegue fechar por hora.'
  },
  erlang_n_servers: {
    title: 'Número de revisores',
    body: 'Quantas pessoas atendem a fila ao mesmo tempo.'
  }
};

function getTooltipElements(root) {
  return {
    tooltip: root.getElementById('context-tooltip'),
    title: root.getElementById('context-tooltip-title'),
    body: root.getElementById('context-tooltip-body')
  };
}

function positionTooltip(root, target) {
  const { tooltip } = getTooltipElements(root);
  if (!tooltip) {
    return;
  }

  const spacing = 12;
  const rect = target.getBoundingClientRect();
  const tooltipWidth = tooltip.offsetWidth || 260;
  const tooltipHeight = tooltip.offsetHeight || 80;

  let left = rect.left + rect.width / 2 - tooltipWidth / 2;
  let top = rect.bottom + spacing;

  if (top + tooltipHeight > window.innerHeight - 12) {
    top = rect.top - tooltipHeight - spacing;
  }

  if (top < 12) {
    top = Math.max(12, Math.min(rect.top, window.innerHeight - tooltipHeight - 12));
  }

  left = Math.max(12, Math.min(left, window.innerWidth - tooltipWidth - 12));

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function showTooltip(root, target, key) {
  const content = HELP_CONTENT[key];
  const { tooltip, title, body } = getTooltipElements(root);
  if (!content || !tooltip || !title || !body) {
    return;
  }

  title.textContent = content.title;
  body.textContent = content.body;
  tooltip.classList.add('visible');
  tooltip.setAttribute('aria-hidden', 'false');
  positionTooltip(root, target);
}

function hideTooltip(root) {
  const { tooltip } = getTooltipElements(root);
  if (!tooltip) {
    return;
  }

  tooltip.classList.remove('visible');
  tooltip.setAttribute('aria-hidden', 'true');
}

function bindTooltipEvents(root, hoverTarget, anchorTarget, focusTarget, key) {
  hoverTarget.addEventListener('mouseenter', () => {
    showTooltip(root, anchorTarget, key);
  });

  hoverTarget.addEventListener('mouseleave', (event) => {
    if (event.relatedTarget instanceof Node && hoverTarget.contains(event.relatedTarget)) {
      return;
    }

    hideTooltip(root);
  });

  focusTarget.addEventListener('focus', () => {
    showTooltip(root, anchorTarget, key);
  });

  focusTarget.addEventListener('click', () => {
    showTooltip(root, anchorTarget, key);
  });

  focusTarget.addEventListener('blur', () => {
    hideTooltip(root);
  });
}

export function initializeContextHelp(root) {
  root.querySelectorAll('[data-help-key]').forEach((element) => {
    const key = element.getAttribute('data-help-key');
    if (!key || !HELP_CONTENT[key]) {
      return;
    }

    const fieldContainer = element.closest('.field');
    const hoverTarget = fieldContainer ?? element;
    const anchorTarget = fieldContainer ?? element;
    bindTooltipEvents(root, hoverTarget, anchorTarget, element, key);
  });

  window.addEventListener('scroll', () => {
    hideTooltip(root);
  });
}

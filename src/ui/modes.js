const MODE_DESCRIPTIONS = {
  rapido: 'PM, gestor, analista de negócio - 8 campos com defaults inteligentes',
  padrao: 'Engenheiro, coordenador, analista sênior - faixas de incerteza p10/p90',
  avancado: 'Data/ML Engineer, SRE, Arquitetura - Erlang C, entropia de Shannon'
};

const MODE_THEME_LABELS = {
  rapido: 'Rápido',
  padrao: 'Padrão',
  avancado: 'Avançado'
};

const MODE_FEEDBACK = {
  rapido: {
    label: 'Modo rápido',
    text: 'Você está vendo só os campos essenciais para uma leitura inicial.'
  },
  padrao: {
    label: 'Modo padrão',
    text: 'Agora a interface libera campos extras de incerteza e revisão para uma análise mais completa.'
  },
  avancado: {
    label: 'Modo avançado',
    text: 'Agora a interface exibe parâmetros operacionais técnicos, como fila e capacidade de revisão.'
  }
};

/**
 * Applies the selected mode to the UI.
 *
 * @param {Document} root
 * @param {{ mode: string }} state
 * @param {'rapido' | 'padrao' | 'avancado'} mode
 */
export function applyMode(root, state, mode) {
  state.mode = mode;
  root.body?.setAttribute('data-mode', mode);

  root.querySelectorAll('.mode-btn').forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  const description = root.getElementById('mode-desc');
  if (description) {
    description.textContent = MODE_DESCRIPTIONS[mode];
  }

  const feedback = MODE_FEEDBACK[mode];
  const feedbackLabel = root.getElementById('mode-feedback-label');
  const feedbackText = root.getElementById('mode-feedback-text');
  if (feedbackLabel && feedbackText && feedback) {
    feedbackLabel.textContent = feedback.label;
    feedbackText.textContent = feedback.text;
  }

  const resultModeTag = root.getElementById('result-mode-tag');
  if (resultModeTag) {
    resultModeTag.textContent = MODE_THEME_LABELS[mode];
  }

  root.querySelectorAll('.standard-section').forEach((element) => {
    element.classList.toggle('visible', mode !== 'rapido');
  });

  root.querySelectorAll('.advanced-section').forEach((element) => {
    element.classList.toggle('visible', mode === 'avancado');
  });
}

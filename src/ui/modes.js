const MODE_DESCRIPTIONS = {
  rapido: 'PM, gestor, analista de negocio - 8 campos com defaults inteligentes',
  padrao: 'Engenheiro, coordenador, analista senior - faixas de incerteza p10/p90',
  avancado: 'Data/ML Engineer, SRE, Arquitetura - Erlang C, entropia de Shannon'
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

  root.querySelectorAll('.mode-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === mode);
  });

  const description = root.getElementById('mode-desc');
  if (description) {
    description.textContent = MODE_DESCRIPTIONS[mode];
  }

  root.querySelectorAll('.standard-section').forEach((element) => {
    element.classList.toggle('visible', mode !== 'rapido');
  });

  root.querySelectorAll('.advanced-section').forEach((element) => {
    element.classList.toggle('visible', mode === 'avancado');
  });
}

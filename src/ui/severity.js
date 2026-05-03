const SEVERITY_FEEDBACK = {
  S1: {
    title: 'Severidade S1 ativa',
    text: 'Baixo impacto: o principal foco ainda é custo e eficiência, com pouco risco residual.'
  },
  S2: {
    title: 'Severidade S2 ativa',
    text: 'Impacto moderado: a automação continua possível, mas acompanhamento e revisão ganham mais peso.'
  },
  S3: {
    title: 'Severidade S3 ativa',
    text: 'Alto impacto: o cálculo continua, mas a recomendação precisa incluir revisão humana obrigatória.'
  },
  S4: {
    title: 'Severidade S4 ativa',
    text: 'Veto de autonomia: mesmo com boa economia, o sistema deve bloquear automação autônoma plena.'
  }
};

/**
 * Updates the active severity card.
 *
 * @param {Document} root
 * @param {{ severity: string }} state
 * @param {'S1' | 'S2' | 'S3' | 'S4'} severity
 */
export function applySeverity(root, state, severity) {
  state.severity = severity;

  root.querySelectorAll('.sev-card').forEach((card) => {
    const isActive = card.classList.contains(severity.toLowerCase());
    card.classList.toggle('active', isActive);
    card.setAttribute('aria-checked', isActive ? 'true' : 'false');
    card.setAttribute('tabindex', isActive ? '0' : '-1');
  });

  const feedback = root.getElementById('severity-feedback');
  const title = root.getElementById('severity-feedback-title');
  const text = root.getElementById('severity-feedback-text');
  const content = SEVERITY_FEEDBACK[severity];

  if (feedback && title && text && content) {
    feedback.className = `severity-feedback ${severity.toLowerCase()}`;
    title.textContent = content.title;
    text.textContent = content.text;
  }
}

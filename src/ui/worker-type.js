const WORKER_NOTES = {
  employee: {
    icon: 'Aviso',
    title: 'Salário bruto anual',
    hint: 'BRL/ano - estimativa central. Com encargos CLT, custo real ≈ 2x esse valor.',
    message:
      'Encargos aplicados (BR: x2.0 - FGTS, 13º, férias, INSS). Informe apenas o salário bruto.'
  },
  contractor: {
    icon: 'OK',
    title: 'Valor do contrato anual',
    hint: 'BRL/ano - custo direto contratado. Sem encargos. Multiplicador = 1.0.',
    message:
      'Terceiro: sem encargos trabalhistas. Multiplicador = 1.0. Informe o valor do contrato anual.'
  },
  pj: {
    icon: 'OK',
    title: 'Valor faturado anual (PJ)',
    hint: 'BRL/ano - faturamento anual da PJ. Sem encargos trabalhistas.',
    message:
      'PJ/Freelancer: sem encargos. Multiplicador = 1.0. Informe o valor faturado anual.'
  },
  freelancer: {
    icon: 'OK',
    title: 'Valor faturado anual (PJ)',
    hint: 'BRL/ano - faturamento anual da PJ. Sem encargos trabalhistas.',
    message:
      'PJ/Freelancer: sem encargos. Multiplicador = 1.0. Informe o valor faturado anual.'
  }
};

/**
 * Updates the worker type selection and helper copy.
 *
 * @param {Document} root
 * @param {{ workerType: string }} state
 * @param {'employee' | 'contractor' | 'pj' | 'freelancer'} workerType
 */
export function applyWorkerType(root, state, workerType) {
  state.workerType = workerType;

  root.querySelectorAll('.worker-btn').forEach((button) => {
    const isActive = button.classList.contains(workerType);
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  const noteData = WORKER_NOTES[workerType] ?? WORKER_NOTES.employee;
  const note = root.getElementById('worker-note');
  const salaryLabel = root.getElementById('salary-label');
  const salaryHint = root.getElementById('salary-hint');

  if (note) {
    note.className = `worker-note ${workerType}`;
    note.replaceChildren();
    const icon = root.createElement('span');
    icon.textContent = noteData.icon;
    const message = root.createElement('span');
    message.textContent = noteData.message;
    note.append(icon, message);
  }

  if (salaryLabel) {
    salaryLabel.textContent = noteData.title;
  }

  if (salaryHint) {
    salaryHint.textContent = noteData.hint;
  }
}

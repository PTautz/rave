export const DEFAULT_FORM_VALUES = Object.freeze({
  scenario_name: 'Triagem de chamados de suporte',
  country: 'BR',
  salary_annual_p50: 60000,
  salary_annual_p10: 54000,
  salary_annual_p90: 72000,
  minutes_per_task: 10,
  agent_cost_p50: 1.5,
  agent_cost_p10: 0.8,
  agent_cost_p90: 3,
  agent_source: 'estimated',
  errors_observed: 4,
  sample_size: 40,
  failure_loss_p10: 50,
  failure_loss_p50: 200,
  failure_loss_p90: 800,
  reversibility_p50: 0.7,
  monthly_volume: 5000,
  pct_requiring_review_p50: 0.2,
  review_minutes_per_task: 5,
  review_capacity_monthly: 1500,
  waiting_cost_per_task: 8,
  erlang_arrival_rate: 25,
  erlang_service_rate: 4,
  erlang_n_servers: 8
});

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clampNumber(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function clampMin(value, min) {
  return Math.max(value, min);
}

function clampIntegerMin(value, min) {
  return Math.max(min, Math.floor(value));
}

/**
 * @param {HTMLInputElement | HTMLSelectElement | null} element
 * @param {string | number} value
 */
function setElementValue(element, value) {
  if (!element) {
    return;
  }

  element.value = String(value);
}

/**
 * @param {Document} root
 */
export function applyFilledState(root) {
  root.querySelectorAll('input, select').forEach((element) => {
    const hasValue = element.value.trim() !== '';
    element.classList.toggle('has-value', hasValue);
  });
}

/**
 * @param {Document} root
 * @param {{ mode: string, severity: string, workerType: string, country: string }} state
 * @returns {object}
 */
export function readFormValues(root, state) {
  const readText = (id, fallback = '') => root.getElementById(id)?.value?.trim() || fallback;
  const readNumber = (id, fallback) => {
    const rawValue = root.getElementById(id)?.value;
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return fallback;
    }

    const parsed = Number.parseFloat(rawValue);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const reviewCapacity = readNumber(
    'review_capacity_monthly',
    DEFAULT_FORM_VALUES.review_capacity_monthly
  );
  const salary = clampMin(
    readNumber('salary_annual_p50', DEFAULT_FORM_VALUES.salary_annual_p50),
    0
  );
  const salaryP10 = clampMin(
    readNumber('salary_annual_p10', DEFAULT_FORM_VALUES.salary_annual_p10),
    0
  );
  const salaryP90 = clampMin(
    readNumber('salary_annual_p90', DEFAULT_FORM_VALUES.salary_annual_p90),
    0
  );
  const minutesPerTask = clampMin(
    readNumber('minutes_per_task', DEFAULT_FORM_VALUES.minutes_per_task),
    0.5
  );
  const agentCostDirect = clampMin(
    readNumber('agent_cost_p50', DEFAULT_FORM_VALUES.agent_cost_p50),
    0
  );
  const agentCostP10 = clampMin(
    readNumber('agent_cost_p10', DEFAULT_FORM_VALUES.agent_cost_p10),
    0
  );
  const agentCostP90 = clampMin(
    readNumber('agent_cost_p90', DEFAULT_FORM_VALUES.agent_cost_p90),
    0
  );
  const errorsObserved = clampIntegerMin(
    readNumber('errors_observed', DEFAULT_FORM_VALUES.errors_observed),
    0
  );
  const sampleSize = clampIntegerMin(
    readNumber('sample_size', DEFAULT_FORM_VALUES.sample_size),
    1
  );
  const failureLossP10 = clampMin(
    readNumber('failure_loss_p10', DEFAULT_FORM_VALUES.failure_loss_p10),
    0
  );
  const failureLoss = clampMin(
    readNumber('failure_loss_p50', DEFAULT_FORM_VALUES.failure_loss_p50),
    0
  );
  const failureLossP90 = clampMin(
    readNumber('failure_loss_p90', DEFAULT_FORM_VALUES.failure_loss_p90),
    0
  );
  const reversibility = clampNumber(
    readNumber('reversibility_p50', DEFAULT_FORM_VALUES.reversibility_p50),
    0,
    1
  );
  const monthlyVolume = clampIntegerMin(
    readNumber('monthly_volume', DEFAULT_FORM_VALUES.monthly_volume),
    1
  );
  const pctReview = clampNumber(
    readNumber('pct_requiring_review_p50', DEFAULT_FORM_VALUES.pct_requiring_review_p50),
    0,
    1
  );
  const reviewMinutesPerTask = clampMin(
    readNumber('review_minutes_per_task', DEFAULT_FORM_VALUES.review_minutes_per_task),
    0
  );
  const waitingCostPerTask = clampMin(
    readNumber('waiting_cost_per_task', DEFAULT_FORM_VALUES.waiting_cost_per_task),
    0
  );
  const erlangArrivalRate = clampMin(
    readNumber('erlang_arrival_rate', DEFAULT_FORM_VALUES.erlang_arrival_rate),
    0.1
  );
  const erlangServiceRate = clampMin(
    readNumber('erlang_service_rate', DEFAULT_FORM_VALUES.erlang_service_rate),
    0.1
  );

  return {
    scenarioName: readText('scenario_name', DEFAULT_FORM_VALUES.scenario_name),
    country: readText('country', state.country || DEFAULT_FORM_VALUES.country),
    salary,
    salaryP10,
    salaryP90,
    minutesPerTask,
    agentCostDirect,
    agentCostP10,
    agentCostP90,
    agentSource: readText('agent_source', DEFAULT_FORM_VALUES.agent_source),
    errorsObserved,
    sampleSize,
    failureLossP10,
    failureLoss,
    failureLossP90,
    reversibility,
    monthlyVolume,
    pctReview,
    reviewMinutesPerTask,
    reviewCapacityMonthly:
      state.mode === 'rapido' || reviewCapacity <= 0 ? null : clampMin(reviewCapacity, 0),
    waitingCostPerTask,
    erlangArrivalRate,
    erlangServiceRate,
    erlangServers: clampIntegerMin(
      readNumber('erlang_n_servers', DEFAULT_FORM_VALUES.erlang_n_servers),
      1
    ),
    workerType: state.workerType,
    severity: state.severity,
    mode: state.mode
  };
}

/**
 * @param {Document} root
 * @param {{ severity: string, workerType: string, country: string }} state
 * @param {{ applyMode: Function, applySeverity: Function, applyWorkerType: Function, recalculate: Function }} actions
 */
export function bindForm(root, state, actions) {
  root.querySelectorAll('.mode-btn').forEach((button) => {
    button.addEventListener('click', () => {
      actions.applyMode(root, state, button.dataset.mode);
      actions.recalculate();
    });
  });

  root.querySelectorAll('.sev-card').forEach((card) => {
    const severity = Array.from(card.classList).find((value) => /^s[1-4]$/.test(value));
    if (!severity) {
      return;
    }

    card.addEventListener('click', () => {
      actions.applySeverity(root, state, severity.toUpperCase());
      actions.recalculate();
    });
  });

  root.querySelectorAll('.worker-btn').forEach((button) => {
    const workerType = ['employee', 'contractor', 'pj', 'freelancer'].find((value) =>
      button.classList.contains(value)
    );

    if (!workerType) {
      return;
    }

    button.addEventListener('click', () => {
      actions.applyWorkerType(root, state, workerType);
      actions.recalculate();
    });
  });

  root.querySelectorAll('input, select').forEach((element) => {
    const eventName = element.tagName === 'SELECT' ? 'change' : 'input';
    element.addEventListener(eventName, () => {
      applyFilledState(root);
      state.country = root.getElementById('country')?.value || state.country;
      actions.recalculate();
    });
  });

  root.querySelector('.yaml-copy')?.addEventListener('click', () => {
    actions.copyYaml();
  });

  root.querySelector('.cta-secondary')?.addEventListener('click', () => {
    resetForm(root, state, actions);
  });
}

/**
 * @param {Document} root
 * @param {{ severity: string, workerType: string, country: string }} state
 * @param {{ applyMode: Function, applySeverity: Function, applyWorkerType: Function, recalculate: Function }} actions
 */
export function resetForm(root, state, actions) {
  for (const [id, value] of Object.entries(DEFAULT_FORM_VALUES)) {
    setElementValue(root.getElementById(id), value);
  }

  actions.applyWorkerType(root, state, 'employee');
  actions.applySeverity(root, state, 'S2');
  actions.applyMode(root, state, 'rapido');
  state.country = DEFAULT_FORM_VALUES.country;
  applyFilledState(root);
  actions.recalculate();
}

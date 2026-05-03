import { getErrorPosterior } from './core/bayesian.js';
import { classifyDecision } from './core/decision.js';
import { calcCA_t, calcCFE_t, calcCG_t, calcCHE_t, calcCV_t, calcIAR } from './core/formulas.js';
import { initializeAccessibility } from './ui/accessibility.js';
import { applyFilledState, bindForm, readFormValues, resetForm } from './ui/form-binding.js';
import { initializeContextHelp } from './ui/context-help.js';
import { applyMode } from './ui/modes.js';
import {
  renderErrorStats,
  renderGovernanceNotes,
  renderMonthlyImpact,
  renderResults,
  renderVeto,
  renderYamlPreview
} from './ui/render.js';
import { applySeverity } from './ui/severity.js';
import { applyWorkerType } from './ui/worker-type.js';

const state = {
  mode: 'rapido',
  severity: 'S2',
  workerType: 'employee',
  country: 'BR'
};

/**
 * @param {ReturnType<typeof readFormValues>} values
 * @returns {Array<{ type: 'warn' | 'info', message: string }>}
 */
function buildGovernanceNotes(values) {
  const notes = [];

  if (values.severity === 'S3') {
    notes.push({
      type: 'warn',
      message: 'S3: revisão humana obrigatória nos casos de alto impacto.'
    });
  }

  if (values.workerType !== 'employee') {
    notes.push({
      type: 'info',
      message: `Vínculo ${values.workerType}: sem encargos trabalhistas. Multiplicador = 1.0.`
    });
  }

  if (values.errorsObserved > 0 && values.sampleSize < 30) {
    notes.push({
      type: 'warn',
      message: 'Amostra pequena (n<30): a incerteza sobre taxa de erro é alta. Amplie o piloto.'
    });
  }

  if (values.agentSource === 'unknown') {
    notes.push({
      type: 'warn',
      message: 'Custo do agente marcado como desconhecido: a incerteza operacional ainda é alta.'
    });
  }

  if (values.mode === 'avancado') {
    notes.push({
      type: 'info',
      message:
        'Os campos de Erlang C já estão expostos na interface; a aproximação linear de gargalo continua ativa nesta versão do frontend.'
    });
  }

  return notes;
}

function updateErrorStats() {
  const values = readFormValues(document, state);
  const posterior = getErrorPosterior({
    errorsObserved: values.errorsObserved,
    sampleSize: values.sampleSize
  });

  renderErrorStats(document, {
    observedRate: values.errorsObserved / values.sampleSize,
    posteriorRate: posterior.mean,
    std: posterior.std,
    confidenceLabel:
      values.sampleSize >= 100 ? 'Alta' : values.sampleSize >= 40 ? 'Média' : 'Baixa'
  });
}

function recalculate() {
  const values = readFormValues(document, state);
  state.country = values.country;
  applyFilledState(document);

  updateErrorStats();

  const che_t = calcCHE_t(values);
  const ca_t = calcCA_t(values);
  const cv_t = calcCV_t(values);
  const cfe_t = calcCFE_t(values);
  const cg_t = calcCG_t(values);
  const denominator = ca_t + cv_t + cfe_t + cg_t;

  renderYamlPreview(document, {
    scenario_name: values.scenarioName,
    severity_level: values.severity,
    country: values.country,
    worker_type: values.workerType,
    salary_annual_p50: values.salary,
    salary_annual_p10: values.mode !== 'rapido' ? values.salaryP10 : undefined,
    salary_annual_p90: values.mode !== 'rapido' ? values.salaryP90 : undefined,
    minutes_per_task: values.minutesPerTask,
    agent_cost_p50: values.agentCostDirect,
    agent_cost_p10: values.mode !== 'rapido' ? values.agentCostP10 : undefined,
    agent_cost_p90: values.mode !== 'rapido' ? values.agentCostP90 : undefined,
    agent_source: values.agentSource,
    errors_observed: values.errorsObserved,
    sample_size: values.sampleSize,
    failure_loss_p10: values.failureLossP10,
    failure_loss_p50: values.failureLoss,
    failure_loss_p90: values.failureLossP90,
    reversibility_p50: values.reversibility,
    monthly_volume: values.monthlyVolume,
    pct_requiring_review_p50: values.pctReview,
    review_minutes_per_task: values.mode !== 'rapido' ? values.reviewMinutesPerTask : undefined,
    review_capacity_monthly: values.reviewCapacityMonthly ?? undefined,
    waiting_cost_per_task: values.mode !== 'rapido' ? values.waitingCostPerTask : undefined
  });

  if (values.severity === 'S4') {
    renderVeto(document, state);
    return;
  }

  const iar = calcIAR({ che_t, ca_t, cv_t, cfe_t, cg_t });
  classifyDecision({ severity: values.severity, iar });

  renderResults(document, state, {
    iar,
    che_t,
    ca_t,
    cv_t,
    cfe_t,
    cg_t,
    denominator
  });

  renderGovernanceNotes(document, buildGovernanceNotes(values));
  renderMonthlyImpact(document, state, {
    che_t,
    ca_t,
    cv_t,
    monthlyVolume: values.monthlyVolume
  });
}

function copyYaml() {
  const text = document.getElementById('yaml-body')?.textContent ?? '';
  navigator.clipboard.writeText(text).then(() => {
    const button = document.querySelector('.yaml-copy');
    if (!button) {
      return;
    }

    button.textContent = 'copiado!';
    window.setTimeout(() => {
      button.textContent = 'copiar';
    }, 2000);
  });
}

window.setMode = (mode) => {
  applyMode(document, state, mode);
  recalculate();
};

window.setSeverity = (severity) => {
  applySeverity(document, state, severity);
  recalculate();
};

window.setWorkerType = (workerType) => {
  applyWorkerType(document, state, workerType);
  recalculate();
};

window.updateErrorCalc = () => {
  updateErrorStats();
};

window.calculate = () => {
  recalculate();
};

window.copyYaml = () => {
  copyYaml();
};

window.resetForm = () => {
  resetForm(document, state, {
    applyMode,
    applySeverity,
    applyWorkerType,
    recalculate
  });
};

applyWorkerType(document, state, 'employee');
applySeverity(document, state, 'S2');
applyMode(document, state, 'rapido');
initializeAccessibility(document, state);
bindForm(document, state, {
  applyMode,
  applySeverity,
  applyWorkerType,
  recalculate,
  copyYaml
});
initializeContextHelp(document);
recalculate();

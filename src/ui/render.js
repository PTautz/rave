import { getLaborMultiplier } from '../core/formulas.js';
import { CURRENCY_SYMBOLS } from '../core/constants.js';
import { exportScenarioYaml } from '../core/yaml-export.js';

/**
 * @param {number} value
 * @param {number} [decimals]
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) {
    return '∞';
  }

  return Math.abs(value) < 1000 ? value.toFixed(decimals) : value.toFixed(0);
}

/**
 * @param {{ country: string }} state
 * @returns {string}
 */
function currencySymbol(state) {
  return CURRENCY_SYMBOLS[state.country] ?? CURRENCY_SYMBOLS.BR;
}

/**
 * @param {Document} root
 * @param {{ observedRate: number, posteriorRate: number, std: number, confidenceLabel: string }} stats
 */
export function renderErrorStats(root, stats) {
  root.getElementById('err-rate').textContent = `${(stats.observedRate * 100).toFixed(1)}%`;
  root.getElementById('err-posterior').textContent = `${(stats.posteriorRate * 100).toFixed(1)}%`;
  root.getElementById('err-std').textContent = `±${(stats.std * 100).toFixed(1)}%`;
  root.getElementById('err-confidence').textContent = stats.confidenceLabel;
}

/**
 * @param {Document} root
 * @param {{ severity: string, workerType: string, country: string }} state
 */
export function renderVeto(root, state) {
  const display = root.getElementById('iar-display');
  display.className = 'iar-value veto';
  display.textContent = 'VETO';
  root.getElementById('iar-sub').textContent =
    'S4: risco irrecuperavel - automacao proibida por design';
  root.getElementById('decision-badge').innerHTML =
    '<span class="decision-badge decision-veto">NAO AUTOMATIZAR</span>';
  root.getElementById('worker-type-indicator').textContent = '';
  root.getElementById('gov-notes').innerHTML =
    '<div class="gov-note">Severidade S4: qualquer erro pode causar dano irreversivel, legal ou de vida. O framework retorna VETO independente do IAR calculado.</div>';
  renderComponents(root, state, {
    che_t: 0,
    ca_t: 0,
    cv_t: 0,
    cfe_t: 0,
    cg_t: 0,
    denominator: 0
  });
}

/**
 * @param {Document} root
 * @param {{ severity: string, workerType: string, country: string }} state
 * @param {{ iar: number, che_t: number, ca_t: number, cv_t: number, cfe_t: number, cg_t: number, denominator: number }} result
 */
export function renderResults(root, state, result) {
  const display = root.getElementById('iar-display');
  let displayClass = 'neutral';
  let subtitle = '';
  let badgeMarkup = '';

  if (result.iar > 2.0) {
    displayClass = 'positive';
    subtitle = 'Automacao economicamente muito vantajosa';
    badgeMarkup = '<span class="decision-badge decision-go">IMPLANTAR</span>';
  } else if (result.iar > 1.0) {
    displayClass = 'positive';
    subtitle = 'Automacao vantajosa - monitoramento recomendado';
    badgeMarkup =
      '<span class="decision-badge decision-go">IMPLANTAR COM MONITORAMENTO</span>';
  } else if (result.iar > 0.7) {
    displayClass = 'neutral';
    subtitle = 'Zona de incerteza - revisar premissas e expandir piloto';
    badgeMarkup =
      '<span class="decision-badge decision-conditional">PILOTAR E MEDIR</span>';
  } else {
    displayClass = 'negative';
    subtitle = 'Humano e mais barato em valor esperado';
    badgeMarkup = '<span class="decision-badge decision-wait">NAO IMPLANTAR AGORA</span>';
  }

  if (state.severity === 'S3') {
    badgeMarkup =
      '<span class="decision-badge decision-review">REVISAO HUMANA OBRIGATORIA</span>';
    subtitle += ' - S3 exige revisao humana em casos de alto impacto';
  }

  display.className = `iar-value ${displayClass}`;
  display.textContent = formatNumber(result.iar, 2);
  root.getElementById('iar-sub').textContent = subtitle;
  root.getElementById('decision-badge').innerHTML = badgeMarkup;

  renderWorkerIndicator(root, state);
  renderComponents(root, state, result);
  renderBars(root, state, result);
}

/**
 * @param {Document} root
 * @param {{ workerType: string, country: string }} state
 */
function renderWorkerIndicator(root, state) {
  const labels = {
    employee: 'CLT',
    contractor: 'Terceiro',
    pj: 'PJ',
    freelancer: 'Freelancer'
  };
  const colors = {
    employee: '#90cdf4',
    contractor: '#6fcf97',
    pj: 'var(--amber)',
    freelancer: 'var(--amber)'
  };

  const indicator = root.getElementById('worker-type-indicator');
  const label = labels[state.workerType] ?? labels.employee;
  const color = colors[state.workerType] ?? colors.employee;
  const multiplier = formatNumber(
    getLaborMultiplier({ workerType: state.workerType, country: state.country }),
    2
  );
  indicator.innerHTML = `<span class="worker-indicator" style="background:rgba(255,255,255,0.07);color:${color}">${label} x ${multiplier}</span>`;
}

/**
 * @param {Document} root
 * @param {{ country: string }} state
 * @param {{ che_t: number, ca_t: number, cv_t: number, cfe_t: number, cg_t: number, denominator: number }} result
 */
function renderComponents(root, state, result) {
  const symbol = currencySymbol(state);
  root.getElementById('che-val').textContent = `${symbol} ${formatNumber(result.che_t)}`;
  root.getElementById('ca-val').textContent = `${symbol} ${formatNumber(result.ca_t)}`;
  root.getElementById('cv-val').textContent = `${symbol} ${formatNumber(result.cv_t)}`;
  root.getElementById('cfe-val').textContent = `${symbol} ${formatNumber(result.cfe_t)}`;
  root.getElementById('cg-val').textContent = `${symbol} ${formatNumber(result.cg_t)}`;
  root.getElementById('denom-val').textContent = `${symbol} ${formatNumber(result.denominator)}`;
}

/**
 * @param {Document} root
 * @param {{ country: string }} state
 * @param {{ che_t: number, ca_t: number, cv_t: number, cfe_t: number, cg_t: number }} result
 */
function renderBars(root, state, result) {
  const maxValue = Math.max(
    result.che_t,
    result.ca_t + result.cv_t + result.cfe_t + result.cg_t,
    0.001
  );
  const symbol = currencySymbol(state);
  const bars = [
    ['CHE_t humano', result.che_t, 'fill-green'],
    ['CA_t agente', result.ca_t, 'fill-red'],
    ['CV_t validacao', result.cv_t, 'fill-amber'],
    ['CFE_t falha esp.', result.cfe_t, 'fill-blue'],
    ['CG_t gargalo', result.cg_t, 'fill-gray']
  ];

  root.getElementById('bar-chart').innerHTML = bars
    .map(([label, value, className]) => {
      const percentage = (value / maxValue) * 100;
      return `
        <div class="bar-item">
          <div class="bar-label-row">
            <span>${label}</span>
            <span>${symbol} ${formatNumber(value)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${className}" style="width:${percentage.toFixed(1)}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

/**
 * @param {Document} root
 * @param {Array<{ type: 'warn' | 'info', message: string }>} notes
 */
export function renderGovernanceNotes(root, notes) {
  root.getElementById('gov-notes').innerHTML = notes
    .map((note) => {
      const className = note.type === 'info' ? 'gov-note info' : 'gov-note';
      return `<div class="${className}">${note.message}</div>`;
    })
    .join('');
}

/**
 * @param {Document} root
 * @param {{ country: string }} state
 * @param {{ che_t: number, ca_t: number, cv_t: number, monthlyVolume: number }} metrics
 */
export function renderMonthlyImpact(root, state, metrics) {
  const symbol = currencySymbol(state);
  const monthlySave = (metrics.che_t - metrics.ca_t - metrics.cv_t) * metrics.monthlyVolume;
  const monthlyAgent = (metrics.ca_t + metrics.cv_t) * metrics.monthlyVolume;
  const container = root.getElementById('monthly-impact');
  container.style.display = 'block';
  root.getElementById('monthly-save').textContent =
    `${symbol} ${Math.abs(monthlySave).toFixed(0)} ${monthlySave >= 0 ? '(ganho)' : '(perda)'}`;
  root.getElementById('monthly-agent').textContent = `${symbol} ${monthlyAgent.toFixed(0)}`;
}

/**
 * @param {Document} root
 * @param {Parameters<typeof exportScenarioYaml>[0]} input
 */
export function renderYamlPreview(root, input) {
  root.getElementById('yaml-body').textContent = exportScenarioYaml(input);
}

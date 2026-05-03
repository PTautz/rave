import { getLaborMultiplier } from '../core/formulas.js';
import { CURRENCY_SYMBOLS } from '../core/constants.js';
import { exportScenarioYaml } from '../core/yaml-export.js';

const GAUGE_PATH_LENGTH = 164;
const ANIMATION_DURATION_MS = 800;
const GAUGE_ANIMATION_KEY = '__raveGaugeFrameId';

const SEVERITY_GAUGE_COLORS = Object.freeze({
  S1: '#4ECDC4',
  S2: '#F7B731',
  S3: '#E8725A',
  S4: '#E84855'
});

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

function clearElement(element) {
  if (!element) {
    return;
  }

  element.replaceChildren();
}

function appendTextElement(root, parent, tagName, className, text) {
  const element = root.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

function renderDecisionBadge(root, variantClass, label) {
  const container = root.getElementById('decision-badge');
  if (!container) {
    return;
  }

  clearElement(container);
  appendTextElement(root, container, 'span', `decision-badge ${variantClass}`, label);
}

function renderWorkerIndicatorNode(root, state) {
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
  if (!indicator) {
    return;
  }

  const label = labels[state.workerType] ?? labels.employee;
  const color = colors[state.workerType] ?? colors.employee;
  const multiplier = formatNumber(
    getLaborMultiplier({ workerType: state.workerType, country: state.country }),
    2
  );

  clearElement(indicator);
  const badge = appendTextElement(
    root,
    indicator,
    'span',
    'worker-indicator',
    `${label} x ${multiplier}`
  );
  badge.style.background = 'rgba(255,255,255,0.07)';
  badge.style.color = color;
}

function renderBarChart(root, state, result) {
  const chart = root.getElementById('bar-chart');
  if (!chart) {
    return;
  }

  const maxValue = Math.max(
    result.che_t,
    result.ca_t + result.cv_t + result.cfe_t + result.cg_t,
    0.001
  );
  const symbol = currencySymbol(state);
  const bars = [
    ['CHE_t humano', result.che_t, 'fill-green'],
    ['CA_t agente', result.ca_t, 'fill-red'],
    ['CV_t validação', result.cv_t, 'fill-amber'],
    ['CFE_t falha esp.', result.cfe_t, 'fill-blue'],
    ['CG_t gargalo', result.cg_t, 'fill-gray']
  ];

  clearElement(chart);

  bars.forEach(([label, value, className]) => {
    const percentage = (value / maxValue) * 100;
    const item = appendTextElement(root, chart, 'div', 'bar-item', '');
    clearElement(item);

    const labelRow = appendTextElement(root, item, 'div', 'bar-label-row', '');
    clearElement(labelRow);
    appendTextElement(root, labelRow, 'span', '', label);
    appendTextElement(root, labelRow, 'span', '', `${symbol} ${formatNumber(value)}`);

    const track = appendTextElement(root, item, 'div', 'bar-track', '');
    clearElement(track);
    const fill = appendTextElement(root, track, 'div', `bar-fill ${className}`, '');
    fill.style.width = `${percentage.toFixed(1)}%`;
  });
}

function shouldAnimateGauge() {
  if (typeof window === 'undefined') {
    return false;
  }

  const userAgent = window.navigator?.userAgent ?? '';
  return !/HappyDOM/i.test(userAgent);
}

function severityGaugeColor(severity) {
  return SEVERITY_GAUGE_COLORS[severity] ?? SEVERITY_GAUGE_COLORS.S2;
}

function gaugeRatioFromIar(iar) {
  return Math.max(0, Math.min((iar * 60) / 100, 1));
}

function updateGaugeArc(root, severity, ratio, veto = false) {
  const fill = root.getElementById('iar-gauge-fill');
  const vetoLeft = root.getElementById('iar-veto-left');
  const vetoRight = root.getElementById('iar-veto-right');
  if (!fill || !vetoLeft || !vetoRight) {
    return;
  }

  fill.setAttribute('class', `iar-meter-fill ${severity.toLowerCase()}`);
  fill.style.strokeDasharray = String(GAUGE_PATH_LENGTH);
  fill.style.strokeDashoffset = veto
    ? String(GAUGE_PATH_LENGTH)
    : String(GAUGE_PATH_LENGTH * (1 - ratio));

  vetoLeft.hidden = !veto;
  vetoRight.hidden = !veto;
  vetoLeft.style.display = veto ? 'block' : 'none';
  vetoRight.style.display = veto ? 'block' : 'none';
  vetoLeft.style.visibility = veto ? 'visible' : 'hidden';
  vetoRight.style.visibility = veto ? 'visible' : 'hidden';
  vetoLeft.style.opacity = veto ? '1' : '0';
  vetoRight.style.opacity = veto ? '1' : '0';
}

function animateDisplayValue(root, text, numericValue, formatter, color, rawText, veto = false) {
  const display = root.getElementById('iar-display');
  const raw = root.getElementById('iar-raw');
  if (!display) {
    return;
  }

  if (typeof window !== 'undefined') {
    const previousFrame = display[GAUGE_ANIMATION_KEY];
    if (typeof previousFrame === 'number') {
      window.cancelAnimationFrame(previousFrame);
      display[GAUGE_ANIMATION_KEY] = null;
    }
  }

  display.style.color = color;
  if (raw) {
    raw.textContent = rawText;
  }

  if (veto || !shouldAnimateGauge()) {
    display.textContent = text;
    display.dataset.value = veto ? '0' : String(numericValue);
    return;
  }

  const startValue = Number.parseFloat(display.dataset.value ?? '0');
  const fromValue = Number.isFinite(startValue) ? startValue : 0;
  const startAt = window.performance.now();

  const step = (now) => {
    const progress = Math.min((now - startAt) / ANIMATION_DURATION_MS, 1);
    const eased = 1 - (1 - progress) ** 3;
    const currentValue = fromValue + (numericValue - fromValue) * eased;
    display.textContent = formatter(currentValue);

    if (progress < 1) {
      display[GAUGE_ANIMATION_KEY] = window.requestAnimationFrame(step);
      return;
    }

    display.textContent = text;
    display.dataset.value = String(numericValue);
    display[GAUGE_ANIMATION_KEY] = null;
  };

  display[GAUGE_ANIMATION_KEY] = window.requestAnimationFrame(step);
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
  animateDisplayValue(
    root,
    'VETO',
    0,
    () => 'VETO',
    severityGaugeColor('S4'),
    'IAR real bloqueado por severidade S4',
    true
  );
  root.getElementById('iar-sub').textContent =
    'S4: risco irrecuperável - automação proibida por design';
  renderDecisionBadge(root, 'decision-veto', 'NÃO AUTOMATIZAR');
  clearElement(root.getElementById('worker-type-indicator'));
  updateGaugeArc(root, 'S4', 0, true);
  const governanceNotes = root.getElementById('gov-notes');
  if (governanceNotes) {
    renderGovernanceNotes(root, [
      {
        type: 'warn',
        message:
          'Severidade S4: qualquer erro pode causar dano irreversível, legal ou de vida. O framework retorna VETO independente do IAR calculado.'
      }
    ]);
  }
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
  let badgeVariant = '';
  let badgeLabel = '';

  if (result.iar > 2.0) {
    displayClass = 'positive';
    subtitle = 'Automação economicamente muito vantajosa';
    badgeVariant = 'decision-go';
    badgeLabel = 'IMPLANTAR';
  } else if (result.iar > 1.0) {
    displayClass = 'positive';
    subtitle = 'Automação vantajosa - monitoramento recomendado';
    badgeVariant = 'decision-go';
    badgeLabel = 'IMPLANTAR COM MONITORAMENTO';
  } else if (result.iar > 0.7) {
    displayClass = 'neutral';
    subtitle = 'Zona de incerteza - revisar premissas e expandir piloto';
    badgeVariant = 'decision-conditional';
    badgeLabel = 'PILOTAR E MEDIR';
  } else {
    displayClass = 'negative';
    subtitle = 'Humano é mais barato em valor esperado';
    badgeVariant = 'decision-wait';
    badgeLabel = 'NÃO IMPLANTAR AGORA';
  }

  if (state.severity === 'S3') {
    badgeVariant = 'decision-review';
    badgeLabel = 'REVISÃO HUMANA OBRIGATÓRIA';
    subtitle += ' - S3 exige revisão humana em casos de alto impacto';
  }

  display.className = `iar-value ${displayClass}`;
  const gaugeColor = state.severity === 'S3'
    ? severityGaugeColor('S3')
    : state.severity === 'S2'
      ? severityGaugeColor('S2')
      : state.severity === 'S1'
        ? severityGaugeColor('S1')
        : severityGaugeColor('S4');
  const gaugeRatio = gaugeRatioFromIar(result.iar);
  const finalPercent = `${Math.round(gaugeRatio * 100)}%`;
  const finalIar = formatNumber(result.iar, 2);
  animateDisplayValue(
    root,
    finalPercent,
    gaugeRatio * 100,
    (value) => `${Math.round(value)}%`,
    gaugeColor,
    `IAR real ${finalIar}`
  );
  updateGaugeArc(root, state.severity, gaugeRatio);
  root.getElementById('iar-sub').textContent = subtitle;
  renderDecisionBadge(root, badgeVariant, badgeLabel);

  renderWorkerIndicatorNode(root, state);
  renderComponents(root, state, result);
  renderBarChart(root, state, result);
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
export function renderGovernanceNotes(root, notes) {
  const container = root.getElementById('gov-notes');
  if (!container) {
    return;
  }

  clearElement(container);
  notes.forEach((note) => {
    const className = note.type === 'info' ? 'gov-note info' : 'gov-note';
    appendTextElement(root, container, 'div', className, note.message);
  });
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

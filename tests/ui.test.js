// @vitest-environment happy-dom

import { beforeEach, describe, expect, test } from 'vitest';

import { initializeAccessibility } from '../src/ui/accessibility.js';
import { initializeContextHelp } from '../src/ui/context-help.js';
import { applyMode } from '../src/ui/modes.js';
import { bindForm, readFormValues, resetForm } from '../src/ui/form-binding.js';
import { renderGovernanceNotes, renderResults, renderVeto } from '../src/ui/render.js';
import { applySeverity } from '../src/ui/severity.js';
import { applyWorkerType } from '../src/ui/worker-type.js';

describe('UI helpers', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <span id="mode-desc"></span>
      <span id="mode-feedback-label"></span>
      <span id="mode-feedback-text"></span>
      <button class="mode-btn" data-mode="rapido"></button>
      <button class="mode-btn" data-mode="padrao"></button>
      <button class="mode-btn" data-mode="avancado"></button>
      <div class="standard-section"></div>
      <div class="advanced-section"></div>
      <div id="severity-feedback" class="severity-feedback s2"></div>
      <div id="severity-feedback-title"></div>
      <div id="severity-feedback-text"></div>
      <div class="severity-grid">
        <div class="sev-card s1"></div>
        <div class="sev-card s2"></div>
        <div class="sev-card s3"></div>
        <div class="sev-card s4"></div>
      </div>
      <div id="worker-note"></div>
      <span id="salary-label"></span>
      <span id="salary-hint"></span>
      <button class="worker-btn employee"></button>
      <button class="worker-btn contractor"></button>
      <button class="worker-btn pj"></button>
      <div class="field">
        <label>Nome do cenário</label>
        <input id="scenario_name" value="Triagem" />
        <span class="hint">Nome exibido no relatorio.</span>
      </div>
      <div class="field">
        <label>País</label>
        <select id="country"><option value="BR" selected>BR</option></select>
      </div>
      <input id="salary_annual_p50" value="60000" />
      <input id="salary_annual_p10" value="54000" />
      <input id="salary_annual_p90" value="72000" />
      <input id="minutes_per_task" value="10" />
      <input id="agent_cost_p50" value="1.5" />
      <input id="agent_cost_p10" value="0.8" />
      <input id="agent_cost_p90" value="3" />
      <select id="agent_source"><option value="estimated" selected>estimated</option></select>
      <input id="errors_observed" value="4" />
      <input id="sample_size" value="40" />
      <input id="failure_loss_p10" value="50" />
      <input id="failure_loss_p50" value="200" />
      <input id="failure_loss_p90" value="800" />
      <input id="reversibility_p50" value="0.7" />
      <input id="monthly_volume" value="5000" />
      <input id="pct_requiring_review_p50" value="0.2" />
      <input id="review_minutes_per_task" value="5" />
      <input id="review_capacity_monthly" value="1500" />
      <input id="waiting_cost_per_task" value="8" />
      <input id="erlang_arrival_rate" value="25" />
      <input id="erlang_service_rate" value="4" />
      <input id="erlang_n_servers" value="8" />
      <svg>
        <path id="iar-gauge-fill"></path>
      </svg>
      <line id="iar-veto-left" style="display:none"></line>
      <line id="iar-veto-right" style="display:none"></line>
      <div id="iar-display"></div>
      <div id="iar-raw"></div>
      <div id="iar-sub"></div>
      <div id="decision-badge"></div>
      <div id="worker-type-indicator"></div>
      <div id="che-val"></div>
      <div id="ca-val"></div>
      <div id="cv-val"></div>
      <div id="cfe-val"></div>
      <div id="cg-val"></div>
      <div id="denom-val"></div>
      <div id="bar-chart"></div>
      <div id="gov-notes"></div>
      <div class="yaml-copy"></div>
      <button class="cta-secondary"></button>
      <div class="field" id="country-field">
        <input id="country-help-input" data-help-key="country" />
      </div>
      <div id="context-tooltip"></div>
      <div id="context-tooltip-title"></div>
      <div id="context-tooltip-body"></div>
    `;
  });

  test('mode toggles standard and advanced sections', () => {
    const state = { mode: 'rapido' };
    applyMode(document, state, 'avancado');

    expect(state.mode).toBe('avancado');
    expect(document.querySelector('.advanced-section')?.classList.contains('visible')).toBe(true);
    expect(document.querySelector('.standard-section')?.classList.contains('visible')).toBe(true);
    expect(document.getElementById('mode-feedback-label')?.textContent).toContain('avançado');
    expect(document.querySelector('.mode-btn[data-mode="avancado"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  test('severity toggles active card and visible governance feedback', () => {
    const state = { severity: 'S2' };
    applySeverity(document, state, 'S4');

    expect(state.severity).toBe('S4');
    expect(document.querySelector('.sev-card.s4')?.classList.contains('active')).toBe(true);
    expect(document.getElementById('severity-feedback-title')?.textContent).toContain('S4');
    expect(document.getElementById('severity-feedback-text')?.textContent).toContain('Veto');
    expect(document.querySelector('.sev-card.s4')?.getAttribute('aria-checked')).toBe('true');
  });

  test('worker type updates helper copy', () => {
    const state = { workerType: 'employee' };
    applyWorkerType(document, state, 'contractor');

    expect(state.workerType).toBe('contractor');
    expect(document.getElementById('salary-label')?.textContent).toContain('contrato');
    expect(document.querySelector('.worker-btn.contractor')?.getAttribute('aria-pressed')).toBe('true');
  });

  test('readFormValues preserves defaults and mode logic', () => {
    const values = readFormValues(document, {
      mode: 'rapido',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    });

    expect(values.reviewCapacityMonthly).toBeNull();
    expect(values.agentCostDirect).toBe(1.5);
    expect(values.monthlyVolume).toBe(5000);
  });

  test('readFormValues restores review capacity when leaving rapido mode', () => {
    const rapidoValues = readFormValues(document, {
      mode: 'rapido',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    });
    const padraoValues = readFormValues(document, {
      mode: 'padrao',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    });

    expect(rapidoValues.reviewCapacityMonthly).toBeNull();
    expect(padraoValues.reviewCapacityMonthly).toBe(1500);
  });

  test('readFormValues sanitizes bounded fields and minimums', () => {
    document.getElementById('pct_requiring_review_p50').value = '1.8';
    document.getElementById('reversibility_p50').value = '-0.5';
    document.getElementById('erlang_n_servers').value = '0';

    const values = readFormValues(document, {
      mode: 'avancado',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    });

    expect(values.pctReview).toBe(1);
    expect(values.reversibility).toBe(0);
    expect(values.erlangServers).toBe(1);
  });

  test('readFormValues clamps negative and fractional inputs to safe minimums', () => {
    document.getElementById('salary_annual_p50').value = '-1200';
    document.getElementById('salary_annual_p10').value = '-1';
    document.getElementById('salary_annual_p90').value = '-2';
    document.getElementById('minutes_per_task').value = '-10';
    document.getElementById('agent_cost_p50').value = '-1.5';
    document.getElementById('agent_cost_p10').value = '-0.8';
    document.getElementById('agent_cost_p90').value = '-3';
    document.getElementById('errors_observed').value = '-4.9';
    document.getElementById('sample_size').value = '0';
    document.getElementById('failure_loss_p10').value = '-50';
    document.getElementById('failure_loss_p50').value = '-200';
    document.getElementById('failure_loss_p90').value = '-800';
    document.getElementById('monthly_volume').value = '0';
    document.getElementById('review_minutes_per_task').value = '-5';
    document.getElementById('review_capacity_monthly').value = '-10';
    document.getElementById('waiting_cost_per_task').value = '-8';
    document.getElementById('erlang_arrival_rate').value = '-25';
    document.getElementById('erlang_service_rate').value = '0';

    const values = readFormValues(document, {
      mode: 'avancado',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    });

    expect(values.salary).toBe(0);
    expect(values.salaryP10).toBe(0);
    expect(values.salaryP90).toBe(0);
    expect(values.minutesPerTask).toBe(0.5);
    expect(values.agentCostDirect).toBe(0);
    expect(values.agentCostP10).toBe(0);
    expect(values.agentCostP90).toBe(0);
    expect(values.errorsObserved).toBe(0);
    expect(values.sampleSize).toBe(1);
    expect(values.failureLossP10).toBe(0);
    expect(values.failureLoss).toBe(0);
    expect(values.failureLossP90).toBe(0);
    expect(values.monthlyVolume).toBe(1);
    expect(values.reviewMinutesPerTask).toBe(0);
    expect(values.reviewCapacityMonthly).toBeNull();
    expect(values.waitingCostPerTask).toBe(0);
    expect(values.erlangArrivalRate).toBe(0.1);
    expect(values.erlangServiceRate).toBe(0.1);
  });

  test('renderResults updates the IAR gauge', () => {
    renderResults(
      document,
      { severity: 'S2', workerType: 'employee', country: 'BR' },
      {
        iar: 1.25,
        che_t: 10,
        ca_t: 2,
        cv_t: 1,
        cfe_t: 3,
        cg_t: 0,
        denominator: 6
      }
    );

    expect(document.getElementById('iar-display')?.textContent).toBe('75%');
    expect(document.getElementById('iar-raw')?.textContent).toContain('1.25');
    expect(document.getElementById('iar-gauge-fill')?.style.strokeDashoffset).not.toBe('');
    expect(document.getElementById('iar-veto-left')?.style.display).toBe('none');
    expect(document.getElementById('decision-badge')?.textContent).toContain('IMPLANTAR');
  });

  test('renderResults clears veto marker after returning from S4 to calculable severity', () => {
    renderVeto(document, { severity: 'S4', workerType: 'employee', country: 'BR' });

    expect(document.getElementById('iar-veto-left')?.style.display).toBe('block');
    expect(document.getElementById('iar-display')?.textContent).toBe('VETO');

    renderResults(
      document,
      { severity: 'S2', workerType: 'employee', country: 'BR' },
      {
        iar: 1.2,
        che_t: 10,
        ca_t: 2,
        cv_t: 1,
        cfe_t: 3,
        cg_t: 0,
        denominator: 6
      }
    );

    expect(document.getElementById('iar-veto-left')?.style.display).toBe('none');
    expect(document.getElementById('iar-veto-left')?.style.visibility).toBe('hidden');
    expect(document.getElementById('iar-veto-left')?.style.opacity).toBe('0');
    expect(document.getElementById('iar-display')?.textContent).toBe('72%');
    expect(document.getElementById('iar-raw')?.textContent).toContain('1.20');
  });

  test('renderResults keeps veto marker fully hidden for non-S4 severities after repeated transitions', () => {
    renderVeto(document, { severity: 'S4', workerType: 'employee', country: 'BR' });

    renderResults(
      document,
      { severity: 'S1', workerType: 'employee', country: 'BR' },
      {
        iar: 1.47,
        che_t: 12,
        ca_t: 2,
        cv_t: 1,
        cfe_t: 1.5,
        cg_t: 0,
        denominator: 4.5
      }
    );

    renderResults(
      document,
      { severity: 'S3', workerType: 'employee', country: 'BR' },
      {
        iar: 1.2,
        che_t: 12,
        ca_t: 2,
        cv_t: 1.5,
        cfe_t: 2,
        cg_t: 0,
        denominator: 5.5
      }
    );

    expect(document.getElementById('iar-veto-left')?.style.display).toBe('none');
    expect(document.getElementById('iar-veto-right')?.style.display).toBe('none');
    expect(document.getElementById('iar-veto-left')?.style.visibility).toBe('hidden');
    expect(document.getElementById('iar-veto-right')?.style.visibility).toBe('hidden');
    expect(document.getElementById('iar-veto-left')?.style.opacity).toBe('0');
    expect(document.getElementById('iar-veto-right')?.style.opacity).toBe('0');
    expect(document.getElementById('iar-display')?.textContent).toBe('72%');
  });

  test('renderVeto replaces any in-flight S3 gauge state cleanly', () => {
    renderResults(
      document,
      { severity: 'S3', workerType: 'employee', country: 'BR' },
      {
        iar: 1.2,
        che_t: 12,
        ca_t: 2,
        cv_t: 1.5,
        cfe_t: 2,
        cg_t: 0,
        denominator: 5.5
      }
    );

    renderVeto(document, { severity: 'S4', workerType: 'employee', country: 'BR' });

    expect(document.getElementById('iar-display')?.textContent).toBe('VETO');
    expect(document.getElementById('iar-veto-left')?.style.display).toBe('block');
    expect(document.getElementById('iar-veto-right')?.style.display).toBe('block');
    expect(document.getElementById('iar-veto-left')?.style.visibility).toBe('visible');
    expect(document.getElementById('iar-veto-right')?.style.visibility).toBe('visible');
    expect(document.getElementById('iar-veto-left')?.style.opacity).toBe('1');
    expect(document.getElementById('iar-veto-right')?.style.opacity).toBe('1');
  });

  test('renderGovernanceNotes treats note content as plain text', () => {
    renderGovernanceNotes(document, [
      {
        type: 'warn',
        message: '<img src=x onerror=alert(1)> manter como texto'
      }
    ]);

    const container = document.getElementById('gov-notes');

    expect(container?.querySelector('img')).toBeNull();
    expect(container?.textContent).toContain('<img src=x onerror=alert(1)> manter como texto');
  });

  test('context help shows a tooltip from a static help key', () => {
    initializeContextHelp(document);
    document.getElementById('country-field')?.dispatchEvent(new Event('mouseenter'));

    expect(document.getElementById('context-tooltip-title')?.textContent).toContain('País');
    expect(document.getElementById('context-tooltip-body')?.textContent).toContain('moeda');
    expect(document.getElementById('context-tooltip')?.classList.contains('visible')).toBe(true);
  });

  test('context help keeps the tooltip inside the viewport for lower fields', () => {
    initializeContextHelp(document);

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 720 });

    const tooltip = document.getElementById('context-tooltip');
    const field = document.getElementById('country-field');
    if (!tooltip || !field) {
      throw new Error('Missing tooltip fixture');
    }

    Object.defineProperty(tooltip, 'offsetWidth', { configurable: true, value: 260 });
    Object.defineProperty(tooltip, 'offsetHeight', { configurable: true, value: 100 });
    field.getBoundingClientRect = () =>
      ({
        left: 900,
        top: 670,
        right: 1120,
        bottom: 710,
        width: 220,
        height: 40
      });

    field.dispatchEvent(new Event('mouseenter'));

    expect(tooltip.style.left).toBe('880px');
    expect(tooltip.style.top).toBe('558px');
  });

  test('bindForm wires button clicks to modular actions', () => {
    const state = {
      mode: 'rapido',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    };
    let recalculations = 0;

    bindForm(document, state, {
      applyMode,
      applySeverity,
      applyWorkerType,
      recalculate: () => {
        recalculations += 1;
      },
      copyYaml: () => {}
    });

    document.querySelector('.mode-btn[data-mode="avancado"]')?.dispatchEvent(new Event('click'));
    document.querySelector('.sev-card.s4')?.dispatchEvent(new Event('click'));
    document.querySelector('.worker-btn.contractor')?.dispatchEvent(new Event('click'));

    expect(state.mode).toBe('avancado');
    expect(state.severity).toBe('S4');
    expect(state.workerType).toBe('contractor');
    expect(recalculations).toBe(3);
  });

  test('bindForm keeps final UI state coherent across mode and severity transitions', () => {
    const state = {
      mode: 'rapido',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    };

    bindForm(document, state, {
      applyMode,
      applySeverity,
      applyWorkerType,
      recalculate: () => {},
      copyYaml: () => {}
    });

    document.querySelector('.mode-btn[data-mode="padrao"]')?.dispatchEvent(new Event('click'));
    document.querySelector('.sev-card.s4')?.dispatchEvent(new Event('click'));
    document.querySelector('.mode-btn[data-mode="avancado"]')?.dispatchEvent(new Event('click'));
    document.querySelector('.sev-card.s1')?.dispatchEvent(new Event('click'));

    expect(state.mode).toBe('avancado');
    expect(state.severity).toBe('S1');
    expect(document.querySelector('.mode-btn[data-mode="avancado"]')?.classList.contains('active')).toBe(true);
    expect(document.querySelector('.sev-card.s1')?.classList.contains('active')).toBe(true);
    expect(document.querySelector('.sev-card.s4')?.classList.contains('active')).toBe(false);
    expect(document.querySelector('.advanced-section')?.classList.contains('visible')).toBe(true);
  });

  test('initializeAccessibility annotates controls and supports severity keyboard navigation', () => {
    const state = {
      mode: 'rapido',
      severity: 'S2',
      workerType: 'employee',
      country: 'BR'
    };

    initializeAccessibility(document, state);
    bindForm(document, state, {
      applyMode,
      applySeverity,
      applyWorkerType,
      recalculate: () => {},
      copyYaml: () => {}
    });

    const severityGrid = document.querySelector('.severity-grid');
    const activeCard = document.querySelector('.sev-card.s2');
    const nextCard = document.querySelector('.sev-card.s3');
    const scenarioInput = document.getElementById('scenario_name');

    expect(severityGrid?.getAttribute('role')).toBe('radiogroup');
    expect(activeCard?.getAttribute('role')).toBe('radio');
    expect(activeCard?.getAttribute('tabindex')).toBe('0');
    expect(scenarioInput?.getAttribute('aria-labelledby')).toBeTruthy();

    activeCard?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
    );

    expect(state.severity).toBe('S3');
    expect(nextCard?.getAttribute('aria-checked')).toBe('true');
    expect(nextCard?.getAttribute('tabindex')).toBe('0');
  });

  test('resetForm restores defaults through modular reset flow', () => {
    const state = {
      mode: 'avancado',
      severity: 'S4',
      workerType: 'contractor',
      country: 'US'
    };

    document.getElementById('scenario_name').value = 'Outro cenario';
    document.getElementById('salary_annual_p50').value = '99999';

    resetForm(document, state, {
      applyMode,
      applySeverity,
      applyWorkerType,
      recalculate: () => {}
    });

    expect(document.getElementById('scenario_name')?.value).toBe('Triagem de chamados de suporte');
    expect(document.getElementById('salary_annual_p50')?.value).toBe('60000');
    expect(state.mode).toBe('rapido');
    expect(state.severity).toBe('S2');
    expect(state.workerType).toBe('employee');
    expect(state.country).toBe('BR');
  });
});

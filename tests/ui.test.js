// @vitest-environment happy-dom

import { beforeEach, describe, expect, test } from 'vitest';

import { applyMode } from '../src/ui/modes.js';
import { readFormValues } from '../src/ui/form-binding.js';
import { renderResults } from '../src/ui/render.js';
import { applyWorkerType } from '../src/ui/worker-type.js';

describe('UI helpers', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <span id="mode-desc"></span>
      <button class="mode-btn" data-mode="rapido"></button>
      <button class="mode-btn" data-mode="padrao"></button>
      <button class="mode-btn" data-mode="avancado"></button>
      <div class="standard-section"></div>
      <div class="advanced-section"></div>
      <div id="worker-note"></div>
      <span id="salary-label"></span>
      <span id="salary-hint"></span>
      <button class="worker-btn employee"></button>
      <button class="worker-btn contractor"></button>
      <button class="worker-btn pj"></button>
      <input id="scenario_name" value="Triagem" />
      <select id="country"><option value="BR" selected>BR</option></select>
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
      <div id="iar-display"></div>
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
    `;
  });

  test('mode toggles standard and advanced sections', () => {
    const state = { mode: 'rapido' };
    applyMode(document, state, 'avancado');

    expect(state.mode).toBe('avancado');
    expect(document.querySelector('.advanced-section')?.classList.contains('visible')).toBe(true);
    expect(document.querySelector('.standard-section')?.classList.contains('visible')).toBe(true);
  });

  test('worker type updates helper copy', () => {
    const state = { workerType: 'employee' };
    applyWorkerType(document, state, 'contractor');

    expect(state.workerType).toBe('contractor');
    expect(document.getElementById('salary-label')?.textContent).toContain('contrato');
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

    expect(document.getElementById('iar-display')?.textContent).toBe('1.25');
    expect(document.getElementById('decision-badge')?.textContent).toContain('IMPLANTAR');
  });
});

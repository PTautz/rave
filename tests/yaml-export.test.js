import { describe, expect, test } from 'vitest';

import { exportScenarioYaml } from '../src/core/yaml-export.js';

describe('YAML export', () => {
  test('preserves backend field names and nesting', () => {
    const yaml = exportScenarioYaml({
      scenario_name: 'Triagem',
      severity_level: 'S2',
      country: 'BR',
      worker_type: 'employee',
      salary_annual_p50: 60000,
      minutes_per_task: 10,
      agent_cost_p50: 1.5,
      agent_source: 'estimated',
      errors_observed: 4,
      sample_size: 40,
      failure_loss_p10: 50,
      failure_loss_p50: 200,
      failure_loss_p90: 800,
      reversibility_p50: 0.7,
      monthly_volume: 5000,
      pct_requiring_review_p50: 0.2
    });

    expect(yaml).toContain('scenario_name: "Triagem"');
    expect(yaml).toContain('agent_cost_direct:');
    expect(yaml).toContain('error_observation:');
    expect(yaml).toContain('pct_requiring_review_p50: 0.2');
  });
});

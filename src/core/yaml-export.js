/**
 * @param {string} value
 * @returns {string}
 */
function quote(value) {
  return `"${String(value).replaceAll('"', '\\"')}"`;
}

/**
 * @param {number | string} value
 * @returns {string}
 */
function formatScalar(value) {
  return typeof value === 'number' ? `${value}` : String(value);
}

/**
 * Builds the YAML payload consumed by the Python backend.
 * Field names intentionally preserve the backend contract.
 *
 * @param {{
 *   scenario_name: string,
 *   severity_level: string,
 *   country: string,
 *   worker_type: string,
 *   salary_annual_p50: number,
 *   salary_annual_p10?: number,
 *   salary_annual_p90?: number,
 *   minutes_per_task: number,
 *   agent_cost_p50: number,
 *   agent_cost_p10?: number,
 *   agent_cost_p90?: number,
 *   agent_source: string,
 *   errors_observed: number,
 *   sample_size: number,
 *   failure_loss_p10: number,
 *   failure_loss_p50: number,
 *   failure_loss_p90: number,
 *   reversibility_p50: number,
 *   monthly_volume: number,
 *   pct_requiring_review_p50: number,
 *   review_minutes_per_task?: number,
 *   review_capacity_monthly?: number,
 *   waiting_cost_per_task?: number
 * }} input
 * @returns {string}
 */
export function exportScenarioYaml(input) {
  const lines = [
    `scenario_name: ${quote(input.scenario_name)}`,
    `severity_level: ${quote(input.severity_level)}`,
    `country: ${quote(input.country)}`,
    `worker_type: ${quote(input.worker_type)}`,
    '',
    `salary_annual_p50: ${formatScalar(input.salary_annual_p50)}`
  ];

  if (input.salary_annual_p10 !== undefined) {
    lines.push(`salary_annual_p10: ${formatScalar(input.salary_annual_p10)}`);
  }

  if (input.salary_annual_p90 !== undefined) {
    lines.push(`salary_annual_p90: ${formatScalar(input.salary_annual_p90)}`);
  }

  lines.push(`minutes_per_task: ${formatScalar(input.minutes_per_task)}`);
  lines.push('');
  lines.push('agent_cost_direct:');
  lines.push(`  p50: ${formatScalar(input.agent_cost_p50)}`);

  if (input.agent_cost_p10 !== undefined) {
    lines.push(`  p10: ${formatScalar(input.agent_cost_p10)}`);
  }

  if (input.agent_cost_p90 !== undefined) {
    lines.push(`  p90: ${formatScalar(input.agent_cost_p90)}`);
  }

  lines.push(`  source: ${input.agent_source}`);
  lines.push('');
  lines.push('error_observation:');
  lines.push(`  errors_observed: ${formatScalar(input.errors_observed)}`);
  lines.push(`  sample_size: ${formatScalar(input.sample_size)}`);
  lines.push('');
  lines.push(`failure_loss_p10: ${formatScalar(input.failure_loss_p10)}`);
  lines.push(`failure_loss_p50: ${formatScalar(input.failure_loss_p50)}`);
  lines.push(`failure_loss_p90: ${formatScalar(input.failure_loss_p90)}`);
  lines.push(`reversibility_p50: ${formatScalar(input.reversibility_p50)}`);
  lines.push('');
  lines.push(`monthly_volume: ${formatScalar(input.monthly_volume)}`);
  lines.push(`pct_requiring_review_p50: ${formatScalar(input.pct_requiring_review_p50)}`);

  if (input.review_minutes_per_task !== undefined) {
    lines.push(`review_minutes_per_task: ${formatScalar(input.review_minutes_per_task)}`);
  }

  if (input.review_capacity_monthly !== undefined) {
    lines.push(`review_capacity_monthly: ${formatScalar(input.review_capacity_monthly)}`);
  }

  if (input.waiting_cost_per_task !== undefined) {
    lines.push(`waiting_cost_per_task: ${formatScalar(input.waiting_cost_per_task)}`);
  }

  return `${lines.join('\n')}\n`;
}

import { LABOR_MULTIPLIERS, PRODUCTIVE_HOURS, WORKER_TYPE_MULT } from './constants.js';
import { getErrorPosterior } from './bayesian.js';

/**
 * @param {unknown} value
 * @param {string} name
 * @param {{ min?: number, allowZero?: boolean }} [options]
 */
function assertFiniteNumber(value, name, options = {}) {
  const { min, allowZero = true } = options;

  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }

  if (min !== undefined && value < min) {
    throw new RangeError(`${name} must be greater than or equal to ${min}.`);
  }

  if (!allowZero && value === 0) {
    throw new RangeError(`${name} must be greater than 0.`);
  }
}

/**
 * Resolves the labor multiplier while preserving the worker type override rules
 * from the prototype and backend model.
 *
 * @param {{ workerType?: string, country?: string }} input
 * @returns {number}
 */
export function getLaborMultiplier(input = {}) {
  const workerType = input.workerType ?? 'employee';
  const country = input.country ?? 'BR';

  if (Object.prototype.hasOwnProperty.call(WORKER_TYPE_MULT, workerType)) {
    const override = WORKER_TYPE_MULT[workerType];
    if (override !== null) {
      return override;
    }
  }

  return LABOR_MULTIPLIERS[country] ?? LABOR_MULTIPLIERS.BR;
}

/**
 * Calculates CHE_t, the effective human cost per task.
 *
 * @param {{
 *   salary: number,
 *   workerType?: string,
 *   country?: string,
 *   minutesPerTask: number,
 *   productiveHours?: number
 * }} input
 * @returns {number}
 */
export function calcCHE_t(input) {
  const {
    salary,
    workerType = 'employee',
    country = 'BR',
    minutesPerTask,
    productiveHours = PRODUCTIVE_HOURS
  } = input;

  assertFiniteNumber(salary, 'salary', { min: 0 });
  assertFiniteNumber(minutesPerTask, 'minutesPerTask', { min: 0, allowZero: false });
  assertFiniteNumber(productiveHours, 'productiveHours', { min: 0, allowZero: false });

  const multiplier = getLaborMultiplier({ workerType, country });
  const tasksPerHour = 60 / minutesPerTask;
  return (salary * multiplier) / (productiveHours * tasksPerHour);
}

/**
 * Returns CA_t from a direct per-task agent cost.
 *
 * @param {{ agentCostDirect: number }} input
 * @returns {number}
 */
export function calcCA_t(input) {
  const { agentCostDirect } = input;
  assertFiniteNumber(agentCostDirect, 'agentCostDirect', { min: 0 });
  return agentCostDirect;
}

/**
 * Calculates CV_t, the human validation cost per task.
 *
 * @param {{
 *   pctReview: number,
 *   reviewMinutesPerTask: number,
 *   salary: number,
 *   workerType?: string,
 *   country?: string,
 *   productiveHours?: number
 * }} input
 * @returns {number}
 */
export function calcCV_t(input) {
  const {
    pctReview,
    reviewMinutesPerTask,
    salary,
    workerType = 'employee',
    country = 'BR',
    productiveHours = PRODUCTIVE_HOURS
  } = input;

  assertFiniteNumber(pctReview, 'pctReview', { min: 0 });
  assertFiniteNumber(reviewMinutesPerTask, 'reviewMinutesPerTask', { min: 0 });
  assertFiniteNumber(salary, 'salary', { min: 0 });
  assertFiniteNumber(productiveHours, 'productiveHours', { min: 0, allowZero: false });

  const chePerHour = (salary * getLaborMultiplier({ workerType, country })) / productiveHours;
  return pctReview * (reviewMinutesPerTask / 60) * chePerHour;
}

/**
 * Calculates CFE_t from Bayesian error mean, failure loss, and reversibility.
 *
 * @param {{
 *   errorsObserved: number,
 *   sampleSize: number,
 *   failureLoss: number,
 *   reversibility: number
 * }} input
 * @returns {number}
 */
export function calcCFE_t(input) {
  const { errorsObserved, sampleSize, failureLoss, reversibility } = input;
  const posterior = getErrorPosterior({ errorsObserved, sampleSize });

  assertFiniteNumber(failureLoss, 'failureLoss', { min: 0 });
  assertFiniteNumber(reversibility, 'reversibility', { min: 0 });

  if (reversibility > 1) {
    throw new RangeError('reversibility must be less than or equal to 1.');
  }

  return posterior.mean * failureLoss * (1 - reversibility);
}

/**
 * Calculates CG_t using the linear bottleneck approximation from the backend.
 *
 * @param {{
 *   monthlyVolume: number,
 *   pctReview: number,
 *   reviewCapacityMonthly?: number | null,
 *   waitingCostPerTask?: number
 * }} input
 * @returns {number}
 */
export function calcCG_t(input) {
  const {
    monthlyVolume,
    pctReview,
    reviewCapacityMonthly = null,
    waitingCostPerTask = 0
  } = input;

  assertFiniteNumber(monthlyVolume, 'monthlyVolume', { min: 0, allowZero: false });
  assertFiniteNumber(pctReview, 'pctReview', { min: 0 });
  assertFiniteNumber(waitingCostPerTask, 'waitingCostPerTask', { min: 0 });

  if (reviewCapacityMonthly === null || reviewCapacityMonthly === undefined) {
    return 0;
  }

  assertFiniteNumber(reviewCapacityMonthly, 'reviewCapacityMonthly', {
    min: 0
  });

  const reviewVolume = monthlyVolume * pctReview;
  const excess = Math.max(0, reviewVolume - reviewCapacityMonthly);
  return (excess * waitingCostPerTask) / monthlyVolume;
}

/**
 * Calculates IAR from the cost components.
 *
 * @param {{
 *   che_t: number,
 *   ca_t: number,
 *   cv_t: number,
 *   cfe_t: number,
 *   cg_t: number
 * }} input
 * @returns {number}
 */
export function calcIAR(input) {
  const { che_t, ca_t, cv_t, cfe_t, cg_t } = input;

  assertFiniteNumber(che_t, 'che_t', { min: 0 });
  assertFiniteNumber(ca_t, 'ca_t', { min: 0 });
  assertFiniteNumber(cv_t, 'cv_t', { min: 0 });
  assertFiniteNumber(cfe_t, 'cfe_t', { min: 0 });
  assertFiniteNumber(cg_t, 'cg_t', { min: 0 });

  const denominator = ca_t + cv_t + cfe_t + cg_t;
  return denominator > 0 ? che_t / denominator : Number.POSITIVE_INFINITY;
}

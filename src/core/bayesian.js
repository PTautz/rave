/**
 * @param {unknown} value
 * @param {string} name
 */
function assertFiniteNumber(value, name) {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

/**
 * Computes the Beta posterior parameters and summary stats for agent error rate.
 * Uses the same Beta(1 + k, 1 + n - k) update as the Python backend.
 *
 * @param {{ errorsObserved: number, sampleSize: number }} input
 * @returns {{ alpha: number, beta: number, mean: number, variance: number, std: number }}
 */
export function getErrorPosterior(input) {
  const { errorsObserved, sampleSize } = input;

  assertFiniteNumber(errorsObserved, 'errorsObserved');
  assertFiniteNumber(sampleSize, 'sampleSize');

  if (!Number.isInteger(errorsObserved) || errorsObserved < 0) {
    throw new RangeError('errorsObserved must be an integer greater than or equal to 0.');
  }

  if (!Number.isInteger(sampleSize) || sampleSize <= 0) {
    throw new RangeError('sampleSize must be an integer greater than 0.');
  }

  if (errorsObserved > sampleSize) {
    throw new RangeError('errorsObserved cannot exceed sampleSize.');
  }

  const alpha = 1 + errorsObserved;
  const beta = 1 + (sampleSize - errorsObserved);
  const total = alpha + beta;
  const variance = (alpha * beta) / total ** 2 / (total + 1);

  return {
    alpha,
    beta,
    mean: alpha / total,
    variance,
    std: Math.sqrt(variance)
  };
}

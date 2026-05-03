import { describe, expect, test } from 'vitest';

import { getErrorPosterior } from '../src/core/bayesian.js';

describe('Bayesian posterior', () => {
  test('matches Beta posterior mean and variance', () => {
    const posterior = getErrorPosterior({ errorsObserved: 3, sampleSize: 30 });

    expect(posterior.alpha).toBe(4);
    expect(posterior.beta).toBe(28);
    expect(posterior.mean).toBeCloseTo(4 / 32, 10);
    expect(posterior.variance).toBeCloseTo((4 * 28) / 32 ** 2 / 33, 10);
  });

  test('rejects impossible observations', () => {
    expect(() =>
      getErrorPosterior({ errorsObserved: 10, sampleSize: 5 })
    ).toThrow(/cannot exceed/i);
  });
});

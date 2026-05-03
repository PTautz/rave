import { describe, expect, test } from 'vitest';

import { classifyDecision } from '../src/core/decision.js';

describe('Decision classifier', () => {
  test('classifies GO above 2.0', () => {
    expect(classifyDecision({ severity: 'S2', iar: 2.1 }).code).toBe('GO');
  });

  test('classifies GO_MONITOR above 1.0', () => {
    expect(classifyDecision({ severity: 'S2', iar: 1.5 }).code).toBe('GO_MONITOR');
  });

  test('classifies PILOT above 0.7', () => {
    expect(classifyDecision({ severity: 'S2', iar: 0.8 }).code).toBe('PILOT');
  });

  test('classifies WAIT at or below 0.7', () => {
    expect(classifyDecision({ severity: 'S2', iar: 0.7 }).code).toBe('WAIT');
  });

  test('forces VETO for S4', () => {
    const result = classifyDecision({ severity: 'S4', iar: 999 });
    expect(result.code).toBe('VETO');
    expect(result.humanReviewRequired).toBe(true);
  });

  test('flags human review for S3', () => {
    const result = classifyDecision({ severity: 'S3', iar: 2.5 });
    expect(result.code).toBe('GO');
    expect(result.badgeRequired).toBe(true);
  });
});

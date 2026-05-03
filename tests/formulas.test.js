import { describe, expect, test } from 'vitest';

import {
  calcCA_t,
  calcCFE_t,
  calcCG_t,
  calcCHE_t,
  calcCV_t,
  calcIAR
} from '../src/core/formulas.js';

describe('CHE_t - Custo Humano Efetivo', () => {
  test('CLT BR aplica multiplicador 2.0', () => {
    const result = calcCHE_t({
      salary: 60000,
      workerType: 'employee',
      country: 'BR',
      minutesPerTask: 15,
      productiveHours: 1700
    });

    expect(result).toBeCloseTo(17.6470588235, 10);
  });

  test('PJ nao aplica encargos', () => {
    const employee = calcCHE_t({
      salary: 60000,
      workerType: 'employee',
      country: 'BR',
      minutesPerTask: 15
    });
    const pj = calcCHE_t({
      salary: 60000,
      workerType: 'pj',
      country: 'BR',
      minutesPerTask: 15
    });

    expect(pj).toBeCloseTo(employee / 2, 10);
  });

  test('rejeita salary negativo', () => {
    expect(() =>
      calcCHE_t({
        salary: -1000,
        workerType: 'employee',
        country: 'BR',
        minutesPerTask: 15
      })
    ).toThrow(/salary/i);
  });
});

describe('Core formulas', () => {
  test('CA_t retorna o custo direto do agente', () => {
    expect(calcCA_t({ agentCostDirect: 1.5 })).toBe(1.5);
  });

  test('CV_t calcula custo de validacao', () => {
    const result = calcCV_t({
      pctReview: 0.2,
      reviewMinutesPerTask: 5,
      salary: 60000,
      workerType: 'employee',
      country: 'BR'
    });

    expect(result).toBeCloseTo(1.1764705882, 10);
  });

  test('CFE_t aplica posterior Bayes e reversibilidade', () => {
    const result = calcCFE_t({
      errorsObserved: 4,
      sampleSize: 40,
      failureLoss: 200,
      reversibility: 0.7
    });

    expect(result).toBeCloseTo(7.1428571429, 10);
  });

  test('CG_t e zero sem gargalo', () => {
    const result = calcCG_t({
      monthlyVolume: 1000,
      pctReview: 0.2,
      reviewCapacityMonthly: 1500,
      waitingCostPerTask: 8
    });

    expect(result).toBe(0);
  });

  test('CG_t cresce com excesso de revisao', () => {
    const result = calcCG_t({
      monthlyVolume: 2000,
      pctReview: 1,
      reviewCapacityMonthly: 1000,
      waitingCostPerTask: 10
    });

    expect(result).toBe(5);
  });

  test('IAR retorna infinito quando denominador e zero', () => {
    const result = calcIAR({
      che_t: 10,
      ca_t: 0,
      cv_t: 0,
      cfe_t: 0,
      cg_t: 0
    });

    expect(result).toBe(Number.POSITIVE_INFINITY);
  });
});

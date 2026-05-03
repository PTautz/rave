/**
 * Constantes espelhadas do backend Python e do prototipo HTML.
 * Alterar esses valores quebra a paridade do modelo.
 */
export const LABOR_MULTIPLIERS = Object.freeze({
  BR: 2.0,
  US: 1.15,
  EU: 1.4
});

export const PRODUCTIVE_HOURS = 1700;

export const CURRENCY_SYMBOLS = Object.freeze({
  BR: 'R$',
  US: 'USD ',
  EU: 'EUR '
});

export const WORKER_TYPE_MULT = Object.freeze({
  employee: null,
  contractor: 1.0,
  freelancer: 1.0,
  pj: 1.0
});

export const SEVERITY_LEVELS = Object.freeze(['S1', 'S2', 'S3', 'S4']);

export const DECISION_THRESHOLDS = Object.freeze({
  GO: 2.0,
  GO_MONITOR: 1.0,
  PILOT: 0.7
});

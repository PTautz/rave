import { DECISION_THRESHOLDS, SEVERITY_LEVELS } from './constants.js';

/**
 * Classifies the RAVE recommendation from severity and IAR.
 *
 * @param {{ severity: string, iar: number }} input
 * @returns {{ code: 'GO' | 'GO_MONITOR' | 'PILOT' | 'WAIT' | 'VETO', badgeRequired: boolean, humanReviewRequired: boolean }}
 */
export function classifyDecision(input) {
  const { severity, iar } = input;

  if (!SEVERITY_LEVELS.includes(severity)) {
    throw new RangeError(`severity must be one of ${SEVERITY_LEVELS.join(', ')}.`);
  }

  if (severity === 'S4') {
    return {
      code: 'VETO',
      badgeRequired: true,
      humanReviewRequired: true
    };
  }

  if (typeof iar !== 'number' || Number.isNaN(iar)) {
    throw new TypeError('iar must be a number.');
  }

  let code = 'WAIT';
  if (iar > DECISION_THRESHOLDS.GO) {
    code = 'GO';
  } else if (iar > DECISION_THRESHOLDS.GO_MONITOR) {
    code = 'GO_MONITOR';
  } else if (iar > DECISION_THRESHOLDS.PILOT) {
    code = 'PILOT';
  }

  return {
    code,
    badgeRequired: severity === 'S3',
    humanReviewRequired: severity === 'S3'
  };
}

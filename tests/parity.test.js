import { describe, expect, test } from 'vitest';

import parityFixtures from './fixtures/python-outputs.json';
import {
  calcCA_t,
  calcCFE_t,
  calcCG_t,
  calcCHE_t,
  calcCV_t,
  calcIAR
} from '../src/core/formulas.js';

describe('Parity with Python backend fixtures', () => {
  for (const fixture of parityFixtures) {
    test(fixture.name, () => {
      const che_t = calcCHE_t(fixture.inputs);
      const ca_t = calcCA_t({ agentCostDirect: fixture.inputs.agentCostDirect });
      const cv_t = calcCV_t(fixture.inputs);
      const cfe_t = calcCFE_t(fixture.inputs);
      const cg_t = calcCG_t(fixture.inputs);
      const iar = calcIAR({ che_t, ca_t, cv_t, cfe_t, cg_t });

      expect(che_t).toBeCloseTo(fixture.outputs.che_t, 6);
      expect(ca_t).toBeCloseTo(fixture.outputs.ca_t, 6);
      expect(cv_t).toBeCloseTo(fixture.outputs.cv_t, 6);
      expect(cfe_t).toBeCloseTo(fixture.outputs.cfe_t, 6);
      expect(cg_t).toBeCloseTo(fixture.outputs.cg_t, 6);
      expect(iar).toBeCloseTo(fixture.outputs.iar, 6);
    });
  }
});

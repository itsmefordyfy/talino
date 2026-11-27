import { describe, expect, it } from '@jest/globals';

import { codeSuffix, failedAfterPayment } from './purchase-failure';

describe('purchase failure', () => {
  it('treats receipt, network and backend codes as possibly paid', () => {
    for (const code of ['8', '9', '10', '12', '16', '35']) expect(failedAfterPayment(code)).toBe(true);
  });

  it('does not treat store, not-allowed or unknown codes as paid', () => {
    for (const code of ['0', '2', '3', '4', '5', '23']) expect(failedAfterPayment(code)).toBe(false);
    expect(failedAfterPayment(null)).toBe(false);
    expect(failedAfterPayment(undefined)).toBe(false);
  });

  it('names the code at the end of a message', () => {
    expect(codeSuffix('8')).toBe(' (error 8)');
    expect(codeSuffix(undefined)).toBe('');
  });
});

import { describe, expect, it } from '@jest/globals';
import { calculateParkingCharge } from '../src/utils/pricing.js';

const entryTime = new Date('2026-12-16T10:00:00.000Z');
const rate = { hourlyRate: '500.00', minimumCharge: '300.00', minimumBillableDuration: 30, graceMinutes: 10 };

describe('server-side parking pricing', () => {
  it('applies the grace period with a zero charge', () => {
    expect(calculateParkingCharge({ entryTime, exitTime: new Date(entryTime.getTime() + 10 * 60_000), ...rate }))
      .toEqual({ durationMinutes: 10, billableMinutes: 0, amount: '0.00' });
  });

  it('rounds partial hours up and respects the minimum charge', () => {
    expect(calculateParkingCharge({ entryTime, exitTime: new Date(entryTime.getTime() + 11 * 60_000), ...rate }).amount).toBe('500.00');
    expect(calculateParkingCharge({ entryTime, exitTime: new Date(entryTime.getTime() + 61 * 60_000), ...rate }).amount).toBe('1000.00');
    expect(calculateParkingCharge({ entryTime, exitTime: new Date(entryTime.getTime() + 11 * 60_000), ...rate, minimumCharge: '700.00' }).amount).toBe('700.00');
  });

  it('rejects invalid date inputs instead of accepting a client amount', () => {
    expect(() => calculateParkingCharge({ entryTime: 'invalid', exitTime: new Date(), hourlyRate: 1 })).toThrow(TypeError);
  });
});

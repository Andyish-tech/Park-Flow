import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmailOrPhone, isValidVehiclePlate } from '../utils/validators.js';

test('vehicle entry accepts normal registration numbers and rejects invalid values', () => {
  assert.equal(isValidVehiclePlate('RAD 123 A'), true);
  assert.equal(isValidVehiclePlate('AB'), false);
  assert.equal(isValidVehiclePlate('RAD!123'), false);
});

test('login identifier accepts valid email and phone formats', () => {
  assert.equal(isValidEmailOrPhone('alex@example.com'), true);
  assert.equal(isValidEmailOrPhone('+250 788 204 116'), true);
  assert.equal(isValidEmailOrPhone('not-an-identifier'), false);
});

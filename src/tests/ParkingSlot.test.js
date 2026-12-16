import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_BAYS, UPPER_BAYS, makeBays } from '../data/mockParkingSlots.js';
import generateTicket from '../utils/generateTicket.js';

test('parking data creates 48 uniquely numbered bays', () => {
  const bays = makeBays();
  assert.equal(FIRST_BAYS.length + UPPER_BAYS.length, 48);
  assert.equal(bays.length, 48);
  assert.equal(new Set(bays.map(bay => bay.id)).size, 48);
  assert.ok(bays.every(bay => ['available', 'occupied'].includes(bay.status)));
});

test('ticket generator increments the highest current ticket', () => {
  assert.equal(generateTicket([{ ticket: 'PF-1002' }, { ticket: 'PF-1048' }]), 'PF-1049');
});

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/database.js';

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const integration = hasTestDatabase ? describe : describe.skip;
const createdSessionIds = [];
const createdVehicleIds = [];
let facility;
let ownerToken;
let attendantToken;
let cashierToken;
let allocatedSlot;
let createdFacilityId;

integration('MySQL-backed parking acceptance flow', () => {
  beforeAll(async () => {
    await prisma.$connect();
    facility = await prisma.facility.findUnique({ where: { code: 'KIGALI-CITY' } });
    if (!facility) throw new Error('Seed data is missing KIGALI-CITY. Run npm run db:seed first.');
    const password = process.env.SEED_USER_PASSWORD;
    if (!password) throw new Error('SEED_USER_PASSWORD is required to run integration tests.');
    const [owner, attendant, cashier] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ identifier: 'owner@parkflow.local', password }),
      request(app).post('/api/v1/auth/login').send({ identifier: 'attendant@parkflow.local', password }),
      request(app).post('/api/v1/auth/login').send({ identifier: 'cashier@parkflow.local', password }),
    ]);
    expect(owner.status).toBe(200);
    expect(attendant.status).toBe(200);
    expect(cashier.status).toBe(200);
    ownerToken = owner.body.data.accessToken;
    attendantToken = attendant.body.data.accessToken;
    cashierToken = cashier.body.data.accessToken;
  });

  afterAll(async () => {
    if (createdSessionIds.length) await prisma.payment.deleteMany({ where: { sessionId: { in: createdSessionIds } } });
    if (createdSessionIds.length) await prisma.parkingSession.deleteMany({ where: { id: { in: createdSessionIds } } });
    if (createdVehicleIds.length) await prisma.vehicle.deleteMany({ where: { id: { in: createdVehicleIds } } });
    if (createdFacilityId) await prisma.facility.delete({ where: { id: createdFacilityId } }).catch(() => {});
    await prisma.$disconnect();
  });

  it('rejects protected access and role-restricted actions', async () => {
    const anonymous = await request(app).get('/api/v1/auth/me');
    expect(anonymous.status).toBe(401);
    const forbidden = await request(app).post('/api/v1/facilities').set('Authorization', `Bearer ${attendantToken}`).send({});
    expect(forbidden.status).toBe(403);
  });

  it('enforces facility boundaries even when a valid facility id is supplied', async () => {
    const created = await request(app).post('/api/v1/facilities')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'A8 Authorization Test', code: `A8-${Date.now()}`, location: 'Kigali', address: 'Test Road 1', timezone: 'UTC' });
    expect(created.status).toBe(201);
    createdFacilityId = created.body.data.facility.id;

    const response = await request(app).get(`/api/v1/facilities/${createdFacilityId}/slots`)
      .set('Authorization', `Bearer ${attendantToken}`);
    expect(response.status).toBe(403);
  });

  it('registers a unique vehicle, prevents duplicate active parking, and rejects occupied bays', async () => {
    const slots = await request(app).get(`/api/v1/facilities/${facility.id}/slots?status=AVAILABLE&limit=100`)
      .set('Authorization', `Bearer ${attendantToken}`);
    expect(slots.status).toBe(200);
    allocatedSlot = slots.body.data.slots[0];
    const plate = `A8${Date.now().toString().slice(-8)}`;
    const registered = await request(app).post(`/api/v1/facilities/${facility.id}/vehicles`)
      .set('Authorization', `Bearer ${attendantToken}`)
      .send({ registrationNumber: plate, vehicleType: 'CAR', parkingSlotId: allocatedSlot.id });
    expect(registered.status).toBe(201);
    const sessionId = registered.body.data.session.id;
    const vehicleId = registered.body.data.vehicle.id;
    createdSessionIds.push(sessionId);
    createdVehicleIds.push(vehicleId);
    expect(registered.body.data.session.ticketReference).toMatch(/^PF-/);

    const otherSlot = slots.body.data.slots.find((item) => item.id !== allocatedSlot.id);
    const duplicate = await request(app).post(`/api/v1/facilities/${facility.id}/vehicles`)
      .set('Authorization', `Bearer ${attendantToken}`)
      .send({ registrationNumber: plate, vehicleType: 'CAR', parkingSlotId: otherSlot.id });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('VEHICLE_ALREADY_PARKED');

    const occupied = await request(app).post(`/api/v1/facilities/${facility.id}/vehicles`)
      .set('Authorization', `Bearer ${attendantToken}`)
      .send({ registrationNumber: `B8${Date.now().toString().slice(-8)}`, vehicleType: 'CAR', parkingSlotId: allocatedSlot.id });
    expect(occupied.status).toBe(409);
    expect(await prisma.parkingSlot.findUnique({ where: { id: allocatedSlot.id } })).toMatchObject({ status: 'OCCUPIED' });
  });

  it('keeps failed mobile money active, then releases the slot only after successful payment', async () => {
    const sessionId = createdSessionIds[0];
    const pending = await request(app).post(`/api/v1/facilities/${facility.id}/sessions/${sessionId}/payments/mobile-money`)
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(pending.status).toBe(202);

    const failed = await request(app).post(`/api/v1/payments/${pending.body.data.payment.id}/confirm`)
      .set('Authorization', `Bearer ${cashierToken}`).send({ outcome: 'FAILED' });
    expect(failed.status).toBe(200);
    expect(failed.body.data.payment.status).toBe('FAILED');
    expect(await prisma.parkingSession.findUnique({ where: { id: sessionId } })).toMatchObject({ status: 'ACTIVE' });
    expect(await prisma.parkingSlot.findUnique({ where: { id: allocatedSlot.id } })).toMatchObject({ status: 'OCCUPIED' });

    const retry = await request(app).post(`/api/v1/facilities/${facility.id}/sessions/${sessionId}/payments/mobile-money`)
      .set('Authorization', `Bearer ${cashierToken}`);
    const success = await request(app).post(`/api/v1/payments/${retry.body.data.payment.id}/confirm`)
      .set('Authorization', `Bearer ${cashierToken}`).send({ outcome: 'SUCCESS' });
    expect(success.status).toBe(200);
    expect(success.body.data.payment.status).toBe('SUCCESS');
    expect(success.body.data.payment.receiptNumber).toBeTruthy();
    expect(await prisma.parkingSession.findUnique({ where: { id: sessionId } })).toMatchObject({ status: 'COMPLETED' });
    expect(await prisma.parkingSlot.findUnique({ where: { id: allocatedSlot.id } })).toMatchObject({ status: 'AVAILABLE' });

    const receipt = await request(app).get(`/api/v1/receipts/${success.body.data.payment.receiptNumber}`)
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(receipt.status).toBe(200);
    expect(receipt.body.data.receipt.ticketReference).toBe(success.body.data.payment.session.ticketReference);
  });
});

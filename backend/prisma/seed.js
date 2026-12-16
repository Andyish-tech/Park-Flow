import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ quiet: true });

if (process.env.NODE_ENV === 'production' && process.env.SEED_ALLOW_PRODUCTION !== 'true') {
  throw new Error('Refusing to seed production. Set SEED_ALLOW_PRODUCTION=true only for an intentional, reviewed seed run.');
}

const seedPassword = process.env.SEED_USER_PASSWORD;
if (!seedPassword || seedPassword.length < 12) {
  throw new Error('Set SEED_USER_PASSWORD to a private password of at least 12 characters before seeding.');
}

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(seedPassword, 12);
const facilityCode = 'KIGALI-CITY';

try {
  const facility = await prisma.facility.upsert({
    where: { code: facilityCode },
    update: {
      name: 'Kigali City Parking',
      location: 'Kigali',
      address: 'KN 4 Avenue, Kigali, Rwanda',
      description: 'ParkFlow local assessment demonstration facility.',
      timezone: 'Africa/Kigali',
      status: 'ACTIVE',
    },
    create: {
      code: facilityCode,
      name: 'Kigali City Parking',
      location: 'Kigali',
      address: 'KN 4 Avenue, Kigali, Rwanda',
      description: 'ParkFlow local assessment demonstration facility.',
      timezone: 'Africa/Kigali',
    },
  });

  const users = [
    { email: 'owner@parkflow.local', phone: '+250780000001', fullName: 'ParkFlow Owner', role: 'OWNER', facilityId: null },
    { email: 'manager@parkflow.local', phone: '+250780000002', fullName: 'ParkFlow Manager', role: 'MANAGER', facilityId: facility.id },
    { email: 'attendant@parkflow.local', phone: '+250780000003', fullName: 'ParkFlow Attendant', role: 'ATTENDANT', facilityId: facility.id },
    { email: 'cashier@parkflow.local', phone: '+250780000004', fullName: 'ParkFlow Cashier', role: 'CASHIER', facilityId: facility.id },
  ];
  const savedUsers = {};
  for (const user of users) {
    savedUsers[user.role] = await prisma.user.upsert({
      where: { email: user.email },
      update: { ...user, passwordHash, status: 'ACTIVE' },
      create: { ...user, passwordHash },
    });
  }

  const slotNumbers = Array.from({ length: 18 }, (_, index) => `A${String(index + 1).padStart(2, '0')}`);
  for (const [index, slotNumber] of slotNumbers.entries()) {
    const slotStatus = index < 3 ? 'OCCUPIED' : index >= 15 ? 'MAINTENANCE' : 'AVAILABLE';
    await prisma.parkingSlot.upsert({
      where: { facilityId_slotNumber: { facilityId: facility.id, slotNumber } },
      update: { slotType: 'STANDARD', status: slotStatus },
      create: { facilityId: facility.id, slotNumber, slotType: 'STANDARD', status: slotStatus },
    });
  }

  const vehicles = [
    { registrationNumber: 'RAC123A', vehicleType: 'CAR', customerPhone: '+250788100001' },
    { registrationNumber: 'RAE452B', vehicleType: 'SUV', customerPhone: '+250788100002' },
    { registrationNumber: 'RAB781C', vehicleType: 'MOTORCYCLE', customerPhone: '+250788100003' },
    { registrationNumber: 'RAD904D', vehicleType: 'VAN', customerPhone: '+250788100004' },
  ];
  const savedVehicles = [];
  for (const vehicle of vehicles) {
    savedVehicles.push(await prisma.vehicle.upsert({
      where: { facilityId_registrationNumber: { facilityId: facility.id, registrationNumber: vehicle.registrationNumber } },
      update: { ...vehicle },
      create: { facilityId: facility.id, ...vehicle },
    }));
  }

  const slots = await prisma.parkingSlot.findMany({ where: { facilityId: facility.id }, orderBy: { slotNumber: 'asc' } });
  const activeSeeds = [
    { index: 0, ticketReference: 'PF-DEMO-ACTIVE-001' },
    { index: 1, ticketReference: 'PF-DEMO-ACTIVE-002' },
    { index: 2, ticketReference: 'PF-DEMO-ACTIVE-003' },
  ];
  for (const [number, sample] of activeSeeds.entries()) {
    const vehicle = savedVehicles[sample.index];
    const slot = slots.find(({ slotNumber }) => slotNumber === `A0${number + 1}`);
    const entryTime = new Date(Date.now() - (number + 1) * 47 * 60 * 1000);
    await prisma.parkingSession.upsert({
      where: { ticketReference: sample.ticketReference },
      update: {
        facilityId: facility.id, vehicleId: vehicle.id, parkingSlotId: slot.id,
        attendantId: savedUsers.ATTENDANT.id, status: 'ACTIVE', entryTime,
        activeVehicleKey: vehicle.registrationNumber, activeSlotKey: slot.id, exitTime: null,
      },
      create: {
        ticketReference: sample.ticketReference, facilityId: facility.id,
        vehicleId: vehicle.id, parkingSlotId: slot.id, attendantId: savedUsers.ATTENDANT.id,
        status: 'ACTIVE', entryTime, activeVehicleKey: vehicle.registrationNumber, activeSlotKey: slot.id,
      },
    });
  }

  const completedAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const completedSession = await prisma.parkingSession.upsert({
    where: { ticketReference: 'PF-DEMO-COMPLETE-001' },
    update: {
      facilityId: facility.id, vehicleId: savedVehicles[3].id, parkingSlotId: slots[3].id,
      attendantId: savedUsers.ATTENDANT.id, checkedOutById: savedUsers.CASHIER.id,
      status: 'COMPLETED', entryTime: new Date(completedAt.getTime() - 3 * 60 * 60 * 1000),
      exitTime: completedAt, durationMinutes: 180, calculatedAmount: 1500, paidAmount: 1500,
      activeVehicleKey: null, activeSlotKey: null,
    },
    create: {
      ticketReference: 'PF-DEMO-COMPLETE-001', facilityId: facility.id,
      vehicleId: savedVehicles[3].id, parkingSlotId: slots[3].id,
      attendantId: savedUsers.ATTENDANT.id, checkedOutById: savedUsers.CASHIER.id,
      status: 'COMPLETED', entryTime: new Date(completedAt.getTime() - 3 * 60 * 60 * 1000),
      exitTime: completedAt, durationMinutes: 180, calculatedAmount: 1500, paidAmount: 1500,
    },
  });
  await prisma.parkingSlot.update({ where: { id: slots[3].id }, data: { status: 'AVAILABLE' } });
  await prisma.payment.upsert({
    where: { paymentReference: 'PAY-DEMO-COMPLETE-001' },
    update: { sessionId: completedSession.id, amount: 1500, method: 'CASH', status: 'SUCCESS', responsibleUserId: savedUsers.CASHIER.id, receiptNumber: 'RCPT-DEMO-001' },
    create: {
      sessionId: completedSession.id, paymentReference: 'PAY-DEMO-COMPLETE-001',
      receiptNumber: 'RCPT-DEMO-001', amount: 1500, method: 'CASH', status: 'SUCCESS',
      responsibleUserId: savedUsers.CASHIER.id, metadata: { source: 'local-seed' },
    },
  });

  for (const [index, vehicleType] of ['CAR', 'SUV', 'MOTORCYCLE', 'VAN'].entries()) {
    const id = `seed-pricing-${vehicleType.toLowerCase()}`;
    await prisma.pricingRule.upsert({
      where: { id },
      update: { facilityId: facility.id, name: `${vehicleType} hourly`, vehicleType, hourlyRate: 500 + index * 100, minimumCharge: 300, minimumBillableDuration: 30, graceMinutes: 10, active: true },
      create: { id, facilityId: facility.id, name: `${vehicleType} hourly`, vehicleType, hourlyRate: 500 + index * 100, minimumCharge: 300, minimumBillableDuration: 30, graceMinutes: 10, active: true },
    });
  }

  console.info(`Seeded ${facility.name}: ${users.length} role accounts, ${slotNumbers.length} slots, ${vehicles.length} vehicles, four sessions, pricing rules, and a sample payment.`);
  console.info('Local demo accounts: owner@parkflow.local, manager@parkflow.local, attendant@parkflow.local, cashier@parkflow.local. Their shared password is the value of SEED_USER_PASSWORD used for this seed run.');
} finally {
  await prisma.$disconnect();
}


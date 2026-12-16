import { describe, expect, it } from '@jest/globals';
import { readFile } from 'node:fs/promises';
import { storeVehiclePhoto, removeVehiclePhoto } from '../src/middleware/vehicle-upload.middleware.js';
import { normalizeRegistrationNumber } from '../src/modules/vehicles/vehicle.service.js';
import { assertFacilityAccess } from '../src/services/facility-access.service.js';
import { AppError } from '../src/utils/AppError.js';

describe('vehicle registration helpers', () => {
  it('normalizes registration numbers consistently', () => {
    expect(normalizeRegistrationNumber(' ra-123 ab ')).toBe('RA123AB');
  });

  it('stores only image data with recognized file signatures', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ0QAAAAASUVORK5CYII=', 'base64');
    const file = await storeVehiclePhoto({ buffer: png, mimetype: 'image/png' });
    expect(file).toMatch(/^[\da-f-]{36}\.png$/i);
    expect((await readFile(`uploads/vehicles/${file}`)).equals(png)).toBe(true);
    await removeVehiclePhoto(file);
    await expect(readFile(`uploads/vehicles/${file}`)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('rejects mismatched or unsupported image content', async () => {
    await expect(storeVehiclePhoto({ buffer: Buffer.from('not an image'), mimetype: 'image/png' }))
      .rejects.toMatchObject({ status: 415, code: 'INVALID_IMAGE_CONTENT' });
  });
});

describe('facility authorization', () => {
  const facility = { id: 'facility-1', status: 'ACTIVE' };
  const db = { facility: { findUnique: async () => facility } };

  it('allows the assigned staff member and a global owner', async () => {
    await expect(assertFacilityAccess({ role: 'ATTENDANT', facilityId: facility.id }, facility.id, db)).resolves.toBe(facility);
    await expect(assertFacilityAccess({ role: 'OWNER', facilityId: null }, facility.id, db)).resolves.toBe(facility);
  });

  it('rejects a manipulated facility id', async () => {
    await expect(assertFacilityAccess({ role: 'ATTENDANT', facilityId: 'another-facility' }, facility.id, db))
      .rejects.toBeInstanceOf(AppError);
  });
});


import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const allowedExtensions = new Set(['jpg', 'png', 'webp']);

export const uploadVehiclePhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_request, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) return callback(new AppError(415, 'UNSUPPORTED_IMAGE_TYPE', 'Only JPEG, PNG, and WebP images are accepted.'));
    return callback(null, true);
  },
});

export async function storeVehiclePhoto(file) {
  if (!file) return null;
  const detected = await fileTypeFromBuffer(file.buffer);
  if (!detected || !allowedMimeTypes.has(detected.mime) || !allowedExtensions.has(detected.ext)) {
    throw new AppError(415, 'INVALID_IMAGE_CONTENT', 'The uploaded file is not a supported image.');
  }

  const directory = path.resolve(process.cwd(), env.UPLOAD_DIR);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const filename = `${randomUUID()}.${detected.ext}`;
  const target = path.resolve(directory, filename);
  if (path.dirname(target) !== directory) throw new AppError(400, 'INVALID_UPLOAD_PATH', 'The upload path is invalid.');
  await writeFile(target, file.buffer, { flag: 'wx', mode: 0o600 });
  return filename;
}

export async function removeVehiclePhoto(filename) {
  if (!filename || path.basename(filename) !== filename) return;
  const target = path.resolve(process.cwd(), env.UPLOAD_DIR, filename);
  await unlink(target).catch(() => {});
}

export function vehiclePhotoPath(filename) {
  if (!filename || path.basename(filename) !== filename || !/^[\da-f-]{36}\.(jpg|png|webp)$/i.test(filename)) {
    throw new AppError(404, 'PHOTO_NOT_FOUND', 'The vehicle photo was not found.');
  }
  return path.resolve(process.cwd(), env.UPLOAD_DIR, filename);
}

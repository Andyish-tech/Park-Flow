import { prisma } from '../config/database.js';

export async function recordAudit(data, db = prisma) {
  const { metadata = {}, ...fields } = data;
  return db.auditLog.create({ data: { ...fields, metadata } });
}

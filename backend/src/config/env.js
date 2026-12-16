import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith('mysql://'), {
    message: 'DATABASE_URL must use the mysql:// protocol',
  }),
  FRONTEND_URL: z.string().url(),
  API_PUBLIC_URL: z.string().url().default('http://localhost:5000'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must contain at least 32 characters'),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/, 'JWT_EXPIRES_IN must be a positive duration such as 1h or 7d').default('1d'),
  UPLOAD_DIR: z.string().min(1).default('uploads/vehicles'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`);
  throw new Error(`Invalid backend environment configuration:\n${issues.join('\n')}`);
}

export const env = Object.freeze(parsed.data);

import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { checkDatabaseConnection } from './config/database.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { createHealthRouter } from './routes/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import facilityRoutes from './modules/facilities/facility.routes.js';
import userRoutes from './modules/users/user.routes.js';
import parkingSlotRoutes from './modules/parking-slots/slot.routes.js';
import vehicleRoutes from './modules/vehicles/vehicle.routes.js';
import pricingRoutes from './modules/pricing/pricing.routes.js';
import sessionRoutes from './modules/sessions/session.routes.js';
import paymentRoutes from './modules/payments/payment.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
import auditRoutes from './modules/audit-logs/audit.routes.js';

export function createApp({ checkDatabase = checkDatabaseConnection } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || origin === env.FRONTEND_URL) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  }));
  app.use((request, response, next) => {
    const startedAt = Date.now();
    response.on('finish', () => console.info(JSON.stringify({
      level: 'info',
      event: 'http_request',
      method: request.method,
      path: request.path,
      statusCode: response.statusCode,
      durationMs: Date.now() - startedAt,
    })));
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) => response.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' },
    }),
  }));

  app.get('/api-docs.json', (_request, response) => response.json(swaggerSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
  app.use('/api/v1', createHealthRouter(checkDatabase));
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/facilities', facilityRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1', parkingSlotRoutes);
  app.use('/api/v1', vehicleRoutes);
  app.use('/api/v1', pricingRoutes);
  app.use('/api/v1', sessionRoutes);
  app.use('/api/v1', paymentRoutes);
  app.use('/api/v1', dashboardRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/audit-logs', auditRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export const app = createApp();

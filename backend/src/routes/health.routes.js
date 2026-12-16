import { Router } from 'express';
import { env } from '../config/env.js';

export function createHealthRouter(checkDatabase) {
  const router = Router();

  /**
   * @openapi
   * /health:
   *   get:
   *     summary: Check API and database availability
   *     tags: [System]
   *     responses:
   *       200:
   *         description: API and database are available
   *       503:
   *         description: API is running but the database is unavailable
   */
  router.get('/health', async (_request, response) => {
    let databaseStatus = 'connected';
    try {
      await checkDatabase();
    } catch {
      databaseStatus = 'disconnected';
    }

    const healthy = databaseStatus === 'connected';
    response.status(healthy ? 200 : 503).json({
      success: healthy,
      data: {
        status: healthy ? 'ok' : 'degraded',
        environment: env.NODE_ENV,
        database: { status: databaseStatus },
        timestamp: new Date().toISOString(),
      },
    });
  });

  return router;
}

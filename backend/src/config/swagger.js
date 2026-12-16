import swaggerJSDoc from 'swagger-jsdoc';
import { env } from './env.js';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'ParkFlow API',
      version: '1.0.0',
      description: 'Versioned API foundation for the ParkFlow parking management platform.',
    },
    servers: [{ url: `http://localhost:${env.PORT}/api/v1`, description: 'Local API' }],
  },
  apis: ['./src/routes/*.js'],
});

import swaggerJSDoc from 'swagger-jsdoc';
import { openApiDefinition } from './openapi.js';

export const swaggerSpec = swaggerJSDoc({ definition: openApiDefinition, apis: [] });

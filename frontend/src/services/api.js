const configuredBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const API_BASE_URL = configuredBase.replace(/\/$/, '');
export const API_VERSION_PREFIX = '/api/v1';

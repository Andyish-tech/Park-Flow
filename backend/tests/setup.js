process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '5000';
process.env.DATABASE_URL ??= 'mysql://test:test@127.0.0.1:3306/parkflow_test';
process.env.FRONTEND_URL ??= 'http://localhost:5173';
process.env.JWT_SECRET ??= 'test-only-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN ??= '1d';
process.env.UPLOAD_DIR ??= 'uploads/vehicles';

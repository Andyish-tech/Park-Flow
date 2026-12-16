process.env.NODE_ENV = 'test';
process.env.PORT ??= '5000';
process.env.FRONTEND_URL ??= 'http://localhost:5173';
process.env.API_PUBLIC_URL ??= 'http://localhost:5000';
process.env.JWT_SECRET ??= 'test-only-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN ??= '1d';
process.env.UPLOAD_DIR ??= 'uploads/vehicles';

if (process.env.TEST_DATABASE_URL) {
  const databaseName = new URL(process.env.TEST_DATABASE_URL).pathname.replace(/^\//, '');
  if (databaseName !== 'parkflow_test') {
    throw new Error('TEST_DATABASE_URL must target the isolated parkflow_test database.');
  }
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else {
  process.env.DATABASE_URL ??= 'mysql://test:test@127.0.0.1:3306/parkflow_unit_test_only';
}

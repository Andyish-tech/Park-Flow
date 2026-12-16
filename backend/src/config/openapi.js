import { env } from './env.js';

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const response = (description, schema = ref('ApiResponse')) => ({ description, content: { 'application/json': { schema } } });
const body = (schema, description = 'JSON request body') => ({ required: true, description, content: { 'application/json': { schema } } });
const pathParam = (name, description = `${name} identifier`) => ({ name, in: 'path', required: true, description, schema: { type: 'string' } });
const queryParam = (name, description, schema = { type: 'string' }, required = false) => ({ name, in: 'query', required, description, schema });
const errors = {
  '400': response('Invalid request data.', ref('ErrorResponse')),
  '401': response('Authentication required or token invalid.', ref('ErrorResponse')),
  '403': response('Role or facility access denied.', ref('ErrorResponse')),
  '404': response('Requested record not found.', ref('ErrorResponse')),
  '409': response('State or uniqueness conflict.', ref('ErrorResponse')),
  '500': response('Unexpected server error.', ref('ErrorResponse')),
};
function op(summary, tag, roles, options = {}) {
  const description = options.description ?? (options.public ? 'Public endpoint.' : `Requires a Bearer access token. Allowed roles: ${roles.join(', ')}.`);
  return {
    tags: [tag], summary, description,
    security: options.public ? [] : [{ BearerAuth: [] }],
    ...(options.parameters ? { parameters: options.parameters } : {}),
    ...(options.requestBody ? { requestBody: options.requestBody } : {}),
    responses: {
      ...(options.status === '201' ? { '201': response(options.success ?? 'Created.', options.responseSchema ?? ref('ApiResponse')) } : {}),
      ...(options.status === '202' ? { '202': response(options.success ?? 'Accepted.', options.responseSchema ?? ref('ApiResponse')) } : {}),
      ...(options.status === '503' ? { '503': response(options.success ?? 'API running with database unavailable.', ref('HealthResponse')) } : {}),
      '200': response(options.success ?? 'Request completed.', options.responseSchema ?? ref('ApiResponse')),
      ...errors,
      ...(options.extraResponses ?? {}),
    },
  };
}

const facility = pathParam('facilityId');
const slot = pathParam('slotId');
const user = pathParam('userId');
const vehicle = pathParam('vehicleId');
const session = pathParam('sessionId');
const payment = pathParam('paymentId');
const rule = pathParam('ruleId');
const auditLog = pathParam('logId');
const facilityQuery = queryParam('facilityId', 'Authorized facility id.', { type: 'string' }, true);
const pageQuery = [queryParam('page', '1-based page index.', { type: 'integer', minimum: 1 }), queryParam('limit', 'Page size (maximum 100).', { type: 'integer', minimum: 1, maximum: 100 })];

export const openApiDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'ParkFlow API',
    version: '1.0.0',
    description: 'Parking operations API for ParkFlow. Mobile Money is simulated; no real payment provider is connected. All timestamps are UTC ISO-8601 values.',
  },
  servers: [{ url: `${env.API_PUBLIC_URL}/api/v1`, description: env.NODE_ENV === 'production' ? 'Configured API server' : 'Local API server' }],
  tags: [
    { name: 'System' }, { name: 'Authentication' }, { name: 'Facilities' }, { name: 'Users' },
    { name: 'Parking slots' }, { name: 'Vehicles' }, { name: 'Pricing' }, { name: 'Sessions' },
    { name: 'Payments' }, { name: 'Dashboard' }, { name: 'Reports' }, { name: 'Audit logs' },
  ],
  paths: {
    '/health': {
      get: op('Check API and MySQL connectivity', 'System', [], { public: true, status: '503', responseSchema: ref('HealthResponse') }),
    },
    '/auth/login': {
      post: op('Sign in with email or phone and password', 'Authentication', [], { public: true, requestBody: body(ref('LoginRequest')), responseSchema: ref('LoginResponse'), extraResponses: { '429': response('Login attempt limit reached.', ref('ErrorResponse')) } }),
    },
    '/auth/logout': { post: op('Invalidate the current user token version', 'Authentication', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER']) },
    '/auth/me': { get: op('Read the current user profile', 'Authentication', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { responseSchema: ref('User') }) },
    '/facilities': {
      get: op('List facilities visible to the current user', 'Facilities', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER']),
      post: op('Create a facility', 'Facilities', ['OWNER'], { status: '201', requestBody: body(ref('FacilityInput')) }),
    },
    '/facilities/{facilityId}': {
      get: op('Read an authorized facility', 'Facilities', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility] }),
      patch: op('Update facility details', 'Facilities', ['OWNER', 'MANAGER'], { parameters: [facility], requestBody: body(ref('FacilityUpdate')) }),
    },
    '/facilities/{facilityId}/status': {
      patch: op('Activate or deactivate a facility', 'Facilities', ['OWNER'], { parameters: [facility], requestBody: body({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } } }) }),
    },
    '/users': {
      get: op('List authorized staff accounts', 'Users', ['OWNER', 'MANAGER'], { parameters: [facilityQuery, ...pageQuery] }),
      post: op('Create a staff account', 'Users', ['OWNER', 'MANAGER'], { status: '201', requestBody: body(ref('UserCreateRequest')) }),
    },
    '/users/{userId}': {
      get: op('Read a staff account', 'Users', ['OWNER', 'MANAGER'], { parameters: [user] }),
      patch: op('Update a staff account', 'Users', ['OWNER', 'MANAGER'], { parameters: [user], requestBody: body(ref('UserUpdateRequest')) }),
    },
    '/facilities/{facilityId}/slots': {
      get: op('List and filter facility parking slots', 'Parking slots', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, queryParam('status', 'Filter by availability.', { type: 'string', enum: ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'] }), queryParam('slotType', 'Filter by slot type.', { type: 'string', enum: ['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE'] }), ...pageQuery] }),
      post: op('Create one or more parking slots', 'Parking slots', ['OWNER', 'MANAGER'], { parameters: [facility], status: '201', requestBody: body(ref('SlotCreateRequest')) }),
    },
    '/facilities/{facilityId}/slots/{slotId}': {
      get: op('Read a parking slot', 'Parking slots', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, slot] }),
      patch: op('Update an unoccupied parking slot', 'Parking slots', ['OWNER', 'MANAGER'], { parameters: [facility, slot], requestBody: body(ref('SlotUpdateRequest')) }),
    },
    '/facilities/{facilityId}/slots/{slotId}/status': {
      patch: op('Mark an unoccupied slot available or under maintenance', 'Parking slots', ['OWNER', 'MANAGER'], { parameters: [facility, slot], requestBody: body({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'] } } }) }),
    },
    '/vehicles': {
      get: op('Search facility vehicles', 'Vehicles', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facilityQuery, queryParam('registrationNumber', 'Search normalized plate text.'), queryParam('vehicleType', 'Filter vehicle type.'), ...pageQuery] }),
    },
    '/facilities/{facilityId}/vehicles': {
      post: op('Register a vehicle, allocate a slot, and create an active ticket', 'Vehicles', ['OWNER', 'MANAGER', 'ATTENDANT'], { parameters: [facility], status: '201', description: 'Multipart form data. Optional `photo` must contain JPEG, PNG, or WebP image data no larger than 5 MB. Registration and slot allocation are transactional.', requestBody: { required: true, content: { 'multipart/form-data': { schema: ref('VehicleRegistrationRequest') } } } }),
    },
    '/vehicles/{vehicleId}': {
      get: op('Read a vehicle', 'Vehicles', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [vehicle], responseSchema: ref('Vehicle') }),
      patch: op('Update vehicle type or customer phone', 'Vehicles', ['OWNER', 'MANAGER'], { parameters: [vehicle], requestBody: body(ref('VehicleUpdateRequest')) }),
    },
    '/vehicles/{vehicleId}/photo': {
      get: op('Retrieve a stored vehicle image after facility authorization', 'Vehicles', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [vehicle], responseSchema: { type: 'string', format: 'binary' } }),
    },
    '/facilities/{facilityId}/pricing-rules': {
      get: op('List facility pricing rules', 'Pricing', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility] }),
      post: op('Create an effective-dated pricing rule', 'Pricing', ['OWNER', 'MANAGER'], { parameters: [facility], status: '201', requestBody: body(ref('PricingRuleInput')) }),
    },
    '/facilities/{facilityId}/pricing-rules/{ruleId}': {
      get: op('Read a pricing rule', 'Pricing', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, rule] }),
      patch: op('Update a pricing rule', 'Pricing', ['OWNER', 'MANAGER'], { parameters: [facility, rule], requestBody: body(ref('PricingRuleUpdate')) }),
    },
    '/sessions': {
      get: op('Search sessions by facility, ticket, plate, status, or date', 'Sessions', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facilityQuery, queryParam('status', 'Session state.'), queryParam('registrationNumber', 'Normalized vehicle registration.'), queryParam('ticketReference', 'Ticket text search.'), queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.'), ...pageQuery] }),
    },
    '/sessions/active': {
      get: op('List active sessions for an authorized facility', 'Sessions', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facilityQuery, ...pageQuery] }),
    },
    '/facilities/{facilityId}/sessions/{sessionId}': {
      get: op('Read an authorized parking session', 'Sessions', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, session] }),
    },
    '/facilities/{facilityId}/sessions/{sessionId}/checkout': {
      post: op('Calculate checkout duration and due amount on the server', 'Sessions', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, session], description: 'Creates a checkout audit event and returns a pricing preview. Amounts and durations supplied by clients are ignored; this request does not release the slot.' }),
    },
    '/payments': {
      get: op('List facility payment attempts', 'Payments', ['OWNER', 'MANAGER', 'CASHIER', 'ATTENDANT'], { parameters: [facilityQuery, queryParam('status', 'Payment state.'), queryParam('method', 'Payment method.'), queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.'), ...pageQuery] }),
    },
    '/facilities/{facilityId}/sessions/{sessionId}/payments/cash': {
      post: op('Record a cash payment and complete checkout', 'Payments', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, session], status: '201', description: 'Server-calculated amount only. Payment, session completion, and slot release are committed in one database transaction.' }),
    },
    '/facilities/{facilityId}/sessions/{sessionId}/payments/mobile-money': {
      post: op('Create a simulated mobile-money payment request', 'Payments', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facility, session], status: '202', description: 'Simulation only; this endpoint does not call a real provider. It creates a pending payment using the server-calculated amount.' }),
    },
    '/payments/{paymentId}/confirm': {
      post: op('Confirm a simulated mobile-money outcome', 'Payments', ['OWNER', 'MANAGER', 'CASHIER'], { parameters: [payment], requestBody: body({ type: 'object', required: ['outcome'], properties: { outcome: { type: 'string', enum: ['SUCCESS', 'FAILED'] } } }), description: 'Simulated outcome only. A failed payment leaves the session active and its slot occupied.' }),
    },
    '/facilities/{facilityId}/payments/{paymentId}': {
      get: op('Read a payment attempt', 'Payments', ['OWNER', 'MANAGER', 'CASHIER', 'ATTENDANT'], { parameters: [facility, payment] }),
    },
    '/facilities/{facilityId}/payments/{paymentId}/receipt': {
      get: op('Retrieve the receipt for a successful payment', 'Payments', ['OWNER', 'MANAGER', 'CASHIER', 'ATTENDANT'], { parameters: [facility, payment], responseSchema: ref('Receipt') }),
    },
    '/receipts/{receiptNumber}': {
      get: op('Retrieve a receipt by its unique number', 'Payments', ['OWNER', 'MANAGER', 'CASHIER', 'ATTENDANT'], { parameters: [pathParam('receiptNumber')] , responseSchema: ref('Receipt') }),
    },
    '/dashboard': {
      get: op('Read facility slot, session, vehicle, and revenue metrics', 'Dashboard', ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'], { parameters: [facilityQuery] }),
    },
    '/reports/sessions': {
      get: op('Read or export a paginated session report', 'Reports', ['OWNER', 'MANAGER', 'ATTENDANT'], { parameters: [facilityQuery, queryParam('status', 'Session state.'), queryParam('registrationNumber', 'Normalized vehicle registration.'), queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.'), ...pageQuery, queryParam('format', 'Use csv to download a CSV report.', { type: 'string', enum: ['json', 'csv'] })], extraResponses: { '200': { description: 'JSON page or CSV attachment.', content: { 'application/json': { schema: ref('ApiResponse') }, 'text/csv': { schema: { type: 'string' } } } } } }),
    },
    '/reports/payments': {
      get: op('Read or export a paginated payment report', 'Reports', ['OWNER', 'MANAGER', 'CASHIER'], { parameters: [facilityQuery, queryParam('status', 'Payment state.'), queryParam('method', 'Payment method.'), queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.'), ...pageQuery, queryParam('format', 'Use csv to download a CSV report.', { type: 'string', enum: ['json', 'csv'] })], extraResponses: { '200': { description: 'JSON page or CSV attachment.', content: { 'application/json': { schema: ref('ApiResponse') }, 'text/csv': { schema: { type: 'string' } } } } } }),
    },
    '/reports/revenue': { get: op('Aggregate successful revenue by UTC day and method', 'Reports', ['OWNER', 'MANAGER', 'CASHIER'], { parameters: [facilityQuery, queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.')] }) },
    '/reports/occupancy': { get: op('Calculate utilization from sessions overlapping the UTC period', 'Reports', ['OWNER', 'MANAGER'], { parameters: [facilityQuery, queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.')] }) },
    '/audit-logs': { get: op('Read paginated facility audit history', 'Audit logs', ['OWNER', 'MANAGER'], { parameters: [facilityQuery, queryParam('action', 'Filter by audit action.'), queryParam('entityType', 'Filter by entity type.'), queryParam('from', 'UTC ISO-8601 start time.'), queryParam('to', 'UTC ISO-8601 end time.'), ...pageQuery] }) },
    '/audit-logs/{facilityId}/{logId}': { get: op('Read a specific facility audit event', 'Audit logs', ['OWNER', 'MANAGER'], { parameters: [facility, auditLog] }) },
  },
  components: {
    securitySchemes: { BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Use the accessToken returned by POST /auth/login. Logout increments tokenVersion and invalidates existing access tokens.' } },
    schemas: {
      ApiResponse: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object', additionalProperties: true } } },
      ErrorResponse: { type: 'object', required: ['success', 'error'], properties: { success: { type: 'boolean', example: false }, error: { type: 'object', required: ['code', 'message'], properties: { code: { type: 'string' }, message: { type: 'string' }, details: { type: 'array', items: { type: 'object', additionalProperties: true } } } } } },
      HealthResponse: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object', properties: { status: { type: 'string', enum: ['ok', 'degraded'] }, environment: { type: 'string' }, database: { type: 'object', properties: { status: { type: 'string', enum: ['connected', 'disconnected'] } } }, timestamp: { type: 'string', format: 'date-time' } } } } },
      User: { type: 'object', required: ['id', 'fullName', 'email', 'role', 'status'], properties: { id: { type: 'string' }, fullName: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string', nullable: true }, role: { type: 'string', enum: ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'] }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] }, facilityId: { type: 'string', nullable: true }, createdAt: { type: 'string', format: 'date-time' } } },
      LoginRequest: { type: 'object', required: ['identifier', 'password'], properties: { identifier: { type: 'string', description: 'Email address or phone number.' }, password: { type: 'string', format: 'password' } } },
      LoginResponse: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object', properties: { accessToken: { type: 'string' }, tokenType: { type: 'string', example: 'Bearer' }, expiresIn: { type: 'string' }, user: ref('User') } } } },
      UserCreateRequest: { type: 'object', required: ['fullName', 'email', 'password', 'role'], properties: { fullName: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' }, phone: { type: 'string', nullable: true }, password: { type: 'string', minLength: 12, format: 'password' }, role: { type: 'string', enum: ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'] }, facilityId: { type: 'string', nullable: true } } },
      UserUpdateRequest: { type: 'object', properties: { fullName: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string', nullable: true }, role: { type: 'string', enum: ['OWNER', 'MANAGER', 'ATTENDANT', 'CASHIER'] }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] }, facilityId: { type: 'string', nullable: true } } },
      Facility: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, code: { type: 'string' }, location: { type: 'string' }, address: { type: 'string' }, description: { type: 'string', nullable: true }, timezone: { type: 'string' }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      FacilityInput: { type: 'object', required: ['name', 'code', 'location', 'address'], properties: { name: { type: 'string' }, code: { type: 'string' }, location: { type: 'string' }, address: { type: 'string' }, description: { type: 'string' }, timezone: { type: 'string', default: 'UTC' } } },
      FacilityUpdate: { type: 'object', properties: { name: { type: 'string' }, location: { type: 'string' }, address: { type: 'string' }, description: { type: 'string', nullable: true }, timezone: { type: 'string' } } },
      ParkingSlot: { type: 'object', properties: { id: { type: 'string' }, facilityId: { type: 'string' }, slotNumber: { type: 'string' }, slotType: { type: 'string', enum: ['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE'] }, status: { type: 'string', enum: ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'] } } },
      SlotCreateRequest: { type: 'object', required: ['slotNumbers'], properties: { slotNumbers: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 200 }, slotType: { type: 'string', enum: ['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE'] } } },
      SlotUpdateRequest: { type: 'object', properties: { slotNumber: { type: 'string' }, slotType: { type: 'string', enum: ['STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE'] } } },
      Vehicle: { type: 'object', properties: { id: { type: 'string' }, facilityId: { type: 'string' }, registrationNumber: { type: 'string' }, vehicleType: { type: 'string', enum: ['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER'] }, customerPhone: { type: 'string', nullable: true }, photoReference: { type: 'string', nullable: true } } },
      VehicleRegistrationRequest: { type: 'object', required: ['registrationNumber', 'vehicleType', 'parkingSlotId'], properties: { registrationNumber: { type: 'string', description: 'Spaces and hyphens are removed; letters are uppercased.' }, vehicleType: { type: 'string', enum: ['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER'] }, customerPhone: { type: 'string', nullable: true }, parkingSlotId: { type: 'string' }, photo: { type: 'string', format: 'binary' } } },
      VehicleUpdateRequest: { type: 'object', properties: { vehicleType: { type: 'string', enum: ['MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER'] }, customerPhone: { type: 'string', nullable: true } } },
      ParkingSession: { type: 'object', properties: { id: { type: 'string' }, ticketReference: { type: 'string' }, facilityId: { type: 'string' }, vehicleId: { type: 'string' }, parkingSlotId: { type: 'string' }, entryTime: { type: 'string', format: 'date-time' }, exitTime: { type: 'string', format: 'date-time', nullable: true }, durationMinutes: { type: 'integer', nullable: true }, calculatedAmount: { type: 'string', nullable: true }, paidAmount: { type: 'string' }, status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'] } } },
      CheckoutSummary: { type: 'object', properties: { sessionId: { type: 'string' }, ticketReference: { type: 'string' }, entryTime: { type: 'string', format: 'date-time' }, checkoutTime: { type: 'string', format: 'date-time' }, durationMinutes: { type: 'integer' }, billableMinutes: { type: 'integer' }, amountDue: { type: 'string' }, currency: { type: 'string' }, pricingRuleId: { type: 'string' } } },
      Payment: { type: 'object', properties: { id: { type: 'string' }, paymentReference: { type: 'string' }, receiptNumber: { type: 'string', nullable: true }, amount: { type: 'string' }, currency: { type: 'string' }, method: { type: 'string', enum: ['CASH', 'MOBILE_MONEY'] }, status: { type: 'string', enum: ['PENDING', 'SUCCESS', 'FAILED', 'VOIDED'] }, responsibleUserId: { type: 'string', nullable: true }, transactionDate: { type: 'string', format: 'date-time' } } },
      Receipt: { type: 'object', properties: { receiptNumber: { type: 'string' }, paymentReference: { type: 'string' }, ticketReference: { type: 'string' }, vehicleRegistration: { type: 'string' }, facilityName: { type: 'string' }, slotNumber: { type: 'string' }, entryTime: { type: 'string', format: 'date-time' }, exitTime: { type: 'string', format: 'date-time' }, durationMinutes: { type: 'integer' }, amountPaid: { type: 'string' }, currency: { type: 'string' }, paymentMethod: { type: 'string' }, paymentStatus: { type: 'string' }, transactionDate: { type: 'string', format: 'date-time' } } },
      PricingRule: { type: 'object', properties: { id: { type: 'string' }, facilityId: { type: 'string' }, name: { type: 'string' }, vehicleType: { type: 'string', nullable: true }, hourlyRate: { type: 'string' }, minimumCharge: { type: 'string' }, minimumBillableDuration: { type: 'integer' }, graceMinutes: { type: 'integer' }, currency: { type: 'string' }, effectiveDate: { type: 'string', format: 'date-time' }, effectiveUntil: { type: 'string', format: 'date-time', nullable: true }, active: { type: 'boolean' } } },
      PricingRuleInput: { type: 'object', required: ['name', 'hourlyRate'], properties: { name: { type: 'string' }, vehicleType: { type: 'string', nullable: true }, hourlyRate: { type: 'number', minimum: 0 }, minimumCharge: { type: 'number', minimum: 0 }, minimumBillableDuration: { type: 'integer', minimum: 1 }, graceMinutes: { type: 'integer', minimum: 0 }, currency: { type: 'string', minLength: 3, maxLength: 3 }, effectiveDate: { type: 'string', format: 'date-time' }, effectiveUntil: { type: 'string', format: 'date-time', nullable: true }, active: { type: 'boolean' } } },
      PricingRuleUpdate: { allOf: [ref('PricingRuleInput')] },
      AuditLog: { type: 'object', properties: { id: { type: 'string' }, facilityId: { type: 'string', nullable: true }, userId: { type: 'string', nullable: true }, action: { type: 'string' }, entityType: { type: 'string' }, entityId: { type: 'string', nullable: true }, description: { type: 'string' }, metadata: { type: 'object', additionalProperties: true }, timestamp: { type: 'string', format: 'date-time' } } },
    },
  },
};

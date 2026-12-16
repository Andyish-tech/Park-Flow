# API documentation

The REST API is versioned under `/api/v1`. An OpenAPI 3.0 document is served through Swagger UI at `/api/docs` while the backend runs.

## Implemented endpoint

### `GET /api/v1/health`

Reports API process state, configured runtime environment, MySQL connectivity, and a UTC timestamp. It returns HTTP 200 when the database probe succeeds and HTTP 503 when the API is running but MySQL cannot be reached. It never returns a connection string, credential, or secret.

Example healthy response:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "environment": "development",
    "database": { "status": "connected" },
    "timestamp": "2026-01-01T12:00:00.000Z"
  }
}
```

The timestamp is generated at request time; the example is illustrative. Unknown routes return a JSON 404. Auth, vehicles, parking sessions, checkout, payments, reports, and audit operations are intentionally deferred.

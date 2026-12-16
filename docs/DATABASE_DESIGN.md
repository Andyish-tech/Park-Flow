# Database design

## Database choice

MySQL 8 is the required relational database for the assessment. Prisma provides a typed schema, migration tooling, and referential integrity while keeping the Node.js API on one persistence layer. The backend reads its connection string from `DATABASE_URL` and does not embed credentials in source.

## Initial entities

| Model | Purpose and constraints |
| --- | --- |
| `User` | Staff identity, unique email and optional unique phone, password hash, active flag, one required role, and optional facility assignment. |
| `Facility` | Parking location with unique code, address, timezone, and relationships to assigned users, slots, vehicles, sessions, pricing, and logs. |
| `ParkingSlot` | Facility-owned bay; code is unique within that facility; status and optional vehicle-type suitability are indexed. |
| `Vehicle` | Facility-scoped plate and vehicle type; plate is unique within its facility. |
| `ParkingSession` | Ticket, facility, vehicle, slot, optional check-in/out staff, status, timestamps, and private photo paths. Restrictive foreign keys protect historical records. |
| `Payment` | One record per session, decimal amount/currency, method, status, optional unique transaction reference and processor. |
| `PricingRule` | Facility-specific hourly rate, optional vehicle type, grace period, effective dates, and active status. |
| `AuditLog` | Optional facility and actor references plus action/entity metadata, indexed by time and target. This defines storage only; no audit-writing behavior is included. |

The required roles are `OWNER`, `MANAGER`, `ATTENDANT`, and `CASHIER`. In this initial schema, a user has at most one directly assigned facility through `User.facilityId`; the optional assignment supports unassigned owners while facility-scoped roles can be associated with a location. If multi-facility membership for a single user is confirmed as a later assessment requirement, it can be migrated to an explicit membership join model.

## Relationship outline

- A facility owns many slots, vehicles, sessions, pricing rules, and users.
- A vehicle and a parking slot can appear in many historical sessions.
- A session belongs to one facility, one vehicle, and one slot; it can have one payment.
- Staff can be associated with check-in, check-out, payment, and audit records.
- Foreign keys use cascade only for facility-owned configuration records; historical sessions and payments use restrictive deletes, and optional staff/log references are set null.

All mutable records have `createdAt` and `updatedAt`; audit records have immutable creation time. Composite indexes support facility/status and facility/type lookups. Monetary values use fixed-precision decimals. Photo paths are references to private files, not public URLs.

The schema is a foundation only: it does not define authentication, parking workflows, billing rules, or audit event generation.

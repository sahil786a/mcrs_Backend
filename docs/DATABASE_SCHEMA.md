# Database Schema — Draft for Approval

Database: `multi_client_review_system`

## `admins`
- `name`: string, required
- `email`: string, required, normalized, unique
- `passwordHash`: string, required
- `role`: `super_admin`
- `isActive`: boolean, default true
- `tokenVersion`: number, default 0 (if approved)
- `lastLoginAt`: date, nullable
- timestamps

Indexes:
- unique index on normalized email.

## `clients`
- `publicId`: random unpredictable string, unique
- `clientName`: string, required
- `businessName`: string, required
- `businessSlug`: unique slug
- `reviewCollection`: unique server-generated collection name
- `logo`: `{ filename, path }` or storage-provider-neutral metadata
- `gmbUrl`: validated URL
- `status`: `active | inactive`
- timestamps

Indexes:
- unique `publicId`
- unique `businessSlug`
- unique `reviewCollection`
- optional text/search indexes only if justified.

## Dynamic per-client review collections
Example collection: `hotel-shikha-reviews`

Each document:
- `_id`: ObjectId
- `category`: string, required
- `reviewText`: string, required
- `status`: `ON | OFF`, required
- `usedAt`: date or null
- `createdAt`: date
- `updatedAt`: date

Indexes:
- compound `{ category: 1, status: 1 }`
- add normalized duplicate key/index only if duplicate policy is approved.

There is no categories collection.

## Important
Dynamic collection access must be generated from the trusted Client record, not request input. Developer 2 receives a validated collection identifier through an injected resolver/adapter.

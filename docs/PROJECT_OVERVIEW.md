# Project Overview

## Goal
Build a backend for a Multi-Client Review Management System. One Super Admin manages many businesses. Each business has an isolated MongoDB review collection and public business identity.

## Locked business rules
- One Super Admin only; no public admin registration.
- MongoDB database: `multi_client_review_system`.
- Common collections: `admins`, `clients`.
- Each client has its own dynamic review collection, e.g. `hotel-shikha-reviews`.
- No separate categories collection.
- A category contains multiple reviews.
- Category names must be unique within one uploaded JSON document.
- Each review has its own `ON` or `OFF` status.
- JSON status is respected on import.
- JSON upload is processed in memory; JSON file is never permanently saved.
- Logo files are stored locally initially; Cloudinary is a later phase.
- Only ON reviews are shown publicly, maximum 10 per category response.
- A review is consumed globally once per business. Backend performs atomic ON-to-OFF transition.
- Reset changes only OFF reviews to ON; already-ON reviews remain unchanged.
- Edit Client review replacement validates the complete new JSON before replacing the selected client's review pool.
- QR uses a permanent random publicId and redirects to the client's current slug.
- Deactivated clients are not publicly accessible; their data is retained.

## Review JSON format
See `JSON_IMPORT_FORMAT.md`.

## Unresolved technical decisions
Claude must list and recommend solutions before implementation:
- Exact policy for slug changes and historical slug handling.
- Duplicate review text normalization (case, whitespace, Unicode).
- Whether empty categories are allowed.
- Maximum JSON file size, category count, and review count.
- Safe atomic replacement strategy when MongoDB deployment does not support transactions.
- Clipboard failure after backend claim; browser clipboard cannot be confirmed by backend.
- Whether QR redirect is served by backend or frontend hosting rewrite in production.
- Whether admin JWT is stateless with tokenVersion or uses another revocation strategy.

Do not silently assume answers to unresolved questions.

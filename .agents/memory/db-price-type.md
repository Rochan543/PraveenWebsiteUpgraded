---
name: DB price column type
description: PostgreSQL numeric type returns strings, causing arithmetic bugs
---

# DB Price Column Type

Products table uses `numeric` type for price, discountPrice, etc.

**Problem:** PostgreSQL `numeric` columns return JavaScript strings from the driver (e.g., `"299.00"` not `299`).

**Why:** Drizzle ORM and pg driver preserve precision by returning numeric as string.

**How to apply:** Always use `parseFloat()` or `Number()` when doing arithmetic with price values from the DB or API. The frontend API types may already coerce these to `number` (check generated types), but server-side code working with raw DB results must convert.

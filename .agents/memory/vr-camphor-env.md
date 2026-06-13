---
name: VR Camphor environment quirks
description: Runtime gotchas for the VR Camphor project environment
---

# VR Camphor Environment Quirks

**bcrypt**: Native `bcrypt` build fails in this Replit environment. Always use `bcryptjs` instead.

**Why:** The sandbox blocks native node module compilation (node-gyp).

**JWT secret**: Reads from `JWT_SECRET ?? SESSION_SECRET ?? fallback`. The `SESSION_SECRET` env var is pre-configured.

**Express 5 patterns**:
- Async route handlers must return `Promise<void>`
- Early returns: `res.status(400).json({ error }); return;` — never `return res.status().json()`  
- Wildcard routes: `/{*splat}` syntax (not `*` or `/*`)

**DB lib is composite**: Must run `pnpm run typecheck:libs` before API server typecheck to emit declarations.

**Scripts package**: drizzle-orm and pg must be listed as direct dependencies in scripts/package.json (not inherited from workspace).

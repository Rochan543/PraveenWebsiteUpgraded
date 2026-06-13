# VR Camphor Garland Works

A production-ready e-commerce platform for traditional Indian wedding ornaments and camphor garlands. Full-stack with role-based panels for public shoppers, registered users, wholesale partners, admins, and delivery partners.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with demo data
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (9 tables)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite + Wouter + TanStack Query
- UI: shadcn/ui + Tailwind CSS
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/` — DB schema (source of truth), Drizzle ORM setup
- `lib/api-spec/` — OpenAPI YAML spec (source of truth for API)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `artifacts/api-server/src/routes/` — all backend route handlers
- `artifacts/vr-camphor/src/` — React frontend
  - `pages/public/` — Home, Products, ProductDetail, Categories, Cart, Checkout, Login, Register, WholesaleApply, About, Contact
  - `pages/user/` — Dashboard, Orders, OrderDetail, Profile, Addresses, Returns
  - `pages/admin/` — Dashboard, Products, ProductForm, Orders, OrderDetail, Users, Categories, WholesaleApplications, DeliveryPartners, FlashSales
  - `pages/wholesale/` — Dashboard, Orders, Products
  - `pages/delivery/` — Dashboard
  - `components/layout/` — PublicLayout, UserLayout, AdminLayout, BottomNav
  - `components/` — ProtectedRoute, AddressForm, ChatWidget, SplashScreen

## Architecture decisions

- JWT auth with roles: `user`, `wholesale`, `admin`, `delivery_partner`. JWT secret uses `SESSION_SECRET` env var.
- COD-only payment flow — no payment gateway integration.
- Real-time chat via polling (no WebSockets).
- Products table uses `numeric` for price — returns strings from PG; always use `parseFloat()`/`Number()` when computing.
- bcryptjs (NOT bcrypt) — native bcrypt build is blocked in this environment.
- Orval hook naming: query key getters are `get*QueryKey(...)`, not `use*QueryKey`. Always use `get*QueryKey()` with `invalidateQueries`.
- Express 5: async handlers use `: Promise<void>`, early returns use `res.status().json(); return;` pattern.
- Wildcard route: `/{*splat}` (Express 5 syntax).

## Product

- **Public showcase**: Camphor garland products browsable without login; flash sales banner; category navigation.
- **User panel**: COD checkout with address management, order tracking, return requests, chat support.
- **Wholesale panel**: Bulk catalog access (wholesale-priced products), order management.
- **Admin panel**: Full CRUD on products/categories, order management with delivery partner assignment, user management, wholesale application approval (creates wholesale account), flash sales, invoice generation, tracking updates.
- **Delivery partner panel**: View assigned orders, mark delivered/picked up.
- **Live chat**: Polling-based chat between users and admin.

## Seed data

- Admin: `admin@vrcamphor.com` / `admin@1234`
- Demo user: `demo@vrcamphor.com` / `demo@1234`
- Delivery partner: `delivery@vrcamphor.com` / `delivery@1234`
- 5 categories, 8 products pre-loaded

## User preferences

- Meesho-inspired mobile-first UI with traditional Indian color palette (deep red/maroon primary, gold accents)
- All transactions are COD only

## Gotchas

- Run `pnpm run typecheck:libs` before API server typecheck to emit lib declarations.
- When adding new API routes, update OpenAPI spec first, then run codegen.
- Products.tsx uses `queryParams` state (not URL params directly) to trigger refetches.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

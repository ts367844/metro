# MetroVoice Pune — Setup & Local Run Guide

## 1. Prerequisites
- Node.js 20+
- Supabase CLI / PostgreSQL + PostGIS (optional; API & Web fall back to the verified built-in snapshot if Supabase env vars are not set)
- Android Studio Ladybug+ (JDK 17, Android SDK 35) for `apps/android`

## 2. Install & Build JS/TS Workspaces
```bash
npm install
npm run build --workspace=@metrovoice/shared
npm run test --workspace=@metrovoice/shared
npm run test --workspace=@metrovoice/api
```

## 3. Run Express API (`apps/api`)
1. Copy `apps/api/.env.example` to `apps/api/.env` and configure `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` (optional for local offline snapshot mode).
2. Start dev server:
   ```bash
   npm run dev --workspace=@metrovoice/api
   ```
3. OpenAPI Swagger UI: `http://localhost:4000/api/v1/docs`

## 4. Run Next.js Web & Admin Console (`apps/web`)
1. Copy `apps/web/.env.example` to `apps/web/.env.local`.
2. Start dev server:
   ```bash
   npm run dev --workspace=@metrovoice/web
   ```
3. Commuter App: `http://localhost:3000`
4. Admin Operations Console: `http://localhost:3000/admin`

## 5. Supabase Migrations & Seed
Apply [202612030001_initial_schema.sql](supabase/migrations/202612030001_initial_schema.sql), [202612030002_rls_policies.sql](supabase/migrations/202612030002_rls_policies.sql), and [seed.sql](supabase/seed.sql) to your Supabase PostgreSQL instance.

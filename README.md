# Self-Driving Backend



## Setup

```bash
cp .env.example .env
# fill DATABASE_URL, DIRECT_URL, JWT secrets
npm install
npm run build
```

## Run

```bash
npm run dev
npm run seed   # requires Postgres
npm start      # after build
```

No migrations are included yet. When the DB is ready:

```bash
npx prisma migrate dev --name init
```

## Endpoints

| Method | Path | Auth | Permission |
|---|---|---|---|
| GET | `/health` | none | |
| GET | `/mobile/auth/me` | access token | |
| POST | `/web/auth/login` | none | |
| POST | `/web/auth/refresh` | refresh token cookie | |
| POST | `/web/auth/logout` | refresh token cookie | |
| GET | `/web/auth/me` | access token | |
| GET | `/web/rbac/rolesAndPermissions` | access token | `role:read` |
| POST | `/web/rbac/roles` | access token | `role:create` |
| PATCH | `/web/rbac/roles/:id` | access token | `role:edit` |
| PUT | `/web/rbac/roles/:id/permissions` | access token | `role:assign_perm` |
| DELETE | `/web/rbac/roles/:id` | access token | `role:delete` |

## Notes

- Identities: `OpsUser` (`/web`, phone + password, email optional, RBAC) and `Rider` (`/mobile`, phone OTP, license KYC). Separate tables, no shared user table.
- Roles: `OPS`, `ADMIN`. `ADMIN` is fixed; `OPS` defaults are set only on first seed, so ops edits survive re-seeding. Riders have no role.
- OTP endpoints are intentionally not included; add them when ready.
- Refresh token: cookie for `/web` only, body for `/mobile` only. Refresh/logout read only their own transport.
- Redis down: session check fails open. Revoked sessions stay valid until Redis returns. Acceptable for MVP, flag before production.

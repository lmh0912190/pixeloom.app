# Full-Stack Reference — Ephemeral SaaS ({{projectName}} pattern)

Template cho dự án monorepo TypeScript full-stack: Next.js frontend + Fastify API + PostgreSQL + Redis.

---

## Kiến trúc tổng thể

```
Nginx (reverse proxy + TLS)
  ├── :443 → Next.js (port 3000)   — SSR, static, /api/* rewrites
  └── /api/* → Fastify (port 3001) — REST API

PM2 (process manager)
  ├── {{projectName}}-web   — fork mode, 1 instance, 256MB
  └── {{projectName}}-api   — cluster mode, 2 instances, 192MB each

Infrastructure (local / VPS)
  ├── PostgreSQL 16
  └── Redis 7
```

---

## Monorepo

| Tool | Version | Vai trò |
|------|---------|---------|
| **pnpm** | 9.15.x | Package manager |
| **Turborepo** | 2.x | Build orchestration, caching |
| **TypeScript** | 5.7.x | Shared across all packages |
| **Node.js** | ≥ 20 | Runtime |

```
/
├── apps/
│   ├── web/          — @{{projectName}}/web
│   └── api/          — @{{projectName}}/api
├── packages/
│   └── shared/       — @{{projectName}}/shared (types)
├── turbo.json
└── pnpm-workspace.yaml
```

---

## Frontend — `apps/web`

### Core

| Package | Version | Vai trò |
|---------|---------|---------|
| **Next.js** | 15.x | Framework (App Router) |
| **React** | 19.x | UI |
| **next-intl** | 3.x | i18n (vi/en) |
| **shiki** | 4.x | Syntax highlighting (server-side) |
| **prettier** | 3.x | Code formatting |

### Next.js config quan trọng

```ts
// next.config.ts
const nextConfig = {
  compress: true,
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_INTERNAL_URL}/api/:path*` }];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 1080, 1200],
  },
};
```

- CSP headers đặt ở **Nginx**, không đặt trong Next.js config
- `typescript.ignoreBuildErrors: true` + `eslint.ignoreDuringBuilds: true` trong production build

### i18n

- Default locale: `vi` (không có URL prefix)
- Secondary: `en` → `/en/...`
- Message files: `messages/vi.json`, `messages/en.json`
- Config entry: `src/i18n/request.ts`

---

## Backend — `apps/api`

### Core

| Package | Version | Vai trò |
|---------|---------|---------|
| **Fastify** | 5.x | HTTP framework |
| **@fastify/cors** | 10.x | CORS |
| **@fastify/helmet** | 13.x | Security headers (CSP, etc.) |
| **@fastify/rate-limit** | 10.x | Rate limiting (dùng Redis) |
| **zod** | 3.x | Request validation |
| **nanoid** | 5.x | Short ID generation |
| **pg** | 8.x | PostgreSQL client (Pool) |
| **ioredis** | 5.x | Redis client |
| **node-cron** | 3.x | Cleanup scheduler |
| **pino-pretty** | 13.x | Dev logging |

### Dev

| Package | Vai trò |
|---------|---------|
| **tsx** | Run TS trực tiếp (dev mode) |
| **typescript** | Compiler |

### Cấu trúc API

```
src/
├── index.ts          — Fastify setup, plugin registration, startup
├── db/
│   ├── client.ts     — pg.Pool singleton
│   ├── queries.ts    — SQL queries
│   └── migrations/   — .sql files
├── routes/
│   ├── messages.ts
│   ├── links.ts
│   ├── reports.ts
│   └── admin.ts
├── services/
│   ├── encryption.ts — AES-256-GCM
│   ├── redis.ts      — ioredis singleton
│   └── cleanup.ts    — cron job xóa expired
└── middleware/
```

### Dev server

```bash
node --env-file=../../.env --import tsx --watch src/index.ts
```

---

## Database — PostgreSQL 16

### Connection Pool

```ts
new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});
```

### Schema pattern

```sql
-- IDs: UUID (gen_random_uuid()) cho entities chính
-- Short IDs: VARCHAR(12) UNIQUE cho share URLs
-- Timestamps: TIMESTAMPTZ (luôn có timezone)
-- TTL index: idx_expires_at WHERE expires_at IS NOT NULL

CREATE TABLE messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_id      VARCHAR(12) UNIQUE NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```


---

## Cache / Rate Limiting — Redis 7

```ts
new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  enableReadyCheck: true,
});
```

- Rate limit dùng `@fastify/rate-limit` với Redis store
- Mỗi route tự set limit riêng (`config: { rateLimit: {...} }`)

---

## Encryption

```ts
// AES-256-GCM — Node.js built-in crypto (không dùng thư viện ngoài)
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;   // 96-bit IV
const AUTH_TAG_LENGTH = 16;

// Storage format: ciphertext || authTag (16 bytes cuối)
// IV lưu riêng trong column iv (BYTEA)
// Key: 64-char hex string (32 bytes) từ env ENCRYPTION_KEY
```

---

## Security

| Layer | Cơ chế |
|-------|--------|
| Transport | TLS tại Nginx |
| Headers | Helmet (CSP, HSTS, etc.) + Nginx |
| Rate Limiting | Redis-backed, per-route |
| IP Privacy | Hash SHA-256 trước khi log |
| Content | AES-256-GCM encrypted tại DB |
| CORS | Whitelist domain cụ thể |

### CSP quan trọng

```js
// Cho phép Google Analytics:
scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
connectSrc: ["'self'", 'https://www.google-analytics.com', 'https://analytics.google.com', ...],
```

---

## Process Management — PM2

```js
// ecosystem.config.js
apps: [
  {
    name: '{{projectName}}-web',
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    instances: 1,
    exec_mode: 'fork',               // SSR không cluster được
    node_args: '--max-old-space-size=256',
    max_memory_restart: '300M',
  },
  {
    name: '{{projectName}}-api',
    script: 'dist/index.js',
    instances: 2,                    // Cluster tận dụng multi-core
    exec_mode: 'cluster',
    node_args: '--max-old-space-size=192',
    max_memory_restart: '250M',
    shutdown_with_message: true,     // Graceful shutdown
  },
]
```

---

## Environment Variables

```bash
# App
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://example.com
API_INTERNAL_URL=http://localhost:3001   # Next.js → API (internal)

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname

# Redis
REDIS_URL=redis://:pass@localhost:6379

# Encryption (generate: openssl rand -hex 32)
ENCRYPTION_KEY=<64-char hex>

# Rate Limiting
RATE_LIMIT_CREATE_PER_HOUR=10
RATE_LIMIT_VIEW_PER_MINUTE=30

# Analytics
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

# Admin
ADMIN_PASSWORD=<secret>
```

---

## Commands

```bash
# Dev
pnpm install
docker compose up -d              # postgres + redis
pnpm dev                          # web + api concurrent

# Production build
pnpm build:api                    # compile TS → dist/
pnpm build:web                    # next build

# PM2
pm2 start ecosystem.config.js
pm2 logs
pm2 monit

# DB Migration (manual)
psql $DATABASE_URL -f apps/api/src/db/migrations/001_initial.sql
```


---

## Analytics

- Google Analytics 4 qua `@next/third-parties` (không cần script tag thủ công)
- Measurement ID: `NEXT_PUBLIC_GA_ID`

---

## Checklist khi tạo dự án mới

- [ ] Copy `turbo.json`, `pnpm-workspace.yaml`, root `package.json`
- [ ] Set `ENCRYPTION_KEY`: `openssl rand -hex 32`
- [ ] Tạo DB schema, chạy migrations
- [ ] Set `ADMIN_PASSWORD` và bảo vệ `/api/admin/*`
- [ ] Nginx config: TLS, proxy_pass, CSP headers
- [ ] PM2 ecosystem với RAM limits phù hợp server
- [ ] Google Analytics 4 Measurement ID
- [ ] Kiểm tra CORS origin whitelist
- [ ] Rate limit mỗi public endpoint

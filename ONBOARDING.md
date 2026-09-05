# Developer Onboarding Overview: PixelToPieces (`pxp`)

Welcome to **PixelToPieces (`pxp`)**! Below is your complete, structured onboarding report detailing the system's purpose, technology stack, architecture, history, current implementation status, and local development setup.

---

## 1. Project Purpose

- **What it is**: PixelToPieces is a custom print e-commerce storefront backed by an in-house manual printing press production workflow.
- **Who it is for**:
  - **Customers**: Individuals and businesses ordering customized print collaterals (starting with visiting/business cards, expanding to letterheads, stationery, and packaging).
  - **In-House Press Operators**: Production staff who retrieve customer artwork files, review print specifications, and feed jobs into physical press machinery.
- **Core Problem it Solves**: Eliminates manual back-and-forth email quoting and ad-hoc file transfers by providing:
  - Programmatic tiered pricing based on exact print press volume tiers.
  - Strict file upload validation (type, size, DPI guidelines).
  - A centralized admin retrieval queue for print files.
- **Phased Roadmap**:
  - **Phase 1 (Current)**: Customer storefront + session cart + checkout (Razorpay) + file-upload ordering + admin order retrieval.
  - **Phase 2 (Future)**: In-browser design canvas editor using Fabric.js with live bleed/safety line enforcement.

_Primary references_: [PIXELTOPIECES.md](file:///e:/pxp/PIXELTOPIECES.md), [architecture_parameters.yaml](file:///e:/pxp/docs/architecture_parameters.yaml), [product-catalog.md](file:///e:/pxp/docs/specs/product-catalog.md).

---

## 2. Tech Stack

| Layer / Component       | Technology              | Version / Details                                             | Purpose                                                                                     |
| ----------------------- | ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Backend API**         | Node.js / Express       | Node 20 (Alpine), Express `^4.19.2`, TypeScript `^5.4.5`      | REST API service ([package.json](file:///e:/pxp/apps/api/package.json))                     |
| **Backend Hot-Reload**  | `tsx`                   | `^4.7.2`                                                      | TypeScript execution and dev hot-reloading                                                  |
| **Database & ORM**      | PostgreSQL 16 + Prisma  | PostgreSQL 16-Alpine, Prisma `^5.22.0`                        | Relational persistence ([schema.prisma](file:///e:/pxp/apps/api/prisma/schema.prisma))      |
| **Cache & Sessions**    | Redis                   | Redis 7-Alpine                                                | Cart session store, rate limiting, caching                                                  |
| **Object Storage**      | MinIO (S3-compatible)   | `minio/minio:latest` + `minio/mc` init container              | Artwork file storage (swappable to AWS S3)                                                  |
| **Email Interception**  | MailHog + Nodemailer    | `mailhog/mailhog:latest`, Nodemailer `^6.9.13`                | Catches transactional emails in local dev                                                   |
| **Payment Gateway**     | Razorpay SDK            | `^2.9.4`                                                      | Tokenized payment flow (Phase 1)                                                            |
| **Validation**          | Zod                     | `^4.4.3`                                                      | Schema and request payload validation                                                       |
| **File Handling**       | Multer                  | `^2.2.0`                                                      | In-memory multipart file stream processing                                                  |
| **Frontend Storefront** | React 19 + Vite 8       | React `^19.2.8`, Vite `^8.2.0`, Tailwind CSS v4, Lucide Icons | Customer UI ([package.json](file:///e:/pxp/apps/web/package.json))                          |
| **Containerization**    | Docker & Docker Compose | Compose v3.8                                                  | Local multi-service orchestration ([docker-compose.yml](file:///e:/pxp/docker-compose.yml)) |

---

## 3. Architecture Overview

### Architectural Pattern: Hexagonal / Ports and Adapters

A strict invariant defined in [PIXELTOPIECES.md](file:///e:/pxp/PIXELTOPIECES.md) Section 4: **Business logic must never invoke external SDKs directly**.

All external dependencies (storage, email, payments, secrets) are wrapped behind **Port interfaces** in `apps/api/src/ports/`. In local development, concrete adapters run against local Docker containers. In production, cloud services (AWS S3, SES, AWS Secrets Manager) can be swapped in by adding a single adapter class without touching domain logic.

```
                         +-----------------------------------+
                         |         Express Routes            |
                         |  (/products, /uploads, /admin)    |
                         +-----------------+-----------------+
                                           |
                                  Calls Port Interface
                                           v
  +-----------------------------------------------------------------------------------+
  | Ports (apps/api/src/ports/)                                                       |
  |  - BlobStorePort       - SecretsPort       - PaymentPort       - EmailPort        |
  +-----------------------------------------------------------------------------------+
                                           |
                              Implemented by Adapters
                                           v
  +-----------------------------------------------------------------------------------+
  | Adapters (apps/api/src/infrastructure/adapters/)                                  |
  |  - MinioStorageAdapter  - DotenvSecretsAdapter  - RazorpayAdapter  - MailhogAdapter|
  +-----------------------------------------------------------------------------------+
```

### Directory Structure & Responsibilities

```
pixeltopieces/
├── PIXELTOPIECES.md            # AI & developer bootstrap guide (Read first every session!)
├── docker-compose.yml          # 6-service local dev orchestration
├── .env.example / .env         # Central environment configuration
├── docs/
│   ├── architecture_parameters.yaml # Global stack parameters, ports, and version thresholds
│   ├── ai-feedback.md          # Chronological log of past pitfalls and operational fixes
│   ├── adr/                    # Architecture Decision Records (e.g. 0001-prisma-orm.md)
│   └── specs/                  # Feature specifications (product-catalog.md, etc.)
├── apps/
│   ├── api/                    # Express backend service (Port 13000)
│   │   ├── prisma/             # Prisma schema, migrations, and seed script
│   │   └── src/
│   │       ├── index.ts        # Server entry point & /health probe
│   │       ├── routes/         # products.ts, uploads.ts, admin/products.ts
│   │       ├── middleware/     # adminAuth.ts
│   │       ├── ports/          # BlobStorePort, SecretsPort, EmailPort, PaymentPort
│   │       ├── infrastructure/ # Concrete adapters (Minio, Dotenv, etc.)
│   │       ├── domain/         # (Scaffolded domain entities)
│   │       └── application/    # (Scaffolded application use-cases)
│   ├── web/                    # React + Vite storefront (Port 13001)
│   └── admin/                  # Admin order dashboard (Scaffolded directory, empty)
├── packages/
│   └── shared/                 # Shared TypeScript models/schemas (Scaffolded directory, empty)
└── chats_Files/                # Preserved transcripts of infrastructure setup and architecture decisions
```

---

## 4. Development History

> [!IMPORTANT]
> **Git Status Callout**: As requested, the codebase was inspected for git commit history. **`E:\pxp` is currently not a Git repository** (no `.git` directory exists, and no remote branches or commit logs are present).
>
> However, a complete chronological record is preserved through the sprint setup chat logs ([Sprint Zero Infrastructure Setup.md](file:///e:/pxp/chats_Files/Sprint%20Zero%20Infrastructure%20Setup.md)), architectural decision sessions ([Resolving Architecture Decision TBDs.md](file:///e:/pxp/chats_Files/Resolving%20Architecture%20Decision%20TBDs.md)), and the [ai-feedback.md](file:///e:/pxp/docs/ai-feedback.md) log.

### Key Milestones & Timeline

- **Milestone 1: Project Scaffolding & Sprint 0 Infrastructure (August 11, 2026)**
  - Established the standard directory structure matching `PIXELTOPIECES.md`.
  - Configured `docker-compose.yml` for Postgres 16, Redis 7, MinIO, MailHog, API, and Web.
  - **Port collision resolution**: Host ports were systematically remapped to the `1xxxx` range to prevent collisions with existing host services (Postgres: `15432`, Redis: `16379`, MinIO: `19000/19001`, MailHog: `11025/18025`, API: `13000`, Web: `13001`).
  - **Directory refactor**: Fixed an early directory naming swap (`apps/web` was originally scaffolded as backend and `apps/frontend` as web; corrected to `apps/api` = backend, `apps/web` = frontend).
  - Hardened the `GET /health` endpoint to actively verify Postgres, Redis, and MinIO connectivity, returning `503` if any service is down.

- **Milestone 2: Sprint 1 — Product Catalog & Data Architecture (August 18–19, 2026)**
  - **Step 1 (Data Model & ADR-0001)**: Accepted Prisma ORM ([ADR-0001](file:///e:/pxp/docs/adr/0001-prisma-orm.md)). Created models for `Product`, `ProductVariantOption`, and `QuantityTier`. Wrote [seed.ts](file:///e:/pxp/apps/api/prisma/seed.ts) with confirmed Visiting Cards pricing (Standard shape: ₹1.30 @ 1000, ₹1.20 @ 2000; Rounded/Square premium shapes: ₹1.60 @ 1000, ₹1.42 @ 2000).
  - **Step 2 (Public Catalog API)**: Built `GET /api/v1/products` (with Zod category filtering) and `GET /api/v1/products/:slug` (returning variants and sorted quantity tiers).
  - **Step 3 (Pricing Calculation Engine)**: Implemented `POST /api/v1/products/:slug/calculate`. Added strict quantity matching against defined tiers (rejects arbitrary intermediate quantities like 1500 with a 400).
  - **Step 4 (Artwork Upload Pipeline)**: Built `POST /api/v1/uploads` with `multer` memory streaming to MinIO via [MinioStorageAdapter.ts](file:///e:/pxp/apps/api/src/infrastructure/adapters/MinioStorageAdapter.ts). Configured strict 30MB limit and MIME type validation (`pdf`, `png`, `jpg`).
  - **Step 5 (Admin CRUD Routes)**: Added `POST / PUT` endpoints for products, variants, and tiers in [admin/products.ts](file:///e:/pxp/apps/api/src/routes/admin/products.ts), guarded by token authentication middleware.
  - **Step 6 (Verification UI Walkthrough)**: Verified end-to-end calculations and file uploads from the frontend against the backend API.

- **Recent Activity (August 20 – September 3, 2026)**
  - **August 20, 2026**: `apps/web/src/App.tsx` was edited, replacing the previous verification test page with a template sign-in form for "Echelons".
  - **September 3, 2026**: Review of pending architectural parameters (`hosting_provider_choice` and additional launch categories beyond visiting cards) documented in [Resolving Architecture Decision TBDs.md](file:///e:/pxp/chats_Files/Resolving%20Architecture%20Decision%20TBDs.md).

---

## 5. Current State of the Codebase

### Fully Built and Working

- **Dockerized Environment**: `docker-compose.yml` spins up all 6 required services cleanly.
- **Database & Seeding**: PostgreSQL migrations are executed, and Visiting Cards with standard/premium shapes and quantity tiers seed reliably.
- **Catalog APIs**: Full CRUD on products, options, and tiers, plus public lookup by slug.
- **Dynamic Pricing Engine**: Handles variant price deltas and tier quantity overrides with itemized breakdowns.
- **Artwork Uploads**: Validates file types and sizes up to 30MB, generating UUID filenames stored in the `pixeltopieces` MinIO bucket.
- **Health Monitoring**: `GET /health` tests live database, cache, and object storage connectivity.

### In-Progress / Incomplete / Open Items

- **Customer Storefront UI (`apps/web`)**: [App.tsx](file:///e:/pxp/apps/web/src/App.tsx) currently contains a placeholder login screen ("Echelons") and needs to be replaced with the actual customer-facing Visiting Cards configurator, variant selector, and upload interface.
- **Admin Dashboard UI (`apps/admin`)**: The folder is currently empty. While the backend CRUD endpoints exist at `/api/v1/admin/products`, no frontend UI exists yet for press operators.
- **Shared Types (`packages/shared`)**: The directory is currently empty. Shared validation schemas and TypeScript types should be extracted here to eliminate duplication between `apps/api` and `apps/web`.
- **Cart & Checkout Modules**: Cart storage (Redis) and Razorpay payment flow are defined in architecture parameters and port interfaces, but the actual routes and Order/OrderItem tables are not yet built.
- **Temporary Auth Flag**: [adminAuth.ts](file:///e:/pxp/apps/api/src/middleware/adminAuth.ts#L7) has an explicit `// TEMPORARY: replace with real auth middleware when accounts module ships` comment and checks a static `ADMIN_API_TOKEN`.
- **Pricing Tiers Above 2000 Units**: As noted in [product-catalog.md](file:///e:/pxp/docs/specs/product-catalog.md), orders above 2000 units currently lack confirmed business pricing and use a placeholder rule.
- **Unresolved Architectural TBDs**: [architecture_parameters.yaml](file:///e:/pxp/docs/architecture_parameters.yaml) still lists `hosting_provider_choice` and `categories_launch` beyond `visiting_cards` as open decisions.

---

## 6. Key Contributors

- **Core Team**: According to [PIXELTOPIECES.md](file:///e:/pxp/PIXELTOPIECES.md) and [architecture_parameters.yaml](file:///e:/pxp/docs/architecture_parameters.yaml), the project is engineered in-house by **two developers** utilizing the **Antigravity AI agentic pair-programming workflow**.
- **Attribution**: Because the local repository is not initialized as a git repo, individual commit authors are not tracked via git metadata. Ownership is cross-functional across the container stack, backend Express services, and frontend React app.

---

## 7. How to Run Locally

### Prerequisites

- **Docker Desktop** installed and running on the host machine.
- **Node.js 20+** (if running commands directly on host, though Docker is preferred).

### 1. Environment Configuration

Ensure `.env` exists at the root (copied from `.env.example`). Standard local defaults:

```ini
DATABASE_URL=postgres://postgres:postgres@postgres:5432/pixeltopieces
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=pixeltopieces

REDIS_URL=redis://redis:6379

MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_BUCKET=pixeltopieces

MAILHOG_HOST=mailhog
MAILHOG_SMTP_PORT=1025

PORT=3000
ADMIN_API_TOKEN=admin-secret-token
```

### 2. Start the Stack

From the project root (`E:\pxp`):

```powershell
docker compose up -d
```

Confirm all 6 containers are running and healthy:

```powershell
docker compose ps
```

### 3. Service Access Endpoints

| Service                 | Local URL                                        | Notes / Credentials                                     |
| ----------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| **Customer Storefront** | [http://localhost:13001](http://localhost:13001) | React / Vite dev server                                 |
| **Backend API**         | [http://localhost:13000](http://localhost:13000) | Health endpoint: `http://localhost:13000/health`        |
| **MinIO Console**       | [http://localhost:19001](http://localhost:19001) | User: `minioadmin` / Pass: `minioadmin`                 |
| **MinIO S3 API**        | [http://localhost:19000](http://localhost:19000) | S3-compatible API endpoint                              |
| **MailHog Web UI**      | [http://localhost:18025](http://localhost:18025) | Local SMTP mailbox UI                                   |
| **PostgreSQL**          | `localhost:15432`                                | DB: `pixeltopieces`, User: `postgres`, Pass: `postgres` |
| **Redis**               | `localhost:16379`                                | Standard Redis port remapped                            |

### 4. Database Migrations and Seeding

To run migrations or re-seed the product catalog inside the container:

```powershell
docker compose exec backend_api npx prisma migrate dev
docker compose exec backend_api npx prisma db seed
```

---

## 8. Known Issues & Gotchas

Be sure to consult [docs/ai-feedback.md](file:///e:/pxp/docs/ai-feedback.md) before troubleshooting. Notable items recorded by past sessions:

1. **Non-Standard Host Ports (1xxxx Range)**:
   Do **not** attempt to connect to Postgres on `5432`, Redis on `6379`, or MinIO on `9000/9001`. All host ports are remapped to the `1xxxx` range to prevent collisions with pre-installed host services.
2. **Environment Variable Changes Require Container Recreation**:
   Modifying `.env` is **not** picked up by `docker compose restart`. You must run `docker compose up -d <service_name>` to recreate the container and inject updated variables.
3. **Vite Hot Reload Across Docker Desktop Volume Mounts**:
   On Windows host Docker bind-mounts, filesystem watch events can occasionally fail to propagate into the Alpine container. If hot-reload stalls, restart the frontend container or ensure `server.watch.usePolling: true` is configured in [vite.config.ts](file:///e:/pxp/apps/web/vite.config.ts).
4. **Native Binary Mismatch in `node_modules`**:
   Installing packages directly on the Windows host and mounting them into Alpine containers can cause native library mismatch errors (e.g., Rolldown, OpenSSL, esbuild). Prefer executing `docker compose exec backend_api npm install ...` inside the container.
5. **Strict Quantity Matching in Pricing Engine**:
   The pricing endpoint strictly enforces exact matches on `QuantityTier.min_quantity` (1000, 2000). Supplying intermediate quantities (e.g. 1500) will return an `HTTP 400` error rather than rounding to the nearest tier.
6. **Active UI in `apps/web/src/App.tsx`**:
   The active `App.tsx` contains an unrelated "Echelons" login form pasted during recent testing. Do not treat this as the real storefront; building out the Visiting Cards product configurator is the logical next step.

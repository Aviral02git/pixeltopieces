# PixelToPieces (PXP) — Sprint Handover & Context Snapshot
**Target Milestone:** Sprint 2 Commencement (Storefront & Customer Accounts)  
**Historical Coverage:** Sprint 0 (Foundation & Infrastructure) & Sprint 1 (Product Catalog, Pricing Engine & Storage)  
**Repository Location:** `E:\pxp`  
**Date:** September 2026  

---

## 1. Executive Summary & Project Purpose

**PixelToPieces** is a specialized, print-on-demand e-commerce storefront backed by an in-house printing press with a manual production workflow.

* **Phase 1 (Active Scope):**
  * Customer-facing storefront with dynamic variant configuration and strict quantity-tier pricing.
  * Print-ready artwork file ingestion (PDF, PNG, JPG, TIFF up to 30 MB) with spec verification.
  * Redis-backed shopping cart and tokenized checkout flow (Razorpay).
  * Customer account authentication and order tracking.
  * Admin dashboard for the press team to manage products, view the order queue, and download print-ready customer files.
* **Phase 2 (Future Scope):**
  * In-browser canvas design editor (Fabric.js, PDF generation via `pdfkit`/`pdf-lib`, live bleed/safety margin rendering).

---

## 2. Tech Stack & Resolved Decisions

All stack choices and thresholds are formalized in [`docs/architecture_parameters.yaml`](file:///e:/pxp/docs/architecture_parameters.yaml).

| Component | Choice | Details & Parameters |
|---|---|---|
| **Frontend Framework** | **React 19 + Vite** | Located in `apps/web`. Tailwind CSS v4, Lucide React icons. Hot-reload polling enabled (`usePolling: true`). |
| **Backend Framework** | **Node.js 20 + Express + TypeScript** | Located in `apps/api`. Running `tsx watch` for hot dev compilation. |
| **Database & ORM** | **PostgreSQL 16 + Prisma ORM (v5.22.0)** | Schema in `apps/api/prisma/schema.prisma`. Migrations tracked. |
| **Object Storage** | **MinIO (S3-compatible)** | Local dev bucket: `pixeltopieces`. Swappable via `BlobStorePort` to AWS S3/GCS in production without business logic changes. |
| **Cache & Sessions** | **Redis 7 (Alpine)** | Used for rate limiting and session storage for customer carts. |
| **Local Mailer** | **MailHog + Nodemailer** | Catches dev emails locally without sending external mail. |
| **Payments** | **Razorpay** | Tokenized payment flow. Concrete adapter in `RazorpayPaymentAdapter.ts` (stubbed in Sprint 1). |
| **Architecture Pattern** | **Hexagonal (Ports & Adapters)** | Core domain logic calls port interfaces (`BlobStorePort`, `SecretsPort`, `PaymentPort`, `EmailPort`), never concrete vendor SDKs directly. |
| **Containerization** | **Docker Compose** | Single root `.env` configures all containers. Bind mounts enable live host-to-container code sync. |

### Local Dev Port Mappings
To prevent host-machine collisions with existing local databases, all external ports are mapped to the **`1xxxx` range**:

* **Customer Frontend:** `http://localhost:13001` (Container port 3000)
* **Backend API:** `http://localhost:13000` (Container port 3000)
* **PostgreSQL:** `localhost:15432` (Container port 5432)
* **Redis:** `localhost:16379` (Container port 6379)
* **MinIO S3 API:** `http://localhost:19000` (Container port 9000)
* **MinIO Web Console:** `http://localhost:19001` (Container port 9001 — user: `minioadmin` / pass: `minioadmin`)
* **MailHog Web UI:** `http://localhost:18025` (Container port 8025)

---

## 3. Repository & Folder Tree

```text
E:\pxp\
+-- PIXELTOPIECES.md                  # Project constitution, NEVER rules, work discipline
+-- docker-compose.yml                # Multi-service local environment
+-- .env / .env.example               # Root environment variables
+-- docs/
¦   +-- architecture_parameters.yaml  # Single source of truth for tech stack, limits, ports
¦   +-- ai-feedback.md                # Append-only lessons learned and cross-session fixes
¦   +-- sprint-handover.md            # This handover snapshot
¦   +-- adr/
¦   ¦   +-- 0000-template.md          # Architecture Decision Record template
¦   ¦   +-- 0001-prisma-orm.md        # ADR approving Prisma ORM over raw SQL/TypeORM
¦   +-- specs/
¦       +-- product-catalog.md        # Full product catalog & Visiting Cards spec
¦       +-- product-catalog-PROMPT.md # Sprint 1 implementation checklist
+-- apps/
¦   +-- api/                          # Backend Express Application
¦   ¦   +-- Dockerfile                # Alpine Node:20 runtime
¦   ¦   +-- package.json
¦   ¦   +-- prisma/
¦   ¦   ¦   +-- schema.prisma         # Authoritative PostgreSQL schema
¦   ¦   ¦   +-- seed.ts               # Visiting Cards catalog seed script
¦   ¦   ¦   +-- migrations/           # Versioned SQL migrations (20260818134839_init)
¦   ¦   +-- src/
¦   ¦       +-- index.ts              # Server boot, health endpoint, route mounting
¦   ¦       +-- ports/                # Abstract interfaces (BlobStorePort, EmailPort, etc.)
¦   ¦       +-- infrastructure/
¦   ¦       ¦   +-- adapters/         # Concrete MinIO, MailHog, Dotenv, Razorpay adapters
¦   ¦       +-- middleware/
¦   ¦       ¦   +-- adminAuth.ts      # Bearer token guard for admin endpoints
¦   ¦       +-- routes/
¦   ¦           +-- products.ts       # Customer catalog & live pricing endpoints
¦   ¦           +-- uploads.ts        # Multipart upload & magic-byte validator
¦   ¦           +-- admin/
¦   ¦               +-- products.ts   # Admin CRUD for products, variants, and tiers
¦   +-- web/                          # Customer Storefront Application
¦   ¦   +-- Dockerfile
¦   ¦   +-- package.json
¦   ¦   +-- vite.config.ts            # Configured with server.watch.usePolling: true
¦   ¦   +-- src/
¦   ¦       +-- App.tsx               # Storefront & configurator prototype
¦   ¦       +-- index.css             # Tailwind CSS v4 setup
¦   +-- admin/                        # Press Team Admin Portal (Scaffolded directory)
+-- packages/
    +-- shared/                       # Shared DTOs and validation schemas (Scaffolded directory)
```

---

## 4. Database Schema & Data Models

Managed via Prisma ([`apps/api/prisma/schema.prisma`](file:///e:/pxp/apps/api/prisma/schema.prisma)):

```prisma
enum ProductCategory {
  visiting_cards
}

enum VariantAxis {
  shape
  paper
  finish
  specialty
}

model Product {
  id          String          @id @default(uuid()) @db.Uuid
  category    ProductCategory
  name        String
  slug        String          @unique
  base_price  Decimal         @db.Decimal(10, 2)
  active      Boolean         @default(true)
  spec        Json            // { trim_size_mm: "89x51", bleed_mm: "3", safety_margin_mm: "3", dpi: 300 }

  variants      ProductVariantOption[]
  quantityTiers QuantityTier[]

  @@map("products")
}

model ProductVariantOption {
  id          String      @id @default(uuid()) @db.Uuid
  product_id  String      @db.Uuid
  axis        VariantAxis
  value       String      // e.g. "standard", "rounded", "square"
  price_delta Decimal     @db.Decimal(10, 2)

  product       Product        @relation(fields: [product_id], references: [id], onDelete: Cascade)
  quantityTiers QuantityTier[]

  @@map("product_variant_options")
}

model QuantityTier {
  id                 String                 @id @default(uuid()) @db.Uuid
  product_id         String                 @db.Uuid
  variant_option_id  String?                @db.Uuid // null for base tier, populated for variant-specific overrides
  min_quantity       Int                    // e.g. 1000, 2000 (multiples of 1000 enforced)
  unit_price         Decimal                @db.Decimal(10, 2)

  product            Product                @relation(fields: [product_id], references: [id], onDelete: Cascade)
  variant_option     ProductVariantOption?  @relation(fields: [variant_option_id], references: [id], onDelete: Cascade)

  @@map("quantity_tiers")
}
```

### Visiting Cards Seeded Catalog Matrix ([`apps/api/prisma/seed.ts`](file:///e:/pxp/apps/api/prisma/seed.ts))

| Shape Variant | 1,000 Cards Tier | 2,000 Cards Tier | Pricing Mechanism |
|---|---|---|---|
| **Standard Trim** | ?1.30/unit (?1,300 total) | ?1.20/unit (?2,400 total) | Base `QuantityTier` (`variant_option_id = null`) |
| **Rounded Corners** | ?1.60/unit (?1,600 total) | ?1.42/unit (?2,840 total) | Variant `QuantityTier` (+?0.30 & +?0.22 unit delta) |
| **Square Profile** | ?1.60/unit (?1,600 total) | ?1.42/unit (?2,840 total) | Variant `QuantityTier` (+?0.30 & +?0.22 unit delta) |

---

## 5. API Endpoints & Request/Response Contracts

### Public Endpoints

#### 1. System Health Check
* **`GET /health`**
* **Response (200 OK):**
  ```json
  {
    "status": "ok",
    "services": { "db": "up", "redis": "up", "minio": "up" }
  }
  ```

#### 2. List Products
* **`GET /api/v1/products?category=visiting_cards`**
* **Response (200 OK):** Array of active product summaries (`id`, `name`, `slug`, `category`, `base_price`).

#### 3. Get Product Details
* **`GET /api/v1/products/:slug`** (e.g. `/api/v1/products/visiting-cards`)
* **Response (200 OK):** Full product entity including `spec` JSON, `variants[]`, and `quantityTiers[]`.

#### 4. Live Pricing Engine
* **`POST /api/v1/products/:slug/calculate`**
* **Payload:**
  ```json
  {
    "quantity": 1000,
    "options": { "shape": "rounded" }
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "unit_price": 1.60,
    "total": 1600.00,
    "breakdown": {
      "base_tier": 1.30,
      "variant_shape": 0.30
    }
  }
  ```
* **Validation Rule:** `quantity` must strictly match an existing `QuantityTier.min_quantity` (e.g. 1000, 2000). Arbitrary or off-spec quantities return `400 Bad Request`.

#### 5. Artwork Upload Pipeline
* **`POST /api/v1/uploads`**
* **Request:** `multipart/form-data` with `file` field.
* **Validation Rules:**
  * Maximum size: 30 MB.
  * Extensions: `.jpg`, `.jpeg`, `.png`, `.pdf`, `.tif`, `.tiff`.
  * **True File Signature Check:** Multer buffer magic bytes are cryptographically checked:
    * PNG: `89 50 4E 47 0D 0A 1A 0A`
    * JPEG: `FF D8 FF`
    * PDF: `25 50 44 46` (`%PDF`)
    * TIFF: `49 49 2A 00` or `4D 4D 00 2A`
  * Postman or native clients uploading with generic `application/octet-stream` or `image/x-png` headers are accepted if magic bytes match, preventing false rejections.
* **Response (200 OK):**
  ```json
  {
    "message": "File uploaded successfully",
    "fileId": "6f19b07c-18a8-42d6-9dd3-b628f5f3fc2f.png",
    "contentType": "image/png"
  }
  ```

---

### Admin Endpoints (`apps/api/src/routes/admin/products.ts`)
Protected by [`adminAuth.ts`](file:///e:/pxp/apps/api/src/middleware/adminAuth.ts).
* Header: `Authorization: Bearer <ADMIN_API_TOKEN>` (`admin-secret-token` in dev).
* **Auth Behavior:** Missing header returns **`401 Unauthorized`**; invalid/unrecognized token returns **`403 Forbidden`**.

* **`POST /api/v1/admin/products`**: Create product.
* **`PUT /api/v1/admin/products/:id`**: Update product attributes or toggle `active`.
* **`POST /api/v1/admin/products/:id/variants`**: Add variant option.
* **`PUT /api/v1/admin/products/variants/:variantId`**: Update variant price delta or value.
* **`POST /api/v1/admin/products/:id/tiers`**: Create new quantity tier.
* **`PUT /api/v1/admin/products/tiers/:tierId`**: Update tier unit pricing.

---

## 6. Antigravity Governance & AI Discipline

### The 9 NEVER Rules ([`PIXELTOPIECES.md`](file:///e:/pxp/PIXELTOPIECES.md))
1. **Never hardcode product specs in UI components:** Trim, bleed, price, and materials live in the DB/API; UI components read them dynamically.
2. **Never accept uploaded files without type + size validation:** Enforce 30 MB ceiling and magic-byte signature validation.
3. **Never process payment before order record is committed:** Prevents orphaned charges with missing order records.
4. **Never store payment card data directly:** Strict PCI compliance — tokenized gateway flow (Razorpay) only.
5. **Never expose admin order/download routes without auth:** All admin sub-routers require auth gates.
6. **Never silently drop a failed file upload:** Surfaces clear feedback to the customer.
7. **Never invent product specs not in the spec doc:** Escalate gaps rather than guessing dimensions or tolerances.
8. **Never ship a UI string without multi-language consideration:** Phase 1 is English-only by decision, but keep strings localized/centralized.
9. **Never call third-party SDKs directly from business logic:** Route through Port interfaces (`BlobStorePort`, `PaymentPort`, `EmailPort`, `SecretsPort`).

### Key Lessons Logged in [`docs/ai-feedback.md`](file:///e:/pxp/docs/ai-feedback.md)
* **Auth Guard 401 vs 403 Distinction:** Missing credentials return 401; invalid tokens return 403.
* **Multer File MIME vs. Magic Bytes:** Never rely solely on client-supplied `file.mimetype`. Real clients (Postman, mobile webviews) often send `application/octet-stream`. Always inspect buffer magic bytes.
* **Vite HMR across Volume Mounts:** Docker Desktop on Windows misses native file watch events across volume mounts unless `server.watch.usePolling: true` is configured in `vite.config.ts`.
* **Docker `.env` Injection:** Recreating containers via `docker compose up -d <service>` is required when changing root `.env` values; a simple `docker compose restart` will not re-inject environment variables.
* **Strict Quantity Tier Validation:** Tier matching must reject arbitrary non-tier values (e.g. 1500) rather than silently rounding to the nearest tier.
* **Port Collisions:** Keep all host ports mapped to `1xxxx`.

---

## 7. Open Items & Sprint 2 Prerequisites

Before or during Sprint 2 kickoff, address the following items:

1. **Populate `packages/shared`:**
   * Extract shared TypeScript interfaces, Zod validation schemas (product models, cart item DTOs, file upload responses) from `apps/api` into `packages/shared` so both frontend and backend share single-source-of-truth types.
2. **Client-Side Routing for `apps/web`:**
   * Install and configure `react-router-dom` in `apps/web` to structure pages per `docs/specs/storefront.md` and `docs/specs/product-catalog.md`:
     * `/` (Homepage)
     * `/visiting-cards` (Category landing)
     * `/visiting-cards/:shape-slug` (Configurator detail page)
     * `/cart` and `/checkout`
     * `/login`, `/register`, `/account`
3. **Customer Accounts & Real Auth (Sprint 2 Core):**
   * Replace the temporary `adminAuth` token check and prototype frontend session with a production Customer Authentication module:
     * Prisma models for `User`, `CustomerProfile`, and `Session`/`RefreshToken`.
     * Secure password hashing (`bcrypt` / `argon2`) and JWT/cookie-based session management.
4. **Redis Cart Storage:**
   * Implement Redis-backed customer shopping cart sessions per `docs/specs/cart-checkout.md`.
5. **Open Architecture Decisions ([`docs/architecture_parameters.yaml`](file:///e:/pxp/docs/architecture_parameters.yaml)):**
   * Select production hosting provider target (e.g. Railway, Render, Fly.io, AWS).
   * Confirm additional launch print categories beyond Visiting Cards (e.g. Letterheads/Stationery).

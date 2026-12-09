# product-catalog Build Prompt

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXECUTION MODE — READ FIRST
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Step-by-step build with mandatory human gates. Steps 1–6 below.

After completing each step:
1. Summarize what was built and what tests show.
2. STOP. Type exactly: "Step N complete. Awaiting confirmation to proceed to Step N+1."
3. Do not proceed until the human replies "yes", "proceed", "continue", or similar.

Never auto-proceed. Never batch steps.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
REQUIRED READING BEFORE ANY CODE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. `PIXELTOPIECES.md` — invariants, NEVER rules, work discipline. Note the port-adapter rule: never call MinIO/S3, Razorpay, or email SDKs directly from business logic.
2. `docs/architecture_parameters.yaml` — stack (Node/Express, PostgreSQL, Razorpay), and the `containerization` + `object_storage` + `architecture_pattern` sections specifically for this build.
3. `docs/specs/product-catalog.md` — the complete spec for this build. Read in full before writing code.
4. `docs/ai-feedback.md` — check for any prior relevant entries.

All commands run inside the Docker containers defined in `docker-compose.yml` at repo root (`docker compose exec backend <command>`, or run migrations via the compose service). Confirm `docker compose ps` shows postgres, redis, minio, and mailhog running before Step 1.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SCOPE BOUNDARIES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BUILD NOW: Visiting Cards product data model, variant options, quantity tiers,
seed data, product listing + detail API routes, basic admin CRUD routes for
products.

BUILD LATER (stub with a TODO comment, do not implement): other product
categories, in-browser editor integration point, live bleed/safety
enforcement.

DO NOT TOUCH: cart/checkout, storefront UI beyond a minimal product detail
page needed to verify the API, payment integration. Those are separate
modules built after this one.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — Data model + migrations
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Set up PostgreSQL schema per `product-catalog.md` §2: Product,
  ProductVariantOption, QuantityTier tables. Migration tool: your choice
  (Knex, Drizzle, or Prisma) — pick one and note the choice as an ADR
  candidate if not already decided.
- Seed script: 2 Visiting Card variants — Standard and Rounded Corner
  (Square uses the same premium pricing as Rounded — treat as one
  "premium shape" price tier for now, confirm exact per-shape pricing
  later). Use the confirmed pricing from `product-catalog.md` §3:
  Standard ₹1.30/unit at 1000, ₹1.20/unit at 2000; Premium (Rounded/
  Square) ₹1.60/unit at 1000, ₹1.42/unit at 2000. Quantity tiers must
  enforce 1000 minimum, multiples of 1000 only. For quantities above
  2000, use the 2000-tier unit price as a flat placeholder rate — leave
  a clear TODO comment noting this needs real pricing before launch.
- .env.example with DATABASE_URL and any other required vars.

TEST: migration runs clean, seed script populates expected row counts,
re-running seed script does not duplicate rows (idempotent), and a test
query confirms 1000/2000-unit pricing matches the table above exactly.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — Product listing + detail API
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- `GET /api/v1/products?category=visiting_cards` — list.
- `GET /api/v1/products/:slug` — detail, includes variant options and
  quantity tiers.
- Validation: Zod (or equivalent) on any query params.

TEST: both routes return seeded data correctly; 404 on unknown slug.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — Pricing calculation endpoint
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- `POST /api/v1/products/:slug/price` — body: selected variant option ids +
  quantity. Returns calculated price per `product-catalog.md` §3 pricing
  logic. Reject with a clear error if quantity is below 1000 or not a
  multiple of 1000.

TEST: correct price for several quantity/variant combinations at 1000 and
2000 exactly matching `product-catalog.md` §3's confirmed numbers; correct
rejection for quantity=500, quantity=1500, quantity=0.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — File upload endpoint
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- `POST /api/v1/uploads` — accepts file, validates type/size per
  `architecture_parameters.yaml` `file_upload_limits`, stores via a
  `BlobStorePort` interface with a MinIO adapter implementation (MinIO
  runs as a docker-compose service, S3-compatible API). Business logic
  and the route handler call only the port interface — never the MinIO
  SDK directly — so a production adapter (S3/Azure/GCS) can be swapped
  in later with zero call-site changes.
- Returns a file URL/reference to attach to an order item later.

TEST: valid file uploads succeed; oversized/wrong-type files rejected with
clear error; storage adapter swap does not change the route contract.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5 — Minimal admin CRUD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Admin-only routes (basic auth or session check — full auth system is a
  separate module, use a simple guard for now and flag it for replacement):
  create/edit product, create/edit variant options, create/edit quantity
  tiers, toggle active status.

TEST: CRUD operations work; non-admin requests rejected.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 6 — Minimal verification UI
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- One simple product detail page: variant selectors, live price display,
  file upload control. Enough to manually verify Steps 1-4 work end to end.
  Not the final storefront design — that's a separate storefront module.

TEST: manual walkthrough — select variants, see price update, upload a
file, confirm no errors.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AFTER EACH STEP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Report: every file created/modified with path, any decision made that
wasn't explicit in the spec (with reasoning), any TODO written and its
removal condition, test results.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SESSION HYGIENE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create `session-scratch.md` at session start. Append notes during the
session. At session end: promote class-of-issue entries to
`docs/ai-feedback.md`, delete the scratch file, list follow-up work.

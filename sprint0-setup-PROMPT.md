# Sprint 0 Setup Prompt — Repo, Docker, Port Interfaces

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXECUTION MODE — READ FIRST
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Step-by-step with mandatory human confirmation gates, same discipline as
every PixelToPieces prompt. After each step: summarize what was created,
STOP, type "Step N complete. Awaiting confirmation to proceed to Step
N+1." Do not batch steps.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
REQUIRED READING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. `PIXELTOPIECES.md` — full file, this is the project bootstrap.
2. `docs/architecture_parameters.yaml` — full file, this is the source of
   truth for every version/tool choice below. Do not invent alternatives
   to what's declared here.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — Repo folder structure
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create the structure exactly as declared in `PIXELTOPIECES.md` §3:
```
pixeltopieces/
    PIXELTOPIECES.md          (already exists)
    docs/
        specs/                (product-catalog.md already exists — move it here)
        adr/                  (0000-template.md already exists — move it here)
        architecture_parameters.yaml   (already exists — move here)
        ai-feedback.md                 (already exists — move here)
    apps/
        web/                  (empty for now — Node/Express app scaffolded in Step 3)
        admin/                (empty for now)
    packages/
        shared/               (empty for now — shared types/schema land here later)
```

TEST: structure matches exactly; existing files relocated, not duplicated.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — Docker Compose + Dockerfiles
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create `docker-compose.yml` at repo root with services per
`architecture_parameters.yaml` `containerization.compose_services`:
postgres, redis, minio, mailhog, backend_api (apps/web), frontend.

Requirements:
- Postgres: use version from `architecture_parameters.yaml` if declared,
  else a current stable version; persist data in a named volume; expose
  standard port; set DB name/user/password from env vars with sane dev
  defaults.
- Redis: standard image, exposed for the backend to reach.
- MinIO: standard image, expose API + console ports, set root user/pass
  via env vars, create a default bucket on startup (a one-shot init
  service or entrypoint script is fine).
- Mailhog: standard image, expose SMTP + web UI ports.
- backend_api: Dockerfile using `node:20-alpine` (or the version declared
  in `architecture_parameters.yaml`), bind-mounts `apps/web/src` for hot
  reload, depends_on postgres/redis/minio/mailhog.
- frontend: Dockerfile for the chosen frontend framework, bind-mounts for
  hot reload, depends_on backend_api.
- Single `.env` file at repo root referenced by all services (per
  `architecture_parameters.yaml` `containerization.env_source`).
- `.env.example` committed with every variable name and a placeholder/dev
  default value — no real secrets.

TEST: `docker compose up -d` starts all six services without error;
`docker compose ps` shows all healthy; Postgres reachable on its port;
MinIO console reachable in browser; Mailhog web UI reachable in browser.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — Backend app skeleton + port interfaces
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Scaffold `apps/web` as a Node/Express app (TypeScript) with:
- Standard structure: `src/routes/`, `src/domain/`, `src/application/`,
  `src/infrastructure/adapters/`, `src/ports/`.
- Define port interfaces (TypeScript interfaces, not implementations) in
  `src/ports/`: `BlobStorePort`, `SecretsPort`, `PaymentPort`,
  `EmailPort` — per `PIXELTOPIECES.md` NEVER rules and
  `architecture_parameters.yaml` `architecture_pattern`.
- Implement the dev adapters in `src/infrastructure/adapters/`:
  `MinioBlobStoreAdapter` (implements `BlobStorePort`), `DotenvSecretsAdapter`
  (implements `SecretsPort`), `RazorpayPaymentAdapter` (implements
  `PaymentPort`, stub methods are fine — real integration happens in the
  cart/checkout module), `MailhogEmailAdapter` (implements `EmailPort`).
- Health check route: `GET /health` returns 200 with service status
  (confirms DB, Redis, MinIO reachability).
- `package.json` with scripts for dev (with hot reload), build, test.

TEST: `docker compose exec backend_api npm run dev` starts the app; `GET
/health` returns 200 and reports all dependencies reachable; adapters are
only referenced through their port interfaces anywhere they're used (no
direct MinIO/Razorpay SDK import outside the adapter files themselves).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — Frontend app skeleton
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Scaffold `apps/web`'s frontend counterpart (confirm React vs Next.js
choice is recorded in `architecture_parameters.yaml` before this step —
if still TBD, stop and ask). Minimal starter page confirming it can reach
the backend's `/health` endpoint.

TEST: frontend dev server starts via docker-compose; starter page loads
in browser and displays backend health status.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AFTER EACH STEP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Report every file created/modified, any decision made that wasn't
explicit in the spec (with reasoning), and test results.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SESSION HYGIENE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create `session-scratch.md` at session start. At session end: promote
class-of-issue entries to `docs/ai-feedback.md`, delete the scratch file.

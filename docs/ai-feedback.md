# PixelToPieces — AI Feedback Log

Status: Append-only. Newest first.
Use: Read on session start. Read on any error before attempting resolution. Append when a lesson emerges worth remembering across sessions.

## Format

```markdown
## YYYY-MM-DD: {one-line title}

Context: {one sentence}

What went wrong / what we learned: {2-3 sentences}

Source rule (if any): {spec §, YAML key, ADR reference}

Proposed change: {ADR target, spec to update, or "monitor only"}

Status: open | actioned | rejected
```

## What goes here

- A spec was unclear and the AI had to guess → yes
- A mistake got repeated across sessions → yes
- A human correction wasn't covered by any existing spec → yes
- Routine bug fixes, typos, one-off clarifications → no

## Entries (newest first)

## 2026-08-19: Vite HMR missing filesystem events across volume mounts

Context: Updated frontend `App.tsx` directly on the host to fix a React UI bug in Step 6.

What went wrong / what we learned: The Vite dev server running in the Alpine container via `npm run dev` did not detect the file change on the Windows host due to file watching event limitations across Docker Desktop volume mounts. We had to manually restart the frontend container to trigger a fresh build.

Source rule (if any): Containerization hot reload.

Proposed change: If active UI development continues, enable `server.watch.usePolling: true` in `vite.config.ts` to ensure hot reload works reliably across the host-container boundary.

Status: open

## 2026-08-19: Docker Compose .env files require container recreation

Context: Updated `.env` file with `ADMIN_API_TOKEN` to fix hardcoded secrets in Step 5 auth middleware.

What went wrong / what we learned: Environment variables injected via `env_file: .env` in `docker-compose.yml` are not picked up by simply running `docker compose restart`. The container must be explicitly recreated using `docker compose up -d <service_name>` to absorb the new environment variables from the host file.

Source rule (if any): Containerization dev setup.

Proposed change: monitor only

Status: actioned

## 2026-08-19: Strict quantity validation for price tiers

Context: Pricing tier logic for the `/calculate` endpoint originally fetched the highest applicable min_quantity tier and used it to price the order, effectively accepting arbitrary quantities.

What went wrong / what we learned: An unlisted quantity (1500) was silently rounded down to the nearest valid tier and accepted as an off-spec order instead of being rejected. This was fixed to require an exact match against QuantityTier.min_quantity. Lesson: quantity/tier matching logic needs explicit adjacent-value tests (values just above/below valid tiers), not just tests at the valid values themselves.

Source rule (if any): product-catalog.md (Step 3: Pricing calculation endpoint)

Proposed change: monitor only

Status: actioned

## 2026-08-11: Host port collisions required remapping

Context: Initial docker-compose.yml mapped standard ports (5432, 6379, 8025, 9000, 9001) which collided with existing host services during test.

What went wrong / what we learned: Relying on standard ports for local dev leads to collisions on developer machines with existing databases. We re-mapped all host ports to the 1xxxx range (Postgres: 15432, Redis: 16379, Mailhog: 11025/18025, MinIO: 19000/19001, API: 13000, Web: 13001) to ensure clean startup.

Source rule (if any): Containerization dev setup.

Proposed change: Use the 1xxxx port mappings documented here for any future onboarding or environment setup guides.

Status: actioned

## 2026-08-11: Native binary mismatch in bind-mounted node_modules

Context: Scaffolded Vite React app inside `apps/web` and used an Alpine Node container with a bind-mount for hot reloading.

What went wrong / what we learned: Running `npm install` on the Windows host and then bind-mounting that `node_modules` into the Alpine container caused the Vite dev server to crash due to incompatible native bindings (Rolldown). This was temporarily resolved by running `npm install && npm run dev` inside the container at startup, which fixes the binaries but slows down every boot.

Source rule (if any): Containerization hot reload.

Proposed change: Consider a named-volume workaround for `node_modules` later if the container startup time becomes annoying.

Status: open

---
End of feedback log.

# PixelToPieces — AI Bootstrap

Read this file first, every session, every compaction recovery.
Project: PixelToPieces. Print e-commerce storefront backed by an in-house
printing press (manual production workflow). Phase 1: storefront + cart +
checkout + admin, file-upload ordering. Phase 2 (later): in-browser design
editor. Two developers, building in-house with an agentic AI coding tool.

---

## 1. On Session Start

1. `PIXELTOPIECES.md` (this file)
2. `docs/ai-feedback.md` — past mistakes and resolutions; check before guessing on any error
3. `docs/adr/` — scan titles for relevant structural decisions
4. Load the relevant module spec (`docs/specs/<module>.md`) for the task
5. Create `session-scratch.md` in the target module directory — temp working memory

Do not assume prior context survived a compaction. Re-read 1–3 after any compaction.

---

## 2. Prerequisites — Verify Before Any Step

```bash
pwd                                   # confirm correct module directory
docker compose ps 2>/dev/null || echo "Docker services not running — run docker compose up -d from repo root"
ls node_modules 2>/dev/null || echo "MISSING — run npm/pnpm install first"
cat .env 2>/dev/null | grep -q DATABASE_URL || echo "MISSING .env — copy .env.example"
```

All local dev runs through `docker compose` from the repo root — PostgreSQL, backend, and frontend as services, so both developers run identical versions without manual installs. See `docker-compose.yml` at repo root and `architecture_parameters.yaml` `containerization` section.

On any prerequisite failure: check `docs/ai-feedback.md` for a prior occurrence before debugging from scratch.

---

## 3. File Structure

```
pixeltopieces/
    PIXELTOPIECES.md
    docs/
        specs/
            storefront.md
            cart-checkout.md
            admin-orders.md
            product-catalog.md
            editor.md              (Phase 2)
        architecture_parameters.yaml
        adr/
            0000-template.md
        ai-feedback.md
    apps/
        web/                        ← storefront + cart + checkout (customer-facing)
        admin/                      ← order/catalog management
    packages/
        shared/                     ← shared types, product/order schema, utils
```

Reference module to copy patterns from once Phase 1 storefront is built: `apps/web/src/features/product-catalog/`.

---

## 4. NEVER Rules

| Rule | Why |
|---|---|
| Never hardcode product specs (size/price/material) in UI components | Specs live in the product data model; UI reads them |
| Never accept an uploaded file without type + size validation | Bad files reach production queue undetected |
| Never process payment before order record is committed | Orphaned charges with no order |
| Never store payment card data yourself | PCI liability — use the payment gateway's tokenized flow only |
| Never expose the admin order/file-download routes without auth | Customer files and order data are sensitive |
| Never silently drop a failed file upload | Customer believes order succeeded when it didn't |
| Never invent a product spec (bleed/size/price) not in the spec doc | Wrong specs reach your press |
| Never ship a UI string without a plan for the other language, if multi-language is in scope | Decide language scope once in Phase 0; don't hardcode against it later |
| Never call a third-party SDK (S3/MinIO, payment gateway, email provider) directly from business logic | Go through the port interface (`BlobStorePort`, `PaymentPort`, `EmailPort`, `SecretsPort`) so the concrete provider can swap later — free/self-hosted in dev, paid/managed in production — with zero call-site changes |

---

## 5. Work Discipline

Decompose task → identify dependencies → execute in order → verify each step against NEVER rules.

Build order per module: data model → API routes → validation → UI → tests → done.

**Session scratch file**: quick notes during the session, no format required. At session end, promote class-of-issue items to `docs/ai-feedback.md`, then delete the scratch file.

Never invent paths, product specs, or pricing not present in the spec doc. Report the gap instead of guessing.

---

## 6. Spec Index

| File | Load when |
|---|---|
| `docs/specs/product-catalog.md` | Building product listing, product detail, or the pricing engine |
| `docs/specs/storefront.md` | Homepage, category pages, navigation |
| `docs/specs/cart-checkout.md` | Cart, checkout flow, payment integration |
| `docs/specs/admin-orders.md` | Admin panel, order queue, file retrieval for the press team |
| `docs/architecture_parameters.yaml` | Any tech-stack, version, or threshold question — load whole, it's small |
| `docs/ai-feedback.md` | Session start + any error |
| `docs/adr/` | Before any structural decision |

---

## 7. Checklist — New Feature/Route

1. Data model change (if any) — migration written, reversible
2. API route: validate input → business logic → response
3. UI: reads from real data model, no hardcoded values
4. Error states handled (upload failure, payment failure, empty states)
5. Basic test coverage for the happy path + one failure path
6. Spec doc updated if the feature changes documented behavior

---

## 8. Rule Precedence

Security/data-integrity rules (Section 4) > module spec doc > this file > developer judgement.
If a `NEVER` rule would be violated, stop and flag it rather than comply.

---

## 9. Session End

1. Promote scratch-file class-of-issue entries to `docs/ai-feedback.md`
2. List any follow-up work owed
3. Delete `session-scratch.md`

Skip for discussion-only sessions.

---
End of bootstrap.

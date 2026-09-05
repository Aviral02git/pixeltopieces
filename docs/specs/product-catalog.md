# product-catalog.md — Visiting Cards (Phase 1 scope)

Companion to `PIXELTOPIECES.md`. This is the authoritative spec for the product data model and catalog build. Phase 1 covers Visiting Cards only; other categories (Stationery, Packaging/Labels, Signs/Posters) are BUILD LATER — the schema must accommodate them without redesign, but do not build their UI or seed their data yet.

## 1. Scope

BUILD NOW: Visiting Cards product family — shape variants (standard, rounded, square, circle, oval, leaf, custom-shape), finish variants (glossy, matte, spot UV, raised foil), paper variants (standard, premium plus, kraft, pearl, diamond), specialty variants (magnetic, transparent, non-tearable), quantity-tier pricing, single product detail page, file-upload ordering (no in-browser editor).

BUILD LATER (stub, do not implement): visiting card holders, design/logo services, digital/QR business cards, in-browser editor integration point.

NOT DEVELOPED (do not build or stub): live bleed/safety enforcement (Phase 2 — editor only); this phase shows print-spec info as a static checklist to the customer, not enforced.

## 2. Data Model

### Product
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| category | enum | `visiting_cards` for Phase 1 |
| name | string | e.g. "Standard Visiting Cards" |
| slug | string | URL-friendly |
| base_price | decimal | lowest-tier price, in INR |
| active | boolean | |
| spec | jsonb | `{ trim_size_mm, bleed_mm, safety_margin_mm, dpi }` — used by editor in Phase 2, informational checklist in Phase 1 |

### ProductVariantOption (variant axes — shape, paper, finish)
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| product_id | uuid | FK |
| axis | enum | `shape` \| `paper` \| `finish` \| `specialty` |
| value | string | e.g. "rounded_corner", "matte", "spot_uv" |
| price_delta | decimal | additive to base_price; 0 for standard options |

### QuantityTier
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| product_id | uuid | FK |
| min_quantity | integer | e.g. 1000, 2000, 3000 |
| unit_price | decimal | price per card at this tier |

**Minimum order rule:** 1000 units minimum, orders must be in multiples of 1000 (1000, 2000, 3000, ...). Enforce at both the API (reject non-conforming quantity) and UI (quantity selector steps by 1000, cannot go below 1000).

### Order / OrderItem
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| customer_id | uuid | FK |
| status | enum | `received` \| `in_production` \| `shipped` \| `cancelled` |
| items | OrderItem[] | |

OrderItem: product_id, selected variant option ids, quantity, unit_price_at_order, uploaded_file_url, uploaded_file_status (`pending_review` \| `approved` \| `rejected`).

## 3. Pricing Logic

`final_price = quantity_tier.unit_price × quantity + sum(selected variant option price_deltas)`. Quantity tier selected by matching the ordered quantity to the tier whose `min_quantity` is the highest value ≤ ordered quantity. Quantity must be a multiple of 1000; reject otherwise.

**Confirmed pricing (Standard shape, base product):**
| Quantity | Unit price | Total |
|---|---|---|
| 1000 | ₹1.30 | ₹1,300 |
| 2000 | ₹1.20 | ₹2,400 |

**Confirmed pricing (Rounded/Square shape — premium variant, +price_delta over Standard):**
| Quantity | Unit price | Total |
|---|---|---|
| 1000 | ₹1.60 | ₹1,600 |
| 2000 | ₹1.42 | ₹2,840 |

Represent the premium shapes as `price_delta` per unit over Standard at each tier (e.g. Rounded/Square delta at 1000 = ₹0.30/unit, at 2000 = ₹0.22/unit), or as their own QuantityTier rows directly — implementer's choice, document whichever is used.

**Beyond 2000 units:** no confirmed pricing yet. Use the 2000-tier unit price as a flat rate for any quantity above 2000 until real pricing is provided — mark this clearly as a placeholder rule, not a business decision, so it's easy to find and correct.

## 4. File Upload Requirements

Accept: PDF, PNG, JPG, TIFF. Max 30MB (per `architecture_parameters.yaml`). On upload: validate type + size, store via `BlobStorePort` (MinIO adapter in dev, swappable to S3/Azure/GCS in production per `architecture_parameters.yaml` `object_storage` — business logic never calls the MinIO SDK directly), record `uploaded_file_url` on the order item. Show the customer a static print-spec checklist (bleed/safety/DPI from `product.spec`) as guidance text — not enforced programmatically in Phase 1.

## 5. Pages

- `/visiting-cards` — category landing, links to shape sub-pages
- `/visiting-cards/:shape-slug` — product detail: variant selectors (paper, finish, specialty), quantity tier picker, live price calculation, file upload, add to cart
- Admin: product list (add/edit price, variants, active status), order queue (view uploaded file, mark status)

## 6. Open Items

- Pricing confirmed for Standard and Rounded/Square shapes at 1000 and 2000 units (§3). Pricing beyond 2000 units and for other shapes (Circle, Oval, Leaf, Custom) still needed before those variants can launch.
- Exact starting variant set to launch with vs. defer — confirmed: launch with Standard and Rounded/Square first (pricing available); other shapes added once priced.

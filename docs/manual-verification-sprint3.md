# PixelToPieces (PXP) — Sprint 3 Manual Verification Walkthrough Guide

**Context:** Sprint 3 (Cart Infrastructure, Checkout Flow, Order Pipeline State Machine & Dashboard Integration)  
**Authoritative Reference:** `sheets/PixelToPieces_Sprint3.xlsx` (Steps 1 – 5)  
**Acceptance Criteria:** "Manual walkthrough: Configurator -> Add to Cart -> Checkout -> Pay -> /order-confirmed/:id -> /account reflects paid order. Zero mock data, real PostgreSQL persistence, and zero localStorage auth."

---

## 1. Local Environment & Service URLs

Ensure all Docker containers are running (`docker compose up -d`).

| Service | Local URL | Description |
|---|---|---|
| **Storefront Web App** | [http://localhost:13001](http://localhost:13001) | Storefront, Configurator, Cart Drawer, Checkout, Dashboard |
| **Backend REST API** | [http://localhost:13000](http://localhost:13000) | Express.js API & Prisma Engine |
| **Mailhog Web Interface** | [http://localhost:18025](http://localhost:18025) | Captured SMTP commercial invoice emails |
| **MinIO Console** | [http://localhost:19001](http://localhost:19001) | Object storage console (`minioadmin` / `minioadmin`) |
| **PostgreSQL Database** | `localhost:15432` | Relational database (`pxp_user` / `pixeltopieces`) |
| **Redis Cache** | `localhost:16379` | Session storage & active cart storage |

---

## 2. Step-by-Step Walkthrough Journey

### Step 1: Customer Account Sign In / Sign Up
> **Objective:** Ensure the session is tied to an authenticated customer so your completed order populates your private account dashboard.

1. Open your browser and navigate to: **[http://localhost:13001/signup](http://localhost:13001/signup)** (or `/login`).
2. Register a new commercial customer account:
   - **Full Name:** `Rahul Mehta`
   - **Work Email:** `rahul@corporatehub.in` (or your chosen email)
   - **Password:** `Password123!`
3. Click **"Create Commercial Account"**.
4. **Verification Points:**
   - You are redirected to the homepage.
   - The navigation bar displays your initial avatar (e.g. `R`) with **"Rahul Mehta"**.
   - No sensitive credentials or auth tokens exist in `localStorage` (secured via HttpOnly `pxp_session` cookie).

---

### Step 2: Configure Visiting Cards & Upload Artwork
> **Objective:** Verify live tiered pricing calculation, visual die-cut card preview, and genuine MinIO artwork upload.

1. Navigate to the Visiting Cards Configurator: **[http://localhost:13001/visiting-cards/visiting-cards](http://localhost:13001/visiting-cards/visiting-cards)**.
2. **Select Die-Cut Shape:**
   - Click **"Rounded"** (6mm corner radius).
   - *Visual Check:* Observe the left-hand card visual preview dynamically transforms its SVG geometry to rounded corners.
3. **Select Batch Quantity:**
   - Click **"1,000 Cards"**.
   - *Financial Check:* The live calculation dynamically queries `/api/v1/products/visiting-cards/calculate` and displays:
     - **Total:** `&#8377;1,600.00`
     - **Unit Rate:** `&#8377;1.60/card`
     - **Breakdown:** Base tier `&#8377;1.30` + Rounded Die-Cut `+&#8377;0.30`.
4. **Upload Print-Ready Artwork Proof:**
   - Under the *"Upload Print-Ready Artwork"* section, click or drag-and-drop any sample image file (PNG, JPG, or PDF).
   - *Verification:* The upload progress bar completes, turning emerald green with a checkmark badge: *"File verified & stored in object storage (MinIO)"*.
5. Click **"Add to Commercial Print Cart"**.
   - *Visual Check:* A green confirmation toast appears, the **Cart Drawer** smoothly slides in from the right edge, and the Navbar cart icon counter increments to **"1"**.

---

### Step 3: Test Cart Drawer & Dedicated `/cart` Page
> **Objective:** Verify live quantity steppers (+1,000 increments), tier discount recalculation, and empty state.

1. **In the Slide-Out Cart Drawer:**
   - Verify product name: *"Visiting Cards - Premium 350 GSM"*.
   - Verify line item options: *"Rounded Die-Cut"* badge and verified artwork proof tag.
   - Click the **`+`** button on the quantity stepper:
     - Quantity steps up from `1,000` to **`2,000 units`**.
     - *Price Recalculation Check:* Subtotal updates in real time from `&#8377;1,600.00` to **`&#8377;2,840.00`** (volume discount applied: `&#8377;1.42/card`).
     - The **`-`** button is disabled when at the 1,000 MOQ threshold.
2. Click **"View Full Cart"** (or open **[http://localhost:13001/cart](http://localhost:13001/cart)**).
3. **On the Dedicated Cart Page:**
   - Inspect the tabular layout: Subtotal is `&#8377;2,840.00`, with an estimated 18% GST of `&#8377;511.20`.
   - Click the artwork *"Inspect Proof"* link to preview the uploaded file in a new tab.
4. Click **"Proceed to Commercial Checkout"**.

---

### Step 4: Checkout Delivery Form & Shipping Quote
> **Objective:** Verify Indian PIN code validation, shipping method rules, and authoritative 18% GST calculation.

1. You are directed to: **[http://localhost:13001/checkout](http://localhost:13001/checkout)**.
2. **Fill in the Delivery Address Form:**
   - **Full Name:** `Rahul Mehta`
   - **Phone Number:** `9845012345`
   - **Work Email:** `rahul@corporatehub.in`
   - **Street Address:** `Plot 24, Prestige Tech Park, Marathahalli-Sarjapur Outer Ring Road`
   - **Landmark:** `Near Kadubeesanahalli Bridge`
   - **City:** `Bangalore`
   - **State:** `Karnataka`
   - **PIN Code:** `560103` *(must be 6 digits, e.g. 560103)*
   - **GSTIN (Optional):** `29ABCDE1234F1Z5`
3. **Select Shipping Method:**
   - Select **"Standard Commercial Freight (3-5 Business Days)"** (`&#8377;150.00`, Free for orders $\ge$ `&#8377;3,000.00`).
4. **Audit the Sticky Order Summary Card:**
   - **Production Subtotal:** `&#8377;2,840.00`
   - **Commercial Freight:** `&#8377;150.00`
   - **18% GST:** `&#8377;538.20` *(calculated as 18% of [2,840 + 150])*
   - **Grand Total:** **`&#8377;3,528.20`**
5. Click **"Place Order & Proceed to Payment"**.

---

### Step 5: Simulated Payment Gateway Sandbox Modal
> **Objective:** Verify payment failure handling and payment success state machine transitions.

1. A payment sandbox modal opens over the checkout screen:
   - Displays sequential Order Number: **`PXP-2026-XXXX`** (e.g. `PXP-2026-1004`).
   - Displays Customer Name, Email, and Total: **`&#8377;3,528.20`**.
2. *(Optional Decline Test):* Click the rose button **"Simulate Failed Payment"**.
   - *Verification:* An inline alert banner warns *"Simulated payment declined by card network or issuer"*, order transitions to `CANCELLED`, and you can retry.
3. Click the emerald button **"Simulate Successful Payment"**.
   - *Verification:* The modal displays a processing spinner for ~800ms, transitions order status to `PAID` $\rightarrow$ `PRODUCTION_QUEUED`, clears your local cart context, and automatically redirects you to the confirmation page.

---

### Step 6: Order Confirmation & Receipt Screen
> **Objective:** Verify customer receipt presentation, Heidelberg offset press schedule, and cart auto-flush.

1. You are redirected to: **[http://localhost:13001/order-confirmed/:orderId](http://localhost:13001/order-confirmed/:orderId)**.
2. **Review Confirmation Elements:**
   - Status Badge: **"PRODUCTION QUEUED"** (emerald pulsing indicator).
   - Order Number: **`PXP-2026-XXXX`**.
   - Simulated Transaction Reference: **`PAY_SIM_...`**.
   - Offset Press Schedule: *"Heidelberg Speedmaster XL 106 offset plates scheduled for imaging."*
   - Full delivery address, tax invoice breakdown (Subtotal, Freight, 18% GST, Grand Total).
3. **Cart Reset Verification:**
   - Look at the cart badge in the top Navbar: it has reset to **0**.
   - Open `/cart`: shows the empty cart state with *"Your Cart is Empty"* and a *"Browse Visiting Cards"* button.

---

### Step 7: Customer Dashboard Order History (`/account`)
> **Objective:** Verify real-time database query of customer order history.

1. Click your name/avatar in the top navigation bar or navigate to: **[http://localhost:13001/account](http://localhost:13001/account)**.
2. Scroll to the **"Commercial Production Orders"** section:
   - Your newly placed order is rendered as an order card.
   - Shows **Order Number** (`PXP-2026-XXXX`), **Date Placed**, and destination (`Bangalore, Karnataka`).
   - Shows Status Badge: **`Production Queued`**.
   - Shows Grand Total: **`&#8377;3,528.20`**.
   - Shows Line Items: `2,000 units`, `Rounded Die-Cut`, Proof ID reference.
3. Click **"View Confirmation / Invoice"**:
   - Seamlessly re-opens your official invoice receipt at `/order-confirmed/:orderId`.

---

### Step 8: Mailhog Commercial Invoice Verification
> **Objective:** Verify real background email delivery and formatting via local SMTP.

1. Open the Mailhog web interface: **[http://localhost:18025](http://localhost:18025)**.
2. Look at the top message in the inbox:
   - **Subject:** `Order Confirmed - PXP-2026-XXXX | PixelToPieces Commercial Press`
   - **To:** `rahul@corporatehub.in`
   - Second notification sent to: `teampixeltopieces@gmail.com`
3. Click on the email to view the body:
   - Verify the official invoice text layout:
     - Client Name, Phone, and Email
     - Delivery Address & Shipping Method
     - Queued Production Batches (Quantity, Rate, Proof ID)
     - Financial Breakdown (Subtotal, Freight, 18% GST, Grand Total)
     - Payment Status: `PAID IN FULL (Simulated Gateway)`
     - Transaction Ref: `PAY_SIM_...`

---

## 3. Automated Test Suite Command

You can re-run the complete automated end-to-end test suite at any time from your terminal:

```powershell
node E:\pxp\scripts\test-sprint3-final.mjs
```

**Expected Result:**
```
================================================================================
TOTAL SPRINT 3 FINAL E2E TESTS: 57 PASSED, 0 FAILED
================================================================================
```

---

## 4. Verification Checklist

| # | Step | Acceptance Criteria | Verified? |
|:---:|---|---|:---:|
| 1 | **Configurator** | Live price updates on variant/quantity change; MinIO upload succeeds | [ ] |
| 2 | **Cart Drawer & Page** | Multiples of 1,000 quantity steps; subtotal recalculation; clean `&#8377;` UTF-8 | [ ] |
| 3 | **Checkout Quote** | 6-digit PIN code validation; freight rules; accurate 18% GST computation | [ ] |
| 4 | **Payment Sandbox** | Decline triggers error banner; Approve transitions order to `PRODUCTION_QUEUED` | [ ] |
| 5 | **Cart Auto-Flush** | Redis cart emptied upon payment; navbar badge resets to 0 | [ ] |
| 6 | **Order Confirmation** | Receipt screen displays order number, `PAY_SIM_...` ref, and press queue notice | [ ] |
| 7 | **Account Dashboard** | Paid order appears under `/account` with status badge and invoice link | [ ] |
| 8 | **Mailhog Inbox** | Plain-text invoice captured at [http://localhost:18025](http://localhost:18025) | [ ] |

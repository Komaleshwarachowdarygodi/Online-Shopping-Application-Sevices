# CartSphere Zero-Budget Production Deployment Guide
**(Vercel Free + Render Free + TiDB Cloud Starter)**

This guide deploys CartSphere with **zero hardcoded secrets**, **zero monthly cost**, and **no destructive changes** to existing data or `ADMIN` accounts.

> **Free-tier limits to remember:**
> - **Render Free:** 750 shared instance hours/month across all 5 web services, 512 MB RAM / ~0.1 CPU each, auto-sleep after 15 min idle (~50–90s cold start). **Do NOT run a 24/7 uptime pinger on all 5 services** (that burns 750 hours in ~6.25 days).
> - **TiDB Cloud Starter:** 5 GiB row storage + 50M RUs/month free, **TLS mandatory** (public CA, trusted by Java 21 default `cacerts`).
> - **Vercel Hobby:** 100 GB bandwidth/month, strictly **non-commercial** (academic/portfolio demos).

---

## 1. Database — TiDB Cloud Starter (`shopping_app`)

1. Create a free **TiDB Cloud Starter** cluster (no credit card required).
2. In the SQL Editor (or `mysql` CLI with `--ssl-mode=VERIFY_IDENTITY`):
   - Run [database/shopping_app-schema.sql](../database/shopping_app-schema.sql) **once** on a fresh cluster (creates `shopping_app`, all 7 tables, and seeds 12 sample products if `products` is empty).
   - If `shopping_app` already exists from an earlier import, run the idempotent migration [database/migrations/2026-12-24-add-order-coupon-columns.sql](../database/migrations/2026-12-24-add-order-coupon-columns.sql) to safely add `coupon_code` and `discount_amount` on `orders`.
3. Verify your existing `ADMIN` accounts (`your-admin@cartsphere.local` and `godikomaleshwara1411@gmail.com`) are present with `role = 'ADMIN'`. Do **not** overwrite their password hashes.
4. Use this **TLS-verified JDBC URL** for all 4 DB-backed services:
   ```text
   jdbc:mysql://<tidb-host>:4000/shopping_app?sslMode=VERIFY_IDENTITY&useSSL=true&serverTimezone=UTC
   ```

---

## 2. Backend — Render Free (5 Services; Discovery Server Excluded)

Deploy using [render.yaml](../render.yaml) (Render **Blueprints** → connect GitHub repo → `main`).
`discovery-server` is intentionally **excluded** because `EUREKA_CLIENT_ENABLED=false` uses direct HTTPS URLs.

| Render Service | Port | Service-Specific Env Vars |
| --- | --- | --- |
| `cartsphere-user-service` | `8081` | `USER_DB_URL` |
| `cartsphere-product-service` | `8082` | `PRODUCT_DB_URL`, `INTERNAL_SERVICE_KEY` |
| `cartsphere-order-service` | `8083` | `ORDER_DB_URL`, `INTERNAL_SERVICE_KEY`, `PRODUCT_SERVICE_URL` |
| `cartsphere-payment-service` | `8084` | `PAYMENT_DB_URL`, `INTERNAL_SERVICE_KEY`, `ORDER_SERVICE_URL` |
| `cartsphere-api-gateway` | `8080` | `USER_SERVICE_URI`, `PRODUCT_SERVICE_URI`, `ORDER_SERVICE_URI`, `PAYMENT_SERVICE_URI`, `CORS_ALLOWED_ORIGINS` |

Shared `sync: false` secrets (set in Render Dashboard, **never** commit to GitHub):
- `DB_USERNAME`, `DB_PASSWORD` (TiDB Cloud Starter user & password)
- `JWT_SECRET` (**identical** strong random Base64 >= 32-byte key on ALL 5 services)
- `INTERNAL_SERVICE_KEY` (**identical** strong random secret on `product`, `order`, `payment`)

Notes:
- **Admin bootstrap is intentionally omitted** in `render.yaml` so Render never interferes with your two existing `ADMIN` accounts.
- `JPA_DDL_AUTO=none` prevents Hibernate from altering TiDB `ENUM`/`TIMESTAMP` columns.
- HikariCP is capped at `max=3` / `min-idle=1` per service (max 12 connections total) for 512 MB RAM and TiDB RU efficiency.
- Confirm the actual Render URLs match `PRODUCT_SERVICE_URL`, `ORDER_SERVICE_URL`, and `*_SERVICE_URI` (if Render adds a random suffix to any service hostname, update those env vars to match).

---

## 3. Frontend — Vercel Free (Hobby)

1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (Build: `npm run build`, Output: `dist`).
4. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-api-gateway>.onrender.com` *(no trailing slash)*
5. [frontend/vercel.json](../frontend/vercel.json) already configures SPA rewrites (`/(.*) → /index.html`).
6. Deploy, copy your exact Vercel URL (`https://<your-app>.vercel.app`, **no trailing slash**), and set it as `CORS_ALLOWED_ORIGINS` on `cartsphere-api-gateway` (then redeploy the gateway).

---

## 4. Production Smoke Test Checklist

- [ ] Hit `/actuator/health` on all 5 Render services → `{"status":"UP"}` (wait ~60s if waking up).
- [ ] `GET https://<gateway>/api/products` → returns seeded products.
- [ ] `POST https://<gateway>/internal/products/1/reserve` → returns `403 Forbidden`.
- [ ] `GET https://<gateway>/actuator/gateway/routes` → blocked/unavailable (not exposed in prod).
- [ ] Register a test customer → Login → Refresh page (auth persists) → Logout.
- [ ] Login with both existing `ADMIN` accounts → verify Dashboard, Products, Orders, Users, Payments, Coupons.
- [ ] Product CRUD (create → update → delete test item).
- [ ] Checkout with coupon → simulated payment decline, then success → cancel test order restores stock & marks order payment `REFUNDED`.
- [ ] Verify zero CORS errors in browser DevTools on the live Vercel domain.

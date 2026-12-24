# CartSphere Deployment Checklist (Render + Vercel + Managed MySQL)

This guide deploys CartSphere cleanly to the cloud with **zero hardcoded secrets**.

## 1. External Managed MySQL 8 Provider

Provision a MySQL 8-compatible managed database (e.g., **Aiven for MySQL**, **TiDB Cloud Serverless**, or **Railway MySQL**).

1. Create 4 separate databases inside the instance:
   - `userdb`
   - `productdb`
   - `orderdb`
   - `paymentdb`
2. Run each schema script in `database/` once against the matching database.
3. Note your SSL JDBC parameters (e.g. `?useSSL=true&requireSSL=true&serverTimezone=UTC`).

## 2. Backend Microservices on Render

Create a **Web Service** (Runtime: **Docker**) for each service. Because free Render services do not support private Eureka peering seamlessly across sleeping containers, the **recommended cloud setup** sets `EUREKA_CLIENT_ENABLED=false` and passes direct service URLs!

| Render Service | Dockerfile Path | Port | Key Extra Env Vars |
| --- | --- | --- | --- |
| `cartsphere-user-service` | `backend/user-service/Dockerfile` | `8081` | `USER_DB_URL`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` |
| `cartsphere-product-service` | `backend/product-service/Dockerfile` | `8082` | `PRODUCT_DB_URL` |
| `cartsphere-order-service` | `backend/order-service/Dockerfile` | `8083` | `ORDER_DB_URL`, `PRODUCT_SERVICE_URL=https://cartsphere-product-service.onrender.com` |
| `cartsphere-payment-service` | `backend/payment-service/Dockerfile` | `8084` | `PAYMENT_DB_URL`, `ORDER_SERVICE_URL=https://cartsphere-order-service.onrender.com` |
| `cartsphere-api-gateway` | `backend/api-gateway/Dockerfile` | `8080` | `USER_SERVICE_URI`, `PRODUCT_SERVICE_URI`, `ORDER_SERVICE_URI`, `PAYMENT_SERVICE_URI`, `CORS_ALLOWED_ORIGINS` |

Shared environment variables across backend services:
- `DB_USERNAME` / `DB_PASSWORD`
- `JWT_SECRET` (same strong random Base64 >= 32-byte key on ALL services)
- `INTERNAL_SERVICE_KEY` (same strong random string on `product`, `order`, `payment`)
- `EUREKA_CLIENT_ENABLED=false`
- `JPA_DDL_AUTO=validate` (after running schema scripts) or `update`

> Note: Render free-tier web services spin down after inactivity (cold start ~30–50s). Hit `/actuator/health` on each service before a live demo.

## 3. Frontend on Vercel

1. Import the GitHub repo in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite** (`npm run build`, output `dist`).
4. Add environment variable:
   - `VITE_API_BASE_URL=https://cartsphere-api-gateway.onrender.com`
5. Add a `vercel.json` rewrite if you want SPA deep links (`/orders/1`, `/products/5`) to resolve cleanly on refresh (already prepared below in checklist):
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
6. Copy your Vercel URL into `CORS_ALLOWED_ORIGINS` on `cartsphere-api-gateway` and redeploy the gateway.

## 4. Post-Deploy Smoke Check

- [ ] `GET /api/products` via Gateway returns 12 seeded products.
- [ ] `POST /internal/products/1/reserve` via Gateway returns `403 Forbidden`.
- [ ] Register customer -> Login -> Place order -> Simulated payment (decline, then success) -> Cancel test order restores stock.
- [ ] Login as bootstrapped `ADMIN` -> verify Dashboard KPIs, Product CRUD, Order status update, and Users list.

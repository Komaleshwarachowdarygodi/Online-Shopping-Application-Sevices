# CartSphere — Full-Stack Online Shopping Microservices

A production-structured online shopping platform built with **Java 21 LTS**, **Spring Boot 3.4.13**, **Spring Cloud 2024.0.3 (Moorgate)**, **MySQL 8**, and **React + TypeScript + Vite + Tailwind CSS**.

## Architecture

- **discovery-server** (`8761`): Netflix Eureka service registry
- **api-gateway** (`8080`): Spring Cloud Gateway (JWT edge validation, CORS, blocks `/internal/**`)
- **user-service** (`8081`, `userdb`): Registration, login, BCrypt, JJWT 0.12.7, profile, admin bootstrapper
- **product-service** (`8082`, `productdb`): Catalog CRUD, search/filter/sort, atomic stock reservation/release
- **order-service** (`8083`, `orderdb`): Order placement via OpenFeign, server-side totals (`BigDecimal`), Saga stock compensation
- **payment-service** (`8084`, `paymentdb`): Simulated payments (`CARD`, `UPI`, `NET_BANKING`, `COD`) with OpenFeign sync to `order-service`
- **frontend** (`5173`): Deep obsidian / slate / electric-gold React UI across 16 routes

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Quick Start (Local, Without Docker)

1. **Initialize MySQL 8 databases** (run each script in MySQL Workbench or `mysql` CLI):
   - `database/user-schema.sql`
   - `database/product-schema.sql` (includes 12 sample products)
   - `database/order-schema.sql`
   - `database/payment-schema.sql`
2. **Copy `.env.example` to `.env`** and fill in your local MySQL credentials, a strong Base64 `JWT_SECRET` (>= 32 bytes), `INTERNAL_SERVICE_KEY`, and optional `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD`.
3. **Export those env vars** in your terminal session (or run via IntelliJ/VS Code env config) and start backend services with **JDK 21** in order:
   1. `backend/discovery-server` (`mvn spring-boot:run`)
   2. `backend/user-service` (`mvn spring-boot:run`)
   3. `backend/product-service` (`mvn spring-boot:run`)
   4. `backend/order-service` (`mvn spring-boot:run`)
   5. `backend/payment-service` (`mvn spring-boot:run`)
   6. `backend/api-gateway` (`mvn spring-boot:run`)
4. **Start the frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## Running Tests

Every backend microservice includes H2-backed unit & integration tests (no MySQL required to run tests):

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
mvn -f backend/product-service/pom.xml test
mvn -f backend/user-service/pom.xml test
mvn -f backend/order-service/pom.xml test
mvn -f backend/payment-service/pom.xml test
mvn -f backend/api-gateway/pom.xml test
```

## Docker Compose (Once Docker Desktop is Installed)

```bash
cp .env.example .env
# Edit .env with real local values
docker compose up --build
```

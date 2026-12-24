# CartSphere System Architecture

CartSphere follows a clean **database-per-service** Spring Cloud microservices architecture with a React + TypeScript + Vite single-page frontend.

## High-Level Topology

```mermaid
flowchart LR
    Browser["React + Vite Frontend\n(Port 5173)"] -->|"HTTPS / REST + JWT"| GW["API Gateway\nSpring Cloud Gateway\n(Port 8080)"]
    GW -.->|"Service Lookup"| Eureka["Discovery Server\nNetflix Eureka\n(Port 8761)"]

    GW -->|"/api/auth/**, /api/users/**"| User["User Service\n(Port 8081)"]
    GW -->|"/api/products/**"| Product["Product Service\n(Port 8082)"]
    GW -->|"/api/orders/**"| Order["Order Service\n(Port 8083)"]
    GW -->|"/api/payments/**"| Payment["Payment Service\n(Port 8084)"]

    Order -->|"OpenFeign + X-Internal-Service-Key\n/internal/products/**"| Product
    Payment -->|"OpenFeign + X-Internal-Service-Key\n/internal/orders/**"| Order

    User --> UserDB[("MySQL: userdb")]
    Product --> ProductDB[("MySQL: productdb")]
    Order --> OrderDB[("MySQL: orderdb")]
    Payment --> PaymentDB[("MySQL: paymentdb")]
```

## Checkout & Compensation Sequence

```mermaid
sequenceDiagram
    actor C as Customer
    participant FE as React Frontend
    participant GW as API Gateway
    participant O as Order Service
    participant P as Product Service
    participant Pay as Payment Service

    C->>FE: Click Place Order
    FE->>GW: POST /api/orders (JWT)
    GW->>O: Forward w/ X-User-Id, X-User-Role
    loop For each cart item
        O->>P: GET /internal/products/{id} (Internal Key)
        O->>P: POST /internal/products/{id}/reserve (Atomic UPDATE)
    end
    alt Reservation fails on later item
        O->>P: POST /internal/products/{prev}/release (Compensate!)
        O-->>FE: 409 Conflict / 404 Not Found
    else All items reserved
        O->>O: Save order + items (BigDecimal total)
        O-->>FE: 201 Created (PENDING)
    end
    C->>FE: Complete Simulated Payment
    FE->>GW: POST /api/payments (JWT)
    GW->>Pay: Forward request
    Pay->>O: GET /internal/orders/{id} (Verify owner & amount)
    Pay->>Pay: Save simulated payment record
    Pay->>O: PUT /internal/orders/{id}/payment-status
    O-->>Pay: Order CONFIRMED (on SUCCESS)
    Pay-->>FE: Receipt / Decline status
```

## Security Controls

- **BCrypt password hashing** (`BCryptPasswordEncoder(10)`) in `user-service`.
- **Stateless HS256 JWT** (`sub=userId`, `role`, `email`, `fullName`) verified at both API Gateway edge and every downstream service.
- **Role-Based Access Control (RBAC)**: `CUSTOMER` vs `ADMIN` enforced via Spring Security filter chains.
- **Internal endpoint isolation**:
  - `/internal/**` is explicitly blocked with `403 Forbidden` at `api-gateway`.
  - Any spoofed client `X-Internal-Service-Key` header is stripped at the gateway.
  - Downstream `/internal/**` routes validate `X-Internal-Service-Key` using constant-time `MessageDigest.isEqual`.
- **Zero real card data**: Payment Service simulates outcomes only.
- **No hardcoded credentials**: All DB, JWT, internal key, and admin bootstrap values come from environment variables.

## Service & Port Matrix

| Service | Port | Database | Key Responsibility |
| --- | --- | --- | --- |
| `discovery-server` | `8761` | None | Netflix Eureka service registry |
| `api-gateway` | `8080` | None | Routing, CORS, JWT edge check, `/internal/**` blocking |
| `user-service` | `8081` | `userdb` | Auth, BCrypt, JWT issuance, profiles, admin user roles |
| `product-service` | `8082` | `productdb` | Catalog CRUD, search/filter/sort, atomic stock reserve/release |
| `order-service` | `8083` | `orderdb` | Order creation, server-side totals, Saga compensation, cancel |
| `payment-service` | `8084` | `paymentdb` | Simulated payment recording, duplicate prevention, order sync |
| `frontend` | `5173` | None | React 18 + TypeScript + Vite + Tailwind CSS dark/gold UI |

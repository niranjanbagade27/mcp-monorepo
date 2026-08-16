# Enterprise Model Context Protocol (MCP) Ecosystem

An end-to-end distributed system demonstrating the **Model Context Protocol (MCP)** with **Role-Based Access Control (RBAC)**, Spring Boot microservices, OpenAPI/Swagger documentation, Spring Actuator health monitoring, and a Next.js 15 Web Control Center.

---

## 🏛️ Architecture Overview

```
[ Next.js Web App (:3000) / LLM Client ]
                  │
                  ▼
   [ TypeScript MCP Gateway (:4000) ]
   ├── SSE Transport (/sse)
   ├── REST Bridge (/api/gateway/execute-tool)
   └── Real-time Telemetry & Security Violation Logger
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
 [ Auth Service (:8083) ]    [ Backend Services ]
 └── RBAC Policy Engine      ├── Customer Service (:8081)
                             └── Billing Service (:8082)
```

---

## 🚀 Services & Ports

| Service | Technology | Port | Swagger UI / Endpoint | Actuator Health |
|---|---|---|---|---|
| **Customer Service** | Spring Boot 3.4.2 | `8081` | [http://localhost:8081/swagger-ui/index.html](http://localhost:8081/swagger-ui/index.html) | `/actuator/health` |
| **Billing Service** | Spring Boot 3.4.2 | `8082` | [http://localhost:8082/swagger-ui/index.html](http://localhost:8082/swagger-ui/index.html) | `/actuator/health` |
| **Auth Service** | Spring Boot 3.4.2 | `8083` | [http://localhost:8083/swagger-ui/index.html](http://localhost:8083/swagger-ui/index.html) | `/actuator/health` |
| **MCP Gateway** | TypeScript / Express | `4000` | [http://localhost:4000/api/gateway/tools](http://localhost:4000/api/gateway/tools) | `/api/gateway/health` |
| **Web Control Center** | Next.js 15 / React 19 | `3000` | [http://localhost:3000](http://localhost:3000) | — |

---

## 🛡️ Predefined Personas & RBAC Matrix

| Persona | Role | Permissions | Customer Read/Write | Billing Read/Write/Pay |
|---|---|---|---|---|
| **Alice Vance** | `ROLE_ADMIN` | `customers:read`, `customers:write`, `billing:read`, `billing:write`, `billing:pay` | Full Access | Full Access |
| **Bob Martinez** | `ROLE_BILLING_AGENT` | `customers:read`, `billing:read`, `billing:write`, `billing:pay` | Read Only | Full Access |
| **Charlie Davis** | `ROLE_CUSTOMER_SUPPORT` | `customers:read`, `customers:write`, `billing:read` | Full Access | Read Only |
| **Diana Prince** | `ROLE_READONLY` | `customers:read`, `billing:read` | Read Only | Read Only |
| **Eve Hacker** | `ROLE_SUSPENDED` | *(None)* | 🚫 Blocked | 🚫 Blocked |

---

## 🛠️ Registered MCP Tools (11 Domain Tools)

1. `list_customers`: Query customer accounts by status, tier, or search query.
2. `get_customer`: Retrieve customer profile by ID.
3. `get_recent_customers`: Retrieve top `k` most recent customers.
4. `create_customer`: Register a new customer in the customer database.
5. `update_customer`: Update customer profile, tier, status, or credit limit.
6. `block_customer`: Block/suspend a customer account by ID with optional reason.
7. `list_invoices`: Retrieve customer invoices with status filters.
8. `get_invoice`: Retrieve full itemized invoice breakdown.
9. `create_invoice`: Generate a new itemized billing invoice.
10. `pay_invoice`: Record payment and update invoice status to `PAID`.
11. `get_customer_billing_summary`: Calculate customer financial standing and balances.

---

## ⚡ Getting Started

### 1. Launching All Services
Double click `start-all.bat` or run:
```cmd
start-all.bat
```

### 2. Stopping All Services
```cmd
stop-all.bat
```

### 3. Running Services Individually
- **Customer Service**: `cd services/customer-service && mvn spring-boot:run`
- **Billing Service**: `cd services/billing-service && mvn spring-boot:run`
- **Auth Service**: `cd services/auth-service && mvn spring-boot:run`
- **MCP Gateway**: `cd mcp-gateway && npm start`
- **Web App**: `cd web_app && npm run dev`

# HomeBridge Backend API

Enterprise NestJS, TypeScript, and Node.js backend API service for the HomeBridge Real Estate platform.

---

## 🏗️ Architecture Overview

The backend is built following NestJS best practices, modular architecture, and domain-driven design principles. Cross-cutting concerns (authentication, validation, exception handling, response formatting, logging) are abstracted into the `common/` layer, while business logic is partitioned into dedicated domain feature modules in `modules/`.

```
backend/
├── .env.example              # Environment variables template
├── .eslintrc.js              # ESLint configuration
├── .gitignore                # Git ignore rules
├── .prettierrc               # Prettier code formatting rules
├── docker-compose.yml        # Multi-container setup (API, PostgreSQL, Redis)
├── Dockerfile                # Multi-stage production and development Dockerfile
├── nest-cli.json             # NestJS CLI configuration
├── package.json              # Dependencies and scripts
├── README.md                 # Backend documentation
├── tsconfig.json             # TypeScript configuration and path aliases
├── tsconfig.build.json       # Production build configuration
│
├── src/
│   ├── main.ts               # Application entrypoint & global bootstrap
│   ├── app.module.ts         # Root application module
│   ├── app.controller.ts     # Root health / status controller
│   ├── app.service.ts        # Root service
│   │
│   ├── common/               # Shared cross-cutting concerns
│   │   ├── constants/        # Application-wide constants & Swagger metadata
│   │   ├── decorators/       # Custom parameter & method decorators (@CurrentUser, @Public, @Roles)
│   │   ├── dto/              # Common DTOs (PaginationQueryDto, ApiResponseDto)
│   │   ├── enums/            # Shared business enums (Role, ListingStatus, ContractStatus, etc.)
│   │   ├── filters/          # Global exception filters (HttpExceptionFilter, AllExceptionsFilter)
│   │   ├── guards/           # Route guards (JwtAuthGuard, RolesGuard)
│   │   ├── interceptors/     # Global interceptors (TransformInterceptor, LoggingInterceptor)
│   │   ├── interfaces/       # Shared TypeScript interfaces (ActiveUserData, PaginatedResult)
│   │   ├── middleware/       # Express middlewares (RequestIdMiddleware)
│   │   └── utils/            # Helper utilities (pagination helpers)
│   │
│   ├── config/               # Namespaced type-safe configuration
│   │   ├── app.config.ts     # Server, host, port, CORS settings
│   │   ├── database.config.ts# PostgreSQL connection settings
│   │   ├── auth.config.ts    # JWT secrets, token expiration rules
│   │   └── index.ts          # Barrel export
│   │
│   ├── database/             # Database layer
│   │   ├── database.module.ts# Global database connection provider
│   │   ├── entities/         # Shared base entities (BaseEntity)
│   │   ├── migrations/       # Schema migration scripts
│   │   └── seeds/            # Initial database seed fixtures
│   │
│   └── modules/              # Domain feature modules (matching HomeBridge frontend)
│       ├── admin/            # Audit logs, administrative actions, system metrics
│       ├── auth/             # Authentication, registration, JWT strategies, token refresh
│       ├── chat/             # Real-time WebSocket gateway and messaging APIs
│       ├── companies/        # Agencies, brokerages, and developer management
│       ├── comparison/       # Side-by-side listing comparison engine
│       ├── contracts/        # Purchase agreements, escrow tracking, digital signatures
│       ├── health/           # Liveness and readiness health checks
│       ├── listings/         # Property listings, filtering, details, amenities
│       ├── payments/         # Payment processing and transaction records
│       ├── recommendations/  # Personalized property recommendation service
│       ├── users/            # User profile management and role assignment
│       └── verification/     # KYC, agent licenses, and company document verification
│
└── test/                     # Testing suite
    ├── app.e2e-spec.ts       # End-to-end integration tests
    └── jest-e2e.json         # Jest E2E test configuration
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.x` or `v22.x`
- **npm**: `v10.x` or higher (or `pnpm` / `yarn`)
- **Docker & Docker Compose** (optional, for running local PostgreSQL & Redis)

### 1. Installation

```bash
cd backend
npm install
```

### 2. Environment Configuration

Copy the example environment file and adjust values as needed:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | API server listen port | `4000` |
| `API_PREFIX` | Global route prefix | `api/v1` |
| `CORS_ORIGIN` | Allowed client origin(s) | `http://localhost:3000` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `DB_DATABASE` | Database name | `homebridge_dev` |
| `JWT_SECRET` | Secret key for access token signing | Change in production |
| `JWT_EXPIRATION_TIME`| Access token TTL | `1d` |
| `JWT_REFRESH_SECRET`| Secret key for refresh token signing | Change in production |
| `JWT_REFRESH_EXPIRATION_TIME`| Refresh token TTL | `7d` |

### 3. Start the Development Server

```bash
npm run start:dev
```

The application will start on:
- **API Base URL**: [http://localhost:4000/api/v1](http://localhost:4000/api/v1)
- **Interactive Swagger Docs**: [http://localhost:4000/docs](http://localhost:4000/docs)

---

## 🐳 Docker Setup

To quickly spin up the backend along with PostgreSQL and Redis containers:

```bash
docker-compose up -d
```

To stop containers:

```bash
docker-compose down
```

---

## 📋 Available Scripts

| Script | Description |
|---|---|
| `npm run start` | Start the application |
| `npm run start:dev` | Start in watch mode for development |
| `npm run start:debug` | Start in debug watch mode |
| `npm run start:prod` | Run compiled production build from `dist/` |
| `npm run build` | Compile TypeScript into production bundle |
| `npm run lint` | Run ESLint and automatically fix lint issues |
| `npm run format` | Run Prettier across codebase |
| `npm test` | Run unit tests with Jest |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:cov` | Generate test coverage report |
| `npm run test:e2e` | Run end-to-end tests |

---

## 📡 API Conventions

### Standard Success Response Envelope
All successful API endpoints are wrapped using the global `TransformInterceptor`:
```json
{
  "success": true,
  "statusCode": 200,
  "data": { ... },
  "timestamp": "2026-11-12T20:00:00.000Z"
}
```

### Standard Error Response Format
All HTTP errors are captured and normalized via `HttpExceptionFilter`:
```json
{
  "success": false,
  "statusCode": 404,
  "timestamp": "2026-11-12T20:00:00.000Z",
  "path": "/api/v1/listings/lst_999",
  "method": "GET",
  "error": "Not Found",
  "message": "Listing not found"
}
```

### Pagination
Paginated endpoints accept standard query parameters (`page`, `limit`, `sortBy`, `sortOrder`) and return:
```json
{
  "items": [ ... ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10,
  "hasNextPage": true,
  "hasPreviousPage": false
}
```

---

## 🔒 Authentication & Authorization

- **JWT Bearer Authentication**: Pass `Authorization: Bearer <access_token>` in request headers.
- **Role-Based Access Control**:
  - `BUYER`: Search, browse, compare, message agents, initiate purchase contracts.
  - `AGENT`: Manage personal listings, submit contracts, chat with prospective buyers.
  - `COMPANY_ADMIN`: Manage agency profile, team agents, and agency listings.
  - `SYSTEM_ADMIN`: Platform oversight, verification reviews, system metrics, audit logs.
- Public endpoints are decorated with `@Public()`, bypassing the default authentication requirement.

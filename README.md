<div align="center">

# 🚀 Kira Payments Links Backend

**Enterprise-grade payment processing platform built with NestJS**

[![NestJS](https://img.shields.io/badge/NestJS-11.x-E0234E?style=flat&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7.x-DC382D?style=flat&logo=redis&logoColor=white)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com/)
[![Terraform](https://img.shields.io/badge/Terraform-IaC-7B42BC?style=flat&logo=terraform&logoColor=white)](https://www.terraform.io/)
[![Railway](https://img.shields.io/badge/Railway-Deployed-0B0D0E?style=flat&logo=railway&logoColor=white)](https://railway.app/)

[Features](#-features) • [Quick Start](#-quick-start) • [Deployment](#-deployment) • [API Docs](#-api-documentation) • [Architecture](#-architecture)

</div>


## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [Deployment](#-deployment)
- [API Documentation](#-api-documentation)
- [Testing](#-testing)
- [Project Structure](#-project-structure)


## 🎯 Overview

Kira Payments is a **production-ready payment orchestration platform** that provides:

- **Multi-PSP Integration** - Seamless integration with Stripe, Adyen, and PayPal
- **Intelligent Failover** - Automatic PSP switching with circuit breaker pattern
- **Dynamic Fee Calculation** - Flexible fee rules (fixed, percentage, FX spread)
- **Multi-Currency Support** - Real-time FX conversion with caching
- **PCI-DSS SAQ-A Compliant** - Frontend tokenization, backend never handles raw card data
- **Comprehensive Monitoring** - Health checks, metrics, and observability
- **Production-Ready** - Docker, Terraform, CI/CD ready


## Features

### Core Payment Features
- **Payment Link Generation** - Create unique payment URLs with expiration
- **Token-Based Payments** - Secure payment processing with PSP SDK tokens
- **Automatic Retry & Failover** - Circuit breaker with intelligent PSP selection
- **Transaction Tracking** - Complete audit trail with attempt history

### Advanced Features
- **Fee Calculator Engine** - FIXED, PERCENTAGE, FX_SPREAD fee types
- **Redis Caching** - High-performance caching for FX rates and PSP health
- **Webhook System** - Event-driven notifications with retry logic
- **Health Monitoring** - Kubernetes-ready liveness/readiness probes
- **API Documentation** - Complete Swagger/OpenAPI documentation

### Security & Compliance
- **PCI-DSS Compliant** - SAQ-A eligible (no card data storage)
- **Secrets Management** - Terraform-managed secrets with rotation
- **Input Validation** - Class-validator for all DTOs
- **Error Handling** - Comprehensive error handling and logging


## 🛠 Tech Stack

| Category | Technology |
|----------|-----------|
| **Framework** | NestJS 11.x (Node.js 24) |
| **Language** | TypeScript 5.7 |
| **Database** | PostgreSQL 16 with TypeORM |
| **Cache** | Redis 7.x with cache-manager |
| **API Docs** | Swagger/OpenAPI 3.0 |
| **Validation** | class-validator + class-transformer |
| **Testing** | Jest (unit + e2e) |
| **Container** | Docker (multi-stage builds) |
| **IaC** | Terraform 1.0+ |
| **Deployment** | Railway (PaaS) |
| **Package Manager** | pnpm |

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 20+ (recommended: 24 LTS)
- **pnpm** 8+ (`npm install -g pnpm`)
- **PostgreSQL** 14+ (local or hosted)
- **Redis** 6+ (optional, with graceful fallback)
- **Docker** 20+ (optional, for containerized development)
- **Terraform** 1.0+ (for infrastructure deployment)

### Optional Tools
- **Railway CLI** - For direct Railway deployments
- **jq** - For parsing JSON outputs
- **git** - For version control


## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/your-org/kira-backend.git
cd kira-backend

# 2. Install dependencies
pnpm install

# 3. Copy environment variables
cp .env.example .env

# 4. Configure your .env file
# Edit .env with your database credentials

# 5. Run database migrations
pnpm run migration:run

# 7. Start development server
pnpm run start:dev

# 8. Open Swagger documentation
open http://localhost:3000/api
```

Your API is now running at `http://localhost:3000` 🎉


## 🔐 Environment Variables

### Required Variables

```bash
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=your_secure_password
DATABASE_NAME=kira_payments

# Redis Configuration (optional, with fallback)
REDIS_ENABLED=true
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Application Configuration
NODE_ENV=development
PORT=3000

# CORS Configuration
CORS_ORIGINS=http://localhost:3000,http://localhost:4200
```

### Optional Variables

```bash
# PSP API Keys (for production PSP integration)
STRIPE_SECRET_KEY=sk_test_...
ADYEN_API_KEY=your_adyen_key
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_secret

# JWT & Security
JWT_SECRET=your_jwt_secret_key
ENCRYPTION_KEY=your_encryption_key

# Monitoring & Observability
SENTRY_DSN=https://...
DATADOG_API_KEY=your_datadog_key
```

See `.env.example` for the complete list of environment variables.


## 🚀 Deployment

### Option 1: Automated Terraform Deployment (Recommended)

#### Prerequisites

1. **Railway Account** - Sign up at [railway.app](https://railway.app)
2. **Railway API Token** - Get from [Railway Dashboard → Account → Tokens](https://railway.app/account/tokens)
3. **GitHub Repository** - Push your code to GitHub

#### Step 1: Configure Terraform Variables

```bash
# Copy the example file
cp terraform.tfvars.example terraform.tfvars

# Edit with your values
nano terraform.tfvars
```

**Required Configuration:**

```hcl
# Railway Configuration
railway_token = "rly_xxxxxxxxxxxxxxxxxxxxx"  # Your Railway API token
project_name  = "kira-payments-production"

# GitHub Configuration
github_repo_url = "https://github.com/your-org/kira-backend"
github_branch   = "main"
dockerfile_path = "Dockerfile"

# Database Configuration
postgres_db_name     = "kira_payments"
postgres_user        = "kira_user"
postgres_volume_size = 10  # GB

# Redis Configuration
redis_volume_size = 2  # GB

# API Configuration
api_replicas = 2  # Number of API instances
cors_origins = "https://app.yourdomain.com,https://admin.yourdomain.com"

# Optional: Custom domain
custom_domain = "api.yourdomain.com"  # Leave empty if not using custom domain

# Optional: Stripe integration
stripe_secret_key = "sk_live_..."  # Leave empty for test mode
```

#### Step 2: Deploy with deploy.sh Script

```bash
# Make the script executable
chmod +x deploy.sh

# Run the deployment
./deploy.sh
```

**The script will:**
1. Check prerequisites (Terraform, Git)
2. Initialize Terraform
3. Validate configuration
4. Create execution plan
5. Apply infrastructure changes (with confirmation)
6. Output deployment information

#### Step 3: Verify Deployment

```bash
# View deployment information
cat deployment-info.json | jq

# Expected outputs:
# - project_id: Railway project ID
# - api_url: Public URL of your API
# - postgres_service_id: PostgreSQL service ID
# - redis_service_id: Redis service ID
```

### Option 2: Docker Deployment

```bash
# Build production image
docker build -t kira-payments:latest .

# Run with environment variables
docker run -p 3000:3000 \
  -e DATABASE_HOST=your-db-host \
  -e DATABASE_PASSWORD=your-password \
  -e REDIS_HOST=your-redis-host \
  kira-payments:latest

# Or use docker-compose.yml
docker-compose -f docker-compose.prod.yml up -d
```

### Terraform Infrastructure Details

The Terraform configuration creates:

- **Railway Project** with production & staging environments
- **PostgreSQL Database** with auto-generated credentials
- **Redis Cache** with password authentication
- **API Service** with environment variables
- **Secret Management** with automatic rotation (90 days)
- **Custom Domain** support (optional)

**Security Features:**
- Auto-generated secrets (32-64 characters)
- Secret rotation tracking
- Environment isolation (production/staging)
- Internal networking between services
- No secrets in git (terraform.tfvars in .gitignore)

**Terraform Files:**
- `main.tf` - Core infrastructure (project, services, variables)
- `secrets-management.tf` - Secret generation, rotation, and management
- `outputs.tf` - Deployment information outputs
- `deploy.sh` - Automated deployment script

### Post-Deployment Steps

```bash
# 1. Connect to database and seed PSP health
railway run psql $DATABASE_URL -f seed-psp-health.sql

# 2. Run migrations
railway run pnpm run migration:run

# 3. Check application health
curl https://your-api-url.up.railway.app/health

# 4. Monitor logs
railway logs --tail
```


## 📚 API Documentation

### Swagger/OpenAPI

Interactive API documentation is available at:

**Local:** http://localhost:3000/api
**Production:** https://your-api-url.up.railway.app/api

### Key Endpoints

#### Payment Links

```bash
# Create payment link
POST /payment-links
Content-Type: application/json

{
  "merchant_id": "merchant_123",
  "amount_usd": 1000,
  "currency_from": "USD",
  "currency_to": "MXN",
  "description": "Payment for Order #12345",
  "expires_at": "2025-12-31T23:59:59Z"
}

# Process payment
POST /payment-links/pay
Content-Type: application/json

{
  "payment_link_id": "550e8400-e29b-41d4-a716-446655440000",
  "payment_token": "tok_1MtwBwLkdIwHu7ix2QN0VQ7r"
}

# Get payment link
GET /payment-links/{id}

# Get by merchant
GET /payment-links?merchant_id=merchant_123
```

#### Fee Calculator

```bash
# Calculate fees
POST /fee-calculator/calculate
Content-Type: application/json

{
  "amount": 1000,
  "currency_from": "USD",
  "currency_to": "MXN",
  "transaction_number": 1
}

# Get fee rules
GET /fee-calculator/rules
```

#### Health Check

```bash
# Overall health
GET /health

# Liveness probe (Kubernetes)
GET /health/live

# Readiness probe (Kubernetes)
GET /health/ready
```


## 🧪 Testing

### Unit Tests

```bash
# Run all unit tests
pnpm run test

# Run tests in watch mode
pnpm run test:watch

# Generate coverage report
pnpm run test:cov

# View coverage report
open coverage/lcov-report/index.html
```

### E2E Tests

```bash
# Run end-to-end tests
pnpm run test:e2e

# Run with specific config
pnpm run test:e2e -- --config=jest-e2e.json
```

## 📁 Project Structure

```
kira-backend/
├── src/
│   ├── main.ts                      # Application entry point
│   ├── app.module.ts                # Root module
│   ├── payment-links/               # Payment links module
│   │   ├── dto/                     # Data Transfer Objects
│   │   ├── payment-links.controller.ts
│   │   ├── payment-links.service.ts
│   │   └── payment-links.module.ts
│   ├── psp-orchestration/           # PSP orchestration & circuit breaker
│   │   ├── circuit-breaker.service.ts
│   │   ├── psp-orchestration.service.ts
│   │   └── psp-orchestration.module.ts
│   ├── fee-calculator/              # Fee calculation engine
│   ├── mock-services/               # Mock PSPs & FX service
│   ├── webhooks/                    # Webhook management
│   ├── health/                      # Health check endpoints
│   ├── entities/                    # TypeORM entities
│   ├── common/                      # Shared enums and utilities
│   ├── config/                      # Configuration (DB, Redis)
│   └── migrations/                  # Database migrations
├── test/
│   ├── unit/                        # Unit tests
│   │   ├── payment-links/
│   │   ├── fee-calculator/
│   │   ├── psp-orchestration/
│   │   ├── mock-services/
│   │   ├── webhooks/
│   │   └── health/
│   └── e2e/                         # End-to-end tests
├── docs/
│   ├── ARCHITECTURAL_DECISIONS.md   # Architecture documentation
│   ├── PAYMENT_FLOW_EXAMPLES.md     # Payment flow guide
│   ├── PSP_HEALTH_SETUP.md          # PSP health management
│   └── CLAUDE.md                    # Developer guide
├── main.tf                          # Terraform main configuration
├── secrets-management.tf            # Terraform secrets management
├── outputs.tf                       # Terraform outputs
├── deploy.sh                        # Automated deployment script
├── Dockerfile                       # Multi-stage production Dockerfile
├── docker-compose.yml               # Local development compose
├── package.json                     # Dependencies and scripts
├── tsconfig.json                    # TypeScript configuration
├── jest.config.js                   # Jest testing configuration
├── .env.example                     # Environment variables template
├── terraform.tfvars.example         # Terraform variables template
└── README.md                        # This file
```

### Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [Railway Documentation](https://docs.railway.app/)
- [Terraform Documentation](https://www.terraform.io/docs)

<div align="center">

**Built with ❤️ to Kiram**

[⬆ Back to Top](#-kira-payments-backend)

</div>

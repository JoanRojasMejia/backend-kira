terraform {
  required_version = ">= 1.0"

  required_providers {
    railway = {
      source  = "terraform-community-providers/railway"
      version = "~> 0.6.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5"
    }
    time = {
      source  = "hashicorp/time"
      version = "~> 0.13"
    }
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

# ====================
# VARIABLES
# ====================

variable "railway_token" {
  type = string
}

variable "project_name" {
  type = string
}

variable "github_repo_url" {
  type = string
}

variable "github_branch" {
  type = string
}

variable "dockerfile_path" {
  type = string
}

variable "postgres_db_name" {
  type = string
}

variable "postgres_user" {
  type = string
}

# No se usan volúmenes desde Terraform, pero dejamos las vars por compatibilidad
variable "postgres_volume_size" {
  type = number
}

variable "redis_volume_size" {
  type = number
}

variable "api_replicas" {
  type = number
}

variable "cors_origins" {
  type = string
}

variable "stripe_secret_key" {
  type    = string
  default = ""
}

variable "custom_domain" {
  type    = string
  default = ""
}

# ====================
# PROVIDER
# ====================

provider "railway" {
  token = var.railway_token
}

# ====================
# PROJECT & ENVIRONMENTS
# ====================

resource "railway_project" "main" {
  name        = var.project_name
  description = "Proyecto ${var.project_name} con NestJS API, PostgreSQL y Redis"
}

# Railway ya crea automáticamente un entorno "production" por defecto.
# Usamos ese environment mediante default_environment.
locals {
  production_environment_id = railway_project.main.default_environment.id
}

# Solo creamos un entorno extra de ejemplo (staging)
resource "railway_environment" "staging" {
  project_id = railway_project.main.id
  name       = "staging"
}

# ====================
# SERVICES
# ====================

resource "railway_service" "postgres" {
  project_id = railway_project.main.id
  name       = "${var.project_name}-postgres"
}

resource "railway_service" "redis" {
  project_id = railway_project.main.id
  name       = "${var.project_name}-redis"
}

resource "railway_service" "api" {
  project_id = railway_project.main.id
  name       = "${var.project_name}-api"
}

# ====================
# GENERACIÓN DE SECRETOS BASE
# ====================

resource "random_password" "postgres_password" {
  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

resource "random_password" "redis_password" {
  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

resource "random_password" "jwt_secret" {
  length  = 64
  special = true
}

resource "random_password" "encryption_key" {
  length  = 32
  special = false # Base64 friendly
}

resource "random_password" "webhook_secret" {
  length  = 32
  special = true
}

# ====================
# VARIABLES: POSTGRESQL
# ====================

resource "railway_variable" "postgres_db" {
  environment_id = local.production_environment_id
  service_id     = railway_service.postgres.id

  name  = "POSTGRES_DB"
  value = var.postgres_db_name
}

resource "railway_variable" "postgres_user" {
  environment_id = local.production_environment_id
  service_id     = railway_service.postgres.id

  name  = "POSTGRES_USER"
  value = var.postgres_user
}

resource "railway_variable" "postgres_password" {
  environment_id = local.production_environment_id
  service_id     = railway_service.postgres.id

  name      = "POSTGRES_PASSWORD"
  value     = random_password.postgres_password.result
  # sensitive = true
}

# ====================
# VARIABLES: REDIS
# ====================

resource "railway_variable" "redis_password" {
  environment_id = local.production_environment_id
  service_id     = railway_service.redis.id

  name      = "REDIS_PASSWORD"
  value     = random_password.redis_password.result
  # sensitive = true
}

resource "railway_variable" "redis_command" {
  environment_id = local.production_environment_id
  service_id     = railway_service.redis.id

  name  = "REDIS_ARGS"
  value = "--requirepass ${random_password.redis_password.result}"
}

# ====================
# VARIABLES: API
# ====================

resource "railway_variable" "api_node_env" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name  = "NODE_ENV"
  value = "production"
}

resource "railway_variable" "api_port" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name  = "PORT"
  value = "3000"
}

resource "railway_variable" "api_database_url" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "DATABASE_URL"
  # Si este hostname interno no coincide con lo que expone Railway,
  # puedes ajustar el host manualmente usando la URL que te da Railway.
  value     = "postgresql://${var.postgres_user}:${random_password.postgres_password.result}@${railway_service.postgres.id}.railway.internal:5432/${var.postgres_db_name}?schema=public"
  # sensitive = true
}

resource "railway_variable" "api_redis_url" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "REDIS_URL"
  value     = "redis://default:${random_password.redis_password.result}@${railway_service.redis.id}.railway.internal:6379"
  # sensitive = true
}

resource "railway_variable" "api_jwt_secret" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "JWT_SECRET"
  value     = random_password.jwt_secret.result
  # sensitive = true
}

resource "railway_variable" "api_encryption_key" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "ENCRYPTION_KEY"
  value     = random_password.encryption_key.result
  # sensitive = true
}

resource "railway_variable" "api_stripe_secret" {
  count          = var.stripe_secret_key != "" ? 1 : 0
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "STRIPE_SECRET_KEY"
  value     = var.stripe_secret_key
  # sensitive = true
}

resource "railway_variable" "api_webhook_secret" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "WEBHOOK_SECRET"
  value     = random_password.webhook_secret.result
  # sensitive = true
}

resource "railway_variable" "api_cors_origins" {
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name  = "CORS_ORIGINS"
  value = var.cors_origins
}

# ====================
# DOMINIOS (opcional)
# ====================
# Si quieres manejar dominios desde Terraform, aquí podrías usar railway_service_domain
# o railway_custom_domain según exponga el provider y cómo prefieras gestionarlo.

# ====================
# PROJECT OUTPUTS
# ====================
output "project_id" {
  description = "ID del proyecto Railway"
  value       = railway_project.main.id
}

output "project_name" {
  description = "Nombre del proyecto"
  value       = railway_project.main.name
}

# ====================
# SERVICE URLS
# ====================
output "api_url" {
  description = "URL del servicio API (dominio por defecto de Railway)"
  value       = "https://${railway_service.api.id}.up.railway.app"
}

output "custom_domain_url" {
  description = "URL del dominio personalizado"
  value       = var.custom_domain != "" ? "https://${var.custom_domain}" : "No custom domain configured"
}

# ====================
# SERVICE IDS
# ====================
output "postgres_service_id" {
  description = "ID del servicio PostgreSQL"
  value       = railway_service.postgres.id
}

output "redis_service_id" {
  description = "ID del servicio Redis"
  value       = railway_service.redis.id
}

output "api_service_id" {
  description = "ID del servicio API"
  value       = railway_service.api.id
}

# ====================
# INTERNAL ENDPOINTS
# ====================
output "postgres_internal_url" {
  description = "URL interna de PostgreSQL"
  value       = "${railway_service.postgres.id}.railway.internal:5432"
}

output "redis_internal_url" {
  description = "URL interna de Redis"
  value       = "${railway_service.redis.id}.railway.internal:6379"
}

# ====================
# ENVIRONMENT INFO
# ====================
output "production_environment_id" {
  description = "ID del entorno de producción (default del proyecto)"
  value       = local.production_environment_id
}

output "staging_environment_id" {
  description = "ID del entorno de staging"
  value       = railway_environment.staging.id
}

# ====================
# SECRETS (Sensitive - Solo para verificación)
# ====================
output "secrets_created" {
  description = "Lista de secretos creados (nombres solamente)"
  value = {
    postgres_password = "Created and stored securely"
    redis_password    = "Created and stored securely"
    jwt_secret        = "Created and stored securely"
    encryption_key    = "Created and stored securely"
    webhook_secret    = "Created and stored securely"
  }
}

# ====================
# CONNECTION STRINGS (Sensitive)
# ====================
output "database_connection_example" {
  description = "Ejemplo de string de conexión a la base de datos (sin credenciales)"
  value       = "postgresql://[USER]:[PASSWORD]@${railway_service.postgres.id}.railway.internal:5432/${var.postgres_db_name}"
  sensitive   = false
}

output "redis_connection_example" {
  description = "Ejemplo de string de conexión a Redis (sin credenciales)"
  value       = "redis://default:[PASSWORD]@${railway_service.redis.id}.railway.internal:6379"
  sensitive   = false
}

# ====================
# DEPLOYMENT STATUS
# ====================
output "deployment_info" {
  description = "Información del despliegue"
  value = {
    github_repo   = var.github_repo_url
    github_branch = var.github_branch
    dockerfile    = var.dockerfile_path
    replicas      = var.api_replicas
  }
}

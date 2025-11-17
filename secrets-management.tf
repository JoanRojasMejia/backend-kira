# ====================
# MÓDULO DE GESTIÓN DE SECRETOS
# ====================
# Este módulo maneja la creación, rotación y gestión de secretos

# Secreto para API Key interna
resource "random_password" "internal_api_key" {
  length  = 48
  special = false  # Para facilitar uso en headers
  
  # Rotar cada 90 días
  keepers = {
    rotation_time = time_rotating.secrets_rotation.id
  }
}

# Rotación automática de secretos
resource "time_rotating" "secrets_rotation" {
  rotation_days = var.secret_rotation_days
}

# ====================
# VAULT DE SECRETOS ADICIONALES
# ====================
locals {
  # Mapa de todos los secretos generados
  generated_secrets = {
    postgres_password = random_password.postgres_password.result
    redis_password    = random_password.redis_password.result
    jwt_secret        = random_password.jwt_secret.result
    encryption_key    = random_password.encryption_key.result
    webhook_secret    = random_password.webhook_secret.result
    internal_api_key  = random_password.internal_api_key.result
  }
  
  # Secretos externos configurables
  external_secrets = {
    stripe_secret_key = var.stripe_secret_key
    # sendgrid_api_key      = var.sendgrid_api_key
    # aws_access_key_id     = var.aws_access_key_id
    # aws_secret_access_key = var.aws_secret_access_key
    # sentry_dsn            = var.sentry_dsn
    # datadog_api_key       = var.datadog_api_key
  }
}

# ====================
# HASH DE VERIFICACIÓN DE SECRETOS
# ====================
resource "random_uuid" "secrets_version" {
  keepers = {
    # Cambiar UUID cuando cualquier secreto cambia
    secrets_hash = sha256(jsonencode(local.generated_secrets))
  }
}

# Variable para tracking de versión de secretos
resource "railway_variable" "secrets_version" {
  # project_id es read-only en la versión nueva del provider, no se setea
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name  = "SECRETS_VERSION"
  value = random_uuid.secrets_version.result
}

# ====================
# SECRETOS PARA MICROSERVICIOS
# ====================
# Si tienes múltiples servicios, cada uno puede tener su propia API key

resource "random_password" "service_api_keys" {
  for_each = toset(var.microservices)
  
  length  = 32
  special = false
  
  keepers = {
    rotation_time = time_rotating.secrets_rotation.id
  }
}

# Asignar API keys a cada microservicio
resource "railway_variable" "service_api_key" {
  for_each = toset(var.microservices)
  
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "SERVICE_${upper(each.value)}_API_KEY"
  value     = random_password.service_api_keys[each.value].result
  # sensitive = true
}

# ====================
# BACKUP DE SECRETOS
# ====================
# Guardar hash de secretos para validación
resource "local_file" "secrets_backup_hash" {
  count    = var.enable_secrets_backup ? 1 : 0
  filename = "${path.module}/.secrets/secrets-hash-${timestamp()}.txt"
  content  = sha256(jsonencode(local.generated_secrets))
  
  provisioner "local-exec" {
    command = "chmod 600 ${self.filename}"
  }
}

# ====================
# GESTIÓN DE CERTIFICADOS SSL (Opcional)
# ====================
resource "railway_variable" "ssl_cert" {
  count          = var.ssl_certificate != "" ? 1 : 0
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "SSL_CERTIFICATE"
  value     = var.ssl_certificate
  # sensitive = true
}

resource "railway_variable" "ssl_key" {
  count          = var.ssl_private_key != "" ? 1 : 0
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "SSL_PRIVATE_KEY"
  value     = var.ssl_private_key
  # sensitive = true
}

# ====================
# OAUTH SECRETS
# ====================
resource "railway_variable" "oauth_google_client" {
  count          = var.google_oauth_client_id != "" ? 1 : 0
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name  = "GOOGLE_OAUTH_CLIENT_ID"
  value = var.google_oauth_client_id
}

resource "railway_variable" "oauth_google_secret" {
  count          = var.google_oauth_client_secret != "" ? 1 : 0
  environment_id = local.production_environment_id
  service_id     = railway_service.api.id

  name      = "GOOGLE_OAUTH_CLIENT_SECRET"
  value     = var.google_oauth_client_secret
  # sensitive = true
}

# ====================
# VARIABLES ADICIONALES PARA SECRETS MANAGEMENT
# ====================
variable "secret_rotation_days" {
  description = "Días entre rotaciones de secretos"
  type        = number
  default     = 90
}

variable "microservices" {
  description = "Lista de microservicios que necesitan API keys"
  type        = list(string)
  default     = []
}

variable "enable_secrets_backup" {
  description = "Habilitar backup local de hash de secretos"
  type        = bool
  default     = false
}

variable "ssl_certificate" {
  description = "Certificado SSL personalizado"
  type        = string
  sensitive   = true
  default     = ""
}

variable "ssl_private_key" {
  description = "Llave privada SSL"
  type        = string
  sensitive   = true
  default     = ""
}

variable "google_oauth_client_id" {
  description = "Google OAuth Client ID"
  type        = string
  default     = ""
}

variable "google_oauth_client_secret" {
  description = "Google OAuth Client Secret"
  type        = string
  sensitive   = true
  default     = ""
}

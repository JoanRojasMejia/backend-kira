#!/bin/bash

# ====================
# Script de Despliegue para Railway con Terraform
# ====================

set -e  # Salir si hay errores

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Railway Terraform Deployment Script${NC}"
echo -e "${GREEN}========================================${NC}\n"

# Función para verificar comandos
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}❌ $1 no está instalado. Por favor instálalo primero.${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ $1 está instalado${NC}"
}

# Verificar prerequisitos
echo -e "${YELLOW}Verificando prerequisitos...${NC}"
check_command terraform
check_command git

# Verificar si existe archivo de variables
if [ ! -f "terraform.tfvars" ]; then
    echo -e "${YELLOW}No se encontró terraform.tfvars${NC}"
    echo -e "${YELLOW}Creando desde template...${NC}"
    
    if [ -f "terraform.tfvars.example" ]; then
        cp terraform.tfvars.example terraform.tfvars
        echo -e "${GREEN}✓ terraform.tfvars creado. Por favor edítalo con tus valores.${NC}"
        echo -e "${RED}Debes configurar al menos:${NC}"
        echo "  - railway_token"
        echo "  - github_repo_url"
        echo "  - project_name"
        exit 0
    fi
fi

# Inicializar Terraform
echo -e "\n${YELLOW}Inicializando Terraform...${NC}"
terraform init

# Validar configuración
echo -e "\n${YELLOW}Validando configuración...${NC}"
terraform validate

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Configuración válida${NC}"
else
    echo -e "${RED}❌ Error en la configuración${NC}"
    exit 1
fi

# Crear plan de ejecución
echo -e "\n${YELLOW}Creando plan de ejecución...${NC}"
terraform plan -out=tfplan

# Preguntar antes de aplicar
echo -e "\n${YELLOW}¿Deseas aplicar estos cambios? (y/n)${NC}"
read -r response

if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    echo -e "\n${YELLOW}Aplicando configuración...${NC}"
    terraform apply tfplan
    
    if [ $? -eq 0 ]; then
        echo -e "\n${GREEN}========================================${NC}"
        echo -e "${GREEN}✓ Despliegue completado exitosamente!${NC}"
        echo -e "${GREEN}========================================${NC}"
        
        # Mostrar outputs importantes
        echo -e "\n${YELLOW}Información del despliegue:${NC}"
        terraform output -json | jq -r 'to_entries[] | "\(.key): \(.value.value)"'
        
        # Guardar outputs en archivo
        echo -e "\n${YELLOW}Guardando outputs en deployment-info.json...${NC}"
        terraform output -json > deployment-info.json
        echo -e "${GREEN}✓ Información guardada${NC}"
        
    else
        echo -e "${RED}❌ Error durante el despliegue${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}Despliegue cancelado${NC}"
    rm tfplan
    exit 0
fi

# Limpiar archivos temporales
rm -f tfplan

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}Próximos pasos:${NC}"
echo -e "${GREEN}1. Verifica tu aplicación en Railway Dashboard${NC}"
echo -e "${GREEN}2. Configura tu dominio personalizado si lo necesitas${NC}"
echo -e "${GREEN}3. Monitorea los logs con: railway logs${NC}"
echo -e "${GREEN}========================================${NC}"

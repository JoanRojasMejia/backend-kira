# ====================
# STAGE 1: Dependencies
# ====================
FROM node:24-alpine AS deps

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./
COPY yarn.lock* ./
COPY pnpm-lock.yaml* ./

# Instalar dependencias según el gestor de paquetes
RUN \
  if [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm install --frozen-lockfile; \
  else echo "No lockfile found. Please commit a lockfile." && exit 1; \
  fi

# ====================
# STAGE 2: Builder
# ====================
FROM node:24-alpine AS builder

WORKDIR /app

# Habilitar pnpm 
RUN corepack enable pnpm

# Copiar dependencias instaladas
COPY --from=deps /app/node_modules ./node_modules

# Copiar código fuente
COPY . .

# Variables de build (si necesitas)
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# Build de la aplicación
RUN \
  if [ -f yarn.lock ]; then yarn build; \
  elif [ -f package-lock.json ]; then npm run build; \
  elif [ -f pnpm-lock.yaml ]; then pnpm run build; \
  fi

# Limpiar devDependencies para producción
RUN \
  if [ -f yarn.lock ]; then yarn install --production --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm prune --production; \
  elif [ -f pnpm-lock.yaml ]; then pnpm prune --production; \
  fi

# ====================
# STAGE 3: Production
# ====================
FROM node:24-alpine AS production

# Instalar dumb-init para manejo de señales
RUN apk add --no-cache dumb-init

# Crear usuario no-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

WORKDIR /app

# Copiar archivos necesarios con el usuario correcto
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/pnpm-lock.yaml ./pnpm-lock.yaml

# Copiar archivos de configuración si existen
COPY --chown=nestjs:nodejs .env* ./
COPY --chown=nestjs:nodejs tsconfig*.json ./

# Cambiar a usuario no-root
USER nestjs

# Exponer puerto (Railway lo configura automáticamente)
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {r.statusCode === 200 ? process.exit(0) : process.exit(1)})"

# Usar dumb-init para ejecutar la aplicación
ENTRYPOINT ["dumb-init", "--"]

# Comando para iniciar la aplicación
CMD ["node", "dist/src/main.js"]

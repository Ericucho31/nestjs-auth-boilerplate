---
description: Workflow para un proyecto reutilizable de un modulo de autenticación para NestJS, utilizando buenas prácticas y código limpio.
---

# Workflow: NestJS Boilerplate — Clean Architecture + SOLID

## OBJETIVO
Proyecto NestJS production-ready como boilerplate genérico con Clean Architecture, SOLID, Docker, PostgreSQL, JWT, usuarios/roles/permisos y recuperación de contraseñas por email.

---

## FASE 1 — SETUP Y ESTRUCTURA

```bash
nest new boilerplate --package-manager npm
```

```
src/
├── core/                  # Dominio puro (sin dependencias externas)
│   ├── entities/          # Entidades de negocio puras
│   ├── interfaces/        # Contratos / puertos (IUserRepository, etc.)
│   ├── use-cases/         # Lógica de negocio
│   └── exceptions/
├── infrastructure/
│   ├── database/
│   │   ├── entities/      # Entidades TypeORM
│   │   ├── repositories/  # Implementaciones concretas
│   │   └── migrations/
│   ├── email/
│   └── config/
├── modules/
│   ├── auth/
│   ├── users/
│   ├── roles/
│   └── permissions/
├── common/
│   ├── middleware/
│   ├── guards/
│   ├── decorators/
│   ├── filters/
│   └── interceptors/
└── main.ts
```

---

## FASE 2 — DEPENDENCIAS

```bash
# Producción
npm install @nestjs/typeorm typeorm pg @nestjs/jwt @nestjs/passport passport passport-jwt passport-local @nestjs/config bcrypt class-validator class-transformer @nestjs/swagger swagger-ui-express nodemailer uuid helmet express-rate-limit

# Desarrollo
npm install -D @types/bcrypt @types/passport-jwt @types/passport-local @types/nodemailer @types/uuid
```

---

## FASE 3 — VARIABLES DE ENTORNO (`.env.example`)

```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=boilerplate_db
JWT_SECRET=secret_key
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=refresh_secret
JWT_REFRESH_EXPIRES_IN=30d
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your@email.com
MAIL_PASSWORD=app_password
MAIL_FROM=no-reply@app.com
PASSWORD_RESET_EXPIRES_MINUTES=30
```

Usar `@nestjs/config` con validación al inicio. Lanzar error si faltan variables críticas.

---

## FASE 4 — BASE DE DATOS

Configurar TypeORM con `forRootAsync` + `ConfigService`. `synchronize: false` en producción.

**Entidades TypeORM:**
- `User`: id (uuid), email, username, password (hash), firstName, lastName, isActive, isEmailVerified, passwordResetToken, passwordResetExpires, timestamps, soft delete. → ManyToMany con Role
- `Role`: id, name (SUPER_ADMIN / ADMIN / USER), description, isActive. → ManyToMany con Permission
- `Permission`: id, name (`resource:action`), resource, action. Ej: `users:read`, `users:write`

Crear mirror de entidades en `core/entities/` como clases puras sin decoradores ORM.

---

## FASE 5 — REPOSITORIOS

Definir interfaces en `core/interfaces/` (IUserRepository, IRoleRepository, IPermissionRepository) usando tipos de dominio, no TypeORM.

Implementar en `infrastructure/database/repositories/`. Registrar con tokens simbólicos:
```typescript
{ provide: USER_REPOSITORY_TOKEN, useClass: TypeOrmUserRepository }
```

---

## FASE 6 — MÓDULO USERS

**Endpoints:**
```
POST   /users           → Crear usuario (ADMIN)
GET    /users           → Listar con paginación (ADMIN)
GET    /users/:id       → Ver usuario (ADMIN o propio)
PATCH  /users/:id       → Actualizar (ADMIN o propio)
DELETE /users/:id       → Soft delete (ADMIN)
POST   /users/:id/roles → Asignar roles (SUPER_ADMIN)
```

**DTOs:** CreateUserDto con class-validator, UpdateUserDto como PartialType, UserResponseDto excluye siempre password y tokens de reset.

**Contraseñas:** Hashear con bcrypt (saltRounds: 12) en el Service/UseCase, nunca en el controlador.

---

## FASE 7 — MÓDULO AUTH

**Endpoints:**
```
POST /auth/register
POST /auth/login          → devuelve access_token + refresh_token
POST /auth/refresh
POST /auth/logout
POST /auth/forgot-password
POST /auth/reset-password
GET  /auth/me
```

**JWT Payload:** `{ sub, email, roles[], permissions[] }`. Access token: 1h. Refresh token: 30d (guardar hash en DB, nunca texto plano).

**Flujo reset de contraseña:**
1. Recibir email → responder igual exista o no el usuario (no revelar info)
2. Generar token con `crypto.randomBytes(32).toString('hex')`
3. Guardar hash del token + expiración en el usuario
4. Enviar email con link `{FRONTEND_URL}/reset-password?token={token}`
5. Al resetear: verificar token y expiración → hashear nueva contraseña → limpiar campos de reset

**Estrategias Passport:** `local`, `jwt`, `jwt-refresh`

---

## FASE 8 — COMMON / TRANSVERSALES

**Guards:** `JwtAuthGuard` (global), `RolesGuard`, `PermissionsGuard`

**Decoradores:** `@Public()`, `@Roles('ADMIN')`, `@Permissions('users:write')`

**Middleware:** `LoggerMiddleware` (método, URL, IP, tiempo, status) y `RequestIdMiddleware` (header `X-Request-ID`). Registrar en `AppModule.configure()`.

**TransformInterceptor** — Formato estándar de respuesta:
```json
{ "success": true, "data": {}, "timestamp": "", "requestId": "" }
```

**HttpExceptionFilter** — Formato estándar de error:
```json
{ "success": false, "error": { "code": 404, "message": "", "timestamp": "" } }
```

**ValidationPipe global:**
```typescript
new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
```

---

## FASE 9 — EMAIL

`EmailService` con Nodemailer. Métodos: `sendMail`, `sendPasswordReset`, `sendWelcome`. Errores no deben romper el flujo principal (log + continuar). Usar Ethereal Email en desarrollo.

---

## FASE 10 — DOCKER

**Dockerfile multi-stage:**
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY --from=builder /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "dist/main"]
```

**docker-compose.yml:** servicios `api`, `postgres` (con healthcheck), `pgadmin`. Volumen persistente para postgres.

---

## FASE 11 — `main.ts`

Aplicar en orden:
1. `helmet()`
2. `enableCors()`
3. `rateLimit({ windowMs: 15min, max: 100 })`
4. `useGlobalPipes(ValidationPipe)`
5. `useGlobalFilters(HttpExceptionFilter)`
6. `useGlobalInterceptors(TransformInterceptor, TimeoutInterceptor)`
7. `setGlobalPrefix('api/v1')`
8. Swagger en `/api/docs` con `addBearerAuth()`
9. `app.listen(port)`

---

## CHECKLIST FINAL

- [ ] `npm run build` sin errores
- [ ] `docker-compose up` levanta todos los servicios
- [ ] Migraciones y seeder corren correctamente
- [ ] Register crea usuario con password hasheado
- [ ] Login devuelve JWT válido
- [ ] Rutas protegidas retornan 401 sin token
- [ ] Rutas con roles retornan 403 sin el rol correcto
- [ ] `forgot-password` no revela si el email existe
- [ ] `reset-password` funciona y expira el token
- [ ] Swagger accesible en `/api/docs`
- [ ] Respuestas y errores siguen el formato estándar
- [ ] `.env` en `.gitignore`, solo `.env.example` en el repo

---

## REGLAS DEL AGENTE

- Seguir las fases **en orden**
- `synchronize: true` solo en desarrollo
- Nunca guardar tokens en texto plano en DB (siempre hash)
- Nunca exponer stack traces en producción
- Naming: `UserService`, `UsersController`, `UsersModule`
- Tokens de inyección en archivo separado `*.tokens.ts`

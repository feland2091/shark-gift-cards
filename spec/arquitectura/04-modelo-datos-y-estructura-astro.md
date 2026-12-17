# 04 — Modelo de Datos, Estructura Astro Unificada y Contratos API

Especificación arquitectónica formal para consolidar **Shark Gift Cards** en un proyecto único **Astro + Tailwind CSS + `@astrojs/netlify`**, conectado a **PostgreSQL (Neon)** y **Resend**, operando en 1.ª instancia con un **BackOffice único** (`admin` y `seller`) para tienda de prendas y accesorios (sin inventario, sin vencimiento, multi-sucursal a futuro).

---

## 1. Estructura del Proyecto Unificado y Plan de Transición

### 1.1 Estructura de Carpetas Objetivo (Raíz)

```text
shark-gift-cards/
├── astro.config.mjs              # output: 'server', adapter: netlify(), integrations: [tailwind(), react()]
├── netlify.toml                  # Build command, publish, headers de seguridad y no-store en /api/*
├── package.json                  # Dependencias unificadas (sin workspaces client/server)
├── tailwind.config.mjs           # Migrado desde client/tailwind.config.js
├── tsconfig.json                 # strict: true, sin any
├── db/
│   ├── migrate.ts                # Runner de migraciones SQL (Neon / pg)
│   └── migrations/
│       ├── 001_initial.sql       # Base inicial
│       └── 002_backoffice_v1.sql # Ajustes definidos en §2
└── src/
    ├── middleware.ts             # Verifica cookie JWT, inyecta Astro.locals.user, protege /backoffice/* y /api/*
    ├── env.d.ts                  # Tipos de entorno y App.Locals
    ├── lib/
    │   ├── db.ts                 # Cliente PostgreSQL serverless (Neon Pooler SSL) + helper withTransaction()
    │   ├── auth.ts               # Firma/verificación JWT, hash de contraseñas (scrypt/argon2), cookies HttpOnly
    │   ├── qr.ts                 # Generación de QR al vuelo (SVG para UI / PNG buffer para Resend)
    │   ├── email.ts              # Interfaz sendGiftCardEmail() desacoplada (implementación Resend HTTP)
    │   └── http.ts               # Helpers jsonResponse(), errorResponse(), Cache-Control: no-store
    ├── modules/                  # Lógica de dominio pura (validación Zod + SQL parametrizado)
    │   ├── auth/
    │   ├── users/
    │   ├── gift-cards/
    │   ├── movements/
    │   └── metrics/
    ├── components/               # Componentes Astro estáticos + islas React (*.tsx) solo con estado complejo
    │   ├── ui/                   # Layout, Header, Badges, Estados (Default, Loading, Empty, Error; 0 emojis)
    │   └── islands/              # QrScannerIsland.tsx, RedeemFormIsland.tsx, CardListIsland.tsx
    └── pages/
        ├── index.astro           # Redirección a /backoffice o /login
        ├── login.astro           # Login interno (admin / seller)
        ├── backoffice/
        │   ├── index.astro       # Dashboard (métricas acotadas para admin; accesos rápidos para seller)
        │   ├── cards/index.astro # Emisión, listado paginado, recarga y reenvío de QR
        │   ├── pos.astro         # Escaneo QR (cámara + respaldo manual) y descuento en tienda
        │   ├── movements.astro # Historial paginado por rango de fechas
        │   └── users.astro       # Gestión de empleados (solo admin)
        └── api/
            ├── health.ts
            ├── auth/             # login.ts, logout.ts, me.ts
            ├── users/            # index.ts, [id].ts
            ├── gift-cards/       # index.ts, lookup.ts, [id]/top-up.ts, [id]/redeem.ts, [id]/status.ts, [id]/resend-email.ts
            ├── movements/        # index.ts
            └── metrics/          # summary.ts
```

### 1.2 Plan de Transición desde `client/` y `server/`

| Fase | Acción | Origen -> Destino | Criterio de cierre |
| :--- | :--- | :--- | :--- |
| **1. Base Astro** | Inicializar Astro en raíz con `@astrojs/netlify`, `@astrojs/tailwind`, `@astrojs/react`. | `client/tailwind.config.js` -> `tailwind.config.mjs` | `npm run build` genera bundle Netlify sin errores. |
| **2. Capa DB** | Mover migraciones y crear `src/lib/db.ts` apuntando a `DATABASE_URL` (Neon Pooler). | `server/src/db/migrations/` -> `db/migrations/` | `001_initial.sql` y `002_backoffice_v1.sql` aplican limpio en Neon. |
| **3. API & Auth** | Portar `/api/health` y construir módulos `auth`, `gift-cards`, `movements`, `users`, `metrics` en `src/pages/api/`. | `server/src/index.ts` -> `src/pages/api/` | Endpoints responden con Zod + `Cache-Control: no-store`. |
| **4. UI & Islas** | Migrar diseño limpio (sin datos de cafetería ni emojis) a páginas `.astro` e islas `.tsx`. | `client/src/` -> `src/pages/` y `src/components/` | Flujos Admin y Seller operativos en móvil y escritorio. |
| **5. Limpieza** | Eliminar workspaces `client/`, `server/` y dependencia `concurrently` de `package.json`. | Raíz limpia | Un único `npm run dev`, `build` y `test`. |

---

## 2. Ajustes al Modelo de Datos PostgreSQL (Neon)

Sobre `001_initial.sql`, se aplica una migración incremental `002_backoffice_v1.sql` respetando estrictamente las 7 reglas de costos y rendimiento:

### 2.1 Cambios de Esquema (`002_backoffice_v1.sql`)

| Tabla | Cambio | Justificación |
| :--- | :--- | :--- |
| `users` | Agregar `full_name varchar(120) NOT NULL DEFAULT ''` | Trazabilidad de actividad por empleado en historial y métricas. |
| `gift_cards` | Agregar `recipient_email varchar(255)`, `recipient_name varchar(120)`, `email_sent_at timestamptz` | Envío del QR por correo en 1.ª instancia y filtro por correo en BackOffice. |
| `gift_cards` | **Sin** `expires_at` y **sin** columnas `bytea`/base64 de QR | Regla de negocio (sin vencimiento) y Regla Neon #1 (no guardar imágenes en DB). |
| `gift_cards` | `CHECK (balance <= initial_balance OR initial_balance >= 0)` *(mantener `balance >= 0` y `initial_balance >= 0`; `balance` puede superar `initial_balance` tras `top_up`)* | Permitir recargas sin violar constraints. |
| `movements` | Mantener `amount > 0` para `issue` (si `initial_balance > 0`), `top_up`, `redeem`; `amount >= 0` en DB para `block`/`unblock`. | Consistencia de saldos en auditoría. |

### 2.2 Índices Estratégicos para Paginación y Costos (Regla Neon #2 y #3)

```sql
-- Paginación obligatoria por rango de fechas y sucursal (evita full table scans)
CREATE INDEX idx_movements_est_created
  ON movements (establishment_id, created_at DESC);

-- Actividad por empleado en rango de fechas
CREATE INDEX idx_movements_user_created
  ON movements (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

-- Listado filtrado de tarjetas por sucursal, estado y fecha
CREATE INDEX idx_gift_cards_est_status_created
  ON gift_cards (establishment_id, status, created_at DESC);

-- Búsqueda por correo del destinatario dentro de la sucursal
CREATE INDEX idx_gift_cards_est_email
  ON gift_cards (establishment_id, lower(recipient_email))
  WHERE recipient_email IS NOT NULL;
```

### 2.3 Contrato Estricto de `movements.metadata` (`JSONB`) (Regla Neon #4)

Solo se permiten claves acotadas y validadas con Zod antes de persistir:
- En `redeem`: `{ "note": "Polera + gorra", "items": [{ "name": "Polera", "qty": 1, "price": 15000 }] }` (opcional `items` o solo `note` breve <= 160 caracteres).
- En `block` / `unblock` / `adjustment`: `{ "reason": "Motivo breve <= 160 chars" }`.
- En `issue` / `top_up`: `{ "note": "Opcional <= 160 chars" }`.
- **Prohibido:** almacenar payloads de correo, imágenes, tokens o datos duplicados de `gift_cards`.

---

## 3. Contratos de Rutas API (`/api/*`) y Flujo Transaccional

### 3.1 Seguridad, Sesión y Cabeceras

- **Autenticación:** `POST /api/auth/login` valida credenciales y emite cookie `sgc_session` (`HttpOnly`, `Secure` en prod, `SameSite=Lax`, `Path=/`, `Max-Age=28800`) con JWT firmado (`sub`, `role`, `establishment_id`).
- **Autorización:** `src/middleware.ts` valida la cookie en cada petición a `/api/*` (excepto `/api/health` y `/api/auth/login`) y `/backoffice/*`. Si falta o es inválida, responde `401` en API o redirige a `/login` en SSR.
- **Caché (Regla Neon #7):** Todas las respuestas de `/api/*` y `/backoffice/*` deben incluir `Cache-Control: no-store, no-cache, must-revalidate`.

### 3.2 Matriz de Endpoints (`/api/*`)

| Método y Ruta | Roles | Propósito | Parámetros / Body clave | Respuesta / Reglas |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/auth/login` | Público | Iniciar sesión | `{ email, password }` | `200` + Set-Cookie `HttpOnly` |
| `POST /api/auth/logout` | Auth | Cerrar sesión | — | `200` + limpia cookie |
| `GET /api/auth/me` | Auth | Usuario actual | — | `200 { id, email, full_name, role, establishment_id }` |
| `GET /api/users` | `admin` | Listar empleados | `?limit=20&cursor=...` | `200 { items, nextCursor }` |
| `POST /api/users` | `admin` | Crear empleado/admin | `{ email, full_name, password, role }` | `201` (nunca retorna `password_hash`) |
| `PATCH /api/users/:id` | `admin` | Activar/desactivar | `{ is_active }` | `200` |
| `GET /api/gift-cards` | `admin`, `seller` | Listar tarjetas | `?status=&email=&from=&to=&limit=20&cursor=` | `200 { items, nextCursor }` (paginado obligatorio) |
| `POST /api/gift-cards` | `admin`, `seller` | Emitir tarjeta + QR + email | `{ initial_balance, recipient_email, recipient_name?, send_email?, idempotency_key }` | `201` (genera `public_token`, `code_hash`, registra `issue` y envía correo vía Resend si `send_email`) |
| `GET /api/gift-cards/lookup` | `admin`, `seller` | Consultar por QR/código | `?token=<public_token>` | `200 { id, status, balance, recipient_name, recipient_email }` |
| `POST /api/gift-cards/:id/resend-email` | `admin`, `seller` | Reenviar QR por correo | `{ recipient_email? }` | `200` (genera PNG en memoria, actualiza `email_sent_at`) |
| `POST /api/gift-cards/:id/top-up` | `admin`, `seller` | Recargar saldo | `{ amount > 0, note?, idempotency_key }` | `200` (transacción atómica, `type='top_up'`) |
| `POST /api/gift-cards/:id/redeem` | `admin`, `seller` | Descontar compra | `{ amount > 0, note?, items?, idempotency_key }` | `200` o `422` si `amount > balance` (ver §3.3) |
| `PATCH /api/gift-cards/:id/status` | `admin` | Bloquear / Desbloquear / Anular | `{ status, reason, idempotency_key }` | `200` (registra `block`/`unblock` en `movements`) |
| `GET /api/movements` | `admin`, `seller` | Historial paginado | `?from=&to=&type=&gift_card_id=&user_id=&limit=30&cursor=` | `200 { items, nextCursor }` (rango de fechas obligatorio o default últimos 30 días) |
| `GET /api/metrics/summary` | `admin` | Métricas acotadas por período | `?from=&to=` (máx. 90 días por consulta) | `200` (saldo en circulación, conteo por estado, emitido vs consumido del período, actividad por empleado) |

### 3.3 Flujo Transaccional de Descuento (`POST /api/gift-cards/:id/redeem`)

```mermaid
sequenceDiagram
    participant POS as POS Móvil (Seller)
    participant API as Astro API (/api/gift-cards/:id/redeem)
    participant DB as PostgreSQL (Neon)

    POS->>API: POST { amount, note, items, idempotency_key }
    API->>DB: BEGIN
    API->>DB: SELECT * FROM movements WHERE establishment_id=$1 AND idempotency_key=$2
    alt idempotency_key ya existe
        DB-->>API: Movimiento previo
        API->>DB: ROLLBACK
        API-->>POS: 200 OK (respuesta idempotente sin doble cobro)
    else Nueva operación
        API->>DB: SELECT id, balance, status FROM gift_cards WHERE id=$1 AND establishment_id=$2 FOR UPDATE
        alt Tarjeta no existe
            API->>DB: ROLLBACK
            API-->>POS: 404 Not Found
        else status != 'active'
            API->>DB: ROLLBACK
            API-->>POS: 409 Conflict (tarjeta bloqueada o anulada)
        else amount > balance
            API->>DB: ROLLBACK
            API-->>POS: 422 Unprocessable Entity (saldo insuficiente; cobro bloqueado)
        else amount <= balance
            API->>DB: UPDATE gift_cards SET balance = balance - amount WHERE id=$1 RETURNING balance
            API->>DB: INSERT INTO movements (type='redeem', amount, balance_before, balance_after, idempotency_key, metadata)
            API->>DB: COMMIT
            API-->>POS: 200 OK { balance_after, movement_id }
        end
    end
```

---

## 4. Criterios de Aceptación Técnicos

- [ ] Proyecto unificado compila y despliega con `@astrojs/netlify` sin dependencias de `client/` ni `server/`.
- [ ] Ninguna consulta SQL ejecuta `SELECT` sin `LIMIT` o sin filtro indexado por `establishment_id` / `created_at`.
- [ ] `gift_cards` no almacena imágenes QR ni fecha de expiración; `movements.metadata` está acotado por esquema Zod.
- [ ] `POST /api/gift-cards/:id/redeem` bloquea la fila con `FOR UPDATE`, rechaza con `422` si `amount > balance` y es idempotente ante reintentos con el mismo `idempotency_key`.
- [ ] Todas las rutas `/api/*` retornan `Cache-Control: no-store` y validan sesión `HttpOnly` y rol (`admin` vs `seller`).

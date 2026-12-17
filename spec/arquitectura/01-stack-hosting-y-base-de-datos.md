# 01 — Evaluación de Stack: Astro + Tailwind, Netlify y Base de Datos

## 1. Objetivo
Definir y evaluar las decisiones base de arquitectura para **Shark Gift Cards** (2 paneles: BackOffice y Panel del Cliente; 3 roles: Administrador, Empleado y Cliente), considerando rendimiento móvil en tienda, seguridad transaccional de saldos y compatibilidad con hosting en **Netlify**.

---

## 2. Frontend: Astro + Tailwind CSS

### Evaluación
- **Rendimiento y ligereza:** Astro genera HTML mínimo con cero JavaScript por defecto, ideal para que el **Panel del Cliente** y el **BackOffice** carguen rápido desde teléfonos celulares en tienda.
- **Tailwind CSS:** Integración directa y consistente con el diseño actual del proyecto (`client/tailwind.config.js`).
- **SSR + API en un solo proyecto:** Con el adaptador oficial `@astrojs/netlify`, Astro puede servir páginas dinámicas protegidas por sesión (SSR) y endpoints backend sin mantener dos servidores separados si se opta por arquitectura unificada.
- **Interactividad puntual (Islands Architecture):** Pantallas como el **lector de cámara QR**, el **armado dinámico de compra de prendas/accesorios** y la **gestión de tarjetas** requieren estado en cliente. Astro permite montar islas interactivas (por ejemplo, reutilizando componentes React existentes con `@astrojs/react` únicamente donde haya interactividad compleja) sin cargar un SPA pesado en toda la app.

### Impacto frente al código actual
- El prototipo actual en `client/` usa React + Vite + Tailwind. Migrar a Astro permite conservar la configuración de Tailwind y reutilizar piezas de React como islas puntuales si se necesita.

---

## 3. Hosting: Netlify

### Evaluación
- **HTTPS automático:** Requisito obligatorio de los navegadores móviles para habilitar el acceso a la cámara (`getUserMedia`) en el escaneo de QR del Empleado.
- **Despliegue continuo y previews:** Despliegue atómico desde Git, variables de entorno seguras y URLs de vista previa por cada cambio.
- **Modelo de ejecución (Restricción clave):** Netlify ejecuta SSR y APIs sobre **Netlify Functions / Edge (serverless stateless)**. No existe disco local persistente compartido entre ejecuciones.

> **Implicación directa:** La base de datos **debe** ser un servicio externo accesible por red/HTTP y preparado para conexiones serverless.

---

## 4. Evaluación de Base de Datos: PostgreSQL vs SQLite vs Turso

Una billetera digital de saldo requiere **atomicidad, consistencia estricta y cero pérdida de datos** ante descuentos simultáneos o reintentos de red móvil.

### Comparativa

| Criterio | PostgreSQL (Gestionado, ej. Neon / Supabase) | Turso (libSQL / SQLite Edge) | SQLite local (archivo `.db`) |
| :--- | :--- | :--- | :--- |
| **Compatibilidad con Netlify** | **Alta** (vía connection pooler o driver HTTP/WebSocket serverless) | **Alta** (diseñado para serverless vía HTTP/libSQL) | **Incompatible** (disco efímero en Netlify Functions) |
| **Integridad financiera** | **Máxima** (`NUMERIC(12,2)` exacto, `CHECK`, bloqueo de fila `SELECT ... FOR UPDATE`) | **Media-Alta** (transacciones serializadas; sin `NUMERIC` exacto nativo, requiere guardar montos en enteros/centavos) | Media (no aplica sin servidor con disco persistente) |
| **Concurrencia en descuentos** | Excelente: bloquea solo la fila de la tarjeta afectada | Serializa escrituras en nodo primario | No soporta múltiples instancias serverless |
| **Alineación con repo actual** | **100% compatible** con `server/src/db/migrations/001_initial.sql` | Requiere reescribir migraciones de Postgres a sintaxis SQLite | Requiere reescribir migraciones |
| **Costo / Operación** | Planes gratuitos generosos (Neon/Supabase) y escalado estándar | Plan gratuito muy amplio, latencia baja en lecturas | Sin costo de servicio, pero exige VPS propio (descarta Netlify) |

### Análisis por opción

1. **SQLite local (`better-sqlite3` / archivo `.db`) — Descartada para Netlify**
   - En Netlify no hay persistencia en disco entre invocaciones ni entre réplicas. Usar SQLite local provocaría pérdida de tarjetas y saldos. Solo tendría sentido si se cambiara Netlify por un VPS tradicional.

2. **Turso (libSQL) — Alternativa viable orientada a Edge/bajo costo**
   - Funciona de forma nativa en Netlify sin problemas de pool de conexiones.
   - **Condiciones si se elige:**
     - Reescribir el esquema actual (de PostgreSQL a SQLite).
     - Almacenar todos los montos en **enteros (centavos)** para evitar errores de redondeo de punto flotante (`REAL` en SQLite).
     - Generar UUIDs e idempotencia desde la aplicación, y validar saldos dentro de transacciones atómicas (`UPDATE ... WHERE id = ? AND balance >= ?`).

3. **PostgreSQL gestionado (Neon o Supabase) — Opción recomendada**
   - **Integridad probada para dinero:** tipos decimales exactos (`numeric(12,2)`), `pgcrypto`, restricciones `CHECK`, llaves foráneas e índices ya diseñados en `001_initial.sql`.
   - **Control de concurrencia:** permite bloquear exactamente la tarjeta en transacción (`SELECT ... FOR UPDATE`) al descontar saldo e impedir cobros duplicados con `idempotency_key`.
   - **Encaje con Netlify:** usando un proveedor serverless-friendly (como **Neon** con su driver HTTP/WebSocket o pooler PgBouncer) se evitan saturaciones de conexiones desde funciones serverless.

---

## 5. Decisión Arquitectónica Confirmada

| Capa | Decisión definitiva | Notas clave |
| :--- | :--- | :--- |
| **Frontend + Backend (Unificado)** | **Astro + Tailwind CSS** (`@astrojs/netlify`) | Un solo proyecto SSR + API Routes (`/api/*`) con islas interactivas solo donde haya estado complejo (lector QR, carrito de compra). |
| **Hosting** | **Netlify** | HTTPS automático para cámara en móviles, mismo dominio para cookies `HttpOnly` y despliegues atómicos. |
| **Base de Datos** | **PostgreSQL gestionado en Neon** | Integridad financiera (`NUMERIC(12,2)`, `SELECT ... FOR UPDATE`, `CHECK`), driver serverless y control estricto de costos/consultas según [02-reglas-postgresql-y-costos.md](./02-reglas-postgresql-y-costos.md). |

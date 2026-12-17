# 02 — Reglas de Diseño y Optimización de Costos para PostgreSQL (Neon)

Este documento fija las reglas obligatorias de almacenamiento, consultas y operación sobre **PostgreSQL en Neon** para mantener el consumo de cómputo (`CU-hours`) y almacenamiento al mínimo posible, incluso con alto crecimiento de registros.

---

## Reglas Obligatorias

1. **No guardar imágenes QR en PostgreSQL**
   - Guardar únicamente el `public_token` (texto corto e impredecible).
   - Generar la imagen/SVG del código QR al vuelo en pantalla o al momento de descargar.

2. **Índices y paginación estricta**
   - Consultar siempre los "últimos movimientos" con `LIMIT` y por rangos de fecha indexados (evitar consultas sin límite o sin índice).
   - Prevenir *full table scans* que consumen CPU innecesaria y elevan los `CU-hours`.

3. **Métricas acotadas o precalculadas para el Administrador**
   - En el dashboard del Administrador, consultar métricas por período acotado (ej. hoy, semana o mes actual) en lugar de recalcular sumas sobre todo el historial desde el día 1 en cada carga de pantalla.
   - Si se requieren totales históricos globales a futuro, mantener resúmenes precalculados.

4. **Cuidar el campo `metadata` (`JSONB`)**
   - Guardar únicamente lo mínimo indispensable del detalle de prendas/accesorios (ej. `nombre`, `cantidad`, `precio`).
   - Prohibido almacenar textos largos, objetos duplicados o datos redundantes dentro de `JSONB`.

5. **Ajustar la retención de historial (*Instant Restore*) en Neon**
   - Configurar los días de *Point-in-Time Recovery* al mínimo necesario para el negocio, evitando pagar almacenamiento adicional por historial de cambios antiguos.

6. **Archivado en frío (largo plazo)**
   - Si el volumen crece a decenas de millones de movimientos, exportar movimientos antiguos (ej. mayores a 2 años) a un respaldo frío económico (CSV/JSON) y purgarlos de las tablas activas.

7. **CDN de Cloudflare delante de Netlify (reducción de tráfico y costos)**
   - Usar el **CDN de Cloudflare** como capa frontal para cachear recursos estáticos (CSS, JS, fuentes, íconos, páginas públicas) y filtrar tráfico repetitivo o bots.
   - Esto reduce las invocaciones y el ancho de banda consumido en **Netlify**, y evita despertar o golpear innecesariamente a **PostgreSQL Neon**.
   - *Regla de seguridad:* las rutas transaccionales (`/api/*` de saldos, escaneo QR y descuentos) y sesiones privadas deben pasar sin caché (`Cache-Control: no-store`) para garantizar saldos en tiempo real.

---

## Diagrama de Relación: Cloudflare + Astro + Netlify + PostgreSQL (Neon)

```mermaid
flowchart LR
    U["Usuario (Admin / Empleado / Cliente)"] --> CF["Cloudflare CDN (Caché estáticos y filtro)"]
    CF -->|"Hit de caché (sin costo Netlify/DB)"| U
    CF -->|"Peticiones dinámicas y /api/*"| AS
    subgraph NF["Netlify (Hosting SSR y Functions)"]
        AS["Astro (Frontend SSR + API Routes)"]
    end
    AS -->|"SQL transaccional (Pooler SSL)"| DB["PostgreSQL Neon (Saldos y Movimientos)"]
```

---

## Guía Rápida: Crear Cuenta en Neon y Conectar al Proyecto

### 1. Crear cuenta y proyecto en Neon
1. Ingresa a [neon.tech](https://neon.tech) y crea una cuenta (puedes registrarte con GitHub, Google o correo).
2. En el panel principal, haz clic en **New Project**.
3. Asigna un nombre (ej. `shark-gift-cards`), selecciona la versión de PostgreSQL (15 o superior) y elige la **región más cercana** a tus usuarios/tienda (por ejemplo, `us-east-1` o la más próxima disponible en tu cuenta).
4. Al crearse el proyecto, Neon te mostrará la ventana **Connection Details**.
   - Activa la opción **Connection pooling** (recomendado para funciones serverless en Netlify) y copia el *Connection String* (tendrá un formato similar a `postgresql://usuario:password@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require`).
5. *(Opcional recomendado)* En **Project Settings → Restore / History**, ajusta la ventana de *Instant Restore* al mínimo que necesite el negocio para controlar costos de almacenamiento.

### 2. Conectar en entorno local
1. En la raíz del proyecto, crea tu archivo `.env` a partir de `.env.example` (nunca subas `.env` a Git).
2. Pega la URL copiada de Neon en la variable `DATABASE_URL`:
   ```env
   DATABASE_URL="postgresql://usuario:password@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
   ```
3. Ejecuta las migraciones iniciales sobre esa base de datos para crear las tablas (`establishments`, `users`, `gift_cards`, `movements`).

### 3. Conectar en Netlify (Producción / Previews)
1. En el panel de **Netlify**, abre tu sitio y ve a **Site configuration → Environment variables**.
2. Agrega la variable `DATABASE_URL` con el *Connection String* **Pooled** de Neon (idealmente usando un *branch* de producción separado del de desarrollo).
3. Guarda los cambios y lanza un nuevo deploy para que las funciones SSR/API de Astro tomen la conexión automáticamente.

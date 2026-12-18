# 05 — Especificación de Migración Visual: React + Tailwind a Astro + Tailwind

Especificación UI/UX para migrar la estética de `client/` hacia el proyecto unificado **Shark Gift Cards** (Astro + Tailwind CSS + Islas React) descrito en [04-modelo-datos-y-estructura-astro.md](./04-modelo-datos-y-estructura-astro.md).

**Regla transversal inquebrantable:** **CERO EMOJIS** en etiquetas, saludos, botones, alertas, toasts, correos visibles en UI o estados vacíos. Toda comunicación visual se resuelve con tipografía, contraste, color semántico e iconografía `lucide-react`.

---

## 1. Tokens Visuales a Conservar y Limpieza Obligatoria

### 1.1 Tokens de Diseño (`tailwind.config.mjs` y `src/styles/global.css`)

Se conservan íntegros los tokens de `client/tailwind.config.js` y `client/src/styles.css`, ordenados bajo escala de 8 puntos (`4 / 8 / 12 / 16 / 24 / 32px`):

| Token / Clase | Valor actual (`client/`) | Regla en Astro |
| :--- | :--- | :--- |
| `navy` | `#09243D` | Fondo Sidebar, CTA principal, títulos de alto contraste (`H1`/`H2`), textos primarios. |
| `aqua` | `#22C7D6` | Acento funcional (estado activo, enlaces de acción, foco de inputs, badge `POS`). |
| `mist` | `#F4F8FB` | Fondo base del `<body>` en BackOffice y Login. |
| `shadow-soft` | `0 14px 40px rgba(9, 36, 61, .08)` | Elevación estándar de `.card` y popovers. |
| Tipografía | `Inter, ui-sans-serif, system-ui, sans-serif` | Conservar `antialiased`; pesos limitados a `400`, `500`, `600`, `700`. |
| `.card` | `rounded-2xl border border-slate-100 bg-white shadow-soft` | Contenedor estándar de métricas, listados y formularios. |
| `.nav-item` | `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium` | Ítem de sidebar (`min-h-[44px]`). Estado activo: `bg-aqua/15 text-white`. |
| Contraste WCAG AA | Ajuste sobre `text-slate-400` en blanco | Usar mínimo `text-slate-500` para subtítulos y metadata sobre fondo blanco (`>= 4.5:1`), y `text-slate-300` sobre `navy`. |

### 1.2 Limpieza Obligatoria respecto al Prototipo (`client/src/App.tsx`)

| Elemento a eliminar / corregir | Motivo | Reemplazo en Astro |
| :--- | :--- | :--- |
| Emoji `👋` en `"Buenos días, Admin 👋"` | Violación de regla **Cero Emojis** | `"Buenos días, {firstName}"` (texto limpio, sin iconos decorativos). |
| Datos de cafetería (`Café Altura`, `Terraza Norte`, `Mercado Central`) | Dominio incorrecto | Datos reales de tienda de prendas y accesorios (movimientos `issue`, `top_up`, `redeem` y actividad por empleado). |
| KPI `"Establecimientos: 24"` y gráfico `"Distribución por establecimiento"` | En 1.ª instancia opera una tienda única | KPIs reales: Saldo en circulación, Gift Cards activas/agotadas, Emitido vs. Consumido del período y Actividad por empleado. |
| Banner `"Prototipo inicial del dashboard..."` | Ruido visual / AI slop | Eliminado. |
| Ítem Sidebar `"Establecimientos"` y `"Configuración"` sin módulo | Ley de Hick (controles sin función en v1) | Eliminados de la navegación v1. |
| Icono campana con punto aqua sin alertas reales | Control injustificado en v1 | Eliminado del Header; se conserva solo el menú de usuario + botón Cerrar sesión. |

---

## 2. Mapeo de Estructura: Astro Layout vs. Islas Interactivas

### 2.1 Capas Estáticas en Astro (`.astro`, cero JS enviado al cliente)

| Componente / Página | Responsabilidad | Diferenciación por Rol (`Astro.locals.user.role`) |
| :--- | :--- | :--- |
| `src/components/ui/BackOfficeLayout.astro` | Shell principal: `Sidebar` colapsable en móvil, `Header` superior (`h-20`), contenedor `max-w-[1440px]`, botón de menú móvil (`>= 44x44px`). | Renderiza en servidor solo los enlaces autorizados para `admin` o `seller` y muestra badge de rol (`Administrador` / `Empleado`). |
| `src/components/ui/Sidebar.astro` | Marca `Shark / Gift Cards`, navegación principal y bloque inferior con iniciales, nombre, correo y botón `Cerrar sesión` (`POST /api/auth/logout`). | **`admin`:** Resumen, Gift Cards, Cobro QR (`POS`), Movimientos, Empleados.<br>**`seller`:** Cobro QR (`POS`), Gift Cards, Movimientos. |
| `src/components/ui/Header.astro` | Fecha actual formateada, saludo sin emojis (`Buenos días, {full_name}`), botón hamburguesa en `< lg` y acceso directo móvil a `Cobro QR`. | En `seller`, el CTA rápido del header apunta a `/backoffice/pos`; en `admin`, a `Nueva Gift Card` o `/backoffice/cards`. |
| `src/components/ui/StateViews.astro` | Primitivas reutilizables para **Empty State** y **Error State** con iconografía `lucide-react` sobria y botón de acción/reintento. | Compartido por todas las vistas SSR. |

### 2.2 Islas Interactivas React (`src/components/islands/*.tsx`)

Solo se hidratan islas donde existe cámara, cálculo inmediato, mutación con `idempotency_key` o paginación dinámica:

| Isla (`client:load` / `client:visible`) | Ubicación | Responsabilidad |
| :--- | :--- | :--- |
| `LoginFormIsland.tsx` | `/login` | Validación inline, envío `POST /api/auth/login`, bloqueo doble submit y error de credenciales. |
| `AdminMetricsIsland.tsx` | `/backoffice` (`admin`) | Selector de período (`Hoy`, `7 días`, `30 días`, rango personalizado <= 90 días) y fetch a `GET /api/metrics/summary`. |
| `CardManagementIsland.tsx` | `/backoffice/cards` | Filtros (`estado`, `correo`, fechas), paginación por cursor, modal **Nueva Gift Card** (saldo inicial + correo + envío Resend), modal **Recargar saldo**, acción **Reenviar QR** y (solo `admin`) **Bloquear/Desbloquear**. |
| `PosScannerIsland.tsx` | `/backoffice/pos` | Lector QR con cámara trasera (`facingMode: environment`), respaldo de ingreso manual de código, tarjeta de estado/saldo disponible y formulario de **Descuento directo** con bloqueo visual y lógico si `monto > saldo`. |
| `MovementsTableIsland.tsx` | `/backoffice/movements` | Filtros por rango de fechas, tipo (`issue`, `top_up`, `redeem`, `block`) y empleado (`admin`), con paginación por cursor. |
| `UsersManagementIsland.tsx` | `/backoffice/users` (`admin`) | Listado paginado de empleados, modal **Nuevo Empleado** y toggle Activar/Desactivar (`PATCH /api/users/:id`). |
| `ToastIsland.tsx` | `BackOfficeLayout.astro` | Bus de eventos (`CustomEvent('sgc:toast')`) para confirmaciones y errores no bloqueantes (`role="status"`, duración 3s, 0 emojis). |

---

## 3. Diseño Funcional de Pantallas y Estados Obligatorios

Todas las pantallas deben implementar explícitamente los 4 estados: **Default**, **Loading**, **Empty** y **Error**.

### 3.1 Login (`/login`)

- **Objetivo:** Autenticar a `admin` o `seller` para acceder al BackOffice.
- **Layout:** Centrado sobre fondo `mist`, tarjeta `.card` (`max-w-md`, padding `32px`), logotipo `S` en `aqua` sobre `navy`, título `"Shark Gift Cards"`, subtítulo `"Acceso interno de tienda"`.
- **Controles esenciales:** Input `Correo electrónico`, Input `Contraseña` (con toggle mostrar/ocultar `>= 44x44px`), botón primario `Iniciar sesión` (`bg-navy text-white h-12`).
- **Estados:**
  - *Default:* Campos vacíos listos para escribir, foco `border-aqua`.
  - *Loading:* Botón deshabilitado con spinner y texto `"Verificando..."`.
  - *Empty:* No aplica como vista sin datos; validación inline si faltan campos (`"Ingresa tu correo y contraseña"`).
  - *Error:* Alerta inline roja (`bg-red-50 border-red-200 text-red-700`) con mensaje `"Credenciales inválidas o cuenta desactivada"`, manteniendo el correo ingresado.

### 3.2 Resumen Admin por Período (`/backoffice`)

- **Objetivo:** Supervisión financiera y operativa para `admin` (si ingresa `seller`, redirige a `/backoffice/pos` o muestra tarjeta única de acceso rápido a `Cobro QR` y `Emitir Gift Card`).
- **Controles esenciales:** Filtro de período (`7 días`, `30 días`, rango personalizado <= 90 días), botón primario `Nueva Gift Card`, 4 KPI cards (`Saldo en circulación`, `Tarjetas activas / agotadas`, `Emitido vs. Consumido`, `Compras del período`), tabla compacta `Actividad por empleado` y bloque `Últimos movimientos`.
- **Estados:**
  - *Default:* KPIs con `tabular-nums`, comparativa de período y listado de actividad por empleado.
  - *Loading:* 4 skeleton cards (`animate-pulse bg-slate-200`) con altura fija para evitar CLS + skeleton de tabla.
  - *Empty:* Si no hay movimientos en el período: `"Sin operaciones registradas en este período"` + botón secundario `"Ver últimos 30 días"`.
  - *Error:* Banner `.card` con `"No pudimos cargar las métricas del período"` + botón `"Reintentar"`.

### 3.3 Gift Cards (`/backoffice/cards`)

- **Objetivo:** Emitir tarjetas con envío de QR por correo, consultar saldo, recargar, reenviar QR y bloquear/desbloquear (`admin`).
- **Controles esenciales:** Buscador por correo del destinatario, filtro por estado (`Todas`, `Activas`, `Agotadas`, `Bloqueadas`), botón `Nueva Gift Card`. Cada fila/card expone: código corto, destinatario, estado (badge semántico), saldo (`tabular-nums`) y acciones contextuales (`Recargar`, `Reenviar QR`, y `Bloquear/Desbloquear` solo `admin`).
- **Modal Nueva Gift Card:** Campos `Saldo inicial` (`inputMode="decimal"`), `Correo del cliente` (obligatorio para envío), `Nombre o referencia` (opcional), checkbox `Enviar QR por correo al emitir` (activo por defecto) y botón `Emitir Gift Card`.
- **Estados:**
  - *Default:* Tabla en desktop / cards apiladas en móvil (`gap-4`), paginación `"Cargar más"` al final.
  - *Loading:* Filas skeleton manteniendo alto de fila (`h-16`) y botones deshabilitados durante envío/recarga.
  - *Empty:* `"No hay Gift Cards que coincidan con el filtro"` + botón `"Emitir primera Gift Card"` (o `"Limpiar filtros"` si hay búsqueda activa).
  - *Error:* Mensaje de fallo en listado o modal (`"No se pudo emitir la tarjeta. Verifica los datos e intenta nuevamente"`) con botón `"Reintentar"` sin perder el formulario.

### 3.4 Cobro y Escaneo QR Móvil (`/backoffice/pos`) — Prioridad Uso con Una Mano

- **Objetivo:** Permitir al Empleado (`seller`) escanear el QR del cliente en tienda y descontar el monto de la compra de forma rápida y segura desde el celular.
- **Criterios estrictos de usabilidad móvil (una mano / Thumb Zone):**
  1. **Flujo vertical en 2 pasos claros:** Paso 1 (Identificar tarjeta) -> Paso 2 (Ingresar monto y confirmar). Sin modales anidados ni tablas complejas.
  2. **Controles críticos en el tercio inferior:** El botón de alternar `Ingreso manual`, el campo `Monto a descontar` y el botón primario `Confirmar descuento` viven en la zona natural del pulgar, con altura mínima de **`48px–56px`** (`h-12` / `h-14`) y separación mínima de `12px`.
  3. **Teclado numérico directo:** El input de monto usa `inputMode="decimal"` y tipografía grande (`text-2xl font-bold tabular-nums`).
  4. **Validación preventiva en tiempo real:** Muestra en pantalla `Saldo disponible`, `Monto a descontar` y `Saldo restante`. Si `monto > saldo disponible`, el resumen cambia a alerta roja (`"Saldo insuficiente. No se permiten descuentos parciales"`) y el botón `Confirmar descuento` se deshabilita antes de tocar la API (respaldado por `422` en servidor).
  5. **Respaldo sin cámara:** Botón secundario fijo bajo el visor para ingresar el código/token manualmente si la cámara no tiene permiso o hay poca luz.
- **Estados:**
  - *Default:* Visor de cámara activo (ratio `1:1`, `max-w-sm`) + botón `Ingresar código manual`. Al detectar tarjeta: card superior con estado (`Activa`), titular y saldo disponible en `text-3xl font-bold text-navy`, seguida del input de monto y CTA `Confirmar descuento`.
  - *Loading:* Al leer QR (`"Buscando tarjeta..."`) o al confirmar (`"Procesando descuento..."` con botón bloqueado e `idempotency_key` estable ante reintentos).
  - *Empty:* Antes de escanear: marco de encuadre limpio con instrucción `"Apunta al código QR de la Gift Card"`. Si se deniega cámara: foco automático al campo manual con mensaje `"Cámara no disponible. Ingresa el código manualmente"`.
  - *Error:* Tarjeta inexistente (`"Código no reconocido"`), bloqueada (`"Tarjeta bloqueada: no admite cobros"`), saldo insuficiente o error de red con botón `"Reintentar"` o `"Escanear otra tarjeta"`.

### 3.5 Movimientos (`/backoffice/movements`)

- **Objetivo:** Trazabilidad paginada de `issue`, `top_up`, `redeem` y `block/unblock`.
- **Controles esenciales:** Selector de rango de fechas (default últimos 30 días), filtro por tipo de movimiento, filtro por empleado (solo `admin`) y paginación por cursor.
- **Estados:**
  - *Default:* Lista cronológica con icono direccional (`ArrowUpRight` verde para abonos/emisión, `ArrowDownLeft` ámbar/slate para descuentos), tipo, código de tarjeta, empleado responsable, fecha/hora y monto + saldo resultante.
  - *Loading:* Skeleton de 6 filas (`h-14`).
  - *Empty:* `"No hay movimientos en el rango seleccionado"` + botón `"Restablecer últimos 30 días"`.
  - *Error:* `"Error al consultar el historial"` + botón `"Reintentar"`.

### 3.6 Empleados (`/backoffice/users`, solo `admin`)

- **Objetivo:** Crear cuentas de `Empleado` (o `Administrador`) y activar/desactivar accesos.
- **Controles esenciales:** Botón `Nuevo empleado`, listado con nombre completo, correo, rol y estado (`Activo` / `Inactivo`) + switch/botón `Desactivar` / `Activar`.
- **Estados:**
  - *Default:* Listado paginado con acciones de estado.
  - *Loading:* Skeleton de filas; toggle deshabilitado mientras persiste `PATCH /api/users/:id`.
  - *Empty:* `"Aún no hay empleados registrados"` + botón `"Crear primer empleado"`.
  - *Error:* `"No fue posible actualizar la cuenta"` + botón `"Reintentar"`.

---

## 4. Plan de Migración por Fases (Preservando la Estética Actual)

| Fase | Alcance | Entregable verificable |
| :--- | :--- | :--- |
| **Fase 1: Tokens y Base CSS** | Migrar `client/tailwind.config.js` a `tailwind.config.mjs` y `client/src/styles.css` a `src/styles/global.css`. Instalar/cargar `Inter` y `lucide-react`. | Tokens `navy`, `aqua`, `mist`, `shadow-soft`, `.card` y `.nav-item` disponibles en Astro. |
| **Fase 2: Shell BackOffice SSR** | Construir `BackOfficeLayout.astro`, `Sidebar.astro`, `Header.astro` y `StateViews.astro` sin emojis ni textos de cafetería, con navegación condicional por rol (`admin` vs `seller`). | Navegación responsive idéntica al prototipo en desktop (`lg:static`) y móvil (drawer `w-72`). |
| **Fase 3: Flujo Core de Tienda (`seller`)** | Implementar `/login`, `/backoffice/pos` (`PosScannerIsland.tsx`) y `/backoffice/cards` (`CardManagementIsland.tsx`) con los 4 estados y ergonomía móvil con una mano. | Empleado puede emitir + enviar QR por correo, escanear con cámara/manual y descontar saldo en celular. |
| **Fase 4: Supervisión (`admin`) y Auditoría** | Implementar `/backoffice` (`AdminMetricsIsland.tsx`), `/backoffice/movements` (`MovementsTableIsland.tsx`) y `/backoffice/users` (`UsersManagementIsland.tsx`). | Admin visualiza métricas acotadas por período, trazabilidad por empleado y gestiona cuentas. |
| **Fase 5: Auditoría Impeccable y Limpieza** | Validar en viewport móvil (`390x844`) y desktop (`1440x900`): `0` emojis en UI, contraste WCAG AA (`>= 4.5:1`), touch targets `>= 44px`, presencia de los 4 estados por vista y retiro de `client/`. | Checklist UI/UX aprobado para paso a QA. |

# Shark Gift Cards

Plataforma para administrar tarjetas digitales prepago mediante códigos QR, con panel administrativo y punto de venta.

## Arquitectura inicial

- `client/`: React, Vite, TypeScript y Tailwind CSS.
- `server/`: Node.js, Express, TypeScript, `pg` y migraciones SQL.
- `server/src/modules/`: espacio para separar autenticación, establecimientos, tarjetas, movimientos y reportes.
- `server/src/db/migrations/`: esquema relacional e integridad de las operaciones.

El QR contiene únicamente un identificador público no predecible. El saldo vive en PostgreSQL y los consumos se registran en una transacción con bloqueo de fila e idempotencia.

## Requisitos

- Node.js 20+
- PostgreSQL 15+

## Inicio local

1. Copia `.env.example` como `.env` y completa `DATABASE_URL` y `JWT_SECRET`.
2. Instala dependencias: `npm install`.
3. Crea una base PostgreSQL vacía llamada `shark_gift_cards`.
4. Ejecuta migraciones: `npm run db:migrate`.
5. Inicia cliente y API: `npm run dev`.
6. Abre `http://localhost:5173` y revisa el health check en `http://localhost:4000/api/health`.

## Acceso desde otro dispositivo

Para probar la interfaz desde otro computador o teléfono conectado a la misma red Wi-Fi:

1. Ejecuta `npm run dev:network --workspace client` o `npm run dev` desde la raíz.
2. Obtén la IP local del computador servidor con `ipconfig` (por ejemplo, `192.168.1.25`).
3. En el otro dispositivo abre `http://192.168.1.25:5173`.
4. Si Windows Firewall solicita permiso para Node.js, permite el acceso en redes privadas.

La configuración de Vite ya escucha en `0.0.0.0`. Live Server no es necesario para este proyecto porque no procesa JSX/TypeScript; si se usa sobre `client/index.html`, la aplicación no tendrá el pipeline de Vite.

## Validación

- `npm run build`: compila cliente y servidor.
- `npm test`: ejecuta las pruebas del servidor.

## Seguridad y siguientes pasos

- No se versionan secretos ni credenciales.
- Antes de habilitar consumos en producción, configurar autenticación JWT con refresh tokens, rate limiting, auditoría y TLS.
- La migración usa restricciones, índices, `CHECK`, claves foráneas e idempotencia para preparar operaciones financieras seguras.
- Próximas iteraciones: endpoints CRUD autenticados, generación QR/PDF, cámara en POS, reportes y pruebas de integración con PostgreSQL.

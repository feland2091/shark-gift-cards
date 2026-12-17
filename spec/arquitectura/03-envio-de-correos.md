# 03 — Envío de Correos Transaccionales (Resend)

## 1. Decisión Arquitectónica
Para el envío de Gift Cards con código QR al correo electrónico del cliente en la **primera instancia**, se adopta **Resend** vía API HTTP desde las rutas de servidor de Astro en Netlify.

| Aspecto | Definición |
| :--- | :--- |
| **Proveedor inicial** | **Resend — Plan Free** (\$0/mes; hasta 3,000 correos/mes, límite 100/día, sin marca de terceros). |
| **Protocolo** | API HTTP (`RESEND_API_KEY`), evitando conexiones SMTP bloqueadas o lentas en funciones serverless. |
| **Desacoplamiento** | Encapsular el envío detrás de una interfaz interna (`sendGiftCardEmail`) para poder cambiar a **Amazon SES** (\$0.10–\$0.16 / 1,000 correos) si el volumen supera el plan gratuito. |

---

## 2. Contenido y Regla del QR en el Correo
- Al emitir (o reenviar) una Gift Card desde el BackOffice, el servidor genera la imagen PNG del código QR **al vuelo en memoria** a partir del `public_token`.
- El correo incluye:
  - Nombre de la tienda (prendas y accesorios) y saldo inicial asignado.
  - Imagen del **código QR** embebida/adjunta lista para presentar en tienda.
  - Código de respaldo legible por si el escaneo por cámara falla.
- **Cumplimiento de regla PostgreSQL:** No se almacenan imágenes ni archivos del correo en la base de datos.

---

## 3. Configuración Requerida
1. **Cloudflare DNS:** Configurar los registros **SPF** y **DKIM** entregados por Resend sobre el dominio de la tienda para asegurar entregabilidad y evitar spam.
2. **Variables de entorno (`.env` local y Netlify):**
   - `RESEND_API_KEY`: clave privada de API de Resend.
   - `EMAIL_FROM`: remitente verificado (ej. `giftcards@tudominio.cl`).

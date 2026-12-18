# 02 — Panel BackOffice: Administrador y Empleado (Requerimientos Funcionales)

## 1. Propósito del Panel
Centralizar la operación interna de la tienda de prendas y accesorios para dos perfiles: **Administrador** (métricas y control) y **Empleado** (emisión de tarjetas, escaneo de QR y cobro de compras).

---

## 2. Perfil Administrador — Métricas y Control

### 2.1 Dashboard de Métricas
El Administrador debe poder revisar todas las métricas clave del programa de Gift Cards:
- **Saldo total en circulación:** suma del saldo disponible en todas las tarjetas activas.
- **Cantidad de tarjetas:** total emitidas, activas, con saldo agotado (`$0`) y bloqueadas/anuladas.
- **Total vendido/emitido vs. total consumido:** montos acumulados en un rango de fechas.
- **Movimientos y compras del período:** cantidad de compras procesadas, ticket promedio de descuento y detalle por fecha.
- **Actividad por empleado:** qué empleado creó tarjetas o procesó descuentos (trazabilidad operativa).

### 2.2 Supervisión de Tarjetas, Cuentas e Historial
- **Gestión de cuentas:** Crear y administrar cuentas de **Empleados** (en primera instancia no existen cuentas de clientes).
- Consultar el listado completo de tarjetas con filtros (estado, saldo disponible, fecha de emisión, correo del destinatario).
- Revisar el historial completo de compras, recargas y descuentos con fecha, hora, empleado que atendió, monto y saldo antes/después.
- Gestionar estados excepcionales de tarjetas (bloquear, desbloquear o ajustar saldo con motivo registrado).

---

## 3. Perfil Empleado — Operación en Tienda

### 3.1 Creación, Envío por Correo y Recarga de Gift Cards
- **Crear nuevas Gift Cards:** El Empleado tiene la facultad de emitir tarjetas nuevas asignando:
  - **Saldo inicial** (monto positivo).
  - **Correo electrónico del cliente** (para enviarle la tarjeta directamente, sin que el cliente necesite cuenta en el sistema) y nombre/referencia opcional.
  - **Código QR único** generado automáticamente.
- **Envío al correo del cliente:** El sistema envía un correo electrónico al cliente con su **código QR** (y saldo inicial asignado), listo para presentar en tienda y canjear. También permite visualizar/descargar o reenviar el QR desde el BackOffice.
- **Recargar saldo** a una Gift Card existente (tenga saldo disponible o esté en `$0`).
- **Sin vencimiento:** Las Gift Cards **no caducan**; permanecen activas mientras no sean bloqueadas o anuladas.
- Consultar tarjetas creadas y su saldo actual para responder consultas rápidas en tienda.

### 3.2 Escaneo de Código QR del Cliente
- El cliente presenta el código QR de su tarjeta en tienda (desde su Panel de Cliente, imagen o impreso).
- El Empleado escanea el QR desde su dispositivo (por ejemplo, teléfono celular) o ingresa el código manualmente como respaldo.
- Al identificar la tarjeta, el sistema muestra de inmediato:
  - Estado de la tarjeta (Activa / Bloqueada / Agotada).
  - **Saldo disponible actual**.
  - Titular o referencia de la tarjeta (si aplica).

### 3.3 Descuento de Compra (Sin inventario ni flujo de caja)
- **Sin inventario de productos ni flujo de caja:** En esta etapa el sistema no maneja catálogo ni stock de prendas, ni cálculos de cierre/flujo de caja.
- Una vez escaneado e identificado el código QR del cliente, el Empleado:
  1. **Indica el monto a descontar** (valor de la prenda o accesorio, con opción de nota/referencia breve si se requiere).
  2. Visualiza la comparación entre el **monto a descontar** y el **saldo disponible** de la tarjeta.
  3. Confirma el descuento.
- **Reglas funcionales del descuento:**
  - Si `monto <= saldo disponible`: se descuenta automáticamente y el **saldo restante** queda disponible en el **mismo código QR** para futuras compras.
  - Si `monto > saldo disponible`: **el sistema bloquea el cobro**. La Gift Card debe tener saldo suficiente para cubrir el monto a descontar (no se permiten descuentos parciales dejando saldo negativo ni cobros incompletos).
  - El mismo QR puede utilizarse tantas veces como sea necesario hasta llegar a saldo `$0`, y volver a usarse si se recarga.

---

## 4. Alcance de Tienda (Multi-sucursal a futuro)
- El sistema parte operando en una tienda inicial de prendas y accesorios, pero **debe contemplar soporte para múltiples sucursales a futuro** (identificando en qué sucursal se emite o descuenta cada movimiento).

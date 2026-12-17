# 03 — Panel del Cliente *(Fase Futura — Fuera de 1.ª Instancia)*

> [!NOTE]
> **Estado actual:** En la primera instancia del proyecto **no existirá Panel del Cliente**. El Empleado crea la Gift Card y la envía por correo electrónico al cliente con su código QR para canjear en tienda. Este documento queda reservado para una segunda fase si se decide incorporar autogestión de clientes.

## 1. Propósito del Panel
Brindar al cliente portador un espacio personal y simple para consultar sus Gift Cards, mostrar su código QR al comprar prendas y accesorios en tienda, revisar sus movimientos recientes y administrar ajustes básicos de su cuenta.

---

## 2. Acceso y Login del Cliente
- Pantalla de inicio de sesión propia del **Panel del Cliente**.
- **Sin auto-registro:** Ningún cliente puede crear su propia cuenta; las cuentas de cliente son creadas exclusivamente por el **Administrador** en el BackOffice.
- Permite ingresar con las credenciales asignadas (por ejemplo, correo electrónico + contraseña).
- Debe contemplar cambio/recuperación de acceso y cierre de sesión.

---

## 3. Mis Tarjetas y Saldo Actual
- Al iniciar sesión, el cliente visualiza **su tarjeta o múltiples tarjetas** asociadas a su cuenta.
- Por cada tarjeta se debe mostrar claramente:
  - **Saldo actual disponible** de forma destacada.
  - **Estado de la tarjeta** (ej. Activa, Saldo agotado, Bloqueada).
  - **Código QR** listo para ser mostrado en pantalla al vendedor/empleado en tienda.
  - Identificador visible o referencia de la tarjeta (para distinguir cuando tenga más de una).
- Si el cliente tiene **más de una tarjeta**, debe poder navegar o cambiar fácilmente entre ellas para ver el saldo, QR y movimientos de cada una.

---

## 4. Últimos Movimientos con Fecha
- El cliente puede consultar el historial de **últimos movimientos** de su tarjeta (o de la tarjeta seleccionada).
- Cada movimiento debe mostrar como mínimo:
  - **Fecha y hora** de la operación.
  - **Tipo de movimiento** (ej. Carga inicial / emisión, Compra o descuento en tienda, Recarga/ajuste).
  - **Monto** (`+` o `-`).
  - **Detalle de la compra** (prendas/accesorios descontados, cuando corresponda).
  - **Saldo resultante** tras el movimiento (opcional/recomendado para claridad).
- Estado vacío claro cuando una tarjeta recién emitida aún no registra compras.

---

## 5. Panel de Ajustes Básicos
Espacio simple para que el cliente administre su cuenta:
- Visualizar y actualizar **datos básicos de perfil** (ej. nombre, teléfono o correo de contacto según reglas de negocio).
- **Cambiar contraseña** de acceso.
- **Cerrar sesión** de forma segura.

---

## 6. Puntos Abiertos para Refinar
- ¿El cliente podrá descargar o compartir el QR de su tarjeta desde este panel?
- ¿Cuántos movimientos se muestran inicialmente ("últimos movimientos", ej. últimos 10/20 con opción de ver más)?

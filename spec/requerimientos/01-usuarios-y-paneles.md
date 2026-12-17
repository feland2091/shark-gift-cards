# 01 — Usuarios, Roles y Paneles (Requerimientos Funcionales)

## 1. Alcance
Este documento define los tipos de usuario del sistema **Shark Gift Cards** (exclusivo para compra de prendas y accesorios) y cómo se distribuyen en dos paneles independientes. Se enfoca únicamente en requerimientos funcionales.

---

## 2. Tipos de Usuario (Primera Instancia vs. Fase Futura)

En la **primera instancia** operan dos usuarios con acceso al sistema (**Administrador** y **Empleado** en el Panel BackOffice), mientras que el **Cliente** recibe su QR por correo electrónico sin necesitar cuenta ni panel:

| Usuario | Panel de acceso | Rol funcional principal |
| :--- | :--- | :--- |
| **Administrador** | Panel BackOffice | Supervisión del negocio, revisión de todas las métricas, saldos globales, historial consolidado y creación de cuentas de Empleados. |
| **Empleado** | Panel BackOffice | Operación diaria en tienda: creación de nuevas Gift Cards, envío del QR al correo del cliente, recargas, escaneo de códigos QR y descuento de compras. |
| **Cliente (Portador)** | Sin panel en 1.ª instancia *(Fase futura: Panel del Cliente)* | Recibe su Gift Card con código QR por correo electrónico y lo presenta en tienda para canjear prendas y accesorios. |

---

## 3. Reglas de Alta de Cuentas y Alcance de Paneles

- **Sin Panel del Cliente en primera instancia:** No existirá login ni portal web para clientes en esta primera etapa. Ningún cliente puede crear cuenta; solo el **Administrador** crea cuentas internas (Empleados/Administradores).
- **Sin vencimiento:** Las Gift Cards no caducan y pueden recargarse.

### 3.1 Panel BackOffice (Uso interno de tienda)
- Único panel activo en primera instancia, utilizado por **Administrador** y **Empleado**.
- La interfaz adapta sus módulos y acciones visibles según el rol autenticado:
  - **Administrador:** foco en métricas, control financiero, reportes, gestión de empleados y auditoría completa.
  - **Empleado:** foco en crear Gift Cards, enviarlas por correo al cliente, recargar saldo, escanear QR y descontar el monto de la compra.
- *Nota:* El detalle funcional de cada rol se especifica en [02-panel-backoffice.md](./02-panel-backoffice.md).

### 3.2 Panel del Cliente *(Fase Futura — Fuera de 1.ª instancia)*
- Reservado para una segunda etapa si se decide habilitar autogestión de clientes ([03-panel-cliente.md](./03-panel-cliente.md)).

---

## 4. Matriz Funcional de Permisos (Resumen)

| Capacidad funcional | Administrador | Empleado | Cliente |
| :--- | :---: | :---: | :---: |
| Revisar métricas globales del negocio | Sí | No (o acotado, por definir) | No |
| Consultar historial general de compras y descuentos | Sí | Operativo / reciente | Solo sus tarjetas |
| Crear cuentas de Cliente y Empleado | Sí | No | No |
| Crear Gift Cards y asignar saldo inicial | Sí (supervisión) | Sí | No |
| Recargar saldo a Gift Cards existentes | Sí | Sí | No |
| Escanear código QR del cliente | No requerido (opcional) | Sí | No |
| Agregar productos (prendas/accesorios) a una compra y descontar | No requerido (opcional) | Sí (monto directo, sin inventario) | No |
| Ver sus tarjetas y saldos propios | No | No | Sí |
| Mostrar su código QR en tienda | No | No | Sí |
| Ver sus últimos movimientos con fecha | No | No | Sí |
| Editar ajustes básicos de su perfil | Propio | Propio | Sí |

---

## 5. Puntos Abiertos para Refinar
- Definir si el **Administrador** también podrá ejecutar acciones operativas del Empleado (crear tarjetas/escanear) en casos excepcionales o si tendrá separación estricta.
- Definir cómo se vincula inicialmente un **Cliente** con sus tarjetas (por correo/teléfono al crear la tarjeta, o mediante código de reclamo/asociación).

# kiosko-app

Software para ingreso y egreso de productos en kioscos chicos. Multi-cliente (tenants), con panel superadmin.

## Stack
- Backend (raíz): Node + TypeScript, Express 5, Prisma 5, PostgreSQL, JWT, bcryptjs, multer + xlsx.
  - `npm run dev` | `npm run build` | `npm start`
  - Env: `DATABASE_URL`, `JWT_SECRET`, `PORT`
- Frontend (`frontend/`): React + Vite + Tailwind + Zustand + react-router. Deploy en Vercel.

## Estructura
- `prisma/schema.prisma`: Tenant, Kiosco, Producto → Variante → Stock → MovimientoStock, Cliente, Venta → VentaItem / Pago, Usuario
- `src/routes` → `src/controllers` → `src/services`
- `frontend/src/pages/{kiosco,admin}`, `frontend/src/api/client.ts`, `frontend/src/store`

## Ingreso y movimientos de stock (dic 2026)
- `MovimientoStock`: varianteId, tipo (ingreso|ajuste|venta|importacion), cantidad con signo, stockResultante (leído del update, nunca de lectura previa), motivo?, costoUnitario?, usuarioId?, createdAt.
- **Ingreso** (`POST /stock/ingreso`, admin): batch con upsert de Stock, recalcula precio si cambia costo (IVA + margen del tenant), unifica items duplicados, todo en `$transaction`.
- **Ajuste** (`POST /stock/ajuste`, admin): `updateMany WHERE cantidad >= |cantidad|` para negativos (igual que ventas). Motivo obligatorio. Nunca deja stock negativo.
- **Historial** (`GET /stock/movimientos`, admin): paginado 50/página, filtros por varianteId, tipo, desde, hasta.
- **Búsqueda de variantes** (`GET /stock/buscar?q=`, admin): busca por nombre de producto, sabor_tipo o codigoBarras exacto. Preparado para pistola escáner (input autoFocus + Enter en frontend).
- **Ventas**: registran MovimientoStock tipo `venta` dentro de la misma `$transaction`.
- **Importar Excel**: si variante ya existe, suma stock_inicial como movimiento `importacion` (antes salteaba).
- **Frontend**: página `/admin/ingreso` (IngresoStock.tsx) + tabs Inventario/Historial en Stock.tsx con modal de ajuste por fila.

## Diseño decidido: login único y roles (dic 2026)
Reemplaza el esquema actual de tres logins (`/login`, `/login-kiosco`, `/superadmin/login`) y del PIN compartido del kiosco.

- **Una sola pantalla de login** (`/login`) para todos. Después de entrar, se redirige según el rol:
  - `superadmin` → panel superadmin (el dueño del software)
  - `admin` → panel admin (el dueño del local)
  - `empleado` → pantalla de venta del kiosco (catálogo, carrito, checkout)
- **Jerarquía de alta:**
  - El superadmin crea cada local (Tenant) y su usuario admin.
  - El admin crea, edita, desactiva y resetea el PIN de sus empleados desde su panel (nueva pantalla "Empleados").
- **Credenciales:**
  - superadmin y admin: email + contraseña.
  - empleado: nombre de usuario + PIN corto (4 a 6 dígitos), único dentro de su local. El login usa el mismo formulario: un campo "usuario o email" y un campo "contraseña o PIN".
  - Contraseñas y PIN siempre hasheados con bcrypt.
- **Modelo:** un modelo único `Usuario` (id, tenantId opcional (null solo para superadmin), nombre, email opcional único, usuario opcional, passwordHash, rol, activo, createdAt). Migrar los datos actuales: el email/password de cada Tenant pasa a un Usuario admin y cada Superadmin pasa a un Usuario superadmin. Después quitar `Tenant.email`, `Tenant.password`, `Tenant.pin_kiosco` y el modelo `Superadmin`.
- **Ventas por empleado:** `Venta` suma `usuarioId`. Cada venta queda registrada a nombre de quien la hizo, y el admin puede filtrar ventas por empleado.
- **JWT:** lleva `usuarioId`, `tenantId` y `rol`. Un middleware lo verifica en todas las rutas y otro restringe por rol. El `tenantId` siempre sale del token, nunca del body ni del query.
- **Frontend:** un solo `Login.tsx`, `authStore` guarda usuario, rol y tenant del login, y `ProtectedRoute` usa los roles nuevos. Borrar `LoginKiosco.tsx` y `SuperadminLogin.tsx` y todos los `TENANT_ID` fijos.

## Problemas conocidos (prioridad)
1. La API no verifica JWT en ninguna ruta. Falta middleware de auth con roles (superadmin, admin, empleado). Se resuelve junto con el login único de arriba.
2. Las rutas confían en el `tenantId` del cliente; `/products` devuelve productos de todos los tenants. El tenant debe salir del token.
3. Frontend tiene hardcodeados `TENANT_ID`, CBU y alias (Checkout, Clientes, Ventas, etc.).
4. `JWT_SECRET` con default `scriptsolutions_secret` y `server.ts` no carga `dotenv`, así que nunca lee el `.env`. Además `cors()` está abierto y el PIN default es `1234`.
5. ~~Venta: el precio viene del navegador~~ — resuelto: precios salen de la DB, stock protegido con `updateMany WHERE cantidad >= pedida`, todo en `$transaction`.
6. ~~`updateConfig` recibe CBU/alias pero no los guarda~~ — ya funciona correctamente.

## Funcionalidad faltante
- Ingreso con pistola de código de barras: el campo buscar en IngresoStock ya tiene autoFocus y busca por codigoBarras exacto. Falta conectar un lector real y testear el flujo.
- Editar/borrar productos, pagos de cuenta corriente, número de ticket correlativo, reportes, integración real con Mercado Pago.

## Convenciones
- Código y nombres en español, como el existente.
- Cada cambio de schema con su migración de Prisma.
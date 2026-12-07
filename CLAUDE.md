# kiosko-app

Software para ingreso y egreso de productos en kioscos chicos. Multi-cliente (tenants), con panel superadmin.

## Stack
- Backend (raíz): Node + TypeScript, Express 5, Prisma 5.22, PostgreSQL (Neon), JWT, bcryptjs, multer + xlsx.
  - `npm run dev` | `npm run build` | `npm start`
  - Env (`.env`, no se sube): `DATABASE_URL`, `JWT_SECRET` (obligatorio), `CORS_ORIGIN` (default `http://localhost:5173`), `PORT`
- Frontend (`frontend/`): React + Vite + Tailwind + Zustand + react-router. Deploy en Vercel.
- Entorno de desarrollo: Windows + PowerShell. En comandos para el usuario, no usar `&&` ni `curl` de Linux: usar líneas separadas e `Invoke-RestMethod`.

## Reglas importantes
- **Prisma:** quedarse en 5.22, no actualizar a 8.
- **Migraciones:** crearlas con `npx prisma migrate dev --create-only --name <nombre>` (o escribir el SQL a mano) y aplicarlas con `npx prisma migrate deploy`. Nunca correr `migrate dev` sin `--create-only`, porque puede ofrecer resetear la base de Neon. Con el backend corriendo, `prisma generate` falla con EPERM en Windows: pararlo antes.
- **Tipos de Express 5:** `req.params.x` es `string | string[]`; usar el helper `strParam()` o `as string`.
- **ts-node** necesita `"ts-node": { "files": true }` en `tsconfig.json` para cargar `src/types/express.d.ts`.
- Antes de dar algo por terminado, correr `npx tsc --noEmit` en la raíz y en `frontend/`.
- Código y nombres en español, como el existente. Cada cambio de schema con su migración.
- Seeds: `npx prisma db seed` (`src/seed.ts`, con upsert).

## Estructura
- `prisma/schema.prisma`: Tenant, Kiosco, Usuario, Producto → Variante → Stock / MovimientoStock, Cliente, Venta → VentaItem / Pago
- `src/routes` → `src/controllers` → `src/services`; `src/middleware` (auth, roles); `src/types`
- `frontend/src/pages/{kiosco,admin}`, `frontend/src/api/client.ts`, `frontend/src/store`, `frontend/src/components`

## Login único y roles (hecho, dic 2026)
- Una sola pantalla `/login`. Redirige según el rol: `superadmin` (dueño del software) → `/superadmin`; `admin` (dueño del local) → `/admin`; `empleado` → catálogo `/`.
- El superadmin crea cada Tenant y su Usuario admin en una transacción. El admin gestiona sus empleados en `/admin/empleados`.
- superadmin y admin: email + contraseña. Empleado: usuario + PIN (4 a 6 dígitos). El usuario del empleado es **único en todo el sistema**. Todo con bcrypt.
- `POST /auth/login` recibe `identificador` y `password`. Rechaza usuarios inactivos, tenants inactivos y suscripciones vencidas. Límite de intentos: 5 por usuario y 20 por IP, bloqueo de 15 minutos, en memoria.
- JWT con `usuarioId`, `tenantId` y `rol`. El middleware `auth` lo verifica en todas las rutas salvo el login y vuelve a chequear que el usuario siga activo. `requireRol(...)` restringe por rol. **El tenantId siempre sale del token**, nunca del body ni del query.
- Frontend: axios manda el token y redirige a `/login` ante un 401 (salvo en `/auth/login`). `ProtectedRoute` usa roles. La pantalla de venta tiene `KioscoTopBar` con el nombre del empleado y el botón de cerrar sesión.

## Venta segura (hecho, dic 2026)
- `POST /sales` recibe solo `varianteId` y `cantidad`. Precios y total salen de la base (solo variantes activas del tenant). Cantidades enteras mayores a 0.
- Todo en una `$transaction`: venta, items, pago, descuento de stock con `updateMany WHERE cantidad >= pedida`, movimiento `venta` y saldo de cuenta corriente (saldo negativo = deuda).
- 409 con los precios actuales si el pago no coincide, y el carrito se actualiza. `VentaError` para los errores que ve el usuario. El resto es 500 genérico.
- El kioscoId sale del tenant del token y la venta guarda el `usuarioId`. El ticket se arma con la respuesta del backend.

## Ingreso y movimientos de stock (hecho, dic 2026)
- `MovimientoStock`: varianteId, tipo (ingreso|ajuste|venta|importacion), cantidad con signo, stockResultante (leído después del update, nunca de una lectura previa), motivo?, costoUnitario?, usuarioId?, createdAt.
- **Ingreso** (`POST /stock/ingreso`, admin): en lote, con upsert de Stock, recalcula precio y precioCosto si cambia el costo (IVA + margen del tenant), unifica items duplicados, todo en `$transaction`.
- **Ajuste** (`POST /stock/ajuste`, admin): update condicional para negativos y motivo obligatorio. Nunca deja stock negativo.
- **Historial** (`GET /stock/movimientos`, admin): 50 por página, filtros por varianteId, tipo, desde y hasta.
- **Búsqueda** (`GET /stock/buscar?q=`, admin): por nombre, sabor_tipo o codigoBarras exacto.
- **Importar Excel**: columnas `nombre`, `categoria`, `sabor_tipo`, `precio` (costo), `codigo_barras`, `stock_inicial`. Si la variante existe, suma stock como movimiento `importacion`.
- Frontend: `/admin/ingreso` (IngresoStock.tsx) y Stock.tsx con pestañas Inventario e Historial y modal de ajuste.

## Pendiente (prioridad)
1. **Lector de código de barras** (funciona como teclado + Enter):
   - En Catálogo, capturar el escaneo aunque el buscador no tenga foco (ráfaga de teclas + Enter a nivel de ventana) y devolver el foco al buscador.
   - En el admin, Productos: ver y editar el código de barras de cada variante, escaneándolo en el campo.
   - Código de barras único dentro del tenant (validar en el backend).
   - Avisar si no hay stock al escanear.
   - En IngresoStock ya funciona la búsqueda por código con Enter: probarla con lector real.
2. Filtrar ventas por empleado en el admin.
3. Producción: cambiar las claves demo, definir `CORS_ORIGIN`, publicar el backend y pasar el límite de intentos a almacenamiento persistente si hay más de una instancia.
4. Editar y borrar productos, pagos de cuenta corriente, número de ticket correlativo, reportes, Mercado Pago real, reemplazar `xlsx` 0.18.5 (vulnerable).
5. A evaluar: versión instalable en PC sin internet (Electron o Tauri + SQLite).
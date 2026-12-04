-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('superadmin', 'admin', 'empleado');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "tenantId" TEXT,
    "nombre" TEXT NOT NULL,
    "email" TEXT,
    "usuario" TEXT,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_usuario_key" ON "Usuario"("usuario");

-- AddForeignKey (Usuario → Tenant)
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- Migración de datos: Tenant → Usuario (admin)
-- ============================================================
INSERT INTO "Usuario" ("id", "tenantId", "nombre", "email", "passwordHash", "rol")
SELECT
    gen_random_uuid()::text,
    t.id,
    t.nombre,
    t.email,
    t.password,
    'admin'::"Rol"
FROM "Tenant" t
WHERE t.email IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "Usuario" u WHERE u.email = t.email
  );

-- ============================================================
-- Migración de datos: Superadmin → Usuario (superadmin)
-- ============================================================
INSERT INTO "Usuario" ("id", "tenantId", "nombre", "email", "passwordHash", "rol")
SELECT
    gen_random_uuid()::text,
    NULL,
    split_part(s.email, '@', 1),
    s.email,
    s.password,
    'superadmin'::"Rol"
FROM "Superadmin" s
WHERE NOT EXISTS (
    SELECT 1 FROM "Usuario" u WHERE u.email = s.email
);

-- ============================================================
-- Venta: agregar usuarioId
-- ============================================================
ALTER TABLE "Venta" ADD COLUMN "usuarioId" TEXT;

-- AddForeignKey (Venta → Usuario)
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- Limpiar Tenant: quitar email, password, pin_kiosco
-- ============================================================
-- Primero quitar el índice único de email
DROP INDEX IF EXISTS "Tenant_email_key";

ALTER TABLE "Tenant"
    DROP COLUMN "email",
    DROP COLUMN "password",
    DROP COLUMN "pin_kiosco";

-- ============================================================
-- Eliminar modelo Superadmin
-- ============================================================
DROP TABLE "Superadmin";

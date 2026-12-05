-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('ingreso', 'ajuste', 'venta', 'importacion');

-- CreateTable
CREATE TABLE "MovimientoStock" (
    "id" TEXT NOT NULL,
    "varianteId" TEXT NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "stockResultante" INTEGER NOT NULL,
    "motivo" TEXT,
    "costoUnitario" DOUBLE PRECISION,
    "usuarioId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoStock_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_varianteId_fkey" FOREIGN KEY ("varianteId") REFERENCES "Variante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Data migration: registrar stock actual como movimiento "importacion" con motivo "Stock inicial"
-- Esto cierra el historial con el inventario existente antes de activar el seguimiento.
INSERT INTO "MovimientoStock" ("id", "varianteId", "tipo", "cantidad", "stockResultante", "motivo", "createdAt")
SELECT
    gen_random_uuid()::text,
    s."varianteId",
    'importacion'::"TipoMovimiento",
    s."cantidad",
    s."cantidad",
    'Stock inicial',
    now()
FROM "Stock" s
WHERE s."cantidad" > 0;

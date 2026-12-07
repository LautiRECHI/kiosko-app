import * as XLSX from "xlsx";
import { TipoMovimiento } from "@prisma/client";
import prisma from "../lib/prisma";

export const parseExcel = (buffer: Buffer) => {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet) as any[];

  return rows.map((row, index) => {
    const errors: string[] = [];

    if (!row["nombre"]) errors.push("nombre vacío");
    if (!row["categoria"]) errors.push("categoría vacía");
    if (!row["sabor_tipo"]) errors.push("sabor/tipo vacío");
    if (!row["precio"] && row["precio"] !== 0) errors.push("precio vacío");

    const rawCodigo = row["codigo_barras"];
    const codigoBarras: string | null =
      rawCodigo != null && rawCodigo !== ''
        ? typeof rawCodigo === 'number'
          ? rawCodigo.toFixed(0)
          : String(rawCodigo).trim()
        : null;

    return {
      fila: index + 2,
      nombre: row["nombre"],
      categoria: row["categoria"],
      sabor_tipo: row["sabor_tipo"],
      precioCosto: parseFloat(row["precio"]) || 0,
      codigoBarras,
      stockInicial: parseInt(row["stock_inicial"]) || 0,
      errors,
    };
  });
};

export const importProducts = async (
  rows: any[],
  tenantId: string,
  ivaPorc: number,
  margenPorc: number,
  usuarioId?: string
) => {
  for (const row of rows) {
    if (row.errors.length > 0) continue;

    const precioFinal = row.precioCosto * (1 + ivaPorc / 100) * (1 + margenPorc / 100);

    let producto = await prisma.producto.findFirst({
      where: { nombre: row.nombre, tenantId },
    });

    if (!producto) {
      producto = await prisma.producto.create({
        data: {
          nombre: row.nombre,
          categoria: row.categoria,
          tenantId,
        },
      });
    }

    const varianteExiste = await prisma.variante.findFirst({
      where: { productoId: producto.id, sabor_tipo: row.sabor_tipo },
    });

    if (varianteExiste) {
      // Sumar stock_inicial como movimiento "importacion" en vez de saltear
      if (row.stockInicial > 0) {
        const stock = await prisma.stock.upsert({
          where: { varianteId: varianteExiste.id },
          update: { cantidad: { increment: row.stockInicial } },
          create: { varianteId: varianteExiste.id, cantidad: row.stockInicial },
        });
        await prisma.movimientoStock.create({
          data: {
            varianteId: varianteExiste.id,
            tipo: TipoMovimiento.importacion,
            cantidad: row.stockInicial,
            stockResultante: stock.cantidad,
            motivo: "Importación Excel",
            usuarioId,
          },
        });
      }
      continue;
    }

    let codigoFinal = row.codigoBarras;
    if (codigoFinal) {
      const dup = await prisma.variante.findFirst({
        where: { codigoBarras: codigoFinal, producto: { tenantId } },
      });
      if (dup) codigoFinal = null;
    }

    const variante = await prisma.variante.create({
      data: {
        productoId: producto.id,
        sabor_tipo: row.sabor_tipo,
        precio: precioFinal,
        precioCosto: row.precioCosto,
        codigoBarras: codigoFinal,
      },
    });

    const stock = await prisma.stock.create({
      data: {
        varianteId: variante.id,
        cantidad: row.stockInicial,
      },
    });

    if (row.stockInicial > 0) {
      await prisma.movimientoStock.create({
        data: {
          varianteId: variante.id,
          tipo: TipoMovimiento.importacion,
          cantidad: row.stockInicial,
          stockResultante: stock.cantidad,
          motivo: "Importación Excel",
          usuarioId,
        },
      });
    }
  }
};

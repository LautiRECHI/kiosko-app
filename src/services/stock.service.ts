import { Prisma, TipoMovimiento } from '@prisma/client';
import prisma from '../lib/prisma';

export interface ItemIngreso {
  varianteId: string;
  cantidad: number;
  costoUnitario?: number;
}

const unificarItems = (items: ItemIngreso[]): ItemIngreso[] => {
  const mapa = new Map<string, ItemIngreso>();
  for (const item of items) {
    const existente = mapa.get(item.varianteId);
    if (existente) {
      existente.cantidad += item.cantidad;
      if (item.costoUnitario !== undefined) existente.costoUnitario = item.costoUnitario;
    } else {
      mapa.set(item.varianteId, { ...item });
    }
  }
  return Array.from(mapa.values());
};

export const ingresarStock = async (
  tenantId: string,
  usuarioId: string,
  rawItems: ItemIngreso[]
) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Debe ingresar al menos un item');
  }
  for (const item of rawItems) {
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      throw new Error('La cantidad debe ser un entero mayor a 0');
    }
  }

  const items = unificarItems(rawItems);

  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.findUnique({
      where: { id: tenantId },
      select: { iva_porcentaje: true, margen_porcentaje: true },
    });
    if (!tenant) throw new Error('Tenant no encontrado');

    const resultados = [];

    for (const item of items) {
      const variante = await tx.variante.findFirst({
        where: { id: item.varianteId, producto: { tenantId } },
        include: { producto: { select: { nombre: true } } },
      });
      if (!variante) throw new Error(`Variante no encontrada: ${item.varianteId}`);

      let precioNuevo: number | undefined;
      if (item.costoUnitario !== undefined && item.costoUnitario !== variante.precioCosto) {
        precioNuevo =
          item.costoUnitario *
          (1 + tenant.iva_porcentaje / 100) *
          (1 + tenant.margen_porcentaje / 100);
        await tx.variante.update({
          where: { id: item.varianteId },
          data: { precio: precioNuevo, precioCosto: item.costoUnitario },
        });
      }

      const stockActualizado = await tx.stock.upsert({
        where: { varianteId: item.varianteId },
        update: { cantidad: { increment: item.cantidad } },
        create: { varianteId: item.varianteId, cantidad: item.cantidad },
      });

      await tx.movimientoStock.create({
        data: {
          varianteId: item.varianteId,
          tipo: TipoMovimiento.ingreso,
          cantidad: item.cantidad,
          stockResultante: stockActualizado.cantidad,
          costoUnitario: item.costoUnitario,
          usuarioId,
        },
      });

      resultados.push({
        varianteId: item.varianteId,
        nombre: variante.producto.nombre,
        sabor_tipo: variante.sabor_tipo,
        stockResultante: stockActualizado.cantidad,
        precioNuevo,
      });
    }

    return resultados;
  });
};

export const ajustarStock = async (
  tenantId: string,
  usuarioId: string,
  varianteId: string,
  cantidad: number,
  motivo: string
) => {
  if (!motivo || !motivo.trim()) {
    throw new Error('El motivo es obligatorio para los ajustes');
  }
  if (!Number.isInteger(cantidad) || cantidad === 0) {
    throw new Error('La cantidad debe ser un entero distinto de 0');
  }

  return prisma.$transaction(async (tx) => {
    const variante = await tx.variante.findFirst({
      where: { id: varianteId, producto: { tenantId } },
    });
    if (!variante) throw new Error('Variante no encontrada o no pertenece a este local');

    let stockActualizado;

    if (cantidad < 0) {
      const result = await tx.stock.updateMany({
        where: { varianteId, cantidad: { gte: -cantidad } },
        data: { cantidad: { increment: cantidad } },
      });
      if (result.count === 0) {
        throw new Error('Stock insuficiente para el ajuste negativo');
      }
      stockActualizado = await tx.stock.findUnique({ where: { varianteId } });
    } else {
      stockActualizado = await tx.stock.update({
        where: { varianteId },
        data: { cantidad: { increment: cantidad } },
      });
    }

    await tx.movimientoStock.create({
      data: {
        varianteId,
        tipo: TipoMovimiento.ajuste,
        cantidad,
        stockResultante: stockActualizado!.cantidad,
        motivo: motivo.trim(),
        usuarioId,
      },
    });

    return stockActualizado;
  });
};

export const getMovimientos = async (
  tenantId: string,
  filtros: {
    varianteId?: string;
    tipo?: string;
    desde?: string;
    hasta?: string;
    pagina?: number;
  }
) => {
  const pagina = Math.max(1, filtros.pagina ?? 1);
  const porPagina = 50;

  const where: Prisma.MovimientoStockWhereInput = {
    variante: { producto: { tenantId } },
  };
  if (filtros.varianteId) where.varianteId = filtros.varianteId;
  if (filtros.tipo) where.tipo = filtros.tipo as TipoMovimiento;
  if (filtros.desde || filtros.hasta) {
    where.createdAt = {
      ...(filtros.desde ? { gte: new Date(filtros.desde) } : {}),
      ...(filtros.hasta ? { lte: new Date(filtros.hasta) } : {}),
    };
  }

  const [movimientos, total] = await prisma.$transaction([
    prisma.movimientoStock.findMany({
      where,
      include: {
        variante: { select: { sabor_tipo: true, producto: { select: { nombre: true } } } },
        usuario: { select: { nombre: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
    prisma.movimientoStock.count({ where }),
  ]);

  return {
    movimientos,
    total,
    pagina,
    porPagina,
    totalPaginas: Math.ceil(total / porPagina),
  };
};

export const buscarVariantes = async (tenantId: string, q?: string) => {
  if (!q || q.trim().length < 1) return [];
  const busqueda = q.trim();

  return prisma.variante.findMany({
    where: {
      producto: { tenantId, activo: true },
      OR: [
        { producto: { nombre: { contains: busqueda, mode: 'insensitive' } } },
        { sabor_tipo: { contains: busqueda, mode: 'insensitive' } },
        { codigoBarras: busqueda },
      ],
    },
    include: {
      producto: { select: { nombre: true, categoria: true } },
      stock: { select: { cantidad: true } },
    },
    take: 20,
  });
};

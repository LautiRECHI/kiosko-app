import { TipoMovimiento } from '@prisma/client';
import prisma from '../lib/prisma';

export class VentaError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 409 = 400,
    public readonly data?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'VentaError';
  }
}

export interface ItemPedido {
  varianteId: string;
  cantidad: number;
}

export interface PagoPedido {
  metodo: string;
  monto: number;
}

export const crearVenta = (
  kioscoId: string,
  tenantId: string,
  items: ItemPedido[],
  pago: PagoPedido,
  clienteId?: string,
  usuarioId?: string
) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new VentaError('La venta debe tener al menos un item');
  }
  for (const item of items) {
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      throw new VentaError('La cantidad de cada item debe ser un entero mayor a 0');
    }
  }

  return prisma.$transaction(async (tx) => {
    // 1. Fetch variantes: verificar que pertenecen al tenant y producto activo
    const variantes = await tx.variante.findMany({
      where: {
        id: { in: items.map((i) => i.varianteId) },
        producto: { tenantId, activo: true },
      },
      include: {
        producto: { select: { nombre: true } },
        stock: { select: { cantidad: true } },
      },
    });

    const varianteMap = new Map(variantes.map((v) => [v.id, v]));
    for (const item of items) {
      if (!varianteMap.has(item.varianteId)) {
        throw new VentaError('Uno o más productos no existen, están inactivos o no pertenecen a este local');
      }
    }

    // 2. Verificar stock (pre-check con mensaje amigable)
    for (const item of items) {
      const v = varianteMap.get(item.varianteId)!;
      const stockActual = v.stock?.cantidad ?? 0;
      if (stockActual < item.cantidad) {
        throw new VentaError(
          `Stock insuficiente: ${v.producto.nombre} ${v.sabor_tipo} (quedan ${stockActual})`
        );
      }
    }

    // 3. Calcular total desde precios de la base
    const total = items.reduce((acc, i) => {
      return acc + varianteMap.get(i.varianteId)!.precio * i.cantidad;
    }, 0);

    // 4. Validar que el pago coincida; si difiere por cambio de precio → 409
    if (Math.abs(pago.monto - total) > 0.01) {
      const preciosActuales = items.map((i) => {
        const v = varianteMap.get(i.varianteId)!;
        return { varianteId: i.varianteId, nombre: `${v.producto.nombre} ${v.sabor_tipo}`, precio: v.precio };
      });
      throw new VentaError('Los precios cambiaron, revisá el total', 409, {
        totalActual: total,
        preciosActuales,
      });
    }

    // 5. Validar que el cliente sea del mismo tenant
    if (clienteId) {
      const cliente = await tx.cliente.findUnique({ where: { id: clienteId } });
      if (!cliente || cliente.tenantId !== tenantId) {
        throw new VentaError('El cliente no pertenece a este local');
      }
    }

    // 6. Crear venta con precios de la base
    const venta = await tx.venta.create({
      data: {
        kioscoId,
        clienteId,
        usuarioId,
        total,
        items: {
          create: items.map((i) => ({
            varianteId: i.varianteId,
            cantidad: i.cantidad,
            precioUnitario: varianteMap.get(i.varianteId)!.precio,
          })),
        },
        pagos: {
          create: { metodo: pago.metodo, monto: pago.monto },
        },
      },
      include: {
        items: {
          include: {
            variante: {
              select: { sabor_tipo: true, producto: { select: { nombre: true } } },
            },
          },
        },
        pagos: true,
      },
    });

    // 7. Descuento de stock condicional (protección contra ventas simultáneas)
    for (const item of items) {
      const result = await tx.stock.updateMany({
        where: { varianteId: item.varianteId, cantidad: { gte: item.cantidad } },
        data: { cantidad: { decrement: item.cantidad } },
      });
      if (result.count === 0) {
        const v = varianteMap.get(item.varianteId)!;
        throw new VentaError(
          `Stock insuficiente: ${v.producto.nombre} ${v.sabor_tipo} (modificado concurrentemente)`
        );
      }

      const stockTrasVenta = await tx.stock.findUnique({ where: { varianteId: item.varianteId } });
      await tx.movimientoStock.create({
        data: {
          varianteId: item.varianteId,
          tipo: TipoMovimiento.venta,
          cantidad: -item.cantidad,
          stockResultante: stockTrasVenta!.cantidad,
          usuarioId,
        },
      });
    }

    // 8. Cuenta corriente: saldo negativo = deuda del cliente
    if (pago.metodo === 'cuenta_corriente' && clienteId) {
      await tx.cliente.update({
        where: { id: clienteId },
        data: { saldoCuenta: { decrement: total } },
      });
    }

    return venta;
  });
};

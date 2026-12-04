import prisma from '../lib/prisma';

export const crearVenta = (
  kioscoId: string,
  items: { varianteId: string; cantidad: number; precioUnitario: number }[],
  pago: { metodo: string; monto: number },
  clienteId?: string,
  usuarioId?: string
) => {
  const total = items.reduce((acc, i) => acc + i.precioUnitario * i.cantidad, 0);

  return prisma.$transaction(async (tx) => {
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
            precioUnitario: i.precioUnitario,
          })),
        },
        pagos: {
          create: { metodo: pago.metodo, monto: pago.monto },
        },
      },
    });

    for (const item of items) {
      await tx.stock.updateMany({
        where: { varianteId: item.varianteId },
        data: { cantidad: { decrement: item.cantidad } },
      });
    }

    if (pago.metodo === 'cuenta_corriente' && clienteId) {
      await tx.cliente.update({
        where: { id: clienteId },
        data: { saldoCuenta: { decrement: total } },
      });
    }

    return venta;
  });
};

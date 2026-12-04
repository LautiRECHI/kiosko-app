import prisma from '../lib/prisma';

export const getAllProducts = (tenantId: string) =>
  prisma.producto.findMany({
    where: { activo: true, tenantId },
    include: {
      variantes: { include: { stock: true } },
    },
  });

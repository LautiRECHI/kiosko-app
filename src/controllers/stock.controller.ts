import { Request, Response } from 'express';
import prisma from '../lib/prisma';

export const getStock = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const stock = await prisma.stock.findMany({
      where: { variante: { producto: { tenantId } } },
      include: { variante: { include: { producto: true } } },
      orderBy: { cantidad: 'asc' },
    });
    res.json(stock);
  } catch {
    res.status(500).json({ error: 'Error al obtener stock' });
  }
};

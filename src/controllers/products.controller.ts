import { Request, Response } from 'express';
import { getAllProducts } from '../services/products.service';
import prisma from '../lib/prisma';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const products = await getAllProducts(req.usuario.tenantId!);
    res.json(products);
  } catch {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
};

export const updateVariante = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { precio } = req.body;
    const tenantId = req.usuario.tenantId!;

    const variante = await prisma.variante.findUnique({
      where: { id },
      include: { producto: { select: { tenantId: true } } },
    });
    if (!variante || variante.producto.tenantId !== tenantId) {
      res.status(404).json({ error: 'Variante no encontrada' });
      return;
    }

    const updated = await prisma.variante.update({ where: { id }, data: { precio } });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Error al actualizar variante' });
  }
};

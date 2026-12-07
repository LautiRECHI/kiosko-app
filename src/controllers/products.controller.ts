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
    const { precio, codigoBarras } = req.body;
    const tenantId = req.usuario.tenantId!;

    const variante = await prisma.variante.findUnique({
      where: { id },
      include: { producto: { select: { tenantId: true } } },
    });
    if (!variante || variante.producto.tenantId !== tenantId) {
      res.status(404).json({ error: 'Variante no encontrada' });
      return;
    }

    if (codigoBarras) {
      const dup = await prisma.variante.findFirst({
        where: { codigoBarras, producto: { tenantId }, NOT: { id } },
        include: { producto: { select: { nombre: true } } },
      });
      if (dup) {
        res.status(409).json({
          error: `El código ya está asignado a "${dup.producto.nombre} – ${dup.sabor_tipo}"`,
        });
        return;
      }
    }

    const data: Record<string, unknown> = {};
    if (precio !== undefined) data.precio = precio;
    if (codigoBarras !== undefined) data.codigoBarras = codigoBarras || null;

    const updated = await prisma.variante.update({ where: { id }, data });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Error al actualizar variante' });
  }
};

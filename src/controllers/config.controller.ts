import { Request, Response } from 'express';
import prisma from '../lib/prisma';

export const getConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.usuario.tenantId! },
    });
    res.json(tenant);
  } catch {
    res.status(500).json({ error: 'Error al obtener configuracion' });
  }
};

export const updateConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const { iva_porcentaje, margen_porcentaje, cbu, alias, nombre } = req.body;
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: { iva_porcentaje, margen_porcentaje, cbu, alias, nombre },
    });
    res.json(tenant);
  } catch {
    res.status(500).json({ error: 'Error al actualizar configuracion' });
  }
};

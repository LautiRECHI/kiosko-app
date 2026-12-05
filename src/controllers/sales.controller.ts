import { Request, Response } from 'express';
import { crearVenta, VentaError } from '../services/sales.service';
import prisma from '../lib/prisma';

export const getSales = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const kioscos = await prisma.kiosco.findMany({
      where: { tenantId },
      select: { id: true },
    });
    const kioscoIds = kioscos.map((k) => k.id);
    const ventas = await prisma.venta.findMany({
      where: { kioscoId: { in: kioscoIds } },
      include: {
        items: { include: { variante: { include: { producto: true } } } },
        pagos: true,
        usuario: { select: { nombre: true, usuario: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(ventas);
  } catch {
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
};

export const postSale = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const usuarioId = req.usuario.usuarioId;
    const { items, pago, clienteId } = req.body;

    const kiosco = await prisma.kiosco.findFirst({ where: { tenantId } });
    if (!kiosco) {
      res.status(404).json({ error: 'Kiosco no encontrado' });
      return;
    }

    const venta = await crearVenta(kiosco.id, tenantId, items, pago, clienteId, usuarioId);
    res.json(venta);
  } catch (err) {
    if (err instanceof VentaError) {
      const body: Record<string, unknown> = { error: err.message };
      if (err.data) Object.assign(body, err.data);
      res.status(err.status).json(body);
      return;
    }
    console.error('[postSale]', err);
    res.status(500).json({ error: 'Error al crear la venta' });
  }
};

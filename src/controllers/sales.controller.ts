import { Request, Response } from 'express';
import { crearVenta, VentaError } from '../services/sales.service';
import { rangoDiaArgentina } from '../utils/fechas';
import prisma from '../lib/prisma';

export const getSales = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const empleadoId = req.query.empleadoId as string | undefined;
    const desde = req.query.desde as string | undefined;
    const hasta = req.query.hasta as string | undefined;
    const pagina = Math.max(1, parseInt(req.query.pagina as string) || 1);

    const kioscos = await prisma.kiosco.findMany({
      where: { tenantId },
      select: { id: true },
    });
    const kioscoIds = kioscos.map((k) => k.id);

    if (empleadoId) {
      const emp = await prisma.usuario.findFirst({ where: { id: empleadoId, tenantId } });
      if (!emp) {
        res.status(400).json({ error: 'Empleado no encontrado' });
        return;
      }
    }

    const fechaFilter = rangoDiaArgentina(desde, hasta);

    const where = {
      kioscoId: { in: kioscoIds },
      ...(empleadoId && { usuarioId: empleadoId }),
      ...(Object.keys(fechaFilter).length > 0 && { createdAt: fechaFilter }),
    };

    const [aggregate, pagoStats, ventas] = await Promise.all([
      prisma.venta.aggregate({ _count: true, _sum: { total: true }, where }),
      prisma.pago.groupBy({ by: ['metodo'], _sum: { monto: true }, where: { venta: where } }),
      prisma.venta.findMany({
        where,
        include: {
          items: { include: { variante: { include: { producto: true } } } },
          pagos: true,
          usuario: { select: { nombre: true, usuario: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pagina - 1) * 50,
        take: 50,
      }),
    ]);

    res.json({
      ventas,
      resumen: {
        cantidadVentas: aggregate._count,
        totalMonto: aggregate._sum.total ?? 0,
        porMetodo: Object.fromEntries(pagoStats.map((p) => [p.metodo, p._sum.monto ?? 0])),
      },
      pagina,
      totalPaginas: Math.max(1, Math.ceil(aggregate._count / 50)),
    });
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

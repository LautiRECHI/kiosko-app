import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import {
  ingresarStock,
  ajustarStock,
  getMovimientos,
  buscarVariantes,
} from '../services/stock.service';

const strParam = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : undefined;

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

export const getBuscarVariantes = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const q = strParam(req.query.q);
    const variantes = await buscarVariantes(tenantId, q);
    res.json(variantes);
  } catch {
    res.status(500).json({ error: 'Error al buscar variantes' });
  }
};

export const postIngreso = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const usuarioId = req.usuario.usuarioId;
    const { items } = req.body;
    const resultados = await ingresarStock(tenantId, usuarioId, items);
    res.json(resultados);
  } catch (err) {
    const mensaje = err instanceof Error ? err.message : 'Error al ingresar stock';
    res.status(400).json({ error: mensaje });
  }
};

export const postAjuste = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const usuarioId = req.usuario.usuarioId;
    const { varianteId, cantidad, motivo } = req.body;
    const resultado = await ajustarStock(tenantId, usuarioId, varianteId, cantidad, motivo);
    res.json(resultado);
  } catch (err) {
    const mensaje = err instanceof Error ? err.message : 'Error al ajustar stock';
    res.status(400).json({ error: mensaje });
  }
};

export const getMovimientosList = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const varianteId = strParam(req.query.varianteId);
    const tipo = strParam(req.query.tipo);
    const desde = strParam(req.query.desde);
    const hasta = strParam(req.query.hasta);
    const paginaStr = strParam(req.query.pagina);
    const resultado = await getMovimientos(tenantId, {
      varianteId,
      tipo,
      desde,
      hasta,
      pagina: paginaStr ? parseInt(paginaStr) : undefined,
    });
    res.json(resultado);
  } catch {
    res.status(500).json({ error: 'Error al obtener movimientos' });
  }
};

export const getVarianteMovimientos = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const varianteId = strParam(req.params.varianteId);
    const tipo = strParam(req.query.tipo);
    const desde = strParam(req.query.desde);
    const hasta = strParam(req.query.hasta);
    const paginaStr = strParam(req.query.pagina);
    const resultado = await getMovimientos(tenantId, {
      varianteId,
      tipo,
      desde,
      hasta,
      pagina: paginaStr ? parseInt(paginaStr) : undefined,
    });
    res.json(resultado);
  } catch {
    res.status(500).json({ error: 'Error al obtener movimientos de variante' });
  }
};

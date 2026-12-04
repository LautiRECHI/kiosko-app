import { Request, Response } from 'express';
import prisma from '../lib/prisma';

export const getClients = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const clientes = await prisma.cliente.findMany({
      where: { tenantId },
      orderBy: { nombre: 'asc' },
    });
    res.json(clientes);
  } catch {
    res.status(500).json({ error: 'Error al obtener clientes' });
  }
};

export const postClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const { nombre, telefono } = req.body;
    const cliente = await prisma.cliente.create({
      data: { tenantId, nombre, telefono },
    });
    res.json(cliente);
  } catch {
    res.status(500).json({ error: 'Error al crear cliente' });
  }
};

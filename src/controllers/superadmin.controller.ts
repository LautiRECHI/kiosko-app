import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Rol } from '@prisma/client';
import prisma from '../lib/prisma';

export const getTenants = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        kioscos: { select: { id: true } },
        _count: { select: { productos: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(tenants);
  } catch {
    res.status(500).json({ error: 'Error al obtener clientes' });
  }
};

export const createTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nombre, emailAdmin, passwordAdmin, plan, suscripcion_vence } = req.body;
    if (!nombre || !emailAdmin || !passwordAdmin) {
      res.status(400).json({ error: 'nombre, emailAdmin y passwordAdmin son requeridos' });
      return;
    }

    const hash = await bcrypt.hash(passwordAdmin, 10);

    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          nombre,
          plan: plan ?? 'basic',
          suscripcion_vence: suscripcion_vence ? new Date(suscripcion_vence) : null,
        },
      });
      await tx.kiosco.create({
        data: { nombre: 'Kiosco Principal', tenantId: tenant.id },
      });
      const admin = await tx.usuario.create({
        data: {
          nombre: `Admin de ${nombre}`,
          email: emailAdmin,
          passwordHash: hash,
          rol: Rol.admin,
          tenantId: tenant.id,
        },
      });
      return { tenant, adminEmail: admin.email };
    });

    res.status(201).json(result);
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Ya existe un usuario con ese email' });
      return;
    }
    res.status(500).json({ error: 'Error al crear cliente' });
  }
};

export const toggleTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) { res.status(404).json({ error: 'Cliente no encontrado' }); return; }
    const updated = await prisma.tenant.update({ where: { id }, data: { activo: !tenant.activo } });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Error al actualizar cliente' });
  }
};

export const updateTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { nombre, plan, suscripcion_vence } = req.body;
    const data: Record<string, unknown> = {};
    if (nombre !== undefined) data.nombre = nombre;
    if (plan !== undefined) data.plan = plan;
    if (suscripcion_vence !== undefined) data.suscripcion_vence = new Date(suscripcion_vence);
    const tenant = await prisma.tenant.update({ where: { id }, data });
    res.json(tenant);
  } catch {
    res.status(500).json({ error: 'Error al actualizar cliente' });
  }
};

export const deleteTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    await prisma.tenant.delete({ where: { id } });
    res.json({ mensaje: 'Cliente eliminado' });
  } catch {
    res.status(500).json({ error: 'Error al eliminar cliente' });
  }
};

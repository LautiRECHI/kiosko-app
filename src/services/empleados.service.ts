import bcrypt from 'bcryptjs';
import { Rol } from '@prisma/client';
import prisma from '../lib/prisma';

export const listarEmpleados = (tenantId: string) =>
  prisma.usuario.findMany({
    where: { tenantId, rol: Rol.empleado },
    select: { id: true, nombre: true, usuario: true, activo: true, createdAt: true },
    orderBy: { nombre: 'asc' },
  });

function validarPin(pin: string): void {
  if (!/^\d{4,6}$/.test(pin)) {
    throw { status: 400, error: 'El PIN debe tener entre 4 y 6 dígitos numéricos' };
  }
}

export const crearEmpleado = async (
  tenantId: string,
  data: { nombre: string; usuario: string; pin: string }
) => {
  validarPin(data.pin);
  const hash = await bcrypt.hash(data.pin, 10);

  try {
    return await prisma.usuario.create({
      data: {
        nombre: data.nombre,
        usuario: data.usuario.toLowerCase(),
        passwordHash: hash,
        rol: Rol.empleado,
        tenantId,
      },
      select: { id: true, nombre: true, usuario: true, activo: true, createdAt: true },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { nombre: true },
      });
      const sufijo = (tenant?.nombre ?? 'local').toLowerCase().replace(/\s+/g, '');
      throw {
        status: 409,
        error: `El usuario '${data.usuario}' ya existe en el sistema. Probá con '${data.usuario}.${sufijo}'`,
      };
    }
    throw err;
  }
};

export const editarEmpleado = async (
  id: string,
  tenantId: string,
  data: { nombre?: string; pin?: string }
) => {
  const emp = await prisma.usuario.findFirst({ where: { id, tenantId, rol: Rol.empleado } });
  if (!emp) throw { status: 404, error: 'Empleado no encontrado' };

  const update: Record<string, unknown> = {};
  if (data.nombre) update.nombre = data.nombre;
  if (data.pin) {
    validarPin(data.pin);
    update.passwordHash = await bcrypt.hash(data.pin, 10);
  }

  return prisma.usuario.update({
    where: { id },
    data: update,
    select: { id: true, nombre: true, usuario: true, activo: true },
  });
};

export const toggleEmpleado = async (id: string, tenantId: string) => {
  const emp = await prisma.usuario.findFirst({ where: { id, tenantId, rol: Rol.empleado } });
  if (!emp) throw { status: 404, error: 'Empleado no encontrado' };

  return prisma.usuario.update({
    where: { id },
    data: { activo: !emp.activo },
    select: { id: true, nombre: true, usuario: true, activo: true },
  });
};

export const resetearPin = async (id: string, tenantId: string, nuevoPIN: string) => {
  validarPin(nuevoPIN);
  const emp = await prisma.usuario.findFirst({ where: { id, tenantId, rol: Rol.empleado } });
  if (!emp) throw { status: 404, error: 'Empleado no encontrado' };

  const hash = await bcrypt.hash(nuevoPIN, 10);
  return prisma.usuario.update({
    where: { id },
    data: { passwordHash: hash },
    select: { id: true, nombre: true, usuario: true, activo: true },
  });
};

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET no está configurado en las variables de entorno');

export const verificarToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token requerido' });
    return;
  }

  const token = authHeader.slice(7);

  let payload: { usuarioId: string; tenantId: string | null; rol: 'superadmin' | 'admin' | 'empleado' };
  try {
    payload = jwt.verify(token, JWT_SECRET as string) as typeof payload;
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
    return;
  }

  const usuario = await prisma.usuario
    .findUnique({ where: { id: payload.usuarioId }, select: { activo: true } })
    .catch(() => null);

  if (!usuario || !usuario.activo) {
    res.status(401).json({ error: 'Usuario inactivo o no encontrado' });
    return;
  }

  req.usuario = payload;
  next();
};

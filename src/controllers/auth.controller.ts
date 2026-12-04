import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET no está configurado en las variables de entorno');

const MAX_INTENTOS_ID = 5;
const MAX_INTENTOS_IP = 20;
const BLOQUEO_MS = 15 * 60 * 1000;

interface IntentoInfo {
  count: number;
  bloqueadoHasta: Date | null;
}

const intentos = new Map<string, IntentoInfo>();

function getIntento(key: string): IntentoInfo {
  if (!intentos.has(key)) intentos.set(key, { count: 0, bloqueadoHasta: null });
  return intentos.get(key)!;
}

function estaBloqueado(key: string): boolean {
  const info = intentos.get(key);
  if (!info?.bloqueadoHasta) return false;
  if (new Date() > info.bloqueadoHasta) {
    intentos.delete(key);
    return false;
  }
  return true;
}

function minutosRestantes(key: string): number {
  const info = intentos.get(key);
  if (!info?.bloqueadoHasta) return 0;
  return Math.ceil((info.bloqueadoHasta.getTime() - Date.now()) / 60000);
}

function registrarFallo(key: string, maxIntentos: number): void {
  const info = getIntento(key);
  info.count++;
  if (info.count >= maxIntentos) {
    info.bloqueadoHasta = new Date(Date.now() + BLOQUEO_MS);
  }
}

function resetearIntentos(key: string): void {
  intentos.delete(key);
}

export const login = async (req: Request, res: Response): Promise<void> => {
  const { identificador, password } = req.body;

  if (!identificador || !password) {
    res.status(400).json({ error: 'identificador y password son requeridos' });
    return;
  }

  const ip = req.ip ?? 'unknown';
  const claveIp = `ip:${ip}`;
  const claveId = `id:${String(identificador).toLowerCase()}`;

  if (estaBloqueado(claveIp)) {
    res.status(429).json({ error: 'Demasiados intentos desde esta red.', minutosRestantes: minutosRestantes(claveIp) });
    return;
  }
  if (estaBloqueado(claveId)) {
    res.status(429).json({ error: 'Cuenta bloqueada temporalmente.', minutosRestantes: minutosRestantes(claveId) });
    return;
  }

  const esEmail = String(identificador).includes('@');
  const usuario = await prisma.usuario.findUnique({
    where: esEmail ? { email: identificador } : { usuario: identificador },
    include: {
      tenant: { select: { activo: true, suscripcion_vence: true } },
    },
  });

  if (!usuario) {
    registrarFallo(claveIp, MAX_INTENTOS_IP);
    registrarFallo(claveId, MAX_INTENTOS_ID);
    res.status(401).json({ error: 'Credenciales incorrectas' });
    return;
  }

  const passwordOk = await bcrypt.compare(password, usuario.passwordHash);
  if (!passwordOk) {
    registrarFallo(claveIp, MAX_INTENTOS_IP);
    registrarFallo(claveId, MAX_INTENTOS_ID);
    res.status(401).json({ error: 'Credenciales incorrectas' });
    return;
  }

  if (!usuario.activo) {
    res.status(403).json({ error: 'Usuario desactivado' });
    return;
  }

  if (usuario.tenant) {
    if (!usuario.tenant.activo) {
      res.status(403).json({ error: 'La cuenta del negocio está desactivada' });
      return;
    }
    if (usuario.tenant.suscripcion_vence && new Date() > usuario.tenant.suscripcion_vence) {
      res.status(403).json({ error: 'La suscripción del negocio ha vencido' });
      return;
    }
  }

  resetearIntentos(claveIp);
  resetearIntentos(claveId);

  const expiracion = usuario.rol === 'empleado' ? '12h' : '7d';
  const token = jwt.sign(
    { usuarioId: usuario.id, tenantId: usuario.tenantId, rol: usuario.rol },
    JWT_SECRET as string,
    { expiresIn: expiracion }
  );

  res.json({
    token,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      usuario: usuario.usuario,
      rol: usuario.rol,
      tenantId: usuario.tenantId,
    },
  });
};

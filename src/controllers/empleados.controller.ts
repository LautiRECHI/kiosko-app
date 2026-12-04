import { Request, Response } from 'express';
import * as svc from '../services/empleados.service';

function manejarError(res: Response, err: unknown): void {
  const e = err as any;
  if (e?.status) {
    res.status(e.status).json({ error: e.error });
  } else {
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export const listarEmpleados = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await svc.listarEmpleados(req.usuario.tenantId!));
  } catch (err) {
    manejarError(res, err);
  }
};

export const crearEmpleado = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nombre, usuario, pin } = req.body;
    if (!nombre || !usuario || !pin) {
      res.status(400).json({ error: 'nombre, usuario y pin son requeridos' });
      return;
    }
    const emp = await svc.crearEmpleado(req.usuario.tenantId!, { nombre, usuario, pin });
    res.status(201).json(emp);
  } catch (err) {
    manejarError(res, err);
  }
};

export const editarEmpleado = async (req: Request, res: Response): Promise<void> => {
  try {
    const emp = await svc.editarEmpleado(req.params.id as string, req.usuario.tenantId!, req.body);
    res.json(emp);
  } catch (err) {
    manejarError(res, err);
  }
};

export const toggleEmpleado = async (req: Request, res: Response): Promise<void> => {
  try {
    const emp = await svc.toggleEmpleado(req.params.id as string, req.usuario.tenantId!);
    res.json(emp);
  } catch (err) {
    manejarError(res, err);
  }
};

export const resetearPin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { pin } = req.body;
    if (!pin) { res.status(400).json({ error: 'pin es requerido' }); return; }
    const emp = await svc.resetearPin(req.params.id as string, req.usuario.tenantId!, pin);
    res.json(emp);
  } catch (err) {
    manejarError(res, err);
  }
};

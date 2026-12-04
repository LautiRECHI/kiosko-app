import { Request, Response, NextFunction } from 'express';

type Rol = 'superadmin' | 'admin' | 'empleado';

export const requireRol = (...roles: Rol[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!roles.includes(req.usuario.rol)) {
      res.status(403).json({ error: 'Acceso denegado' });
      return;
    }
    next();
  };
};

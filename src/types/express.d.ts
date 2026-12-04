declare global {
  namespace Express {
    interface Request {
      usuario: {
        usuarioId: string;
        tenantId: string | null;
        rol: 'superadmin' | 'admin' | 'empleado';
      };
    }
  }
}

export {};

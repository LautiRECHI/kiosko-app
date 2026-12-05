import { Request, Response } from 'express';
import { parseExcel, importProducts } from '../services/import.service';

export const previewImport = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No se subió ningún archivo' });
      return;
    }
    const rows = parseExcel(req.file.buffer);
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Error al procesar el archivo' });
  }
};

export const confirmImport = async (req: Request, res: Response): Promise<void> => {
  try {
    const tenantId = req.usuario.tenantId!;
    const usuarioId = req.usuario.usuarioId;
    const { rows, iva, margen } = req.body;
    await importProducts(rows, tenantId, iva ?? 21, margen ?? 35, usuarioId);
    res.json({ mensaje: 'Productos importados correctamente' });
  } catch {
    res.status(500).json({ error: 'Error al importar productos' });
  }
};

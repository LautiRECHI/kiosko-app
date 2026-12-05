import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import {
  getStock,
  getBuscarVariantes,
  postIngreso,
  postAjuste,
  getMovimientosList,
  getVarianteMovimientos,
} from '../controllers/stock.controller';

const router = Router();

// Rutas estáticas primero para evitar conflictos con /:varianteId
router.get('/buscar', requireRol('admin'), getBuscarVariantes);
router.get('/movimientos', requireRol('admin'), getMovimientosList);
router.post('/ingreso', requireRol('admin'), postIngreso);
router.post('/ajuste', requireRol('admin'), postAjuste);
router.get('/:varianteId/movimientos', requireRol('admin'), getVarianteMovimientos);
router.get('/', requireRol('admin'), getStock);

export default router;

import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import {
  listarEmpleados,
  crearEmpleado,
  editarEmpleado,
  toggleEmpleado,
  resetearPin,
} from '../controllers/empleados.controller';

const router = Router();
const soloAdmin = requireRol('admin');

router.get('/', soloAdmin, listarEmpleados);
router.post('/', soloAdmin, crearEmpleado);
router.put('/:id', soloAdmin, editarEmpleado);
router.put('/:id/toggle', soloAdmin, toggleEmpleado);
router.put('/:id/reset-pin', soloAdmin, resetearPin);

export default router;

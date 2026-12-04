import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import { getSales, postSale } from '../controllers/sales.controller';

const router = Router();

router.get('/', requireRol('admin'), getSales);
router.post('/', requireRol('admin', 'empleado'), postSale);

export default router;

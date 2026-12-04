import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import { getProducts, updateVariante } from '../controllers/products.controller';

const router = Router();

router.get('/', requireRol('admin', 'empleado'), getProducts);
router.put('/variante/:id', requireRol('admin'), updateVariante);

export default router;

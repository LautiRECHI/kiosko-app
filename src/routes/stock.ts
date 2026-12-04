import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import { getStock } from '../controllers/stock.controller';

const router = Router();

router.get('/', requireRol('admin'), getStock);

export default router;

import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import { getConfig, updateConfig } from '../controllers/config.controller';

const router = Router();

router.get('/', requireRol('admin', 'empleado'), getConfig);
router.put('/', requireRol('admin'), updateConfig);

export default router;

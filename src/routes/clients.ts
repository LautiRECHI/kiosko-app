import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import { getClients, postClient } from '../controllers/clients.controller';

const router = Router();

router.get('/', requireRol('admin', 'empleado'), getClients);
router.post('/', requireRol('admin', 'empleado'), postClient);

export default router;

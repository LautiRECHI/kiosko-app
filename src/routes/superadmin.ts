import { Router } from 'express';
import { requireRol } from '../middleware/roles';
import {
  getTenants,
  createTenant,
  toggleTenant,
  updateTenant,
  deleteTenant,
} from '../controllers/superadmin.controller';

const router = Router();
const soloSuperadmin = requireRol('superadmin');

router.get('/tenants', soloSuperadmin, getTenants);
router.post('/tenants', soloSuperadmin, createTenant);
router.put('/tenants/:id/toggle', soloSuperadmin, toggleTenant);
router.put('/tenants/:id', soloSuperadmin, updateTenant);
router.delete('/tenants/:id', soloSuperadmin, deleteTenant);

export default router;

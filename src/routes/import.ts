import { Router } from 'express';
import multer from 'multer';
import { requireRol } from '../middleware/roles';
import { previewImport, confirmImport } from '../controllers/import.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/preview', requireRol('admin'), upload.single('file'), previewImport);
router.post('/confirm', requireRol('admin'), confirmImport);

export default router;

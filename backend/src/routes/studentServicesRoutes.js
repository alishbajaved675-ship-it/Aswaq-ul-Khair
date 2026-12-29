import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as services from '../controllers/studentServicesController.js';

const router = Router();
router.use(authenticate);
router.get('/date-sheet', asyncHandler(services.listDateSheet));
router.get('/scholarships', asyncHandler(services.listScholarships));
router.get('/scholarship-programs', asyncHandler(services.listScholarshipPrograms));
router.post('/scholarships', asyncHandler(services.applyScholarship));
export default router;

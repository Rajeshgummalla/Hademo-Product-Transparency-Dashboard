import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authenticateJWT } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

// Apply auth to all analytics routes
router.use(authenticateJWT);

router.get('/:id', AnalyticsController.getProductAnalytics);
router.post(
  '/:id/recalculate', 
  requireRole(['super_admin', 'product_manager', 'compliance_officer']), 
  AnalyticsController.recalculateScore
);

export default router;

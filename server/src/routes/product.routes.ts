import { Router } from 'express';
import { ProductController } from '../controllers/product.controller';
import { authenticateJWT } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validation.middleware';
import { createProductSchema, updateProductSchema } from '../validators/product.validator';

const router = Router();

// Apply auth to all product routes
router.use(authenticateJWT);

router.get('/', ProductController.getAll);
router.get('/stats', ProductController.getStats);
router.get('/:id', ProductController.getById);
router.get('/:id/explain', ProductController.explainAnalysis);

// Protected mutation routes
router.post(
  '/bulk-generate',
  requireRole(['super_admin', 'product_manager']),
  ProductController.bulkGenerate
);

router.post(
  '/', 
  requireRole(['super_admin', 'product_manager']), 
  validateBody(createProductSchema), 
  ProductController.create
);

router.put(
  '/:id', 
  requireRole(['super_admin', 'product_manager', 'compliance_officer']), 
  validateBody(updateProductSchema), 
  ProductController.update
);

router.delete(
  '/:id', 
  requireRole(['super_admin']), 
  ProductController.delete
);

export default router;

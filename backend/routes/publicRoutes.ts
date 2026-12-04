import { Router } from 'express';
import { getPublicCategories } from '../controllers/categoryController.ts';
import {
  getPublicSolutionBySlug,
  getPublicSolutions,
} from '../controllers/solutionController.ts';
import { getDbEngine, getDbMode } from '../config/db.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    platform: 'NORYXEN',
    mode: getDbMode(),
    database: getDbEngine(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/solutions', getPublicSolutions);
router.get('/solutions/:slug', getPublicSolutionBySlug);
router.get('/categories', getPublicCategories);

export default router;

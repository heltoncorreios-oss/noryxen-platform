import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from '../controllers/categoryController.ts';
import {
  addVersionHistoryEntry,
  createInstallerRelease,
  deleteInstaller,
  updateInstaller,
} from '../controllers/installerController.ts';
import {
  createSolution,
  deleteSolution,
  getAdminSolutions,
  toggleSolutionPublish,
  updateSolution,
} from '../controllers/solutionController.ts';
import { requireAdmin } from '../middleware/auth.ts';

const router = Router();

router.use(requireAdmin);

// Solutions CRUD
router.get('/solutions', getAdminSolutions);
router.post('/solutions', createSolution);
router.put('/solutions/:id', updateSolution);
router.patch('/solutions/:id/publish', toggleSolutionPublish);
router.delete('/solutions/:id', deleteSolution);

// Categories CRUD
router.get('/categories', getAdminCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Installers & version history
router.post('/solutions/:id/installers', createInstallerRelease);
router.put('/installers/:installerId', updateInstaller);
router.delete('/installers/:installerId', deleteInstaller);
router.post('/solutions/:id/versions', addVersionHistoryEntry);

export default router;

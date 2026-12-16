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
  updateInstallerUrl,
  uploadApkRelease,
} from '../controllers/installerController.ts';
import {
  createSolution,
  deleteSolution,
  getAdminSolutions,
  toggleSolutionPublish,
  updateSolution,
  updateSolutionAccessUrl,
} from '../controllers/solutionController.ts';
import { requireAdmin } from '../middleware/auth.ts';

const router = Router();

router.use(requireAdmin);

// Solutions CRUD
router.get('/solutions', getAdminSolutions);
router.post('/solutions', createSolution);
router.put('/solutions/:id', updateSolution);
router.patch('/solutions/:id/access-url', updateSolutionAccessUrl);
router.patch('/solutions/:id/publish', toggleSolutionPublish);
router.delete('/solutions/:id', deleteSolution);

// Categories CRUD
router.get('/categories', getAdminCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Installers, APKs & version history
router.post('/solutions/:id/installers', createInstallerRelease);
router.post('/solutions/:id/apks/upload', uploadApkRelease);
router.put('/installers/:installerId', updateInstaller);
router.patch('/installers/:installerId/url', updateInstallerUrl);
router.delete('/installers/:installerId', deleteInstaller);
router.post('/solutions/:id/versions', addVersionHistoryEntry);

export default router;

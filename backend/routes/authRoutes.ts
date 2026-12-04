import { Router } from 'express';
import {
  changeAdminPassword,
  createAdmin,
  getAuthStatus,
  getCurrentAdmin,
  listAdmins,
  loginAdmin,
  setupInitialAdmin,
} from '../controllers/authController.ts';
import { requireAdmin } from '../middleware/auth.ts';

const router = Router();

router.get('/status', getAuthStatus);
router.post('/setup', setupInitialAdmin);
router.post('/login', loginAdmin);
router.get('/me', requireAdmin, getCurrentAdmin);
router.post('/change-password', requireAdmin, changeAdminPassword);
router.get('/admins', requireAdmin, listAdmins);
router.post('/admins', requireAdmin, createAdmin);

export default router;

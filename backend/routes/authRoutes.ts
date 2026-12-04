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
import { createRateLimiter } from '../middleware/rateLimit.ts';

const router = Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'Muitas tentativas de autenticação. Aguarde alguns minutos antes de tentar novamente.',
});

router.get('/status', getAuthStatus);
router.post('/setup', authRateLimiter, setupInitialAdmin);
router.post('/login', authRateLimiter, loginAdmin);
router.get('/me', requireAdmin, getCurrentAdmin);
router.post('/change-password', requireAdmin, changeAdminPassword);
router.get('/admins', requireAdmin, listAdmins);
router.post('/admins', requireAdmin, createAdmin);

export default router;

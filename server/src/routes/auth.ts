/**
 * 认证路由
 */
import Router from 'koa-router';
import { login } from '../controllers/authController';

const router = new Router({ prefix: '/api/auth' });

router.post('/login', login);

export default router;

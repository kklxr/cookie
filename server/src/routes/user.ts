/**
 * 用户路由
 */
import Router from 'koa-router';
import auth from '../middleware/auth';
import { getInfo, update } from '../controllers/userController';

const router = new Router({ prefix: '/api/user' });

router.use(auth);
router.get('/info', getInfo);
router.put('/update', update);

export default router;

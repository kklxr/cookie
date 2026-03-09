/**
 * 关系路由
 */
import Router from 'koa-router';
import auth from '../middleware/auth';
import { bind, getInfo, unbind } from '../controllers/relationshipController';

const router = new Router({ prefix: '/api/relationship' });

router.use(auth);
router.post('/bind', bind);
router.get('/info', getInfo);
router.delete('/unbind', unbind);

export default router;

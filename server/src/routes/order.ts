/**
 * 点菜订单路由
 */
import Router from 'koa-router';
import auth from '../middleware/auth';
import { create, today, history, remove, stats } from '../controllers/orderController';

const router = new Router({ prefix: '/api/orders' });

router.use(auth);
router.post('/', create);
router.get('/today', today);
router.get('/history', history);
router.get('/stats', stats);
router.delete('/:id', remove);

export default router;

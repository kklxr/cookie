/**
 * 菜品路由
 */
import Router from 'koa-router';
import auth from '../middleware/auth';
import { list, grouped, create, update, remove } from '../controllers/dishController';

const router = new Router({ prefix: '/api/dishes' });

router.use(auth);
router.get('/', list);
router.get('/grouped', grouped);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;

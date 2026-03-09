/**
 * 分类路由
 */
import Router from 'koa-router';
import auth from '../middleware/auth';
import { list, create, remove } from '../controllers/categoryController';

const router = new Router({ prefix: '/api/categories' });

router.use(auth);
router.get('/', list);
router.post('/', create);
router.delete('/:id', remove);

export default router;

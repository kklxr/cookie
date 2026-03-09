/**
 * 路由聚合
 * 注册所有 API 路由
 */
import Router from 'koa-router';
import authRoutes from './auth';
import userRoutes from './user';
import relationshipRoutes from './relationship';
import categoryRoutes from './category';
import dishRoutes from './dish';
import orderRoutes from './order';
import uploadRoutes from './upload';

const router = new Router();

router.use(authRoutes.routes(), authRoutes.allowedMethods());
router.use(userRoutes.routes(), userRoutes.allowedMethods());
router.use(relationshipRoutes.routes(), relationshipRoutes.allowedMethods());
router.use(categoryRoutes.routes(), categoryRoutes.allowedMethods());
router.use(dishRoutes.routes(), dishRoutes.allowedMethods());
router.use(orderRoutes.routes(), orderRoutes.allowedMethods());
router.use(uploadRoutes.routes(), uploadRoutes.allowedMethods());

export default router;

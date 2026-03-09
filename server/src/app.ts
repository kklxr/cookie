/**
 * Koa 应用入口
 * 三餐四季微信小程序后端服务
 */
import Koa from 'koa';
import koaBody from 'koa-body';
import cors from '@koa/cors';
import path from 'path';
import fs from 'fs';
import config from './config';
import routes from './routes';
import errorHandler from './middleware/errorHandler';
import logger from './middleware/logger';

const app = new Koa();

// 全局错误处理（最先注册）
app.use(errorHandler);

// 日志
app.use(logger);

// CORS
app.use(cors());

// 解析 JSON 和 form 请求体
app.use(koaBody({
  jsonLimit: '1mb',
  formLimit: '1mb'
}));

// 静态文件服务 - 处理 /uploads/ 路径
// koa-static 不支持路径前缀，这里手动处理 /uploads/* 请求
app.use(async (ctx, next) => {
  if (ctx.method === 'GET' && ctx.path.startsWith('/uploads/')) {
    const filePath = path.resolve(process.cwd(), ctx.path.slice(1));
    try {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        ctx.type = path.extname(filePath);
        ctx.set('Cache-Control', 'max-age=86400');
        ctx.body = fs.createReadStream(filePath);
        return;
      }
    } catch (_) {
      // 文件不存在，继续下一个中间件
    }
  }
  await next();
});

// 注册路由
app.use(routes.routes());
app.use(routes.allowedMethods());

// 启动服务
app.listen(config.port, () => {
  console.log(`[三餐四季] 服务已启动: http://localhost:${config.port}`);
  console.log(`[API] Base URL: http://localhost:${config.port}/api`);
});

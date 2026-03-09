/**
 * 请求日志中间件
 * 记录每个请求的方法、路径、耗时
 */
import { Context, Next } from 'koa';

export default async function loggerMiddleware(ctx: Context, next: Next) {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  console.log(`[${new Date().toISOString()}] ${ctx.method} ${ctx.path} - ${ms}ms`);
}

/**
 * 全局错误处理中间件
 * 捕获所有未处理的异常，返回统一格式的错误响应
 */
import { Context, Next } from 'koa';
import { error, Code } from '../utils/response';

export default async function errorHandler(ctx: Context, next: Next) {
  try {
    await next();
  } catch (err: any) {
    console.error('服务器错误:', err);

    // 根据错误类型返回不同状态码
    const code = err.code || Code.OPERATION_FAILED;
    const message = err.message || '服务器内部错误';

    error(ctx, code, message);
  }
}

/**
 * 扩展 Koa 类型定义
 * koa-body 会为 request 添加 body 属性
 */
import 'koa';

declare module 'koa' {
  interface Request {
    body?: any;
  }
}


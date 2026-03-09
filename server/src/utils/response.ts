/**
 * 统一响应格式工具
 * code: 0 成功, 1001 参数错误, 1002 未授权, 1003 不存在, 1004 操作失败, 1005 已绑定
 */
import { Context } from 'koa';

export const Code = {
  SUCCESS: 0,
  PARAM_ERROR: 1001,
  UNAUTHORIZED: 1002,
  NOT_FOUND: 1003,
  OPERATION_FAILED: 1004,
  ALREADY_BOUND: 1005
} as const;

/**
 * 成功响应
 */
export function success(ctx: Context, data: any = null, message = 'success') {
  ctx.body = {
    code: Code.SUCCESS,
    message,
    data
  };
}

/**
 * 错误响应
 */
export function error(ctx: Context, code: number, message: string, data: any = null) {
  ctx.body = {
    code,
    message,
    data
  };
}

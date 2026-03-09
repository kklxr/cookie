/**
 * JWT 认证中间件
 * 从 Authorization header 解析 token，验证后将用户信息挂载到 ctx.state.user
 */
import { Context, Next } from "koa";
import { verifyToken } from "../utils/token";
import { error, Code } from "../utils/response";

export default async function authMiddleware(ctx: Context, next: Next) {
  const authHeader = ctx.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return error(ctx, Code.UNAUTHORIZED, "未授权，请先登录");
  }

  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return error(ctx, Code.UNAUTHORIZED, "token 无效或已过期");
  }

  ctx.state.user = payload;
  await next();
}



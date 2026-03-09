/**
 * 文件上传控制器
 * 图片上传到 uploads/dishes/ 目录
 * multer 已配置 diskStorage，文件直接保存到目标目录，文件名格式: {timestamp}_{randomStr}.{ext}
 */
import { Context } from 'koa';
import path from 'path';
import { success, error, Code } from '../utils/response';

/**
 * 上传图片
 * POST /api/upload/image
 * multipart/form-data, 字段名: file
 * 返回: { url: "/uploads/dishes/xxx.jpg" }
 */
export async function uploadImage(ctx: Context) {
  const file = (ctx.request as any).file;
  if (!file) {
    return error(ctx, Code.PARAM_ERROR, '请选择要上传的图片');
  }

  // multer 已保存到 uploads/dishes/，文件名格式为 timestamp_randomStr.ext
  const filename = file.filename || path.basename(file.path);
  const url = `/uploads/dishes/${filename}`;
  success(ctx, { url });
}

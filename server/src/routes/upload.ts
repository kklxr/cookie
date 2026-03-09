/**
 * 文件上传路由
 */
import Router from 'koa-router';
import multer from '@koa/multer';
import path from 'path';
import fs from 'fs';
import auth from '../middleware/auth';
import { uploadImage } from '../controllers/uploadController';
import config from '../config';

/** 生成随机字符串 */
function randomStr(len = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return s;
}

// 确保上传目录存在
const dishesDir = path.resolve(config.upload.dir, 'dishes');
if (!fs.existsSync(dishesDir)) {
  fs.mkdirSync(dishesDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req: any, _file: any, cb: any) => cb(null, dishesDir),
  filename: (_req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const filename = `${Date.now()}_${randomStr(8)}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxSize },
  fileFilter: (_req: any, file: any, cb: any) => {
    if (config.upload.allowTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 jpeg、png、webp 格式'));
    }
  }
});

const router = new Router({ prefix: '/api/upload' });

router.use(auth);
router.post('/image', upload.single('file'), uploadImage);

export default router;

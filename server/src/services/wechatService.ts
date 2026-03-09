/**
 * 微信服务
 * 支持 code2Session 登录，开发阶段无 appId 时支持 mock openid
 */
import config from '../config';

interface Code2SessionResult {
  openid?: string;
  session_key?: string;
  errcode?: number;
  errmsg?: string;
}

/**
 * 通过微信 code 获取 openid
 * 开发模式：若未配置 appId/appSecret，允许传入 mock openid（通过 code 参数传递）
 */
export async function code2Session(code: string): Promise<{ openid: string } | null> {
  // 开发模式：无微信配置时，将 code 当作 mock openid 使用
  if (!config.wechat.appId || !config.wechat.appSecret) {
    if (code && code.length >= 6) {
      return { openid: code };
    }
    return null;
  }

  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${config.wechat.appId}&secret=${config.wechat.appSecret}&js_code=${code}&grant_type=authorization_code`;
  const res = await fetch(url);
  const data = (await res.json()) as Code2SessionResult;

  if (data.errcode && data.errcode !== 0) {
    console.error('微信 code2Session 失败:', data.errmsg);
    return null;
  }

  if (data.openid) {
    return { openid: data.openid };
  }
  return null;
}

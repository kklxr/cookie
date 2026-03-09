/**
 * 通知服务（空壳）
 * 预留用于消息推送等能力，当前仅打印日志
 */

/**
 * 发送通知（空实现）
 */
export function sendNotify(type: string, payload: any): void {
  console.log(`[NotifyService] type=${type}, payload=`, payload);
}

/**
 * 本地文件工具 - 三餐四季
 *
 * 用户拍照/选图得到的是「临时文件」，小程序重启后可能被清理，
 * 所以要用 FileSystemManager 把图片复制到小程序自己的用户目录，
 * 这样图片才能长期显示。
 */

/** 图片保存目录（小程序用户目录，卸载小程序才会清空） */
const IMAGE_DIR = `${wx.env.USER_DATA_PATH}/images`;

/** 懒获取文件系统管理器 */
function getFs(): ReturnType<typeof wx.getFileSystemManager> {
  return wx.getFileSystemManager();
}

/** 确保图片目录存在（不存在则递归创建） */
function ensureImageDir(): void {
  const fs = getFs();
  try {
    fs.accessSync(IMAGE_DIR);
  } catch (_) {
    try {
      fs.mkdirSync(IMAGE_DIR, true);
    } catch (e) {
      console.error('[file] 创建图片目录失败', e);
    }
  }
}

/**
 * 把临时图片保存为本地持久文件
 * @param tempFilePath chooseMedia / chooseAvatar 返回的临时路径
 * @param prefix 文件名前缀，便于区分用途（dish / avatar）
 * @returns 持久化后的文件路径；失败时退回临时路径，保证页面仍能预览
 */
export function saveLocalImage(tempFilePath: string, prefix = 'img'): string {
  if (!tempFilePath) return '';
  // 已经是持久化文件（比如编辑时没重新选图），不需要再复制
  if (tempFilePath.indexOf(wx.env.USER_DATA_PATH) === 0) return tempFilePath;

  try {
    const fs = getFs();
    ensureImageDir();
    const matched = /\.([a-zA-Z0-9]+)$/.exec(tempFilePath);
    const ext = matched ? matched[1] : 'jpg';
    const target = `${IMAGE_DIR}/${prefix}_${Date.now()}.${ext}`;
    fs.saveFileSync(tempFilePath, target);
    return target;
  } catch (e) {
    console.warn('[file] 图片保存失败，先用临时路径顶上', e);
    return tempFilePath;
  }
}

/**
 * 删除本地持久文件（只处理小程序用户目录下的文件，避免误删）
 */
export function removeLocalFile(filePath: string): void {
  if (!filePath || filePath.indexOf(wx.env.USER_DATA_PATH) !== 0) return;
  try {
    getFs().unlinkSync(filePath);
  } catch (e) {
    console.warn('[file] 删除文件失败', e);
  }
}

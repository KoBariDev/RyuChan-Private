import { tc } from '@/i18n/client'
import { toast } from 'sonner'
import { confirmDialog } from '../components/confirm-dialog'
import { readFileAsText } from '@/lib/file-utils'

/** 放弃未保存更改确认（三编辑页共用），返回 true 表示可以继续 */
export async function confirmDiscard(hasChanges: boolean): Promise<boolean> {
  if (!hasChanges) return true
  return confirmDialog({
    title: tc('common.discardTitle'),
    description: tc('common.discardDescription'),
    confirmText: tc('common.discard'),
    danger: true,
  })
}

/** 删除条目确认（三编辑页共用） */
export async function confirmDeleteItem(title: string): Promise<boolean> {
  return confirmDialog({
    title,
    description: tc('common.deleteItemDescription'),
    confirmText: tc('common.delete'),
    danger: true,
  })
}

/** 导入 GitHub App 私钥文件（三编辑页共用） */
export async function importPrivateKeyFile(
  file: File,
  setPrivateKey: (pem: string) => void,
): Promise<void> {
  const pem = await readFileAsText(file)
  setPrivateKey(pem)
  toast.success(tc('common.keyImportSuccess'))
}

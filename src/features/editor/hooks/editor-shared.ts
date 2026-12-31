import { toast } from 'sonner'
import { confirmDialog } from '../components/confirm-dialog'
import { readFileAsText } from '@/lib/file-utils'

/** 放弃未保存更改确认（三编辑页共用），返回 true 表示可以继续 */
export async function confirmDiscard(hasChanges: boolean): Promise<boolean> {
  if (!hasChanges) return true
  return confirmDialog({
    title: '放弃未保存的更改？',
    description: '所有修改将丢失。',
    confirmText: '放弃',
    danger: true,
  })
}

/** 删除条目确认（三编辑页共用） */
export async function confirmDeleteItem(title: string): Promise<boolean> {
  return confirmDialog({
    title,
    description: '保存后生效，未保存前点取消可恢复。',
    confirmText: '删除',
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
  toast.success('密钥导入成功')
}

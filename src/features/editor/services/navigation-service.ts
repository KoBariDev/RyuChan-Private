import { tc } from '@/i18n/client'
import {
  readTextFileFromRepo,
  toBase64Utf8,
  createBlob,
  createTree,
  createCommit,
  updateRef,
  getRef,
  getCommit,
  type TreeItem
} from '@/lib/github-client'
import { fileToBase64NoPrefix } from '@/lib/file-utils'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import yaml from 'js-yaml'
import { toast } from 'sonner'
import type { NavCategory } from '@/data/navData'

const NAV_FILE_PATH = 'src/data/navigation.yaml'

export async function loadNavigationFromGitHub(): Promise<NavCategory[]> {
  let token: string | undefined
  try {
    token = await getAuthToken()
  } catch {
    // try public access
  }
  const content = await readTextFileFromRepo(
    token,
    GITHUB_CONFIG.OWNER,
    GITHUB_CONFIG.REPO,
    NAV_FILE_PATH,
    GITHUB_CONFIG.BRANCH
  )
  if (!content) return []
  try {
    const data = yaml.load(content)
    if (Array.isArray(data)) return data as NavCategory[]
    return []
  } catch {
    return []
  }
}

type PendingAvatar = {
  catIndex: number
  itemIndex: number
  file: File
  previewUrl: string
}

export async function saveNavigationToGitHub(
  navData: NavCategory[],
  pendingAvatars?: PendingAvatar[]
): Promise<void> {
  const token = await getAuthToken()
  const toastId = toast.loading(tc('navEdit.savingNav'))

  try {
    const treeItems: TreeItem[] = []

    // Handle avatar image uploads
    if (pendingAvatars && pendingAvatars.length > 0) {
      let idx = 0
      for (const { catIndex, itemIndex, file } of pendingAvatars) {
        idx++
        const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
        const avatarPath = `public/images/nav/avatar-${catIndex}-${itemIndex}.${ext}`

        toast.loading(tc('common.uploadingAvatarProgress', { current: idx, total: pendingAvatars.length }), { id: toastId })

        const base64Content = await fileToBase64NoPrefix(file)
        const { sha: blobSha } = await createBlob(
          token,
          GITHUB_CONFIG.OWNER,
          GITHUB_CONFIG.REPO,
          base64Content,
          'base64'
        )

        treeItems.push({
          path: avatarPath,
          mode: '100644',
          type: 'blob',
          sha: blobSha
        })

        navData[catIndex].items[itemIndex].avatar = `/images/nav/avatar-${catIndex}-${itemIndex}.${ext}`
      }
    }

    // Serialize to YAML and create blob
    const yamlContent = yaml.dump(navData, { lineWidth: -1, noRefs: true })
    const base64Content = toBase64Utf8(yamlContent)

    toast.loading(tc('common.preparingFiles'), { id: toastId })
    const { sha: yamlBlobSha } = await createBlob(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      base64Content,
      'base64'
    )

    treeItems.push({
      path: NAV_FILE_PATH,
      mode: '100644',
      type: 'blob',
      sha: yamlBlobSha
    })

    toast.loading(tc('common.fetchingBranch'), { id: toastId })
    const refName = `heads/${GITHUB_CONFIG.BRANCH}`
    const ref = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName)
    const currentCommitSha = ref.sha

    const commit = await getCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, currentCommitSha)
    const baseTreeSha = commit.tree.sha

    toast.loading(tc('common.creatingTree'), { id: toastId })
    const { sha: newTreeSha } = await createTree(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      treeItems,
      baseTreeSha
    )

    toast.loading(tc('common.creatingCommit'), { id: toastId })
    const { sha: newCommitSha } = await createCommit(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      'chore(navigation): update navigation data',
      newTreeSha,
      [currentCommitSha]
    )

    toast.loading(tc('common.updatingBranch'), { id: toastId })
    await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName, newCommitSha)

    toast.success(tc('navEdit.savedNav'), {
      id: toastId,
      description: tc('common.pushedDescription')
    })
  } catch (error) {
    console.error(error)
    toast.error(tc('common.saveFailed'), {
      id: toastId,
      description: (error instanceof Error ? error.message : undefined) || tc('common.unknownErrorRetry')
    })
    throw error
  }
}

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
import type { ProjectItem } from '@/types/project'

const PROJECTS_FILE_PATH = 'src/data/projects.yaml'

export async function loadProjectsFromGitHub(): Promise<ProjectItem[]> {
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
    PROJECTS_FILE_PATH,
    GITHUB_CONFIG.BRANCH
  )
  if (!content) return []
  try {
    const data = yaml.load(content)
    if (Array.isArray(data)) return data as ProjectItem[]
    return []
  } catch {
    return []
  }
}

export async function saveProjectsToGitHub(
  projects: ProjectItem[],
  pendingAvatars?: Record<number, { file: File; previewUrl: string }>
): Promise<void> {
  const token = await getAuthToken()
  const toastId = toast.loading(tc('projects.savingProjects'))

  try {
    const treeItems: TreeItem[] = []

    // Handle avatar image uploads first
    if (pendingAvatars && Object.keys(pendingAvatars).length > 0) {
      for (const [indexStr, { file }] of Object.entries(pendingAvatars)) {
        const index = parseInt(indexStr)
        const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
        const avatarPath = `public/images/projects/avatar-${index}.${ext}`

        toast.loading(tc('common.uploadingAvatar', { index: index + 1 }), { id: toastId })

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

        // Update project avatar to the new path (strip public/ for Astro serving)
        projects[index].avatar = `/images/projects/avatar-${index}.${ext}`
      }
    }

    // Serialize projects to YAML and create blob
    const yamlContent = yaml.dump(projects, { lineWidth: -1, noRefs: true })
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
      path: PROJECTS_FILE_PATH,
      mode: '100644',
      type: 'blob',
      sha: yamlBlobSha
    })

    // Get current branch state
    toast.loading(tc('common.fetchingBranch'), { id: toastId })
    const refName = `heads/${GITHUB_CONFIG.BRANCH}`
    const ref = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName)
    const currentCommitSha = ref.sha

    const commit = await getCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, currentCommitSha)
    const baseTreeSha = commit.tree.sha

    // Create new tree
    toast.loading(tc('common.creatingTree'), { id: toastId })
    const { sha: newTreeSha } = await createTree(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      treeItems,
      baseTreeSha
    )

    // Create commit
    toast.loading(tc('common.creatingCommit'), { id: toastId })
    const { sha: newCommitSha } = await createCommit(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      'chore(projects): update projects data',
      newTreeSha,
      [currentCommitSha]
    )

    // Update branch ref
    toast.loading(tc('common.updatingBranch'), { id: toastId })
    await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName, newCommitSha)

    toast.success(tc('projects.savedProjects'), {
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

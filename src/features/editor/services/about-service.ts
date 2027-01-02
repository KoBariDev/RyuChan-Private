import { tc } from '@/i18n/client'
import { putFile } from '@/lib/github-client'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import { toBase64Utf8 } from '@/lib/github-client'
import { toast } from 'sonner'

const ABOUT_FILE_PATH = 'src/pages/about.astro'

export async function saveAboutCodeToGitHub(code: string): Promise<void> {
  const token = await getAuthToken()
  const toastId = toast.loading(tc('common.savingAbout'))

  try {
    const base64Content = toBase64Utf8(code)

    await putFile(
      token,
      GITHUB_CONFIG.OWNER,
      GITHUB_CONFIG.REPO,
      ABOUT_FILE_PATH,
      base64Content,
      'chore(about): update about page code',
      GITHUB_CONFIG.BRANCH,
    )

    toast.success(tc('common.saveSuccess'), {
      id: toastId,
      description: tc('common.aboutSavedDescription'),
    })
  } catch (error) {
    console.error(error)
    toast.error(tc('common.saveFailed'), {
      id: toastId,
      description: (error instanceof Error ? error.message : undefined) || tc('common.unknownError'),
    })
    throw error
  }
}
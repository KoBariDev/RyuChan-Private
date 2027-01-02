import { tc } from '@/i18n/client'
import { toast } from 'sonner'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import { createCommit, createTree, getRef, getCommit, listRepoFilesRecursive, listRepoDir, type TreeItem, updateRef } from '@/lib/github-client'

export async function deleteBlog(slug: string): Promise<void> {
	if (!slug) throw new Error(tc('common.slugRequired'))

	const token = await getAuthToken()
    const toastId = toast.loading(tc('common.initDelete'))

    try {
        toast.loading(tc('common.fetchingBranch'), { id: toastId })
        const refData = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`)
        const latestCommitSha = refData.sha

        // 获取当前提交对应的 tree SHA，作为创建 tree 的 base
        const commitData = await getCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, latestCommitSha)
        const baseTreeSha = commitData.tree.sha

        // 获取博客文件列表用于忽略大小写匹配
        toast.loading(tc('common.scanningBlogFiles'), { id: toastId })
        const blogFiles = await listRepoFilesRecursive(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'src/content/blog', GITHUB_CONFIG.BRANCH)

        // 在 public/images 下寻找名字匹配 slug 的目录 (忽略大小写)
        const imagesRootDir = await listRepoDir(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'public/images', GITHUB_CONFIG.BRANCH)

        const treeItems: TreeItem[] = []

        if (Array.isArray(imagesRootDir) && imagesRootDir.length > 0) {
            const targetDirItem = imagesRootDir.find((item: { name: string; type: string }) => item.name.toLowerCase() === slug.toLowerCase() && item.type === 'dir')
            if (targetDirItem) {
                const slugImages = await listRepoFilesRecursive(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, targetDirItem.path, GITHUB_CONFIG.BRANCH)
                for (const path of slugImages) {
                    treeItems.push({ path, mode: '100644', type: 'blob', sha: null })
                }
            }
        }

        // 在 blogFiles 中查找匹配的路径 (忽略大小写)
        const mdPath = `src/content/blog/${slug}.md`
        const mdxPath = `src/content/blog/${slug}.mdx`
        const foundMd = blogFiles.find(path => path.toLowerCase() === mdPath.toLowerCase())
        if (foundMd) {
            treeItems.push({ path: foundMd, mode: '100644', type: 'blob', sha: null })
        }
        const foundMdx = blogFiles.find(path => path.toLowerCase() === mdxPath.toLowerCase())
        if (foundMdx) {
            treeItems.push({ path: foundMdx, mode: '100644', type: 'blob', sha: null })
        }

        if (treeItems.length === 0) {
            toast.info(tc('common.noFileFoundToDelete'), { id: toastId })
            return
        }

        toast.loading(tc('common.creatingTree'), { id: toastId })
        const treeData = await createTree(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, treeItems, baseTreeSha)
        
        toast.loading(tc('common.creatingCommit'), { id: toastId })
        const newCommitData = await createCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `删除文章: ${slug}`, treeData.sha, [latestCommitSha])

        toast.loading(tc('common.updatingBranch'), { id: toastId })
        await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`, newCommitData.sha)

        toast.success(tc('common.deleteSuccess'), { id: toastId })
    } catch (error) {
        console.error(error)
        toast.error((error instanceof Error ? error.message : undefined) || tc('common.deleteFailed'), { id: toastId })
        throw error
    }
}

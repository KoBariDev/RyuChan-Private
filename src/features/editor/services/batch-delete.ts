import { tc } from '@/i18n/client'
import { toast } from 'sonner'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import { createCommit, createTree, getCommit, getRef, listRepoFilesRecursive, listRepoDir, type TreeItem, updateRef } from '@/lib/github-client'

export async function batchDeleteBlogs(slugs: string[]): Promise<void> {
	if (!slugs || slugs.length === 0) throw new Error(tc('common.slugsRequired'))

	const token = await getAuthToken()
    const toastId = toast.loading(tc('common.initDeleteOp'))

    try {
        toast.loading(tc('common.fetchingBranch'), { id: toastId })
        const refData = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`)
        const latestCommitSha = refData.sha
        
        // 获取当前提交的 Tree SHA
        const commitData = await getCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, latestCommitSha)
        const baseTreeSha = commitData.tree.sha

        // 获取博客目录文件列表，用于不区分大小写匹配
        toast.loading(tc('common.scanningBlogFiles'), { id: toastId })
        const blogFiles = await listRepoFilesRecursive(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'src/content/blog', GITHUB_CONFIG.BRANCH)
        
        // 获取图片根目录列表，用于查找对应的 slug 目录
        const imagesRootDir = await listRepoDir(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'public/images', GITHUB_CONFIG.BRANCH)

        const treeItems: TreeItem[] = []

        for (const slug of slugs) {
            toast.loading(tc('common.processingSlug', { slug }), { id: toastId })
            
            // 1. 处理图片
            // 在 public/images 下寻找名字匹配 slug 的目录 (忽略大小写)
            const targetDirItem = imagesRootDir.find((item: { name: string; type: string }) => item.name.toLowerCase() === slug.toLowerCase() && item.type === 'dir')
            
            if (targetDirItem) {
                // 如果找到了目录，递归列出该目录下的所有文件
                const slugImages = await listRepoFilesRecursive(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, targetDirItem.path, GITHUB_CONFIG.BRANCH)
                for (const path of slugImages) {
                    treeItems.push({
                        path,
                        mode: '100644',
                        type: 'blob',
                        sha: null // Delete
                    })
                }
            }
            
            // 2. 处理文章文件 (.md 或 .mdx)
            const mdPath = `src/content/blog/${slug}.md`
            const mdxPath = `src/content/blog/${slug}.mdx`
            
            // 在 blogFiles 中查找匹配的路径 (忽略大小写)
            const foundMd = blogFiles.find(path => path.toLowerCase() === mdPath.toLowerCase())
            if (foundMd) {
                treeItems.push({
                    path: foundMd,
                    mode: '100644',
                    type: 'blob',
                    sha: null
                })
            }

            const foundMdx = blogFiles.find(path => path.toLowerCase() === mdxPath.toLowerCase())
            if (foundMdx) {
                treeItems.push({
                    path: foundMdx,
                    mode: '100644',
                    type: 'blob',
                    sha: null
                })
            }
            
            if (!foundMd && !foundMdx) {
                console.warn(`未找到文章文件: ${slug}`)
            }
        }

        if (treeItems.length === 0) {
            toast.info(tc('common.noFilesToDelete'), { id: toastId })
            return
        }

        toast.loading(tc('common.creatingTree'), { id: toastId })
        const treeData = await createTree(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, treeItems, baseTreeSha)
        
        const message = slugs.length === 1 ? `删除文章: ${slugs[0]}` : `批量删除文章: ${slugs.length} 篇`
        toast.loading(tc('common.creatingCommit'), { id: toastId })
        const newCommitData = await createCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, message, treeData.sha, [latestCommitSha])

        toast.loading(tc('common.updatingBranch'), { id: toastId })
        await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`, newCommitData.sha)

        toast.success(tc('common.batchDeleteSuccess'), { id: toastId })
    } catch (error) {
        console.error(error)
        toast.error((error instanceof Error ? error.message : undefined) || tc('common.deleteFailed'), { id: toastId })
        throw error
    }
}

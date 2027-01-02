import { useCallback } from 'react'
import { readFileAsText } from '@/lib/file-utils'
import { toast } from 'sonner'
import { pushBlog } from '../services/push-blog'
import { deleteBlog } from '../services/delete-blog'
import { useWriteStore } from '../stores/write-store'
import { useAuthStore } from './use-auth'
import { tc } from '@/i18n/client'

export function usePublish() {
	const { loading, setLoading, form, cover, images, mode, originalSlug, originalFileFormat } = useWriteStore()
	const { isAuth, setPrivateKey } = useAuthStore()

	const onChoosePrivateKey = useCallback(
		async (file: File) => {
			const pem = await readFileAsText(file)
			setPrivateKey(pem)
		},
		[setPrivateKey]
	)

	const onPublish = useCallback(async () => {
		if (!form.title?.trim()) {
			toast.warning(tc('write.titleRequired'))
			return
		}
		if (!form.slug?.trim()) {
			toast.warning(tc('write.slugRequired'))
			return
		}

		try {
			setLoading(true)
			await pushBlog({
				form,
				cover,
				images,
				mode,
				originalSlug,
				originalFileFormat
			})
		} catch (err: any) {
			console.error(err)
			// error is already toasted in pushBlog
		} finally {
			setLoading(false)
		}
	}, [form, cover, images, mode, originalSlug, setLoading])

	const onDelete = useCallback(async () => {
		const targetSlug = originalSlug || form.slug
		if (!targetSlug) {
			toast.error(tc('write.slugMissingDelete'))
			return
		}
		try {
			setLoading(true)
			await deleteBlog(targetSlug)
			toast.success(tc('write.deleted'), {
				description: tc('write.deletedDesc')
			})
		} catch (err: any) {
			console.error(err)
			toast.error(tc('write.deleteFailed'), {
				description: err?.message
			})
		} finally {
			setLoading(false)
		}
	}, [form.slug, originalSlug, setLoading])

	return {
		isAuth,
		loading,
		onChoosePrivateKey,
		onPublish,
		onDelete
	}
}

import { tc } from '@/i18n/client'
import { useEffect } from 'react'
import { useWriteStore } from '../stores/write-store'
import { toast } from 'sonner'

export function useLoadBlog(slug?: string) {
	const { loadBlogForEdit, loading } = useWriteStore()

	useEffect(() => {
		if (slug) {
			loadBlogForEdit(slug).catch(err => {
				console.error('Failed to load blog:', err)
				toast.error(tc('common.loadBlogFailed'))
			})
		}
	}, [slug, loadBlogForEdit])

	return { loading }
}

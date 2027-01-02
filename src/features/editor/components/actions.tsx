import { motion } from 'motion/react'
import { confirmDialog } from './confirm-dialog'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useWriteStore } from '../stores/write-store'
import { usePreviewStore } from '../stores/preview-store'
import { usePublish } from '../hooks/use-publish'
import { tc } from '@/i18n/client'

export function WriteActions() {
	const { loading, mode, form, originalSlug, updateForm } = useWriteStore()
	const { openPreview } = usePreviewStore()
	const { isAuth, onChoosePrivateKey, onPublish, onDelete } = usePublish()
	const [saving] = useState(false)
	const keyInputRef = useRef<HTMLInputElement>(null)
	const mdInputRef = useRef<HTMLInputElement>(null)

	const handleImportOrPublish = async () => {
		if (!isAuth) {
			keyInputRef.current?.click()
		} else {
			const confirmMsg = mode === 'edit'
				? tc('write.confirmUpdate', { title: form.title })
				: tc('write.confirmPublish', { title: form.title })

			if (await confirmDialog({ title: confirmMsg, confirmText: tc('write.confirm') })) {
				onPublish()
			}
		}
	}

	const handleCancel = async () => {
		if (!(await confirmDialog({ title: tc('write.discardTitle'), description: tc('write.discardDesc'), confirmText: tc('write.discard'), danger: true }))) {
			return
		}
		if (mode === 'edit' && originalSlug) {
			window.location.href = `/blog/${originalSlug}`
		} else {
			window.location.href = '/'
		}
	}

	const buttonText = isAuth ? (mode === 'edit' ? tc('write.update') : tc('write.publish')) : tc('write.importKey')

	const handleDelete = async () => {
		if (!isAuth) {
			toast.info(tc('write.importKeyFirst'))
			return
		}
		const confirmMsg = form?.title ? tc('write.deleteConfirm', { title: form.title }) : tc('write.deleteCurrentConfirm')
		if (await confirmDialog({ title: confirmMsg, description: tc('write.deleteIrreversible'), confirmText: tc('config.remove'), danger: true })) {
			onDelete()
		}
	}

	const handleImportMd = () => {
		mdInputRef.current?.click()
	}

	const handleMdFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (!file) return

		if (form.md && !(await confirmDialog({ title: tc('write.importMdTitle'), description: tc('write.importMdDesc'), confirmText: tc('write.import'), danger: true }))) {
			if (e.currentTarget) e.currentTarget.value = ''
			return
		}

		try {
			const text = await file.text()
			updateForm({ md: text })
			toast.success(tc('write.importMdSuccess'))
		} catch (error) {
			toast.error(tc('write.importMdFailed'))
		} finally {
			if (e.currentTarget) e.currentTarget.value = ''
		}
	}

	return (
		<>

			<input
				ref={keyInputRef}
				type='file'
				accept='.pem'
				className='hidden'
				onChange={async e => {
					const f = e.target.files?.[0]
					if (f) await onChoosePrivateKey(f)
					if (e.currentTarget) e.currentTarget.value = ''
				}}
			/>
			<input ref={mdInputRef} type='file' accept='.md' className='hidden' onChange={handleMdFileChange} />

			<ul className='flex items-center gap-2 px-4 md:px-6 pt-1 pb-2 max-w-[1400px] mx-auto w-full'>
				<li className='mr-auto flex items-center gap-2 text-sm opacity-70 min-h-8'>
					{loading && (
						<>
							<span className='loading loading-spinner loading-sm text-primary' />
							<span>{tc('write.processing')}</span>
						</>
					)}
				</li>
				{mode === 'edit' && (
					<>
						<motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} className='flex items-center gap-2'>
							<div className='rounded-lg border border-primary/25 bg-primary/10 px-4 py-2 text-sm text-primary'>{tc('write.editMode')}</div>
						</motion.div>

						<motion.button
							initial={{ opacity: 0, scale: 0.6 }}
							animate={{ opacity: 1, scale: 1 }}
							whileHover={{ scale: 1.05 }}
							whileTap={{ scale: 0.95 }}
							className='btn btn-sm btn-error btn-outline rounded-xl'
							disabled={loading}
							onClick={handleDelete}>
							{tc('config.remove')}
						</motion.button>

						<motion.button
							whileHover={{ scale: 1.05 }}
							whileTap={{ scale: 0.95 }}
							onClick={handleCancel}
							disabled={saving}
							className='btn btn-sm btn-ghost rounded-xl'>
							{tc('write.cancel')}
						</motion.button>
					</>
				)}

				<motion.button
					initial={{ opacity: 0, scale: 0.6 }}
					animate={{ opacity: 1, scale: 1 }}
					whileHover={{ scale: 1.05 }}
					whileTap={{ scale: 0.95 }}
					className='btn btn-sm btn-ghost rounded-xl'
					disabled={loading}
					onClick={handleImportMd}>
					{tc('write.importMd')}
				</motion.button>
				<motion.button
					initial={{ opacity: 0, scale: 0.6 }}
					animate={{ opacity: 1, scale: 1 }}
					whileHover={{ scale: 1.05 }}
					whileTap={{ scale: 0.95 }}
					className='btn btn-sm btn-ghost rounded-xl'
					disabled={loading}
					onClick={openPreview}>
					{tc('write.preview')}
				</motion.button>
				<motion.button
					initial={{ opacity: 0, scale: 0.6 }}
					animate={{ opacity: 1, scale: 1 }}
					whileHover={{ scale: 1.05 }}
					whileTap={{ scale: 0.95 }}
					className='btn btn-sm btn-primary rounded-xl px-6 shadow-lg shadow-primary/20'
					disabled={loading}
					onClick={handleImportOrPublish}>
					{buttonText}
				</motion.button>
			</ul>
		</>
	)
}

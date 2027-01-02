'use client'
import { tc } from '@/i18n/client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { AppToaster } from './components/app-toaster'
import { toast } from 'sonner'
import { useAuthStore } from './hooks/use-auth'
import { saveAboutCodeToGitHub } from './services/about-service'
import { readFileAsText } from '@/lib/file-utils'
import { Icon } from '@iconify/react'

type Props = {
  initialCode: string
}

export default function AboutEditCode({ initialCode }: Props) {
  const { isAuth, setPrivateKey } = useAuthStore()
  const keyInputRef = useRef<HTMLInputElement>(null)

  const { prefix, suffix, innerContent } = useMemo(() => {
    const match = initialCode.match(/([\s\S]*?<Card[^>]*>\s*)([\s\S]*?)(\s*<\/Card>[\s\S]*)/)
    if (match) {
      return {
        prefix: match[1],
        innerContent: match[2],
        suffix: match[3]
      }
    }
    return { prefix: '', innerContent: initialCode, suffix: '' }
  }, [initialCode])

  const [code, setCode] = useState(innerContent)
  const [saving, setSaving] = useState(false)

  const handleImportKey = () => {
    keyInputRef.current?.click()
  }

  const onChoosePrivateKey = async (file: File) => {
    try {
      const pem = await readFileAsText(file)
      setPrivateKey(pem)
      toast.success(tc('common.keyImportSuccess'))
    } catch (e) {
      toast.error(tc('common.keyImportFailed'))
    }
  }

  const handleSave = async () => {
    if (!isAuth) {
      toast.error(tc('common.addKeyFirst'))
      return
    }
    try {
      setSaving(true)
      const finalCode = prefix ? `${prefix}\n${code}\n${suffix}` : code
      await saveAboutCodeToGitHub(finalCode)
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!isAuth) {
      toast.warning(tc('common.noPermissionWarning'))
    }
  }, [isAuth])

  return (
    <>
      <AppToaster />
      <input
        ref={keyInputRef}
        type="file"
        accept=".pem"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) await onChoosePrivateKey(f)
          if (e.currentTarget) e.currentTarget.value = ''
        }}
      />
      <div className="flex flex-col md:flex-row h-full w-full justify-center px-4 md:px-6 pt-6 pb-12">
        <div className="flex-1 max-w-4xl w-full mx-auto relative group bg-base-100 rounded-2xl shadow-lg p-6 md:p-10 border border-base-200">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-base-200/50">
            <div className="flex items-center">
              <span className="w-3 h-3 rounded-full bg-error"></span>
              <span className="w-3 h-3 rounded-full bg-warning"></span>
              <span className="w-3 h-3 rounded-full bg-success"></span>
              <span className="ml-2 font-mono text-xs font-semibold tracking-wider text-base-content/40 uppercase">ABOUT.ASTRO</span>
            </div>
            <div className="flex gap-2">
              {isAuth ? (
                <span className="btn btn-outline border-success/50 btn-sm rounded-xl text-success cursor-default flex gap-1.5 items-center">
                  <Icon icon="lucide:circle-check" className="w-4 h-4" />{tc('common.keyImportedFull')}
                </span>
              ) : (
                <button
                  onClick={handleImportKey}
                  className="btn btn-outline border-base-300 btn-sm rounded-xl hover:bg-base-200 hover:text-base-content"
                >
                  <Icon icon="lucide:key" className="w-4 h-4" />{tc('common.importKey')}
                </button>
              )}
              <a href="/about" className="btn btn-outline border-base-300 btn-sm rounded-xl hover:bg-base-200 hover:text-base-content">
                {tc('common.back')}
              </a>
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn btn-primary btn-sm rounded-xl font-medium px-6 shadow-lg shadow-primary/20"
              >
                {saving ? <span className="loading loading-spinner loading-xs" /> : tc('common.save')}
              </button>
            </div>
          </div>
          <div className="mb-6 text-base-content/50 text-sm flex items-start gap-2 bg-base-200/50 p-4 rounded-xl">
            <Icon icon="lucide:info" className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">{tc('common.aboutEditHint1')}<code>{tc('common.aboutEditExample')}</code>{tc('common.aboutEditHint2')}<code>&lt;div class="prose dark:prose-invert max-w-none"&gt;</code>{tc('common.aboutEditHint3')}</p>
          </div>
          <div className="bg-base-200/40 border border-base-200 rounded-xl p-4 md:p-6 transition-colors focus-within:border-primary/30 focus-within:bg-base-200/60 shadow-inner">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={tc('common.aboutEditPlaceholder')}
              className="w-full h-[650px] resize-none rounded-xl bg-transparent p-2 text-lg font-medium leading-relaxed focus:outline-none"
              spellCheck={false}
            />
          </div>
        </div>
      </div>
    </>
  )
}

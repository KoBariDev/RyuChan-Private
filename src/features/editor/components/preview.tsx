import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PublishForm } from '../types'
import Calendar from 'lucide-react/dist/esm/icons/calendar';
import Bookmark from 'lucide-react/dist/esm/icons/bookmark';
import BookOpen from 'lucide-react/dist/esm/icons/book-open';
import Folder from 'lucide-react/dist/esm/icons/folder';
import Tag from 'lucide-react/dist/esm/icons/tag';
import Info from 'lucide-react/dist/esm/icons/info';
import X from 'lucide-react/dist/esm/icons/x';
import Copy from 'lucide-react/dist/esm/icons/copy';
import Check from 'lucide-react/dist/esm/icons/check';
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

// Import styles
import 'katex/dist/katex.min.css'

type WritePreviewProps = {
	form: PublishForm
	coverPreviewUrl: string | null
	onClose: () => void
	slug?: string
}

/* 预览代码块与正文一致：无顶栏无行号，右上角浮动复制图标 */
function PreviewCodeBlock({ lang, codeText }: { lang: string; codeText: string }) {
    const [copied, setCopied] = useState(false)
    const [shown, setShown] = useState(false)
    return (
        <div
            className={`ryuchan-code-block relative rounded-2xl overflow-hidden my-5 border border-base-content/10 ${shown ? 'copy-show' : ''}`}
            onClick={(e) => {
                // 触屏无 hover：点代码块显示复制按钮（点按钮本身不拦截）
                if (!window.matchMedia('(hover: none)').matches) return
                if ((e.target as HTMLElement).closest('.ryuchan-code-copy-btn')) return
                if (window.getSelection()?.toString()) return
                setShown(true)
            }}
        >
            <button
                type="button"
                aria-label="Copy code"
                className={`ryuchan-code-copy-btn ${copied ? 'copy-success' : ''}`}
                onClick={async () => {
                    try {
                        await navigator.clipboard?.writeText(codeText)
                        setCopied(true)
                        setTimeout(() => { setCopied(false); setShown(false) }, 1000)
                    } catch { /* clipboard unavailable */ }
                }}
            >
                {copied ? <Check className="w-[18px] h-[18px] text-emerald-500" /> : <Copy className="w-[18px] h-[18px]" />}
            </button>
            <SyntaxHighlighter
                style={oneDark}
                language={{ astro: 'tsx', mdx: 'markdown', yaml: 'yaml', yml: 'yaml' }[lang] || lang}
                PreTag="div"
                customStyle={{ margin: 0, borderRadius: 0, background: '#07090f', padding: '1rem', lineHeight: 1.6 }}
            >
                {codeText}
            </SyntaxHighlighter>
        </div>
    )
}

export function WritePreview({ form, coverPreviewUrl, onClose }: WritePreviewProps) {
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    // 与正文一致：去掉 MDX import/组件标签后计字数
    const cleanMd = form.md
        .replace(/^import\s+.*$/gm, '')
        .replace(/<(Info|Success|Warning|Error|Collapse)(\s[^>]*)?>/g, '\n> **$1** ')
        .replace(/<\/(Info|Success|Warning|Error|Collapse)>/g, '\n')
    const wordCount = cleanMd.replace(/[#>*`\[\]()!|-]/g, '').replace(/\s/g, '').length
    const readTime = Math.max(1, Math.ceil(wordCount / 400)) + ' 分钟'

    const toc = [...cleanMd.matchAll(/^#{1,3}\s+(.+)$/gm)].map(m => m[1].trim())
    const dateText = form.date ? new Date(form.date).toLocaleDateString('zh-CN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : ''

    if (!mounted) return null

	return createPortal(
        <>
            <div className="fixed inset-0 z-[100] overflow-y-auto bg-base-200/90 backdrop-blur-sm">
                <div className="w-full max-w-[1200px] mx-auto relative animate-in fade-in zoom-in duration-300 py-12 px-4">
                    {/* MainCard Structure */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start"><div className="bg-base-100 rounded-3xl shadow-lg w-full overflow-hidden">
                        <div className="pt-10 px-4 md:px-8 text-center">
                            <h1 className="text-3xl md:text-4xl font-bold">{form.title}</h1>
                            <div className="mx-auto mt-4 h-0.5 w-16 bg-primary rounded-full" />
                            {form.summary && <p className="mt-4 opacity-70">“{form.summary}”</p>}
                        </div>

                        <div className="p-4 md:p-8">
                            {/* PostInfo */}
                            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mb-3 text-sm opacity-75">
                                <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-4 gap-y-1 sm:gap-y-2">
                                    {form.date && (
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4 flex-shrink-0" />
                                            <span className="truncate">{dateText}</span>
                                        </span>
                                    )}
                                    <span className="flex flex-wrap items-center gap-1">
                                        <Bookmark className="w-4 h-4 flex-shrink-0" />
                                        <span className="truncate">{form.categories?.[0] || "Blog"}</span>
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                    <div className="flex items-center gap-1">
                                        <BookOpen className="w-4 h-4 flex-shrink-0" />
                                        <span className="truncate">{wordCount} 字 · {readTime}</span>
                                    </div>
                                </div>
                            </div>

                            {/* PostFilter */}
                            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 pb-4 border-b border-base-content/10">
                                {form.categories?.map(cat => (
                                    <span key={cat} className="btn btn-xs bg-primary/5 hover:bg-primary text-primary hover:text-primary-content border-none hover:scale-110">
                                        <Folder className="w-4 h-4" />
                                        <span>{cat}</span>
                                    </span>
                                ))}
                                {form.tags?.map(tag => (
                                    <span key={tag} className="btn btn-xs bg-secondary/5 hover:bg-secondary text-secondary hover:text-secondary-content border-none hover:scale-110">
                                        <Tag className="w-4 h-4" />
                                        <span>{tag}</span>
                                    </span>
                                ))}
                            </div>

                            {/* Content */}
                            <div className="mt-8">
                                <article 
                                    id="content"
                                    className="prose prose-sm md:prose-base max-w-none prose-headings:scroll-mt-20 prose-h1:text-2xl md:prose-h1:text-3xl prose-h2:text-xl md:prose-h2:text-2xl prose-h3:text-lg md:prose-h3:text-xl prose-img:rounded-2xl prose-img:mx-auto prose-img:cursor-pointer"
                                >
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm, remarkMath]}
                                        rehypePlugins={[rehypeKatex]}
                                        components={{
                                            pre: ({children}: any) => <>{children}</>,
                                            code({node, inline, className, children, ...props}: any) {
                                                const match = /language-(\w+)/.exec(className || '')
                                                const codeText = String(children).replace(/\n$/, '')
                                                return !inline && match ? (
                                                    <PreviewCodeBlock lang={match[1]} codeText={codeText} />
                                                ) : (
                                                    <code className={className} {...props}>
                                                        {children}
                                                    </code>
                                                )
                                            },
                                            img: (props: any) => (
                                                <img {...props} className="rounded-xl shadow-lg mx-auto" loading="lazy" />
                                            )
                                        }}
                                    >
                                        {cleanMd}
                                    </ReactMarkdown>
                                </article>
                            </div>

                            {/* License / Footer */}
                            <div className="mt-12 pt-8 border-t border-base-content/10">
                                <div className="text-center text-sm opacity-60 italic">
                                    感谢阅读！
                                </div>
                            </div>
                        </div>
                    </div>
                    <aside className="hidden lg:flex flex-col gap-4 sticky top-6">
                        {coverPreviewUrl && (
                            <div className="bg-base-100 rounded-3xl shadow-lg p-3">
                                <img src={coverPreviewUrl} alt={form.title} className="w-full aspect-video object-cover rounded-2xl" />
                            </div>
                        )}
                        {toc.length > 0 && (
                            <div className="bg-base-100 rounded-3xl shadow-lg p-5">
                                <div className="font-bold mb-3">目录</div>
                                <ul className="space-y-2 text-sm opacity-80">
                                    {toc.map((t, i) => <li key={i}>{t}</li>)}
                                </ul>
                            </div>
                        )}
                    </aside>
                    </div>
                </div>
            </div>

            <motion.button
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className='fixed top-6 right-6 z-[110] btn btn-circle btn-neutral shadow-lg'
                onClick={onClose}>
                <X className="w-6 h-6" />
            </motion.button>
        </>,
        document.body
	)
}

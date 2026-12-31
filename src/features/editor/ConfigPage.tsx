import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { AppToaster } from './components/app-toaster'
import { CustomSelect } from './components/ui/custom-select'
import { SOCIAL_PRESETS, COMMENT_PROVIDERS } from './config/constants'
import { useConfigEditor } from './config/use-config-editor'
import { THEMES } from '@/lib/themes'
import dayjs from 'dayjs'
import 'dayjs/locale/zh'

/* ---------- 通用小组件：紧凑、白蓝、大圆角、语义色 ---------- */

const inputCls =
    'input input-sm input-bordered w-full rounded-xl bg-base-100 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all'

/** 右侧整卡内的分组：分隔线区分，不再单独浮卡 */
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
    return (
        <section className="border-t border-base-200 pt-5 first:border-t-0 first:pt-0">
            <div className="mb-3.5 flex items-baseline gap-2">
                <h3 className="text-sm font-bold">{title}</h3>
                {hint && <span className="text-xs text-base-content/45">{hint}</span>}
            </div>
            {children}
        </section>
    )
}

function Field({ label, hint, children, span }: { label: string; hint?: string; children: ReactNode; span?: boolean }) {
    return (
        <div className={`form-control w-full ${span ? 'sm:col-span-2' : ''}`}>
            <label className="label py-1">
                <span className="label-text text-xs font-medium text-base-content/70">{label}</span>
            </label>
            {children}
            {hint && <span className="mt-1 text-[11px] leading-snug text-base-content/45">{hint}</span>}
        </div>
    )
}

function TextField(props: {
    label: string; value: string; onChange: (v: string) => void
    placeholder?: string; hint?: string; span?: boolean; mono?: boolean
}) {
    return (
        <Field label={props.label} hint={props.hint} span={props.span}>
            <input
                type="text"
                className={`${inputCls} ${props.mono ? 'font-mono text-xs' : ''}`}
                placeholder={props.placeholder}
                value={props.value ?? ''}
                onChange={e => props.onChange(e.target.value)}
            />
        </Field>
    )
}

function NumField(props: {
    label: string; value: number | undefined; onChange: (v: number) => void
    hint?: string; step?: string; min?: number
}) {
    return (
        <Field label={props.label} hint={props.hint}>
            <input
                type="number" step={props.step} min={props.min}
                className={inputCls}
                value={props.value ?? ''}
                onChange={e => props.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
            />
        </Field>
    )
}

function SelectField(props: {
    label: string; value: string; onChange: (v: string) => void
    options: { value: string; label: string }[]; hint?: string; span?: boolean
}) {
    return (
        <Field label={props.label} hint={props.hint} span={props.span}>
            <CustomSelect value={props.value} onChange={props.onChange} options={props.options} className="w-full [&>button]:rounded-xl [&>button]:py-1.5" />
        </Field>
    )
}

function ToggleField(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; flush?: boolean; tall?: boolean }) {
    return (
        <div className={props.tall
            ? 'flex h-[3.5rem] w-full items-center justify-between gap-3 rounded-xl border border-base-200 bg-base-200/40 px-3.5'
            : `${props.flush ? '' : 'mt-[1.625rem]'} flex h-10 w-fit max-w-full items-center gap-3 self-start rounded-xl border border-base-200 bg-base-200/40 px-3.5`}>
            <div className="min-w-0">
                <div className="whitespace-nowrap text-xs font-medium text-base-content/80">{props.label}</div>
                {props.hint && <div className="truncate text-[11px] text-base-content/45">{props.hint}</div>}
            </div>
            <input type="checkbox" className="toggle toggle-sm toggle-primary shrink-0"
                checked={!!props.checked} onChange={e => props.onChange(e.target.checked)} />
        </div>
    )
}


/** 主题下拉：外观面板同款四色点 icon + 主题名 */
function ThemeSelectField(props: { label: string; value: string; onChange: (v: string) => void }) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
        document.addEventListener('mousedown', close)
        return () => document.removeEventListener('mousedown', close)
    }, [])
    const swatch = (name: string) => (
        <span className="theme-swatch" data-theme={name}>
            <i className="bg-primary" /><i className="bg-secondary" /><i className="bg-accent" /><i className="bg-neutral" />
        </span>
    )
    return (
        <Field label={props.label}>
            <div className="relative" ref={ref}>
                <button type="button" onClick={() => setOpen(!open)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border bg-base-100 px-3 py-1.5 text-sm transition-all ${open ? 'border-primary ring-2 ring-primary/20' : 'border-base-300 hover:border-primary'}`}>
                    {swatch(props.value)}
                    <span className="flex-1 truncate text-left">{props.value}</span>
                    <svg className={`h-4 w-4 opacity-50 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
                </button>
                {open && (
                    <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-base-200 bg-base-100 p-1.5 shadow-xl">
                        {THEMES.map(t => (
                            <button key={t.name} type="button"
                                onClick={() => { props.onChange(t.name); setOpen(false) }}
                                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${t.name === props.value ? 'bg-primary font-semibold text-primary-content' : 'hover:bg-base-200'}`}>
                                {swatch(t.name)}
                                <span className="flex-1 truncate">{t.name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </Field>
    )
}

/** 日期格式下拉：预设格式，选项显示今天日期的具体效果示例 */
const DATE_FORMAT_PRESETS = [
    'ddd MMM DD YYYY',
    'YYYY-MM-DD',
    'YYYY年MM月DD日',
    'YYYY/MM/DD',
    'MM/DD/YYYY',
    'DD MMM YYYY',
    'MMM DD, YYYY',
    'YYYY-MM-DD ddd',
]
function DateFormatField(props: { value: string; onChange: (v: string) => void }) {
    const today = dayjs().locale('zh')
    const formats = DATE_FORMAT_PRESETS.includes(props.value) || !props.value
        ? DATE_FORMAT_PRESETS
        : [props.value, ...DATE_FORMAT_PRESETS]
    const options = formats.map(f => ({
        value: f,
        label: `${today.format(f)}（${f}${f === props.value && !DATE_FORMAT_PRESETS.includes(f) ? '，当前自定义' : ''}）`,
    }))
    return <SelectField label="日期格式" value={props.value} onChange={props.onChange} options={options} />
}

/** 图片小卡：圆形/圆角缩略图 + 名称说明 + 更换按钮 + 路径 */
function ImageCard(props: {
    label: string; desc: string; value: string; fallback: string; round?: boolean
    onChange: (v: string) => void; onUpload: () => void; uploading?: boolean
}) {
    return (
        <div className="flex items-center gap-3.5 rounded-2xl border border-base-200 bg-base-200/40 p-3.5">
            <div className={`h-14 w-14 shrink-0 overflow-hidden bg-base-200 ring-1 ring-base-200 ${props.round ? 'rounded-full' : 'rounded-2xl'}`}>
                <img src={props.value || props.fallback} alt={props.label} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{props.label}</div>
                <div className="mb-1.5 truncate text-xs text-base-content/50">{props.desc}</div>
                <input type="text"
                    className="input input-xs input-bordered w-full rounded-lg bg-base-100 font-mono text-[11px] focus:border-primary focus:outline-none"
                    value={props.value ?? ''} placeholder="图片路径或 URL"
                    onChange={e => props.onChange(e.target.value)} />
            </div>
            <button type="button" onClick={props.onUpload} disabled={props.uploading}
                className="btn btn-sm btn-outline btn-primary shrink-0 rounded-full px-4">
                {props.uploading ? <span className="loading loading-spinner loading-xs" /> : '更换'}
            </button>
        </div>
    )
}

/* ---------- 六点手柄拖拽列表（照 2025blog：motion Reorder + dragControls，按下手柄即拖） ---------- */

interface DragWrap<T> { _id: string; value: T }

function GripIcon() {
    return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <circle cx="9" cy="5" r="1.6" /><circle cx="15" cy="5" r="1.6" />
            <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
            <circle cx="9" cy="19" r="1.6" /><circle cx="15" cy="19" r="1.6" />
        </svg>
    )
}

function DragRow<T>(props: { item: DragWrap<T>; draggable: boolean; children: ReactNode }) {
    const dragControls = useDragControls()
    return (
        <Reorder.Item
            value={props.item}
            dragListener={false}
            dragControls={dragControls}
            whileDrag={{ scale: 1.01, boxShadow: '0 10px 28px rgba(15,23,42,0.14)', zIndex: 20 }}
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="relative flex items-center gap-1 rounded-2xl border border-base-200 bg-base-200/40 px-1.5 py-1.5"
        >
            <button
                type="button"
                onPointerDown={e => props.draggable && dragControls.start(e)}
                title="按住拖拽排序"
                aria-label="拖拽排序"
                className={`flex h-8 w-6 shrink-0 touch-none items-center justify-center rounded-md text-base-content/35 transition-colors ${
                    props.draggable ? 'cursor-grab hover:bg-base-300/60 hover:text-base-content/70 active:cursor-grabbing' : 'cursor-not-allowed opacity-30'
                }`}
            >
                <GripIcon />
            </button>
            <div className="min-w-0 flex-1">{props.children}</div>
        </Reorder.Item>
    )
}

function DragList<T>(props: {
    items: T[]
    onReorder: (items: T[]) => void
    isDraggable?: (item: T, index: number) => boolean
    renderItem: (item: T, index: number) => ReactNode
    addLabel?: string
    onAdd?: () => void
    hint?: string
}) {
    const wrap = (items: T[]): DragWrap<T>[] => items.map((value, i) => ({ _id: `${i}-${Math.random().toString(36).slice(2, 8)}`, value }))
    const [local, setLocal] = useState<DragWrap<T>[]>(() => wrap(props.items))
    const lastEmitted = useRef<string>(JSON.stringify(props.items))
    // 外部数据变化（编辑/增删）时同步；自己拖拽发出的顺序不回灌，避免 identity 断裂
    useEffect(() => {
        const json = JSON.stringify(props.items)
        if (json !== lastEmitted.current) {
            lastEmitted.current = json
            setLocal(wrap(props.items))
        }
    }, [props.items])

    return (
        <div>
            {props.hint && <p className="mb-2 text-[11px] text-base-content/45">{props.hint}</p>}
            <Reorder.Group
                axis="y"
                values={local}
                onReorder={(next: DragWrap<T>[]) => {
                    setLocal(next)
                    const values = next.map(item => item.value)
                    lastEmitted.current = JSON.stringify(values)
                    props.onReorder(values)
                }}
                className="space-y-2"
            >
                {local.map((item, index) => (
                    <DragRow key={item._id} item={item} draggable={props.isDraggable ? props.isDraggable(item.value, index) : true}>
                        {props.renderItem(item.value, index)}
                    </DragRow>
                ))}
            </Reorder.Group>
            {props.onAdd && (
                <button type="button" onClick={props.onAdd}
                    className="btn btn-outline btn-sm mt-2 w-full rounded-xl border-2 border-dashed text-base-content/50 hover:border-primary hover:bg-primary/5 hover:text-primary">
                    + {props.addLabel || '添加'}
                </button>
            )}
        </div>
    )
}

function RemoveButton({ onClick, label = '删除' }: { onClick: () => void; label?: string }) {
    return (
        <button type="button" onClick={e => { e.stopPropagation(); onClick() }}
            className="btn btn-xs btn-ghost shrink-0 rounded-lg text-error hover:bg-error/10">
            {label}
        </button>
    )
}

const DRAG_HINT = '按住每行左侧手柄可上下拖拽调整顺序'

/* ---------- 分类定义 ---------- */

const ICONS: Record<string, ReactNode> = {
    basic: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>,
    social: <><path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>,
    appearance: <><circle cx="12" cy="12" r="9" /><circle cx="8.5" cy="10" r="1" fill="currentColor" /><circle cx="12" cy="7.5" r="1" fill="currentColor" /><circle cx="15.5" cy="10" r="1" fill="currentColor" /><path d="M12 21c4 0 9-2.5 9-9" /></>,
    layout: <><rect x="3" y="3" width="7" height="18" rx="2" /><rect x="14" y="3" width="7" height="8" rx="2" /><rect x="14" y="15" width="7" height="6" rx="2" /></>,
    pages: <><path d="M5 3h11l3 3v15H5z" /><path d="M9 9h6M9 13h6" /></>,
    music: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
    comments: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    stats: <><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></>,
    repo: <><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="8" r="2.5" /><path d="M6 8.5v7M18 10.5c0 4-5 3-8 5" /></>,
}

const CATEGORIES = [
    { id: 'basic', label: '基本资料', desc: '站点头像、浏览器图标、站点与站长信息、备案与打赏二维码。' },
    { id: 'social', label: '社交链接', desc: '侧边栏与页脚的社交按钮，按住手柄拖拽排序。' },
    { id: 'appearance', label: '外观主题', desc: '默认主题、代码块配色与 Banner 壁纸。' },
    { id: 'layout', label: '布局与导航', desc: '默认导航/文章布局与导航菜单。' },
    { id: 'pages', label: '页面标题', desc: '各页面标题、副标题与首页打字机。' },
    { id: 'music', label: '音乐歌单', desc: '音乐 API 与歌单列表。' },
    { id: 'comments', label: '评论系统', desc: '评论开关与各插件参数。' },
    { id: 'stats', label: '统计与天气', desc: 'Umami 访问统计与天气卡片。' },
    { id: 'repo', label: '仓库与追番', desc: 'GitHub 在线编辑目标与追番数据源。' },
] as const
type CategoryId = (typeof CATEGORIES)[number]['id']

const PAGE_LABELS: Record<string, string> = {
    home: '首页', friend: '友人帐', about: '关于', navigation: '导航',
    anime: '追番', project: '项目', album: '相册', music: '音乐', write: '写作',
}

/** 菜单项对应的页面 key：优先 id，其次 href 路径 */
const menuPageKey = (item: any): string =>
    item?.id || String(item?.href || '').replace(/^\/+|\/+$/g, '').split('/')[0] || 'home'

export function ConfigPage() {
    const ed = useConfigEditor()
    const {
        configContent, currentTitleType, customPlaylistText, getCustomPlaylistSongs,
        handleFooterSocialChange, handleImageSelect, handleImportKey, handleSave,
        handleSetTitleType, handleSocialChange, imageInputRef, isAuth, isTempId,
        keyInputRef, loading, mode, onChoosePrivateKey, parsedConfig,
        removeFooterSocial, removePlaylistEntry, removeSocial, saving,
        selectedPlaylistId, setConfigContent, setCustomPlaylistText, setIsDirty,
        setMode, setMusicData, setMusicDataDirty, setSelectedPlaylistId,
        triggerImageUpload, updateConfigValue, updatePlaylistEntry,
        uploadTarget, uploadingImage,
    } = ed
    const [category, setCategory] = useState<CategoryId>('basic')
    const cfg = parsedConfig || {}
    const up = updateConfigValue
    const activeCat = CATEGORIES.find(c => c.id === category)!


    const socialList = (kind: 'sidebar' | 'footer') => {
        const items: any[] = cfg.user?.[kind]?.social || []
        const onChange = kind === 'sidebar' ? handleSocialChange : handleFooterSocialChange
        const onRemove = kind === 'sidebar' ? removeSocial : removeFooterSocial
        const onAdd = kind === 'sidebar' ? ed.addSocial : ed.addFooterSocial
        const onReorder = kind === 'sidebar' ? ed.reorderSocial : ed.reorderFooterSocial
        return (
            <DragList
                items={items}
                onReorder={onReorder}
                onAdd={onAdd}
                addLabel="添加按钮"
                hint={DRAG_HINT + '；邮箱请用 mailto:abc@def.com 格式'}
                renderItem={(item: any, index: number) => (
                    <div className="flex items-center gap-2 pr-1">
                        <div className="w-28 shrink-0 sm:w-32">
                            <CustomSelect
                                value={SOCIAL_PRESETS.find(p => p.value === item.svg)?.value || 'ri:link'}
                                onChange={val => onChange(index, 'svg', val)}
                                options={SOCIAL_PRESETS}
                                className="[&>button]:rounded-xl [&>button]:py-1.5"
                            />
                        </div>
                        <input type="text"
                            className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                            placeholder="链接地址" value={item.href || ''}
                            onChange={e => onChange(index, 'href', e.target.value)} />
                        <RemoveButton onClick={() => onRemove(index)} />
                    </div>
                )}
            />
        )
    }

    const renderBasic = () => (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <ImageCard label="站点头像" desc="侧边栏与关于页展示" round fallback="/profile.webp"
                    value={cfg.user?.avatar || ''} onChange={v => up('user.avatar', v)}
                    onUpload={() => triggerImageUpload('user.avatar')}
                    uploading={uploadingImage && uploadTarget === 'user.avatar'} />
                <ImageCard label="浏览器图标" desc="标签页 favicon" fallback="/favicon.ico"
                    value={cfg.site?.favicon || ''} onChange={v => up('site.favicon', v)}
                    onUpload={() => triggerImageUpload('site.favicon')}
                    uploading={uploadingImage && uploadTarget === 'site.favicon'} />
            </div>
            <Section title="站点与站长信息">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="站点标题" value={cfg.site?.title || ''} onChange={v => up('site.title', v)} />
                    <TextField label="浏览器标签" value={cfg.site?.tab || ''} onChange={v => up('site.tab', v)} />
                    {/* 左：标题图片大图占满整块高度居中；右：上类型选择、下 URL+更换 */}
                    <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-stretch">
                        {/* 图片框高度与右侧两行整体一致：绝对定位填满，不由图片比例撑高 */}
                        <div className="relative h-28 shrink-0 rounded-2xl border border-base-200 bg-base-200/40 sm:h-auto sm:w-72">
                            <img src={cfg.user?.title_image || cfg.user?.titleImage || '/logo.webp'} alt="站点标题图片"
                                className="absolute inset-0 h-full w-full object-contain object-center p-3" />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                            <Field label="标题显示方式">
                                <div className="join w-full rounded-xl bg-base-200 p-1">
                                    {(['image', 'text'] as const).map(t => (
                                        <button key={t} type="button" onClick={() => handleSetTitleType(t)}
                                            className={`join-item btn btn-sm flex-1 border-none ${currentTitleType === t ? 'btn-primary shadow' : 'btn-ghost text-base-content/60'}`}>
                                            {t === 'image' ? '图片' : '文本'}
                                        </button>
                                    ))}
                                </div>
                            </Field>
                            <Field label="站点标题图片">
                                <div className="flex items-center gap-2.5">
                                    <input type="text"
                                        className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        value={cfg.user?.title_image || cfg.user?.titleImage || ''} placeholder="图片路径或 URL"
                                        onChange={e => up('user.title_image', e.target.value)} />
                                    <button type="button" onClick={() => triggerImageUpload('user.title_image')}
                                        disabled={uploadingImage && uploadTarget === 'user.title_image'}
                                        className="btn btn-sm btn-outline btn-primary shrink-0 rounded-full px-4">
                                        {uploadingImage && uploadTarget === 'user.title_image' ? <span className="loading loading-spinner loading-xs" /> : '更换'}
                                    </button>
                                </div>
                            </Field>
                        </div>
                    </div>
                    <TextField label="用户名称" value={cfg.user?.name || ''} onChange={v => up('user.name', v)} />
                    <TextField label="个人主页" value={cfg.user?.site || ''} onChange={v => up('user.site', v)} />
                    <TextField label="个人描述" span value={cfg.user?.description || ''} onChange={v => up('user.description', v)} placeholder="Ciallo～(∠・ω<)⌒★" />
                    <Field label="站点描述" span>
                        <textarea className="textarea textarea-bordered h-20 w-full resize-none rounded-xl bg-base-100 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={cfg.site?.description || ''} onChange={e => up('site.description', e.target.value)} />
                    </Field>
                    <DateFormatField value={cfg.site?.date_format || ''} onChange={v => up('site.date_format', v)} />
                    <NumField label="每页文章数" min={1} value={cfg.site?.blog?.pageSize} onChange={v => up('site.blog.pageSize', v)} />
                </div>
            </Section>
            <Section title="打赏二维码">
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <ImageCard label="微信赞赏码" desc="文章页赞赏弹窗" fallback="/WeChat.jpg"
                        value={cfg.user?.qr_wechat || ''} onChange={v => up('user.qr_wechat', v)}
                        onUpload={() => triggerImageUpload('user.qr_wechat')}
                        uploading={uploadingImage && uploadTarget === 'user.qr_wechat'} />
                    <ImageCard label="支付宝收款码" desc="文章页赞赏弹窗" fallback="/Alipay.jpg"
                        value={cfg.user?.qr_alipay || ''} onChange={v => up('user.qr_alipay', v)}
                        onUpload={() => triggerImageUpload('user.qr_alipay')}
                        uploading={uploadingImage && uploadTarget === 'user.qr_alipay'} />
                </div>
            </Section>
            <Section title="备案信息（可选）">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="备案号" value={cfg.site?.icp || ''} onChange={v => up('site.icp', v)} placeholder="例如：京ICP备12345678号" />
                    <TextField label="备案链接" value={cfg.site?.icp_link || ''} onChange={v => up('site.icp_link', v)} placeholder="https://beian.miit.gov.cn/" />
                </div>
            </Section>
        </div>
    )

    const bannerSection = () => {
        const bannerImages: string[] = cfg.site?.banner?.images || []
        return (
                <Section title="Banner 壁纸">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField label="默认 Banner 模式" value={cfg.site?.banner?.defaultMode || 'normal'} onChange={v => up('site.banner.defaultMode', v)}
                            options={[
                                { value: 'normal', label: 'Banner 模式 (normal)' },
                                { value: 'fullscreen', label: '全屏模式 (fullscreen)' },
                                { value: 'background', label: '背景模式 (background)' },
                                { value: 'hidden', label: '隐藏壁纸 (hidden)' },
                            ]} hint="仅首次访问生效，访客手动切换后以其选择为准" />
                        <TextField label="Banner 高度" mono value={cfg.site?.banner?.height || ''} onChange={v => up('site.banner.height', v)} placeholder="52vh" />
                        <TextField label="随机壁纸接口" span mono value={cfg.site?.banner?.randomUrl || ''} onChange={v => up('site.banner.randomUrl', v)} placeholder="https://t.alcy.cc/ycy" />
                        <NumField label="随机壁纸数量" min={1} value={cfg.site?.banner?.randomCount} onChange={v => up('site.banner.randomCount', v)} />
                        {/* 开关放该组右下角空位，靠左对齐 */}
                        <div className="flex justify-start">
                            <ToggleField label="随机壁纸" checked={cfg.site?.banner?.enableRandom ?? false} onChange={v => up('site.banner.enableRandom', v)} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="mb-2 text-xs font-medium text-base-content/70">Banner 图片</div>
                        <DragList
                            items={bannerImages}
                            onReorder={next => up('site.banner.images', next)}
                            onAdd={() => up('site.banner.images', [...bannerImages, ''])}
                            addLabel="添加图片"
                            hint={DRAG_HINT}
                            renderItem={(url: string, index: number) => (
                                <div className="flex items-center gap-2 pr-1">
                                    <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
                                        {url && <img src={url} alt="" className="h-full w-full object-cover" />}
                                    </div>
                                    <input type="text" className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder="图片 URL" value={url}
                                        onChange={e => { const next = [...bannerImages]; next[index] = e.target.value; up('site.banner.images', next) }} />
                                    <RemoveButton onClick={() => up('site.banner.images', bannerImages.filter((_, i) => i !== index))} />
                                </div>
                            )}
                        />
                    </div>
                </Section>
        )
    }

    const renderSocial = () => (
        <div className="space-y-5">
            <Section title="侧边栏社交按钮">{socialList('sidebar')}</Section>
            <Section title="页脚社交按钮">{socialList('footer')}</Section>
        </div>
    )

    const themeSection = () => {
        return (
                <Section title="默认主题" hint="访客手动切换后以其选择为准">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField span label="默认主题模式" value={cfg.site?.theme?.default || 'system'} onChange={v => up('site.theme.default', v)}
                            options={[
                                { value: 'light', label: '浅色 (light)' },
                                { value: 'dark', label: '深色 (dark)' },
                                { value: 'system', label: '跟随系统 (system)' },
                            ]} hint="仅首次访问生效" />
                        <ThemeSelectField label="浅色主题" value={cfg.site?.theme?.light || 'light'} onChange={v => up('site.theme.light', v)} />
                        <ThemeSelectField label="深色主题" value={cfg.site?.theme?.dark || 'dark'} onChange={v => up('site.theme.dark', v)} />
                        <TextField label="代码块浅色主题 (Shiki)" mono value={cfg.site?.theme?.code || ''} onChange={v => up('site.theme.code', v)} placeholder="snazzy-light" />
                        <TextField label="代码块深色主题 (Shiki)" mono value={cfg.site?.theme?.codeDark || ''} onChange={v => up('site.theme.codeDark', v)} placeholder="aurora-x" />
                    </div>
                </Section>
        )
    }
    const renderAppearance = () => (
        <div className="space-y-5">
            {themeSection()}
            {bannerSection()}
        </div>
    )
    const renderLayout = () => {
        const menu: any[] = cfg.site?.menu || []
        return (
            <div className="space-y-5">
                <Section title="默认布局" hint="访客可在导航栏「布局」面板切换">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField label="导航布局" value={cfg.site?.layout?.navbar || 'rail'} onChange={v => up('site.layout.navbar', v)}
                            options={[
                                { value: 'rail', label: '侧边栏 (rail)' },
                                { value: 'top', label: '顶部胶囊 (top)' },
                                { value: 'dock', label: '底部 Dock (dock)' },
                            ]} />
                        <SelectField label="侧边栏位置" value={cfg.site?.layout?.railSide || 'left'} onChange={v => up('site.layout.railSide', v)}
                            options={[{ value: 'left', label: '左侧 (left)' }, { value: 'right', label: '右侧 (right)' }]} />
                        <SelectField label="文章布局" value={cfg.site?.layout?.posts || 'magazine-list'} onChange={v => up('site.layout.posts', v)}
                            options={[
                                { value: 'magazine', label: '杂志网格 (magazine)' },
                                { value: 'magazine-list', label: '杂志列表 (magazine-list)' },
                                { value: 'grid', label: '双列网格 (grid)' },
                                { value: 'list', label: '横向列表 (list)' },
                            ]} />
                    </div>
                </Section>
                <Section title="导航菜单">
                    <DragList
                        items={menu}
                        onReorder={next => up('site.menu', next)}
                        onAdd={() => {
                            const key = `page-${Date.now().toString(36)}`
                            up('site', {
                                ...cfg.site,
                                menu: [...menu, { id: key, text: '新菜单', href: '/', svg: 'ri:link' }],
                                pages: { ...(cfg.site?.pages || {}), [key]: { title: '新菜单', subtitle: '' } },
                            })
                        }}
                        addLabel="添加菜单项"
                        hint={DRAG_HINT}
                        renderItem={(item: any, index: number) => {
                            const set = (field: string, value: string) =>
                                up('site.menu', menu.map((m, i) => (i === index ? { ...m, [field]: value } : m)))
                            return (
                                <div className="flex flex-wrap items-center gap-2 pr-1">
                                    <input type="text" className="input input-sm input-bordered w-24 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                        placeholder="名称" value={item.text || ''} onChange={e => set('text', e.target.value)} />
                                    <input type="text" className="input input-sm input-bordered min-w-28 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder="/path" value={item.href || ''} onChange={e => set('href', e.target.value)} />
                                    <input type="text" className="input input-sm input-bordered min-w-28 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder="图标 ri:home-line" value={item.svg || ''} onChange={e => set('svg', e.target.value)} />
                                    <RemoveButton onClick={() => {
                                        const pages = { ...(cfg.site?.pages || {}) }
                                        delete pages[menuPageKey(item)]
                                        up('site', { ...cfg.site, menu: menu.filter((_, i) => i !== index), pages })
                                    }} />
                                </div>
                            )
                        }}
                    />
                </Section>
            </div>
        )
    }

    const renderPages = () => {
        const typewriterTexts: string[] = cfg.site?.pages?.home?.typewriterTexts || []
        const menu: any[] = cfg.site?.menu || []
        const menuKeys = menu.map(menuPageKey)
        const pageRows: { key: string; label: string }[] = [
            { key: 'home', label: PAGE_LABELS.home },
            ...menu.filter((m, i) => menuKeys[i] !== 'home').map(m => ({ key: menuPageKey(m), label: m.text || PAGE_LABELS[menuPageKey(m)] || menuPageKey(m) })),
            ...Object.keys(cfg.site?.pages || {})
                .filter(k => k !== 'home' && !menuKeys.includes(k))
                .map(k => ({ key: k, label: PAGE_LABELS[k] || k })),
        ].filter((row, i, arr) => arr.findIndex(r => r.key === row.key) === i)
        return (
            <div className="space-y-5">
                <Section title="页面标题" hint="跟随导航菜单增减">
                    <div className="space-y-2">
                        {pageRows.map(({ key, label }) => (
                            <div key={key} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 sm:grid-cols-[3.5rem_1fr_1.4fr]">
                                <span className="text-xs font-medium text-base-content/60">{label}</span>
                                <input type="text" className="input input-sm input-bordered min-w-0 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                    placeholder="标题" value={cfg.site?.pages?.[key]?.title || ''}
                                    onChange={e => up(`site.pages.${key}.title`, e.target.value)} />
                                <input type="text" className="input input-sm input-bordered col-span-2 min-w-0 rounded-xl bg-base-100 focus:border-primary focus:outline-none sm:col-span-1"
                                    placeholder="副标题" value={cfg.site?.pages?.[key]?.subtitle || ''}
                                    onChange={e => up(`site.pages.${key}.subtitle`, e.target.value)} />
                            </div>
                        ))}
                    </div>
                </Section>
                <Section title="首页打字机">
                    {/* 三项一行：开关按内容、字数固定宽、地址弹性宽 */}
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
                        <div className="shrink-0 lg:w-64">
                            <ToggleField tall label="一言 API 句子" hint="关闭用本地句子，失败自动回退"
                                checked={cfg.site?.pages?.home?.typewriterApi ?? true}
                                onChange={v => up('site.pages.home.typewriterApi', v)} />
                        </div>
                        <div className="shrink-0 lg:w-40">
                            <NumField label="API 句子最长字数" min={1} value={cfg.site?.pages?.home?.typewriterMaxLength}
                                onChange={v => up('site.pages.home.typewriterMaxLength', v)} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <TextField label="一言 API 地址" mono value={cfg.site?.pages?.home?.typewriterApiUrl || ''}
                                onChange={v => up('site.pages.home.typewriterApiUrl', v)}
                                placeholder="https://v1.hitokoto.cn/?c=i&c=d"
                                hint="完整 URL，返回 JSON 需含 hitokoto 字段；留空用默认一言接口" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="mb-2 text-xs font-medium text-base-content/70">本地句子</div>
                        <DragList
                            items={typewriterTexts}
                            onReorder={next => up('site.pages.home.typewriterTexts', next)}
                            onAdd={() => up('site.pages.home.typewriterTexts', [...typewriterTexts, ''])}
                            addLabel="添加句子"
                            hint={DRAG_HINT}
                            renderItem={(text: string, index: number) => (
                                <div className="flex items-center gap-2 pr-1">
                                    <input type="text" className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                        placeholder="打字机句子" value={text}
                                        onChange={e => { const next = [...typewriterTexts]; next[index] = e.target.value; up('site.pages.home.typewriterTexts', next) }} />
                                    <RemoveButton onClick={() => up('site.pages.home.typewriterTexts', typewriterTexts.filter((_, i) => i !== index))} />
                                </div>
                            )}
                        />
                    </div>
                </Section>
            </div>
        )
    }

    const renderMusic = () => {
        const playlists: any[] = cfg.music?.playlists || []
        return (
            <div className="space-y-5">
                <Section title="歌单列表" hint={`${playlists.length} 个歌单 · ${DRAG_HINT}`}>
                    <DragList
                        items={playlists}
                        onReorder={ed.reorderPlaylists}
                        onAdd={ed.addPlaylistEntry}
                        addLabel="添加歌单"
                        isDraggable={item => selectedPlaylistId !== item.id}
                        renderItem={(item: any, index: number) => {
                            const isSelected = selectedPlaylistId === item.id
                            return (
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedPlaylistId(isSelected ? null : item.id || null)}
                                        className="flex w-full items-center gap-2.5 p-2.5 text-left"
                                    >
                                        <span className={`badge badge-sm shrink-0 font-mono ${isSelected ? 'badge-primary' : ''}`}>
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name || '未命名歌单'}</span>
                                        {item.type !== 'custom' && (
                                            <span className="badge badge-xs badge-outline h-auto shrink-0 py-0.5">
                                                {(item.server || 'netease') === 'tencent' ? 'QQ音乐' : '网易云'}
                                            </span>
                                        )}
                                        <span className={`badge badge-xs h-auto max-w-28 shrink-0 truncate py-0.5 font-mono ${item.type === 'custom' ? 'badge-info' : 'badge-ghost'}`}>
                                            {item.type === 'custom' ? '自定义' : isTempId(item.id) ? '未设置' : item.id}
                                        </span>
                                        <svg className={`h-4 w-4 shrink-0 text-base-content/40 transition-transform ${isSelected ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
                                    </button>
                                    {isSelected && (
                                        <div className="space-y-3 border-t border-base-200 p-3">
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <TextField label="歌单名称" value={item.name || ''} placeholder="例如: 我的最爱"
                                                    onChange={v => updatePlaylistEntry(index, 'name', v)} />
                                                <SelectField label="歌单类型" value={item.type || 'id'}
                                                    onChange={v => updatePlaylistEntry(index, 'type', v)}
                                                    options={[
                                                        { value: 'id', label: '在线平台歌单 ID' },
                                                        { value: 'custom', label: '自定义音乐 (JSON)' },
                                                    ]} />
                                                {(item.type || 'id') !== 'custom' && (
                                                    <SelectField label="音乐来源" value={item.server || 'netease'}
                                                        onChange={v => updatePlaylistEntry(index, 'server', v)}
                                                        options={[
                                                            { value: 'netease', label: '网易云音乐 (netease)' },
                                                            { value: 'tencent', label: 'QQ 音乐 (tencent)' },
                                                        ]} />
                                                )}
                                                <Field label={item.type === 'custom' ? '自定义歌单 ID' : (item.server || 'netease') === 'tencent' ? 'QQ 音乐歌单 ID' : '网易云歌单 ID'}>
                                                    <input
                                                        type="text"
                                                        className={`${inputCls} font-mono text-xs`}
                                                        placeholder={item.type === 'custom' ? '例如: my_playlist_01' : (item.server || 'netease') === 'tencent' ? '例如: 8252069661' : '例如: 17957187425'}
                                                        defaultValue={isTempId(item.id) ? '' : item.id || ''}
                                                        onBlur={e => {
                                                            const newVal = e.target.value || `__new_${index}`
                                                            updatePlaylistEntry(index, 'id', newVal)
                                                            setSelectedPlaylistId(newVal)
                                                        }}
                                                    />
                                                </Field>
                                            </div>
                                            {item.type === 'custom' && (
                                                <Field label="自定义音乐 JSON">
                                                    <textarea
                                                        className="textarea textarea-bordered h-56 w-full rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                                        placeholder={'{\n  "songs": [\n    { "title": "歌曲名称", "artist": "歌手名", "cover": "封面URL", "url": "音频URL", "lrc": "歌词URL(可选)" }\n  ]\n}'}
                                                        value={customPlaylistText[item.id] ?? getCustomPlaylistSongs(item.id)}
                                                        onChange={e => {
                                                            const rawText = e.target.value
                                                            setCustomPlaylistText(prev => ({ ...prev, [item.id]: rawText }))
                                                            setMusicDataDirty(true)
                                                            setIsDirty(true)
                                                            try {
                                                                let songs: any[] = []
                                                                if (rawText.trim()) songs = JSON.parse(rawText).songs || []
                                                                setMusicData((prev: any) => {
                                                                    const newData = JSON.parse(JSON.stringify(prev || { songs: [], playlistCounts: {}, playlistSongs: {} }))
                                                                    if (!newData.playlistSongs) newData.playlistSongs = {}
                                                                    newData.playlistSongs[item.id] = songs
                                                                    if (!newData.playlistCounts) newData.playlistCounts = {}
                                                                    newData.playlistCounts[item.id] = songs.length
                                                                    const songMap = new Map()
                                                                    Object.values(newData.playlistSongs || {}).forEach(plSongs => {
                                                                        ;(plSongs as any[]).forEach(song => { if (song.url) songMap.set(song.url, song) })
                                                                    })
                                                                    newData.songs = Array.from(songMap.values())
                                                                    return newData
                                                                })
                                                            } catch (_) { /* JSON 未写完，保留原文 */ }
                                                        }}
                                                        spellCheck={false}
                                                    />
                                                </Field>
                                            )}
                                            <div className="flex justify-end border-t border-base-200 pt-2">
                                                <button type="button" onClick={() => removePlaylistEntry(index)} className="btn btn-xs btn-outline btn-error rounded-lg">
                                                    删除歌单
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        }}
                    />
                </Section>
                <Section title="音乐 API">
                    <TextField label="API 地址" mono span value={cfg.music?.api || ''} onChange={v => up('music.api', v.trim())}
                        placeholder="https://music.kobari.de5.net/api"
                        hint="填可拼接查询参数的基址（不要带 ? 及后面的参数），请求时自动追加 ?server=netease|tencent&type=playlist&id=歌单ID" />
                </Section>
            </div>
        )
    }

    const renderComments = () => {
        const provider = cfg.comments?.type || 'giscus'
        return (
            <div>
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex shrink-0 gap-1.5 sm:w-36 sm:flex-col">
                        {COMMENT_PROVIDERS.map(pv => (
                            <button key={pv.value} type="button" onClick={() => up('comments.type', pv.value)}
                                className={`flex-1 rounded-xl px-3.5 py-2.5 text-left text-sm transition-all sm:flex-none ${
                                    provider === pv.value
                                        ? 'bg-primary font-semibold text-primary-content shadow-md shadow-primary/30'
                                        : 'bg-base-200/60 text-base-content/65 hover:bg-base-300/60 hover:text-base-content'
                                }`}>
                                {pv.label}
                                {provider === pv.value && <span className="mt-0.5 block text-[11px] font-normal opacity-80">当前使用</span>}
                            </button>
                        ))}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <h4 className="text-sm font-bold">{COMMENT_PROVIDERS.find(pv => pv.value === provider)?.label}</h4>
                            <ToggleField flush label="启用评论" checked={cfg.comments?.enable ?? false} onChange={v => up('comments.enable', v)} />
                        </div>
                        {provider === 'twikoo' && (
                            <div>
                                <TextField label="Env ID" mono span value={cfg.comments?.twikoo?.envId || ''} onChange={v => up('comments.twikoo.envId', v)} placeholder="https://twikoo.example.com/" />
                            </div>
                        )}
                        {provider === 'waline' && (
                            <div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <TextField label="Server URL" mono value={cfg.comments?.waline?.serverURL || ''} onChange={v => up('comments.waline.serverURL', v)} placeholder="https://your-waline.vercel.app" />
                                    <TextField label="语言" mono value={cfg.comments?.waline?.lang || ''} onChange={v => up('comments.waline.lang', v)} placeholder="zh" />
                                </div>
                            </div>
                        )}
                        {provider === 'giscus' && (
                            <div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <TextField label="Repo" mono value={cfg.comments?.giscus?.repo || ''} onChange={v => up('comments.giscus.repo', v)} placeholder="owner/repo" />
                                    <TextField label="Repo ID" mono value={cfg.comments?.giscus?.repoId || ''} onChange={v => up('comments.giscus.repoId', v)} />
                                    <TextField label="Category" value={cfg.comments?.giscus?.category || ''} onChange={v => up('comments.giscus.category', v)} />
                                    <TextField label="Category ID" mono value={cfg.comments?.giscus?.categoryId || ''} onChange={v => up('comments.giscus.categoryId', v)} />
                                    <SelectField label="映射方式 mapping" value={cfg.comments?.giscus?.mapping || 'pathname'} onChange={v => up('comments.giscus.mapping', v)}
                                        options={['pathname', 'url', 'title', 'og:title', 'specific', 'number'].map(v => ({ value: v, label: v }))} />
                                    <TextField label="语言" mono value={cfg.comments?.giscus?.lang || ''} onChange={v => up('comments.giscus.lang', v)} placeholder="zh-CN" />
                                    <SelectField label="输入框位置" value={cfg.comments?.giscus?.inputPosition || 'top'} onChange={v => up('comments.giscus.inputPosition', v)}
                                        options={[{ value: 'top', label: '顶部 (top)' }, { value: 'bottom', label: '底部 (bottom)' }]} />
                                    <SelectField label="加载方式" value={cfg.comments?.giscus?.loading || 'lazy'} onChange={v => up('comments.giscus.loading', v)}
                                        options={[{ value: 'lazy', label: '懒加载 (lazy)' }, { value: 'eager', label: '立即 (eager)' }]} />
                                    <ToggleField label="表情回应 reactionsEnabled" checked={String(cfg.comments?.giscus?.reactionsEnabled ?? '1') === '1'}
                                        onChange={v => up('comments.giscus.reactionsEnabled', v ? '1' : '0')} />
                                    <ToggleField label="发送元数据 emitMetadata" checked={String(cfg.comments?.giscus?.emitMetadata ?? '0') === '1'}
                                        onChange={v => up('comments.giscus.emitMetadata', v ? '1' : '0')} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }


    const renderRepo = () => (
        <div className="space-y-5">
            <Section title="GitHub 仓库" hint="在线编辑保存目标">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Owner" mono value={cfg.github?.owner || ''} onChange={v => up('github.owner', v)} />
                    <TextField label="Repo" mono value={cfg.github?.repo || ''} onChange={v => up('github.repo', v)} />
                    <TextField label="Branch" mono value={cfg.github?.branch || ''} onChange={v => up('github.branch', v)} placeholder="main" />
                    <TextField label="GitHub App ID" mono value={String(cfg.github?.appId ?? '')} onChange={v => up('github.appId', v)} />
                    <TextField label="加密密钥 encryptKey" mono span value={cfg.github?.encryptKey || ''} onChange={v => up('github.encryptKey', v)}
                        hint="PEM 混淆加密用，留空用内置默认值" />
                </div>
            </Section>
            <Section title="追番">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Bilibili UID" mono value={String(cfg.anime?.bilibili?.uid ?? '')} onChange={v => up('anime.bilibili.uid', v)} placeholder="例如：1536411565" />
                    <TextField label="TMDB List ID" mono value={String(cfg.anime?.tmdb?.listId ?? '')} onChange={v => up('anime.tmdb.listId', v)} />
                    <TextField label="TMDB API Key" mono span value={cfg.anime?.tmdb?.apiKey || ''} onChange={v => up('anime.tmdb.apiKey', v)} />
                </div>
            </Section>
        </div>
    )

    const renderStats = () => (
        <div className="space-y-5">
            <Section title="Umami 统计">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Base URL" mono span value={cfg.umami?.baseUrl || ''} onChange={v => up('umami.baseUrl', v)} placeholder="https://cloud.umami.is" />
                    <TextField label="Website ID" mono value={cfg.umami?.websiteId || ''} onChange={v => up('umami.websiteId', v)} />
                    <TextField label="Share ID" mono value={cfg.umami?.shareId || ''} onChange={v => up('umami.shareId', v)} />
                    <TextField label="时区" mono value={cfg.umami?.timezone || ''} onChange={v => up('umami.timezone', v)} placeholder="Asia/Shanghai" />
                    {/* 启用开关放区块右下角空位，靠左对齐 */}
                    <div className="flex justify-start">
                        <ToggleField label="启用 Umami" checked={cfg.umami?.enable ?? false} onChange={v => up('umami.enable', v)} />
                    </div>
                </div>
            </Section>
            <Section title="天气">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-3">
                        <TextField label="城市" value={cfg.weather?.city || ''} onChange={v => up('weather.city', v)} placeholder="上海" />
                    </div>
                    <NumField label="纬度 latitude" step="0.01" value={cfg.weather?.latitude} onChange={v => up('weather.latitude', v)} />
                    <NumField label="经度 longitude" step="0.01" value={cfg.weather?.longitude} onChange={v => up('weather.longitude', v)} />
                    {/* 启用开关放区块右下角空位，靠左对齐 */}
                    <div className="flex justify-start">
                        <ToggleField label="启用天气" checked={cfg.weather?.enable ?? true} onChange={v => up('weather.enable', v)} />
                    </div>
                </div>
            </Section>
        </div>
    )

    const renderCategory = () => {
        switch (category) {
            case 'basic': return renderBasic()
            case 'social': return renderSocial()
            case 'appearance': return renderAppearance()
            case 'layout': return renderLayout()
            case 'pages': return renderPages()
            case 'music': return renderMusic()
            case 'comments': return renderComments()
            case 'stats': return renderStats()
            case 'repo': return renderRepo()
        }
    }

    /* ---------- 页面骨架：顶部操作栏 + 左侧分类栏 + 右侧共用卡片 ---------- */

    const topBar = (
        <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-base-200 bg-base-100/85 px-4 py-3 backdrop-blur-sm sm:px-5">
            <div className="flex items-center gap-3">
                <div className="join rounded-xl bg-base-200 p-1">
                    {(['visual', 'code'] as const).map(m => (
                        <button key={m} type="button" onClick={() => setMode(m)}
                            className={`join-item btn btn-sm border-none ${mode === m ? 'btn-primary shadow' : 'btn-ghost text-base-content/60'}`}>
                            {m === 'visual' ? '可视化' : '代码'}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex items-center gap-2.5">
                {!isAuth && (
                    <button type="button" onClick={handleImportKey}
                        className="btn btn-sm btn-ghost gap-1.5 rounded-xl bg-base-200" title="导入密钥以解锁保存功能">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6" /><path d="m15.5 7.5 3 3L22 7l-3-3" /></svg>
                        验证
                    </button>
                )}
                <button type="button" onClick={handleSave} disabled={saving || loading || !isAuth}
                    className="btn btn-sm btn-primary rounded-xl px-6 shadow-lg shadow-primary/20">
                    {saving ? '保存中...' : '保存配置'}
                </button>
            </div>
        </div>
    )

    return (
        <div className="mx-auto my-4 w-full max-w-5xl px-3 font-sans sm:px-4">
            <AppToaster />
            <input ref={keyInputRef} type="file" accept=".pem" className="hidden"
                onChange={async e => {
                    const f = e.target.files?.[0]
                    if (f) await onChoosePrivateKey(f)
                    if (e.currentTarget) e.currentTarget.value = ''
                }} />
            <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

            <div className="flex h-[calc(100dvh-6.5rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-base-300 bg-base-200 shadow-2xl">
                {topBar}
                <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                    {/* 左侧分类栏（与右侧同色阶，移动端变顶部横向 pill） */}
                    <aside className="shrink-0 border-base-300 bg-base-200 md:h-full md:w-48 md:overflow-y-auto md:border-r">
                        <div className="px-5 pb-2 pt-5 md:pb-4">
                            <div className="text-base font-bold">站点配置</div>
                            <div className="mt-0.5 text-xs text-base-content/50">外观与偏好设置</div>
                        </div>
                        <nav className="flex gap-1.5 overflow-x-auto px-4 pb-4 md:flex-col md:overflow-visible md:px-3">
                            {CATEGORIES.map(c => (
                                <button key={c.id} type="button" onClick={() => setCategory(c.id)}
                                    className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 py-2 text-left text-sm transition-all md:rounded-xl ${
                                        category === c.id
                                            ? 'bg-primary font-semibold text-primary-content shadow-md shadow-primary/30'
                                            : 'text-base-content/65 hover:bg-base-300/60 hover:text-base-content'
                                    }`}>
                                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                        {ICONS[c.id]}
                                    </svg>
                                    {c.label}
                                </button>
                            ))}
                        </nav>
                    </aside>

                    {/* 右侧内容 */}
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                        {loading ? (
                            <div className="flex h-64 items-center justify-center">
                                <span className="loading loading-spinner loading-lg text-primary" />
                            </div>
                        ) : !isAuth && !configContent ? (
                            <div className="flex flex-1 flex-col items-center justify-center space-y-5 p-12 text-center">
                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-base-200 text-primary">
                                    <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="text-lg font-bold">需要身份验证</h3>
                                    <p className="text-sm text-base-content/60">请导入您的私钥以开始编辑配置</p>
                                </div>
                                <button type="button" onClick={handleImportKey} className="btn btn-primary btn-wide rounded-xl shadow-lg shadow-primary/20">
                                    导入密钥 (.pem)
                                </button>
                            </div>
                        ) : (
                            <div className="min-h-0 flex-1 overflow-y-auto bg-base-100" data-config-scroll>
                                {mode === 'code' ? (
                                    <textarea
                                        className="h-full min-h-[420px] w-full resize-none border-none bg-base-100 p-5 font-mono text-sm focus:outline-none"
                                        value={configContent}
                                        onChange={e => { setConfigContent(e.target.value); setIsDirty(true) }}
                                        spellCheck={false}
                                    />
                                ) : (
                                    <div className="p-4 sm:p-6">
                                        <div className="mb-5">
                                            <h2 className="text-lg font-bold">{activeCat.label}</h2>
                                            <p className="mt-0.5 text-xs text-base-content/55">{activeCat.desc}</p>
                                        </div>
                                        {renderCategory()}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

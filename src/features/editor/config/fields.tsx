import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { CustomSelect } from '../components/ui/custom-select'
import { THEMES } from '@/lib/themes'
import { tc, currentLang } from '@/i18n/client'
import dayjs from 'dayjs'
import 'dayjs/locale/zh'
import 'dayjs/locale/ja'

/* ---------- 通用小组件：紧凑、白蓝、大圆角、语义色 ---------- */

export const inputCls =
    'input input-sm input-bordered w-full rounded-xl bg-base-100 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all'

/** 右侧整卡内的分组：分隔线区分，不再单独浮卡 */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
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

export function Field({ label, hint, children, span }: { label: string; hint?: string; children: ReactNode; span?: boolean }) {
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

export function TextField(props: {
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

export function NumField(props: {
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

export function SelectField(props: {
    label: string; value: string; onChange: (v: string) => void
    options: { value: string; label: string }[]; hint?: string; span?: boolean
}) {
    return (
        <Field label={props.label} hint={props.hint} span={props.span}>
            <CustomSelect value={props.value} onChange={props.onChange} options={props.options} className="w-full [&>button]:rounded-xl [&>button]:py-1.5" />
        </Field>
    )
}

export function ToggleField(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; flush?: boolean; tall?: boolean }) {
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
export function ThemeSelectField(props: { label: string; value: string; onChange: (v: string) => void }) {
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
export const DATE_FORMAT_PRESETS = [
    'ddd MMM DD YYYY',
    'YYYY-MM-DD',
    'YYYY年MM月DD日',
    'YYYY/MM/DD',
    'MM/DD/YYYY',
    'DD MMM YYYY',
    'MMM DD, YYYY',
    'YYYY-MM-DD ddd',
]
export function DateFormatField(props: { value: string; onChange: (v: string) => void }) {
    const today = dayjs().locale(currentLang() === 'ja' ? 'ja' : currentLang() === 'en' ? 'en' : 'zh')
    const formats = DATE_FORMAT_PRESETS.includes(props.value) || !props.value
        ? DATE_FORMAT_PRESETS
        : [props.value, ...DATE_FORMAT_PRESETS]
    const options = formats.map(f => ({
        value: f,
        label: `${today.format(f)}（${f}${f === props.value && !DATE_FORMAT_PRESETS.includes(f) ? tc('config.dateFormatCustom') : ''}）`,
    }))
    return <SelectField label={tc('config.dateFormat')} value={props.value} onChange={props.onChange} options={options} />
}

/** 图片小卡：圆形/圆角缩略图 + 名称说明 + 更换按钮 + 路径 */
export function ImageCard(props: {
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
                    value={props.value ?? ''} placeholder={tc('config.imagePathPlaceholder')}
                    onChange={e => props.onChange(e.target.value)} />
            </div>
            <button type="button" onClick={props.onUpload} disabled={props.uploading}
                className="btn btn-sm btn-outline btn-primary shrink-0 rounded-full px-4">
                {props.uploading ? <span className="loading loading-spinner loading-xs" /> : tc('config.replace')}
            </button>
        </div>
    )
}

/* ---------- 六点手柄拖拽列表（照 2025blog：motion Reorder + dragControls，按下手柄即拖） ---------- */

export interface DragWrap<T> { _id: string; value: T }

export function GripIcon() {
    return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <circle cx="9" cy="5" r="1.6" /><circle cx="15" cy="5" r="1.6" />
            <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
            <circle cx="9" cy="19" r="1.6" /><circle cx="15" cy="19" r="1.6" />
        </svg>
    )
}

export function DragRow<T>(props: { item: DragWrap<T>; draggable: boolean; children: ReactNode }) {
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
                title={tc('config.dragHandleTitle')}
                aria-label={tc('config.dragHandleLabel')}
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

export function DragList<T>(props: {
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
                    + {props.addLabel || tc('config.add')}
                </button>
            )}
        </div>
    )
}

export function RemoveButton({ onClick, label = tc('config.remove') }: { onClick: () => void; label?: string }) {
    return (
        <button type="button" onClick={e => { e.stopPropagation(); onClick() }}
            className="btn btn-xs btn-ghost shrink-0 rounded-lg text-error hover:bg-error/10">
            {label}
        </button>
    )
}

export const DRAG_HINT = tc('config.dragHint')

/* ---------- 分类定义 ---------- */

export const ICONS: Record<string, ReactNode> = {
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

export const CATEGORIES = [
    { id: 'basic', label: tc('config.catBasic'), desc: tc('config.catBasicDesc') },
    { id: 'social', label: tc('config.catSocial'), desc: tc('config.catSocialDesc') },
    { id: 'appearance', label: tc('config.catAppearance'), desc: tc('config.catAppearanceDesc') },
    { id: 'layout', label: tc('config.catLayout'), desc: tc('config.catLayoutDesc') },
    { id: 'pages', label: tc('config.catPages'), desc: tc('config.catPagesDesc') },
    { id: 'music', label: tc('config.catMusic'), desc: tc('config.catMusicDesc') },
    { id: 'comments', label: tc('config.catComments'), desc: tc('config.catCommentsDesc') },
    { id: 'stats', label: tc('config.catStats'), desc: tc('config.catStatsDesc') },
    { id: 'repo', label: tc('config.catRepo'), desc: tc('config.catRepoDesc') },
] as const
export type CategoryId = (typeof CATEGORIES)[number]['id']

export const PAGE_LABELS: Record<string, string> = {
    home: tc('config.pageHome'), friend: tc('config.pageFriend'), about: tc('config.pageAbout'), navigation: tc('config.pageNavigation'),
    anime: tc('config.pageAnime'), project: tc('config.pageProject'), album: tc('config.pageAlbum'), music: tc('config.pageMusic'), write: tc('config.pageWrite'),
}

/** 菜单项对应的页面 key：优先 id，其次 href 路径 */
export const menuPageKey = (item: any): string =>
    item?.id || String(item?.href || '').replace(/^\/+|\/+$/g, '').split('/')[0] || 'home'

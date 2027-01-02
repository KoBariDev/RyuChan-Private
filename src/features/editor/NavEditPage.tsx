'use client'
import { tc } from '@/i18n/client'

import { useState, useRef, useMemo } from 'react'
import { AppToaster } from './components/app-toaster'
import { toast } from 'sonner'
import { useAuthStore } from './hooks/use-auth'
import { useLongPressDragSort } from './hooks/use-long-press-drag-sort'
import { confirmDiscard, confirmDeleteItem, importPrivateKeyFile } from './hooks/editor-shared'
import { saveNavigationToGitHub } from './services/navigation-service'
import type { NavCategory, NavItem } from '@/data/navData'

type Props = { initialNavData?: NavCategory[] }

type PendingAvatar = { catIndex: number; itemIndex: number; file: File; previewUrl: string }
type FlatItem = NavItem & { _catIndex: number; _itemIndex: number; _itemCategory: string }

const NEW_ITEM_DEFAULT: Partial<NavItem> = {
  name: '', avatar: '', url: '', category: '', description: '', rating: 0, tags: [],
}

// 标签：新数据用 tags，旧数据把分类当第一个标签，徽章直接丢弃
const getTags = (item: Partial<NavItem>): string[] =>
  item.tags?.length ? item.tags : [item.category].filter((t): t is string => !!t)

const parseTags = (text: string): string[] =>
  Array.from(new Set(text.split(/[,，]/).map(t => t.trim()).filter(Boolean)))

const StarRow = ({ value, onChange }: { value: number; onChange?: (v: number) => void }) => (
  <span className="inline-flex items-center gap-0.5 shrink-0">
    {[1, 2, 3, 4, 5].map(i => (
      <button
        key={i} type="button" disabled={!onChange}
        onClick={() => onChange?.(value === i ? 0 : i)}
        className={`${onChange ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} leading-none`}
        aria-label={tc('navEdit.starAria', { count: i })}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill={i <= value ? '#facc15' : 'currentColor'} className={i <= value ? '' : 'text-base-content/25'}>
          <path d="M12 2l2.9 6.26 6.6.57-5 4.36 1.5 6.45L12 16.9 5.99 19.64 7.5 13.19l-5-4.36 6.6-.57z" />
        </svg>
      </button>
    ))}
  </span>
)

export default function NavEditPage({ initialNavData = [] }: Props) {
  const [navData, setNavData] = useState<NavCategory[]>(initialNavData)
  const [originalNavData, setOriginalNavData] = useState<NavCategory[]>(JSON.parse(JSON.stringify(initialNavData)))
  const [globalEditMode, setGlobalEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pendingAvatars, setPendingAvatars] = useState<Record<string, PendingAvatar>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const { isAuth, setPrivateKey } = useAuthStore()
  const keyInputRef = useRef<HTMLInputElement>(null)

  // === Add page ===
  const [showAddPage, setShowAddPage] = useState(false)
  const [addItem, setAddItem] = useState<Partial<NavItem>>({ ...NEW_ITEM_DEFAULT })
  const [addAvatarFile, setAddAvatarFile] = useState<File | null>(null)
  const [addAvatarPreview, setAddAvatarPreview] = useState('')
  const addAvatarRef = useRef<HTMLInputElement>(null)
  const [addTagsText, setAddTagsText] = useState('')

  // === Edit page ===
  const [showEditPage, setShowEditPage] = useState(false)
  const [editCatIndex, setEditCatIndex] = useState(0)
  const [editItemIndex, setEditItemIndex] = useState(0)
  const [editItem, setEditItem] = useState<Partial<NavItem>>({ ...NEW_ITEM_DEFAULT })
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null)
  const [editAvatarPreview, setEditAvatarPreview] = useState('')
  const editAvatarRef = useRef<HTMLInputElement>(null)
  const [editTagsText, setEditTagsText] = useState('')



  // === Derived data ===
  const flatItems: FlatItem[] = useMemo(
    () => navData.flatMap((cat, ci) =>
      cat.items.map((item, ii) => ({ ...item, _catIndex: ci, _itemIndex: ii, _itemCategory: item.category || '' }))
    ), [navData]
  )

  const filterCategories = useMemo(() => {
    const cats = new Set<string>()
    navData.forEach(cat => cat.items.forEach(item => getTags(item).forEach(t => cats.add(t))))
    return Array.from(cats)
  }, [navData])

  const filteredFlatItems = useMemo(() => {
    const q = searchQuery.toLowerCase()
    return flatItems.filter(item => {
      const ms = !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
      const mf = activeFilter === 'all' || getTags(item).includes(activeFilter)
      return ms && mf
    })
  }, [flatItems, searchQuery, activeFilter])

  // === 长按拖拽排序（编辑模式隐藏式，无上下箭头） ===
  const { drag, orderedVisibleItems, containerProps, itemProps } = useLongPressDragSort({
    items: flatItems,
    visibleItems: filteredFlatItems,
    getId: (item: FlatItem) => `${item._catIndex}-${item._itemIndex}`,
    enabled: globalEditMode,
    isDraggable: (item: FlatItem) => !(showEditPage && item._catIndex === editCatIndex && item._itemIndex === editItemIndex),
    onReorder: (next: FlatItem[]) => {
      const byCat: NavItem[][] = navData.map(() => [])
      const newPos = new Map<string, string>()
      next.forEach(item => {
        const { _catIndex, _itemIndex, _itemCategory, ...rest } = item
        newPos.set(`${_catIndex}-${_itemIndex}`, `${_catIndex}-${byCat[_catIndex].length}`)
        byCat[_catIndex].push(rest as NavItem)
      })
      setNavData(prev => prev.map((c, i) => ({ ...c, items: byCat[i] })))
      setPendingAvatars(prev => {
        const remapped: Record<string, PendingAvatar> = {}
        for (const [key, value] of Object.entries(prev)) {
          const nk = newPos.get(key) || key
          const [ci, ii] = nk.split('-').map(Number)
          remapped[nk] = { ...value, catIndex: ci, itemIndex: ii }
        }
        return remapped
      })
    },
  })

  const hasChanges = () => JSON.stringify(navData) !== JSON.stringify(originalNavData) || Object.keys(pendingAvatars).length > 0

  // === Global Edit ===
  const handleEnterEditMode = () => { setGlobalEditMode(true) }

  const handleCancelGlobal = async () => {
    if (!(await confirmDiscard(hasChanges()))) return
    Object.values(pendingAvatars).forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl))
    setPendingAvatars({})
    setNavData(JSON.parse(JSON.stringify(originalNavData)))
    setShowAddPage(false); setShowEditPage(false)
    setGlobalEditMode(false)
  }

  const handleSaveAll = async () => {
    if (!isAuth) { toast.error(tc('common.importKeyFirst')); handleImportKey(); return }
    try {
      setSaving(true)
      const pendingList = Object.values(pendingAvatars).map(p => ({ catIndex: p.catIndex, itemIndex: p.itemIndex, file: p.file, previewUrl: p.previewUrl }))
      await saveNavigationToGitHub(JSON.parse(JSON.stringify(navData)), pendingList)
      Object.values(pendingAvatars).forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl))
      setPendingAvatars({})
      setOriginalNavData(JSON.parse(JSON.stringify(navData)))
      setShowAddPage(false); setShowEditPage(false)
      setGlobalEditMode(false)
    } catch { } finally { setSaving(false) }
  }

  const handleImportKey = () => keyInputRef.current?.click()

  const onChoosePrivateKey = (file: File) => importPrivateKeyFile(file, setPrivateKey)

  // === Item Operations ===
  const addItemToNav = (item: NavItem) => {
    if (navData.length === 0) {
      setNavData([{ title: tc('navEdit.defaultCategory'), icon: 'lucide:folder', items: [item] }])
    } else {
      setNavData(prev => prev.map((c, i) => i === 0 ? { ...c, items: [...c.items, item] } : c))
    }
  }

  const removeItem = async (catIndex: number, itemIndex: number) => {
    const name = navData[catIndex].items[itemIndex].name || `(${tc('common.unnamed')})`
    if (!(await confirmDeleteItem(tc('common.deleteItemTitle', { name })))) return
    setNavData(prev => prev.map((c, i) => i === catIndex ? { ...c, items: c.items.filter((_, ii) => ii !== itemIndex) } : c))
    const key = `${catIndex}-${itemIndex}`
    if (pendingAvatars[key]) { URL.revokeObjectURL(pendingAvatars[key].previewUrl); setPendingAvatars(prev => { const n = { ...prev }; delete n[key]; return n }) }
  }

  // === Add Page ===
  const openAddPage = () => {
    setAddItem({ ...NEW_ITEM_DEFAULT })
    setAddTagsText(activeFilter === 'all' ? '' : activeFilter)
    setAddAvatarFile(null); setAddAvatarPreview('')
    setShowAddPage(true)
    setTimeout(() => document.getElementById('nav-inline-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const closeAddPage = () => {
    if (addAvatarPreview) URL.revokeObjectURL(addAvatarPreview)
    setShowAddPage(false); setAddAvatarFile(null); setAddAvatarPreview('')
  }

  const handleAddAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error(tc('common.chooseImageFile')); return }
    if (addAvatarPreview) URL.revokeObjectURL(addAvatarPreview)
    setAddAvatarFile(file); setAddAvatarPreview(URL.createObjectURL(file))
    if (e.currentTarget) e.currentTarget.value = ''
  }

  const submitAddPage = () => {
    if (!addItem.name?.trim()) { toast.error(tc('common.nameRequired')); return }
    if (!addItem.url?.trim()) { toast.error(tc('navEdit.urlRequired')); return }
    const tags = parseTags(addTagsText)
    const { badge, badgeIcon, badgeColor, ...restAdd } = addItem
    const item = { ...restAdd, name: addItem.name.trim(), url: addItem.url.trim(), tags, category: tags[0] || '', avatar: addItem.avatar || `https://www.google.com/s2/favicons?domain=${getHostname(addItem.url.trim())}&sz=64` } as NavItem
    addItemToNav(item)
    if (addAvatarFile) {
      const ci = 0; const ii = navData.length > 0 ? navData[0].items.length : 0
      setPendingAvatars(prev => ({ ...prev, [`${ci}-${ii}`]: { catIndex: ci, itemIndex: ii, file: addAvatarFile, previewUrl: addAvatarPreview } }))
    }
    setShowAddPage(false); setAddAvatarFile(null); setAddAvatarPreview('')
    toast.success(tc('navEdit.addSuccess'))
  }

  // === Edit Page ===
  const openEditPage = (catIndex: number, itemIndex: number) => {
    const item = navData[catIndex]?.items[itemIndex]
    if (!item) return
    setEditCatIndex(catIndex); setEditItemIndex(itemIndex)
    setEditItem({ ...item })
    setEditTagsText(getTags(item).join(', '))
    setEditAvatarFile(null); setEditAvatarPreview('')
    setShowEditPage(true)
    setTimeout(() => document.getElementById('nav-inline-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const closeEditPage = () => {
    if (editAvatarPreview) URL.revokeObjectURL(editAvatarPreview)
    setShowEditPage(false); setEditAvatarFile(null); setEditAvatarPreview('')
  }

  const handleEditAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error(tc('common.chooseImageFile')); return }
    if (editAvatarPreview) URL.revokeObjectURL(editAvatarPreview)
    setEditAvatarFile(file); setEditAvatarPreview(URL.createObjectURL(file))
    if (e.currentTarget) e.currentTarget.value = ''
  }

  const submitEditPage = () => {
    if (!editItem.name?.trim()) { toast.error(tc('common.nameRequired')); return }
    if (!editItem.url?.trim()) { toast.error(tc('navEdit.urlRequired')); return }
    const tags = parseTags(editTagsText)
    const { badge, badgeIcon, badgeColor, ...restEdit } = editItem
    const item = { ...restEdit, name: editItem.name.trim(), url: editItem.url.trim(), tags, category: tags[0] || '', avatar: editItem.avatar || `https://www.google.com/s2/favicons?domain=${getHostname(editItem.url.trim())}&sz=64` } as NavItem

    // Update all fields at once
    setNavData(prev => prev.map((c, ci) => ci === editCatIndex ? { ...c, items: c.items.map((it, ii) => ii === editItemIndex ? item : it) } : c))

    if (editAvatarFile) {
      const key = `${editCatIndex}-${editItemIndex}`
      if (pendingAvatars[key]) URL.revokeObjectURL(pendingAvatars[key].previewUrl)
      setPendingAvatars(prev => ({ ...prev, [key]: { catIndex: editCatIndex, itemIndex: editItemIndex, file: editAvatarFile, previewUrl: editAvatarPreview } }))
    }
    setShowEditPage(false); setEditAvatarFile(null); setEditAvatarPreview('')
    toast.success(tc('navEdit.editSaved'))
  }

  // === Display helpers ===
  const getDisplayAvatar = (item: NavItem, catIndex: number, itemIndex: number) => pendingAvatars[`${catIndex}-${itemIndex}`]?.previewUrl || item.avatar
  const getHostname = (url: string) => { try { return new URL(url).hostname } catch { return url } }

  const svg = {
    search: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-base-content/40"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
    edit: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>,
    trash: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    plus: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    globe: <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
    arrowLeft: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>,
    externalLink: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
    chevronDown: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="m6 9 6 6 6-6"/></svg>,
    image: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  }

  // === Card rendering (view-only; edit goes to full page) ===
  const renderCard = (item: FlatItem) => {
    const { _catIndex: ci, _itemIndex: ii } = item
    const displayAvatar = getDisplayAvatar(item, ci, ii)

    const cardContent = (
      <div className="p-6 flex flex-col h-full">
        {globalEditMode && (
          <div className="flex justify-end gap-4 mb-2 -mt-1">
            <button onClick={(e) => { e.stopPropagation(); openEditPage(ci, ii); }} className="text-sm text-primary hover:opacity-70 transition-opacity">{tc('common.edit')}</button>
            <button onClick={(e) => { e.stopPropagation(); removeItem(ci, ii); }} className="text-sm text-error hover:opacity-70 transition-opacity">{tc('common.delete')}</button>
          </div>
        )}

        <div className="flex items-start gap-4 mb-4">
          <div className="relative shrink-0 w-12 h-12 rounded-2xl overflow-hidden bg-base-100 shadow-sm ring-1 ring-base-200">
            {displayAvatar ? <img src={displayAvatar} alt={item.name} className="w-full h-full object-cover rounded-xl" /> : <div className="flex items-center justify-center w-full h-full bg-base-200 text-base-content/40 text-lg font-bold">{item.name ? item.name.charAt(0) : '?'}</div>}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-base-content truncate">{item.name}</h3>
            <div className="text-xs text-base-content/40 truncate font-mono mt-0.5">{getHostname(item.url)}</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mb-3 min-w-0">
          <StarRow value={item.rating || 0} />
          <span className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {getTags(item).map(t => (
              <span key={t} className="text-xs px-2 py-0.5 rounded-md bg-base-200 text-base-content/60 whitespace-nowrap">{t}</span>
            ))}
          </span>
        </div>

        <p className="text-sm text-base-content/70 leading-relaxed line-clamp-3 flex-grow">{item.description}</p>
      </div>
    )

    const ip = itemProps(item)
    const isEditingThis = showEditPage && ci === editCatIndex && ii === editItemIndex
    if (isEditingThis) {
      return (
        <div key={`${ci}-${ii}`} id="nav-inline-form" className="relative">
          <div className="bg-base-100 rounded-[2rem] border border-primary/30 ring-2 ring-primary/20 shadow-lg p-5">
            {renderFormFields(editItem, fn => setEditItem(fn), editAvatarPreview, editAvatarRef, editTagsText, setEditTagsText)}
            <div className="flex gap-3 mt-5">
              <button onClick={closeEditPage} className="btn btn-ghost flex-1 rounded-xl">{tc('common.cancel')}</button>
              <button onClick={submitEditPage} className="btn btn-primary flex-1 rounded-xl shadow-lg shadow-primary/20 font-semibold">{tc('common.done')}</button>
            </div>
          </div>
        </div>
      )
    }
    return (
      <div key={`${ci}-${ii}`} data-drag-id={ip['data-drag-id']} onPointerDown={ip.onPointerDown} style={ip.style} className={`relative ${ip.className}`}>
        {globalEditMode ? (
          <div className="bg-base-100 rounded-[2rem] overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border border-base-200 hover:border-primary/20">
            {cardContent}
          </div>
        ) : (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block">
            <div className="bg-base-100 rounded-[2rem] overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border border-base-200 hover:border-primary/20">
              {cardContent}
            </div>
          </a>
        )}
      </div>
    )
  }

  // ======================== RENDER ========================

  const renderFormFields = (
    item: Partial<NavItem>,
    setItem: (updater: (prev: Partial<NavItem>) => Partial<NavItem>) => void,
    avatarPreview: string,
    avatarRef: React.RefObject<HTMLInputElement | null>,
    tagsText: string,
    setTagsText: (v: string) => void,
  ) => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <button
          type="button" onClick={() => avatarRef.current?.click()} title={tc('navEdit.uploadIcon')}
          className="shrink-0 w-16 h-16 rounded-2xl overflow-hidden bg-base-200 ring-1 ring-base-300 flex items-center justify-center text-base-content/40 hover:text-primary hover:ring-primary/40 transition-colors"
        >
          {avatarPreview || item.avatar
            ? <img src={avatarPreview || item.avatar} alt="" className="w-full h-full object-cover" />
            : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>}
        </button>
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <input
            className="w-full bg-base-200/60 rounded-lg px-3 py-1.5 text-lg font-bold text-base-content placeholder:text-base-content/35 outline-none focus:ring-2 focus:ring-primary/40"
            value={item.name || ''} onChange={e => setItem(prev => ({ ...prev, name: e.target.value }))} placeholder={tc('navEdit.namePlaceholder')}
          />
          <input
            className="w-full bg-base-200/60 rounded-lg px-3 py-1.5 text-sm text-base-content/70 placeholder:text-base-content/35 outline-none focus:ring-2 focus:ring-primary/40"
            value={item.url || ''} onChange={e => setItem(prev => ({ ...prev, url: e.target.value }))} placeholder="https://example.com" type="url"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <StarRow value={item.rating || 0} onChange={v => setItem(prev => ({ ...prev, rating: v }))} />
        <input
          className="flex-1 min-w-0 input input-bordered h-9 min-h-9 bg-base-100 text-sm rounded-xl"
          value={tagsText} onChange={e => setTagsText(e.target.value)} placeholder={tc('navEdit.tagsPlaceholder')}
        />
      </div>
      <textarea
        className="textarea textarea-bordered w-full bg-base-100 text-sm leading-relaxed rounded-xl h-24"
        value={item.description || ''} onChange={e => setItem(prev => ({ ...prev, description: e.target.value }))} placeholder={tc('navEdit.descriptionPlaceholder')}
      />
    </div>
  )

  // ============ MAIN GRID ============
  return (
    <>
      <AppToaster />
      <input ref={keyInputRef} type="file" accept=".pem" className="hidden" onChange={async e => { const f = e.target.files?.[0]; if (f) await onChoosePrivateKey(f); if (e.currentTarget) e.currentTarget.value = '' }} />
      <input ref={addAvatarRef} type="file" accept="image/*" className="hidden" onChange={handleAddAvatarFile} />
      <input ref={editAvatarRef} type="file" accept="image/*" className="hidden" onChange={handleEditAvatarFile} />

      <div className="nav-container min-h-screen bg-base-200/30 -mt-8 pt-8 pb-20 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
        <div className="max-w-7xl mx-auto space-y-8">

          <div className="flex items-center justify-between animate-fade-in-up">
            <div />
            {globalEditMode && (
              <div className="flex gap-3 shrink-0">
                <button onClick={handleCancelGlobal} className="btn btn-sm btn-ghost rounded-xl border bg-base-100/60 font-semibold">{tc('common.cancel')}</button>
                <button onClick={handleImportKey} disabled={isAuth} className={`btn btn-sm rounded-xl font-semibold ${isAuth ? 'btn-ghost text-success' : 'btn-outline'}`}>{isAuth ? tc('common.keyImported') : tc('common.importKey')}</button>
                <button onClick={openAddPage} className="btn btn-sm btn-outline gap-1 rounded-xl font-semibold">{svg.plus} {tc('common.add')}</button>
                <button onClick={handleSaveAll} disabled={saving} className="btn btn-sm btn-primary px-6 shadow-lg shadow-primary/20 font-semibold">{saving ? tc('common.saving') : tc('common.save')}</button>
              </div>
            )}
          </div>

          <div className="relative flex items-center justify-center">
            <div className="relative w-full max-w-2xl">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{svg.search}</div>
              <input type="text" className="block w-full pl-11 pr-4 py-3 bg-base-100 border-none rounded-3xl text-base-content placeholder-base-content/40 focus:ring-2 focus:ring-primary/50 focus:bg-base-100 shadow-sm transition-all duration-300" placeholder={tc('navEdit.searchPlaceholder')} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
            {!globalEditMode && (
              <button onClick={handleEnterEditMode} className="btn btn-sm btn-primary gap-2 rounded-xl font-semibold shadow-lg shadow-primary/20 shrink-0 absolute right-0">{svg.edit} {tc('common.edit')}</button>
            )}
          </div>

          <div className="flex gap-3 flex-wrap justify-center" id="category-filters">
            <button onClick={() => setActiveFilter('all')} className={`rounded-full duration-300 transition-all hover:-translate-y-0.5 px-5 py-2 text-sm font-semibold hover:shadow-md ${activeFilter === 'all' ? 'bg-primary text-primary-content font-bold shadow-md' : 'text-base-content/60 font-medium bg-base-100 hover:bg-primary/10 hover:text-primary'}`}>{tc('common.all')}</button>
            {filterCategories.map(cat => (
              <button key={cat} onClick={() => setActiveFilter(cat)} className={`rounded-full duration-300 transition-all hover:-translate-y-0.5 px-5 py-2 text-sm hover:shadow-md ${activeFilter === cat ? 'bg-primary text-primary-content font-bold shadow-md' : 'text-base-content/60 font-medium bg-base-100 hover:bg-primary/10 hover:text-primary'}`}>{cat}</button>
            ))}
          </div>

          {filteredFlatItems.length === 0 && (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-base-200 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-base-content/40"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
              <h3 className="text-lg font-medium text-base-content">{tc('navEdit.noResults')}</h3>
              <p className="mt-2 text-base-content/50">{tc('navEdit.noResultsHint')}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start" {...containerProps}>
            {showAddPage && (
              <div id="nav-inline-form" className="relative">
                <div className="bg-base-100 rounded-[2rem] border border-primary/30 ring-2 ring-primary/20 shadow-lg p-5">
                  {renderFormFields(addItem, fn => setAddItem(fn), addAvatarPreview, addAvatarRef, addTagsText, setAddTagsText)}
                  <div className="flex gap-3 mt-5">
                    <button onClick={closeAddPage} className="btn btn-ghost flex-1 rounded-xl">{tc('common.cancel')}</button>
                    <button onClick={submitAddPage} className="btn btn-primary flex-1 rounded-xl shadow-lg shadow-primary/20 font-semibold">{tc('common.add')}</button>
                  </div>
                </div>
              </div>
            )}
            {orderedVisibleItems.map(renderCard)}
          </div>

          {drag && (
            <div
              className="fixed z-50 pointer-events-none shadow-2xl rounded-[2rem] overflow-hidden bg-base-100 scale-[1.02]"
              style={{ left: drag.x, top: drag.y, width: drag.width, height: drag.height }}
              dangerouslySetInnerHTML={{ __html: drag.html }}
            />
          )}

          {navData.length === 0 && !globalEditMode && (
            <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
              <p className="text-base-content/50">{tc('navEdit.empty')}</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

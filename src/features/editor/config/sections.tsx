import { useState } from 'react'
import { CustomSelect } from '../components/ui/custom-select'
import { SOCIAL_PRESETS, COMMENT_PROVIDERS } from './constants'
import {
    Section, Field, TextField, NumField, SelectField, ToggleField, ThemeSelectField,
    DateFormatField, ImageCard, DragList, RemoveButton, DRAG_HINT, PAGE_LABELS, menuPageKey, inputCls,
} from './fields'

/** 各分类的渲染函数（原 ConfigPage 内闭包，机械抽出；ctx 为 ConfigPage 传入的编辑器状态） */
export function createConfigSections(ctx: any) {
    const { ed, cfg, up, category, setCategory, activeCat, configContent, currentTitleType, customPlaylistText, getCustomPlaylistSongs, handleFooterSocialChange, handleImageSelect, handleImportKey, handleSave, handleSetTitleType, handleSocialChange, imageInputRef, isAuth, isTempId, keyInputRef, loading, mode, onChoosePrivateKey, parsedConfig, removeFooterSocial, removePlaylistEntry, removeSocial, saving, selectedPlaylistId, setConfigContent, setCustomPlaylistText, setIsDirty, setMode, setMusicData, setMusicDataDirty, setSelectedPlaylistId, triggerImageUpload, updateConfigValue, updatePlaylistEntry, uploadTarget, uploadingImage } = ctx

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
                                                            setCustomPlaylistText((prev: any) => ({ ...prev, [item.id]: rawText }))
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

    return { renderBasic, renderSocial, renderAppearance, renderLayout, renderPages, renderMusic, renderComments, renderRepo, renderStats }
}

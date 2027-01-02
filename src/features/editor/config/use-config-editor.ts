import { useEffect, useState, useRef } from 'react'
import { confirmDialog } from '../components/confirm-dialog'
import { toast } from 'sonner'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import {
    readTextFileFromRepo,
    toBase64Utf8,
    createBlob,
    createTree,
    createCommit,
    updateRef,
    getRef,
    getCommit,
    type TreeItem
} from '@/lib/github-client'
import yaml from 'js-yaml'
import { useAuthStore } from '../hooks/use-auth'
import { readFileAsText, fileToBase64NoPrefix } from '@/lib/file-utils'
import { SOCIAL_PRESETS } from './constants'
import { tc } from '@/i18n/client'

export function useConfigEditor() {
    const [configContent, setConfigContent] = useState('')
    const [, setLastFetchedContent] = useState<string | null>(null)
    const [isDirty, setIsDirtyState] = useState(false)
    // dirty 的 ref 镜像：loadConfig 是异步的，导入密钥触发重载时闭包里的
    // isDirty 是重载开始那一刻的值；用户在重载完成前改了字段，闭包仍是
    // false，重载完成就会把刚改的内容覆盖回远程配置，保存时自然无改动。
    // 所有 dirty 读写都走 ref 实时判断，避免 stale closure。
    const isDirtyRef = useRef(false)
    const setIsDirty = (v: boolean) => {
        isDirtyRef.current = v
        setIsDirtyState(v)
    }
    // 当前内容的 ref 镜像，供异步 loadConfig 完成时做语义比对
    const parsedConfigRef = useRef<any>(null)
    const configContentRef = useRef('')
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [mode, setMode] = useState<'visual' | 'code'>('visual')
    const [parsedConfig, setParsedConfig] = useState<any>(null)
    const { isAuth, setPrivateKey } = useAuthStore()
    const keyInputRef = useRef<HTMLInputElement>(null)

    // Image upload state
    const [uploadingImage] = useState(false)
    const [uploadTarget, setUploadTarget] = useState<string>('')
    const imageInputRef = useRef<HTMLInputElement>(null)
    // 缓存待上传图片 { [targetKey]: { file, previewUrl } }
    const [pendingImages, setPendingImages] = useState<Record<string, { file: File, previewUrl: string }>>({})

    // 歌单选中状态 - 用于歌单连续上下移动
    const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null)

    // music.json 相关状态
    const [musicData, setMusicData] = useState<any>(null)
    const [musicDataDirty, setMusicDataDirty] = useState(false)
    // 自定义歌单的原始 JSON 文本（未解析），解决编辑时 JSON 解析失败导致输入无法更新的问题
    const [customPlaylistText, setCustomPlaylistText] = useState<Record<string, string>>({})

    useEffect(() => { parsedConfigRef.current = parsedConfig }, [parsedConfig])
    useEffect(() => { configContentRef.current = configContent }, [configContent])

    useEffect(() => {
        loadConfig()
    }, [isAuth])

    useEffect(() => {
        // 从服务端注入的歌单数据初始化
        const serverPlaylists = (window as any).__SERVER_PLAYLISTS__
        if (serverPlaylists && Array.isArray(serverPlaylists) && serverPlaylists.length > 0) {
            setParsedConfig((prev: any) => {
                if (!prev) return { music: { playlists: serverPlaylists } }
                if (!prev.music?.playlists?.length) {
                    return { ...prev, music: { ...prev.music, playlists: serverPlaylists } }
                }
                return prev
            })
        }
    }, [])

    useEffect(() => {
        if (configContent && mode === 'visual') {
            try {
                const parsed = yaml.load(configContent) as any
                // 确保 music 配置结构完整
                if (!parsed.music) parsed.music = { api: 'https://163.hyc.moe', playlists: [] }
                if (!parsed.music.api) parsed.music.api = 'https://163.hyc.moe'
                if (!parsed.music.playlists) parsed.music.playlists = []
                setParsedConfig(parsed)
            } catch (e) {
                console.error(e)
                toast.error(tc('config.yamlParseFailed'))
                setMode('code')
            }
        }
    }, [configContent, mode])



    const loadMusicData = async () => {
        try {
            let content: string | null | undefined

            // 1. 优先尝试本地 fetch（比 GitHub 快得多）
            try {
                const localRes = await fetch('/data/music.json')
                if (localRes.ok) {
                    content = await localRes.text()
                }
            } catch (e) {
            }

            // 2. GitHub 作为后备
            if (!content) {
                let token: string | undefined
                try {
                    token = await getAuthToken()
                } catch (e) {
                }

                try {
                    content = await readTextFileFromRepo(
                        token,
                        GITHUB_CONFIG.OWNER,
                        GITHUB_CONFIG.REPO,
                        'src/data/music.json',
                        GITHUB_CONFIG.BRANCH
                    )
                    if (content) {
                    }
                } catch (e) {
                }
            }

            if (content) {
                const parsed = JSON.parse(content)
                setMusicData(parsed)
            }
        } catch (error) {
            console.error('加载 music.json 失败:', error)
        }
    }

    const loadConfig = async () => {
        try {
            setLoading(true)
            let content: string | null | undefined

            // 1. 优先从服务器注入获取（config.astro 在构建时读取本地文件注入，无需网络）
            if ((window as any).__SERVER_CONFIG__) {
                content = (window as any).__SERVER_CONFIG__
            }

            // 2. 尝试本地 fetch（dev 模式可能不可用，但值得一试）
            if (!content) {
                try {
                    const localRes = await fetch('/ryuchan.config.yaml')
                    if (localRes.ok) {
                        content = await localRes.text()
                    }
                } catch (e) {
                }
            }

            // 3. 最后尝试从 GitHub 仓库读取 ryuchan.config.yaml
            if (!content) {
                let token: string | undefined
                try {
                    token = await getAuthToken()
                } catch (e) {
                }

                try {
                    content = await readTextFileFromRepo(
                        token,
                        GITHUB_CONFIG.OWNER,
                        GITHUB_CONFIG.REPO,
                        'ryuchan.config.yaml',
                        GITHUB_CONFIG.BRANCH
                    )
                    if (content) {
                    }
                } catch (e) {
                }
            }

            if (content) {
                // dirty 只是「动过」的标记：改了又改回原样时语义上与远程一致，
                // 不应误报本地更改、更不应跳过远程覆盖（会看到过期配置）。
                // 与远程做语义比对（忽略 yaml 格式/键序差异）后才决定。
                const normalize = (obj: any): string => {
                    const sort = (v: any): any => {
                        if (Array.isArray(v)) return v.map(sort)
                        if (v && typeof v === 'object' && !(v instanceof Date)) {
                            return Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])]))
                        }
                        return v instanceof Date ? v.toISOString() : v
                    }
                    const copy = JSON.parse(JSON.stringify(obj ?? {}))
                    if (!copy.music) copy.music = { api: 'https://163.hyc.moe', playlists: [] }
                    if (!copy.music.api) copy.music.api = 'https://163.hyc.moe'
                    if (!copy.music.playlists) copy.music.playlists = []
                    if (copy.music.playlists.length === 0) {
                        const sp = (window as any).__SERVER_PLAYLISTS__
                        if (sp && Array.isArray(sp) && sp.length > 0) copy.music.playlists = sp
                    }
                    return JSON.stringify(sort(copy))
                }
                let hasLocalChanges = isDirtyRef.current
                if (hasLocalChanges) {
                    try {
                        const remoteParsed = yaml.load(content) as any
                        const localParsed = parsedConfigRef.current ?? yaml.load(configContentRef.current)
                        if (normalize(remoteParsed) === normalize(localParsed)) hasLocalChanges = false
                    } catch { /* 本地 yaml 解析失败时按有改动处理，保留本地 */ }
                }
                if (hasLocalChanges) {
                    toast.info(tc('config.localChangesSkipped'))
                } else {
                    // 基线 = 本次加载的配置原文，此刻无本地改动
                    setIsDirty(false)
                    setConfigContent(content)
                    try {
                        const parsed = yaml.load(content) as any
                        if (!parsed.music) parsed.music = { api: 'https://163.hyc.moe', playlists: [] }
                        if (!parsed.music.api) parsed.music.api = 'https://163.hyc.moe'
                        if (!parsed.music.playlists) parsed.music.playlists = []
                        // 如果远程配置没有歌单，使用服务端注入的本地歌单
                        if (parsed.music.playlists.length === 0) {
                            const serverPlaylists = (window as any).__SERVER_PLAYLISTS__
                            if (serverPlaylists && Array.isArray(serverPlaylists) && serverPlaylists.length > 0) {
                                parsed.music.playlists = serverPlaylists
                            }
                        }
                        setParsedConfig(parsed)
                    } catch (e) {
                        console.error(e)
                    }
                }
                setLastFetchedContent(content)
            }

            // 后台静默加载 music.json（不阻塞页面渲染）
            loadMusicData().catch(console.error)
        } catch (error: any) {
            toast.error(tc('config.loadFailed', { message: error.message }))
        } finally {
            setLoading(false)
        }
    }

    const updateConfigValue = (path: string, value: any) => {
        const baseConfig = parsedConfig || {}
        const newConfig = JSON.parse(JSON.stringify(baseConfig))
        const parts = path.split('.')
        let current = newConfig
        for (let i = 0; i < parts.length - 1; i++) {
            if (!current[parts[i]]) current[parts[i]] = {}
            current = current[parts[i]]
        }
        current[parts[parts.length - 1]] = value
        setParsedConfig(newConfig)
        // no localTitleType sync here; UI derives from parsedConfig
        setConfigContent(yaml.dump(newConfig))
        setIsDirty(true)
    }

    const handleSetTitleType = (value: 'image' | 'text') => {
        const baseConfig = parsedConfig || {}
        const newConfig = JSON.parse(JSON.stringify(baseConfig))
        if (!newConfig.site) newConfig.site = {}
        newConfig.site.title_type = value
        newConfig.site.titleType = value
        setParsedConfig(newConfig)
        setConfigContent(yaml.dump(newConfig))
        setIsDirty(true)
    }

    useEffect(() => {
        // Debug helper: allow calling from page context to directly set title_type
        ; (window as any).__updateSiteTitleType = (v: 'image' | 'text') => {
            const baseConfig = parsedConfig || {}
            const newConfig = JSON.parse(JSON.stringify(baseConfig))
            if (!newConfig.site) newConfig.site = {}
            newConfig.site.title_type = v
            newConfig.site.titleType = v
            setParsedConfig(newConfig)
            setConfigContent(yaml.dump(newConfig))
            setIsDirty(true)
        }
        return () => { try { delete (window as any).__updateSiteTitleType } catch (e) { } }
    }, [parsedConfig])


    const handleSocialChange = (index: number, field: string, value: any) => {
        const social = [...(parsedConfig?.user?.sidebar?.social || [])]
        if (!social[index]) social[index] = {}
        social[index][field] = value

        // Auto-set title/ariaLabel when icon changes
        if (field === 'svg') {
            const preset = SOCIAL_PRESETS.find(p => p.value === value)
            if (preset) {
                social[index].title = preset.label
                social[index].ariaLabel = preset.label
            }
        }

        updateConfigValue('user.sidebar.social', social)
    }

    const addSocial = () => {
        const social = [...(parsedConfig?.user?.sidebar?.social || [])]
        social.push({
            href: '',
            title: 'New Link',
            ariaLabel: 'New Link',
            svg: 'ri:link'
        })
        updateConfigValue('user.sidebar.social', social)
    }

    const removeSocial = (index: number) => {
        const social = [...(parsedConfig?.user?.sidebar?.social || [])]
        social.splice(index, 1)
        updateConfigValue('user.sidebar.social', social)
    }

    const moveSocial = (index: number, direction: 'up' | 'down') => {
        const social = [...(parsedConfig?.user?.sidebar?.social || [])]
        if (direction === 'up' && index > 0) {
            [social[index], social[index - 1]] = [social[index - 1], social[index]]
        } else if (direction === 'down' && index < social.length - 1) {
            [social[index], social[index + 1]] = [social[index + 1], social[index]]
        }
        updateConfigValue('user.sidebar.social', social)
    }

    const reorderSocial = (next: any[]) => updateConfigValue('user.sidebar.social', next)

    // --- Footer Social Button Handlers ---
    const handleFooterSocialChange = (index: number, field: string, value: any) => {
        const social = [...(parsedConfig?.user?.footer?.social || [])]
        if (!social[index]) social[index] = {}
        social[index][field] = value

        // Auto-set title/ariaLabel when icon changes
        if (field === 'svg') {
            const preset = SOCIAL_PRESETS.find(p => p.value === value)
            if (preset) {
                social[index].title = preset.label
                social[index].ariaLabel = preset.label
            }
        }

        updateConfigValue('user.footer.social', social)
    }

    const addFooterSocial = () => {
        const social = [...(parsedConfig?.user?.footer?.social || [])]
        social.push({
            href: '',
            title: 'New Link',
            ariaLabel: 'New Link',
            svg: 'ri:link'
        })
        updateConfigValue('user.footer.social', social)
    }

    const removeFooterSocial = (index: number) => {
        const social = [...(parsedConfig?.user?.footer?.social || [])]
        social.splice(index, 1)
        updateConfigValue('user.footer.social', social)
    }

    const moveFooterSocial = (index: number, direction: 'up' | 'down') => {
        const social = [...(parsedConfig?.user?.footer?.social || [])]
        if (direction === 'up' && index > 0) {
            [social[index], social[index - 1]] = [social[index - 1], social[index]]
        } else if (direction === 'down' && index < social.length - 1) {
            [social[index], social[index + 1]] = [social[index + 1], social[index]]
        }
        updateConfigValue('user.footer.social', social)
    }

    const reorderFooterSocial = (next: any[]) => updateConfigValue('user.footer.social', next)

    // --- Playlist CRUD (歌单列表管理 - 管理歌单ID和名称) ---
    const addPlaylistEntry = () => {
        const playlists = [...(parsedConfig?.music?.playlists || [])]
        const newId = `__new_${playlists.length}`
        playlists.push({
            id: newId,
            name: '',
            server: 'netease',
            type: 'id' // 'id' 或 'custom'；新建默认为在线平台歌单
        })
        updateConfigValue('music.playlists', playlists)
        setSelectedPlaylistId(newId)
        toast.success(tc('config.playlistAdded'))
    }

    const isTempId = (id: string) => !id || id.startsWith('__')

    // 获取自定义歌单的歌曲数据
    const getCustomPlaylistSongs = (playlistId: string) => {
        if (!musicData?.playlistSongs?.[playlistId]) {
            return ''
        }
        return JSON.stringify({ songs: musicData.playlistSongs[playlistId] }, null, 4)
    }

    // 更新自定义歌单的歌曲数据到 musicData
    
    const removePlaylistEntry = (index: number) => {
        const playlists = [...(parsedConfig?.music?.playlists || [])]
        const removed = playlists[index]
        playlists.splice(index, 1)
        updateConfigValue('music.playlists', playlists)
        toast.info(tc('config.playlistRemoved', { name: removed?.name || removed?.id || tc('config.unnamed') }))
    }

    const updatePlaylistEntry = (index: number, field: string, value: string) => {
        const playlists = JSON.parse(JSON.stringify(parsedConfig?.music?.playlists || []))
        if (!playlists[index]) playlists[index] = {}

        // 如果是更新ID，并且是自定义歌单，需要同步更新 musicData.playlistSongs 中的键
        if (field === 'id' && playlists[index].type === 'custom' && musicData) {
            const oldId = playlists[index].id
            const isOldIdValid = oldId && !isTempId(oldId)
            if (isOldIdValid && musicData.playlistSongs && musicData.playlistSongs[oldId]) {
                setMusicData((prev: any) => {
                    const newData = JSON.parse(JSON.stringify(prev))
                    // 迁移旧ID的数据到新ID
                    newData.playlistSongs[value] = newData.playlistSongs[oldId]
                    // 删除旧ID的数据
                    delete newData.playlistSongs[oldId]
                    // 同时更新 playlistCounts
                    if (newData.playlistCounts && newData.playlistCounts[oldId]) {
                        newData.playlistCounts[value] = newData.playlistCounts[oldId]
                        delete newData.playlistCounts[oldId]
                    }
                    return newData
                })
                setMusicDataDirty(true)
                // 同步迁移原始 JSON 文本
                setCustomPlaylistText(prev => {
                    if (prev[oldId] !== undefined) {
                        const next = { ...prev }
                        next[value] = next[oldId]
                        delete next[oldId]
                        return next
                    }
                    return prev
                })
            }
        }

        playlists[index][field] = value

        // 自定义歌单不依赖 server，切换类型时清理/补默认值，避免写入无意义字段
        if (field === 'type') {
            if (value === 'custom') {
                delete playlists[index].server
            } else if (!playlists[index].server) {
                playlists[index].server = 'netease'
            }
        }

        updateConfigValue('music.playlists', playlists)
    }

    const movePlaylistEntry = (playlistId: string, direction: 'up' | 'down') => {
        const playlists = [...(parsedConfig?.music?.playlists || [])]
        const currentIndex = playlists.findIndex(p => p.id === playlistId)
        if (currentIndex === -1) return

        const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
        if (newIndex < 0 || newIndex >= playlists.length) return

        [playlists[currentIndex], playlists[newIndex]] = [playlists[newIndex], playlists[currentIndex]]
        updateConfigValue('music.playlists', playlists)
    }

    const reorderPlaylists = (next: any[]) => updateConfigValue('music.playlists', next)

        // --- End Playlist CRUD ---

    const handleSave = async () => {
        if (!(await confirmDialog({ title: tc('config.saveConfirmTitle'), description: tc('config.saveConfirmDesc'), confirmText: tc('config.saveConfirm') }))) {
            return
        }
        try {
            setSaving(true)
            const token = await getAuthToken()
            if (!token) throw new Error(tc('config.unauthorized'))

            // 保存前将原始自定义歌单文本刷入 musicData，防止丢失未解析完成的编辑
            // 构建合并后的 musicData 用于保存（不依赖 setState 的异步更新）
            let musicDataForSave = musicData ? JSON.parse(JSON.stringify(musicData)) : { songs: [], playlistCounts: {}, playlistSongs: {} }
            const playlists = parsedConfig?.music?.playlists || []
            for (const pl of playlists) {
                if (pl.type === 'custom' && customPlaylistText[pl.id] !== undefined) {
                    const rawText = customPlaylistText[pl.id]
                    try {
                        let songs: any[] = []
                        if (rawText.trim()) {
                            const parsed = JSON.parse(rawText)
                            songs = parsed.songs || []
                        }
                        if (!musicDataForSave.playlistSongs) musicDataForSave.playlistSongs = {}
                        musicDataForSave.playlistSongs[pl.id] = songs
                        if (!musicDataForSave.playlistCounts) musicDataForSave.playlistCounts = {}
                        musicDataForSave.playlistCounts[pl.id] = songs.length
                    } catch {
                        toast.error(tc('config.customPlaylistJsonInvalid', { name: pl.name || pl.id }))
                        setSaving(false)
                        return
                    }
                }
            }
            // 重建 songs 数组（合并所有歌单，按 url 去重）
            {
                const songMap = new Map()
                Object.values(musicDataForSave.playlistSongs || {}).forEach(plSongs => {
                    (plSongs as any[]).forEach(song => {
                        if (song.url) songMap.set(song.url, song)
                    })
                })
                musicDataForSave.songs = Array.from(songMap.values())
            }
            setMusicData(musicDataForSave)

            const toastId = toast.loading(tc('config.savingInit'))

            let configToUpdate = parsedConfig ? JSON.parse(JSON.stringify(parsedConfig)) : null
            const treeItems: TreeItem[] = []

            // 1. Process Images
            if (Object.keys(pendingImages).length > 0) {
                const totalImages = Object.keys(pendingImages).length
                toast.loading(tc('config.uploadImagesPreparing', { count: totalImages }), { id: toastId })

                let idx = 1
                for (const [target, { file }] of Object.entries(pendingImages)) {
                    toast.loading(tc('config.processingImage', { index: idx, total: totalImages, name: file.name }), { id: toastId })
                    const base64 = await fileToBase64NoPrefix(file)
                    let path, publicPath

                    // 处理favicon和profile.png，直接覆盖原文件
                    if (target === 'site.favicon') {
                        path = 'public/favicon.ico'
                        publicPath = '/favicon.ico'
                    } else if (target === 'user.avatar') {
                        path = 'public/profile.png'
                        publicPath = '/profile.png'
                    } else if (target === 'user.title_image') {
                        path = 'public/logo.png'
                        publicPath = '/logo.png'
                    } else if (target === 'user.qr_wechat') {
                        path = 'public/WeChat.jpg'
                        publicPath = '/WeChat.jpg'
                    } else if (target === 'user.qr_alipay') {
                        path = 'public/Alipay.jpg'
                        publicPath = '/Alipay.jpg'
                    } else {
                        // 不处理其他图片类型
                        continue
                    }

                    // Create Blob
                    const { sha } = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, base64, 'base64')
                    treeItems.push({
                        path: path,
                        mode: '100644',
                        type: 'blob',
                        sha: sha
                    })

                    // Update config with new path
                    if (configToUpdate) {
                        const parts = target.split('.')
                        let current = configToUpdate
                        for (let i = 0; i < parts.length - 1; i++) {
                            if (!current[parts[i]]) current[parts[i]] = {}
                            current = current[parts[i]]
                        }
                        current[parts[parts.length - 1]] = publicPath
                    }
                    idx++
                }
                setPendingImages({})
            }

            // 2. Process Config File — 直接写入 ryuchan.config.yaml
            let contentToSave = configContent
            let savedConfigContent = configContent  // 用于重置 dirty 状态
            if (mode === 'visual' && configToUpdate) {
                contentToSave = yaml.dump(configToUpdate)
                savedConfigContent = contentToSave
                setParsedConfig(configToUpdate)
                setConfigContent(contentToSave)
            } else if (mode === 'code') {
                // 代码模式：校验 YAML 格式
                try {
                    yaml.load(configContent)
                } catch {
                    toast.error(tc('config.yamlInvalid'))
                    setSaving(false)
                    return
                }
            }

            toast.loading(tc('config.creatingConfigBlob'), { id: toastId })
            const configBase64 = toBase64Utf8(contentToSave)
            const { sha: configSha } = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, configBase64, 'base64')
            treeItems.push({
                path: 'ryuchan.config.yaml',
                mode: '100644',
                type: 'blob',
                sha: configSha
            })

            // 3. Process Music Data File (if dirty)
            if (musicDataDirty && musicDataForSave) {
                toast.loading(tc('config.creatingMusicBlob'), { id: toastId })
                const musicContent = JSON.stringify(musicDataForSave, null, 4)
                const musicBase64 = toBase64Utf8(musicContent)
                const { sha: musicSha } = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, musicBase64, 'base64')
                treeItems.push({
                    path: 'src/data/music.json',
                    mode: '100644',
                    type: 'blob',
                    sha: musicSha
                })
            }

            // 4. Create Commit
            toast.loading(tc('config.fetchingBranch'), { id: toastId })

            // Get current ref
            const refName = `heads/${GITHUB_CONFIG.BRANCH}`
            const ref = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName)
            const currentCommitSha = ref.sha

            // Get tree of current commit
            const commit = await getCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, currentCommitSha)
            const baseTreeSha = commit.tree.sha

            // Create new tree
            toast.loading(tc('config.creatingTree'), { id: toastId })
            const { sha: newTreeSha } = await createTree(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, treeItems, baseTreeSha)

            // Create new commit
            toast.loading(tc('config.creatingCommit'), { id: toastId })
            const commitMessage = musicDataDirty
                ? 'chore(config): update site configuration and custom playlists'
                : 'chore(config): update site configuration'
            const { sha: newCommitSha } = await createCommit(
                token,
                GITHUB_CONFIG.OWNER,
                GITHUB_CONFIG.REPO,
                commitMessage,
                newTreeSha,
                [currentCommitSha]
            )

            // Update ref
            toast.loading(tc('config.updatingBranch'), { id: toastId })
            await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, refName, newCommitSha)

            // Reset dirty states
            setIsDirty(false)
            setMusicDataDirty(false)
            setLastFetchedContent(savedConfigContent)

            toast.success(tc('config.saveSuccess'), {
                id: toastId,
                description: tc('config.saveSuccessDesc')
            })
        } catch (error: any) {
            console.error(error)
            toast.error(tc('config.saveFailed'), {
                description: error.message
            })
        } finally {
            setSaving(false)
        }
    }

    const triggerImageUpload = (target: string) => {
        setUploadTarget(target)
        imageInputRef.current?.click()
    }

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file || !uploadTarget) return

        const previewUrl = URL.createObjectURL(file)
        setPendingImages(prev => ({ ...prev, [uploadTarget]: { file, previewUrl } }))

        // Update preview in UI immediately
        updateConfigValue(uploadTarget, previewUrl)

        setUploadTarget('')
        if (imageInputRef.current) imageInputRef.current.value = ''
        toast.info(tc('config.imageCached'))
    }

    const handleImportKey = () => {
        keyInputRef.current?.click()
    }

    const onChoosePrivateKey = async (file: File) => {
        try {
            const pem = await readFileAsText(file)
            if (!pem || pem.trim().length === 0) {
                throw new Error(tc('config.keyEmpty'))
            }
            if (!pem.includes('BEGIN') && !pem.includes('PRIVATE')) {
                throw new Error(tc('config.keyInvalid'))
            }
            setPrivateKey(pem)
            toast.success(tc('config.keyImported'))
        } catch (e: any) {
            console.error('Key import error:', e)
            toast.error(tc('config.keyImportFailed', { message: e?.message || tc('config.unknownError') }))
        }
    }

    const currentTitleType = parsedConfig?.site?.title_type || parsedConfig?.site?.titleType || 'text'


    return {
        addFooterSocial,
        addPlaylistEntry,
        addSocial,
        configContent,
        currentTitleType,
        customPlaylistText,
        getCustomPlaylistSongs,
        handleFooterSocialChange,
        handleImageSelect,
        handleImportKey,
        handleSave,
        handleSetTitleType,
        handleSocialChange,
        imageInputRef,
        isAuth,
        isTempId,
        keyInputRef,
        loading,
        mode,
        moveFooterSocial,
        movePlaylistEntry,
        moveSocial,
        musicData,
        onChoosePrivateKey,
        parsedConfig,
        removeFooterSocial,
        removePlaylistEntry,
        removeSocial,
        reorderFooterSocial,
        reorderPlaylists,
        reorderSocial,
        saving,
        selectedPlaylistId,
        setConfigContent,
        setCustomPlaylistText,
        setIsDirty,
        setMode,
        setMusicData,
        setMusicDataDirty,
        setSelectedPlaylistId,
        triggerImageUpload,
        updateConfigValue,
        updatePlaylistEntry,
        uploadTarget,
        uploadingImage
    }
}
